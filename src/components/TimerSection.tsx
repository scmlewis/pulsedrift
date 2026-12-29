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
      {/* Timer Ring */}
      <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96">
        <svg
          className="h-full w-full -rotate-90 drop-shadow-lg"
          viewBox="0 0 200 200"
          aria-hidden="true"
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
            strokeWidth="4.5"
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
            className="text-5xl sm:text-6xl lg:text-7xl font-light tracking-wider tabular-nums"
          >
            {formatDurationClock(remaining)}
          </span>
          <span
            aria-live="polite"
            className="mt-2 text-xs sm:text-sm uppercase tracking-[0.22em] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Primary Controls */}
      <div className="mt-8 flex items-center gap-5">
        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset timer"
          title="Reset (R)"
          className="surface-card flex h-13 w-13 items-center justify-center rounded-full transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <RotateCcw className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={toggleTimer}
          aria-label={isRunning ? 'Pause meditation' : 'Start meditation'}
          title={isRunning ? 'Pause (Space)' : 'Start (Space)'}
          className="flex h-18 w-18 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-lotus))'
          }}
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
          className="surface-card flex h-13 w-13 items-center justify-center rounded-full transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Wind className="h-5 w-5" />
        </button>
      </div>

      {/* Single-Source Responsive Presets (hidden in focus mode) */}
      {!focusMode && (
        <div className="mt-8 w-full max-w-md">
          <div className="flex flex-wrap items-center justify-center gap-2">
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
                  className="rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer"
                  style={{
                    background: active ? 'var(--accent-primary)' : 'var(--bg-card)',
                    color: active ? '#fff' : 'var(--text-primary)',
                    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`
                  }}
                >
                  {mins} min
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              className="rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer"
              style={{
                background: showCustom ? 'var(--accent-lotus)' : 'var(--bg-card)',
                color: showCustom ? '#0d1117' : 'var(--text-primary)',
                border: `1px solid ${showCustom ? 'var(--accent-lotus)' : 'var(--border-color)'}`
              }}
            >
              Custom
            </button>
          </div>

          {showCustom && (
            <form
              onSubmit={handleApplyCustom}
              className="surface-card mt-3 flex items-center justify-center gap-2 rounded-xl p-3"
            >
              <input
                type="number"
                min={0}
                max={999}
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value)}
                aria-label="Custom minutes"
                className="zen-input w-20 rounded-lg px-3 py-1.5 text-center text-sm"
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
                className="zen-input w-20 rounded-lg px-3 py-1.5 text-center text-sm"
                placeholder="Sec"
              />
              <button
                type="submit"
                className="rounded-lg px-4 py-1.5 text-sm font-semibold text-white cursor-pointer"
                style={{ background: 'var(--accent-primary)' }}
              >
                Set
              </button>
            </form>
          )}
        </div>
      )}

      {/* Active Intention Banner during meditation */}
      {isRunning && intention.trim() && (
        <div
          className="surface-card mt-8 flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          style={{ color: 'var(--accent-lotus)' }}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{intention}</span>
        </div>
      )}
    </main>
  );
}
