"use client";

import React, { useMemo, useState } from "react";
import { Mic, Trash2, Pencil } from "lucide-react";
import { ActivityLog, Category } from "@/types/tracker";
import { formatDateHeading } from "@/lib/stats";
import WeightPieControl from "@/components/WeightPieControl";

interface DayDetailPanelProps {
  selectedDate: string;
  logs: ActivityLog[];
  categories: Category[];
  onUpdateLog: (
    logId: string,
    patch: Partial<Pick<ActivityLog, "text" | "categoryId" | "categoryName" | "weight">>
  ) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
}

export default function DayDetailPanel({
  selectedDate,
  logs,
  categories,
  onUpdateLog,
  onDeleteLog,
}: DayDetailPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editCatId, setEditCatId] = useState("");

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const dayLogs = useMemo(
    () =>
      logs
        .filter((l) => l.date === selectedDate)
        .sort((a, b) => a.createdAt - b.createdAt),
    [logs, selectedDate]
  );

  const startEdit = (log: ActivityLog) => {
    setEditingId(log.id);
    setEditText(log.text);
    setEditCatId(log.categoryId);
  };

  const saveEdit = async (logId: string) => {
    if (!editText.trim()) return;
    const cat = categoryMap.get(editCatId);
    await onUpdateLog(logId, {
      text: editText.trim(),
      categoryId: cat?.id || editCatId,
      categoryName: cat?.name || "Study",
    });
    setEditingId(null);
  };

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-visible">
      <div className="px-3.5 py-2.5 bg-[#f6f8fa] border-b border-[#d8dee4] rounded-t-[6px] flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#171717]">
          {formatDateHeading(selectedDate)}
        </span>
        <span className="text-[11px] font-mono text-[#737373]">
          {dayLogs.length}
        </span>
      </div>

      {dayLogs.length === 0 ? (
        <div className="py-8 text-center text-xs font-mono text-[#a8a8a8]">
          No logs
        </div>
      ) : (
        <ul className="divide-y divide-[#ebebeb]">
          {dayLogs.map((log, idx) => {
            const color = categoryMap.get(log.categoryId)?.color || "#2da44e";
            const isEditing = editingId === log.id;

            return (
              <li
                key={log.id}
                className="group px-3.5 py-2.5 hover:bg-[#fafafa] transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full px-2 py-1 text-xs bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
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
                          onClick={() => setEditingId(null)}
                          className="px-2 py-0.5 text-[11px] font-mono text-[#737373] hover:text-[#171717] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEdit(log.id)}
                          className="px-2 py-0.5 text-[11px] font-mono text-white bg-[#2da44e] rounded-[3px] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-[11px] font-mono text-[#a8a8a8] w-3 text-right pt-0.5 shrink-0">
                        {idx + 1}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs sm:text-sm text-[#171717] leading-snug">
                          {log.text}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-mono bg-[#f6f8fa] border border-[#ebebeb] rounded-[3px] text-[#525252]">
                            <span
                              className="w-1.5 h-1.5 rounded-[1px]"
                              style={{ backgroundColor: color }}
                            />
                            {log.categoryName}
                          </span>
                          {log.source === "voice" && (
                            <Mic className="w-2.5 h-2.5 text-[#a8a8a8]" />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <WeightPieControl
                        value={log.weight}
                        onChange={(w) => void onUpdateLog(log.id, { weight: w })}
                        colorHex={color}
                      />
                      <button
                        type="button"
                        onClick={() => startEdit(log)}
                        title="Edit"
                        className="p-1 text-[#a8a8a8] hover:text-[#171717] hover:bg-[#f6f8fa] rounded-[4px] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteLog(log.id)}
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
    </section>
  );
}
