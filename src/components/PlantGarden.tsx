"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ActivityLog,
  Category,
  getColorForScore,
  getPlantSpeciesForColor,
} from "@/types/tracker";
import { computePlantState } from "@/lib/stats";
import { formatGrowthPercent } from "@/types/collection";
import PlantIllustration from "@/components/PlantIllustration";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

interface PlantGardenProps {
  categories: Category[];
  logs: ActivityLog[];
  activeCategoryId: string | "all";
  onSelectCategory: (id: string | "all") => void;
}

export default function PlantGarden({
  categories,
  logs,
  activeCategoryId,
  onSelectCategory,
}: PlantGardenProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const plants = useMemo(
    () =>
      categories.map((cat) => {
        const catLogs = logs.filter((l) => l.categoryId === cat.id);
        const state = computePlantState(catLogs);
        const { speciesLabel } = getPlantSpeciesForColor(cat.color);
        return { cat, state, speciesLabel };
      }),
    [categories, logs]
  );

  useEffect(() => {
    if (activeCategoryId === "all") return;
    const idx = plants.findIndex((p) => p.cat.id === activeCategoryId);
    if (idx >= 0 && scrollRef.current) {
      setActiveIndex(idx);
      scrollRef.current.scrollTo({
        left: idx * scrollRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  }, [activeCategoryId, plants]);

  const scrollToIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(plants.length - 1, idx));
    setActiveIndex(clamped);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        left: clamped * scrollRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < plants.length) {
      setActiveIndex(idx);
    }
  };

  if (plants.length === 0) return null;

  return (
    <section className="pb-5 border-b border-[#ebebeb]">
      {/* Unified Minimal Filter & Shelf Switcher */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={`px-2 py-1 text-xs font-mono rounded-[4px] transition-colors cursor-pointer shrink-0 ${
              activeCategoryId === "all"
                ? "bg-[#171717] text-white"
                : "text-[#737373] hover:text-[#171717]"
            }`}
          >
            All
          </button>

          {plants.map(({ cat, state }, idx) => {
            const isFiltered = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  scrollToIndex(idx);
                  onSelectCategory(isFiltered ? "all" : cat.id);
                }}
                className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs font-mono rounded-[4px] transition-colors cursor-pointer shrink-0 ${
                  isFiltered
                    ? "bg-[#171717] text-white"
                    : idx === activeIndex
                    ? "text-[#171717] font-medium"
                    : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-[1px]"
                  style={{
                    backgroundColor: state.dead ? "#a8a29e" : cat.color,
                  }}
                />
                <span>{cat.name}</span>
              </button>
            );
          })}

          <Link
            href="/trackers"
            title="Manage trackers"
            className="p-1 text-[#a8a8a8] hover:text-[#171717] transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous plant"
            className="p-1 text-[#737373] hover:text-[#171717] disabled:opacity-25 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= plants.length - 1}
            aria-label="Next plant"
            className="p-1 text-[#737373] hover:text-[#171717] disabled:opacity-25 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Open Swipeable Plant Shelf */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none"
      >
        {plants.map(({ cat, state, speciesLabel }) => {
          const barColor = state.dead
            ? "#a8a29e"
            : getColorForScore(
                Math.max(1, Math.min(10, state.growth / 10)),
                cat.color
              );
          const tierFill =
            state.dead || state.growth <= 0
              ? 0
              : state.growth % 100 === 0
              ? 100
              : Math.max(4, state.growth % 100);

          return (
            <div
              key={cat.id}
              className="w-full shrink-0 snap-center py-2 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-4 sm:gap-8"
            >
              {/* Plant on Plank */}
              <div className="flex flex-col items-center shrink-0">
                <PlantIllustration
                  colorHex={cat.color}
                  growth={state.growth}
                  dead={state.dead}
                  size={152}
                  seed={`${cat.id}:gen${state.generation}`}
                  history={state.history}
                  vitality={state.vitality}
                  droop={state.droop}
                />
                <div className="w-44 h-1.5 -mt-1.5 rounded-[2px] bg-[#ebe5dc] border border-[#d6ccc2]" />
              </div>

              {/* Clean Minimal Telemetry */}
              <div className="w-full max-w-sm space-y-2 text-center sm:text-left">
                <div className="flex items-baseline justify-center sm:justify-start gap-2">
                  <span className="text-base font-semibold text-[#171717] tracking-tight">
                    {cat.name}
                  </span>
                  <span className="text-xs font-mono text-[#737373]">
                    {speciesLabel}
                    {state.generation > 1 ? ` #${state.generation}` : ""}
                  </span>
                  <span className="text-xs font-mono text-[#a8a8a8]">
                    {state.dead ? "0%" : formatGrowthPercent(state.growth)}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-[#ebedf0] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full transition-all duration-500 ease-out"
                    style={{
                      width: `${tierFill}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                <p className="text-[11px] font-mono text-[#737373]">
                  {state.dead ? (
                    <span className="text-[#cf222e]">
                      Withered (missed 4d) · log to grow a new plant
                    </span>
                  ) : state.loggedToday ? (
                    <span className="text-[#1f883d]">Watered today</span>
                  ) : state.shrinking ? (
                    <span className="text-[#9a6700]">
                      Missed {state.consecutiveMissed}d · {state.daysUntilDeath}d
                      left
                    </span>
                  ) : (
                    <span>Log today to grow</span>
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle Dots */}
      {plants.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {plants.map(({ cat }, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => scrollToIndex(idx)}
              aria-label={`View ${cat.name}`}
              className={`h-1 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? "w-4 bg-[#171717]" : "w-1.5 bg-[#d8dee4]"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
