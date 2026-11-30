"use client";

import React, { useMemo } from "react";
import { Mic, Trash2 } from "lucide-react";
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
      <div className="px-3.5 py-2.5 bg-[#f6f8fa] border-b border-[#d8dee4] flex items-center justify-between gap-2">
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
            const color = categoryColorMap.get(log.categoryId) || "#2da44e";
            return (
              <li
                key={log.id}
                className="group px-3.5 py-2.5 flex items-start justify-between gap-2.5 hover:bg-[#fafafa] transition-colors"
              >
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

                <button
                  type="button"
                  onClick={() => void onDeleteLog(log.id)}
                  title="Delete"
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
