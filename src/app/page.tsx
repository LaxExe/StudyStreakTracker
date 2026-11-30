"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Mic, Filter, Flame } from "lucide-react";

const PREVIEW_LEVELS = [
  0, 1, 2, 0, 3, 2, 1, 0, 2, 4, 3, 1, 0, 2, 3, 4, 2, 1, 0, 3, 4, 4, 2, 1, 3, 4,
  0, 1, 3, 2, 4, 3, 2, 1, 0, 2, 3, 4, 3, 2, 1, 2, 3, 4, 4, 3, 2, 1, 3, 4, 2, 4,
  1, 2, 3, 4, 2, 0, 1, 3, 2, 4, 3, 2, 1, 3, 4, 2, 0, 2, 3, 4, 3, 2, 1, 3, 4, 4,
  2, 0, 1, 2, 3, 4, 2, 1, 0, 3, 4, 3, 2, 1, 3, 4, 2, 3, 4, 4, 3, 2, 1, 2, 4, 3,
];

const RAMP = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  return (
    <div className="flex-1 flex flex-col justify-center py-12 sm:py-16 space-y-10 animate-fadeIn">
      {/* Hero */}
      <div className="max-w-2xl space-y-5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 text-[11px] font-mono bg-white border border-[#d8dee4] rounded-[4px] text-[#525252]">
          <span className="w-2 h-2 rounded-[2px] bg-[#2da44e]" />
          <span>voice-first activity graph</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#171717] leading-[1.1]">
          Log your day by voice.
          <br />
          <span className="text-[#2da44e]">Ship your streak</span> like code.
        </h1>

        <p className="text-sm sm:text-base text-[#525252] max-w-xl leading-relaxed">
          Speak what you worked on—linear algebra, gym, deep work—and
          StudyStreak auto-categorizes every session onto a filterable
          GitHub-style contribution wall.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] shadow-2xs transition-all active:scale-95"
          >
            <span>Start tracking</span>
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

      {/* Live Preview Card */}
      <div className="bg-white border border-[#d8dee4] rounded-[6px] shadow-subtle overflow-hidden">
        <div className="px-4 py-2.5 bg-[#f6f8fa] border-b border-[#d8dee4] flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-[2px] bg-[#2da44e]" />
            <span>&ldquo;I did three hours of linear algebra&rdquo;</span>
          </div>
          <span className="text-[#1f883d] font-semibold">
            Study +3 hrs (+3 pts)
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-13 sm:grid-cols-26 gap-1">
            {PREVIEW_LEVELS.map((lvl, i) => (
              <span
                key={i}
                className="aspect-square rounded-[2px] gh-cell"
                style={{ backgroundColor: RAMP[lvl] }}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#ebebeb]">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="w-7 h-7 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center text-[#171717] shrink-0">
                <Mic className="w-3.5 h-3.5 text-[#2da44e]" />
              </span>
              <div>
                <div className="font-medium text-[#171717]">Voice to log</div>
                <div className="text-[11px] font-mono text-[#737373]">
                  auto-duration &amp; category
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-xs">
              <span className="w-7 h-7 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center text-[#171717] shrink-0">
                <Filter className="w-3.5 h-3.5 text-[#0969da]" />
              </span>
              <div>
                <div className="font-medium text-[#171717]">
                  Tracker filters
                </div>
                <div className="text-[11px] font-mono text-[#737373]">
                  isolate gym, study, work
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-xs">
              <span className="w-7 h-7 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center text-[#171717] shrink-0">
                <Flame className="w-3.5 h-3.5 text-[#d97706]" />
              </span>
              <div>
                <div className="font-medium text-[#171717]">
                  Contribution wall
                </div>
                <div className="text-[11px] font-mono text-[#737373]">
                  52-week streak heatmap
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
