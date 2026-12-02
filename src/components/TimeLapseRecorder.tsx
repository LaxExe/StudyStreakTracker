"use client";

import React, { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  Camera,
  Square,
  Check,
  Trash2,
  Loader2,
  SwitchCamera,
  Play,
  Pause,
  Coffee,
  X,
} from "lucide-react";
import {
  Collection,
  CollectionSession,
  CollectionVideoSegment,
  formatDurationShort,
  getSessionSegments,
} from "@/types/collection";
import {
  clearDraftBuffer,
  loadDraftBuffer,
  saveDraftBuffer,
  saveLocalVideo,
} from "@/lib/videoDb";
import {
  encodeTimeLapseFrames,
  TIMELAPSE_FPS,
  TIMELAPSE_HEIGHT,
  TIMELAPSE_WIDTH,
} from "@/lib/timelapseEncoder";

const MIN_SESSION_SECONDS = 300; // 5 minutes minimum for new recordings
const MIN_APPEND_SECONDS = 10; // 10 seconds minimum when adding onto an existing recording
const LONG_BREAK_THRESHOLD_SECONDS = 30 * 60; // 30 minutes gap prompts "long break vs doing something else"
const CAPTURE_INTERVAL_MS = 4000; // 1 JPEG frame every 4s, encoded at exact 30fps => true 120x (2 min real = 1s video)
const JPEG_QUALITY = 0.62;

interface TimeLapseRecorderProps {
  collection: Collection;
  resumeSession?: CollectionSession | null;
  onCancelResume?: () => void;
  onSessionSaved: (payload: {
    durationSeconds: number;
    videoDurationSeconds: number;
    videoUrl: string;
    localBlobKey: string;
    sizeBytes: number;
    breakSeconds: number;
  }) => Promise<void>;
  onSessionAppended?: (
    session: CollectionSession,
    segment: Omit<CollectionVideoSegment, "createdAt">
  ) => Promise<void>;
}

