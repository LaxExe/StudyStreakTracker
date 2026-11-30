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
  updateLog,
} from "@/lib/store";
import { computeStreakStats, toLocalDateString } from "@/lib/stats";
import StreakBanner from "@/components/StreakBanner";
import PlantGarden from "@/components/PlantGarden";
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
      weight: number;
      source: "voice" | "text";
    }[]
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
  };

  const handleUpdateLog = async (
    logId: string,
    patch: Partial<
      Pick<ActivityLog, "text" | "categoryId" | "categoryName" | "weight">
    >
  ) => {
    if (!user) return;
    setLogs((prev) =>
      prev.map((l) => (l.id === logId ? { ...l, ...patch } : l))
    );
    await updateLog(user.uid, logId, patch);
  };

  const handleDeleteLog = async (logId: string) => {
    if (!user) return;
    setLogs((prev) => prev.filter((l) => l.id !== logId));
    await deleteLog(user.uid, logId);
  };

  if (authLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#737373]">
        ...
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-5 space-y-3.5 sm:space-y-4 animate-fadeIn">
      {/* 1. VERY FIRST THING: Swipeable Plant Shelf */}
      {!loadingData && (
        <PlantGarden
          categories={categories}
          logs={logs}
          activeCategoryId={activeCategoryId}
          onSelectCategory={setActiveCategoryId}
        />
      )}

      {/* 2. Weight-Shaded Streak Strip */}
      <StreakBanner stats={stats} activeCategory={activeCategory} />

      {/* 3. Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none sm:flex-wrap pb-0.5">
        <button
          type="button"
          onClick={() => setActiveCategoryId("all")}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 text-xs font-mono rounded-[4px] border transition-all active:scale-95 cursor-pointer shrink-0 ${
            activeCategoryId === "all"
              ? "bg-[#171717] text-white border-[#171717]"
              : "bg-white text-[#525252] hover:text-[#171717] border-[#d8dee4]"
          }`}
        >
          <span>All</span>
          <span className="text-[10px] opacity-60">{logs.length}</span>
        </button>

        {categories.map((cat) => {
          const count = logs.filter((l) => l.categoryId === cat.id).length;
          const isActive = activeCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategoryId(cat.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 text-xs font-mono rounded-[4px] border transition-all active:scale-95 cursor-pointer shrink-0 ${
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
              <span className="text-[10px] opacity-60">{count}</span>
            </button>
          );
        })}

        <Link
          href="/trackers"
          title="Manage trackers"
          className="inline-flex items-center justify-center w-8 h-8 sm:w-7 sm:h-7 text-[#525252] hover:text-[#171717] bg-[#f6f8fa] hover:bg-white border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 4. Main Workspace:
            - Mobile (< md): Monthly Wall -> Day Detail -> Today's Highlights (VERY LAST!)
            - iPad & Desktop (md+): Left = Today + Day Detail, Right = Monthly Wall */}
      <div className="flex flex-col md:grid md:grid-cols-12 gap-4 items-start">
        {/* Monthly Wall: first on mobile, right column on iPad/Desktop */}
        <div className="w-full order-1 md:order-none md:col-start-6 md:col-span-7 md:row-start-1 md:row-span-2">
          {loadingData ? (
            <div className="bg-white border border-[#d8dee4] rounded-[6px] h-64 flex items-center justify-center text-xs font-mono text-[#a8a8a8]">
              ...
            </div>
          ) : (
            <MonthlyContributionWall
              logs={filteredLogs}
              activeCategory={activeCategory}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          )}
        </div>

        {/* Today's Highlights: VERY LAST on mobile (order-3), top-left on iPad/Desktop */}
        <div className="w-full order-3 md:order-none md:col-start-1 md:col-span-5 md:row-start-1">
          <DailyHighlightsCard
            categories={categories}
            todayLogs={todayLogs}
            onSaveLogs={handleSaveLogs}
            onUpdateLog={handleUpdateLog}
            onDeleteLog={handleDeleteLog}
          />
        </div>

        {/* Day Detail: second on mobile (order-2), bottom-left on iPad/Desktop */}
        {!loadingData && (
          <div className="w-full order-2 md:order-none md:col-start-1 md:col-span-5 md:row-start-2">
            <DayDetailPanel
              selectedDate={selectedDate}
              logs={filteredLogs}
              categories={categories}
              onUpdateLog={handleUpdateLog}
              onDeleteLog={handleDeleteLog}
            />
          </div>
        )}
      </div>
    </div>
  );
}
