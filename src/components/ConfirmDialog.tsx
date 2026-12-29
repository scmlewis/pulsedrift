import { useAppStore } from '../store/useAppStore';
import { Modal } from './Modal';

export function ConfirmDialog() {
  const dialog = useAppStore((s) => s.confirmDialog);
  const closeConfirm = useAppStore((s) => s.closeConfirm);

  if (!dialog) return null;

  return (
    <Modal isOpen={true} onClose={closeConfirm} title={dialog.title} maxWidthClass="max-w-sm">
      <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text-secondary)' }}>
        {dialog.message}
      </p>
      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={closeConfirm}
          className="rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer"
          style={{
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)'
          }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            dialog.onConfirm();
            closeConfirm();
          }}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 cursor-pointer"
          style={{
            background: dialog.danger ? 'var(--accent-danger)' : 'var(--accent-primary)'
          }}
        >
          {dialog.confirmLabel ?? 'Confirm'}
        </button>
      </div>
    </Modal>
  );
}
