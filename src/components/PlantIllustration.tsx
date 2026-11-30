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
  dead?: boolean;
  size?: number;
}

export default function PlantIllustration({
  colorHex,
  growth,
  dead = false,
  size = 112,
}: PlantIllustrationProps) {
  const { species } = getPlantSpeciesForColor(colorHex);
  const clamped = Math.max(0, Math.min(100, growth));
  const score = Math.max(1, Math.min(10, clamped / 10));
  const mainFill = getColorForScore(Math.max(4.5, score), colorHex);
  const lightFill = getColorForScore(2, colorHex);
  const midFill = getColorForScore(6.5, colorHex);
  const deepFill = getColorForScore(9.5, colorHex);

  // Smooth growth scale: seed/sprout starts small (0.38) and grows taller each day to 1.0
  const scale = dead ? 1 : 0.36 + (clamped / 100) * 0.64;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 select-none overflow-visible"
      aria-label={
        dead
          ? `Withered ${species} plant`
          : `${species} plant at ${clamped}% growth`
      }
    >
      {/* Soft shadow on shelf */}
      <ellipse cx="60" cy="112" rx="28" ry="3.5" fill="rgba(23,23,23,0.10)" />

      {/* Ceramic Planter Pot */}
      <path
        d="M36 86 H84 L78 109 C77.5 110.8 76 112 74 112 H46 C44 112 42.5 110.8 42 109 L36 86 Z"
        fill={dead ? "#f3f1ee" : "#f6f8fa"}
        stroke={dead ? "#a8a29e" : "#8c959f"}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Subtle vertical ceramic shading */}
      <path
        d="M42 88 L46 110 H52 L49 88 Z"
        fill="rgba(255,255,255,0.65)"
      />
      <path
        d="M72 88 L69 110 H75 L79 88 Z"
        fill="rgba(23,23,23,0.04)"
      />
      {/* Pot Rim */}
      <rect
        x="32"
        y="80"
        width="56"
        height="6.5"
        rx="2"
        fill="#ffffff"
        stroke={dead ? "#a8a29e" : "#8c959f"}
        strokeWidth="1.6"
      />
      {/* Pot Saucer */}
      <path
        d="M39 112 H81 L79 115 H41 L39 112 Z"
        fill="#eef1f4"
        stroke={dead ? "#a8a29e" : "#8c959f"}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Soil Mound & Pebbles */}
      <ellipse
        cx="60"
        cy="80"
        rx="23"
        ry="3.2"
        fill={dead ? "#d6d3d1" : "#6e5c4f"}
      />
      <circle cx="48" cy="80" r="1.3" fill={dead ? "#a8a29e" : "#4b3e35"} />
      <circle cx="70" cy="79.5" r="1.1" fill={dead ? "#a8a29e" : "#4b3e35"} />
      <circle cx="56" cy="81" r="1" fill={dead ? "#a8a29e" : "#8c7666"} />

      {/* Plant Body */}
      {dead ? (
        renderWithered()
      ) : (
        <g
          style={{
            transformOrigin: "60px 80px",
            transform: `scale(${scale})`,
            transition: "transform 480ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {clamped === 0 ? (
            /* Fresh seed waiting for first log */
            <g>
              <ellipse
                cx="60"
                cy="76.5"
                rx="5.5"
                ry="3.6"
                fill={lightFill}
                stroke={deepFill}
                strokeWidth="1.5"
              />
              <path
                d="M60 73 C60 69 62 67 64 66"
                stroke={deepFill}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </g>
          ) : (
            renderSpecies(
              species,
              clamped,
              lightFill,
              mainFill,
              midFill,
              deepFill
            )
          )}
        </g>
      )}
    </svg>
  );
}

