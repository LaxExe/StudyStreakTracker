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
  const flameColor = loggedToday
    ? getColorForScore(todayAvgWeight, baseColor)
    : isAtRisk
    ? "#d97706"
    : "#a8a8a8";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-1">
      {/* Unboxed Flame + Clean Streak Readout */}
      <div className="flex items-center gap-2">
        <Flame
          className="w-4 h-4 shrink-0 transition-colors"
          style={{
            color: flameColor,
            fill: loggedToday || isAtRisk ? flameColor : "none",
          }}
        />

        <div className="flex items-baseline gap-2">
          <span className="text-base font-semibold font-mono text-[#171717]">
            {currentStreak}d
          </span>
          <span className="text-[11px] font-mono text-[#8c959f]">
            best {longestStreak}d
          </span>
          {loggedToday && (
            <span className="text-[11px] font-mono text-[#525252]">
              · {Math.round(todayAvgWeight * 10)}%
            </span>
          )}
        </div>
      </div>

      {/* 7-day Average-Shaded Streak Dots/Squares */}
      <div className="flex items-center gap-1.5">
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
                    ? { backgroundColor: fill }
                    : undefined
                }
                className={`w-5 h-5 rounded-[3px] flex items-center justify-center transition-colors ${
                  day.completed
                    ? dark
                      ? "text-white"
                      : "text-[#171717]"
                    : day.isToday
                    ? "bg-[#ebedf0] ring-1 ring-[#171717]"
                    : "bg-[#ebedf0]"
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