function formatClock(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TimeLapseRecorder({
  collection,
  resumeSession = null,
  onCancelResume,
  onSessionSaved,
  onSessionAppended,
}: TimeLapseRecorderProps) {
  const isAppending = Boolean(resumeSession);
  const minRequiredSeconds = isAppending
    ? MIN_APPEND_SECONDS
    : MIN_SESSION_SECONDS;

  const [status, setStatus] = useState<
    | "idle"
    | "recording"
    | "paused"
    | "too_short"
    | "compiling"
    | "preview"
    | "uploading"
  >("idle");
  const [compileProgress, setCompileProgress] = useState(0);
  const [breakSeconds, setBreakSeconds] = useState(0); // current pause duration
  const [totalBreakSeconds, setTotalBreakSeconds] = useState(0); // cumulative break seconds logged this clip
  const [pendingGapSeconds, setPendingGapSeconds] = useState<number | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [finalBlob, setFinalBlob] = useState<Blob | null>(null);
  const [finalVideoDuration, setFinalVideoDuration] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [recoveredDraft, setRecoveredDraft] = useState<{
    elapsedSeconds: number;
    breakSeconds: number;
    frames?: Blob[];
    legacyBlob?: Blob;
    targetSessionId?: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const framesRef = useRef<Blob[]>([]);
  const mimeRef = useRef<string>("video/mp4");
  const startTimeRef = useRef<number>(0);
  const elapsedBeforePauseRef = useRef<number>(0);
  const totalBreakSecondsRef = useRef<number>(0);
  const clockTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const captureTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const breakTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const breakStartRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);

  // Reset long-break gap prompt whenever the user switches resume target
  useEffect(() => {
    setPendingGapSeconds(null);
  }, [resumeSession?.id]);

  // Check for an interrupted crash-recovered recording for this collection
  useEffect(() => {
    let active = true;
    void loadDraftBuffer().then((buf) => {
      if (!active || !buf || buf.collectionId !== collection.id) return;
      const minDraft = buf.targetSessionId
        ? MIN_APPEND_SECONDS
        : MIN_SESSION_SECONDS;
      if (buf.elapsedSeconds < minDraft) return;

      if (buf.frames && buf.frames.length > 0) {
        setRecoveredDraft({
          elapsedSeconds: buf.elapsedSeconds,
          breakSeconds: buf.breakSeconds || 0,
          frames: buf.frames,
          targetSessionId: buf.targetSessionId,
        });
      } else if (buf.chunks && buf.chunks.length > 0) {
        const blob = new Blob(buf.chunks, {
          type: buf.mimeType || "video/webm",
        });
        setRecoveredDraft({
          elapsedSeconds: buf.elapsedSeconds,
          breakSeconds: buf.breakSeconds || 0,
          legacyBlob: blob,
          targetSessionId: buf.targetSessionId,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [collection.id]);

  // Flush active recording draft to IndexedDB when closing or backgrounding the app
  useEffect(() => {
    const flushOnLeave = () => {
      if (framesRef.current.length === 0) return;
      const secs = isPausedRef.current
        ? elapsedBeforePauseRef.current
        : elapsedBeforePauseRef.current +
          Math.floor((Date.now() - startTimeRef.current) / 1000);
      if (secs <= 0) return;
      const activeBreak =
        isPausedRef.current && breakStartRef.current > 0
          ? Math.floor((Date.now() - breakStartRef.current) / 1000)
          : 0;
      void saveDraftBuffer({
        collectionId: collection.id,
        targetSessionId: resumeSession?.id,
        startedAt: startTimeRef.current,
        elapsedSeconds: secs,
        breakSeconds: totalBreakSecondsRef.current + activeBreak,
        mimeType: "video/mp4",
        frames: [...framesRef.current],
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushOnLeave();
    };
    window.addEventListener("pagehide", flushOnLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushOnLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [collection.id, resumeSession?.id]);

  // Cleanup camera & timers on unmount
  useEffect(() => {
    return () => {
      stopAllTimers();
      stopBreakTimer();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const stopAllTimers = () => {
    if (clockTimerRef.current) clearInterval(clockTimerRef.current);
    if (captureTimerRef.current) clearInterval(captureTimerRef.current);
    if (flushTimerRef.current) clearInterval(flushTimerRef.current);
    clockTimerRef.current = null;
    captureTimerRef.current = null;
    flushTimerRef.current = null;
  };

  const stopBreakTimer = () => {
    if (breakTimerRef.current) clearInterval(breakTimerRef.current);
    breakTimerRef.current = null;
  };

  // Work seconds only — excludes any time spent on break.
  const getCurrentElapsed = () =>
    isPausedRef.current
      ? elapsedBeforePauseRef.current
      : elapsedBeforePauseRef.current +
        Math.floor((Date.now() - startTimeRef.current) / 1000);

  const getCurrentTotalBreak = () => {
    const activePause =
      isPausedRef.current && breakStartRef.current > 0
        ? Math.floor((Date.now() - breakStartRef.current) / 1000)
        : 0;
    return totalBreakSecondsRef.current + activePause;
  };

  const persistDraft = (secs: number) => {
    if (framesRef.current.length === 0) return;
    void saveDraftBuffer({
      collectionId: collection.id,
      targetSessionId: resumeSession?.id,
      startedAt: startTimeRef.current,
      elapsedSeconds: secs,
      breakSeconds: getCurrentTotalBreak(),
      mimeType: "video/mp4",
      frames: [...framesRef.current],
    });
  };

  const commitActiveBreakIfPaused = () => {
    if (isPausedRef.current && breakStartRef.current > 0) {
      const pauseDur = Math.max(
        0,
        Math.floor((Date.now() - breakStartRef.current) / 1000)
      );
      totalBreakSecondsRef.current += pauseDur;
      setTotalBreakSeconds(totalBreakSecondsRef.current);
      breakStartRef.current = 0;
    }
  };

  const handlePauseClick = () => {
    const currentElapsed = getCurrentElapsed();
    elapsedBeforePauseRef.current = currentElapsed;
    isPausedRef.current = true;
    setElapsedSeconds(currentElapsed);
    stopAllTimers();
    persistDraft(currentElapsed);

    breakStartRef.current = Date.now();
    setBreakSeconds(0);
    stopBreakTimer();
    breakTimerRef.current = setInterval(() => {
      setBreakSeconds(Math.floor((Date.now() - breakStartRef.current) / 1000));
    }, 1000);
    setStatus("paused");
  };

  const handleResumeFromBreak = () => {
    commitActiveBreakIfPaused();
    stopBreakTimer();
    setBreakSeconds(0);
    void startRecording(true);
  };

  const handleStartClick = () => {
    if (resumeSession) {
      const segs = getSessionSegments(resumeSession);
      const lastSavedAt =
        segs[segs.length - 1]?.createdAt || resumeSession.createdAt;
      const gapSecs = Math.max(0, Math.floor((Date.now() - lastSavedAt) / 1000));
      if (gapSecs >= LONG_BREAK_THRESHOLD_SECONDS) {
        setPendingGapSeconds(gapSecs);
        return;
      }
    }
    void startRecording(false, 0);
  };

  const handleGapChoice = (countAsLongBreak: boolean) => {
    const addedBreak =
      countAsLongBreak && pendingGapSeconds ? pendingGapSeconds : 0;
    setPendingGapSeconds(null);
    void startRecording(false, addedBreak);
  };

  const captureSingleFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, TIMELAPSE_WIDTH, TIMELAPSE_HEIGHT);

    canvas.toBlob(
      (blob) => {
        if (blob && blob.size > 0) {
          framesRef.current.push(blob);
          setFrameCount(framesRef.current.length);
        }
      },
      "image/jpeg",
      JPEG_QUALITY
    );
  };

  const startRecording = async (
    resumeExisting = false,
    initialBreakSeconds = 0
  ) => {
    setError(null);
    setRecoveredDraft(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera unavailable in this browser.");
      return;
    }

    try {
      if (!resumeExisting) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 360 },
            facingMode,
          },
          audio: false,
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const canvas = canvasRef.current;
        if (!canvas) throw new Error("Canvas not ready.");
        canvas.width = TIMELAPSE_WIDTH;
        canvas.height = TIMELAPSE_HEIGHT;

        framesRef.current = [];
        setFrameCount(0);
        elapsedBeforePauseRef.current = 0;
        setElapsedSeconds(0);
        totalBreakSecondsRef.current = initialBreakSeconds;
        setTotalBreakSeconds(initialBreakSeconds);

        // Capture initial snapshot once the first camera frame is ready
        setTimeout(() => {
          captureSingleFrame();
        }, 180);
      }

      startTimeRef.current = Date.now();
      isPausedRef.current = false;
      setStatus("recording");

      clockTimerRef.current = setInterval(() => {
        setElapsedSeconds(getCurrentElapsed());
      }, 1000);

      captureTimerRef.current = setInterval(() => {
        captureSingleFrame();
      }, CAPTURE_INTERVAL_MS);

      flushTimerRef.current = setInterval(() => {
        persistDraft(getCurrentElapsed());
      }, 30_000);
    } catch {
      setError("Camera permission denied.");
      setStatus("idle");
    }
  };

  const handleStopClick = () => {
    commitActiveBreakIfPaused();
    const currentElapsed = getCurrentElapsed();
    elapsedBeforePauseRef.current = currentElapsed;
    isPausedRef.current = true;
    setElapsedSeconds(currentElapsed);
    stopAllTimers();
    stopBreakTimer();
    setBreakSeconds(0);

    if (currentElapsed < minRequiredSeconds) {
      setStatus("too_short");
      return;
    }

    void finalizeRecording(framesRef.current);
  };

  const finalizeRecording = async (framesToEncode: Blob[]) => {
    // Capture one final frame if stream is still live
    if (streamRef.current && videoRef.current && videoRef.current.readyState >= 2) {
      captureSingleFrame();
      await new Promise((r) => setTimeout(r, 80));
    }

    // Release webcam immediately so the camera LED turns off while compiling
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    if (framesToEncode.length === 0) {
      setError("No frames were captured.");
      setStatus("idle");
      return;
    }

    setStatus("compiling");
    setCompileProgress(0);
    setError(null);

    try {
      const encoded = await encodeTimeLapseFrames(framesToEncode, (pct) => {
        setCompileProgress(pct);
      });
      mimeRef.current = encoded.mimeType;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(encoded.blob);
      setFinalBlob(encoded.blob);
      setFinalVideoDuration(encoded.durationSeconds);
      setPreviewUrl(url);
      setStatus("preview");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to compile time-lapse."
      );
      setStatus("idle");
    }
  };

  const handleDiscard = () => {
    stopAllTimers();
    stopBreakTimer();
    isPausedRef.current = false;
    breakStartRef.current = 0;
    totalBreakSecondsRef.current = 0;
    setBreakSeconds(0);
    setTotalBreakSeconds(0);
    setPendingGapSeconds(null);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    framesRef.current = [];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFinalBlob(null);
    setFinalVideoDuration(1);
    setElapsedSeconds(0);
    setFrameCount(0);
    setCompileProgress(0);
    setRecoveredDraft(null);
    setError(null);
    setStatus("idle");
    void clearDraftBuffer();
  };

  const handleSave = async () => {
    if (!finalBlob) return;
    setStatus("uploading");
    setError(null);

    const ext = mimeRef.current.includes("mp4") ? "mp4" : "webm";
    const localBlobKey = `tl_${collection.id}_${Date.now()}`;
    const videoDurationSeconds = Math.max(1, finalVideoDuration);

    try {
      // Always cache locally in IndexedDB as instant/offline copy
      await saveLocalVideo(localBlobKey, finalBlob);

      let videoUrl = "";
      try {
        const file = new File([finalBlob], `${localBlobKey}.${ext}`, {
          type: finalBlob.type || mimeRef.current,
        });
        const uploaded = await upload(
          `timelapses/${collection.id}/${localBlobKey}.${ext}`,
          file,
          {
            access: "public",
            handleUploadUrl: "/api/collections/upload",
          }
        );
        videoUrl = uploaded.url;
      } catch {
        // Fallback cleanly to local IndexedDB copy if offline or Blob unreachable
        videoUrl = "";
      }

      if (resumeSession && onSessionAppended) {
        await onSessionAppended(resumeSession, {
          durationSeconds: elapsedSeconds,
          videoDurationSeconds,
          videoUrl,
          localBlobKey,
          sizeBytes: finalBlob.size,
          breakSeconds: totalBreakSecondsRef.current,
        });
      } else {
        await onSessionSaved({
          durationSeconds: elapsedSeconds,
          videoDurationSeconds,
          videoUrl,
          localBlobKey,
          sizeBytes: finalBlob.size,
          breakSeconds: totalBreakSecondsRef.current,
        });
      }

      handleDiscard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save session.");
      setStatus("preview");
    }
  };

  const useRecoveredDraft = async () => {
    if (!recoveredDraft) return;
    setElapsedSeconds(recoveredDraft.elapsedSeconds);
    totalBreakSecondsRef.current = recoveredDraft.breakSeconds;
    setTotalBreakSeconds(recoveredDraft.breakSeconds);

    if (recoveredDraft.frames && recoveredDraft.frames.length > 0) {
      const frames = recoveredDraft.frames;
      setRecoveredDraft(null);
      await finalizeRecording(frames);
      return;
    }

    if (recoveredDraft.legacyBlob) {
      const url = URL.createObjectURL(recoveredDraft.legacyBlob);
      mimeRef.current = recoveredDraft.legacyBlob.type || "video/webm";
      setFinalBlob(recoveredDraft.legacyBlob);
      setFinalVideoDuration(
        Math.max(1, Math.round(recoveredDraft.elapsedSeconds / 120))
      );
      setPreviewUrl(url);
      setRecoveredDraft(null);
      setStatus("preview");
    }
  };

  const minProgressPct = Math.min(
    100,
    Math.round((elapsedSeconds / minRequiredSeconds) * 100)
  );
  const reachedMin = elapsedSeconds >= minRequiredSeconds;
  const estVideoSec = Math.max(1, Math.round(frameCount / TIMELAPSE_FPS));

  return (
    <section className="space-y-3 pt-4 md:pt-0 border-t md:border-t-0 border-[#ebebeb]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xs sm:text-sm font-semibold text-[#171717]">
            {isAppending ? "Resume recording" : "Record"}
          </h2>
          <span className="text-[11px] font-mono text-[#a8a8a8]">
            {isAppending ? "120× · adding clip" : "120× · 5m min"}
          </span>
        </div>

        {status === "idle" && (
          <button
            type="button"
            onClick={() =>
              setFacingMode((m) => (m === "user" ? "environment" : "user"))
            }
            title="Switch camera"
            className="p-1 text-[#737373] hover:text-[#171717] transition-colors cursor-pointer"
          >
            <SwitchCamera className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Active Resume Target Banner */}
      {resumeSession && (
        <div className="px-3 py-2 rounded-[6px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[#171717] truncate">
            Adding to {resumeSession.date} ·{" "}
            {formatDurationShort(resumeSession.durationSeconds)} logged
          </span>
          {status === "idle" && onCancelResume && (
            <button
              type="button"
              onClick={onCancelResume}
              title="Start a new recording instead"
              className="p-0.5 text-[#737373] hover:text-[#171717] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Hidden offscreen snapshot canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Crash-recovered session prompt */}
      {status === "idle" && recoveredDraft && (
        <div className="p-3 rounded-[6px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[#171717]">
            Recovered {formatDurationShort(recoveredDraft.elapsedSeconds)}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setRecoveredDraft(null);
                void clearDraftBuffer();
              }}
              className="px-2 py-1 text-[11px] font-mono text-[#737373] hover:text-[#171717] cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={() => void useRecoveredDraft()}
              className="px-2.5 py-1 text-[11px] font-mono text-white bg-[#2da44e] rounded-[4px] cursor-pointer"
            >
              Preview
            </button>
          </div>
        </div>
      )}

      {/* Live Camera / Preview Viewport */}
      <div className="relative aspect-video w-full rounded-[6px] overflow-hidden bg-[#171717] border border-[#d8dee4]">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`w-full h-full object-cover transition-opacity duration-150 ${
            status === "recording" || status === "too_short" || status === "paused"
              ? "block"
              : "hidden"
          } ${status === "paused" ? "opacity-30" : "opacity-100"}`}
        />

        {status === "preview" && previewUrl && (
          <video
            src={previewUrl}
            controls
            playsInline
            loop
            className="w-full h-full object-cover"
          />
        )}

        {status === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
            {pendingGapSeconds !== null ? (
              <div className="space-y-2.5 max-w-xs">
                <p className="text-xs text-white font-medium">
                  {formatDurationShort(pendingGapSeconds)} since last clip
                </p>
                <p className="text-[11px] font-mono text-[#d4d4d4]">
                  Were you on a long break or doing something else?
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleGapChoice(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#9a6700] hover:bg-[#7d5300] rounded-[6px] transition-all active:scale-95 cursor-pointer"
                  >
                    <Coffee className="w-3.5 h-3.5" />
                    <span>
                      Long break (+{formatDurationShort(pendingGapSeconds)})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGapChoice(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] transition-all active:scale-95 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Doing something else</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleStartClick}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] transition-all active:scale-95 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>
                    {isAppending
                      ? `Resume ${collection.name}`
                      : `Start ${collection.name}`}
                  </span>
                </button>
                <span className="text-[11px] font-mono text-[#a8a8a8]">
                  2 min work = 1 sec video · 2h = 1 min
                </span>
              </>
            )}
          </div>
        )}

        {status === "compiling" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#171717]/85 text-white text-xs font-mono">
            <Loader2 className="w-5 h-5 animate-spin text-[#2da44e]" />
            <span>Compiling 120× video… {compileProgress}%</span>
          </div>
        )}

        {status === "uploading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#171717]/80 text-white text-xs font-mono">
            <Loader2 className="w-5 h-5 animate-spin text-[#2da44e]" />
            <span>Uploading time-lapse...</span>
          </div>
        )}

        {/* Live Recording HUD */}
        {status === "recording" && (
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-black/70 text-white">
              <span className="w-2 h-2 rounded-full bg-[#cf222e] animate-pulse" />
              <span>{formatClock(elapsedSeconds)}</span>
            </span>
            <span className="px-2 py-0.5 rounded-[4px] bg-black/70 text-[#d4d4d4]">
              {frameCount}f · ~{estVideoSec}s
              {totalBreakSeconds > 0
                ? ` · ${formatDurationShort(totalBreakSeconds)} break`
                : ""}
            </span>
          </div>
        )}

        {/* Break HUD */}
        {status === "paused" && (
          <>
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-black/70 text-white">
                <Pause className="w-2.5 h-2.5 fill-current" />
                <span>{formatClock(elapsedSeconds)}</span>
              </span>
              <span className="px-2 py-0.5 rounded-[4px] bg-black/70 text-[#d4d4d4]">
                {frameCount}f · ~{estVideoSec}s
              </span>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white">
              <Coffee className="w-5 h-5 text-[#d4d4d4]" />
              <span className="text-xs font-medium">On break</span>
              <span className="text-[11px] font-mono text-[#d4d4d4]">
                {formatClock(breakSeconds)}
                {totalBreakSeconds > 0
                  ? ` · ${formatDurationShort(
                      totalBreakSeconds + breakSeconds
                    )} total`
                  : ""}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Controls below viewport */}
      {status === "recording" && (
        <div className="space-y-2">
          <div className="w-full h-1 bg-[#ebedf0] rounded-[2px] overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${minProgressPct}%`,
                backgroundColor: reachedMin ? "#2da44e" : "#d97706",
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-[#737373]">
              {reachedMin
                ? isAppending
                  ? "Ready to add"
                  : "Ready to finish"
                : `${formatClock(minRequiredSeconds - elapsedSeconds)} until ${
                    isAppending ? "10s" : "5m"
                  } min`}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePauseClick}
                title="Pause for a break"
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#171717] bg-white hover:bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
              >
                <Pause className="w-3 h-3 fill-current" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={handleStopClick}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-[#cf222e] hover:bg-[#a40e26] rounded-[4px] transition-all active:scale-95 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {status === "paused" && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[#737373]">
            Timer paused · {formatClock(elapsedSeconds)} logged
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleStopClick}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#cf222e] bg-white hover:bg-[#fff5f5] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </button>
            <button
              type="button"
              onClick={handleResumeFromBreak}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[4px] transition-all active:scale-95 cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Resume</span>
            </button>
          </div>
        </div>
      )}

      {status === "too_short" && (
        <div className="flex items-center justify-between gap-2 text-xs font-mono">
          <span className="text-[#9a6700]">
            {formatClock(elapsedSeconds)} / {formatClock(minRequiredSeconds)} min
            required
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDiscard}
              className="px-2 py-1 text-[#737373] hover:text-[#cf222e] cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={() => void startRecording(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-white bg-[#2da44e] rounded-[4px] cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Resume</span>
            </button>
          </div>
        </div>
      )}

      {status === "preview" && finalBlob && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[#525252]">
            {formatDurationShort(elapsedSeconds)} → {finalVideoDuration}s
            {totalBreakSeconds > 0
              ? ` · ${formatDurationShort(totalBreakSeconds)} break`
              : ""}{" "}
            · {formatBytes(finalBlob.size)}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono text-[#737373] hover:text-[#cf222e] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Discard</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[4px] transition-all active:scale-95 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Save</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="text-[11px] font-mono text-[#cf222e]">{error}</p>
      )}
    </section>
  );
}
