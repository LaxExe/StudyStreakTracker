"use client";

import React, { useId, useMemo } from "react";
import {
  getColorForScore,
  getPlantSpeciesForColor,
} from "@/types/tracker";
import {
  AccentNode,
  BloomNode,
  generatePlantSpecimen,
  LeafNode,
  LeafTone,
  PlantGrowthPulse,
  StemPath,
} from "@/lib/plantGenerator";

interface PlantIllustrationProps {
  colorHex: string;
  growth: number; // 0..Infinity (unbounded; grows infinitely taller & branches past 100%)
  dead?: boolean;
  size?: number;
  seed?: string;
  history?: PlantGrowthPulse[];
  vitality?: number; // 0..1 living health (streak vigor)
  droop?: number; // 0..1 living droop (missed days / heavy breaks)
}

interface PaletteTokens {
  pale: string;
  light: string;
  main: string;
  mid: string;
  deep: string;
  grad: string;
}

export default function PlantIllustration({
  colorHex,
  growth,
  dead = false,
  size = 148,
  seed,
  history,
  vitality = 0.72,
  droop = 0,
}: PlantIllustrationProps) {
  const uid = useId().replace(/:/g, "");
  const { species } = getPlantSpeciesForColor(colorHex);
  const safeGrowth = Math.max(0, growth);
  const score = Math.max(1, Math.min(10, safeGrowth / 10));

  const palette: PaletteTokens = useMemo(
    () => ({
      pale: getColorForScore(1.5, colorHex),
      light: getColorForScore(3, colorHex),
      main: getColorForScore(Math.max(5, score), colorHex),
      mid: getColorForScore(7.2, colorHex),
      deep: getColorForScore(9.5, colorHex),
      grad: `url(#leaf-${uid})`,
    }),
    [colorHex, score, uid]
  );

  const isBonsai = species === "bonsai";
  const soilY = isBonsai ? 137 : 123;
  const effectiveSeed = seed || `${species}:${colorHex}`;

  const specimen = useMemo(
    () =>
      dead
        ? null
        : generatePlantSpecimen({
            seed: effectiveSeed,
            species,
            growth: safeGrowth,
            soilY,
            history,
            vitality,
            droop,
          }),
    [dead, effectiveSeed, species, safeGrowth, soilY, history, vitality, droop]
  );

  const extraViewY = specimen ? specimen.extraViewY : 0;
  const totalViewHeight = 180 + extraViewY;
  const svgHeight = Math.round(size * (totalViewHeight / 180));
  const roundedGrowthLabel = Math.round(safeGrowth * 10) / 10;

  return (
    <svg
      width={size}
      height={svgHeight}
      viewBox={`0 ${-extraViewY} 180 ${totalViewHeight}`}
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
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="55%" stopColor={palette.main} />
          <stop offset="100%" stopColor={palette.deep} />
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
          <rect x="46" y="164" width="10" height="5" rx="1.5" fill="#27272a" />
          <rect x="124" y="164" width="10" height="5" rx="1.5" fill="#27272a" />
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
          <ellipse cx="90" cy="137" rx="48" ry="4.5" fill={`url(#soil-${uid})`} />
          {!dead && (
            <>
              <ellipse cx="66" cy="136.5" rx="16" ry="3" fill="#40c463" opacity="0.55" />
              <ellipse cx="114" cy="136.5" rx="14" ry="2.8" fill="#2da44e" opacity="0.5" />
            </>
          )}
          <ellipse cx="122" cy="135.5" rx="6.5" ry="3.2" fill="#a1a1aa" stroke="#52525b" strokeWidth="1" />
        </g>
      ) : (
        <g>
          <path
            d="M55 166 H125 L121 171 H59 L55 166 Z"
            fill={dead ? "#e7e5e4" : "#efe3d5"}
            stroke={dead ? "#a8a29e" : "#b8a38d"}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M52 132 H128 L120 163 C119.3 165.4 117.3 167 114.8 167 H65.2 C62.7 167 60.7 165.4 60 163 L52 132 Z"
            fill={`url(#pot-${uid})`}
            stroke={dead ? "#a8a29e" : "#b8a38d"}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M55.2 144.5 H124.8"
            stroke={dead ? "#d6d3d1" : "#cbb8a4"}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path d="M52 133 H128 L127 137 H53 Z" fill="rgba(68,51,41,0.08)" />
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
      ) : safeGrowth === 0 ? (
        /* Resting seed nestled in soil before first session */
        <g>
          <ellipse
            cx="90"
            cy={soilY - 2.2}
            rx="5.2"
            ry="3.2"
            fill={palette.light}
            stroke={palette.deep}
            strokeWidth="1.3"
          />
          <path
            d={`M88 ${soilY - 2.5} Q90 ${soilY - 4} 92.5 ${soilY - 1.8}`}
            stroke={palette.deep}
            strokeWidth="0.8"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      ) : (
        specimen && (
          <g>
            {/* Exposed nebari roots for growing bonsai */}
            {isBonsai && safeGrowth >= 15 && (
              <g>
                <path
                  d={`M76 ${soilY} C81 ${soilY - 5} 85 ${soilY - 6} 90 ${soilY - 5} C95 ${soilY - 6} 99 ${soilY - 5} 104 ${soilY}`}
                  stroke="#52525b"
                  strokeWidth={Math.min(4.2, 1.8 + safeGrowth * 0.03)}
                  strokeLinecap="round"
                />
                <path
                  d={`M82 ${soilY} C85 ${soilY - 4} 88 ${soilY - 5} 91 ${soilY - 4}`}
                  stroke="#27272a"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Back rosette / basal leaves */}
            {specimen.backLeaves.map((leaf, idx) =>
              renderLeaf(leaf, palette, `bl-${idx}`)
            )}

            {/* Procedural Stems & Recursive Branches */}
            {specimen.stems.map((stem, idx) =>
              renderStem(stem, palette, `st-${idx}`)
            )}

            {/* Foreground Leaves & Foliage Pads */}
            {specimen.leaves.map((leaf, idx) =>
              renderLeaf(leaf, palette, `fl-${idx}`)
            )}

            {/* Procedural Buds & Blooms */}
            {specimen.blooms.map((bloom, idx) =>
              renderBloom(bloom, palette, `bm-${idx}`)
            )}

            {/* Living Vitality Accents (Dewdrops & Sunlit Pollen) */}
            {specimen.accents.map((acc, idx) => renderAccent(acc, `ac-${idx}`))}
          </g>
        )
      )}
    </svg>
  );
}

