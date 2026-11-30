"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  ActivityLog,
  Category,
  getColorForScore,
  getTenStepRamp,
  isDarkScore,
} from "@/types/tracker";
import {
  buildMonthGrid,
  buildYearWeeks,
  toLocalDateString,
} from "@/lib/stats";

interface MonthlyContributionWallProps {
  logs: ActivityLog[];
  activeCategory: Category | null;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MonthlyContributionWall({
  logs,
  activeCategory,
  selectedDate,
  onSelectDate,
}: MonthlyContributionWallProps) {
  const now = useMemo(() => new Date(), []);
  const [viewMode, setViewMode] = useState<"month" | "year">("month");
  const [cursorYear, setCursorYear] = useState(now.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(now.getMonth());

  const baseColor = activeCategory?.color || "#2da44e";
  const tenStepRamp = useMemo(() => getTenStepRamp(baseColor), [baseColor]);

  const monthData = useMemo(
    () => buildMonthGrid(logs, cursorYear, cursorMonth),
    [logs, cursorYear, cursorMonth]
  );

  const yearData = useMemo(
    () => (viewMode === "year" ? buildYearWeeks(logs, 52) : null),
    [logs, viewMode]
  );

  const isCurrentMonth =
    cursorYear === now.getFullYear() && cursorMonth === now.getMonth();

  const goPrevMonth = () => {
    if (cursorMonth === 0) {
      setCursorYear((y) => y - 1);
      setCursorMonth(11);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (isCurrentMonth) return;
    if (cursorMonth === 11) {
      setCursorYear((y) => y + 1);
      setCursorMonth(0);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    setCursorYear(now.getFullYear());
    setCursorMonth(now.getMonth());
    onSelectDate(toLocalDateString(now));
  };

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-[#ebebeb] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {viewMode === "month" ? (
            <>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Previous month"
                  className="p-1.5 sm:p-1 text-[#525252] hover:text-[#171717] hover:bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-colors active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  disabled={isCurrentMonth}
                  aria-label="Next month"
                  className="p-1.5 sm:p-1 text-[#525252] hover:text-[#171717] hover:bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-colors active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <h2 className="text-xs sm:text-sm font-semibold text-[#171717] tracking-tight">
                {monthData.monthLabel}
              </h2>
            </>
          ) : (
            <h2 className="text-xs sm:text-sm font-semibold text-[#171717] tracking-tight">
              Last 12 months
            </h2>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isCurrentMonth && viewMode === "month" && (
            <button
              type="button"
              onClick={jumpToToday}
              className="px-2 py-1 text-[11px] font-mono text-[#525252] hover:text-[#171717] bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-colors cursor-pointer"
            >
              Today
            </button>
          )}

          <div className="flex items-center p-0.5 bg-[#f0f2f4] border border-[#d8dee4] rounded-[4px] text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`px-2 py-0.5 rounded-[3px] transition-all cursor-pointer ${
                viewMode === "month"
                  ? "bg-white text-[#171717] shadow-2xs font-medium"
                  : "text-[#525252] hover:text-[#171717]"
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode("year")}
              className={`px-2 py-0.5 rounded-[3px] transition-all cursor-pointer ${
                viewMode === "year"
                  ? "bg-white text-[#171717] shadow-2xs font-medium"
                  : "text-[#525252] hover:text-[#171717]"
              }`}
            >
              Year
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-3 sm:p-4">
        {viewMode === "month" ? (
          <div className="space-y-1.5">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-center text-[10px] font-mono text-[#737373] pb-1"
                >
                  <span className="sm:hidden">{day[0]}</span>
                  <span className="hidden sm:inline">{day}</span>
                </div>
              ))}
            </div>

            {/* Monthly calendar grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {monthData.cells.map((cell) => {
                const isSelected = selectedDate === cell.date;
                const hasLogs = cell.inCurrentMonth && cell.count > 0;
                const bg = !cell.inCurrentMonth
                  ? "transparent"
                  : cell.isFuture
                  ? "#fafafa"
                  : getColorForScore(cell.avgWeight, baseColor);
                const isDarkFill = hasLogs && isDarkScore(cell.avgWeight);

                return (
                  <button
                    key={cell.date}
                    type="button"
                    disabled={!cell.inCurrentMonth || cell.isFuture}
                    onClick={() => onSelectDate(cell.date)}
                    title={
                      hasLogs
                        ? `${cell.date} · avg ${cell.avgWeight}/10 (${Math.round(
                            cell.avgWeight * 10
                          )}%)`
                        : cell.date
                    }
                    style={{ backgroundColor: bg }}
                    className={`relative h-11 sm:h-14 lg:h-16 rounded-[4px] p-1 sm:p-1.5 flex flex-col items-start justify-between text-left transition-all active:scale-95 ${
                      !cell.inCurrentMonth
                        ? "opacity-25 cursor-default border border-transparent"
                        : cell.isFuture
                        ? "border border-[#ebebeb] text-[#a8a8a8] cursor-default"
                        : isSelected
                        ? "border-2 border-[#171717] cursor-pointer"
                        : cell.isToday
                        ? "border border-[#171717] cursor-pointer"
                        : "border border-black/8 hover:border-[#525252] cursor-pointer"
                    }`}
                  >
                    <span
                      className={`text-[10px] sm:text-[11px] font-mono leading-none ${
                        isDarkFill
                          ? "text-white font-semibold"
                          : cell.isToday
                          ? "text-[#171717] font-semibold"
                          : "text-[#525252]"
                      }`}
                    >
                      {cell.dayOfMonth}
                    </span>

                    {hasLogs && (
                      <span
                        className={`text-[9px] sm:text-[10px] font-mono leading-none self-end ${
                          isDarkFill ? "text-white/90" : "text-[#171717]/80"
                        }`}
                      >
                        {cell.avgWeight}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          yearData && (
            <div className="overflow-x-auto scrollbar-none pb-1">
              <svg
                width={30 + yearData.weeks.length * 14 + 4}
                height={20 + 7 * 14 + 4}
                viewBox={`0 0 ${30 + yearData.weeks.length * 14 + 4} ${
                  20 + 7 * 14 + 4
                }`}
                className="block mx-auto select-none"
                role="img"
                aria-label="52-week contribution wall"
              >
                {yearData.monthLabels.map((m, idx) => {
                  const prev = yearData.monthLabels[idx - 1];
                  if (prev && m.weekIndex - prev.weekIndex < 3) return null;
                  return (
                    <text
                      key={`${m.label}-${m.weekIndex}`}
                      x={30 + m.weekIndex * 14}
                      y={12}
                      className="fill-[#737373] text-[10px] font-mono"
                    >
                      {m.label}
                    </text>
                  );
                })}

                {[
                  { row: 1, label: "Mon" },
                  { row: 3, label: "Wed" },
                  { row: 5, label: "Fri" },
                ].map((d) => (
                  <text
                    key={d.label}
                    x={0}
                    y={20 + d.row * 14 + 9}
                    className="fill-[#737373] text-[10px] font-mono"
                  >
                    {d.label}
                  </text>
                ))}

                {yearData.weeks.map((week, wIdx) =>
                  week.map((day, dIdx) => {
                    const isSelected = selectedDate === day.date;
                    return (
                      <rect
                        key={day.date}
                        x={30 + wIdx * 14}
                        y={20 + dIdx * 14}
                        width={11}
                        height={11}
                        rx={2}
                        ry={2}
                        fill={getColorForScore(day.avgWeight, baseColor)}
                        stroke={isSelected ? "#171717" : "rgba(27,31,35,0.06)"}
                        strokeWidth={isSelected ? 1.5 : 1}
                        className="cursor-pointer hover:opacity-80"
                        onClick={() => onSelectDate(day.date)}
                      >
                        <title>
                          {day.count > 0
                            ? `${day.date}: avg ${day.avgWeight}/10 (${day.count})`
                            : day.date}
                        </title>
                      </rect>
                    );
                  })
                )}
              </svg>
            </div>
          )
        )}

        {/* 10-Step Legend (10% .. 100%) */}
        <div className="mt-3 pt-2.5 border-t border-[#ebebeb]/70 flex items-center justify-end gap-1.5 text-[10px] font-mono text-[#a8a8a8]">
          <span>10%</span>
          <div className="flex items-center gap-[3px]">
            {tenStepRamp.map((color, idx) => (
              <span
                key={idx}
                title={`${(idx + 1) * 10}%`}
                className="w-[10px] h-[10px] rounded-[2px] gh-cell inline-block"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <span>100%</span>
        </div>
      </div>
    </section>
  );
}
