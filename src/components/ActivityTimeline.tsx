"use client";

import React, { useMemo } from "react";
import { Mic, Terminal, Plus, Trash2 } from "lucide-react";
import { ActivityLog, Category } from "@/types/tracker";
import { formatDateHeading, formatHours } from "@/lib/stats";

interface ActivityTimelineProps {
  logs: ActivityLog[];
  categories: Category[];
  selectedDate: string | null;
  onDeleteLog: (logId: string) => Promise<void>;
}

export default function ActivityTimeline({
  logs,
  categories,
  selectedDate,
  onDeleteLog,
}: ActivityTimelineProps) {
  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, c.color);
    }
    return map;
  }, [categories]);

  const groupedByDate = useMemo(() => {
    const filtered = selectedDate
      ? logs.filter((l) => l.date === selectedDate)
      : logs;

    const groups = new Map<string, ActivityLog[]>();
    for (const log of filtered) {
      const list = groups.get(log.date);
      if (list) {
        list.push(log);
      } else {
        groups.set(log.date, [log]);
      }
    }

    return Array.from(groups.entries()).sort((a, b) =>
      b[0].localeCompare(a[0])
    );
  }, [logs, selectedDate]);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider font-mono text-[#525252]">
          Contribution activity
        </h2>
        <span className="text-[11px] font-mono text-[#737373]">
          {groupedByDate.reduce((acc, [, list]) => acc + list.length, 0)} records
        </span>
      </div>

      {groupedByDate.length === 0 ? (
        <div className="bg-white border border-[#d8dee4] rounded-[6px] py-12 text-center text-xs font-mono text-[#a8a8a8]">
          No activity logged yet.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([date, dayLogs]) => {
            const dayTotalHours =
              Math.round(
                dayLogs.reduce((sum, l) => sum + l.durationHours, 0) * 100
              ) / 100;
            const dayTotalPoints =
              Math.round(dayLogs.reduce((sum, l) => sum + l.points, 0) * 100) /
              100;

            return (
              <div key={date} className="relative">
                {/* Date Header Divider (GitHub style) */}
                <div className="flex items-center gap-3 mb-2.5">
                  <span className="text-xs font-semibold text-[#171717] shrink-0">
                    {formatDateHeading(date)}
                  </span>
                  <div className="h-[1px] flex-1 bg-[#ebebeb]" />
                  <span className="text-[11px] font-mono text-[#2da44e] font-medium shrink-0">
                    +{formatHours(dayTotalHours)} · {dayTotalPoints} pts
                  </span>
                </div>

                {/* Vertical Timeline Rail */}
                <div className="relative pl-6 space-y-2 before:content-[''] before:absolute before:left-[10px] before:top-2 before:bottom-2 before:w-[1px] before:bg-[#d8dee4]">
                  {dayLogs.map((log) => {
                    const color =
                      categoryColorMap.get(log.categoryId) || "#2da44e";
                    const SourceIcon =
                      log.source === "voice"
                        ? Mic
                        : log.source === "text"
                        ? Terminal
                        : Plus;

                    return (
                      <div
                        key={log.id}
                        className="group relative bg-white border border-[#d8dee4] hover:border-[#afb8c1] rounded-[6px] px-3.5 py-2.5 transition-colors shadow-2xs"
                      >
                        {/* Rail Node Icon */}
                        <span
                          className="absolute -left-[22px] top-3 w-5 h-5 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center text-[#525252]"
                          title={`Logged via ${log.source}`}
                        >
                          <SourceIcon className="w-2.5 h-2.5" />
                        </span>

                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono font-medium rounded-[4px] border border-[#d8dee4] bg-[#f6f8fa] text-[#171717]">
                                <span
                                  className="w-2 h-2 rounded-[2px]"
                                  style={{ backgroundColor: color }}
                                />
                                {log.categoryName}
                              </span>

                              <span className="font-medium text-[#171717]">
                                {log.title}
                              </span>

                              <span className="text-[11px] font-mono text-[#525252]">
                                updated by{" "}
                                <span className="text-[#1f883d] font-semibold">
                                  +{formatHours(log.durationHours)}
                                </span>{" "}
                                <span className="text-[#737373]">
                                  ({log.points} {log.points === 1 ? "pt" : "pts"})
                                </span>
                              </span>
                            </div>

                            {log.rawTranscript && (
                              <p className="text-[11px] font-mono text-[#737373] truncate">
                                &ldquo;{log.rawTranscript}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-mono text-[#a8a8a8] hidden sm:inline">
                              {new Date(log.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <button
                              type="button"
                              onClick={() => void onDeleteLog(log.id)}
                              title="Delete log"
                              className="p-1 text-[#a8a8a8] hover:text-[#cf222e] hover:bg-[#ffebe9] rounded-[4px] transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
