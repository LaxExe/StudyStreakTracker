"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Mic, Filter, Flame } from "lucide-react";

const PREVIEW_DAYS = [
  0, 2, 3, 4, 2, 3, 4, 3, 4, 2, 3, 4, 0, 2, 3, 4, 3, 4, 2, 3, 4, 3, 4, 4, 2, 3,
  4, 3, 4, 3,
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
          <span>daily highlights · ai-categorized · streak wall</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#171717] leading-[1.1]">
          Log 3–5 wins each day.
          <br />
          <span className="text-[#2da44e]">Keep your streak alive.</span>
        </h1>

        <p className="text-sm sm:text-base text-[#525252] max-w-xl leading-relaxed">
          Write or speak the meaningful things you did today. AI categorizes
          every highlight into your trackers, lights up your monthly grid, and
          lets you click any day to revisit what you accomplished.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] shadow-2xs transition-all active:scale-95"
          >
            <span>Start your streak</span>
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
            <Flame className="w-3.5 h-3.5 fill-[#2da44e] text-[#1f883d]" />
            <span className="font-semibold text-[#171717]">14 day streak</span>
          </div>
          <span className="text-[#1f883d] font-medium">
            3 highlights logged today
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
            {PREVIEW_DAYS.map((lvl, i) => (
              <span
                key={i}
                className="aspect-square rounded-[3px] gh-cell"
                style={{ backgroundColor: RAMP[lvl] }}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#ebebeb]">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="w-7 h-7 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center shrink-0">
                <Mic className="w-3.5 h-3.5 text-[#2da44e]" />
              </span>
              <div>
                <div className="font-medium text-[#171717]">AI voice &amp; text</div>
                <div className="text-[11px] font-mono text-[#737373]">
                  LLM auto-categorization
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-xs">
              <span className="w-7 h-7 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center shrink-0">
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
              <span className="w-7 h-7 rounded-[4px] bg-[#f6f8fa] border border-[#d8dee4] flex items-center justify-center shrink-0">
                <Flame className="w-3.5 h-3.5 text-[#d97706]" />
              </span>
              <div>
                <div className="font-medium text-[#171717]">
                  Monthly streak wall
                </div>
                <div className="text-[11px] font-mono text-[#737373]">
                  click any day to inspect
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
