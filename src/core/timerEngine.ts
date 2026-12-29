/**
 * Drift-free meditation timer engine using wall-clock timestamps (Date.now()).
 * Resists background tab throttling and integrates Screen Wake Lock + Media Session.
 */

export interface TimerCallbacks {
  onTick: (remainingSeconds: number, elapsedSeconds: number) => void;
  onIntervalBell?: (elapsedSeconds: number) => void;
  onComplete: (completedDurationSeconds: number) => void;
}

export class TimerEngine {
  private totalSeconds = 600;
  private remainingMs = 600_000;
  private endTimestampMs: number | null = null;
  private tickId: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;
  private intervalBellMinutes = 0;
  private lastBellBucket = 0;
  private callbacks: TimerCallbacks | null = null;
  private wakeLockSentinel: { release: () => Promise<void> } | null = null;

  public configure(totalSeconds: number, intervalBellMinutes = 0): void {
    this.stopTick();
    this.totalSeconds = Math.max(1, Math.floor(totalSeconds));
    this.remainingMs = this.totalSeconds * 1000;
    this.intervalBellMinutes = Math.max(0, intervalBellMinutes);
    this.lastBellBucket = 0;
    this.isRunning = false;
    this.endTimestampMs = null;
  }

  public setIntervalBell(minutes: number): void {
    this.intervalBellMinutes = Math.max(0, minutes);
  }

  public start(callbacks: TimerCallbacks, enableWakeLock = true): void {
    if (this.isRunning) return;
    if (this.remainingMs <= 0) {
      this.remainingMs = this.totalSeconds * 1000;
      this.lastBellBucket = 0;
    }

    this.callbacks = callbacks;
    this.isRunning = true;
    this.endTimestampMs = Date.now() + this.remainingMs;

    if (enableWakeLock) {
      void this.acquireWakeLock();
    }

    this.tickId = setInterval(() => this.tick(), 250);
  }

  public pause(): void {
    if (!this.isRunning) return;
    if (this.endTimestampMs !== null) {
      this.remainingMs = Math.max(0, this.endTimestampMs - Date.now());
    }
    this.isRunning = false;
    this.endTimestampMs = null;
    this.stopTick();
    void this.releaseWakeLock();
  }

  public reset(newDurationSeconds?: number): void {
    this.pause();
    if (typeof newDurationSeconds === 'number') {
      this.totalSeconds = Math.max(1, Math.floor(newDurationSeconds));
    }
    this.remainingMs = this.totalSeconds * 1000;
    this.lastBellBucket = 0;
  }

  public getRemainingSeconds(): number {
    if (this.isRunning && this.endTimestampMs !== null) {
      return Math.max(0, Math.ceil((this.endTimestampMs - Date.now()) / 1000));
    }
    return Math.max(0, Math.ceil(this.remainingMs / 1000));
  }

  public getTotalSeconds(): number {
    return this.totalSeconds;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  private tick(): void {
    if (!this.isRunning || this.endTimestampMs === null) return;

    const now = Date.now();
    this.remainingMs = Math.max(0, this.endTimestampMs - now);
    const remainingSeconds = Math.ceil(this.remainingMs / 1000);
    const elapsedSeconds = Math.max(0, this.totalSeconds - remainingSeconds);

    if (this.remainingMs <= 0) {
      this.isRunning = false;
      this.endTimestampMs = null;
      this.stopTick();
      void this.releaseWakeLock();
      this.callbacks?.onTick(0, this.totalSeconds);
      this.callbacks?.onComplete(this.totalSeconds);
      return;
    }

    // Check interval bell using bucket comparison so throttled tabs never miss a bell
    if (this.intervalBellMinutes > 0 && elapsedSeconds > 0 && remainingSeconds > 0) {
      const intervalSec = this.intervalBellMinutes * 60;
      const currentBucket = Math.floor(elapsedSeconds / intervalSec);
      if (currentBucket > this.lastBellBucket) {
        this.lastBellBucket = currentBucket;
        this.callbacks?.onIntervalBell?.(elapsedSeconds);
      }
    }

    this.callbacks?.onTick(remainingSeconds, elapsedSeconds);
  }

  private stopTick(): void {
    if (this.tickId !== null) {
      clearInterval(this.tickId);
      this.tickId = null;
    }
  }

  private async acquireWakeLock(): Promise<void> {
    if (typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return;
    try {
      this.wakeLockSentinel = await nav.wakeLock.request('screen');
    } catch {
      // Wake lock can fail if tab is hidden or unsupported
    }
  }

  private async releaseWakeLock(): Promise<void> {
    if (!this.wakeLockSentinel) return;
    try {
      await this.wakeLockSentinel.release();
    } catch {
      // ignore
    }
    this.wakeLockSentinel = null;
  }
}

export const timerEngine = new TimerEngine();
