"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight } from "lucide-react";
import PlantIllustration from "@/components/PlantIllustration";
import { getColorForScore } from "@/types/tracker";

const PREVIEW_SCORES = [
  0, 3, 6, 8, 5, 7, 9, 4, 8, 10, 6, 7, 0, 5, 8, 9, 6, 10, 4, 7, 9,
];

const SHOWCASE_PLANTS = [
  { name: "Study", species: "Fern", color: "#2da44e", growth: 84 },
  { name: "Work", species: "Agave", color: "#0969da", growth: 72 },
  { name: "Fitness", species: "Sunflower", color: "#d97706", growth: 60 },
  { name: "Personal", species: "Lavender", color: "#8250df", growth: 92 },
];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  return (
    <div className="flex-1 flex flex-col justify-center py-10 sm:py-16 space-y-8 animate-fadeIn">
      {/* Hero */}
      <div className="max-w-xl space-y-4">
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#171717] leading-[1.08]">
          Log your day.
          <br />
          <span className="text-[#2da44e]">Grow your streak.</span>
        </h1>

        <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
          Speak or write 3–5 highlights a day. Rate each effort 1–10, watch your
          monthly grid shade by intensity, and keep every tracker&apos;s plant
          growing.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] shadow-2xs transition-all active:scale-95"
          >
            <span>Get started</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#171717] bg-white hover:bg-[#f6f8fa] border border-[#d8dee4] rounded-[6px] shadow-2xs transition-all active:scale-95"
          >
            <span>Sign in</span>
          </Link>
        </div>
      </div>

      {/* Preview Card: Living Plants + Weighted Grid */}
      <div className="bg-white border border-[#d8dee4] rounded-[6px] shadow-subtle p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SHOWCASE_PLANTS.map((p) => (
            <div
              key={p.name}
              className="flex flex-col items-center p-3 rounded-[5px] bg-[#fafafa] border border-[#ebebeb]"
            >
              <PlantIllustration
                colorHex={p.color}
                growth={p.growth}
                size={56}
              />
              <span className="mt-1 text-xs font-medium text-[#171717]">
                {p.name}
              </span>
              <span className="text-[10px] font-mono text-[#737373]">
                {p.species} · {p.growth}%
              </span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#ebebeb] grid grid-cols-7 sm:grid-cols-21 gap-1.5">
          {PREVIEW_SCORES.map((s, i) => (
            <span
              key={i}
              className="aspect-square rounded-[3px] gh-cell"
              style={{ backgroundColor: getColorForScore(s, "#2da44e") }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
