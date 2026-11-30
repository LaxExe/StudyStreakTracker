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

export interface AccentOption {
  name: string;
  hex: string;
  ramp: [string, string, string, string, string];
}

export const ACCENT_PALETTE: AccentOption[] = [
  {
    name: "GitHub Green",
    hex: "#2da44e",
    ramp: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
  },
  {
    name: "Electric Blue",
    hex: "#0969da",
    ramp: ["#ebedf0", "#b6e3ff", "#54aeff", "#0969da", "#0550ae"],
  },
  {
    name: "Amber",
    hex: "#d97706",
    ramp: ["#ebedf0", "#fde68a", "#fbbf24", "#d97706", "#92400e"],
  },
  {
    name: "Purple",
    hex: "#8250df",
    ramp: ["#ebedf0", "#d8b9ff", "#a475f9", "#8250df", "#512a97"],
  },
  {
    name: "Emerald",
    hex: "#10b981",
    ramp: ["#ebedf0", "#a7f3d0", "#34d399", "#10b981", "#047857"],
  },
  {
    name: "Crimson",
    hex: "#cf222e",
    ramp: ["#ebedf0", "#ffcecb", "#ff8182", "#cf222e", "#82071e"],
  },
  {
    name: "Cyan",
    hex: "#0891b2",
    ramp: ["#ebedf0", "#a5f3fc", "#22d3ee", "#0891b2", "#155e75"],
  },
  {
    name: "Ink",
    hex: "#171717",
    ramp: ["#ebedf0", "#d4d4d4", "#a3a3a3", "#525252", "#171717"],
  },
];

export function getRampForColor(
  hex: string
): [string, string, string, string, string] {
  const found = ACCENT_PALETTE.find(
    (c) => c.hex.toLowerCase() === hex.toLowerCase()
  );
  return found ? found.ramp : ACCENT_PALETTE[0].ramp;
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
