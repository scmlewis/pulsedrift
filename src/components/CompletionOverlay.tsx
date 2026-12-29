import { useState } from 'react';
import { Award, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { INPUT_LIMITS } from '../core/constants';
import type { PostSessionMood } from '../types';

const POST_MOODS: { id: PostSessionMood; label: string }[] = [
  { id: 'peaceful', label: 'Peaceful' },
  { id: 'focused', label: 'Focused' },
  { id: 'neutral', label: 'Neutral' },
  { id: 'restless', label: 'Restless' }
];

export function CompletionOverlay() {
  const completion = useAppStore((s) => s.completion);
  const saveCompletionReflection = useAppStore((s) => s.saveCompletionReflection);
  const dismissCompletion = useAppStore((s) => s.dismissCompletion);

  const [mood, setMood] = useState<PostSessionMood | null>(null);
  const [notes, setNotes] = useState('');

  if (!completion) return null;

  const mins = Math.max(1, Math.round(completion.session.duration / 60));

  const handleContinue = () => {
    saveCompletionReflection(mood, notes);
    setMood(null);
    setNotes('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session Complete"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-lg"
    >
      <div className="liquid-glass-elevated w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[32px] p-6 sm:p-8 text-center">
        <svg
          className="mx-auto h-16 w-16 animate-lotus"
          viewBox="0 0 100 100"
          aria-hidden="true"
          style={{ color: 'var(--accent-lotus)' }}
        >
          <path d="M50 10 Q60 30 50 50 Q40 30 50 10" fill="currentColor" />
          <path d="M30 25 Q45 35 50 50 Q35 40 30 25" fill="currentColor" opacity="0.85" />
          <path d="M70 25 Q55 35 50 50 Q65 40 70 25" fill="currentColor" opacity="0.85" />
          <path d="M20 45 Q40 45 50 50 Q35 55 20 45" fill="currentColor" opacity="0.7" />
          <path d="M80 45 Q60 45 50 50 Q65 55 80 45" fill="currentColor" opacity="0.7" />
          <ellipse cx="50" cy="56" rx="15" ry="7" fill="currentColor" opacity="0.6" />
        </svg>

        <h2 className="mt-4 text-2xl font-semibold">Session Complete</h2>
        <p className="mt-1 text-sm font-medium" style={{ color: 'var(--accent-zen)' }}>
          {mins} minute{mins === 1 ? '' : 's'} of mindfulness
        </p>

        {completion.session.intention && (
          <div
            className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs"
            style={{ background: 'var(--bg-secondary)', color: 'var(--accent-lotus)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{completion.session.intention}</span>
          </div>
        )}

        <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {completion.message}
        </p>

        {completion.unlockedAchievements.length > 0 && (
          <div
            className="mt-4 rounded-2xl p-3 text-left flex flex-col gap-2"
            style={{
              background: 'color-mix(in srgb, var(--accent-warm) 14%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent-warm) 40%, transparent)'
            }}
          >
            {completion.unlockedAchievements.map((ach) => (
              <div key={ach.id} className="flex items-center gap-3 text-xs">
                <Award className="h-5 w-5 shrink-0" style={{ color: 'var(--accent-warm)' }} />
                <div>
                  <div className="font-semibold">
                    {ach.icon} {ach.title}
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{ach.description}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          className="mt-5 rounded-2xl p-4 text-left"
          style={{ background: 'var(--bg-secondary)' }}
        >
          <p className="text-xs font-medium mb-3" style={{ color: 'var(--accent-secondary)' }}>
            {completion.reflectionPrompt}
          </p>

          <div className="grid grid-cols-4 gap-2 mb-3">
            {POST_MOODS.map((m) => {
              const selected = mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(selected ? null : m.id)}
                  className="rounded-xl py-2 text-xs font-medium transition cursor-pointer"
                  style={{
                    background: selected ? 'var(--accent-primary)' : 'var(--bg-card)',
                    color: selected ? '#fff' : 'var(--text-primary)',
                    border: `1px solid ${selected ? 'var(--accent-primary)' : 'var(--border-color)'}`
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <textarea
            rows={3}
            maxLength={INPUT_LIMITS.JOURNAL_MAX_CHARS}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any insights or reflections? (optional)"
            className="zen-input w-full rounded-xl p-3 text-xs resize-none"
          />
          <div className="mt-1 text-right text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {notes.length}/{INPUT_LIMITS.JOURNAL_MAX_CHARS}
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={dismissCompletion}
            className="flex-1 rounded-xl py-2.5 text-sm font-medium cursor-pointer"
            style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
          >
            Skip
          </button>
          <button
            type="button"
            onClick={handleContinue}
            className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white cursor-pointer"
            style={{ background: 'var(--accent-primary)' }}
          >
            Save & Continue
          </button>
        </div>
      </div>
    </div>
  );
}
