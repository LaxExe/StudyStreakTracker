"use client";

import React from "react";
import {
  getColorForScore,
  getPlantSpeciesForColor,
  PlantSpecies,
} from "@/types/tracker";

interface PlantIllustrationProps {
  colorHex: string;
  growth: number; // 0..100
  size?: number;
}

export default function PlantIllustration({
  colorHex,
  growth,
  size = 64,
}: PlantIllustrationProps) {
  const { species } = getPlantSpeciesForColor(colorHex);
  const clamped = Math.max(0, Math.min(100, growth));
  const score = Math.max(1, Math.min(10, clamped / 10));
  const mainFill = getColorForScore(Math.max(4, score), colorHex);
  const lightFill = getColorForScore(2, colorHex);
  const deepFill = getColorForScore(9, colorHex);

  // Smooth scale factor from tiny seed (0.28) to full bloom (1.0)
  const scale = 0.32 + (clamped / 100) * 0.68;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 select-none overflow-visible"
      aria-label={`${species} plant at ${clamped}% growth`}
    >
      {/* Minimalist Sharp Planter Pot */}
      <path
        d="M25 60 H55 L51 74 H29 L25 60 Z"
        fill="#f6f8fa"
        stroke="#8c959f"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect
        x="22"
        y="56"
        width="36"
        height="4.5"
        rx="1.5"
        fill="#ffffff"
        stroke="#8c959f"
        strokeWidth="1.5"
      />
      {/* Soil line */}
      <line
        x1="27"
        y1="56"
        x2="53"
        y2="56"
        stroke="#525252"
        strokeWidth="1.5"
      />

      {/* Plant body anchored at soil center (40, 56) */}
      <g
        style={{
          transformOrigin: "40px 56px",
          transform: `scale(${scale})`,
          transition: "transform 450ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {clamped === 0 ? (
          /* Dormant seed */
          <ellipse
            cx="40"
            cy="53"
            rx="4.5"
            ry="3"
            fill={lightFill}
            stroke={deepFill}
            strokeWidth="1.5"
          />
        ) : (
          renderSpecies(species, clamped, mainFill, lightFill, deepFill)
        )}
      </g>
    </svg>
  );
}