function renderWithered() {
  return (
    <g>
      {/* Drooping dry stem */}
      <path
        d="M60 80 C60 68 57 58 64 52 C70 47 77 52 79 60"
        stroke="#8c7a6b"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Wilted hanging leaves */}
      <path
        d="M60 66 C52 66 47 71 46 77 C52 75 57 71 60 66 Z"
        fill="#d6cfc7"
        stroke="#8c7a6b"
        strokeWidth="1.2"
      />
      <path
        d="M78 58 C82 62 84 68 81 74 C76 70 74 64 78 58 Z"
        fill="#c8bfb5"
        stroke="#8c7a6b"
        strokeWidth="1.2"
      />
      {/* Fallen dry leaves on shelf */}
      <ellipse
        cx="26"
        cy="112"
        rx="5"
        ry="2.2"
        transform="rotate(-14 26 112)"
        fill="#d6cfc7"
        stroke="#8c7a6b"
        strokeWidth="1"
      />
      <ellipse
        cx="93"
        cy="112.5"
        rx="4.5"
        ry="2"
        transform="rotate(18 93 112.5)"
        fill="#c8bfb5"
        stroke="#8c7a6b"
        strokeWidth="1"
      />
    </g>
  );
}

function renderSpecies(
  species: PlantSpecies,
  growth: number,
  light: string,
  main: string,
  mid: string,
  deep: string
) {
  switch (species) {
    case "fern":
      return (
        <g>
          {/* Left arching frond */}
          <path d="M60 80 C50 64 38 50 22 42" stroke={deep} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M51 67 C42 66 36 62 33 56 C41 56 47 60 51 67 Z" fill={light} stroke={deep} strokeWidth="1.1" />
          <path d="M43 57 C34 55 28 50 25 44 C33 45 39 50 43 57 Z" fill={main} stroke={deep} strokeWidth="1.1" />
          <path d="M35 49 C28 45 24 41 22 36 C28 38 33 43 35 49 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
          <path d="M49 65 C46 57 48 51 52 47 C54 53 53 60 49 65 Z" fill={main} stroke={deep} strokeWidth="1.1" />

          {/* Right arching frond */}
          <path d="M60 80 C70 64 82 50 98 42" stroke={deep} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M69 67 C78 66 84 62 87 56 C79 56 73 60 69 67 Z" fill={main} stroke={deep} strokeWidth="1.1" />
          <path d="M77 57 C86 55 92 50 95 44 C87 45 81 50 77 57 Z" fill={light} stroke={deep} strokeWidth="1.1" />
          <path d="M85 49 C92 45 96 41 98 36 C92 38 87 43 85 49 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
          <path d="M71 65 C74 57 72 51 68 47 C66 53 67 60 71 65 Z" fill={light} stroke={deep} strokeWidth="1.1" />

          {/* Tall central frond */}
          <path d="M60 80 C60 60 60 38 60 16" stroke={deep} strokeWidth="2" strokeLinecap="round" />
          <path d="M60 62 C50 58 44 52 41 44 C49 45 56 52 60 62 Z" fill={main} stroke={deep} strokeWidth="1.1" />
          <path d="M60 62 C70 58 76 52 79 44 C71 45 64 52 60 62 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
          {growth >= 35 && (
            <>
              <path d="M60 46 C49 42 43 35 40 27 C49 29 56 36 60 46 Z" fill={light} stroke={deep} strokeWidth="1.1" />
              <path d="M60 46 C71 42 77 35 80 27 C71 29 64 36 60 46 Z" fill={main} stroke={deep} strokeWidth="1.1" />
            </>
          )}
          {growth >= 65 && (
            <>
              <path d="M60 32 C52 27 49 20 50 14 C55 18 58 24 60 32 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
              <path d="M60 32 C68 27 71 20 70 14 C65 18 62 24 60 32 Z" fill={deep} stroke={deep} strokeWidth="1.1" />
              <path d="M60 22 C56 15 57 9 60 6 C63 9 64 15 60 22 Z" fill={deep} />
            </>
          )}
        </g>
      );

    case "agave":
      return (
        <g>
          {/* Outer wide succulent blades */}
          <path d="M60 80 L20 50 C32 54 45 62 56 74 Z" fill={light} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M60 80 L100 50 C88 54 75 62 64 74 Z" fill={light} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Mid angled blades */}
          <path d="M60 80 L28 32 C41 42 50 56 57 74 Z" fill={main} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M60 80 L92 32 C79 42 70 56 63 74 Z" fill={main} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Inner tall blades */}
          {growth >= 35 && (
            <>
              <path d="M60 80 L41 20 C50 36 55 54 58 75 Z" fill={mid} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M60 80 L79 20 C70 36 65 54 62 75 Z" fill={mid} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
            </>
          )}
          {/* Central spear */}
          <path d="M60 80 L53 42 L60 12 L67 42 Z" fill={growth >= 65 ? deep : mid} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
          {/* Center ridge line */}
          <line x1="60" y1="18" x2="60" y2="76" stroke={light} strokeWidth="1" opacity="0.7" />
        </g>
      );

    case "sunflower":
      return (
        <g>
          {/* Sturdy green stem */}
          <path d="M60 80 C59 64 61 48 60 34" stroke="#2da44e" strokeWidth="3.2" strokeLinecap="round" />
          {/* Detailed leaves with midribs */}
          <path d="M60 66 C45 65 36 58 34 50 C44 49 54 55 60 62 Z" fill="#9be9a8" stroke="#1f883d" strokeWidth="1.3" />
          <path d="M58 63 L39 53" stroke="#1f883d" strokeWidth="0.9" />
          <path d="M60 56 C75 55 84 48 86 40 C76 39 66 45 60 52 Z" fill="#40c463" stroke="#1f883d" strokeWidth="1.3" />
          <path d="M62 53 L81 43" stroke="#1f883d" strokeWidth="0.9" />

          {/* Outer petal ring */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={`o-${deg}`}
              cx="60"
              cy="17"
              rx="3.6"
              ry="10"
              fill={deg % 60 === 0 ? main : light}
              stroke={deep}
              strokeWidth="1"
              transform={`rotate(${deg} 60 32)`}
            />
          ))}
          {/* Inner petal ring when thriving */}
          {growth >= 45 &&
            [15, 75, 135, 195, 255, 315].map((deg) => (
              <ellipse
                key={`i-${deg}`}
                cx="60"
                cy="21"
                rx="2.6"
                ry="6.5"
                fill={mid}
                stroke={deep}
                strokeWidth="0.8"
                transform={`rotate(${deg} 60 32)`}
              />
            ))}
          {/* Seed head disk */}
          <circle cx="60" cy="32" r="9" fill={deep} stroke="#451a03" strokeWidth="1.3" />
          <circle cx="57" cy="29.5" r="1" fill="#fde68a" opacity="0.8" />
          <circle cx="63" cy="30" r="1" fill="#fde68a" opacity="0.8" />
          <circle cx="60" cy="34.5" r="1" fill="#fde68a" opacity="0.8" />
          <circle cx="56.5" cy="34" r="0.9" fill="#fde68a" opacity="0.6" />
          <circle cx="63.5" cy="34" r="0.9" fill="#fde68a" opacity="0.6" />
        </g>
      );

    case "lavender":
      return (
        <g>
          {/* Basal silver-green foliage */}
          <path d="M60 80 L44 62 M60 80 L52 60 M60 80 L68 60 M60 80 L76 62" stroke="#40c463" strokeWidth="2" strokeLinecap="round" />
          {/* 5 slender stalks */}
          <path d="M60 80 C55 62 46 44 38 26" stroke="#2da44e" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M60 80 C57 60 53 38 49 18" stroke="#1f883d" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M60 80 V12" stroke="#1f883d" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M60 80 C63 60 67 38 71 18" stroke="#1f883d" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M60 80 C65 62 74 44 82 26" stroke="#2da44e" strokeWidth="1.6" strokeLinecap="round" />

          {/* Center florets */}
          {[14, 21, 28, 35, 42].map((y, idx) => (
            <g key={`c-${y}`}>
              <ellipse cx="57.5" cy={y} rx="3" ry="2.2" fill={idx % 2 === 0 ? main : deep} />
              <ellipse cx="62.5" cy={y + 2} rx="3" ry="2.2" fill={idx % 2 === 0 ? deep : mid} />
            </g>
          ))}
          {/* Side stalks florets */}
          {growth >= 30 &&
            [20, 27, 34, 41].map((y, idx) => (
              <g key={`s-${y}`}>
                <ellipse cx={48 + idx * 1.1} cy={y} rx="2.7" ry="2" fill={idx % 2 === 0 ? light : main} stroke={deep} strokeWidth="0.6" />
                <ellipse cx={72 - idx * 1.1} cy={y} rx="2.7" ry="2" fill={idx % 2 === 0 ? main : mid} stroke={deep} strokeWidth="0.6" />
              </g>
            ))}
          {growth >= 60 &&
            [28, 35, 42].map((y, idx) => (
              <g key={`o-${y}`}>
                <ellipse cx={39 + idx * 1.6} cy={y} rx="2.5" ry="1.9" fill={main} />
                <ellipse cx={81 - idx * 1.6} cy={y} rx="2.5" ry="1.9" fill={light} stroke={deep} strokeWidth="0.6" />
              </g>
            ))}
        </g>
      );

    case "bamboo":
      return (
        <g>
          {/* Secondary culm */}
          {growth >= 35 && (
            <g>
              <rect x="44" y="30" width="7" height="50" rx="1.5" fill={light} stroke={deep} strokeWidth="1.3" />
              <line x1="43" y1="44" x2="52" y2="44" stroke={deep} strokeWidth="1.6" />
              <line x1="43" y1="60" x2="52" y2="60" stroke={deep} strokeWidth="1.6" />
              <path d="M44 42 C34 38 26 32 21 25 C29 26 38 32 44 39 Z" fill={main} stroke={deep} strokeWidth="1.1" />
              <path d="M44 45 C35 46 28 45 23 41 C31 40 38 41 44 44 Z" fill={light} stroke={deep} strokeWidth="1" />
            </g>
          )}
          {/* Main tall culm */}
          <rect x="57" y="14" width="8.5" height="66" rx="2" fill={main} stroke={deep} strokeWidth="1.4" />
          <line x1="56" y1="28" x2="66.5" y2="28" stroke={deep} strokeWidth="1.8" />
          <line x1="56" y1="44" x2="66.5" y2="44" stroke={deep} strokeWidth="1.8" />
          <line x1="56" y1="60" x2="66.5" y2="60" stroke={deep} strokeWidth="1.8" />
          <line x1="59.5" y1="16" x2="59.5" y2="78" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />

          {/* Leaf clusters */}
          <path d="M65.5 28 C76 23 85 17 91 10 C82 12 73 18 65.5 25 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
          <path d="M65.5 31 C76 31 85 28 92 23 C83 22 74 25 65.5 29 Z" fill={light} stroke={deep} strokeWidth="1.1" />
          {growth >= 60 && (
            <>
              <path d="M57 20 C48 15 41 10 36 5 C44 6 51 11 57 18 Z" fill={deep} />
              <path d="M65.5 46 C75 43 83 39 88 33 C80 34 72 38 65.5 44 Z" fill={main} stroke={deep} strokeWidth="1.1" />
            </>
          )}
        </g>
      );

    case "tulip":
      return (
        <g>
          {/* Sweeping clasping leaves */}
          <path d="M60 80 C44 72 34 55 36 38 C45 48 53 60 60 76 Z" fill="#9be9a8" stroke="#1f883d" strokeWidth="1.3" />
          <path d="M60 80 C76 72 86 55 84 38 C75 48 67 60 60 76 Z" fill="#40c463" stroke="#1f883d" strokeWidth="1.3" />
          {/* Stem */}
          <path d="M60 80 V38" stroke="#1f883d" strokeWidth="2.8" strokeLinecap="round" />

          {/* Back petals */}
          <path d="M60 40 C50 38 46 25 51 15 C55 20 58 28 60 40 Z" fill={deep} stroke={deep} strokeWidth="1.2" />
          <path d="M60 40 C70 38 74 25 69 15 C65 20 62 28 60 40 Z" fill={deep} stroke={deep} strokeWidth="1.2" />
          {/* Outer cupped petals */}
          <path d="M60 42 C46 42 41 28 45 16 C51 22 55 30 60 42 Z" fill={main} stroke={deep} strokeWidth="1.3" />
          <path d="M60 42 C74 42 79 28 75 16 C69 22 65 30 60 42 Z" fill={main} stroke={deep} strokeWidth="1.3" />
          {/* Front center petal */}
          <path d="M60 42 C52 40 50 26 60 12 C70 26 68 40 60 42 Z" fill={light} stroke={deep} strokeWidth="1.3" />
        </g>
      );

    case "lotus":
      return (
        <g>
          {/* Arching pad leaves */}
          <path d="M60 80 C48 68 38 64 26 62" stroke="#2da44e" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="26" cy="61" rx="11" ry="4.5" fill="#9be9a8" stroke="#1f883d" strokeWidth="1.2" />
          <path d="M60 80 C72 68 82 64 94 62" stroke="#2da44e" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="94" cy="61" rx="11" ry="4.5" fill="#40c463" stroke="#1f883d" strokeWidth="1.2" />
          {/* Main stem */}
          <path d="M60 80 V44" stroke="#1f883d" strokeWidth="2.4" strokeLinecap="round" />

          {/* Outer lotus petals */}
          <path d="M60 50 C40 50 28 40 28 28 C40 31 51 39 60 50 Z" fill={light} stroke={deep} strokeWidth="1.2" />
          <path d="M60 50 C80 50 92 40 92 28 C80 31 69 39 60 50 Z" fill={light} stroke={deep} strokeWidth="1.2" />
          {/* Middle lotus petals */}
          {growth >= 35 && (
            <>
              <path d="M60 49 C45 43 38 30 42 17 C51 24 57 35 60 49 Z" fill={main} stroke={deep} strokeWidth="1.2" />
              <path d="M60 49 C75 43 82 30 78 17 C69 24 63 35 60 49 Z" fill={main} stroke={deep} strokeWidth="1.2" />
            </>
          )}
          {/* Inner crown petal */}
          <path d="M60 49 C51 36 52 21 60 11 C68 21 69 36 60 49 Z" fill={mid} stroke={deep} strokeWidth="1.3" />
          {growth >= 65 && (
            <circle cx="60" cy="41" r="3" fill="#fbbf24" stroke={deep} strokeWidth="0.9" />
          )}
        </g>
      );

    case "bonsai":
    default:
      return (
        <g>
          {/* Exposed nebari roots */}
          <path d="M52 80 C55 76 58 75 60 76 C62 75 65 76 68 80" stroke="#525252" strokeWidth="2.4" strokeLinecap="round" />
          {/* Gnarled windswept trunk */}
          <path
            d="M60 79 C55 68 68 58 58 45 C52 38 45 34 38 33"
            stroke="#404040"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M61 56 C70 51 77 46 82 42"
            stroke="#404040"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M57 44 C59 35 62 29 64 24"
            stroke="#404040"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Foliage clouds */}
          <ellipse cx="36" cy="31" rx="16" ry="8.5" fill={main} stroke={deep} strokeWidth="1.3" />
          <ellipse cx="32" cy="28" rx="9" ry="4.5" fill={light} opacity="0.65" />

          <ellipse cx="82" cy="40" rx="14" ry="7.5" fill={mid} stroke={deep} strokeWidth="1.3" />
          <ellipse cx="79" cy="37.5" rx="7" ry="3.5" fill={light} opacity="0.6" />

          {growth >= 40 && (
            <>
              <ellipse cx="63" cy="21" rx="18" ry="9.5" fill={deep} stroke={deep} strokeWidth="1.3" />
              <ellipse cx="59" cy="18" rx="10" ry="4.5" fill={main} opacity="0.7" />
            </>
          )}
        </g>
      );
  }
}
