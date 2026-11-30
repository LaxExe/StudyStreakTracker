"use client";

import React from "react";
import { Flame, Check } from "lucide-react";
import { StreakStats } from "@/lib/stats";

interface StreakBannerProps {
  stats: StreakStats;
}

export default function StreakBanner({ stats }: StreakBannerProps) {
  const { currentStreak, longestStreak, loggedToday, weekDays } = stats;
  const isAtRisk = currentStreak > 0 && !loggedToday;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#d8dee4] rounded-[6px] px-3.5 py-2.5 shadow-2xs">
      {/* Streak Counter */}
      <div className="flex items-center gap-2.5">
        <span
          className={`w-8 h-8 rounded-[4px] border flex items-center justify-center shrink-0 ${
            loggedToday
              ? "bg-[#dafbe1] border-[#aceebb] text-[#1f883d]"
              : isAtRisk
              ? "bg-[#fff8c5] border-[#eac54f] text-[#b45309]"
              : "bg-[#f6f8fa] border-[#d8dee4] text-[#737373]"
          }`}
        >
          <Flame
            className={`w-4 h-4 ${
              loggedToday
                ? "fill-[#2da44e] text-[#1f883d]"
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

      {/* 7-day checkmarks */}
      <div className="flex items-center gap-1">
        {weekDays.map((day) => (
          <div
            key={day.date}
            title={day.date}
            className="flex flex-col items-center gap-0.5"
          >
            <span
              className={`w-6 h-6 rounded-[3px] border flex items-center justify-center ${
                day.completed
                  ? "bg-[#2da44e] border-[#1b7f37] text-white"
                  : day.isToday
                  ? "bg-[#fafafa] border-[#171717] border-dashed"
                  : "bg-[#f6f8fa] border-[#ebebeb]"
              }`}
            >
              {day.completed && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span
              className={`text-[9px] font-mono ${
                day.isToday ? "text-[#171717] font-semibold" : "text-[#a8a8a8]"
              }`}
            >
              {day.label[0]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
