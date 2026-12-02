"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  CollectionSession,
  formatDurationShort,
  getSessionSegments,
} from "@/types/collection";
import { formatDateHeading } from "@/lib/stats";
import { getLocalVideoBlob } from "@/lib/videoDb";

interface SessionVideoCardProps {
  session: CollectionSession;
  isResuming: boolean;
  onResume: (session: CollectionSession) => void;
  onDelete: (session: CollectionSession) => Promise<void>;
}

function SessionVideoCard({
  session,
  isResuming,
  onResume,
  onDelete,
}: SessionVideoCardProps) {
  const segments = useMemo(() => getSessionSegments(session), [session]);
  const [partUrls, setPartUrls] = useState<string[]>(() =>
    segments.map((seg) => seg.videoUrl || "")
  );
  const [activePart, setActivePart] = useState(0);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const autoPlayNextRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const createdObjectUrls: string[] = [];

    const resolveAll = async () => {
      const resolved = await Promise.all(
        segments.map(async (seg) => {
          if (seg.videoUrl) return seg.videoUrl;
          if (seg.localBlobKey) {
            const blob = await getLocalVideoBlob(seg.localBlobKey);
            if (blob) {
              const objUrl = URL.createObjectURL(blob);
              createdObjectUrls.push(objUrl);
              return objUrl;
            }
          }
          return "";
        })
      );
      if (!cancelled) {
        setPartUrls(resolved);
        setActivePart((prev) =>
          resolved.length === 0 ? 0 : Math.min(prev, resolved.length - 1)
        );
      }
    };

    void resolveAll();
    return () => {
      cancelled = true;
      for (const u of createdObjectUrls) {
        URL.revokeObjectURL(u);
      }
    };
  }, [segments]);

  const currentSrc = partUrls[activePart] || "";
  const activeSegment = segments[activePart];
  const isArchivedFootage = Boolean(
    activeSegment &&
      !activeSegment.videoUrl &&
      !activeSegment.localBlobKey &&
      activeSegment.sizeBytes === 0
  );

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, currentSrc]);

  useEffect(() => {
    if (autoPlayNextRef.current && videoRef.current && currentSrc) {
      autoPlayNextRef.current = false;
      videoRef.current.playbackRate = speed;
      void videoRef.current.play().catch(() => {
        // ignore autoplay restrictions
      });
    }
  }, [currentSrc, speed]);

  const handleVideoEnded = () => {
    if (segments.length <= 1) return;
    const nextIdx = (activePart + 1) % segments.length;
    autoPlayNextRef.current = true;
    setActivePart(nextIdx);
  };

  return (
    <div className="space-y-1.5 py-2.5">
      <div
        className={`relative aspect-video w-full rounded-[6px] overflow-hidden bg-[#171717] border transition-colors ${
          isResuming ? "border-[#2da44e] ring-1 ring-[#2da44e]" : "border-[#d8dee4]"
        }`}
      >
        {currentSrc ? (
          <video
            ref={videoRef}
            key={currentSrc}
            src={currentSrc}
            controls
            playsInline
            loop={segments.length <= 1}
            onEnded={handleVideoEnded}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center px-4 text-center text-xs font-mono text-[#737373]">
            {isArchivedFootage
              ? "Old footage cleared (800 MB limit) · hours & plant kept"
              : "Video unavailable on this device"}
          </div>
        )}

        {segments.length > 1 && (
          <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded-[4px] bg-black/70 text-[10px] font-mono text-white">
            Part {activePart + 1}/{segments.length}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <span className="text-[#525252]">
            {formatDurationShort(session.durationSeconds)} →{" "}
            {session.videoDurationSeconds}s
            {session.breakSeconds && session.breakSeconds > 0
              ? ` · ${formatDurationShort(session.breakSeconds)} break`
              : ""}
          </span>

          {segments.length > 1 && (
            <div className="flex items-center gap-0.5">
              {segments.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    autoPlayNextRef.current = false;
                    setActivePart(idx);
                  }}
                  title={`Play part ${idx + 1}`}
                  className={`px-1.5 py-0.5 rounded-[3px] text-[10px] cursor-pointer transition-colors ${
                    activePart === idx
                      ? "bg-[#171717] text-white"
                      : "text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onResume(session)}
            title="Add more time onto this recording"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border transition-all active:scale-95 cursor-pointer ${
              isResuming
                ? "bg-[#2da44e] text-white border-[#1b7f37]"
                : "bg-white text-[#171717] border-[#d8dee4] hover:bg-[#f6f8fa]"
            }`}
          >
            <Plus className="w-3 h-3" />
            <span>{isResuming ? "Adding" : "Resume"}</span>
          </button>

          {([1, 2, 4] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`px-1.5 py-0.5 rounded-[3px] cursor-pointer transition-colors ${
                speed === s
                  ? "bg-[#171717] text-white"
                  : "text-[#737373] hover:text-[#171717]"
              }`}
            >
              {s}×
            </button>
          ))}

          {confirmingDelete ? (
            <div className="flex items-center gap-1 pl-1">
              <span className="text-[10px] font-mono text-[#cf222e]">
                Delete{segments.length > 1 ? ` ${segments.length} parts` : ""}?
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmingDelete(false)}
                className="px-1.5 py-0.5 text-[10px] font-mono text-[#525252] bg-[#f6f8fa] border border-[#d8dee4] rounded-[3px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await onDelete(session);
                  } finally {
                    setDeleting(false);
                    setConfirmingDelete(false);
                  }
                }}
                className="px-1.5 py-0.5 text-[10px] font-mono text-white bg-[#cf222e] hover:bg-[#a40e26] rounded-[3px] transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {deleting ? "..." : "Delete"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              title="Delete time-lapse"
              className="p-1 text-[#a8a8a8] hover:text-[#cf222e] rounded-[4px] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface CollectionDayViewerProps {
  selectedDate: string;
  sessions: CollectionSession[];
  activeResumeSessionId?: string | null;
  onResumeSession: (session: CollectionSession) => void;
  onDeleteSession: (session: CollectionSession) => Promise<void>;
}

export default function CollectionDayViewer({
  selectedDate,
  sessions,
  activeResumeSessionId,
  onResumeSession,
  onDeleteSession,
}: CollectionDayViewerProps) {
  const daySessions = sessions
    .filter((s) => s.date === selectedDate)
    .sort((a, b) => b.createdAt - a.createdAt);

  const totalSec = daySessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const totalBreakSec = daySessions.reduce(
    (acc, s) => acc + (s.breakSeconds || 0),
    0
  );

  return (
    <section className="pt-4 border-t border-[#ebebeb] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#171717]">
          {formatDateHeading(selectedDate)}
        </span>
        <span className="text-[11px] font-mono text-[#a8a8a8]">
          {daySessions.length > 0
            ? `${formatDurationShort(totalSec)}${
                totalBreakSec > 0
                  ? ` · ${formatDurationShort(totalBreakSec)} break`
                  : ""
              }`
            : "0"}
        </span>
      </div>

      {daySessions.length === 0 ? (
        <p className="py-4 text-xs font-mono text-[#a8a8a8]">
          No time-lapses recorded
        </p>
      ) : (
        <div className="divide-y divide-[#ebebeb]">
          {daySessions.map((session) => (
            <SessionVideoCard
              key={session.id}
              session={session}
              isResuming={activeResumeSessionId === session.id}
              onResume={onResumeSession}
              onDelete={onDeleteSession}
            />
          ))}
        </div>
      )}
    </section>
  );
}