function renderSpecies(
  species: PlantSpecies,
  growth: number,
  main: string,
  light: string,
  deep: string
) {
  switch (species) {
    case "fern":
      return (
        <>
          <path
            d="M40 56 C40 42 40 28 40 14"
            stroke={deep}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M40 46 C31 44 25 39 22 33 C29 33 35 37 40 42 Z"
            fill={light}
            stroke={deep}
            strokeWidth="1.3"
          />
          <path
            d="M40 46 C49 44 55 39 58 33 C51 33 45 37 40 42 Z"
            fill={main}
            stroke={deep}
            strokeWidth="1.3"
          />
          {growth >= 30 && (
            <>
              <path
                d="M40 35 C30 32 23 26 20 19 C28 20 35 25 40 31 Z"
                fill={main}
                stroke={deep}
                strokeWidth="1.3"
              />
              <path
                d="M40 35 C50 32 57 26 60 19 C52 20 45 25 40 31 Z"
                fill={light}
                stroke={deep}
                strokeWidth="1.3"
              />
            </>
          )}
          {growth >= 65 && (
            <path
              d="M40 22 C35 16 36 9 40 6 C44 9 45 16 40 22 Z"
              fill={deep}
              stroke={deep}
              strokeWidth="1.2"
            />
          )}
        </>
      );

    case "agave":
      return (
        <>
          <path
            d="M40 56 L22 30 L34 46 Z"
            fill={light}
            stroke={deep}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M40 56 L58 30 L46 46 Z"
            fill={light}
            stroke={deep}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {growth >= 30 && (
            <>
              <path
                d="M40 56 L27 18 L38 42 Z"
                fill={main}
                stroke={deep}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M40 56 L53 18 L42 42 Z"
                fill={main}
                stroke={deep}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </>
          )}
          <path
            d="M40 56 L34 26 L40 10 L46 26 Z"
            fill={growth >= 65 ? deep : main}
            stroke={deep}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </>
      );

    case "sunflower":
      return (
        <>
          <path
            d="M40 56 V24"
            stroke="#2da44e"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M40 44 C31 43 26 38 25 34 C31 34 37 37 40 41 Z"
            fill="#9be9a8"
            stroke="#1f883d"
            strokeWidth="1.2"
          />
          {growth >= 35 && (
            <path
              d="M40 38 C49 37 54 32 55 28 C49 28 43 31 40 35 Z"
              fill="#40c463"
              stroke="#1f883d"
              strokeWidth="1.2"
            />
          )}
          {/* Petals */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="40"
              cy="13"
              rx="3.2"
              ry="6.5"
              fill={deg % 90 === 0 ? main : light}
              stroke={deep}
              strokeWidth="1"
              transform={`rotate(${deg} 40 22)`}
            />
          ))}
          <circle
            cx="40"
            cy="22"
            r="5.5"
            fill={deep}
            stroke={deep}
            strokeWidth="1.2"
          />
        </>
      );

    case "lavender":
      return (
        <>
          <path d="M40 56 L33 18" stroke="#2da44e" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M40 56 L40 12" stroke="#1f883d" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M40 56 L47 20" stroke="#2da44e" strokeWidth="1.6" strokeLinecap="round" />
          {[14, 20, 26, 32].map((y, i) => (
            <React.Fragment key={y}>
              <ellipse cx="40" cy={y} rx="3.2" ry="2.2" fill={i % 2 === 0 ? main : deep} />
              {growth >= 35 && (
                <>
                  <ellipse cx={33 + i * 0.4} cy={y + 6} rx="2.6" ry="1.8" fill={light} stroke={deep} strokeWidth="0.7" />
                  <ellipse cx={47 - i * 0.4} cy={y + 8} rx="2.6" ry="1.8" fill={main} />
                </>
              )}
            </React.Fragment>
          ))}
        </>
      );

    case "bamboo":
      return (
        <>
          <rect x="37" y="14" width="6" height="42" rx="1.5" fill={light} stroke={deep} strokeWidth="1.4" />
          <line x1="36" y1="26" x2="44" y2="26" stroke={deep} strokeWidth="1.6" />
          <line x1="36" y1="38" x2="44" y2="38" stroke={deep} strokeWidth="1.6" />
          <line x1="36" y1="48" x2="44" y2="48" stroke={deep} strokeWidth="1.6" />
          <path d="M43 26 C51 22 57 18 60 13 C54 14 48 18 43 23 Z" fill={main} stroke={deep} strokeWidth="1.2" />
          {growth >= 35 && (
            <path d="M37 36 C29 32 23 28 20 23 C26 24 32 28 37 33 Z" fill={main} stroke={deep} strokeWidth="1.2" />
          )}
          {growth >= 65 && (
            <path d="M43 16 C49 12 53 9 56 6 C50 7 46 10 43 14 Z" fill={deep} />
          )}
        </>
      );

    case "tulip":
      return (
        <>
          <path d="M40 56 V28" stroke="#2da44e" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M40 52 C29 47 26 36 28 28 C33 35 37 42 40 48 Z" fill="#9be9a8" stroke="#1f883d" strokeWidth="1.2" />
          {growth >= 35 && (
            <path d="M40 52 C51 47 54 36 52 28 C47 35 43 42 40 48 Z" fill="#40c463" stroke="#1f883d" strokeWidth="1.2" />
          )}
          <path
            d="M31 14 C31 24 34 30 40 30 C46 30 49 24 49 14 L44 19 L40 11 L36 19 Z"
            fill={main}
            stroke={deep}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </>
      );

    case "lotus":
      return (
        <>
          <path d="M40 56 V36" stroke="#2da44e" strokeWidth="2" strokeLinecap="round" />
          <path d="M40 40 C26 39 20 31 21 23 C29 25 36 31 40 40 Z" fill={light} stroke={deep} strokeWidth="1.3" />
          <path d="M40 40 C54 39 60 31 59 23 C51 25 44 31 40 40 Z" fill={light} stroke={deep} strokeWidth="1.3" />
          {growth >= 35 && (
            <>
              <path d="M40 39 C30 33 27 22 30 14 C36 19 39 28 40 39 Z" fill={main} stroke={deep} strokeWidth="1.3" />
              <path d="M40 39 C50 33 53 22 50 14 C44 19 41 28 40 39 Z" fill={main} stroke={deep} strokeWidth="1.3" />
            </>
          )}
          <path d="M40 39 C35 28 35 16 40 10 C45 16 45 28 40 39 Z" fill={growth >= 65 ? deep : main} stroke={deep} strokeWidth="1.3" />
        </>
      );

    case "bonsai":
    default:
      return (
        <>
          <path
            d="M40 56 C38 46 44 38 38 28 C35 23 32 20 28 19"
            stroke="#525252"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M40 38 C46 35 50 31 52 28"
            stroke="#525252"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse cx="28" cy="18" rx="11" ry="6" fill={main} stroke={deep} strokeWidth="1.3" />
          <ellipse cx="52" cy="27" rx="9" ry="5" fill={light} stroke={deep} strokeWidth="1.3" />
          {growth >= 45 && (
            <ellipse cx="41" cy="14" rx="10" ry="5.5" fill={deep} stroke={deep} strokeWidth="1.3" />
          )}
        </>
      );
  }
}
