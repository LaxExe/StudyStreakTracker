"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ActivityLog, Category } from "@/types/tracker";
import {
  createLog,
  deleteLog,
  loadCategories,
  loadLogs,
} from "@/lib/store";
import { computeStreakStats, formatHours } from "@/lib/stats";
import VoiceLogger from "@/components/VoiceLogger";
import ContributionGraph from "@/components/ContributionGraph";
import ActivityTimeline from "@/components/ActivityTimeline";
import { Flame, Trophy, Clock, Zap, Plus } from "lucide-react";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [activeCategoryId, setActiveCategoryId] = useState<string | "all">(
    "all"
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [cats, loadedLogs] = await Promise.all([
        loadCategories(user.uid),
        loadLogs(user.uid),
      ]);
      setCategories(cats);
      setLogs(loadedLogs);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void refreshData();
    }
  }, [user, refreshData]);

  const activeCategory = useMemo(
    () =>
      activeCategoryId === "all"
        ? null
        : categories.find((c) => c.id === activeCategoryId) || null,
    [activeCategoryId, categories]
  );

  const filteredLogs = useMemo(
    () =>
      activeCategoryId === "all"
        ? logs
        : logs.filter((l) => l.categoryId === activeCategoryId),
    [logs, activeCategoryId]
  );

  const stats = useMemo(
    () => computeStreakStats(filteredLogs),
    [filteredLogs]
  );

  const handleCreateLog = async (
    input: Omit<ActivityLog, "id" | "createdAt">
  ) => {
    if (!user) throw new Error("Not authenticated");
    const created = await createLog(user.uid, input);
    setLogs((prev) => [created, ...prev]);
    return created;
  };

  const handleDeleteLog = async (logId: string) => {
    if (!user) return;
    setLogs((prev) => prev.filter((l) => l.id !== logId));
    await deleteLog(user.uid, logId);
  };

  if (authLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#737373]">
        Loading...
      </div>
    );
  }

  return (
    <div className="py-5 sm:py-6 space-y-5 animate-fadeIn">
      {/* Voice & Quick Command Logger */}
      <VoiceLogger
        categories={categories}
        onCreateLog={handleCreateLog}
        onUndoLog={handleDeleteLog}
      />

      {/* Filter Bar (All + Activity-Specific Trackers) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveCategoryId("all");
              setSelectedDate(null);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-[4px] border transition-all active:scale-95 cursor-pointer ${
              activeCategoryId === "all"
                ? "bg-[#171717] text-white border-[#171717]"
                : "bg-white text-[#525252] hover:text-[#171717] border-[#d8dee4]"
            }`}
          >
            <span>All</span>
            <span
              className={`text-[10px] ${
                activeCategoryId === "all" ? "text-[#a8a8a8]" : "text-[#737373]"
              }`}
            >
              {logs.length}
            </span>
          </button>

          {categories.map((cat) => {
            const count = logs.filter((l) => l.categoryId === cat.id).length;
            const isActive = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategoryId(cat.id);
                  setSelectedDate(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-[4px] border transition-all active:scale-95 cursor-pointer ${
                  isActive
                    ? "bg-[#171717] text-white border-[#171717]"
                    : "bg-white text-[#525252] hover:text-[#171717] border-[#d8dee4]"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
                <span
                  className={`text-[10px] ${
                    isActive ? "text-[#a8a8a8]" : "text-[#737373]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <Link
          href="/trackers"
          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-[#525252] hover:text-[#171717] bg-[#f6f8fa] hover:bg-white border border-[#d8dee4] rounded-[4px] transition-all active:scale-95"
        >
          <Plus className="w-3 h-3" />
          <span>Trackers</span>
        </Link>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white border border-[#d8dee4] rounded-[6px] p-3 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#737373]">
            <span>Current streak</span>
            <Flame className="w-3.5 h-3.5 text-[#2da44e]" />
          </div>
          <div className="mt-1 text-xl font-semibold font-mono text-[#171717]">
            {stats.currentStreak}
            <span className="text-xs font-normal text-[#737373] ml-1">
              {stats.currentStreak === 1 ? "day" : "days"}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#d8dee4] rounded-[6px] p-3 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#737373]">
            <span>Longest streak</span>
            <Trophy className="w-3.5 h-3.5 text-[#d97706]" />
          </div>
          <div className="mt-1 text-xl font-semibold font-mono text-[#171717]">
            {stats.longestStreak}
            <span className="text-xs font-normal text-[#737373] ml-1">
              {stats.longestStreak === 1 ? "day" : "days"}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#d8dee4] rounded-[6px] p-3 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#737373]">
            <span>Total time</span>
            <Clock className="w-3.5 h-3.5 text-[#0969da]" />
          </div>
          <div className="mt-1 text-xl font-semibold font-mono text-[#171717]">
            {formatHours(stats.totalHours)}
          </div>
        </div>

        <div className="bg-white border border-[#d8dee4] rounded-[6px] p-3 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#737373]">
            <span>Total points</span>
            <Zap className="w-3.5 h-3.5 text-[#8250df]" />
          </div>
          <div className="mt-1 text-xl font-semibold font-mono text-[#171717]">
            {stats.totalPoints}
            <span className="text-xs font-normal text-[#737373] ml-1">pts</span>
          </div>
        </div>
      </div>

      {/* GitHub-Style 52-Week Contribution Wall */}
      {loadingData ? (
        <div className="bg-white border border-[#d8dee4] rounded-[6px] h-44 flex items-center justify-center text-xs font-mono text-[#a8a8a8]">
          Loading contribution wall...
        </div>
      ) : (
        <ContributionGraph
          logs={filteredLogs}
          activeCategory={activeCategory}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      )}

      {/* Contribution Activity Timeline */}
      {!loadingData && (
        <ActivityTimeline
          logs={filteredLogs}
          categories={categories}
          selectedDate={selectedDate}
          onDeleteLog={handleDeleteLog}
        />
      )}
    </div>
  );
}
