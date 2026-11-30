import React from "react";

interface LeafLogLogoProps {
  size?: number;
}

export default function LeafLogLogo({ size = 26 }: LeafLogLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        fill="#ffffff"
        stroke="#d8dee4"
        strokeWidth="1.5"
      />
      {/* Sculpted geometric leaf */}
      <path
        d="M23.5 7.5 C15.5 7.5 10 12.2 9.5 19.5 C16.8 19.5 23.5 15.2 23.5 7.5 Z"
        fill="#2da44e"
        stroke="#14532d"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Leaf vein / stem */}
      <path
        d="M8.5 22.5 C11.5 18.5 15.5 14.5 20.5 10.5"
        stroke="#14532d"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Minimal 3-cell log streak bar at base */}
      <rect x="7" y="23.5" width="4.5" height="3" rx="1" fill="#9be9a8" />
      <rect x="13.25" y="23.5" width="4.5" height="3" rx="1" fill="#40c463" />
      <rect x="19.5" y="23.5" width="5.5" height="3" rx="1" fill="#14532d" />
    </svg>
  );
}
