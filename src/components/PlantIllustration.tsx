"use client";

import React, { useId } from "react";
import {
  getColorForScore,
  getPlantSpeciesForColor,
  PlantSpecies,
} from "@/types/tracker";

interface PlantIllustrationProps {
  colorHex: string;
  growth: number; // 0..Infinity (unbounded; grows infinitely taller past 100%)
  dead?: boolean;
  size?: number;
}

export default function PlantIllustration({
  colorHex,
  growth,
  dead = false,
  size = 148,
}: PlantIllustrationProps) {
  const uid = useId().replace(/:/g, "");
  const { species } = getPlantSpeciesForColor(colorHex);
  const safeGrowth = Math.max(0, growth);
  const baseGrowth = Math.min(100, safeGrowth);
  const score = Math.max(1, Math.min(10, safeGrowth / 10));

  const pale = getColorForScore(1.5, colorHex);
  const light = getColorForScore(3, colorHex);
  const main = getColorForScore(Math.max(5, score), colorHex);
  const mid = getColorForScore(7.2, colorHex);
  const deep = getColorForScore(9.5, colorHex);

  // Smooth growth scale: seed/sprout starts small (0.36) and reaches 1.0 at 100%.
  // Past 100%, the plant keeps growing infinitely taller via vertical stem/canopy extension.
  const scale = dead ? 1 : 0.36 + (baseGrowth / 100) * 0.64;
  const extraHeight = !dead && safeGrowth > 100 ? (safeGrowth - 100) * 0.55 : 0;
  const totalViewHeight = 180 + extraHeight;
  const svgHeight = Math.round(size * (totalViewHeight / 180));
  const isBonsai = species === "bonsai";
  const soilY = isBonsai ? 137 : 123;
  const roundedGrowthLabel = Math.round(safeGrowth * 10) / 10;

  return (
    <svg
      width={size}
      height={svgHeight}
      viewBox={`0 ${-extraHeight} 180 ${totalViewHeight}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 select-none overflow-visible"
      aria-label={
        dead
          ? `Withered ${species} plant`
          : `${species} plant at ${roundedGrowthLabel}% growth`
      }
    >
      <defs>
        <linearGradient id={`pot-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={dead ? "#e7e5e4" : "#f5ede4"} />
          <stop offset="28%" stopColor={dead ? "#f5f5f4" : "#fcf9f5"} />
          <stop offset="72%" stopColor={dead ? "#e7e5e4" : "#efe3d5"} />
          <stop offset="100%" stopColor={dead ? "#d6d3d1" : "#dccab7"} />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={dead ? "#e7e5e4" : "#f9f4ed"} />
          <stop offset="40%" stopColor="#ffffff" />
          <stop offset="100%" stopColor={dead ? "#d6d3d1" : "#e3d4c3"} />
        </linearGradient>
        <linearGradient id={`bonsaiPot-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="35%" stopColor="#52525b" />
          <stop offset="100%" stopColor="#27272a" />
        </linearGradient>
        <radialGradient id={`soil-${uid}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={dead ? "#c7c2bc" : "#6b5344"} />
          <stop offset="100%" stopColor={dead ? "#a8a29e" : "#443329"} />
        </radialGradient>
        <linearGradient id={`leaf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={main} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
      </defs>

      {/* Ambient shelf cast shadow */}
      <ellipse
        cx="90"
        cy="170"
        rx={isBonsai ? 52 : 38}
        ry="4.5"
        fill="rgba(23,23,23,0.11)"
      />

      {/* Planter Pot (shallow glazed tray for Bonsai, stoneware pot for all others) */}
      {isBonsai ? (
        <g>
          {/* Bonsai tray feet */}
          <rect x="46" y="164" width="10" height="5" rx="1.5" fill="#27272a" />
          <rect x="124" y="164" width="10" height="5" rx="1.5" fill="#27272a" />
          {/* Shallow glazed tray */}
          <path
            d="M36 142 H144 L138 164 C137.4 166 135.8 167 134 167 H46 C44.2 167 42.6 166 42 164 L36 142 Z"
            fill={`url(#bonsaiPot-${uid})`}
            stroke="#18181b"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect
            x="33"
            y="137"
            width="114"
            height="6"
            rx="2"
            fill="#52525b"
            stroke="#18181b"
            strokeWidth="1.4"
          />
          {/* Mossy soil + zen pebble */}
          <ellipse cx="90" cy="137" rx="48" ry="4.5" fill={`url(#soil-${uid})`} />
          {!dead && (
            <>
              <ellipse cx="66" cy="136.5" rx="16" ry="3" fill="#40c463" opacity="0.6" />
              <ellipse cx="114" cy="136.5" rx="14" ry="2.8" fill="#2da44e" opacity="0.55" />
            </>
          )}
          <ellipse cx="122" cy="135.5" rx="6.5" ry="3.2" fill="#a1a1aa" stroke="#52525b" strokeWidth="1" />
        </g>
      ) : (
        <g>
          {/* Ceramic saucer */}
          <path
            d="M55 166 H125 L121 171 H59 L55 166 Z"
            fill={dead ? "#e7e5e4" : "#efe3d5"}
            stroke={dead ? "#a8a29e" : "#b8a38d"}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Tapered stoneware pot */}
          <path
            d="M52 132 H128 L120 163 C119.3 165.4 117.3 167 114.8 167 H65.2 C62.7 167 60.7 165.4 60 163 L52 132 Z"
            fill={`url(#pot-${uid})`}
            stroke={dead ? "#a8a29e" : "#b8a38d"}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Subtle decorative ceramic band */}
          <path
            d="M55.2 144.5 H124.8"
            stroke={dead ? "#d6d3d1" : "#cbb8a4"}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          {/* Under-rim shadow */}
          <path
            d="M52 133 H128 L127 137 H53 Z"
            fill="rgba(68,51,41,0.08)"
          />
          {/* Pot rim */}
          <rect
            x="47"
            y="123"
            width="86"
            height="9.5"
            rx="2.5"
            fill={`url(#rim-${uid})`}
            stroke={dead ? "#a8a29e" : "#b8a38d"}
            strokeWidth="1.5"
          />
          {/* Rich soil mound + organic pebbles */}
          <ellipse cx="90" cy="123" rx="35" ry="4.6" fill={`url(#soil-${uid})`} />
          <ellipse cx="73" cy="122.5" rx="3.2" ry="1.6" fill={dead ? "#a8a29e" : "#8b735b"} />
          <ellipse cx="106" cy="122.2" rx="2.8" ry="1.4" fill={dead ? "#a8a29e" : "#78624d"} />
          <circle cx="84" cy="124" r="1.4" fill={dead ? "#b5afa8" : "#3b2c23"} />
          <circle cx="97" cy="123.5" r="1.2" fill={dead ? "#b5afa8" : "#3b2c23"} />
          <circle cx="65" cy="123" r="1.1" fill={dead ? "#b5afa8" : "#4e3b30"} />
        </g>
      )}

      {/* Botanical Plant Body */}
      {dead ? (
        renderWithered(soilY)
      ) : (
        <g
          style={{
            transformOrigin: `90px ${soilY}px`,
            transform: `scale(${scale})`,
            transition: "transform 520ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {extraHeight > 0 &&
            renderInfiniteExtension(
              species,
              soilY,
              extraHeight,
              pale,
              light,
              main,
              mid,
              deep,
              `url(#leaf-${uid})`
            )}

          <g transform={extraHeight > 0 ? `translate(0 ${-extraHeight})` : undefined}>
            {safeGrowth === 0 ? (
              /* Detailed germinating seed */
              <g>
                <ellipse
                  cx="90"
                  cy={isBonsai ? 132 : 118}
                  rx="7"
                  ry="4.5"
                  fill={light}
                  stroke={deep}
                  strokeWidth="1.5"
                />
                <path
                  d={`M90 ${isBonsai ? 128 : 114} C90 ${isBonsai ? 121 : 107} 94 ${isBonsai ? 118 : 104} 98 ${isBonsai ? 118 : 104}`}
                  stroke={deep}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  d={`M95 ${isBonsai ? 119 : 105} C99 ${isBonsai ? 115 : 101} 102 ${isBonsai ? 117 : 103} 100 ${isBonsai ? 121 : 107} C98 ${isBonsai ? 121 : 107} 96 ${isBonsai ? 120 : 106} 95 ${isBonsai ? 119 : 105} Z`}
                  fill={main}
                  stroke={deep}
                  strokeWidth="1"
                />
              </g>
            ) : (
              renderSpecies(
                species,
                safeGrowth,
                pale,
                light,
                main,
                mid,
                deep,
                `url(#leaf-${uid})`
              )
            )}
          </g>
        </g>
      )}
    </svg>
  );
}

function renderWithered(soilY: number) {
  return (
    <g>
      {/* Cracked dry soil lines */}
      <path d={`M72 ${soilY} L78 ${soilY + 2} L83 ${soilY - 1}`} stroke="#78716c" strokeWidth="0.9" />
      <path d={`M98 ${soilY - 1} L104 ${soilY + 1.5} L109 ${soilY}`} stroke="#78716c" strokeWidth="0.9" />
      {/* Brittle drooping main stem */}
      <path
        d={`M90 ${soilY} C90 ${soilY - 18} 85 ${soilY - 36} 96 ${soilY - 46} C106 ${soilY - 54} 118 ${soilY - 44} 121 ${soilY - 28}`}
        stroke="#8c7a6b"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Secondary dry twig */}
      <path
        d={`M89 ${soilY - 22} C80 ${soilY - 26} 72 ${soilY - 22} 68 ${soilY - 12}`}
        stroke="#9c8b7b"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Curled dry leaves */}
      <path
        d={`M71 ${soilY - 18} C62 ${soilY - 16} 57 ${soilY - 9} 59 ${soilY - 2} C66 ${soilY - 6} 70 ${soilY - 11} 71 ${soilY - 18} Z`}
        fill="#d6cfc7"
        stroke="#8c7a6b"
        strokeWidth="1.2"
      />
      <path
        d={`M119 ${soilY - 32} C126 ${soilY - 26} 128 ${soilY - 16} 122 ${soilY - 9} C116 ${soilY - 16} 115 ${soilY - 24} 119 ${soilY - 32} Z`}
        fill="#c8bfb5"
        stroke="#8c7a6b"
        strokeWidth="1.2"
      />
      {/* Fallen dry leaves on shelf */}
      <path d="M32 169 C37 165 44 166 47 170 C41 172 35 171 32 169 Z" fill="#d6cfc7" stroke="#8c7a6b" strokeWidth="1" />
      <path d="M133 168 C139 164 146 166 149 170 C142 172 136 171 133 168 Z" fill="#c8bfb5" stroke="#8c7a6b" strokeWidth="1" />
      <ellipse cx="44" cy="171.5" rx="3.5" ry="1.4" fill="#b5aba0" />
      <ellipse cx="131" cy="171" rx="3" ry="1.3" fill="#b5aba0" />
    </g>
  );
}

