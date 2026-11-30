"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  CornerDownLeft,
  Plus,
  X,
  Check,
  Undo2,
} from "lucide-react";
import { ActivityLog, Category, LogSource } from "@/types/tracker";
import { parseVoiceLog, toLocalDateString } from "@/lib/voiceParser";
import { formatHours } from "@/lib/stats";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface VoiceLoggerProps {
  categories: Category[];
  onCreateLog: (
    input: Omit<ActivityLog, "id" | "createdAt">
  ) => Promise<ActivityLog>;
  onUndoLog: (logId: string) => Promise<void>;
}

export default function VoiceLogger({
  categories,
  onCreateLog,
  onUndoLog,
}: VoiceLoggerProps) {
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<ActivityLog | null>(null);

  // Manual entry drawer
  const [showManual, setShowManual] = useState(false);
  const [manualCategoryId, setManualCategoryId] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [manualHours, setManualHours] = useState("1");
  const [manualDate, setManualDate] = useState(() => toLocalDateString());

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (!w.SpeechRecognition && !w.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  useEffect(() => {
    if (!manualCategoryId && categories.length > 0) {
      setManualCategoryId(categories[0].id);
    }
  }, [categories, manualCategoryId]);

  const liveDraft =
    inputText.trim().length > 0 && categories.length > 0
      ? parseVoiceLog(inputText, categories)
      : null;

  const commitParsedTranscript = async (text: string, source: LogSource) => {
    const cleaned = text.trim();
    if (!cleaned || categories.length === 0) return;

    setSaving(true);
    setError(null);
    try {
      const draft = parseVoiceLog(cleaned, categories);
      const created = await onCreateLog({
        categoryId: draft.categoryId,
        categoryName: draft.categoryName,
        title: draft.title,
        rawTranscript: draft.rawTranscript,
        durationHours: draft.durationHours,
        points: draft.points,
        date: draft.date,
        source,
      });
      setLastCreated(created);
      setInputText("");
      transcriptRef.current = "";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save log.");
    } finally {
      setSaving(false);
    }
  };

  const toggleVoice = () => {
    setError(null);

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setError("Speech recognition is not supported in this browser. Type your log instead.");
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = "en-US";
      transcriptRef.current = "";

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        transcriptRef.current = combined;
        setInputText(combined);
      };

      rec.onerror = (event: { error: string }) => {
        if (event.error !== "no-speech" && event.error !== "aborted") {
          setError(`Mic error: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
        const finalTranscript = transcriptRef.current.trim();
        if (finalTranscript) {
          void commitParsedTranscript(finalTranscript, "voice");
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setError("Unable to access microphone.");
      setIsListening(false);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void commitParsedTranscript(inputText, "text");
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === manualCategoryId) || categories[0];
    if (!cat) return;
    const hours = Math.max(0.05, Math.min(24, Number.parseFloat(manualHours) || 1));
    const points = Math.round(hours * (cat.pointsPerHour || 1) * 100) / 100;

    setSaving(true);
    setError(null);
    try {
      const created = await onCreateLog({
        categoryId: cat.id,
        categoryName: cat.name,
        title: manualTitle.trim() || cat.name,
        rawTranscript: "",
        durationHours: hours,
        points,
        date: manualDate || toLocalDateString(),
        source: "manual",
      });
      setLastCreated(created);
      setManualTitle("");
      setManualHours("1");
      setShowManual(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save log.");
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = async () => {
    if (!lastCreated) return;
    const id = lastCreated.id;
    setLastCreated(null);
    await onUndoLog(id);
  };

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-hidden">
      {/* Main Voice + Quick Command Bar */}
      <form
        onSubmit={handleTextSubmit}
        className="p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        {/* Speak Button */}
        <button
          type="button"
          onClick={toggleVoice}
          disabled={!speechSupported || saving}
          className={`relative inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-[6px] border transition-all duration-150 active:scale-95 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
            isListening
              ? "bg-[#cf222e] hover:bg-[#a40e26] text-white border-[#a40e26]"
              : "bg-[#2da44e] hover:bg-[#1f883d] text-white border-[#1b7f37]"
          }`}
        >
          {isListening && (
            <span
              className="absolute inset-0 rounded-[6px] border-2 border-[#cf222e] animate-pulseRing pointer-events-none"
              aria-hidden="true"
            />
          )}
          {isListening ? (
            <>
              <MicOff className="w-3.5 h-3.5" />
              <span>Listening...</span>
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" />
              <span>Speak</span>
            </>
          )}
        </button>

        {/* Natural Language Input */}
        <div className="relative flex-1">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder='Speak or type: "I did three hours of linear algebra" or "Gym for 2 hours today"'
            disabled={saving}
            className="w-full h-9 pl-3 pr-20 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[6px] text-[#171717] placeholder:text-[#8c959f] focus:outline-none focus:bg-white focus:border-[#171717] transition-colors font-mono"
          />
          {inputText.trim().length > 0 && (
            <button
              type="submit"
              disabled={saving}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#171717] text-white hover:bg-[#333] rounded-[4px] transition-all active:scale-95 cursor-pointer"
            >
              <span>Log</span>
              <CornerDownLeft className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Manual Toggle */}
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[6px] border transition-all active:scale-95 cursor-pointer shrink-0 ${
            showManual
              ? "bg-[#171717] text-white border-[#171717]"
              : "bg-[#f6f8fa] hover:bg-[#eef1f4] text-[#171717] border-[#d8dee4]"
          }`}
        >
          {showManual ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>Manual</span>
        </button>
      </form>

      {/* Live Auto-Categorization Preview Strip */}
      {liveDraft && (
        <div className="px-3 sm:px-4 py-2 bg-[#f6f8fa] border-t border-[#ebebeb] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono animate-fadeIn">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#737373]">parsed:</span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] border border-[#d8dee4] bg-white text-[#171717] font-medium"
            >
              <span
                className="w-2 h-2 rounded-[2px]"
                style={{
                  backgroundColor:
                    categories.find((c) => c.id === liveDraft.categoryId)?.color ||
                    "#2da44e",
                }}
              />
              {liveDraft.categoryName}
            </span>
            <span className="text-[#171717] font-medium">
              {liveDraft.title}
            </span>
            <span className="text-[#2da44e] font-semibold">
              +{formatHours(liveDraft.durationHours)} (+{liveDraft.points} pts)
            </span>
          </div>
          <span className="text-[#737373]">{liveDraft.date}</span>
        </div>
      )}

      {/* Manual Entry Panel */}
      {showManual && (
        <form
          onSubmit={handleManualSubmit}
          className="px-3 sm:px-4 py-3 bg-[#f6f8fa] border-t border-[#d8dee4] grid grid-cols-1 sm:grid-cols-12 gap-2.5 animate-fadeIn"
        >
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
              Tracker
            </label>
            <select
              value={manualCategoryId}
              onChange={(e) => setManualCategoryId(e.target.value)}
              className="w-full h-8 px-2 text-xs bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
              Activity
            </label>
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Linear algebra, Upper body..."
              className="w-full h-8 px-2.5 text-xs bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
              Hours
            </label>
            <input
              type="number"
              step="0.25"
              min="0.1"
              max="24"
              value={manualHours}
              onChange={(e) => setManualHours(e.target.value)}
              required
              className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
            />
          </div>
          <div className="sm:col-span-3 flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
                Date
              </label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                required
                className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-8 px-3 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[4px] transition-all active:scale-95 cursor-pointer shrink-0"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* Confirmation Banner */}
      {lastCreated && (
        <div className="px-3 sm:px-4 py-2 bg-[#dafbe1]/60 border-t border-[#aceebb] flex items-center justify-between gap-2 text-xs animate-fadeIn">
          <div className="flex items-center gap-2 min-w-0">
            <Check className="w-3.5 h-3.5 text-[#1f883d] shrink-0" />
            <span className="text-[#171717] truncate">
              <strong className="font-semibold">{lastCreated.categoryName}</strong>{" "}
              updated by{" "}
              <span className="font-mono font-semibold text-[#1f883d]">
                +{formatHours(lastCreated.durationHours)} ({lastCreated.points} pts)
              </span>
              {lastCreated.title.toLowerCase() !==
                lastCreated.categoryName.toLowerCase() && (
                <span className="text-[#525252]"> · {lastCreated.title}</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-[#525252] hover:text-[#171717] px-2 py-0.5 rounded-[4px] hover:bg-white/80 border border-transparent hover:border-[#d8dee4] transition-all cursor-pointer shrink-0"
          >
            <Undo2 className="w-3 h-3" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {error && (
        <div className="px-3 sm:px-4 py-2 bg-[#ffebe9] border-t border-[#ff8182]/40 text-xs text-[#cf222e] font-medium">
          {error}
        </div>
      )}
    </section>
  );
}
