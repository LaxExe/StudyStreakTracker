import { ActivityLog } from "@/types/tracker";

export type IntensityLevel = 0 | 1 | 2 | 3 | 4;

export interface DaySummary {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  count: number;
  avgWeight: number;
  level: IntensityLevel;
  logs: ActivityLog[];
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  loggedToday: boolean;
  todayLevel: IntensityLevel;
  todayCount: number;
  activeDaysThisMonth: number;
  weekDays: {
    date: string;
    label: string;
    completed: boolean;
    level: IntensityLevel;
    isToday: boolean;
  }[];
}

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Computes proportional GitHub shade level (0..4) from the day's weighted logs.
 * - Single 1/10..3/10 => Level 1 (lightest green)
 * - 4/10..6/10        => Level 2 (medium-light green)
 * - 7/10..8/10        => Level 3 (rich green)
 * - 9/10..10/10       => Level 4 (deepest green)
 * Multiple logs add a small volume boost (up to +1.5) so a full day of solid work reaches Level 4.
 */
export function getLevelForLogs(dayLogs: ActivityLog[]): IntensityLevel {
  if (dayLogs.length === 0) return 0;
  const avg =
    dayLogs.reduce((sum, l) => sum + (l.weight || 5), 0) / dayLogs.length;
  const volumeBonus = Math.min(1.5, (dayLogs.length - 1) * 0.5);
  const score = avg + volumeBonus;
  if (score <= 3.2) return 1;
  if (score <= 6.2) return 2;
  if (score <= 8.4) return 3;
  return 4;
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
    const avgWeight =
      count > 0
        ? Math.round(
            (dayLogs.reduce((s, l) => s + (l.weight || 5), 0) / count) * 10
          ) / 10
        : 0;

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
      level: getLevelForLogs(dayLogs),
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
      const count = dayLogs.length;
      const avgWeight =
        count > 0
          ? Math.round(
              (dayLogs.reduce((s, l) => s + (l.weight || 5), 0) / count) * 10
            ) / 10
          : 0;
      week.push({
        date: dateStr,
        dayOfMonth: cursor.getDate(),
        inCurrentMonth: true,
        isToday: dateStr === todayStr,
        isFuture: cursor.getTime() > today.getTime(),
        count,
        avgWeight,
        level: getLevelForLogs(dayLogs),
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
  const todayLevel = getLevelForLogs(todayLogs);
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
      level: getLevelForLogs(dayLogs),
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    longestStreak,
    loggedToday: todayLogs.length > 0,
    todayLevel,
    todayCount: todayLogs.length,
    activeDaysThisMonth: activeMonthSet.size,
    weekDays,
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
    year: "numeric",
  });

  if (dateStr === todayStr) return `Today · ${formatted}`;
  if (dateStr === yesterdayStr) return `Yesterday · ${formatted}`;
  return formatted;
}
