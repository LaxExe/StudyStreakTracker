"use client";

import React, { useEffect, useRef, useState } from "react";
import { getRampForColor } from "@/types/tracker";

interface WeightPieControlProps {
  value: number; // 1..10
  onChange: (weight: number) => void;
  colorHex?: string;
  readOnly?: boolean;
}

export function getShadeForWeight(
  weight: number,
  colorHex = "#2da44e"
): string {
  const ramp = getRampForColor(colorHex);
  if (weight <= 3) return ramp[1];
  if (weight <= 6) return ramp[2];
  if (weight <= 8) return ramp[3];
  return ramp[4];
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
          stroke="rgba(27,31,35,0.18)"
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
  const fillColor = getShadeForWeight(value, colorHex);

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
        title={`Weight ${value}/10`}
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
        title="Set weight (1–10)"
        className="inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-mono text-[#171717] bg-[#f6f8fa] hover:bg-[#eef1f4] border border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
      >
        <PieSvg weight={value} size={14} fillColor={fillColor} />
        <span>{value}/10</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 z-30 w-52 bg-white border border-[#d8dee4] rounded-[6px] shadow-modal p-3 space-y-2.5 animate-scaleIn">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <PieSvg weight={value} size={36} fillColor={fillColor} />
              <div>
                <div className="text-sm font-semibold font-mono text-[#171717] leading-none">
                  {value}/10
                </div>
                <div className="text-[10px] font-mono text-[#737373] mt-0.5">
                  weight
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[10px] font-mono text-[#525252] hover:text-[#171717] px-1.5 py-0.5 bg-[#f6f8fa] border border-[#d8dee4] rounded-[3px] cursor-pointer"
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
            className="w-full accent-[#2da44e] cursor-pointer h-1.5"
          />

          <div className="grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                className={`py-0.5 text-[10px] font-mono rounded-[3px] border transition-colors cursor-pointer ${
                  value === n
                    ? "bg-[#171717] text-white border-[#171717]"
                    : "bg-[#fafafa] text-[#525252] hover:bg-[#f0f2f4] border-[#ebebeb]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
