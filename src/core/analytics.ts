import type { AchievementDefinition, SessionRecord } from '../types';
import { ACHIEVEMENTS } from './constants';

export interface HeatmapDay {
  dateKey: string;
  date: Date;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WeeklyBar {
  dateKey: string;
  dayLabel: string;
  minutes: number;
}

export interface WeeklyAnalytics {
  totalMinutes: number;
  averageMinutes: number;
  bestDayLabel: string;
  bars: WeeklyBar[];
  hasData: boolean;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayMinutes(sessions: SessionRecord[], now: Date = new Date()): number {
  const todayKey = toLocalDateKey(now);
  const seconds = sessions
    .filter((s) => toLocalDateKey(new Date(s.date)) === todayKey)
    .reduce((sum, s) => sum + s.duration, 0);
  return Math.floor(seconds / 60);
}

export function getTotalMinutes(sessions: SessionRecord[]): number {
  return Math.floor(sessions.reduce((sum, s) => sum + s.duration, 0) / 60);
}

export function calculateStreak(sessions: SessionRecord[], now: Date = new Date()): number {
  if (sessions.length === 0) return 0;

  const sessionDays = new Set(sessions.map((s) => toLocalDateKey(new Date(s.date))));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Allow streak to continue if user hasn't meditated yet today but meditated yesterday
  if (!sessionDays.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!sessionDays.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (sessionDays.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function buildCalendarHeatmap(
  sessions: SessionRecord[],
  daysToShow = 84,
  now: Date = new Date()
): HeatmapDay[] {
  const minutesByDay = new Map<string, number>();
  for (const s of sessions) {
    const key = toLocalDateKey(new Date(s.date));
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + s.duration / 60);
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days: HeatmapDay[] = [];

  for (let i = daysToShow - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateKey = toLocalDateKey(date);
    const mins = Math.round(minutesByDay.get(dateKey) ?? 0);

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (mins >= 30) level = 4;
    else if (mins >= 20) level = 3;
    else if (mins >= 10) level = 2;
    else if (mins >= 1) level = 1;

    days.push({ dateKey, date, minutes: mins, level });
  }

  return days;
}

export function buildWeeklyAnalytics(
  sessions: SessionRecord[],
  now: Date = new Date()
): WeeklyAnalytics {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const minutesByDay = new Map<string, number>();
  const recentSessions: SessionRecord[] = [];

  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6);

  for (const s of sessions) {
    const d = new Date(s.date);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (dayStart >= sevenDaysAgo && dayStart <= today) {
      const key = toLocalDateKey(dayStart);
      minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + s.duration / 60);
      recentSessions.push(s);
    }
  }

  const bars: WeeklyBar[] = [];
  let bestDayLabel = '—';
  let bestDayMins = 0;

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateKey = toLocalDateKey(d);
    const mins = Math.round(minutesByDay.get(dateKey) ?? 0);
    const dayLabel = dayNames[d.getDay()];
    bars.push({ dateKey, dayLabel, minutes: mins });
    if (mins > bestDayMins) {
      bestDayMins = mins;
      bestDayLabel = dayLabel;
    }
  }

  const totalMinutes = Math.round(
    recentSessions.reduce((sum, s) => sum + s.duration, 0) / 60
  );
  const averageMinutes =
    recentSessions.length > 0 ? Math.round(totalMinutes / recentSessions.length) : 0;

  return {
    totalMinutes,
    averageMinutes,
    bestDayLabel,
    bars,
    hasData: sessions.length > 0
  };
}

export function evaluateNewAchievements(
  sessions: SessionRecord[],
  unlockedIds: string[],
  latestSession?: SessionRecord,
  now: Date = new Date()
): AchievementDefinition[] {
  const unlocked = new Set(unlockedIds);
  const totalSessions = sessions.length;
  const totalMinutes = getTotalMinutes(sessions);
  const streak = calculateStreak(sessions, now);

  const checks: Record<string, boolean> = {
    first_session: totalSessions >= 1,
    sessions_5: totalSessions >= 5,
    sessions_10: totalSessions >= 10,
    sessions_25: totalSessions >= 25,
    sessions_50: totalSessions >= 50,
    sessions_100: totalSessions >= 100,
    minutes_60: totalMinutes >= 60,
    minutes_300: totalMinutes >= 300,
    minutes_600: totalMinutes >= 600,
    streak_3: streak >= 3,
    streak_7: streak >= 7,
    streak_30: streak >= 30,
    long_session: Boolean(latestSession && latestSession.duration >= 1800)
  };

  return ACHIEVEMENTS.filter((def) => checks[def.id] && !unlocked.has(def.id));
}
