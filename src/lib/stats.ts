import { ActivityLog } from "@/types/tracker";
import type { PlantGrowthPulse } from "@/lib/plantGenerator";

export interface DaySummary {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  count: number;
  avgWeight: number; // 0 if empty, else exact average of day's logs (1..10)
  logs: ActivityLog[];
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  loggedToday: boolean;
  todayAvgWeight: number;
  todayCount: number;
  activeDaysThisMonth: number;
  weekDays: {
    date: string;
    label: string;
    completed: boolean;
    avgWeight: number;
    isToday: boolean;
  }[];
}

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function computeDayAverage(dayLogs: ActivityLog[]): number {
  if (dayLogs.length === 0) return 0;
  const sum = dayLogs.reduce((acc, l) => acc + (l.weight || 5), 0);
  return Math.round((sum / dayLogs.length) * 10) / 10;
}

export function buildMonthGrid(
  logs: ActivityLog[],
  year: number,
  monthIndex: number // 0-11
): {
  cells: DaySummary[];
  monthLabel: string;
  monthTotalLogs: number;
  monthActiveDays: number;
} {
  const byDate = new Map<string, ActivityLog[]>();
  for (const log of logs) {
    const list = byDate.get(log.date);
    if (list) list.push(log);
    else byDate.set(log.date, [log]);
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

  const cells: DaySummary[] = [];
  let monthTotalLogs = 0;
  let monthActiveDays = 0;

  const cursor = new Date(gridStart);
  while (cursor.getTime() <= gridEnd.getTime()) {
    const dateStr = toLocalDateString(cursor);
    const inCurrentMonth =
      cursor.getFullYear() === year && cursor.getMonth() === monthIndex;
    const dayLogs = byDate.get(dateStr) || [];
    const count = dayLogs.length;
    const avgWeight = computeDayAverage(dayLogs);

    if (inCurrentMonth && count > 0) {
      monthTotalLogs += count;
      monthActiveDays += 1;
    }

    cells.push({
      date: dateStr,
      dayOfMonth: cursor.getDate(),
      inCurrentMonth,
      isToday: dateStr === todayStr,
      isFuture: cursor.getTime() > today.getTime(),
      count,
      avgWeight,
      logs: dayLogs,
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  const monthLabel = firstOfMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return { cells, monthLabel, monthTotalLogs, monthActiveDays };
}

export function buildYearWeeks(
  logs: ActivityLog[],
  weeksCount = 52
): {
  weeks: DaySummary[][];
  monthLabels: { label: string; weekIndex: number }[];
} {
  const byDate = new Map<string, ActivityLog[]>();
  for (const log of logs) {
    const list = byDate.get(log.date);
    if (list) list.push(log);
    else byDate.set(log.date, [log]);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);

  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));

  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - weeksCount * 7 + 1);

  const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const weeks: DaySummary[][] = [];
  const monthLabels: { label: string; weekIndex: number }[] = [];
  let lastMonth = -1;

  const cursor = new Date(startDate);
  for (let w = 0; w < weeksCount; w++) {
    const week: DaySummary[] = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = toLocalDateString(cursor);
      if (d === 0 && cursor.getMonth() !== lastMonth) {
        lastMonth = cursor.getMonth();
        monthLabels.push({ label: MONTHS[lastMonth], weekIndex: w });
      }
      const dayLogs = byDate.get(dateStr) || [];
      week.push({
        date: dateStr,
        dayOfMonth: cursor.getDate(),
        inCurrentMonth: true,
        isToday: dateStr === todayStr,
        isFuture: cursor.getTime() > today.getTime(),
        count: dayLogs.length,
        avgWeight: computeDayAverage(dayLogs),
        logs: dayLogs,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }

  return { weeks, monthLabels };
}

export function computeStreakStats(logs: ActivityLog[]): StreakStats {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);

  const byDate = new Map<string, ActivityLog[]>();
  const activeMonthSet = new Set<string>();
  const thisMonthPrefix = todayStr.slice(0, 7);

  for (const l of logs) {
    const list = byDate.get(l.date);
    if (list) list.push(l);
    else byDate.set(l.date, [l]);
    if (l.date.startsWith(thisMonthPrefix)) activeMonthSet.add(l.date);
  }

  const todayLogs = byDate.get(todayStr) || [];
  const todayAvgWeight = computeDayAverage(todayLogs);
  const sortedDates = Array.from(byDate.keys()).sort();

  let longestStreak = sortedDates.length > 0 ? 1 : 0;
  let run = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(`${sortedDates[i - 1]}T00:00:00`);
    const curr = new Date(`${sortedDates[i]}T00:00:00`);
    const diff = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else if (diff > 1) {
      run = 1;
    }
  }

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toLocalDateString(yesterday);

  let currentStreak = 0;
  let cursor: Date | null = null;
  if (byDate.has(todayStr)) cursor = new Date(today);
  else if (byDate.has(yesterdayStr)) cursor = new Date(yesterday);

  while (cursor && byDate.has(toLocalDateString(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const SHORT_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const weekDays = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    const ds = toLocalDateString(d);
    const dayLogs = byDate.get(ds) || [];
    weekDays.push({
      date: ds,
      label: SHORT_DAYS[d.getDay()],
      completed: dayLogs.length > 0,
      avgWeight: computeDayAverage(dayLogs),
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    longestStreak,
    loggedToday: todayLogs.length > 0,
    todayAvgWeight,
    todayCount: todayLogs.length,
    activeDaysThisMonth: activeMonthSet.size,
    weekDays,
  };
}

export interface PlantState {
  growth: number; // unbounded (0..Infinity); proportional to daily avg weight (+0.4..+4%/day)
  stage: "seed" | "sprout" | "growing" | "thriving" | "bloom" | "dead";
  dead: boolean;
  generation: number; // increments when regrowing a new plant after death
  daysAlive: number;
  loggedToday: boolean;
  shrinking: boolean;
  consecutiveMissed: number;
  daysUntilDeath: number; // 4 - consecutiveMissed (0 when dead)
  vitality: number; // 0..1 living health vigor
  droop: number; // 0..1 branch droop from missed days
  history: PlantGrowthPulse[]; // current generation's daily pulses shaping procedural branching
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Computes an Overview plant's live lifecycle from its category's daily logs:
 * - Each logged day grows the plant gradually and proportionally to day avg weight (+0.4%..+4%/day),
 *   with no 100% cap so consistent habits grow infinitely taller.
 * - Missing 1..3 consecutive days shrinks it (-2%/day, floor 0.1%).
 * - Missing 4 consecutive days kills the plant (dead = true, growth = 0).
 * - Logging again after a plant dies plants a brand-new unique seed (generation + 1).
 * - Today is never counted as missed before the day ends.
 */
export function computePlantState(categoryLogs: ActivityLog[]): PlantState {
  if (categoryLogs.length === 0) {
    return {
      growth: 0,
      stage: "seed",
      dead: false,
      generation: 1,
      daysAlive: 0,
      loggedToday: false,
      shrinking: false,
      consecutiveMissed: 0,
      daysUntilDeath: 4,
      vitality: 0.7,
      droop: 0,
      history: [],
    };
  }

  const byDate = new Map<string, ActivityLog[]>();
  for (const log of categoryLogs) {
    const list = byDate.get(log.date);
    if (list) list.push(log);
    else byDate.set(log.date, [log]);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);

  const firstDate = new Date(`${sortedDates[0]}T00:00:00`);

  let growth = 0;
  let dead = false;
  let generation = 1;
  let daysAlive = 0;
  let consecutiveMissed = 0;
  let currentStreak = 0;
  let hasStarted = false;
  let history: PlantGrowthPulse[] = [];

  const cursor = new Date(firstDate);
  while (cursor.getTime() <= today.getTime()) {
    const ds = toLocalDateString(cursor);
    const dayLogs = byDate.get(ds);

    if (dayLogs && dayLogs.length > 0) {
      const avg = computeDayAverage(dayLogs); // 1..10
      const gain = Math.max(0.4, round1((avg / 10) * 4));
      const pulse: PlantGrowthPulse = {
        intensity: Math.max(0.2, Math.min(1.4, avg / 8)),
        focus: Math.max(0.45, Math.min(1, 0.45 + (avg / 10) * 0.55)),
        shrunk: false,
      };
      if (!hasStarted) {
        hasStarted = true;
        growth = gain;
        daysAlive = 1;
        currentStreak = 1;
        consecutiveMissed = 0;
        dead = false;
        history = [pulse];
      } else if (dead) {
        dead = false;
        generation += 1;
        growth = gain;
        daysAlive = 1;
        currentStreak = 1;
        consecutiveMissed = 0;
        history = [pulse];
      } else {
        growth = round1(growth + gain);
        daysAlive += 1;
        currentStreak += 1;
        consecutiveMissed = 0;
        history.push(pulse);
      }
    } else if (hasStarted && ds !== todayStr && !dead) {
      consecutiveMissed += 1;
      currentStreak = 0;
      if (consecutiveMissed >= 4) {
        dead = true;
        growth = 0;
        history = [];
      } else {
        growth = Math.max(0.1, round1(growth - 2));
      }
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  const loggedToday = byDate.has(todayStr);
  const vitality = dead
    ? 0
    : Math.max(
        0.15,
        Math.min(1, 0.68 + Math.min(0.32, currentStreak * 0.05) - consecutiveMissed * 0.16)
      );
  const droop = dead
    ? 1
    : !loggedToday && consecutiveMissed > 0
    ? Math.min(0.85, consecutiveMissed * 0.24)
    : 0;

  const stage: PlantState["stage"] = dead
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
    daysAlive,
    loggedToday,
    shrinking: !dead && !loggedToday && consecutiveMissed > 0,
    consecutiveMissed,
    daysUntilDeath: dead ? 0 : Math.max(0, 4 - consecutiveMissed),
    vitality,
    droop,
    history,
  };
}

export function formatDateHeading(dateStr: string): string {
  const todayStr = toLocalDateString(new Date());
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterdayStr = toLocalDateString(y);

  const d = new Date(`${dateStr}T00:00:00`);
  const formatted = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (dateStr === todayStr) return `Today · ${formatted}`;
  if (dateStr === yesterdayStr) return `Yesterday · ${formatted}`;
  return formatted;
}
