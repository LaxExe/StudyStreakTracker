export type LogSource = "voice" | "text";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  createdAt: number;
}

export interface ActivityLog {
  id: string;
  categoryId: string;
  categoryName: string;
  text: string;
  weight: number; // 1..10
  date: string; // YYYY-MM-DD (local date)
  source: LogSource;
  createdAt: number;
}

export type PlantSpecies =
  | "fern"
  | "agave"
  | "sunflower"
  | "lavender"
  | "bamboo"
  | "tulip"
  | "lotus"
  | "bonsai";

export interface AccentOption {
  name: string;
  hex: string;
  lightHex: string; // 10% tint
  darkHex: string;  // 100% deep shade
  species: PlantSpecies;
  speciesLabel: string;
}

export const ACCENT_PALETTE: AccentOption[] = [
  {
    name: "GitHub Green",
    hex: "#2da44e",
    lightHex: "#e6f9eb",
    darkHex: "#14532d",
    species: "fern",
    speciesLabel: "Fern",
  },
  {
    name: "Electric Blue",
    hex: "#0969da",
    lightHex: "#e3f2ff",
    darkHex: "#0a3069",
    species: "agave",
    speciesLabel: "Agave",
  },
  {
    name: "Amber",
    hex: "#d97706",
    lightHex: "#fef3c7",
    darkHex: "#78350f",
    species: "sunflower",
    speciesLabel: "Sunflower",
  },
  {
    name: "Purple",
    hex: "#8250df",
    lightHex: "#f3e8ff",
    darkHex: "#3b0764",
    species: "lavender",
    speciesLabel: "Lavender",
  },
  {
    name: "Emerald",
    hex: "#10b981",
    lightHex: "#d1fae5",
    darkHex: "#064e3b",
    species: "bamboo",
    speciesLabel: "Bamboo",
  },
  {
    name: "Crimson",
    hex: "#cf222e",
    lightHex: "#ffe4e6",
    darkHex: "#7f1d1d",
    species: "tulip",
    speciesLabel: "Tulip",
  },
  {
    name: "Cyan",
    hex: "#0891b2",
    lightHex: "#cffafe",
    darkHex: "#164e63",
    species: "lotus",
    speciesLabel: "Lotus",
  },
  {
    name: "Ink",
    hex: "#171717",
    lightHex: "#e5e5e5",
    darkHex: "#0a0a0a",
    species: "bonsai",
    speciesLabel: "Bonsai",
  },
];

export function getPlantSpeciesForColor(colorHex: string): {
  species: PlantSpecies;
  speciesLabel: string;
} {
  const found = ACCENT_PALETTE.find(
    (c) => c.hex.toLowerCase() === colorHex.toLowerCase()
  );
  return {
    species: found?.species || "fern",
    speciesLabel: found?.speciesLabel || "Fern",
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

/**
 * Returns a distinct, smoothly interpolated shade for any score from 0 to 10:
 * - 0        => empty neutral (#ebedf0)
 * - 1 (10%)  => lightest tint
 * - ...every single integer 1..10 and decimal average produces a unique shade...
 * - 10 (100%)=> deepest shade
 */
export function getColorForScore(
  score: number,
  colorHex = "#2da44e"
): string {
  if (!Number.isFinite(score) || score <= 0) return "#ebedf0";

  const clamped = Math.max(0.5, Math.min(10, score));
  const option =
    ACCENT_PALETTE.find(
      (c) => c.hex.toLowerCase() === colorHex.toLowerCase()
    ) || ACCENT_PALETTE[0];

  // Map score 1..10 linearly to t in 0..1 (10% -> 0, 55% -> 0.5, 100% -> 1.0)
  // Two-stop interpolation: lightHex -> hex (1..5.5) -> darkHex (5.5..10)
  const t = (clamped - 1) / 9;
  const [r1, g1, b1] = hexToRgb(option.lightHex);
  const [rm, gm, bm] = hexToRgb(option.hex);
  const [r2, g2, b2] = hexToRgb(option.darkHex);

  if (t <= 0.5) {
    const u = t * 2;
    return rgbToHex(
      r1 + (rm - r1) * u,
      g1 + (gm - g1) * u,
      b1 + (bm - b1) * u
    );
  }
  const u = (t - 0.5) * 2;
  return rgbToHex(
    rm + (r2 - rm) * u,
    gm + (g2 - gm) * u,
    bm + (b2 - bm) * u
  );
}

/** Returns true when white text has better contrast on top of getColorForScore(score). */
export function isDarkScore(score: number): boolean {
  return score >= 5.5;
}

/** Returns the 10-step legend swatches for scores 1..10 (10%..100%). */
export function getTenStepRamp(colorHex = "#2da44e"): string[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) =>
    getColorForScore(n, colorHex)
  );
}

export const DEFAULT_CATEGORIES: Omit<Category, "id" | "createdAt">[] = [
  {
    name: "Study",
    slug: "study",
    description: "Courses, math, reading, lectures, problem sets, and learning",
    color: "#2da44e",
  },
  {
    name: "Work",
    slug: "work",
    description: "Engineering, side projects, internships, meetings, and shipping",
    color: "#0969da",
  },
  {
    name: "Fitness",
    slug: "fitness",
    description: "Gym sessions, workouts, running, sports, and physical health",
    color: "#d97706",
  },
  {
    name: "Personal",
    slug: "personal",
    description: "Hobbies, friends, reflection, music, cooking, and life wins",
    color: "#8250df",
  },
];
