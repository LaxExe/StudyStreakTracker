import { toLocalDateString } from "@/lib/stats";
import type { PlantGrowthPulse } from "@/lib/plantGenerator";

export interface Collection {
  id: string;
  name: string;
  color: string;
  maxDailyHours: number; // default 4 => 4 hrs = 100% shade
  createdAt: number;
}

export interface CollectionVideoSegment {
  videoUrl: string;
  localBlobKey: string;
  durationSeconds: number;
  videoDurationSeconds: number;
  sizeBytes: number;
  breakSeconds?: number;
  createdAt: number;
}

export interface CollectionSession {
  id: string;
  collectionId: string;
  date: string; // YYYY-MM-DD (local date)
  durationSeconds: number; // total real elapsed work seconds across all segments
  videoDurationSeconds: number; // total compressed time-lapse duration (~120x faster)
  videoUrl: string; // primary Vercel Blob URL (or empty if stored locally in IndexedDB)
  localBlobKey: string; // primary IndexedDB key fallback
  sizeBytes: number; // total size across all segments
  breakSeconds?: number; // total break seconds logged across pauses & long-break resumptions
  segments?: CollectionVideoSegment[]; // ordered clips when a recording is resumed/extended
  createdAt: number;
}

export function getSessionSegments(
  session: CollectionSession
): CollectionVideoSegment[] {
  if (Array.isArray(session.segments) && session.segments.length > 0) {
    return session.segments;
  }
  return [
    {
      videoUrl: session.videoUrl || "",
      localBlobKey: session.localBlobKey || "",
      durationSeconds: session.durationSeconds || 0,
      videoDurationSeconds: session.videoDurationSeconds || 1,
      sizeBytes: session.sizeBytes || 0,
      createdAt: session.createdAt || Date.now(),
    },
  ];
}

