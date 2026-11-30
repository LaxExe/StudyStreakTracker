"use client";

import React from "react";
import { Flame, Check } from "lucide-react";
import { StreakStats } from "@/lib/stats";
import { Category, getColorForScore, isDarkScore } from "@/types/tracker";

interface StreakBannerProps {
  stats: StreakStats;
  activeCategory: Category | null;
}

export default function StreakBanner({
  stats,
  activeCategory,
}: StreakBannerProps) {
  const { currentStreak, longestStreak, loggedToday, todayAvgWeight, weekDays } =
    stats;
  const isAtRisk = currentStreak > 0 && !loggedToday;

  const baseColor = activeCategory?.color || "#2da44e";
  const todayFill = loggedToday
    ? getColorForScore(todayAvgWeight, baseColor)
    : undefined;
  const isDarkTodayFill = loggedToday && isDarkScore(todayAvgWeight);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#d8dee4] rounded-[6px] px-3.5 py-2.5 shadow-2xs">
      {/* Streak Counter with Pure Day-Average Shaded Flame Box */}
      <div className="flex items-center gap-2.5">
        <span
          title={loggedToday ? `Today avg: ${todayAvgWeight}/10` : undefined}
          style={
            loggedToday
              ? {
                  backgroundColor: todayFill,
                  borderColor: "rgba(27,31,35,0.14)",
                }
              : undefined
          }
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
            loggedToday
              ? isDarkTodayFill
                ? "text-white"
                : "text-[#171717]"
              : isAtRisk
              ? "bg-[#fff8c5] border-[#eac54f] text-[#b45309]"
              : "bg-[#f6f8fa] border-[#d8dee4] text-[#737373]"
          }`}
        >
          <Flame
            className={`w-4 h-4 ${
              loggedToday
                ? isDarkTodayFill
                  ? "fill-white text-white"
                  : "fill-[#171717]/80 text-[#171717]"
                : isAtRisk
                ? "fill-[#f59e0b] text-[#b45309]"
                : ""
            }`}
          />
        </span>

        <div className="flex items-baseline gap-2">
          <span className="text-base sm:text-lg font-semibold font-mono text-[#171717]">
            {currentStreak}d
          </span>
          <span className="text-[11px] font-mono text-[#737373]">
            best {longestStreak}d
          </span>
          {loggedToday && (
            <span className="text-[10px] font-mono text-[#525252] bg-[#f6f8fa] border border-[#ebebeb] px-1.5 py-0.5 rounded-[3px]">
              {Math.round(todayAvgWeight * 10)}%
            </span>
          )}
          {isAtRisk && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] bg-[#fff8c5] border border-[#eac54f] text-[#9a6700]">
              at risk
            </span>
          )}
        </div>
      </div>

      {/* 7-day Average-Shaded Streak Squares */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {weekDays.map((day) => {
          const fill = day.completed
            ? getColorForScore(day.avgWeight, baseColor)
            : undefined;
          const dark = day.completed && isDarkScore(day.avgWeight);
          return (
            <div
              key={day.date}
              title={
                day.completed
                  ? `${day.date} · ${day.avgWeight}/10 (${Math.round(
                      day.avgWeight * 10
                    )}%)`
                  : day.date
              }
              className="flex flex-col items-center gap-0.5"
            >
              <span
                style={
                  day.completed
                    ? {
                        backgroundColor: fill,
                        borderColor: day.isToday
                          ? "#171717"
                          : "rgba(27,31,35,0.12)",
                      }
                    : undefined
                }
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-[3px] border flex items-center justify-center transition-colors ${
                  day.completed
                    ? dark
                      ? "text-white"
                      : "text-[#171717]"
                    : day.isToday
                    ? "bg-[#fafafa] border-[#171717] border-dashed"
                    : "bg-[#f6f8fa] border-[#ebebeb]"
                }`}
              >
                {day.completed && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span
                className={`text-[9px] sm:text-[10px] font-mono ${
                  day.isToday
                    ? "text-[#171717] font-semibold"
                    : "text-[#a8a8a8]"
                }`}
              >
                {day.label[0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