function renderSpecies(
  species: PlantSpecies,
  growth: number,
  pale: string,
  light: string,
  main: string,
  mid: string,
  deep: string,
  grad: string
) {
  switch (species) {
    case "fern": {
      const leftPinnae = [
        { x: 80, y: 108, r: -145, s: 1.0, c: light },
        { x: 70, y: 97, r: -140, s: 1.05, c: main },
        { x: 59, y: 86, r: -135, s: 1.0, c: mid },
        { x: 48, y: 76, r: -128, s: 0.9, c: light },
        { x: 37, y: 68, r: -120, s: 0.78, c: main },
        { x: 27, y: 63, r: -112, s: 0.6, c: deep },
      ];
      const rightPinnae = [
        { x: 100, y: 108, r: -35, s: 1.0, c: main },
        { x: 110, y: 97, r: -40, s: 1.05, c: mid },
        { x: 121, y: 86, r: -45, s: 1.0, c: light },
        { x: 132, y: 76, r: -52, s: 0.9, c: main },
        { x: 143, y: 68, r: -60, s: 0.78, c: mid },
        { x: 153, y: 63, r: -68, s: 0.6, c: deep },
      ];
      const centerPairs = [104, 90, 76, 62, 48, 36];

      return (
        <g>
          {/* Back arching fronds */}
          {growth >= 40 && (
            <>
              <path d="M90 123 C78 96 62 72 42 52" stroke={deep} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
              <path d="M90 123 C102 96 118 72 138 52" stroke={deep} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
              {[88, 72, 58].map((y, i) => (
                <g key={`bf-${y}`} opacity="0.75">
                  <ellipse cx={68 - i * 10} cy={y} rx="11" ry="4" transform={`rotate(${-30 - i * 8} ${68 - i * 10} ${y})`} fill={pale} stroke={deep} strokeWidth="0.9" />
                  <ellipse cx={112 + i * 10} cy={y} rx="11" ry="4" transform={`rotate(${30 + i * 8} ${112 + i * 10} ${y})`} fill={pale} stroke={deep} strokeWidth="0.9" />
                </g>
              ))}
            </>
          )}

          {/* Left arching frond + leaflets */}
          <path d="M90 123 C75 100 54 76 22 61" stroke={deep} strokeWidth="2.1" strokeLinecap="round" />
          {leftPinnae.map((p, idx) => (
            <g key={`lp-${idx}`} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`}>
              <path d="M0 0 C5 -7 14 -7 18 0 C14 5 5 5 0 0 Z" fill={p.c} stroke={deep} strokeWidth="0.95" />
              <path d="M0 0 C6 7 14 7 17 2 C12 -2 5 -2 0 0 Z" fill={light} stroke={deep} strokeWidth="0.85" />
              <line x1="2" y1="0" x2="14" y2="0" stroke={deep} strokeWidth="0.6" opacity="0.6" />
            </g>
          ))}

          {/* Right arching frond + leaflets */}
          <path d="M90 123 C105 100 126 76 158 61" stroke={deep} strokeWidth="2.1" strokeLinecap="round" />
          {rightPinnae.map((p, idx) => (
            <g key={`rp-${idx}`} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`}>
              <path d="M0 0 C5 -7 14 -7 18 0 C14 5 5 5 0 0 Z" fill={p.c} stroke={deep} strokeWidth="0.95" />
              <path d="M0 0 C6 7 14 7 17 2 C12 -2 5 -2 0 0 Z" fill={pale} stroke={deep} strokeWidth="0.85" />
              <line x1="2" y1="0" x2="14" y2="0" stroke={deep} strokeWidth="0.6" opacity="0.6" />
            </g>
          ))}

          {/* Tall central frond */}
          <path d="M90 123 C90 92 90 54 90 18" stroke={deep} strokeWidth="2.4" strokeLinecap="round" />
          {centerPairs.map((y, idx) => {
            if (idx >= 3 && growth < 35) return null;
            if (idx >= 5 && growth < 65) return null;
            const w = 24 - idx * 2.8;
            return (
              <g key={`cp-${y}`}>
                <path
                  d={`M90 ${y} C${90 - w * 0.55} ${y - 7} ${90 - w} ${y - 4} ${90 - w - 3} ${y - 10} C${90 - w * 0.6} ${y - 14} ${90 - w * 0.2} ${y - 8} 90 ${y - 2} Z`}
                  fill={idx % 2 === 0 ? main : light}
                  stroke={deep}
                  strokeWidth="1"
                />
                <path
                  d={`M90 ${y} C${90 + w * 0.55} ${y - 7} ${90 + w} ${y - 4} ${90 + w + 3} ${y - 10} C${90 + w * 0.6} ${y - 14} ${90 + w * 0.2} ${y - 8} 90 ${y - 2} Z`}
                  fill={idx % 2 === 0 ? mid : main}
                  stroke={deep}
                  strokeWidth="1"
                />
              </g>
            );
          })}
          {/* Crown leaflet */}
          {growth >= 55 && (
            <path d="M90 28 C84 19 86 11 90 7 C94 11 96 19 90 28 Z" fill={deep} />
          )}

          {/* Curled baby fiddlehead shoots at base */}
          <path d="M84 122 C80 112 76 105 80 101 C83 98 86 101 84 104 C82.5 106 80.5 104.5 81.5 103" stroke={deep} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M96 122 C100 113 104 107 100 103 C97.5 100.5 95 103 96.5 105.5" stroke={deep} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    case "agave":
      return (
        <g>
          {/* Back wide rosettes */}
          <path d="M90 123 L24 88 C42 88 64 98 84 116 Z" fill={pale} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M90 123 L156 88 C138 88 116 98 96 116 Z" fill={pale} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />

          {/* Sweeping lower sword blades with marginal teeth */}
          <path d="M90 123 L30 62 C50 72 68 90 85 116 Z" fill={light} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M90 123 L150 62 C130 72 112 90 95 116 Z" fill={light} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
          {/* Spine teeth */}
          <path d="M44 74 L41 70 M55 83 L52 79 M66 93 L64 89" stroke={deep} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M136 74 L139 70 M125 83 L128 79 M114 93 L116 89" stroke={deep} strokeWidth="1.2" strokeLinecap="round" />

          {/* Mid-tier sculpted blades */}
          <path d="M90 123 L48 38 C64 56 76 82 86 117 Z" fill={main} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M90 123 L132 38 C116 56 104 82 94 117 Z" fill={main} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
          {/* Center highlight veins */}
          <path d="M51 43 L85 115" stroke={pale} strokeWidth="1" opacity="0.6" />
          <path d="M129 43 L95 115" stroke={pale} strokeWidth="1" opacity="0.6" />

          {/* Tall inner blades */}
          {growth >= 35 && (
            <>
              <path d="M90 123 L66 24 C76 48 83 78 88 118 Z" fill={mid} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M90 123 L114 24 C104 48 97 78 92 118 Z" fill={mid} stroke={deep} strokeWidth="1.4" strokeLinejoin="round" />
            </>
          )}

          {/* Front short guarding blades */}
          <path d="M90 123 L68 92 C77 98 83 108 88 120 Z" fill={grad} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M90 123 L112 92 C103 98 97 108 92 120 Z" fill={grad} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />

          {/* Central furled spear + terminal dark spine */}
          <path d="M90 123 L81 66 L90 14 L99 66 Z" fill={growth >= 60 ? deep : mid} stroke={deep} strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="90" y1="22" x2="90" y2="118" stroke={pale} strokeWidth="1.1" opacity="0.65" />
          <path d="M90 14 L90 9" stroke="#171717" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case "sunflower":
      return (
        <g>
          {/* Thick fibrous green stem */}
          <path d="M90 123 C88 98 92 74 90 52" stroke="#1f883d" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M88.5 120 C87 98 90.5 76 89 55" stroke="#40c463" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />

          {/* Large veined heart-shaped leaves */}
          <path d="M89 102 C68 102 52 91 48 76 C64 74 79 84 89 96 Z" fill="#9be9a8" stroke="#14532d" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M87 98 L54 79 M75 91 L68 81 M67 86 L60 88" stroke="#14532d" strokeWidth="0.9" opacity="0.65" />

          <path d="M91 88 C112 88 128 77 132 62 C116 60 101 70 91 82 Z" fill="#40c463" stroke="#14532d" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M93 84 L126 65 M105 77 L112 67 M113 72 L120 74" stroke="#14532d" strokeWidth="0.9" opacity="0.65" />

          {/* Green calyx sepals behind bloom */}
          {[20, 65, 110, 155, 200, 245, 290, 335].map((deg) => (
            <path
              key={`sep-${deg}`}
              d="M90 48 L86 24 L90 19 L94 24 Z"
              fill="#2da44e"
              stroke="#14532d"
              strokeWidth="0.8"
              transform={`rotate(${deg} 90 48)`}
            />
          ))}

          {/* Back petal ring (12 rich amber petals) */}
          {[15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345].map((deg) => (
            <path
              key={`bp-${deg}`}
              d="M90 48 C84 36 85 20 90 12 C95 20 96 36 90 48 Z"
              fill={mid}
              stroke={deep}
              strokeWidth="1"
              transform={`rotate(${deg} 90 48)`}
            />
          ))}

          {/* Front sunlit petal ring (12 bright golden petals with center crease) */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <g key={`fp-${deg}`} transform={`rotate(${deg} 90 48)`}>
              <path
                d="M90 48 C85 37 85.5 22 90 14 C94.5 22 95 37 90 48 Z"
                fill={deg % 60 === 0 ? light : main}
                stroke={deep}
                strokeWidth="1"
              />
              <line x1="90" y1="20" x2="90" y2="36" stroke={deep} strokeWidth="0.6" opacity="0.45" />
            </g>
          ))}

          {/* Detailed Fibonacci seed disk */}
          <circle cx="90" cy="48" r="15.5" fill={deep} stroke="#451a03" strokeWidth="1.5" />
          <circle cx="90" cy="48" r="11.5" fill="#5c2808" stroke="#92400e" strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="90" cy="48" r="6.5" fill="#3b1704" />
          {/* Golden pollen florets */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <circle
              key={`sd-${deg}`}
              cx="90"
              cy="39.5"
              r="1.3"
              fill="#fde68a"
              opacity="0.85"
              transform={`rotate(${deg} 90 48)`}
            />
          ))}
          <circle cx="88" cy="46.5" r="1" fill="#fbbf24" opacity="0.7" />
          <circle cx="92.5" cy="48.5" r="1" fill="#fbbf24" opacity="0.7" />
          <circle cx="89" cy="50.5" r="0.9" fill="#fbbf24" opacity="0.6" />
        </g>
      );

    case "lavender": {
      const stalks = [
        { d: "M90 123 C81 96 66 68 48 42", buds: [[52, 47], [57, 54], [62, 62], [67, 70]], minG: 50 },
        { d: "M90 123 C84 94 75 62 66 28", buds: [[68, 33], [71, 41], [74, 49], [77, 57], [80, 65]], minG: 25 },
        { d: "M90 123 C88 88 87 52 86 18", buds: [[86, 22], [86.5, 30], [87, 38], [87.5, 46], [88, 54], [88.5, 62]], minG: 0 },
        { d: "M90 123 C93 88 96 54 99 22", buds: [[98.5, 26], [97.5, 34], [96.5, 42], [95.5, 50], [94.5, 58]], minG: 0 },
        { d: "M90 123 C96 94 106 62 116 30", buds: [[114, 35], [111, 43], [108, 51], [105, 59], [102, 67]], minG: 25 },
        { d: "M90 123 C100 96 116 70 134 44", buds: [[130, 49], [125, 56], [120, 64], [115, 72]], minG: 50 },
      ];

      return (
        <g>
          {/* Lush basal silver-green foliage tuft */}
          {[54, 64, 74, 84, 96, 106, 116, 126].map((x, idx) => (
            <path
              key={`lf-${x}`}
              d={`M90 123 Q${(90 + x) / 2} 102 ${x} ${94 + (idx % 2) * 5}`}
              stroke={idx % 2 === 0 ? "#40c463" : "#2da44e"}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ))}

          {/* Stalks & tiered florets */}
          {stalks.map((s, sIdx) => {
            if (growth < s.minG) return null;
            return (
              <g key={`st-${sIdx}`}>
                <path d={s.d} stroke="#1f883d" strokeWidth="1.7" strokeLinecap="round" />
                {s.buds.map(([bx, by], bIdx) => (
                  <g key={`b-${bIdx}`}>
                    {/* Green calyx */}
                    <circle cx={bx} cy={by + 2} r="2.1" fill="#2da44e" />
                    {/* Left & right violet florets */}
                    <ellipse
                      cx={bx - 3.2}
                      cy={by}
                      rx="3.4"
                      ry="2.3"
                      transform={`rotate(-20 ${bx - 3.2} ${by})`}
                      fill={bIdx % 2 === 0 ? main : light}
                      stroke={deep}
                      strokeWidth="0.7"
                    />
                    <ellipse
                      cx={bx + 3.2}
                      cy={by + 1.2}
                      rx="3.4"
                      ry="2.3"
                      transform={`rotate(20 ${bx + 3.2} ${by + 1.2})`}
                      fill={bIdx % 2 === 0 ? deep : mid}
                      stroke={deep}
                      strokeWidth="0.7"
                    />
                  </g>
                ))}
              </g>
            );
          })}
        </g>
      );
    }

    case "bamboo":
      return (
        <g>
          {/* Left shorter culm */}
          {growth >= 30 && (
            <g>
              <rect x="64" y="46" width="10" height="77" rx="2.5" fill={light} stroke={deep} strokeWidth="1.3" />
              <line x1="67" y1="48" x2="67" y2="121" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />
              {[64, 84, 104].map((y) => (
                <g key={`ln-${y}`}>
                  <line x1="62.5" y1={y} x2="75.5" y2={y} stroke={deep} strokeWidth="2" strokeLinecap="round" />
                  <line x1="64" y1={y + 2.5} x2="74" y2={y + 2.5} stroke={pale} strokeWidth="1" />
                </g>
              ))}
              {/* Left fanning leaves */}
              <path d="M64 64 C48 58 34 49 26 39 C38 40 53 49 64 60 Z" fill={main} stroke={deep} strokeWidth="1.1" />
              <path d="M64 67 C48 68 35 65 25 58 C38 56 52 60 64 65 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
              <path d="M64 84 C50 81 38 75 31 67 C42 68 54 74 64 81 Z" fill={light} stroke={deep} strokeWidth="1.1" />
            </g>
          )}

          {/* Right slender culm */}
          {growth >= 55 && (
            <g>
              <rect x="105" y="56" width="9" height="67" rx="2" fill={pale} stroke={deep} strokeWidth="1.3" />
              {[74, 94, 110].map((y) => (
                <line key={`rn-${y}`} x1="103.5" y1={y} x2="115.5" y2={y} stroke={deep} strokeWidth="1.8" strokeLinecap="round" />
              ))}
              <path d="M114 74 C128 69 140 61 147 52 C136 53 123 61 114 71 Z" fill={main} stroke={deep} strokeWidth="1.1" />
              <path d="M114 77 C128 79 140 77 148 72 C137 69 124 71 114 75 Z" fill={light} stroke={deep} strokeWidth="1.1" />
            </g>
          )}

          {/* Main tall timber culm */}
          <rect x="83" y="20" width="13" height="103" rx="3" fill={grad} stroke={deep} strokeWidth="1.5" />
          <line x1="87" y1="22" x2="87" y2="121" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          {[38, 60, 82, 104].map((y) => (
            <g key={`mn-${y}`}>
              <line x1="81" y1={y} x2="98" y2={y} stroke={deep} strokeWidth="2.3" strokeLinecap="round" />
              <line x1="83" y1={y + 3} x2="96" y2={y + 3} stroke={pale} strokeWidth="1" />
            </g>
          ))}

          {/* Top bamboo leaf sprays */}
          <path d="M96 38 C113 30 128 20 137 9 C123 12 108 22 96 34 Z" fill={mid} stroke={deep} strokeWidth="1.1" />
          <path d="M96 41 C114 40 130 35 141 27 C127 26 111 31 96 39 Z" fill={light} stroke={deep} strokeWidth="1.1" />
          <path d="M83 28 C70 21 58 13 51 5 C63 7 74 15 83 25 Z" fill={deep} />
          <path d="M83 31 C68 31 55 27 46 21 C58 20 71 23 83 29 Z" fill={main} stroke={deep} strokeWidth="1.1" />
          <path d="M96 60 C110 56 123 49 131 41 C119 42 106 49 96 57 Z" fill={main} stroke={deep} strokeWidth="1.1" />
        </g>
      );

    case "tulip":
      return (
        <g>
          {/* Broad waxy curling basal leaves */}
          <path d="M90 123 C64 112 46 86 48 56 C62 72 76 92 89 118 Z" fill="#9be9a8" stroke="#14532d" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M53 66 C63 82 74 98 86 116" stroke="#1f883d" strokeWidth="1" opacity="0.55" />

          <path d="M90 123 C116 112 134 86 132 56 C118 72 104 92 91 118 Z" fill="#40c463" stroke="#14532d" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M127 66 C117 82 106 98 94 116" stroke="#14532d" strokeWidth="1" opacity="0.55" />

          {/* Secondary leaf behind */}
          {growth >= 40 && (
            <path d="M90 123 C78 96 74 72 80 48 C86 68 89 94 90 123 Z" fill="#2da44e" stroke="#14532d" strokeWidth="1.2" opacity="0.85" />
          )}

          {/* Smooth tall stem */}
          <path d="M90 123 V58" stroke="#1f883d" strokeWidth="4" strokeLinecap="round" />
          <path d="M88.8 120 V60" stroke="#9be9a8" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />

          {/* Tulip Cup: Back petals */}
          <path d="M90 62 C74 58 68 38 76 21 C82 28 87 42 90 62 Z" fill={deep} stroke={deep} strokeWidth="1.3" />
          <path d="M90 62 C106 58 112 38 104 21 C98 28 93 42 90 62 Z" fill={deep} stroke={deep} strokeWidth="1.3" />

          {/* Inner peeking golden stamens */}
          <line x1="87" y1="36" x2="86" y2="26" stroke="#fde68a" strokeWidth="1.2" />
          <circle cx="86" cy="25" r="1.5" fill="#fbbf24" />
          <line x1="93" y1="36" x2="94" y2="26" stroke="#fde68a" strokeWidth="1.2" />
          <circle cx="94" cy="25" r="1.5" fill="#fbbf24" />

          {/* Outer sculpted cupped petals */}
          <path d="M90 65 C67 65 59 44 66 23 C76 32 83 46 90 65 Z" fill={main} stroke={deep} strokeWidth="1.4" />
          <path d="M90 65 C113 65 121 44 114 23 C104 32 97 46 90 65 Z" fill={mid} stroke={deep} strokeWidth="1.4" />

          {/* Front luminous center petal */}
          <path d="M90 65 C76 62 74 38 90 16 C106 38 104 62 90 65 Z" fill={light} stroke={deep} strokeWidth="1.4" />
          <path d="M90 22 C86 36 86 50 90 62" stroke={pale} strokeWidth="1.4" opacity="0.7" />
        </g>
      );

    case "lotus":
      return (
        <g>
          {/* Arching stems & veined lily pads */}
          <path d="M90 123 C72 104 54 96 34 94" stroke="#1f883d" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="34" cy="92" rx="18" ry="7" fill="#9be9a8" stroke="#14532d" strokeWidth="1.3" />
          <path d="M34 92 L20 90 M34 92 L28 98 M34 92 L46 90" stroke="#1f883d" strokeWidth="0.8" opacity="0.6" />
          {/* Shimmering dewdrop on left pad */}
          <circle cx="28" cy="90" r="2.2" fill="#e0f2fe" stroke="#0891b2" strokeWidth="0.7" />

          <path d="M90 123 C108 104 126 96 146 94" stroke="#1f883d" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="146" cy="92" rx="18" ry="7" fill="#40c463" stroke="#14532d" strokeWidth="1.3" />
          <path d="M146 92 L134 90 M146 92 L152 98 M146 92 L160 90" stroke="#14532d" strokeWidth="0.8" opacity="0.6" />

          {/* Main lotus stem */}
          <path d="M90 123 V72" stroke="#14532d" strokeWidth="3.2" strokeLinecap="round" />

          {/* Layer 1: Wide outer petals */}
          <path d="M90 76 C58 76 38 62 36 44 C56 48 75 60 90 76 Z" fill={pale} stroke={deep} strokeWidth="1.3" />
          <path d="M90 76 C122 76 142 62 144 44 C124 48 105 60 90 76 Z" fill={pale} stroke={deep} strokeWidth="1.3" />

          {/* Layer 2: Mid-wide sculpted petals */}
          <path d="M90 75 C64 68 50 50 52 30 C68 38 81 54 90 75 Z" fill={light} stroke={deep} strokeWidth="1.3" />
          <path d="M90 75 C116 68 130 50 128 30 C112 38 99 54 90 75 Z" fill={light} stroke={deep} strokeWidth="1.3" />

          {/* Layer 3: Inner vibrant petals */}
          {growth >= 35 && (
            <>
              <path d="M90 74 C72 62 66 40 72 20 C82 32 88 52 90 74 Z" fill={main} stroke={deep} strokeWidth="1.3" />
              <path d="M90 74 C108 62 114 40 108 20 C98 32 92 52 90 74 Z" fill={mid} stroke={deep} strokeWidth="1.3" />
            </>
          )}

          {/* Layer 4: Crown center petal + fine veins */}
          <path d="M90 74 C76 54 78 30 90 13 C102 30 104 54 90 74 Z" fill={grad} stroke={deep} strokeWidth="1.4" />
          <path d="M90 18 V68" stroke={pale} strokeWidth="0.9" opacity="0.65" />

          {/* Golden lotus receptacle heart */}
          {growth >= 55 && (
            <g>
              <ellipse cx="90" cy="64" rx="7.5" ry="4.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.1" />
              <circle cx="87.5" cy="63.5" r="0.9" fill="#92400e" />
              <circle cx="90" cy="64.5" r="0.9" fill="#92400e" />
              <circle cx="92.5" cy="63.5" r="0.9" fill="#92400e" />
            </g>
          )}
        </g>
      );

    case "bonsai":
    default:
      return (
        <g>
          {/* Exposed gnarled nebari roots gripping mossy soil */}
          <path d="M72 137 C78 130 84 128 90 130 C96 128 102 130 108 137" stroke="#52525b" strokeWidth="4" strokeLinecap="round" />
          <path d="M80 137 C84 132 88 131 92 132" stroke="#27272a" strokeWidth="2.4" strokeLinecap="round" />

          {/* Windswept sculptural trunk with bark texture */}
          <path
            d="M90 134 C82 116 104 98 88 76 C78 62 66 55 54 53"
            stroke="#3f3f46"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M89 131 C83 116 101 99 88 78"
            stroke="#71717a"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Right sweeping branch */}
          <path
            d="M93 96 C108 88 120 79 130 72"
            stroke="#3f3f46"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          {/* Crown ascending branch */}
          <path
            d="M85 74 C88 58 93 46 98 38"
            stroke="#3f3f46"
            strokeWidth="4.4"
            strokeLinecap="round"
          />

          {/* Layered Bonsai Foliage Pads (clustered leaf clouds) */}
          {/* Left pad */}
          <g>
            <ellipse cx="48" cy="52" rx="26" ry="12" fill={deep} />
            <ellipse cx="42" cy="48" rx="18" ry="10" fill={main} stroke={deep} strokeWidth="1.2" />
            <ellipse cx="57" cy="49" rx="15" ry="9" fill={mid} stroke={deep} strokeWidth="1.1" />
            <ellipse cx="46" cy="44" rx="12" ry="5.5" fill={light} opacity="0.75" />
          </g>

          {/* Right pad */}
          <g>
            <ellipse cx="132" cy="69" rx="23" ry="11" fill={deep} />
            <ellipse cx="126" cy="65" rx="16" ry="9" fill={mid} stroke={deep} strokeWidth="1.2" />
            <ellipse cx="140" cy="66" rx="14" ry="8" fill={main} stroke={deep} strokeWidth="1.1" />
            <ellipse cx="131" cy="62" rx="10" ry="4.8" fill={light} opacity="0.7" />
          </g>

          {/* Apex crown pad */}
          {growth >= 35 && (
            <g>
              <ellipse cx="97" cy="34" rx="30" ry="13.5" fill={deep} />
              <ellipse cx="86" cy="30" rx="19" ry="10.5" fill={mid} stroke={deep} strokeWidth="1.2" />
              <ellipse cx="109" cy="31" rx="18" ry="10" fill={main} stroke={deep} strokeWidth="1.2" />
              <ellipse cx="97" cy="24" rx="17" ry="8.5" fill={main} stroke={deep} strokeWidth="1.1" />
              <ellipse cx="95" cy="21" rx="11" ry="4.5" fill={light} opacity="0.75" />
            </g>
          )}
        </g>
      );
  }
}

