"use client";

import React, { useEffect, useRef, useState } from "react";
import { getColorForScore, isDarkScore } from "@/types/tracker";

interface WeightPieControlProps {
  value: number; // 1..10
  onChange: (weight: number) => void;
  colorHex?: string;
  readOnly?: boolean;
}

function PieSvg({
  weight,
  size,
  fillColor,
}: {
  weight: number;
  size: number;
  fillColor: string;
}) {
  const clamped = Math.max(1, Math.min(10, weight));
  const r = size / 2 - 1;
  const cx = size / 2;
  const cy = size / 2;

  if (clamped >= 10) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="shrink-0"
        aria-hidden="true"
      >
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={fillColor}
          stroke="rgba(27,31,35,0.2)"
          strokeWidth={1}
        />
      </svg>
    );
  }

  const angle = (clamped / 10) * 2 * Math.PI - Math.PI / 2;
  const x = cx + r * Math.cos(angle);
  const y = cy + r * Math.sin(angle);
  const largeArc = clamped > 5 ? 1 : 0;

  const d = [
    `M ${cx} ${cy}`,
    `L ${cx} ${cy - r}`,
    `A ${r} ${r} 0 ${largeArc} 1 ${x} ${y}`,
    "Z",
  ].join(" ");

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
      aria-hidden="true"
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#ebedf0"
        stroke="rgba(27,31,35,0.12)"
        strokeWidth={1}
      />
      <path d={d} fill={fillColor} />
    </svg>
  );
}

export default function WeightPieControl({
  value,
  onChange,
  colorHex = "#2da44e",
  readOnly = false,
}: WeightPieControlProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fillColor = getColorForScore(value, colorHex);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  if (readOnly) {
    return (
      <span
        title={`${value * 10}%`}
        className="inline-flex items-center gap-1 text-[10px] font-mono text-[#525252]"
      >
        <PieSvg weight={value} size={14} fillColor={fillColor} />
        <span>{value}/10</span>
      </span>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={`Weight ${value}/10 (${value * 10}%)`}
        className="inline-flex items-center gap-1.5 px-1.5 py-1 sm:py-0.5 text-[10px] font-mono text-[#171717] bg-[#f6f8fa] hover:bg-[#eef1f4] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
      >
        <PieSvg weight={value} size={14} fillColor={fillColor} />
        <span>{value}/10</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 z-40 w-56 max-w-[calc(100vw-2rem)] bg-white border border-[#d8dee4] rounded-[6px] shadow-modal p-3 space-y-2.5 animate-scaleIn">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <PieSvg weight={value} size={38} fillColor={fillColor} />
              <div>
                <div className="text-sm font-semibold font-mono text-[#171717] leading-none">
                  {value}/10
                </div>
                <div className="text-[10px] font-mono text-[#737373] mt-0.5">
                  {value * 10}%
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-mono text-[#525252] hover:text-[#171717] px-2 py-1 bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] cursor-pointer"
            >
              Done
            </button>
          </div>

          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-label="Weight slider 1 to 10"
            style={{ accentColor: fillColor }}
            className="w-full cursor-pointer h-2"
          />

          <div className="grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
              const stepColor = getColorForScore(n, colorHex);
              const dark = isDarkScore(n);
              const selected = value === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange(n)}
                  style={{ backgroundColor: stepColor }}
                  className={`py-1 text-[10px] font-mono rounded-[3px] transition-all active:scale-95 cursor-pointer ${
                    dark ? "text-white font-semibold" : "text-[#171717]"
                  } ${
                    selected
                      ? "ring-2 ring-[#171717] ring-offset-1"
                      : "border border-black/10 hover:opacity-90"
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
