import { useMemo, useRef, useState } from 'react';
import { Download, Plus, Trash2, Upload, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  buildCalendarHeatmap,
  buildWeeklyAnalytics,
  calculateStreak,
  getTotalMinutes
} from '../core/analytics';
import { INPUT_LIMITS } from '../core/constants';

export function HistoryDrawer() {
  const isOpen = useAppStore((s) => s.activeModal === 'history');
  const setActiveModal = useAppStore((s) => s.setActiveModal);
  const data = useAppStore((s) => s.data);
  const addGratitude = useAppStore((s) => s.addGratitude);
  const deleteGratitude = useAppStore((s) => s.deleteGratitude);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const exportData = useAppStore((s) => s.exportData);
  const importData = useAppStore((s) => s.importData);
  const openConfirm = useAppStore((s) => s.openConfirm);
  const addToast = useAppStore((s) => s.addToast);

  const [gratitudeText, setGratitudeText] = useState('');
  const [pendingImportJson, setPendingImportJson] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalMinutes = useMemo(() => getTotalMinutes(data.sessions), [data.sessions]);
  const streak = useMemo(() => calculateStreak(data.sessions), [data.sessions]);
  const heatmap = useMemo(() => buildCalendarHeatmap(data.sessions, 84), [data.sessions]);
  const weekly = useMemo(() => buildWeeklyAnalytics(data.sessions), [data.sessions]);

  const maxWeeklyBar = useMemo(
    () => Math.max(10, ...weekly.bars.map((b) => b.minutes)),
    [weekly.bars]
  );

  if (!isOpen) return null;

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulsedrift-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Backup exported successfully', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddGratitude = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gratitudeText.trim()) return;
    addGratitude(gratitudeText);
    setGratitudeText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveModal(null);
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Session History"
        className="w-full max-w-md h-full overflow-y-auto p-6 flex flex-col gap-6 shadow-2xl"
        style={{
          background: 'var(--bg-secondary)',
          borderLeft: '1px solid var(--border-color)'
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Session History & Insights</h2>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close history"
            className="rounded-lg p-1.5 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stat Summary */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Sessions', value: data.sessions.length },
            { label: 'Minutes', value: totalMinutes },
            { label: 'Day Streak', value: streak }
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-3 text-center"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
            >
              <div className="text-2xl font-semibold tabular-nums">{stat.value}</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* 12-Week Calendar Heatmap */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              12-Week Journey
            </h3>
            <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className="heatmap-cell inline-block h-2.5 w-2.5 rounded-xs"
                  data-level={lvl}
                />
              ))}
              <span>More</span>
            </div>
          </div>
          <div className="grid grid-cols-12 gap-1.5 p-3 rounded-xl" style={{ background: 'var(--bg-card)' }}>
            {heatmap.map((day) => (
              <div
                key={day.dateKey}
                data-level={day.level}
                title={`${day.dateKey}: ${day.minutes} min`}
                className="heatmap-cell aspect-square rounded-xs"
              />
            ))}
          </div>
        </section>

        {/* Weekly Insights */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
            Weekly Insights
          </h3>
          {!weekly.hasData ? (
            <p className="text-xs rounded-xl p-4 text-center" style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}>
              No sessions yet. Complete a session to see weekly insights.
            </p>
          ) : (
            <div className="rounded-xl p-4 flex flex-col gap-4" style={{ background: 'var(--bg-card)' }}>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <div className="text-lg font-semibold">{weekly.totalMinutes}m</div>
                  <div style={{ color: 'var(--text-muted)' }}>Last 7 Days</div>
                </div>
                <div>
                  <div className="text-lg font-semibold">{weekly.averageMinutes}m</div>
                  <div style={{ color: 'var(--text-muted)' }}>Avg Session</div>
                </div>
                <div>
                  <div className="text-lg font-semibold">{weekly.bestDayLabel}</div>
                  <div style={{ color: 'var(--text-muted)' }}>Best Day</div>
                </div>
              </div>
              <div className="flex items-end justify-between gap-2 h-24 pt-2">
                {weekly.bars.map((bar) => {
                  const pct = Math.max(6, Math.round((bar.minutes / maxWeeklyBar) * 100));
                  return (
                    <div key={bar.dateKey} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div
                        title={`${bar.dayLabel}: ${bar.minutes} min`}
                        className="w-full max-w-[24px] rounded-t-md transition-all"
                        style={{
                          height: `${bar.minutes > 0 ? pct : 6}%`,
                          background: bar.minutes > 0 ? 'var(--accent-zen)' : 'var(--bg-tertiary)'
                        }}
                      />
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {bar.dayLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Data Export / Import */}
        <section className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium cursor-pointer"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
            >
              <Download className="h-3.5 w-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium cursor-pointer"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
            >
              <Upload className="h-3.5 w-3.5" />
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {pendingImportJson && (
            <div
              className="rounded-xl p-3 text-xs flex flex-col gap-2"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-primary)' }}
            >
              <p>How would you like to import this backup?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    importData(pendingImportJson, 'merge');
                    setPendingImportJson(null);
                  }}
                  className="flex-1 rounded-lg py-1.5 font-semibold text-white cursor-pointer"
                  style={{ background: 'var(--accent-primary)' }}
                >
                  Merge
                </button>
                <button
                  type="button"
                  onClick={() => {
                    importData(pendingImportJson, 'replace');
                    setPendingImportJson(null);
                  }}
                  className="flex-1 rounded-lg py-1.5 font-semibold text-white cursor-pointer"
                  style={{ background: 'var(--accent-warm)' }}
                >
                  Replace All
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImportJson(null)}
                  className="rounded-lg px-2.5 py-1.5 cursor-pointer"
                  style={{ background: 'var(--bg-tertiary)' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Gratitude Journal */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
            Gratitude Journal
          </h3>
          <form onSubmit={handleAddGratitude} className="flex gap-2 mb-3">
            <input
              type="text"
              value={gratitudeText}
              maxLength={INPUT_LIMITS.GRATITUDE_MAX_CHARS}
              onChange={(e) => setGratitudeText(e.target.value)}
              placeholder="What are you grateful for today?"
              className="zen-input flex-1 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              aria-label="Add gratitude entry"
              className="rounded-xl px-3 py-2 text-white cursor-pointer"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
            {data.gratitude.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Start your daily gratitude practice.
              </p>
            ) : (
              data.gratitude.slice(0, 10).map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                  style={{ background: 'var(--bg-card)' }}
                >
                  <div className="min-w-0">
                    <span className="mr-2 font-medium" style={{ color: 'var(--accent-zen)' }}>
                      {new Date(g.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                    <span className="break-words">{g.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteGratitude(g.id)}
                    aria-label="Delete gratitude entry"
                    className="shrink-0 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Sessions */}
        <section className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Recent Sessions
            </h3>
            {data.sessions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openConfirm({
                    title: 'Clear Session History',
                    message: 'This will permanently remove all recorded sessions and journal entries.',
                    confirmLabel: 'Clear History',
                    danger: true,
                    onConfirm: clearHistory
                  })
                }
                className="text-xs hover:underline cursor-pointer"
                style={{ color: 'var(--accent-danger)' }}
              >
                Clear All
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {data.sessions.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                No completed sessions yet.
              </p>
            ) : (
              data.sessions.slice(0, 20).map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl p-3 text-xs flex flex-col gap-1"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {Math.max(1, Math.round(s.duration / 60))} min meditation
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {new Date(s.date).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  {s.intention && (
                    <div style={{ color: 'var(--accent-lotus)' }}>Intention: {s.intention}</div>
                  )}
                  {s.mood && (
                    <div className="capitalize" style={{ color: 'var(--accent-zen)' }}>
                      Mood: {s.mood}
                    </div>
                  )}
                  {s.notes && <p style={{ color: 'var(--text-secondary)' }}>{s.notes}</p>}
                </div>
              ))
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}