/**
 * Renders the vertical stem/trunk extension and repeating foliage tiers
 * when growth exceeds 100%, allowing every plant species to grow infinitely taller.
 */
function renderInfiniteExtension(
  species: PlantSpecies,
  soilY: number,
  extraHeight: number,
  pale: string,
  light: string,
  main: string,
  mid: string,
  deep: string,
  grad: string
) {
  const topY = soilY - extraHeight;
  const step = 22;
  const tierCount = Math.floor(extraHeight / step);
  const tiers = Array.from({ length: tierCount }, (_, i) => soilY - (i + 1) * step + 8);

  switch (species) {
    case "bamboo":
      return (
        <g>
          {/* Left, right, and central bamboo culm extensions */}
          <rect x="64" y={topY - 2} width="10" height={extraHeight + 4} fill={light} stroke={deep} strokeWidth="1.3" />
          <rect x="105" y={topY - 2} width="9" height={extraHeight + 4} fill={pale} stroke={deep} strokeWidth="1.3" />
          <rect x="83" y={topY - 2} width="13" height={extraHeight + 4} fill={grad} stroke={deep} strokeWidth="1.5" />
          <line x1="87" y1={topY} x2="87" y2={soilY} stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          {tiers.map((y, idx) => (
            <g key={`ext-bam-${idx}`}>
              <line x1="81" y1={y} x2="98" y2={y} stroke={deep} strokeWidth="2.2" strokeLinecap="round" />
              <line x1="62.5" y1={y + 4} x2="75.5" y2={y + 4} stroke={deep} strokeWidth="1.8" strokeLinecap="round" />
              <line x1="103.5" y1={y - 3} x2="115.5" y2={y - 3} stroke={deep} strokeWidth="1.6" strokeLinecap="round" />
              {idx % 2 === 0 ? (
                <path d={`M64 ${y + 4} C50 ${y} 38 ${y - 7} 31 ${y - 14} C42 ${y - 12} 54 ${y - 5} 64 ${y + 2} Z`} fill={main} stroke={deep} strokeWidth="1" />
              ) : (
                <path d={`M114 ${y - 3} C128 ${y - 7} 140 ${y - 14} 147 ${y - 21} C136 ${y - 19} 124 ${y - 12} 114 ${y - 5} Z`} fill={mid} stroke={deep} strokeWidth="1" />
              )}
            </g>
          ))}
        </g>
      );

    case "bonsai":
      return (
        <g>
          {/* Anchored nebari roots at soil */}
          <path d={`M72 ${soilY} C78 ${soilY - 7} 84 ${soilY - 9} 90 ${soilY - 7} C96 ${soilY - 9} 102 ${soilY - 7} 108 ${soilY}`} stroke="#52525b" strokeWidth="4" strokeLinecap="round" />
          {/* Tall winding bonsai trunk extension */}
          <path
            d={`M90 ${soilY - 2} C${84} ${soilY - extraHeight * 0.35} ${96} ${soilY - extraHeight * 0.7} 90 ${topY - 2}`}
            stroke="#3f3f46"
            strokeWidth="8.5"
            strokeLinecap="round"
            fill="none"
          />
          {tiers.map((y, idx) => {
            const left = idx % 2 === 0;
            const bx = left ? 58 : 122;
            return (
              <g key={`ext-bon-${idx}`}>
                <path
                  d={`M90 ${y + 4} Q${left ? 74 : 106} ${y} ${bx} ${y - 4}`}
                  stroke="#3f3f46"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                <ellipse cx={bx} cy={y - 6} rx="18" ry="8" fill={deep} />
                <ellipse cx={bx + (left ? -3 : 3)} cy={y - 9} rx="13" ry="6.5" fill={main} stroke={deep} strokeWidth="1" />
                <ellipse cx={bx} cy={y - 11} rx="8" ry="3.5" fill={light} opacity="0.7" />
              </g>
            );
          })}
        </g>
      );

    case "fern":
      return (
        <g>
          <path d={`M90 ${soilY} V${topY - 2}`} stroke={deep} strokeWidth="2.5" strokeLinecap="round" />
          {tiers.map((y, idx) => (
            <g key={`ext-fern-${idx}`}>
              <path
                d={`M90 ${y} C76 ${y - 6} 64 ${y - 3} 56 ${y - 10} C67 ${y - 14} 80 ${y - 8} 90 ${y - 2} Z`}
                fill={idx % 2 === 0 ? main : light}
                stroke={deep}
                strokeWidth="0.95"
              />
              <path
                d={`M90 ${y} C104 ${y - 6} 116 ${y - 3} 124 ${y - 10} C113 ${y - 14} 100 ${y - 8} 90 ${y - 2} Z`}
                fill={idx % 2 === 0 ? mid : main}
                stroke={deep}
                strokeWidth="0.95"
              />
            </g>
          ))}
        </g>
      );

    case "lavender":
      return (
        <g>
          <path d={`M86 ${soilY} V${topY - 2}`} stroke="#1f883d" strokeWidth="1.8" strokeLinecap="round" />
          <path d={`M90 ${soilY} V${topY - 2}`} stroke="#1f883d" strokeWidth="2.1" strokeLinecap="round" />
          <path d={`M94 ${soilY} V${topY - 2}`} stroke="#1f883d" strokeWidth="1.8" strokeLinecap="round" />
          {tiers.map((y, idx) => (
            <g key={`ext-lav-${idx}`}>
              <circle cx="90" cy={y + 2} r="2.2" fill="#2da44e" />
              <ellipse cx="83" cy={y} rx="3.8" ry="2.4" transform={`rotate(-22 83 ${y})`} fill={idx % 2 === 0 ? main : light} stroke={deep} strokeWidth="0.7" />
              <ellipse cx="97" cy={y + 1} rx="3.8" ry="2.4" transform={`rotate(22 97 ${y + 1})`} fill={idx % 2 === 0 ? deep : mid} stroke={deep} strokeWidth="0.7" />
            </g>
          ))}
        </g>
      );

    case "agave":
      return (
        <g>
          {/* Towering agave flower stalk (quiote) with stacked bract blades */}
          <path d={`M90 ${soilY} V${topY - 2}`} stroke={deep} strokeWidth="4.5" strokeLinecap="round" />
          <path d={`M89 ${soilY} V${topY - 2}`} stroke={light} strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
          {tiers.map((y, idx) => (
            <g key={`ext-ag-${idx}`}>
              <path d={`M89 ${y} L62 ${y - 12} C73 ${y - 10} 82 ${y - 5} 89 ${y + 4} Z`} fill={idx % 2 === 0 ? main : light} stroke={deep} strokeWidth="1.1" strokeLinejoin="round" />
              <path d={`M91 ${y} L118 ${y - 12} C107 ${y - 10} 98 ${y - 5} 91 ${y + 4} Z`} fill={idx % 2 === 0 ? mid : main} stroke={deep} strokeWidth="1.1" strokeLinejoin="round" />
            </g>
          ))}
        </g>
      );

    case "sunflower":
    case "tulip":
    case "lotus":
    default: {
      const stemWidth = species === "sunflower" ? 4.6 : species === "tulip" ? 4 : 3.2;
      const stemStroke = species === "lotus" ? "#14532d" : "#1f883d";
      return (
        <g>
          <path d={`M90 ${soilY} V${topY - 2}`} stroke={stemStroke} strokeWidth={stemWidth} strokeLinecap="round" />
          <path d={`M88.8 ${soilY} V${topY - 2}`} stroke="#9be9a8" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          {tiers.map((y, idx) => {
            const left = idx % 2 === 0;
            return left ? (
              <path
                key={`ext-st-${idx}`}
                d={`M89 ${y} C72 ${y} 60 ${y - 8} 56 ${y - 18} C69 ${y - 19} 81 ${y - 11} 89 ${y - 4} Z`}
                fill="#9be9a8"
                stroke="#14532d"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            ) : (
              <path
                key={`ext-st-${idx}`}
                d={`M91 ${y} C108 ${y} 120 ${y - 8} 124 ${y - 18} C111 ${y - 19} 99 ${y - 11} 91 ${y - 4} Z`}
                fill="#40c463"
                stroke="#14532d"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      );
    }
  }
}
