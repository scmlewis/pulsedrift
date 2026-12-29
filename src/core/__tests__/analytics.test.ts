import { describe, expect, it } from 'vitest';
import {
  buildCalendarHeatmap,
  buildWeeklyAnalytics,
  calculateStreak,
  evaluateNewAchievements
} from '../analytics';
import type { SessionRecord } from '../../types';

describe('Analytics & Achievements', () => {
  const now = new Date('2026-05-10T12:00:00');

  const sessions: SessionRecord[] = [
    { id: '1', date: '2026-05-10T08:00:00', duration: 1800, completed: true }, // 30m today
    { id: '2', date: '2026-05-09T08:00:00', duration: 900, completed: true }, // 15m yesterday
    { id: '3', date: '2026-05-08T08:00:00', duration: 600, completed: true } // 10m 2 days ago
  ];

  it('calculates consecutive day streaks accurately', () => {
    expect(calculateStreak(sessions, now)).toBe(3);
    expect(calculateStreak([], now)).toBe(0);
  });

  it('builds 84-day heatmap with expected intensity levels', () => {
    const heatmap = buildCalendarHeatmap(sessions, 84, now);
    expect(heatmap).toHaveLength(84);
    const todayCell = heatmap[heatmap.length - 1];
    expect(todayCell.minutes).toBe(30);
    expect(todayCell.level).toBe(4);
  });

  it('computes 7-day weekly insights', () => {
    const weekly = buildWeeklyAnalytics(sessions, now);
    expect(weekly.hasData).toBe(true);
    expect(weekly.totalMinutes).toBe(55);
    expect(weekly.bars).toHaveLength(7);
  });

  it('unlocks milestone achievements once', () => {
    const unlocked = evaluateNewAchievements(sessions, [], sessions[0], now);
    const ids = unlocked.map((a) => a.id);
    expect(ids).toContain('first_session');
    expect(ids).toContain('streak_3');
    expect(ids).toContain('long_session');

    // Should not re-unlock already earned IDs
    const secondCheck = evaluateNewAchievements(sessions, ids, sessions[0], now);
    expect(secondCheck).toHaveLength(0);
  });
});
