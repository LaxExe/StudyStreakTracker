"use client";

import React, { useMemo, useRef, useState } from "react";
import { Mic, Square, Plus, X, Send, Loader2, Check } from "lucide-react";
import { ActivityLog, Category } from "@/types/tracker";
import { toLocalDateString } from "@/lib/stats";

interface DailyHighlightsCardProps {
  categories: Category[];
  todayLogs: ActivityLog[];
  onSaveLogs: (
    items: {
      text: string;
      categoryId: string;
      categoryName: string;
      source: "voice" | "text";
    }[],
    encouragement?: string
  ) => Promise<void>;
}

const PLACEHOLDERS = [
  "Something meaningful you did today…",
  "Another win, big or small…",
  "One more thing worth noting…",
  "Anything else you made progress on?",
  "One more highlight from today…",
];

export default function DailyHighlightsCard({
  categories,
  todayLogs,
  onSaveLogs,
}: DailyHighlightsCardProps) {
  const [highlights, setHighlights] = useState<string[]>(["", "", ""]);
  const [showFormWhenLogged, setShowFormWhenLogged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [processingVoice, setProcessingVoice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const todayStr = useMemo(() => toLocalDateString(), []);
  const categoryColorMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const hasLoggedToday = todayLogs.length > 0;
  const isFormVisible = !hasLoggedToday || showFormWhenLogged;
  const minRequired = hasLoggedToday ? 1 : 3;
  const filledCount = highlights.filter((h) => h.trim().length > 0).length;

  const updateRow = (idx: number, val: string) => {
    setHighlights((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const addRow = () => {
    if (highlights.length >= 5) return;
    setHighlights((prev) => [...prev, ""]);
  };

  const removeRow = (idx: number) => {
    if (highlights.length <= minRequired) return;
    setHighlights((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = highlights.map((h) => h.trim()).filter(Boolean);
    if (trimmed.length < minRequired) {
      setError(
        minRequired === 3
          ? "Write at least 3 meaningful things you did today."
          : "Write at least 1 highlight to add."
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/ai/categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          highlights: trimmed,
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description,
          })),
        }),
      });

      const data = (await res.json()) as {
        items?: { text: string; categoryId: string; categoryName: string }[];
        encouragement?: string;
        error?: string;
      };

      if (!res.ok || !data.items) {
        throw new Error(data.error || "AI categorization failed.");
      }

      await onSaveLogs(
        data.items.map((item) => ({
          ...item,
          source: "text" as const,
        })),
        data.encouragement
      );

      setHighlights(["", "", ""]);
      setShowFormWhenLogged(false);
      setVoiceNote(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log highlights.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVoiceRecording = async () => {
    setError(null);
    setVoiceNote(null);

    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Audio recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size === 0) return;

        setProcessingVoice(true);
        try {
          const formData = new FormData();
          formData.append("audio", blob, "voice-log.webm");
          formData.append(
            "categories",
            JSON.stringify(
              categories.map((c) => ({
                id: c.id,
                name: c.name,
                description: c.description,
              }))
            )
          );

          const res = await fetch("/api/ai/voice", {
            method: "POST",
            body: formData,
          });
          const data = (await res.json()) as {
            transcript?: string;
            items?: {
              text: string;
              categoryId: string;
              categoryName: string;
            }[];
            error?: string;
          };

          if (!res.ok || !data.items) {
            throw new Error(data.error || "AI voice logging failed.");
          }

          if (data.items.length === 0) {
            setError("No activities detected in that recording. Try again.");
            return;
          }

          await onSaveLogs(
            data.items.map((item) => ({
              ...item,
              source: "voice" as const,
            }))
          );
          setVoiceNote(
            `Logged ${data.items.length} ${
              data.items.length === 1 ? "highlight" : "highlights"
            } from voice.`
          );
          setShowFormWhenLogged(false);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to process voice recording."
          );
        } finally {
          setProcessingVoice(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError("Microphone permission denied or unavailable.");
      setIsRecording(false);
    }
  };

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-[#f6f8fa] border-b border-[#d8dee4] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#171717]">
            Today&apos;s highlights
          </span>
          <span className="text-[11px] font-mono text-[#737373]">
            {todayStr}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleVoiceRecording()}
            disabled={processingVoice || submitting}
            className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[4px] border transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
              isRecording
                ? "bg-[#cf222e] hover:bg-[#a40e26] text-white border-[#a40e26]"
                : "bg-white hover:bg-[#eef1f4] text-[#171717] border-[#d8dee4]"
            }`}
          >
            {isRecording && (
              <span
                className="absolute inset-0 rounded-[4px] border-2 border-[#cf222e] animate-pulseRing pointer-events-none"
                aria-hidden="true"
              />
            )}
            {processingVoice ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2da44e]" />
                <span>Processing…</span>
              </>
            ) : isRecording ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-[#2da44e]" />
                <span>Speak</span>
              </>
            )}
          </button>

          {hasLoggedToday && (
            <button
              type="button"
              onClick={() => {
                setShowFormWhenLogged((v) => !v);
                setHighlights([""]);
                setError(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#525252] hover:text-[#171717] bg-white border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
            >
              {showFormWhenLogged ? (
                <>
                  <X className="w-3 h-3" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3" />
                  <span>Add more</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Already logged today summary */}
      {hasLoggedToday && !showFormWhenLogged && (
        <div className="p-4 space-y-2.5 animate-fadeIn">
          <div className="flex items-center gap-1.5 text-xs font-mono text-[#1f883d]">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              {todayLogs.length}{" "}
              {todayLogs.length === 1 ? "highlight" : "highlights"} logged today
            </span>
          </div>

          <ul className="divide-y divide-[#ebebeb] border border-[#ebebeb] rounded-[4px] bg-[#fafafa]">
            {todayLogs.map((item, idx) => (
              <li
                key={item.id}
                className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[11px] font-mono text-[#a8a8a8] w-4 text-right shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-[#171717] truncate">{item.text}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono bg-white border border-[#d8dee4] rounded-[4px] text-[#525252] shrink-0">
                  <span
                    className="w-2 h-2 rounded-[2px]"
                    style={{
                      backgroundColor:
                        categoryColorMap.get(item.categoryId) || "#2da44e",
                    }}
                  />
                  {item.categoryName}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Highlights Input Form (3–5 meaningful things) */}
      {isFormVisible && (
        <form onSubmit={handleSubmit} className="p-4 space-y-3 animate-fadeIn">
          <div className="divide-y divide-[#ebebeb]">
            {highlights.map((val, i) => (
              <div
                key={i}
                className="group flex items-center gap-3 py-2.5 first:pt-0 focus-within:border-[#171717]"
              >
                <span className="text-[11px] font-mono text-[#a8a8a8] w-4 text-right shrink-0 select-none">
                  {i + 1}
                </span>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => updateRow(i, e.target.value)}
                  placeholder={PLACEHOLDERS[i] || PLACEHOLDERS[2]}
                  aria-label={`Highlight ${i + 1}`}
                  disabled={submitting || processingVoice}
                  className="flex-1 bg-transparent border-none outline-none text-sm text-[#171717] placeholder:text-[#a8a8a8]"
                />
                {highlights.length > minRequired && (
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    aria-label={`Remove highlight ${i + 1}`}
                    className="opacity-0 group-hover:opacity-100 text-[#a8a8a8] hover:text-[#171717] transition-opacity cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#ebebeb] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {highlights.length < 5 && (
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#525252] hover:text-[#171717] bg-[#f6f8fa] hover:bg-[#eef1f4] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add highlight</span>
                </button>
              )}

              <span className="text-[11px] font-mono text-[#737373]">
                {filledCount < minRequired
                  ? `${filledCount} of ${minRequired} minimum`
                  : `${filledCount} ${
                      filledCount === 1 ? "highlight" : "highlights"
                    }`}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || processingVoice || filledCount < minRequired}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] shadow-2xs transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Categorizing…</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{hasLoggedToday ? "Add to today" : "Log my day"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {voiceNote && (
        <div className="px-4 py-2 bg-[#dafbe1]/60 border-t border-[#aceebb] text-xs font-mono text-[#1f883d]">
          {voiceNote}
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 bg-[#ffebe9] border-t border-[#ff8182]/40 text-xs text-[#cf222e] font-medium">
          {error}
        </div>
      )}
    </section>
  );
}
