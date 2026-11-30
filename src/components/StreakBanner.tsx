"use client";

import React from "react";
import { Flame, Check, Trophy } from "lucide-react";
import { StreakStats } from "@/lib/stats";

interface StreakBannerProps {
  stats: StreakStats;
  encouragement?: string | null;
  filterLabel?: string | null;
}

export default function StreakBanner({
  stats,
  encouragement,
  filterLabel,
}: StreakBannerProps) {
  const { currentStreak, longestStreak, loggedToday, weekDays } = stats;

  const isAtRisk = currentStreak > 0 && !loggedToday;

  const statusText = encouragement
    ? encouragement
    : loggedToday
    ? currentStreak > 1
      ? `${currentStreak} days in a row. Your streak is safe today.`
      : "Day 1 locked in. Come back tomorrow to build your streak."
    : isAtRisk
    ? `Log today's highlights to keep your ${currentStreak}-day streak alive.`
    : "Write 3–5 meaningful things you did today to start your streak.";

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      {/* Left: Flame + Streak Counter + Motivation */}
      <div className="flex items-start sm:items-center gap-3.5">
        <div
          className={`w-11 h-11 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
            loggedToday
              ? "bg-[#dafbe1] border-[#aceebb] text-[#1f883d]"
              : isAtRisk
              ? "bg-[#fff8c5] border-[#eac54f] text-[#b45309]"
              : "bg-[#f6f8fa] border-[#d8dee4] text-[#737373]"
          }`}
        >
          <Flame
            className={`w-5 h-5 ${
              loggedToday
                ? "fill-[#2da44e] text-[#1f883d]"
                : isAtRisk
                ? "fill-[#f59e0b] text-[#b45309]"
                : ""
            }`}
          />
        </div>

        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-semibold font-mono tracking-tight text-[#171717]">
              {currentStreak} {currentStreak === 1 ? "day" : "days"}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono bg-[#f6f8fa] border border-[#ebebeb] rounded-[4px] text-[#525252]">
              <Trophy className="w-2.5 h-2.5 text-[#d97706]" />
              best {longestStreak}
            </span>
            {filterLabel && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] text-[#171717]">
                {filterLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-[#525252]">{statusText}</p>
        </div>
      </div>

      {/* Right: 7-day Duolingo Streak Strip */}
      <div className="flex items-center gap-1.5 shrink-0">
        {weekDays.map((day) => (
          <div
            key={day.date}
            className="flex flex-col items-center gap-1"
            title={day.date}
          >
            <div
              className={`w-7 h-7 rounded-[4px] border flex items-center justify-center transition-all ${
                day.completed
                  ? "bg-[#2da44e] border-[#1b7f37] text-white"
                  : day.isToday
                  ? "bg-[#fafafa] border-[#171717] border-dashed text-[#737373]"
                  : "bg-[#f6f8fa] border-[#ebebeb] text-[#a8a8a8]"
              }`}
            >
              {day.completed ? (
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              ) : (
                <span className="w-1.5 h-1.5 rounded-[1px] bg-[#d8dee4]" />
              )}
            </div>
            <span
              className={`text-[10px] font-mono ${
                day.isToday
                  ? "text-[#171717] font-semibold"
                  : "text-[#737373]"
              }`}
            >
              {day.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
