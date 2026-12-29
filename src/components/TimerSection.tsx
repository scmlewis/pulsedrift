import { useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles, Wind } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatDurationClock, TIMER_CONFIG } from '../core/constants';

export function TimerSection() {
  const duration = useAppStore((s) => s.duration);
  const remaining = useAppStore((s) => s.remaining);
  const isRunning = useAppStore((s) => s.isRunning);
  const isPaused = useAppStore((s) => s.isPaused);
  const focusMode = useAppStore((s) => s.focusMode);
  const intention = useAppStore((s) => s.data.intention);
  const toggleTimer = useAppStore((s) => s.toggleTimer);
  const resetTimer = useAppStore((s) => s.resetTimer);
  const setDuration = useAppStore((s) => s.setDuration);
  const setActiveModal = useAppStore((s) => s.setActiveModal);

  const [showCustom, setShowCustom] = useState(false);
  const [customMin, setCustomMin] = useState('10');
  const [customSec, setCustomSec] = useState('0');

  const radius = TIMER_CONFIG.PROGRESS_RADIUS;
  const circumference = 2 * Math.PI * radius;
  const progress = duration > 0 ? remaining / duration : 1;
  const dashOffset = circumference * (1 - progress);

  const ringColor =
    progress < 0.25
      ? 'var(--accent-lotus)'
      : progress < 0.5
        ? 'var(--accent-warm)'
        : 'var(--accent-zen)';

  const statusLabel = isRunning ? 'Meditating' : isPaused ? 'Paused' : 'Ready';

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(customMin, 10) || 0;
    const secs = parseInt(customSec, 10) || 0;
    const total = mins * 60 + secs;
    if (total >= TIMER_CONFIG.MIN_SECONDS && total <= TIMER_CONFIG.MAX_SECONDS) {
      setDuration(total);
      setShowCustom(false);
    }
  };

  return (
    <main className="flex flex-1 flex-col items-center justify-center py-6 px-4">
      {/* Sculpted Liquid Glass Timer Orb */}
      <div className="liquid-orb relative flex items-center justify-center w-68 h-68 sm:w-80 sm:h-80 lg:w-96 lg:h-96 p-3">
        <svg
          className="h-full w-full -rotate-90"
          viewBox="0 0 200 200"
          aria-hidden="true"
          style={{ filter: `drop-shadow(0 0 12px color-mix(in oklab, ${ringColor} 40%, transparent))` }}
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="var(--border-color)"
            strokeWidth="4.5"
          />
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 250ms linear, stroke 500ms ease' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            data-testid="timer-display"
            aria-live="off"
            className="text-5xl sm:text-6xl lg:text-7xl font-light tracking-tight tabular-nums"
          >
            {formatDurationClock(remaining)}
          </span>
          <span
            aria-live="polite"
            className="mt-2.5 rounded-full px-3 py-0.5 text-[11px] uppercase tracking-[0.22em] font-semibold"
            style={{
              background: 'var(--glass-bg-subtle)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)'
            }}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Liquid Glass Floating Controls */}
      <div className="mt-8 flex items-center gap-5">
        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset timer"
          title="Reset (R)"
          className="liquid-pill flex h-13 w-13 items-center justify-center rounded-full cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <RotateCcw className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={toggleTimer}
          aria-label={isRunning ? 'Pause meditation' : 'Start meditation'}
          title={isRunning ? 'Pause (Space)' : 'Start (Space)'}
          className="liquid-btn-primary flex h-18 w-18 items-center justify-center rounded-full cursor-pointer"
        >
          {isRunning ? (
            <Pause className="h-7 w-7 fill-current" />
          ) : (
            <Play className="h-7 w-7 fill-current translate-x-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('breathing')}
          aria-label="Open breathing guide"
          title="Breathing Guide"
          className="liquid-pill flex h-13 w-13 items-center justify-center rounded-full cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Wind className="h-5 w-5" />
        </button>
      </div>

      {/* Single-Source Liquid Glass Segmented Preset Bar */}
      {!focusMode && (
        <div className="mt-8 w-full max-w-md flex flex-col items-center">
          <div className="liquid-pill inline-flex flex-wrap items-center justify-center gap-1 rounded-full p-1.5">
            {TIMER_CONFIG.PRESET_MINUTES.map((mins) => {
              const active = !showCustom && duration === mins * 60;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    setDuration(mins * 60);
                    setShowCustom(false);
                  }}
                  className="rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer"
                  style={{
                    background: active
                      ? 'color-mix(in oklab, var(--accent-primary) 88%, white 12%)'
                      : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-primary)',
                    boxShadow: active
                      ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 4px 14px color-mix(in oklab, var(--accent-primary) 42%, transparent)'
                      : 'none'
                  }}
                >
                  {mins} min
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              className="rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer"
              style={{
                background: showCustom ? 'var(--accent-lotus)' : 'transparent',
                color: showCustom ? '#0d1117' : 'var(--text-primary)'
              }}
            >
              Custom
            </button>
          </div>

          {showCustom && (
            <form
              onSubmit={handleApplyCustom}
              className="liquid-glass mt-3 flex items-center justify-center gap-2 rounded-full px-4 py-2"
            >
              <input
                type="number"
                min={0}
                max={999}
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value)}
                aria-label="Custom minutes"
                className="zen-input w-18 rounded-full px-3 py-1 text-center text-sm"
                placeholder="Min"
              />
              <span style={{ color: 'var(--text-muted)' }}>:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={customSec}
                onChange={(e) => setCustomSec(e.target.value)}
                aria-label="Custom seconds"
                className="zen-input w-18 rounded-full px-3 py-1 text-center text-sm"
                placeholder="Sec"
              />
              <button
                type="submit"
                className="liquid-btn-primary rounded-full px-4 py-1 text-xs font-semibold cursor-pointer"
              >
                Set
              </button>
            </form>
          )}
        </div>
      )}

      {/* Active Intention Glass Pill during meditation */}
      {isRunning && intention.trim() && (
        <div
          className="liquid-pill mt-8 flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          style={{ color: 'var(--accent-lotus)' }}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{intention}</span>
        </div>
      )}
    </main>
  );
}
