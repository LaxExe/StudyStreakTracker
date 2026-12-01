import { toLocalDateString } from "@/lib/stats";

export interface Collection {
  id: string;
  name: string;
  color: string;
  maxDailyHours: number; // default 4 => 4 hrs = 100% shade
  createdAt: number;
}

export interface CollectionSession {
  id: string;
  collectionId: string;
  date: string; // YYYY-MM-DD (local date)
  durationSeconds: number; // real elapsed work seconds (>= 300)
  videoDurationSeconds: number; // compressed time-lapse duration (~120x faster)
  videoUrl: string; // Vercel Blob URL (or empty if stored locally in IndexedDB)
  localBlobKey: string; // IndexedDB key fallback
  sizeBytes: number;
  createdAt: number;
}

export interface CollectionPlantState {
  growth: number; // 0..100
  stage: "seed" | "sprout" | "growing" | "thriving" | "bloom" | "dead";
  dead: boolean;
  generation: number;
  daysLogged: number;
  loggedToday: boolean;
  shrinking: boolean;
  consecutiveMissed: number;
  daysUntilDeath: number; // 7 - consecutiveMissed (0 when dead)
}

export interface CollectionDayCell {
  date: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  totalHours: number;
  score: number; // 0..10 (hours / maxDailyHours * 10, clamped to 1..10 when > 0)
  sessions: CollectionSession[];
}

export const DEFAULT_COLLECTIONS: Omit<Collection, "id" | "createdAt">[] = [
  {
    name: "Studying",
    color: "#2da44e",
    maxDailyHours: 4,
  },
  {
    name: "Applying to Jobs",
    color: "#0969da",
    maxDailyHours: 4,
  },
  {
    name: "Working Out",
    color: "#d97706",
    maxDailyHours: 2,
  },
];

export function formatDurationShort(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function formatHoursCompact(hours: number): string {
  if (hours <= 0) return "";
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded}h`;
}

export function hoursToScore(hours: number, maxDailyHours: number): number {
  if (hours <= 0) return 0;
  const maxH = Math.max(0.5, maxDailyHours || 4);
  const ratio = Math.min(1, hours / maxH);
  // Map any non-zero session into 1..10 so even a 5-min session shows 10% shade
  return Math.max(1, Math.round(ratio * 100) / 10);
}

/**
 * 7-day (1 full week) death & regrowth lifecycle for Collections:
 * - Each day with a recorded time-lapse grows the plant proportionally to hours logged.
 * - Missing 1..6 consecutive days shrinks it slightly (-4/day).
 * - Missing 7 consecutive days (1 week) kills the plant (dead = true, growth = 0).
 * - Recording a new session after death starts a new generation (#2, etc.).
 */
export function computeCollectionPlantState(
  sessions: CollectionSession[],
  maxDailyHours = 4
): CollectionPlantState {
  if (sessions.length === 0) {
    return {
      growth: 0,
      stage: "seed",
      dead: false,
      generation: 1,
      daysLogged: 0,
      loggedToday: false,
      shrinking: false,
      consecutiveMissed: 0,
      daysUntilDeath: 7,
    };
  }

  const byDate = new Map<string, number>();
  for (const s of sessions) {
    byDate.set(s.date, (byDate.get(s.date) || 0) + s.durationSeconds / 3600);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);

  const firstDate = new Date(`${sortedDates[0]}T00:00:00`);
  const windowStart = new Date(today);
  windowStart.setDate(windowStart.getDate() - 120);
  const start = firstDate > windowStart ? firstDate : windowStart;

  let growth = 0;
  let dead = false;
  let generation = 1;
  let daysLogged = 0;
  let consecutiveMissed = 0;
  let hasStarted = false;

  const cursor = new Date(start);
  while (cursor.getTime() <= today.getTime()) {
    const ds = toLocalDateString(cursor);
    const hours = byDate.get(ds) || 0;

    if (hours > 0) {
      const score = hoursToScore(hours, maxDailyHours); // 1..10
      if (!hasStarted) {
        hasStarted = true;
        growth = Math.min(100, Math.round(14 + score * 1.6));
        daysLogged = 1;
        consecutiveMissed = 0;
        dead = false;
      } else if (dead) {
        dead = false;
        generation += 1;
        growth = Math.min(100, Math.round(14 + score * 1.6));
        daysLogged = 1;
        consecutiveMissed = 0;
      } else {
        const gain = Math.round(6 + score * 1.2);
        growth = Math.min(100, growth + gain);
        daysLogged += 1;
        consecutiveMissed = 0;
      }
    } else if (hasStarted && ds !== todayStr && !dead) {
      consecutiveMissed += 1;
      if (consecutiveMissed >= 7) {
        dead = true;
        growth = 0;
      } else {
        growth = Math.max(10, growth - 4);
      }
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  const loggedToday = (byDate.get(todayStr) || 0) > 0;
  const stage: CollectionPlantState["stage"] = dead
    ? "dead"
    : growth <= 10
    ? "seed"
    : growth < 35
    ? "sprout"
    : growth < 65
    ? "growing"
    : growth < 88
    ? "thriving"
    : "bloom";

  return {
    growth,
    stage,
    dead,
    generation,
    daysLogged,
    loggedToday,
    shrinking: !dead && !loggedToday && consecutiveMissed > 0,
    consecutiveMissed,
    daysUntilDeath: dead ? 0 : Math.max(0, 7 - consecutiveMissed),
  };
}

export function buildCollectionMonthGrid(
  sessions: CollectionSession[],
  maxDailyHours: number,
  year: number,
  monthIndex: number
): {
  cells: CollectionDayCell[];
  monthLabel: string;
} {
  const byDate = new Map<string, CollectionSession[]>();
  for (const s of sessions) {
    const list = byDate.get(s.date);
    if (list) list.push(s);
    else byDate.set(s.date, [s]);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);

  const firstOfMonth = new Date(year, monthIndex, 1);
  const lastOfMonth = new Date(year, monthIndex + 1, 0);

  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(gridStart.getDate() - gridStart.getDay());

  const gridEnd = new Date(lastOfMonth);
  gridEnd.setDate(gridEnd.getDate() + (6 - gridEnd.getDay()));

  const cells: CollectionDayCell[] = [];
  const cursor = new Date(gridStart);

  while (cursor.getTime() <= gridEnd.getTime()) {
    const dateStr = toLocalDateString(cursor);
    const inCurrentMonth =
      cursor.getFullYear() === year && cursor.getMonth() === monthIndex;
    const daySessions = byDate.get(dateStr) || [];
    const totalHours =
      Math.round(
        daySessions.reduce((acc, s) => acc + s.durationSeconds / 3600, 0) * 100
      ) / 100;

    cells.push({
      date: dateStr,
      dayOfMonth: cursor.getDate(),
      inCurrentMonth,
      isToday: dateStr === todayStr,
      isFuture: cursor.getTime() > today.getTime(),
      totalHours,
      score: hoursToScore(totalHours, maxDailyHours),
      sessions: daySessions,
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  const monthLabel = firstOfMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return { cells, monthLabel };
}
