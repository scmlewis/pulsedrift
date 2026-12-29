import { Clock, Maximize2, Minimize2, Settings, ShieldAlert, Sun, Moon } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function Header() {
  const focusMode = useAppStore((s) => s.focusMode);
  const toggleFocusMode = useAppStore((s) => s.toggleFocusMode);
  const setActiveModal = useAppStore((s) => s.setActiveModal);
  const theme = useAppStore((s) => s.data.settings.theme);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const toggleLightDark = () => {
    updateSettings({ theme: theme === 'light' ? 'default' : 'light' });
  };

  if (focusMode) {
    return (
      <div className="fixed top-5 right-5 z-40 flex items-center gap-3">
        <span
          className="hidden sm:inline text-xs px-3 py-1.5 rounded-full surface-card"
          style={{ color: 'var(--text-secondary)' }}
        >
          Press Esc to exit focus mode
        </span>
        <button
          type="button"
          onClick={() => toggleFocusMode(false)}
          aria-label="Exit Focus Mode"
          title="Exit Focus Mode (Esc)"
          className="surface-card flex h-10 w-10 items-center justify-center rounded-full transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Minimize2 className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <header className="relative z-10 flex items-center justify-between py-4 px-4 sm:px-6 max-w-6xl mx-auto w-full">
      <div className="flex items-center gap-3">
        <svg
          className="h-9 w-9 animate-lotus"
          viewBox="0 0 100 100"
          aria-hidden="true"
          style={{ color: 'var(--accent-lotus)' }}
        >
          <path d="M50 10 Q60 30 50 50 Q40 30 50 10" fill="currentColor" opacity="0.95" />
          <path d="M30 25 Q45 35 50 50 Q35 40 30 25" fill="currentColor" opacity="0.82" />
          <path d="M70 25 Q55 35 50 50 Q65 40 70 25" fill="currentColor" opacity="0.82" />
          <path d="M20 45 Q40 45 50 50 Q35 55 20 45" fill="currentColor" opacity="0.7" />
          <path d="M80 45 Q60 45 50 50 Q65 55 80 45" fill="currentColor" opacity="0.7" />
          <ellipse cx="50" cy="56" rx="15" ry="7" fill="currentColor" opacity="0.55" />
        </svg>
        <div>
          <h1 className="text-xl font-semibold tracking-tight leading-none">PulseDrift</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Zen Meditation Timer
          </p>
        </div>
      </div>

      <nav aria-label="Primary actions" className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveModal('grounding')}
          title="Emergency Calm Grounding (C)"
          aria-label="Emergency Calm"
          className="surface-card flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition hover:scale-[1.02] cursor-pointer"
          style={{ color: 'var(--accent-zen)', borderColor: 'color-mix(in srgb, var(--accent-zen) 35%, transparent)' }}
        >
          <ShieldAlert className="h-4 w-4" />
          <span className="hidden sm:inline">Calm</span>
        </button>

        <button
          type="button"
          onClick={toggleLightDark}
          title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
          aria-label="Toggle Light or Dark Theme"
          className="surface-card flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => toggleFocusMode(true)}
          title="Focus Mode (F)"
          aria-label="Focus Mode"
          className="surface-card flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('history')}
          title="Session History & Insights"
          aria-label="Session History"
          className="surface-card flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Clock className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('settings')}
          title="Settings"
          aria-label="Settings"
          className="surface-card flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Settings className="h-4 w-4" />
        </button>
      </nav>
    </header>
  );
}
