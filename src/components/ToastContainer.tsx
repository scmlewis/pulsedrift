import { X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);
  const removeToast = useAppStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col gap-2 w-full max-w-md px-4 pointer-events-none"
    >
      {toasts.map((t) => {
        const accent =
          t.variant === 'success' || t.variant === 'zen'
            ? 'var(--accent-zen)'
            : t.variant === 'warning'
              ? 'var(--accent-warm)'
              : 'var(--accent-primary)';
        return (
          <div
            key={t.id}
            className="liquid-glass-elevated pointer-events-auto flex items-center justify-between gap-3 rounded-full px-5 py-3 text-sm"
            style={{ borderColor: `color-mix(in oklab, ${accent} 50%, var(--glass-border))` }}
          >
            <span style={{ color: 'var(--text-primary)' }}>{t.message}</span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
