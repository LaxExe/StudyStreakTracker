"use client";

import React, { useMemo } from "react";
import { ActivityLog, Category, getColorForScore, getPlantSpeciesForColor } from "@/types/tracker";
import { computePlantState } from "@/lib/stats";
import PlantIllustration from "@/components/PlantIllustration";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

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

  if (plants.length === 0) return null;

  return (
    <section className="bg-white border border-[#d8dee4] rounded-[6px] shadow-2xs p-3 sm:p-3.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {plants.map(({ cat, state, speciesLabel }) => {
          const isSelected = activeCategoryId === cat.id;
          const barColor = getColorForScore(
            Math.max(1, state.growth / 10),
            cat.color
          );

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                onSelectCategory(isSelected ? "all" : cat.id)
              }
              className={`group flex flex-col items-center p-2.5 rounded-[5px] border text-left transition-all active:scale-95 cursor-pointer ${
                isSelected
                  ? "bg-[#f6f8fa] border-[#171717]"
                  : "bg-[#fafafa] hover:bg-[#f6f8fa] border-[#ebebeb] hover:border-[#d8dee4]"
              }`}
            >
              {/* Status delta top-right */}
              <div className="w-full flex items-center justify-between text-[10px] font-mono">
                <span className="inline-flex items-center gap-1 text-[#525252] truncate">
                  <span
                    className="w-1.5 h-1.5 rounded-[1px] shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate font-medium text-[#171717]">
                    {cat.name}
                  </span>
                </span>

                {state.loggedToday ? (
                  <ArrowUpRight className="w-3 h-3 text-[#2da44e] shrink-0" />
                ) : state.shrinking ? (
                  <ArrowDownRight className="w-3 h-3 text-[#d97706] shrink-0" />
                ) : (
                  <span className="text-[#a8a8a8]">{state.growth}%</span>
                )}
              </div>

              {/* Plant SVG */}
              <div className="my-1">
                <PlantIllustration
                  colorHex={cat.color}
                  growth={state.growth}
                  size={56}
                />
              </div>

              {/* Slim growth bar + species */}
              <div className="w-full space-y-1">
                <div className="w-full h-1 bg-[#ebedf0] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.max(4, state.growth)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono text-[#737373]">
                  <span>{speciesLabel}</span>
                  <span>{state.growth}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
