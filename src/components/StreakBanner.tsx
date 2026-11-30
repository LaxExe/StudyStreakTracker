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
    <div className="flex flex-wrap items-center justify-between gap-3 py-1">
      {/* Streak Counter */}
      <div className="flex items-center gap-2.5">
        <span
          title={loggedToday ? `Today: ${todayAvgWeight}/10` : undefined}
          style={
            loggedToday
              ? {
                  backgroundColor: todayFill,
                  borderColor: "rgba(27,31,35,0.14)",
                }
              : undefined
          }
          className={`w-7 h-7 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
            loggedToday
              ? isDarkTodayFill
                ? "text-white"
                : "text-[#171717]"
              : isAtRisk
              ? "bg-[#fff8c5] border-[#eac54f] text-[#b45309]"
              : "bg-white border-[#d8dee4] text-[#737373]"
          }`}
        >
          <Flame
            className={`w-3.5 h-3.5 ${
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
          <span className="text-base font-semibold font-mono text-[#171717]">
            {currentStreak}d
          </span>
          <span className="text-[11px] font-mono text-[#737373]">
            best {longestStreak}d
          </span>
          {loggedToday && (
            <span className="text-[11px] font-mono text-[#525252]">
              · {Math.round(todayAvgWeight * 10)}%
            </span>
          )}
        </div>
      </div>

      {/* 7-day Average-Shaded Streak Squares */}
      <div className="flex items-center gap-1">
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
                  ? `${day.date} · ${day.avgWeight}/10`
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
                className={`w-6 h-6 rounded-[3px] border flex items-center justify-center transition-colors ${
                  day.completed
                    ? dark
                      ? "text-white"
                      : "text-[#171717]"
                    : day.isToday
                    ? "bg-white border-[#171717] border-dashed"
                    : "bg-[#f0f2f4] border-transparent"
                }`}
              >
                {day.completed && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span
                className={`text-[9px] font-mono ${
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
