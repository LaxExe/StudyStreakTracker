export type LogSource = "voice" | "text" | "manual";

export interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
  keywords: string[];
  pointsPerHour: number;
  createdAt: number;
}

export interface ActivityLog {
  id: string;
  categoryId: string;
  categoryName: string;
  title: string;
  rawTranscript: string;
  durationHours: number;
  points: number;
  date: string; // YYYY-MM-DD (local date)
  source: LogSource;
  createdAt: number;
}

export interface ParsedLogDraft {
  categoryId: string;
  categoryName: string;
  title: string;
  rawTranscript: string;
  durationHours: number;
  points: number;
  date: string;
  confidence: "high" | "medium" | "low";
  matchedKeyword?: string;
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

export function getRampForColor(hex: string): [string, string, string, string, string] {
  const found = ACCENT_PALETTE.find(
    (c) => c.hex.toLowerCase() === hex.toLowerCase()
  );
  return found ? found.ramp : ACCENT_PALETTE[0].ramp;
}

export const DEFAULT_CATEGORIES: Omit<Category, "id" | "createdAt">[] = [
  {
    name: "Study",
    slug: "study",
    color: "#2da44e",
    keywords: [
      "study",
      "studying",
      "linear algebra",
      "algebra",
      "calculus",
      "math",
      "physics",
      "chemistry",
      "biology",
      "lecture",
      "course",
      "homework",
      "assignment",
      "exam",
      "midterm",
      "final",
      "leetcode",
      "dsa",
      "algorithms",
      "reading",
      "notes",
      "flashcards",
      "anki",
      "research",
      "paper",
    ],
    pointsPerHour: 1,
  },
  {
    name: "Work",
    slug: "work",
    color: "#0969da",
    keywords: [
      "work",
      "working",
      "job",
      "office",
      "meeting",
      "sprint",
      "pr",
      "pull request",
      "code",
      "coding",
      "programming",
      "backend",
      "frontend",
      "api",
      "deploy",
      "ship",
      "client",
      "project",
      "debug",
      "review",
      "ticket",
      "intern",
      "internship",
    ],
    pointsPerHour: 1,
  },
  {
    name: "Fitness",
    slug: "fitness",
    color: "#d97706",
    keywords: [
      "gym",
      "fitness",
      "workout",
      "work out",
      "lift",
      "lifting",
      "weights",
      "run",
      "running",
      "jog",
      "cardio",
      "swim",
      "swimming",
      "bike",
      "cycling",
      "yoga",
      "stretch",
      "exercise",
      "pushups",
      "calisthenics",
      "basketball",
      "soccer",
      "tennis",
      "hike",
      "walk",
      "walking",
    ],
    pointsPerHour: 1,
  },
  {
    name: "Personal",
    slug: "personal",
    color: "#8250df",
    keywords: [
      "personal",
      "journal",
      "journaling",
      "meditate",
      "meditation",
      "cook",
      "cooking",
      "guitar",
      "piano",
      "music",
      "draw",
      "drawing",
      "design",
      "write",
      "writing",
      "book",
      "hobby",
      "clean",
      "cleaning",
      "errands",
    ],
    pointsPerHour: 1,
  },
];
