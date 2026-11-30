"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Mic,
  Square,
  Plus,
  X,
  Loader2,
  Check,
  Trash2,
  Pencil,
} from "lucide-react";
import { ActivityLog, Category } from "@/types/tracker";
import WeightPieControl from "@/components/WeightPieControl";

interface DraftItem {
  id: string;
  text: string;
  categoryId: string;
  categoryName: string;
  weight: number;
  source: "voice" | "text";
}

interface InputRow {
  text: string;
  weight: number;
}

interface DailyHighlightsCardProps {
  categories: Category[];
  todayLogs: ActivityLog[];
  onSaveLogs: (
    items: {
      text: string;
      categoryId: string;
      categoryName: string;
      weight: number;
      source: "voice" | "text";
    }[]
  ) => Promise<void>;
  onUpdateLog: (
    logId: string,
    patch: Partial<Pick<ActivityLog, "text" | "categoryId" | "categoryName" | "weight">>
  ) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
}

export default function DailyHighlightsCard({
  categories,
  todayLogs,
  onSaveLogs,
  onUpdateLog,
  onDeleteLog,
}: DailyHighlightsCardProps) {
  const [rows, setRows] = useState<InputRow[]>([
    { text: "", weight: 5 },
    { text: "", weight: 5 },
    { text: "", weight: 5 },
  ]);
  const [drafts, setDrafts] = useState<DraftItem[] | null>(null);
  const [showFormWhenLogged, setShowFormWhenLogged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [processingVoice, setProcessingVoice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline editing for already-saved today logs
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editCatId, setEditCatId] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const todayShort = useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
    []
  );

  const hasLoggedToday = todayLogs.length > 0;
  const isFormVisible = !drafts && (!hasLoggedToday || showFormWhenLogged);
  const minRequired = hasLoggedToday ? 1 : 3;
  const filledCount = rows.filter((r) => r.text.trim().length > 0).length;

  const updateRowText = (idx: number, text: string) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, text } : r)));
  };

  const updateRowWeight = (idx: number, weight: number) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, weight } : r)));
  };

  const addRow = () => {
    if (rows.length >= 5) return;
    setRows((prev) => [...prev, { text: "", weight: 5 }]);
  };

  const removeRow = (idx: number) => {
    if (rows.length <= minRequired) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  // Text submit -> AI categorize -> enter Draft Review to confirm
  const handleCategorizeText = async (e: React.FormEvent) => {
    e.preventDefault();
    const validRows = rows
      .map((r) => ({ text: r.text.trim(), weight: r.weight }))
      .filter((r) => r.text.length > 0);

    if (validRows.length < minRequired) {
      setError(`Add at least ${minRequired}.`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/ai/categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          highlights: validRows.map((r) => r.text),
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description,
          })),
        }),
      });

      const data = (await res.json()) as {
        items?: { text: string; categoryId: string; categoryName: string }[];
        error?: string;
      };

      if (!res.ok || !data.items) {
        throw new Error(data.error || "Categorization failed.");
      }

      const nextDrafts: DraftItem[] = data.items.map((item, idx) => ({
        id: `draft_${Date.now()}_${idx}`,
        text: item.text,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        weight: validRows[idx]?.weight ?? 5,
        source: "text",
      }));

      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to categorize.");
    } finally {
      setSubmitting(false);
    }
  };

  // Voice recording -> AI transcribe + categorize + weight -> enter Draft Review
  const toggleVoiceRecording = async () => {
    setError(null);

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
      setError("Audio recording unavailable.");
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
            items?: {
              text: string;
              categoryId: string;
              categoryName: string;
              weight: number;
            }[];
            error?: string;
          };

          if (!res.ok || !data.items) {
            throw new Error(data.error || "Voice logging failed.");
          }

          if (data.items.length === 0) {
            setError("Nothing detected.");
            return;
          }

          const voiceDrafts: DraftItem[] = data.items.map((item, idx) => ({
            id: `voice_${Date.now()}_${idx}`,
            text: item.text,
            categoryId: item.categoryId,
            categoryName: item.categoryName,
            weight: item.weight || 5,
            source: "voice",
          }));

          setDrafts((prev) => (prev ? [...prev, ...voiceDrafts] : voiceDrafts));
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Voice logging failed."
          );
        } finally {
          setProcessingVoice(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError("Mic access denied.");
      setIsRecording(false);
    }
  };

  // Draft Review actions
  const updateDraft = (id: string, patch: Partial<DraftItem>) => {
    setDrafts((prev) =>
      prev ? prev.map((d) => (d.id === id ? { ...d, ...patch } : d)) : prev
    );
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => {
      if (!prev) return null;
      const next = prev.filter((d) => d.id !== id);
      return next.length > 0 ? next : null;
    });
  };

  const addDraftRow = () => {
    const fallback = categories[0];
    if (!fallback) return;
    setDrafts((prev) => [
      ...(prev || []),
      {
        id: `draft_${Date.now()}`,
        text: "",
        categoryId: fallback.id,
        categoryName: fallback.name,
        weight: 5,
        source: "text",
      },
    ]);
  };

  const handleConfirmDrafts = async () => {
    if (!drafts) return;
    const valid = drafts.filter((d) => d.text.trim().length > 0);
    if (valid.length === 0) {
      setDrafts(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSaveLogs(
        valid.map((d) => ({
          text: d.text.trim(),
          categoryId: d.categoryId,
          categoryName: d.categoryName,
          weight: d.weight,
          source: d.source,
        }))
      );
      setDrafts(null);
      setRows([
        { text: "", weight: 5 },
        { text: "", weight: 5 },
        { text: "", weight: 5 },
      ]);
      setShowFormWhenLogged(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  };

  // Inline edit saved log
  const startEditingLog = (log: ActivityLog) => {
    setEditingLogId(log.id);
    setEditText(log.text);
    setEditCatId(log.categoryId);
  };

  const saveEditedLog = async (logId: string) => {
    const cat = categoryMap.get(editCatId);
    if (!editText.trim()) return;
    await onUpdateLog(logId, {
      text: editText.trim(),
      categoryId: cat?.id || editCatId,
      categoryName: cat?.name || "Study",
    });
    setEditingLogId(null);
  };

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-visible">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#f6f8fa] border-b border-[#d8dee4] rounded-t-[6px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#171717]">
            {drafts ? "Confirm" : "Today"}
          </span>
          <span className="text-[11px] font-mono text-[#737373]">
            {drafts ? `${drafts.length}` : todayShort}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void toggleVoiceRecording()}
            disabled={processingVoice || submitting}
            className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[4px] border transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
              isRecording
                ? "bg-[#cf222e] text-white border-[#a40e26]"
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
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2da44e]" />
            ) : isRecording ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Mic className="w-3.5 h-3.5 text-[#2da44e]" />
            )}
            <span>
              {processingVoice ? "..." : isRecording ? "Stop" : "Speak"}
            </span>
          </button>

          {hasLoggedToday && !drafts && (
            <button
              type="button"
              onClick={() => {
                setShowFormWhenLogged((v) => !v);
                setRows([{ text: "", weight: 5 }]);
                setError(null);
              }}
              aria-label={showFormWhenLogged ? "Close" : "Add more"}
              className="p-1 text-[#525252] hover:text-[#171717] bg-white border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
            >
              {showFormWhenLogged ? (
                <X className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* DRAFT REVIEW & CONFIRM MODE (after speaking or categorizing) */}
      {drafts && (
        <div className="p-3.5 space-y-2.5 animate-fadeIn">
          <div className="divide-y divide-[#ebebeb]">
            {drafts.map((item) => {
              const catColor =
                categoryMap.get(item.categoryId)?.color || "#2da44e";
              return (
                <div
                  key={item.id}
                  className="py-2.5 first:pt-0 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) =>
                        updateDraft(item.id, { text: e.target.value })
                      }
                      placeholder="Activity"
                      className="flex-1 min-w-0 px-2 py-1 text-xs sm:text-sm bg-[#fafafa] border border-[#d8dee4] rounded-[4px] text-[#171717] focus:outline-none focus:bg-white focus:border-[#171717]"
                    />
                    <button
                      type="button"
                      onClick={() => removeDraft(item.id)}
                      title="Delete"
                      className="p-1 text-[#a8a8a8] hover:text-[#cf222e] hover:bg-[#ffebe9] rounded-[4px] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={item.categoryId}
                      onChange={(e) => {
                        const cat = categoryMap.get(e.target.value);
                        if (cat) {
                          updateDraft(item.id, {
                            categoryId: cat.id,
                            categoryName: cat.name,
                          });
                        }
                      }}
                      className="h-6 px-1.5 text-[11px] font-mono bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] text-[#171717] focus:outline-none focus:border-[#171717]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <WeightPieControl
                      value={item.weight}
                      onChange={(w) => updateDraft(item.id, { weight: w })}
                      colorHex={catColor}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-[#ebebeb] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={addDraftRow}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-[#525252] hover:text-[#171717] bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
              <button
                type="button"
                onClick={() => setDrafts(null)}
                className="px-2 py-1 text-[11px] font-mono text-[#737373] hover:text-[#171717] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleConfirmDrafts()}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[4px] transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>Confirm</span>
            </button>
          </div>
        </div>
      )}

      {/* LOGGED TODAY LIST (with inline weight pie, edit, and delete) */}
      {!drafts && hasLoggedToday && !showFormWhenLogged && (
        <ul className="divide-y divide-[#ebebeb]">
          {todayLogs.map((item, idx) => {
            const catColor =
              categoryMap.get(item.categoryId)?.color || "#2da44e";
            const isEditing = editingLogId === item.id;

            return (
              <li key={item.id} className="group px-3.5 py-2.5 text-xs">
                {isEditing ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full px-2 py-1 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={editCatId}
                        onChange={(e) => setEditCatId(e.target.value)}
                        className="h-6 px-1.5 text-[11px] font-mono bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px]"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingLogId(null)}
                          className="px-2 py-0.5 text-[11px] font-mono text-[#737373] hover:text-[#171717] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEditedLog(item.id)}
                          className="px-2 py-0.5 text-[11px] font-mono text-white bg-[#2da44e] rounded-[3px] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-mono text-[#a8a8a8] w-3 text-right shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-[#171717] truncate">
                        {item.text}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <WeightPieControl
                        value={item.weight}
                        onChange={(w) => void onUpdateLog(item.id, { weight: w })}
                        colorHex={catColor}
                      />
                      <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono bg-[#f6f8fa] border border-[#ebebeb] rounded-[3px] text-[#525252]">
                        <span
                          className="w-1.5 h-1.5 rounded-[1px]"
                          style={{ backgroundColor: catColor }}
                        />
                        {item.categoryName}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditingLog(item)}
                        title="Edit"
                        className="p-1 text-[#a8a8a8] hover:text-[#171717] hover:bg-[#f6f8fa] rounded-[4px] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteLog(item.id)}
                        title="Delete"
                        className="p-1 text-[#a8a8a8] hover:text-[#cf222e] hover:bg-[#ffebe9] rounded-[4px] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* INPUT FORM (with per-row pie weight control) */}
      {isFormVisible && (
        <form onSubmit={handleCategorizeText} className="p-3.5 space-y-2.5">
          <div className="divide-y divide-[#ebebeb]">
            {rows.map((row, i) => (
              <div
                key={i}
                className="group flex items-center gap-2 py-2 first:pt-0"
              >
                <span className="text-[11px] font-mono text-[#a8a8a8] w-3 text-right shrink-0 select-none">
                  {i + 1}
                </span>
                <input
                  type="text"
                  value={row.text}
                  onChange={(e) => updateRowText(i, e.target.value)}
                  placeholder={i === 0 ? "What did you get done?" : ""}
                  aria-label={`Highlight ${i + 1}`}
                  disabled={submitting || processingVoice}
                  className="flex-1 min-w-0 bg-transparent border-none outline-none text-xs sm:text-sm text-[#171717] placeholder:text-[#a8a8a8]"
                />
                <WeightPieControl
                  value={row.weight}
                  onChange={(w) => updateRowWeight(i, w)}
                />
                {rows.length > minRequired && (
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    className="text-[#a8a8a8] hover:text-[#cf222e] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-[#ebebeb] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {rows.length < 5 && (
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-[#525252] hover:text-[#171717] bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              )}
              <span className="text-[11px] font-mono text-[#a8a8a8]">
                {filledCount}/{minRequired}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || processingVoice || filledCount < minRequired}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[4px] transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>{submitting ? "..." : "Review"}</span>
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="px-3.5 py-2 bg-[#ffebe9] border-t border-[#ff8182]/40 rounded-b-[6px] text-[11px] text-[#cf222e] font-mono">
          {error}
        </div>
      )}
    </section>
  );
}
