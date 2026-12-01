"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ActivityLog, Category } from "@/types/tracker";
import {
  createLogsBatch,
  deleteLog,
  subscribeCategories,
  subscribeLogs,
  updateLog,
} from "@/lib/store";
import { computeStreakStats, toLocalDateString } from "@/lib/stats";
import StreakBanner from "@/components/StreakBanner";
import PlantGarden from "@/components/PlantGarden";
import DailyHighlightsCard from "@/components/DailyHighlightsCard";
import MonthlyContributionWall from "@/components/MonthlyContributionWall";
import DayDetailPanel from "@/components/DayDetailPanel";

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

  useEffect(() => {
    if (!user) return;
    setLoadingData(true);
    let catsReady = false;
    let logsReady = false;
    const checkDone = () => {
      if (catsReady && logsReady) setLoadingData(false);
    };

    const unsubCats = subscribeCategories(
      user.uid,
      (cats) => {
        setCategories(cats);
        catsReady = true;
        checkDone();
      },
      () => {
        catsReady = true;
        checkDone();
      }
    );

    const unsubLogs = subscribeLogs(
      user.uid,
      (loadedLogs) => {
        setLogs(loadedLogs);
        logsReady = true;
        checkDone();
      },
      () => {
        logsReady = true;
        checkDone();
      }
    );

    return () => {
      unsubCats();
      unsubLogs();
    };
  }, [user]);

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
    await createLogsBatch(
      user.uid,
      items.map((item) => ({
        ...item,
        date: todayStr,
      }))
    );
    setSelectedDate(todayStr);
  };

  const handleUpdateLog = async (
    logId: string,
    patch: Partial<
      Pick<ActivityLog, "text" | "categoryId" | "categoryName" | "weight">
    >
  ) => {
    if (!user) return;
    await updateLog(user.uid, logId, patch);
  };

  const handleDeleteLog = async (logId: string) => {
    if (!user) return;
    await deleteLog(user.uid, logId);
  };

  if (authLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#737373]">
        ...
      </div>
    );
  }

  const showPastDayDetail = selectedDate !== todayStr;

  return (
    <div className="py-5 sm:py-6 space-y-6 animate-fadeIn">
      {/* 1. Open Swipeable Plant Shelf (Very First Thing) */}
      {!loadingData && (
        <PlantGarden
          categories={categories}
          logs={logs}
          activeCategoryId={activeCategoryId}
          onSelectCategory={setActiveCategoryId}
        />
      )}

      {/* 2. Slim Borderless Streak Row */}
      <StreakBanner stats={stats} activeCategory={activeCategory} />

      {/* 3. Main Content:
            - Mobile (< md): Calendar (+ clicked past day) -> Today Log (VERY LAST)
            - iPad & Desktop (md+): Left = Today Log, Right = Calendar (+ clicked past day) */}
      <div className="flex flex-col md:grid md:grid-cols-12 gap-6 md:gap-8 items-start">
        <div className="w-full order-1 md:order-none md:col-start-6 md:col-span-7 space-y-4">
          {loadingData ? (
            <div className="py-16 text-center text-xs font-mono text-[#a8a8a8]">
              ...
            </div>
          ) : (
            <>
              <MonthlyContributionWall
                logs={filteredLogs}
                activeCategory={activeCategory}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />

              {showPastDayDetail && (
                <DayDetailPanel
                  selectedDate={selectedDate}
                  logs={filteredLogs}
                  categories={categories}
                  onUpdateLog={handleUpdateLog}
                  onDeleteLog={handleDeleteLog}
                />
              )}
            </>
          )}
        </div>

        {/* Today Log: Very last on mobile, left column on iPad/Desktop */}
        <div className="w-full order-2 md:order-none md:col-start-1 md:col-span-5 md:row-start-1">
          <DailyHighlightsCard
            categories={categories}
            todayLogs={todayLogs}
            onSaveLogs={handleSaveLogs}
            onUpdateLog={handleUpdateLog}
            onDeleteLog={handleDeleteLog}
          />
        </div>
      </div>
    </div>
  );
}
