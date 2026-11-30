"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityLog,
  Category,
  getColorForScore,
  getPlantSpeciesForColor,
} from "@/types/tracker";
import { computePlantState } from "@/lib/stats";
import PlantIllustration from "@/components/PlantIllustration";
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  AlertTriangle,
  Skull,
} from "lucide-react";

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

  // When a user clicks a category filter pill, scroll the shelf to that plant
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
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs overflow-hidden">
      {/* Shelf Top Bar */}
      <div className="px-3.5 py-2 bg-[#f6f8fa] border-b border-[#d8dee4] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {plants.map(({ cat, state }, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => scrollToIndex(idx)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono rounded-[4px] border transition-all cursor-pointer shrink-0 ${
                  isCurrent
                    ? "bg-white text-[#171717] border-[#d8dee4] shadow-2xs font-medium"
                    : "text-[#737373] border-transparent hover:text-[#171717]"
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
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous plant"
            className="p-1 text-[#525252] hover:text-[#171717] bg-white border border-[#d8dee4] rounded-[4px] disabled:opacity-35 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= plants.length - 1}
            aria-label="Next plant"
            className="p-1 text-[#525252] hover:text-[#171717] bg-white border border-[#d8dee4] rounded-[4px] disabled:opacity-35 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Swipeable Plant Shelf Carousel */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none"
      >
        {plants.map(({ cat, state, speciesLabel }) => {
          const barColor = state.dead
            ? "#a8a29e"
            : getColorForScore(Math.max(1, state.growth / 10), cat.color);
          const isFiltered = activeCategoryId === cat.id;

          return (
            <div
              key={cat.id}
              className="w-full shrink-0 snap-center px-4 sm:px-6 pt-4 pb-4 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6"
            >
              {/* Plant on Minimalist Shelf */}
              <div className="flex flex-col items-center shrink-0">
                <PlantIllustration
                  colorHex={cat.color}
                  growth={state.growth}
                  dead={state.dead}
                  size={124}
                />
                {/* Crisp shelf plank */}
                <div className="w-40 h-2 -mt-1.5 rounded-[2px] bg-[#f0ebe3] border border-[#d6ccc2] shadow-2xs" />
              </div>

              {/* Plant Telemetry & Lifecycle */}
              <div className="flex-1 w-full sm:w-auto space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px]"
                        style={{
                          backgroundColor: state.dead ? "#a8a29e" : cat.color,
                        }}
                      />
                      <span className="text-sm sm:text-base font-semibold text-[#171717] tracking-tight">
                        {cat.name}
                      </span>
                      <span className="text-[11px] font-mono text-[#737373]">
                        {speciesLabel}
                        {state.generation > 1 ? ` #${state.generation}` : ""}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectCategory(isFiltered ? "all" : cat.id)
                    }
                    className={`px-2 py-0.5 text-[10px] font-mono rounded-[4px] border transition-all active:scale-95 cursor-pointer ${
                      isFiltered
                        ? "bg-[#171717] text-white border-[#171717]"
                        : "bg-[#f6f8fa] text-[#525252] hover:text-[#171717] border-[#d8dee4]"
                    }`}
                  >
                    {isFiltered ? "Filtered" : "Filter"}
                  </button>
                </div>

                {/* Growth Bar */}
                <div className="space-y-1">
                  <div className="w-full h-2 bg-[#ebedf0] rounded-[3px] overflow-hidden">
                    <div
                      className="h-full transition-all duration-500 ease-out"
                      style={{
                        width: state.dead
                          ? "0%"
                          : `${Math.max(4, state.growth)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#737373]">
                    <span>
                      {state.dead ? "withered" : `${state.stage} · ${state.growth}%`}
                    </span>
                    <span>
                      {state.daysAlive > 0 && !state.dead
                        ? `${state.daysAlive}d grown`
                        : ""}
                    </span>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  {state.dead ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#ffebe9] border border-[#ff8182]/40 text-[#cf222e]">
                      <Skull className="w-3 h-3" />
                      <span>Missed 4d · log to grow a new plant</span>
                    </span>
                  ) : state.loggedToday ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#dafbe1] border border-[#aceebb] text-[#1f883d]">
                      <Droplets className="w-3 h-3" />
                      <span>Watered today</span>
                    </span>
                  ) : state.shrinking ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#fff8c5] border border-[#eac54f] text-[#9a6700]">
                      <AlertTriangle className="w-3 h-3" />
                      <span>
                        Missed {state.consecutiveMissed}d ·{" "}
                        {state.daysUntilDeath}d before it dies
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#f6f8fa] border border-[#ebebeb] text-[#737373]">
                      <span>Log today to grow</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Dots */}
      {plants.length > 1 && (
        <div className="pb-2.5 flex items-center justify-center gap-1.5">
          {plants.map(({ cat }, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => scrollToIndex(idx)}
              aria-label={`View ${cat.name} plant`}
              className={`h-1.5 rounded-[2px] transition-all cursor-pointer ${
                idx === activeIndex
                  ? "w-5 bg-[#171717]"
                  : "w-1.5 bg-[#d8dee4] hover:bg-[#8c959f]"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
