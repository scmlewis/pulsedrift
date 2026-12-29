import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimerEngine } from '../timerEngine';

describe('TimerEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down accurately using wall-clock timestamps without drift', () => {
    const engine = new TimerEngine();
    engine.configure(10, 0);

    const onTick = vi.fn();
    const onComplete = vi.fn();

    engine.start({ onTick, onComplete }, false);

    vi.advanceTimersByTime(4000);
    expect(engine.getRemainingSeconds()).toBe(6);

    // Simulate a backgrounded tab jump of 6 seconds
    vi.advanceTimersByTime(6200);
    expect(onComplete).toHaveBeenCalledWith(10);
    expect(engine.getIsRunning()).toBe(false);
  });

  it('preserves remaining time across pause and resume', () => {
    const engine = new TimerEngine();
    engine.configure(20, 0);

    const onTick = vi.fn();
    const onComplete = vi.fn();

    engine.start({ onTick, onComplete }, false);
    vi.advanceTimersByTime(5000);
    engine.pause();

    expect(engine.getRemainingSeconds()).toBe(15);

    // Time passes while paused
    vi.advanceTimersByTime(30000);
    expect(engine.getRemainingSeconds()).toBe(15);

    // Resume and complete
    engine.start({ onTick, onComplete }, false);
    vi.advanceTimersByTime(15200);
    expect(onComplete).toHaveBeenCalledWith(20);
  });

  it('fires interval bells once per interval bucket', () => {
    const engine = new TimerEngine();
    engine.configure(180, 1); // 3 min, bell every 1 min

    const onTick = vi.fn();
    const onIntervalBell = vi.fn();
    const onComplete = vi.fn();

    engine.start({ onTick, onIntervalBell, onComplete }, false);
    vi.advanceTimersByTime(61_000);
    expect(onIntervalBell).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_000);
    expect(onIntervalBell).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(60_000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onIntervalBell).toHaveBeenCalledTimes(2); // Does not double-fire at completion
  });
});
