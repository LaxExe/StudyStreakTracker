"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ActivityLog, Category } from "@/types/tracker";
import {
  createLogsBatch,
  deleteLog,
  loadCategories,
  loadLogs,
} from "@/lib/store";
import { computeStreakStats, toLocalDateString } from "@/lib/stats";
import StreakBanner from "@/components/StreakBanner";
import DailyHighlightsCard from "@/components/DailyHighlightsCard";
import MonthlyContributionWall from "@/components/MonthlyContributionWall";
import DayDetailPanel from "@/components/DayDetailPanel";
import { Plus } from "lucide-react";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [activeCategoryId, setActiveCategoryId] = useState<string | "all">(
    "all"
  );
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    toLocalDateString()
  );
  const [encouragement, setEncouragement] = useState<string | null>(null);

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

  const todayStr = useMemo(() => toLocalDateString(), []);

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

  const todayLogs = useMemo(
    () =>
      logs
        .filter((l) => l.date === todayStr)
        .sort((a, b) => a.createdAt - b.createdAt),
    [logs, todayStr]
  );

  const stats = useMemo(
    () => computeStreakStats(filteredLogs),
    [filteredLogs]
  );

  const handleSaveLogs = async (
    items: {
      text: string;
      categoryId: string;
      categoryName: string;
      source: "voice" | "text";
    }[],
    aiEncouragement?: string
  ) => {
    if (!user) return;
    const created = await createLogsBatch(
      user.uid,
      items.map((item) => ({
        ...item,
        date: todayStr,
      }))
    );
    setLogs((prev) => [...created.reverse(), ...prev]);
    setSelectedDate(todayStr);
    if (aiEncouragement) {
      setEncouragement(aiEncouragement);
    }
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
      {/* Duolingo-style Streak Motivation Banner */}
      <StreakBanner
        stats={stats}
        encouragement={encouragement}
        filterLabel={activeCategory?.name || null}
      />

      {/* Highlights-style Daily Log Card (3-5 meaningful things + LLM Voice) */}
      <DailyHighlightsCard
        categories={categories}
        todayLogs={todayLogs}
        onSaveLogs={handleSaveLogs}
      />

      {/* Tracker Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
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
                onClick={() => setActiveCategoryId(cat.id)}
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

      {/* Monthly Contribution Wall + Click-a-Day Detail View */}
      {loadingData ? (
        <div className="bg-white border border-[#d8dee4] rounded-[6px] h-52 flex items-center justify-center text-xs font-mono text-[#a8a8a8]">
          Loading...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7">
            <MonthlyContributionWall
              logs={filteredLogs}
              activeCategory={activeCategory}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          </div>
          <div className="lg:col-span-5">
            <DayDetailPanel
              selectedDate={selectedDate}
              logs={filteredLogs}
              categories={categories}
              onDeleteLog={handleDeleteLog}
            />
          </div>
        </div>
      )}
    </div>
  );
}
