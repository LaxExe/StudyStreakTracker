"use client";

import React from "react";
import { Flame, Check } from "lucide-react";
import { StreakStats } from "@/lib/stats";
import { Category, getRampForColor } from "@/types/tracker";

interface StreakBannerProps {
  stats: StreakStats;
  activeCategory: Category | null;
}

export default function StreakBanner({
  stats,
  activeCategory,
}: StreakBannerProps) {
  const { currentStreak, longestStreak, loggedToday, todayLevel, weekDays } =
    stats;
  const isAtRisk = currentStreak > 0 && !loggedToday;

  const ramp = getRampForColor(activeCategory?.color || "#2da44e");
  const todayFill = loggedToday ? ramp[todayLevel] : undefined;
  const isDarkTodayFill = loggedToday && todayLevel >= 3;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#d8dee4] rounded-[6px] px-3.5 py-2.5 shadow-2xs">
      {/* Streak Counter with Weight-Shaded Flame Box */}
      <div className="flex items-center gap-2.5">
        <span
          style={
            loggedToday
              ? {
                  backgroundColor: todayFill,
                  borderColor: "rgba(27,31,35,0.14)",
                }
              : undefined
          }
          className={`w-8 h-8 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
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
          <span className="text-base font-semibold font-mono text-[#171717]">
            {currentStreak}d
          </span>
          <span className="text-[11px] font-mono text-[#737373]">
            best {longestStreak}d
          </span>
          {isAtRisk && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] bg-[#fff8c5] border border-[#eac54f] text-[#9a6700]">
              at risk
            </span>
          )}
        </div>
      </div>

      {/* 7-day Weight-Shaded Streak Squares */}
      <div className="flex items-center gap-1">
        {weekDays.map((day) => {
          const isDark = day.completed && day.level >= 3;
          return (
            <div
              key={day.date}
              title={day.date}
              className="flex flex-col items-center gap-0.5"
            >
              <span
                style={
                  day.completed
                    ? {
                        backgroundColor: ramp[day.level],
                        borderColor: day.isToday
                          ? "#171717"
                          : "rgba(27,31,35,0.12)",
                      }
                    : undefined
                }
                className={`w-6 h-6 rounded-[3px] border flex items-center justify-center transition-colors ${
                  day.completed
                    ? isDark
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
