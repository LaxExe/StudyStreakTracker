import { ActivityLog } from "@/types/tracker";
import { toLocalDateString } from "@/lib/voiceParser";

export interface DaySummary {
  date: string; // YYYY-MM-DD
  totalHours: number;
  totalPoints: number;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  logs: ActivityLog[];
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  totalHours: number;
  totalPoints: number;
  activeDays: number;
  totalLogs: number;
}

function getIntensityLevel(hours: number): 0 | 1 | 2 | 3 | 4 {
  if (hours <= 0) return 0;
  if (hours < 1) return 1;
  if (hours < 2.5) return 2;
  if (hours < 4.5) return 3;
  return 4;
}

export function buildContributionWeeks(
  logs: ActivityLog[],
  weeksCount = 52
): {
  weeks: DaySummary[][];
  monthLabels: { label: string; weekIndex: number }[];
  dayMap: Map<string, DaySummary>;
} {
  const dayMap = new Map<string, DaySummary>();

  for (const log of logs) {
    const existing = dayMap.get(log.date);
    if (existing) {
      existing.totalHours =
        Math.round((existing.totalHours + log.durationHours) * 100) / 100;
      existing.totalPoints =
        Math.round((existing.totalPoints + log.points) * 100) / 100;
      existing.count += 1;
      existing.logs.push(log);
      existing.level = getIntensityLevel(existing.totalHours);
    } else {
      dayMap.set(log.date, {
        date: log.date,
        totalHours: log.durationHours,
        totalPoints: log.points,
        count: 1,
        level: getIntensityLevel(log.durationHours),
        logs: [log],
      });
    }
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Align grid end to Saturday of the current week (just like GitHub)
  const endDate = new Date(today);
  const daysUntilSaturday = 6 - endDate.getDay();
  endDate.setDate(endDate.getDate() + daysUntilSaturday);

  const totalDays = weeksCount * 7;
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - totalDays + 1);

  const weeks: DaySummary[][] = [];
  const monthLabels: { label: string; weekIndex: number }[] = [];
  let lastMonth = -1;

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

  const cursor = new Date(startDate);
  for (let w = 0; w < weeksCount; w++) {
    const week: DaySummary[] = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = toLocalDateString(cursor);
      const isFuture = cursor.getTime() > today.getTime();
      if (d === 0 && cursor.getMonth() !== lastMonth) {
        lastMonth = cursor.getMonth();
        monthLabels.push({ label: MONTHS[lastMonth], weekIndex: w });
      }
      const existing = dayMap.get(dateStr);
      week.push(
        existing || {
          date: dateStr,
          totalHours: 0,
          totalPoints: 0,
          count: 0,
          level: isFuture ? 0 : 0,
          logs: [],
        }
      );
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }

  return { weeks, monthLabels, dayMap };
}

export function computeStreakStats(logs: ActivityLog[]): StreakStats {
  if (logs.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalHours: 0,
      totalPoints: 0,
      activeDays: 0,
      totalLogs: 0,
    };
  }

  const dateSet = new Set<string>();
  let totalHours = 0;
  let totalPoints = 0;

  for (const l of logs) {
    dateSet.add(l.date);
    totalHours += l.durationHours;
    totalPoints += l.points;
  }

  const sortedDates = Array.from(dateSet).sort();

  // Compute longest streak
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(`${sortedDates[i - 1]}T00:00:00`);
    const curr = new Date(`${sortedDates[i]}T00:00:00`);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Compute current streak (ending today or yesterday)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toLocalDateString(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toLocalDateString(yesterday);

  let currentStreak = 0;
  let cursor: Date | null = null;
  if (dateSet.has(todayStr)) {
    cursor = new Date(today);
  } else if (dateSet.has(yesterdayStr)) {
    cursor = new Date(yesterday);
  }

  while (cursor && dateSet.has(toLocalDateString(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    currentStreak,
    longestStreak,
    totalHours: Math.round(totalHours * 100) / 100,
    totalPoints: Math.round(totalPoints * 100) / 100,
    activeDays: dateSet.size,
    totalLogs: logs.length,
  };
}

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  if (rounded === 1) return "1 hr";
  return `${rounded} hrs`;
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
