import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';
import { useAppStore } from '../store/useAppStore';
import { CALM_GROUNDING_SCRIPT } from '../core/constants';
import { audioEngine } from '../core/audioEngine';
import { guidanceEngine } from '../core/guidanceEngine';

export function GroundingModal() {
  const isOpen = useAppStore((s) => s.activeModal === 'grounding');
  const setActiveModal = useAppStore((s) => s.setActiveModal);
  const guided = useAppStore((s) => s.data.guided);

  const [stepIdx, setStepIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setStepIdx(0);
    void audioEngine.startAmbient('rain', 1000);

    const run = async () => {
      for (let i = 0; i < CALM_GROUNDING_SCRIPT.length; i++) {
        if (cancelled) return;
        setStepIdx(i);
        const step = CALM_GROUNDING_SCRIPT[i];
        await guidanceEngine.speak(step.text, guided, { volume: 0.75, rateMultiplier: 0.85 });
        if (cancelled) return;
        await new Promise<void>((resolve) => {
          timerRef.current = setTimeout(resolve, step.duration);
        });
      }
      if (!cancelled) {
        audioEngine.stopAmbient(1000);
        setActiveModal(null);
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      guidanceEngine.stop();
      audioEngine.stopAmbient(600);
    };
  }, [isOpen, guided, setActiveModal]);

  const current = CALM_GROUNDING_SCRIPT[stepIdx] ?? CALM_GROUNDING_SCRIPT[0];
  const isNumbered = !['intro', 'close'].includes(current.phase);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setActiveModal(null)}
      title="Emergency Calm (5-4-3-2-1 Grounding)"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center py-6 text-center">
        <div
          className="liquid-orb flex h-52 w-52 flex-col items-center justify-center p-6 transition-all duration-700"
          style={{
            background:
              'radial-gradient(circle at 35% 28%, color-mix(in oklab, var(--accent-zen) 32%, transparent), color-mix(in oklab, var(--accent-primary) 14%, transparent))',
            border: '1.5px solid color-mix(in oklab, var(--accent-zen) 65%, white 35%)'
          }}
        >
          {isNumbered && (
            <span
              className="text-4xl font-bold mb-2"
              style={{ color: 'var(--accent-zen)' }}
            >
              {current.phase}
            </span>
          )}
          <p className="text-base font-medium leading-snug">{current.visual}</p>
        </div>

        <p className="mt-5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {current.text}
        </p>

        <button
          type="button"
          onClick={() => setActiveModal(null)}
          className="mt-6 rounded-xl px-5 py-2.5 text-sm font-medium cursor-pointer"
          style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
        >
          End Grounding Session
        </button>
      </div>
    </Modal>
  );
}
