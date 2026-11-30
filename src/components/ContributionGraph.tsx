"use client";

import React, { useMemo, useState } from "react";
import { ActivityLog, Category, getRampForColor } from "@/types/tracker";
import { buildContributionWeeks, DaySummary, formatHours } from "@/lib/stats";

interface ContributionGraphProps {
  logs: ActivityLog[];
  activeCategory: Category | null;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

const DAY_LABELS: { row: number; label: string }[] = [
  { row: 1, label: "Mon" },
  { row: 3, label: "Wed" },
  { row: 5, label: "Fri" },
];

export default function ContributionGraph({
  logs,
  activeCategory,
  selectedDate,
  onSelectDate,
}: ContributionGraphProps) {
  const [hovered, setHovered] = useState<{
    day: DaySummary;
    x: number;
    y: number;
  } | null>(null);

  const ramp = useMemo(
    () =>
      activeCategory
        ? getRampForColor(activeCategory.color)
        : getRampForColor("#2da44e"),
    [activeCategory]
  );

  const { weeks, monthLabels } = useMemo(
    () => buildContributionWeeks(logs, 52),
    [logs]
  );

  const totalHoursYear = useMemo(() => {
    let sum = 0;
    for (const w of weeks) {
      for (const d of w) {
        sum += d.totalHours;
      }
    }
    return Math.round(sum * 100) / 100;
  }, [weeks]);

  const totalEntriesYear = useMemo(() => {
    let count = 0;
    for (const w of weeks) {
      for (const d of w) {
        count += d.count;
      }
    }
    return count;
  }, [weeks]);

  const cellSize = 11;
  const cellGap = 3;
  const step = cellSize + cellGap;
  const leftPad = 30;
  const topPad = 20;
  const svgWidth = leftPad + weeks.length * step + 4;
  const svgHeight = topPad + 7 * step + 4;

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#ebebeb] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#171717]">
            <span className="font-mono">{totalEntriesYear}</span>{" "}
            {totalEntriesYear === 1 ? "log" : "logs"}
          </span>
          <span className="text-[#d8dee4]">/</span>
          <span className="font-mono text-[#525252]">
            {formatHours(totalHoursYear)}
          </span>
          <span className="text-[#737373]">in the last year</span>
          {activeCategory && (
            <span className="inline-flex items-center gap-1.5 ml-1 px-2 py-0.5 text-[11px] font-mono bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] text-[#171717]">
              <span
                className="w-2 h-2 rounded-[2px]"
                style={{ backgroundColor: activeCategory.color }}
              />
              {activeCategory.name}
            </span>
          )}
        </div>

        {selectedDate && (
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            className="text-[11px] font-mono text-[#525252] hover:text-[#171717] px-2 py-0.5 bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] transition-colors cursor-pointer"
          >
            date: {selectedDate} ×
          </button>
        )}
      </div>

      {/* Heatmap Matrix */}
      <div className="p-4 relative">
        <div className="overflow-x-auto scrollbar-none pb-1">
          <svg
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="block mx-auto select-none"
            role="img"
            aria-label="Activity contribution graph"
          >
            {/* Month labels */}
            {monthLabels.map((m, idx) => {
              const prev = monthLabels[idx - 1];
              if (prev && m.weekIndex - prev.weekIndex < 3) return null;
              return (
                <text
                  key={`${m.label}-${m.weekIndex}`}
                  x={leftPad + m.weekIndex * step}
                  y={12}
                  className="fill-[#737373] text-[10px] font-mono"
                >
                  {m.label}
                </text>
              );
            })}

            {/* Weekday labels */}
            {DAY_LABELS.map((d) => (
              <text
                key={d.label}
                x={0}
                y={topPad + d.row * step + 9}
                className="fill-[#737373] text-[10px] font-mono"
              >
                {d.label}
              </text>
            ))}

            {/* Contribution squares */}
            {weeks.map((week, wIdx) =>
              week.map((day, dIdx) => {
                const x = leftPad + wIdx * step;
                const y = topPad + dIdx * step;
                const isSelected = selectedDate === day.date;
                return (
                  <rect
                    key={day.date}
                    x={x}
                    y={y}
                    width={cellSize}
                    height={cellSize}
                    rx={2}
                    ry={2}
                    fill={ramp[day.level]}
                    stroke={isSelected ? "#171717" : "rgba(27,31,35,0.06)"}
                    strokeWidth={isSelected ? 1.5 : 1}
                    className="cursor-pointer transition-opacity hover:opacity-80"
                    onClick={() =>
                      onSelectDate(isSelected ? null : day.date)
                    }
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const parent =
                        e.currentTarget.closest("section")?.getBoundingClientRect();
                      if (parent) {
                        setHovered({
                          day,
                          x: rect.left - parent.left + rect.width / 2,
                          y: rect.top - parent.top,
                        });
                      }
                    }}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })
            )}
          </svg>
        </div>

        {/* Floating Tooltip */}
        {hovered && (
          <div
            style={{
              left: Math.max(80, Math.min(hovered.x, 760)),
              top: hovered.y - 8,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 bg-[#171717] text-white text-[11px] font-mono px-2.5 py-1.5 rounded-[4px] shadow-modal whitespace-nowrap"
          >
            <div className="font-semibold">
              {hovered.day.count > 0
                ? `${formatHours(hovered.day.totalHours)} (${hovered.day.totalPoints} pts)`
                : "No activity"}
            </div>
            <div className="text-[#a8a8a8] text-[10px]">{hovered.day.date}</div>
          </div>
        )}

        {/* Footer Legend */}
        <div className="mt-3 pt-2.5 border-t border-[#ebebeb]/70 flex items-center justify-between text-[11px] font-mono text-[#737373]">
          <span>
            {hovered
              ? `${hovered.day.date}: ${
                  hovered.day.count > 0
                    ? `${formatHours(hovered.day.totalHours)} · ${hovered.day.count} ${
                        hovered.day.count === 1 ? "entry" : "entries"
                      }`
                    : "0 hrs"
                }`
              : activeCategory
              ? `Filtered by ${activeCategory.name}`
              : "All tracked activities"}
          </span>

          <div className="flex items-center gap-1.5">
            <span>Less</span>
            {ramp.map((color, idx) => (
              <span
                key={idx}
                className="w-[10px] h-[10px] rounded-[2px] gh-cell inline-block"
                style={{ backgroundColor: color }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </section>
  );
}
