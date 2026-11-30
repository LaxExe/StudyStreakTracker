"use client";

import React, { useMemo } from "react";
import { Mic, Trash2, Calendar } from "lucide-react";
import { ActivityLog, Category } from "@/types/tracker";
import { formatDateHeading } from "@/lib/stats";

interface DayDetailPanelProps {
  selectedDate: string;
  logs: ActivityLog[];
  categories: Category[];
  onDeleteLog: (logId: string) => Promise<void>;
}

export default function DayDetailPanel({
  selectedDate,
  logs,
  categories,
  onDeleteLog,
}: DayDetailPanelProps) {
  const categoryColorMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const dayLogs = useMemo(
    () =>
      logs
        .filter((l) => l.date === selectedDate)
        .sort((a, b) => a.createdAt - b.createdAt),
    [logs, selectedDate]
  );

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-hidden">
      <div className="px-4 py-3 bg-[#f6f8fa] border-b border-[#d8dee4] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-[#525252]" />
          <h3 className="text-xs font-semibold text-[#171717]">
            {formatDateHeading(selectedDate)}
          </h3>
        </div>
        <span className="text-[11px] font-mono text-[#737373]">
          {dayLogs.length} {dayLogs.length === 1 ? "highlight" : "highlights"}
        </span>
      </div>

      {dayLogs.length === 0 ? (
        <div className="py-10 text-center text-xs font-mono text-[#a8a8a8]">
          Nothing logged on {selectedDate}.
        </div>
      ) : (
        <ul className="divide-y divide-[#ebebeb]">
          {dayLogs.map((log, idx) => {
            const color = categoryColorMap.get(log.categoryId) || "#2da44e";
            return (
              <li
                key={log.id}
                className="group px-4 py-3 flex items-start justify-between gap-3 hover:bg-[#fafafa] transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="text-[11px] font-mono text-[#a8a8a8] w-4 text-right pt-0.5 shrink-0">
                    {idx + 1}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm text-[#171717] leading-snug">
                      {log.text}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] text-[#171717]">
                        <span
                          className="w-2 h-2 rounded-[2px]"
                          style={{ backgroundColor: color }}
                        />
                        {log.categoryName}
                      </span>
                      {log.source === "voice" && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#737373]">
                          <Mic className="w-2.5 h-2.5" />
                          voice
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onDeleteLog(log.id)}
                  title="Delete highlight"
                  className="p-1 text-[#a8a8a8] hover:text-[#cf222e] hover:bg-[#ffebe9] rounded-[4px] transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
