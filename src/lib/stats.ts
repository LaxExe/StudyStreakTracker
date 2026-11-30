import { ActivityLog } from "@/types/tracker";

export interface DaySummary {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  logs: ActivityLog[];
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  loggedToday: boolean;
  todayCount: number;
  activeDaysThisMonth: number;
  weekDays: {
    date: string;
    label: string;
    completed: boolean;
    isToday: boolean;
  }[];
}

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLevelForCount(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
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

  // Start grid on Sunday of the week containing the 1st
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(gridStart.getDate() - gridStart.getDay());

  // End grid on Saturday of the week containing the last day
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
      level: getLevelForCount(count),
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
        level: getLevelForCount(dayLogs.length),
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

  const dateSet = new Set<string>();
  let todayCount = 0;
  const activeMonthSet = new Set<string>();
  const thisMonthPrefix = todayStr.slice(0, 7);

  for (const l of logs) {
    dateSet.add(l.date);
    if (l.date === todayStr) todayCount += 1;
    if (l.date.startsWith(thisMonthPrefix)) activeMonthSet.add(l.date);
  }

  const sortedDates = Array.from(dateSet).sort();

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
  if (dateSet.has(todayStr)) cursor = new Date(today);
  else if (dateSet.has(yesterdayStr)) cursor = new Date(yesterday);

  while (cursor && dateSet.has(toLocalDateString(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Last 7 days (ending today) for Duolingo-style weekly streak pills
  const SHORT_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const weekDays = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    const ds = toLocalDateString(d);
    weekDays.push({
      date: ds,
      label: SHORT_DAYS[d.getDay()],
      completed: dateSet.has(ds),
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    longestStreak,
    loggedToday: todayCount > 0,
    todayCount,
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