function resolveLeafFill(tone: LeafTone, p: PaletteTokens): string {
  switch (tone) {
    case "pale":
      return p.pale;
    case "light":
      return p.light;
    case "main":
      return p.main;
    case "mid":
      return p.mid;
    case "deep":
      return p.deep;
    case "foliageLight":
      return "#9be9a8";
    case "foliageMain":
      return "#40c463";
    case "foliageDeep":
      return "#2da44e";
    case "dry":
      return "#c8b896";
  }
}

function resolveLeafStroke(tone: LeafTone, p: PaletteTokens): string {
  if (tone === "dry") return "#8c7a5b";
  if (
    tone === "foliageLight" ||
    tone === "foliageMain" ||
    tone === "foliageDeep"
  ) {
    return "#14532d";
  }
  return p.deep;
}

function renderStem(stem: StemPath, p: PaletteTokens, key: string) {
  const stroke =
    stem.style === "wood"
      ? "#3f3f46"
      : stem.style === "bamboo"
      ? p.main
      : stem.style === "deep_species"
      ? p.deep
      : "#1f883d";

  const highlight =
    stem.style === "wood"
      ? "#71717a"
      : stem.style === "bamboo"
      ? "rgba(255,255,255,0.45)"
      : stem.style === "deep_species"
      ? p.light
      : "#9be9a8";

  return (
    <g key={key}>
      {stem.style === "bamboo" && (
        <path
          d={stem.d}
          stroke={p.deep}
          strokeWidth={stem.width + 2.2}
          strokeLinecap="round"
          fill="none"
        />
      )}
      <path
        d={stem.d}
        stroke={stroke}
        strokeWidth={stem.width}
        strokeLinecap="round"
        fill="none"
      />
      {stem.highlightD && stem.width >= 2.2 && (
        <path
          d={stem.highlightD}
          stroke={highlight}
          strokeWidth={Math.max(0.8, stem.width * 0.22)}
          strokeLinecap="round"
          opacity="0.6"
          fill="none"
        />
      )}
      {stem.nodes &&
        stem.nodes.map((n, ni) => (
          <g key={`${key}-n-${ni}`}>
            <line
              x1={n.x - n.width / 2}
              y1={n.y}
              x2={n.x + n.width / 2}
              y2={n.y}
              stroke={p.deep}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <line
              x1={n.x - n.width / 2 + 1}
              y1={n.y + 2}
              x2={n.x + n.width / 2 - 1}
              y2={n.y + 2}
              stroke={p.pale}
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </g>
        ))}
    </g>
  );
}