export interface CollectionPlantState {
  growth: number; // unbounded percentage (0..Infinity); +4% per day at maxDailyHours with 0 breaks
  todayGain: number; // percentage gained (or negative if shrunk from excess breaks) today
  todayBreakSeconds: number; // total break seconds logged today
  stage: "seed" | "sprout" | "growing" | "thriving" | "bloom" | "dead";
  dead: boolean;
  generation: number;
  daysLogged: number;
  loggedToday: boolean;
  shrinking: boolean;
  shrinkingFromBreaks: boolean;
  consecutiveMissed: number;
  daysUntilDeath: number; // 7 - consecutiveMissed (0 when dead)
  vitality: number; // 0..1 living health vigor
  droop: number; // 0..1 branch droop from missed days or excess breaks
  history: PlantGrowthPulse[]; // current generation's daily pulses shaping procedural branching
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

export const DAILY_TARGET_GROWTH_PCT = 4; // 100% of maxDailyHours => +4% daily growth
export const DAILY_MISS_SHRINK_PCT = 2; // each missed day shrinks the plant by 2%

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatGrowthPercent(growth: number): string {
  const rounded = round1(Math.max(0, growth));
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

/**
 * Infinite-growth, break-weighted & 7-day death lifecycle for Collections:
 * - Each day with a recorded time-lapse grows the plant proportionally to hours studied:
 *   reaching maxDailyHours (e.g. 4h) with 0 breaks grows +4%.
 * - Longer breaks reduce that day's growth smoothly: `baseGain * (1 - breakHours / studyHours)`.
 * - If total break time on a day exceeds total study time (`breakHours > studyHours`),
 *   the plant shrinks proportionally to the excess break time (up to -4%/day).
 * - There is no 100% ceiling: consistent study grows the plant infinitely taller.
 * - Missing 1..6 consecutive days shrinks the plant (-2%/day, floor 0.1%).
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
      todayGain: 0,
      todayBreakSeconds: 0,
      stage: "seed",
      dead: false,
      generation: 1,
      daysLogged: 0,
      loggedToday: false,
      shrinking: false,
      shrinkingFromBreaks: false,
      consecutiveMissed: 0,
      daysUntilDeath: 7,
      vitality: 0.7,
      droop: 0,
      history: [],
    };
  }

  const maxH = Math.max(0.5, maxDailyHours || 4);
  const byDateStudy = new Map<string, number>();
  const byDateBreak = new Map<string, number>();
  for (const s of sessions) {
    byDateStudy.set(
      s.date,
      (byDateStudy.get(s.date) || 0) + s.durationSeconds / 3600
    );
    byDateBreak.set(
      s.date,
      (byDateBreak.get(s.date) || 0) + (s.breakSeconds || 0) / 3600
    );
  }

  const sortedDates = Array.from(byDateStudy.keys()).sort();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);

  const firstDate = new Date(`${sortedDates[0]}T00:00:00`);

  let growth = 0;
  let todayGain = 0;
  let dead = false;
  let generation = 1;
  let daysLogged = 0;
  let consecutiveMissed = 0;
  let currentStreak = 0;
  let hasStarted = false;
  let history: PlantGrowthPulse[] = [];

  const cursor = new Date(firstDate);
  while (cursor.getTime() <= today.getTime()) {
    const ds = toLocalDateString(cursor);
    const studyHours = byDateStudy.get(ds) || 0;
    const breakHours = byDateBreak.get(ds) || 0;

    if (studyHours > 0) {
      const baseGain = (studyHours / maxH) * DAILY_TARGET_GROWTH_PCT;
      let delta: number;
      let focus: number;

      if (breakHours <= 0) {
        delta = Math.max(0.1, round1(baseGain));
        focus = 1;
      } else if (breakHours <= studyHours) {
        const efficiency = 1 - breakHours / studyHours;
        delta = round1(baseGain * efficiency);
        focus = efficiency;
      } else {
        const excessHours = breakHours - studyHours;
        const shrink = Math.max(
          0.2,
          Math.min(
            DAILY_TARGET_GROWTH_PCT,
            round1((excessHours / maxH) * DAILY_TARGET_GROWTH_PCT)
          )
        );
        delta = -shrink;
        focus = 0;
      }

      const pulse: PlantGrowthPulse = {
        intensity: Math.max(0.1, Math.min(1.5, studyHours / maxH)),
        focus,
        shrunk: delta < 0,
      };

      if (!hasStarted) {
        hasStarted = true;
        growth = Math.max(0.1, round1(delta));
        daysLogged = 1;
        currentStreak = 1;
        consecutiveMissed = 0;
        dead = false;
        history = [pulse];
      } else if (dead) {
        dead = false;
        generation += 1;
        growth = Math.max(0.1, round1(delta));
        daysLogged = 1;
        currentStreak = 1;
        consecutiveMissed = 0;
        history = [pulse];
      } else {
        growth = Math.max(0.1, round1(growth + delta));
        daysLogged += 1;
        currentStreak += 1;
        consecutiveMissed = 0;
        history.push(pulse);
      }
      if (ds === todayStr) {
        todayGain = delta;
      }
    } else if (hasStarted && ds !== todayStr && !dead) {
      consecutiveMissed += 1;
      currentStreak = 0;
      if (consecutiveMissed >= 7) {
        dead = true;
        growth = 0;
        history = [];
      } else {
        growth = Math.max(0.1, round1(growth - DAILY_MISS_SHRINK_PCT));
      }
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  const loggedToday = (byDateStudy.get(todayStr) || 0) > 0;
  const todayBreakSeconds = Math.round((byDateBreak.get(todayStr) || 0) * 3600);
  const shrinkingFromBreaks = !dead && loggedToday && todayGain < 0;

  const recentPulses = history.slice(-5);
  const avgRecentFocus =
    recentPulses.length > 0
      ? recentPulses.reduce((acc, p) => acc + p.focus, 0) / recentPulses.length
      : 0.7;
  const streakBoost = Math.min(0.25, currentStreak * 0.04);
  const vitality = dead
    ? 0
    : Math.max(
        0.1,
        Math.min(1, avgRecentFocus * 0.78 + streakBoost - consecutiveMissed * 0.1)
      );
  const droop = dead
    ? 1
    : shrinkingFromBreaks
    ? Math.min(0.85, 0.38 + Math.abs(todayGain) * 0.12)
    : !loggedToday && consecutiveMissed > 0
    ? Math.min(0.85, consecutiveMissed * 0.14)
    : 0;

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
    todayGain,
    todayBreakSeconds,
    stage,
    dead,
    generation,
    daysLogged,
    loggedToday,
    shrinking: (!dead && !loggedToday && consecutiveMissed > 0) || shrinkingFromBreaks,
    shrinkingFromBreaks,
    consecutiveMissed,
    daysUntilDeath: dead ? 0 : Math.max(0, 7 - consecutiveMissed),
    vitality,
    droop,
    history,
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
