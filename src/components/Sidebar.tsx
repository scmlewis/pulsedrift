import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Sparkles, Volume2, Wind } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  AMBIENT_OPTIONS,
  getDailyQuote,
  INPUT_LIMITS,
  MOOD_RECOMMENDATIONS
} from '../core/constants';
import { calculateStreak, getTodayMinutes, getTotalMinutes } from '../core/analytics';
import type { AmbientSoundId, MoodId } from '../types';

export function Sidebar() {
  const data = useAppStore((s) => s.data);
  const customAudios = useAppStore((s) => s.customAudios);
  const activeMood = useAppStore((s) => s.activeMood);
  const setIntention = useAppStore((s) => s.setIntention);
  const applyMoodRecommendation = useAppStore((s) => s.applyMoodRecommendation);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const previewAmbient = useAppStore((s) => s.previewAmbient);
  const setActiveModal = useAppStore((s) => s.setActiveModal);

  const [statsExpanded, setStatsExpanded] = useState(false);

  const quote = useMemo(() => getDailyQuote(), []);
  const todayMins = useMemo(() => getTodayMinutes(data.sessions), [data.sessions]);
  const totalMins = useMemo(() => getTotalMinutes(data.sessions), [data.sessions]);
  const streak = useMemo(() => calculateStreak(data.sessions), [data.sessions]);

  const moods = Object.entries(MOOD_RECOMMENDATIONS) as [
    MoodId,
    (typeof MOOD_RECOMMENDATIONS)[MoodId]
  ][];

  return (
    <aside className="flex flex-col gap-4 w-full lg:w-[360px] shrink-0">
      {/* Liquid Glass Mini Stats Card */}
      <section className="liquid-glass rounded-3xl p-4.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-2xl font-semibold leading-none tabular-nums">{todayMins}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                min today
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="h-5 w-5" style={{ color: 'var(--accent-warm)' }} />
              <div>
                <div className="text-2xl font-semibold leading-none tabular-nums">{streak}</div>
                <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  day streak
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatsExpanded((v) => !v)}
            aria-expanded={statsExpanded}
            aria-label="Toggle all-time stats"
            className="liquid-pill flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            {statsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {statsExpanded && (
          <div
            className="mt-4 grid grid-cols-2 gap-3 pt-3 text-sm"
            style={{ borderTop: '1px solid var(--border-color)' }}
          >
            <div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Total Sessions
              </div>
              <div className="text-base font-semibold mt-0.5 tabular-nums">{data.sessions.length}</div>
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                All-Time Minutes
              </div>
              <div className="text-base font-semibold mt-0.5 tabular-nums">{totalMins}</div>
            </div>
          </div>
        )}
      </section>

      {/* Daily Quote */}
      <section className="liquid-glass rounded-3xl p-4.5">
        <p className="text-sm italic leading-relaxed" style={{ color: 'var(--text-primary)' }}>
          “{quote.text}”
        </p>
        <p className="mt-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          — {quote.author}
        </p>
      </section>

      {/* Mood-Based Recommendations */}
      <section className="liquid-glass rounded-3xl p-4.5">
        <p
          className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{ color: 'var(--text-secondary)' }}
        >
          How are you feeling?
        </p>
        <div className="grid grid-cols-3 gap-2">
          {moods.map(([id, cfg]) => {
            const selected = activeMood === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => applyMoodRecommendation(id)}
                className="rounded-full px-2.5 py-2 text-xs font-medium transition cursor-pointer"
                style={{
                  background: selected
                    ? 'var(--accent-zen)'
                    : 'var(--glass-bg-subtle)',
                  color: selected ? '#071512' : 'var(--text-primary)',
                  border: `1px solid ${selected ? 'var(--accent-zen)' : 'var(--border-color)'}`,
                  boxShadow: selected
                    ? 'inset 0 1px 0 rgba(255,255,255,0.5), 0 6px 16px color-mix(in oklab, var(--accent-zen) 32%, transparent)'
                    : 'inset 0 1px 0 var(--glass-specular-bottom)'
                }}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Soundscape & Breathing */}
      <section className="liquid-glass rounded-3xl p-4.5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label
            htmlFor="quickAmbientSelect"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Volume2 className="h-4 w-4" />
            Ambient Sound
          </label>
          <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {Math.round(data.settings.volume * 100)}%
          </span>
        </div>

        <select
          id="quickAmbientSelect"
          value={data.settings.ambientSound}
          onChange={(e) => {
            const next = e.target.value as AmbientSoundId;
            updateSettings({ ambientSound: next });
            previewAmbient(next);
          }}
          className="zen-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
        >
          {AMBIENT_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
          {customAudios.map((audio) => (
            <option key={audio.id} value={`custom_${audio.id}`}>
              {audio.name} (custom)
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setActiveModal('breathing')}
          className="liquid-pill flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium cursor-pointer"
          style={{ color: 'var(--accent-secondary)' }}
        >
          <Wind className="h-4 w-4" />
          Open Breathing Guide ({data.settings.breathingPattern})
        </button>
      </section>

      {/* Intention Input */}
      <section className="liquid-glass rounded-3xl p-4.5">
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="intentionInput"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-lotus)' }} />
            Today&apos;s Intention
          </label>
          <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {data.intention.length}/{INPUT_LIMITS.INTENTION_MAX_CHARS}
          </span>
        </div>
        <input
          id="intentionInput"
          type="text"
          value={data.intention}
          maxLength={INPUT_LIMITS.INTENTION_MAX_CHARS}
          onChange={(e) => setIntention(e.target.value)}
          placeholder="Set your meditation intention..."
          className="zen-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
        />
      </section>
    </aside>
  );
}