function renderLeaf(leaf: LeafNode, p: PaletteTokens, key: string) {
  const fill = resolveLeafFill(leaf.tone, p);
  const stroke = resolveLeafStroke(leaf.tone, p);

  // Cloud pads & lily pads stay horizontal instead of rotating steeply with branch angle
  if (leaf.kind === "cloud_pad") {
    return (
      <g
        key={key}
        transform={`translate(${leaf.x} ${leaf.y}) scale(${leaf.scale})`}
      >
        <ellipse cx="0" cy="2" rx="22" ry="9.5" fill={leaf.tone === "dry" ? "#9c8b6b" : p.deep} />
        <ellipse cx="-7" cy="-1.5" rx="14" ry="7.8" fill={fill} stroke={stroke} strokeWidth="1.1" />
        <ellipse cx="8" cy="-1" rx="13" ry="7.2" fill={leaf.tone === "dry" ? "#b8a67e" : p.mid} stroke={stroke} strokeWidth="1.1" />
        <ellipse cx="0" cy="-4.5" rx="10" ry="4.5" fill={leaf.tone === "dry" ? "#d6cab0" : p.light} opacity="0.78" />
      </g>
    );
  }

  if (leaf.kind === "lily_pad") {
    return (
      <g
        key={key}
        transform={`translate(${leaf.x} ${leaf.y}) scale(${leaf.scale})`}
      >
        <ellipse cx="0" cy="0" rx="16" ry="6.2" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <path d="M0 0 L-12 -1.5 M0 0 L-4 4.5 M0 0 L11 -1.5" stroke={stroke} strokeWidth="0.75" opacity="0.55" />
      </g>
    );
  }

  if (leaf.kind === "fiddlehead") {
    const sx = leaf.flip ? -leaf.scale : leaf.scale;
    return (
      <g
        key={key}
        transform={`translate(${leaf.x} ${leaf.y}) scale(${sx} ${leaf.scale})`}
      >
        <path
          d="M0 0 C-3 -9 -7 -16 -3 -20 C0 -23 4 -20 2 -17 C0.5 -15 -1.5 -16.5 -0.5 -18"
          stroke={p.deep}
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  const transform = `translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.scale})`;

  switch (leaf.kind) {
    case "cotyledon":
      return (
        <g key={key} transform={transform}>
          <path
            d="M0 0 C4 -5.5 11 -5.5 14 0 C11 5.5 4 5.5 0 0 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.1"
          />
          <line x1="2" y1="0" x2="10.5" y2="0" stroke={stroke} strokeWidth="0.65" opacity="0.55" />
        </g>
      );

    case "fern_pinna":
      return (
        <g key={key} transform={transform}>
          <path d="M0 0 C5 -6.5 13 -6.5 17 0 C13 4.5 5 4.5 0 0 Z" fill={fill} stroke={stroke} strokeWidth="0.95" />
          <path d="M0 0 C5 6.5 13 6.5 16 1.8 C11 -1.8 5 -1.8 0 0 Z" fill={leaf.tone === "dry" ? "#d6cab0" : p.pale} stroke={stroke} strokeWidth="0.85" />
          <line x1="2" y1="0" x2="13" y2="0" stroke={stroke} strokeWidth="0.6" opacity="0.55" />
        </g>
      );

    case "heart":
      return (
        <g key={key} transform={transform}>
          <path
            d="M0 0 C5 -10 17 -11 23 0 C17 11 5 10 0 0 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M2 0 L19 0 M8 0 L12 -4 M12 0 L16 3.5" stroke={stroke} strokeWidth="0.75" opacity="0.6" />
        </g>
      );

    case "lance":
      return (
        <g key={key} transform={transform}>
          <path
            d="M0 0 C7 -4.5 18 -3.5 26 0 C18 3.5 7 4.5 0 0 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1"
          />
          <line x1="2" y1="0" x2="21" y2="0" stroke={stroke} strokeWidth="0.55" opacity="0.5" />
        </g>
      );

    case "blade":
      return (
        <g key={key} transform={transform}>
          <path
            d="M0 -4 L42 0 L0 4 C4 1.5 4 -1.5 0 -4 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <line x1="5" y1="0" x2="36" y2="0" stroke={p.pale} strokeWidth="0.85" opacity="0.6" />
          <path d="M16 -3 L18 -5.5 M26 -2.2 L28 -4.5" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" />
        </g>
      );

    case "tulip_leaf":
      return (
        <g key={key} transform={transform}>
          <path
            d="M0 0 C10 -9 26 -10 38 -2 C28 6 12 7 0 0 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path d="M4 0 C14 -3 24 -3 33 -1.5" stroke={stroke} strokeWidth="0.75" opacity="0.5" fill="none" />
        </g>
      );

    case "floret_pair":
    default:
      return (
        <g key={key} transform={transform}>
          <circle cx="0" cy="0" r="1.9" fill="#2da44e" />
          <ellipse cx="4.5" cy="-2.8" rx="3.8" ry="2.2" fill={fill} stroke={stroke} strokeWidth="0.7" />
          <ellipse cx="4.5" cy="2.8" rx="3.8" ry="2.2" fill={leaf.tone === "dry" ? "#b8a67e" : p.mid} stroke={stroke} strokeWidth="0.7" />
        </g>
      );
  }
}

function renderBloom(bloom: BloomNode, p: PaletteTokens, key: string) {
  const transform = `translate(${bloom.x} ${bloom.y}) rotate(${bloom.angle}) scale(${bloom.scale})`;
  const isBud = bloom.openness < 0.45;

  if (isBud) {
    return (
      <g key={key} transform={transform}>
        <path
          d="M0 3 C-5 1 -6 -6 0 -11 C6 -6 5 1 0 3 Z"
          fill={p.main}
          stroke={p.deep}
          strokeWidth="1.2"
        />
        <path
          d="M-4 2 C-4 -3 -1 -5 0 -6 C1 -5 4 -3 4 2 Z"
          fill="#2da44e"
          stroke="#14532d"
          strokeWidth="0.9"
        />
      </g>
    );
  }

  switch (bloom.kind) {
    case "sunflower": {
      const petalCount = bloom.openness >= 0.85 ? 12 : 8;
      const step = 360 / petalCount;
      const angles = Array.from({ length: petalCount }, (_, i) => i * step);
      return (
        <g key={key} transform={transform}>
          {angles.map((deg) => (
            <path
              key={`bp-${deg}`}
              d="M0 0 C-4 -9 -3.5 -20 0 -26 C3.5 -20 4 -9 0 0 Z"
              fill={p.mid}
              stroke={p.deep}
              strokeWidth="0.9"
              transform={`rotate(${deg + step / 2})`}
            />
          ))}
          {angles.map((deg) => (
            <path
              key={`fp-${deg}`}
              d="M0 0 C-3.6 -8 -3 -18 0 -24 C3 -18 3.6 -8 0 0 Z"
              fill={deg % (step * 2) === 0 ? p.light : p.main}
              stroke={p.deep}
              strokeWidth="0.9"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="10.5" fill={p.deep} stroke="#451a03" strokeWidth="1.3" />
          <circle cx="0" cy="0" r="7.2" fill="#5c2808" stroke="#92400e" strokeWidth="0.9" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="3.8" fill="#3b1704" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={`pol-${deg}`}
              cx="0"
              cy="-5.4"
              r="1"
              fill="#fde68a"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      );
    }

    case "tulip":
      return (
        <g key={key} transform={transform}>
          <path d="M0 4 C-11 1 -15 -13 -9 -24 C-4 -19 -1 -8 0 4 Z" fill={p.deep} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 4 C11 1 15 -13 9 -24 C4 -19 1 -8 0 4 Z" fill={p.deep} stroke={p.deep} strokeWidth="1.1" />
          <line x1="-2.5" y1="-12" x2="-3" y2="-20" stroke="#fde68a" strokeWidth="1.1" />
          <circle cx="-3" cy="-21" r="1.3" fill="#fbbf24" />
          <line x1="2.5" y1="-12" x2="3" y2="-20" stroke="#fde68a" strokeWidth="1.1" />
          <circle cx="3" cy="-21" r="1.3" fill="#fbbf24" />
          <path d="M0 5 C-15 5 -20 -10 -15 -24 C-8 -18 -3 -8 0 5 Z" fill={p.main} stroke={p.deep} strokeWidth="1.2" />
          <path d="M0 5 C15 5 20 -10 15 -24 C8 -18 3 -8 0 5 Z" fill={p.mid} stroke={p.deep} strokeWidth="1.2" />
          <path d="M0 5 C-9 3 -10 -14 0 -29 C10 -14 9 3 0 5 Z" fill={p.light} stroke={p.deep} strokeWidth="1.2" />
        </g>
      );

    case "lotus":
      return (
        <g key={key} transform={transform}>
          <path d="M0 4 C-22 4 -34 -6 -35 -18 C-21 -15 -9 -7 0 4 Z" fill={p.pale} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 4 C22 4 34 -6 35 -18 C21 -15 9 -7 0 4 Z" fill={p.pale} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 3 C-16 -2 -25 -14 -24 -27 C-13 -21 -5 -10 0 3 Z" fill={p.light} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 3 C16 -2 25 -14 24 -27 C13 -21 5 -10 0 3 Z" fill={p.light} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 3 C-11 -6 -14 -21 -10 -34 C-3 -25 0 -12 0 3 Z" fill={p.main} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 3 C11 -6 14 -21 10 -34 C3 -25 0 -12 0 3 Z" fill={p.mid} stroke={p.deep} strokeWidth="1.1" />
          <path d="M0 3 C-9 -11 -8 -27 0 -38 C8 -27 9 -11 0 3 Z" fill={p.grad} stroke={p.deep} strokeWidth="1.2" />
          <ellipse cx="0" cy="-4" rx="5.5" ry="3.2" fill="#fbbf24" stroke="#92400e" strokeWidth="1" />
        </g>
      );

    case "lavender_tip":
      return (
        <g key={key} transform={transform}>
          {[0, -5, -10, -15].map((dy, i) => (
            <g key={`lt-${i}`}>
              <ellipse cx="-3.2" cy={dy} rx="3.2" ry="2.1" transform={`rotate(-22 -3.2 ${dy})`} fill={i % 2 === 0 ? p.main : p.light} stroke={p.deep} strokeWidth="0.65" />
              <ellipse cx="3.2" cy={dy + 0.8} rx="3.2" ry="2.1" transform={`rotate(22 3.2 ${dy + 0.8})`} fill={i % 2 === 0 ? p.deep : p.mid} stroke={p.deep} strokeWidth="0.65" />
            </g>
          ))}
          <ellipse cx="0" cy="-19" rx="2.4" ry="3.4" fill={p.light} stroke={p.deep} strokeWidth="0.65" />
        </g>
      );

    case "bonsai_blossom":
      return (
        <g key={key} transform={transform}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={`bb-${deg}`}
              cx="0"
              cy="-4.2"
              rx="2.6"
              ry="3.8"
              fill={p.pale}
              stroke={p.main}
              strokeWidth="0.7"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="2.2" fill="#fbbf24" />
        </g>
      );

    case "agave_bud":
    default:
      return (
        <g key={key} transform={transform}>
          {[-24, 0, 24].map((deg, idx) => (
            <path
              key={`ab-${idx}`}
              d="M0 0 C-3 -7 -2 -14 0 -18 C2 -14 3 -7 0 0 Z"
              fill={idx === 1 ? "#fbbf24" : p.light}
              stroke={p.deep}
              strokeWidth="0.9"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      );
  }
}

function renderAccent(acc: AccentNode, key: string) {
  if (acc.kind === "dewdrop") {
    return (
      <circle
        key={key}
        cx={acc.x}
        cy={acc.y}
        r={acc.r}
        fill="#e0f2fe"
        stroke="#0891b2"
        strokeWidth="0.65"
        opacity="0.9"
      />
    );
  }
  return (
    <path
      key={key}
      d={`M${acc.x} ${acc.y - acc.r * 1.6} L${acc.x} ${acc.y + acc.r * 1.6} M${
        acc.x - acc.r * 1.6
      } ${acc.y} L${acc.x + acc.r * 1.6} ${acc.y}`}
      stroke="#fbbf24"
      strokeWidth="0.9"
      strokeLinecap="round"
      opacity="0.85"
    />
  );
}

function renderWithered(soilY: number) {
  return (
    <g>
      <path d={`M72 ${soilY} L78 ${soilY + 2} L83 ${soilY - 1}`} stroke="#78716c" strokeWidth="0.9" />
      <path d={`M98 ${soilY - 1} L104 ${soilY + 1.5} L109 ${soilY}`} stroke="#78716c" strokeWidth="0.9" />
      <path
        d={`M90 ${soilY} C90 ${soilY - 18} 85 ${soilY - 36} 96 ${soilY - 46} C106 ${soilY - 54} 118 ${soilY - 44} 121 ${soilY - 28}`}
        stroke="#8c7a6b"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={`M89 ${soilY - 22} C80 ${soilY - 26} 72 ${soilY - 22} 68 ${soilY - 12}`}
        stroke="#9c8b7b"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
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
      <path d="M32 169 C37 165 44 166 47 170 C41 172 35 171 32 169 Z" fill="#d6cfc7" stroke="#8c7a6b" strokeWidth="1" />
      <path d="M133 168 C139 164 146 166 149 170 C142 172 136 171 133 168 Z" fill="#c8bfb5" stroke="#8c7a6b" strokeWidth="1" />
      <ellipse cx="44" cy="171.5" rx="3.5" ry="1.4" fill="#b5aba0" />
      <ellipse cx="131" cy="171" rx="3" ry="1.3" fill="#b5aba0" />
    </g>
  );
}
