import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './Modal';
import { useAppStore } from '../store/useAppStore';
import { BUILTIN_BREATHING_PATTERNS, parseBreathingPattern } from '../core/constants';
import { guidanceEngine } from '../core/guidanceEngine';
import type { BreathingPhaseName } from '../types';

export function BreathingModal() {
  const isOpen = useAppStore((s) => s.activeModal === 'breathing');
  const setActiveModal = useAppStore((s) => s.setActiveModal);
  const pattern = useAppStore((s) => s.data.settings.breathingPattern);
  const customPatterns = useAppStore((s) => s.data.customPatterns);
  const guided = useAppStore((s) => s.data.guided);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const [isActive, setIsActive] = useState(false);
  const [phaseName, setPhaseName] = useState<BreathingPhaseName>('idle');
  const [phaseLabel, setPhaseLabel] = useState('Ready');
  const [counter, setCounter] = useState<number | null>(null);
  const [phaseDuration, setPhaseDuration] = useState(1);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phases = useMemo(() => parseBreathingPattern(pattern), [pattern]);

  const stop = () => {
    setIsActive(false);
    setPhaseName('idle');
    setPhaseLabel('Ready');
    setCounter(null);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    guidanceEngine.stop();
  };

  useEffect(() => {
    if (!isOpen) {
      stop();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isActive) return;

    let cancelled = false;
    let phaseIdx = 0;

    const runPhase = () => {
      if (cancelled) return;
      const current = phases[phaseIdx];
      setPhaseName(current.name);
      setPhaseLabel(current.label);
      setPhaseDuration(current.duration);
      guidanceEngine.playBreathingPhase(current.name, guided);

      let sec = current.duration;
      setCounter(sec);

      const step = () => {
        if (cancelled) return;
        sec -= 1;
        if (sec > 0) {
          setCounter(sec);
          timerRef.current = setTimeout(step, 1000);
        } else {
          phaseIdx = (phaseIdx + 1) % phases.length;
          timerRef.current = setTimeout(runPhase, 120);
        }
      };

      timerRef.current = setTimeout(step, 1000);
    };

    runPhase();
    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isActive, phases, guided]);

  const scale =
    phaseName === 'inhale'
      ? 1.32
      : phaseName === 'hold'
        ? 1.32
        : phaseName === 'exhale'
          ? 0.85
          : 1;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        stop();
        setActiveModal(null);
      }}
      title="Breathing Guide"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center py-4">
        <div className="flex h-56 w-56 items-center justify-center">
          <div
            className="liquid-orb flex h-40 w-40 flex-col items-center justify-center text-center"
            style={{
              background:
                'radial-gradient(circle at 35% 28%, color-mix(in oklab, var(--accent-zen) 36%, transparent), color-mix(in oklab, var(--accent-primary) 16%, transparent))',
              border: '1.5px solid color-mix(in oklab, var(--accent-zen) 70%, white 30%)',
              transform: `scale(${scale})`,
              transition: `transform ${phaseDuration}s ease-in-out`
            }}
          >
            <span className="text-lg font-semibold">{phaseLabel}</span>
            {counter !== null && (
              <span className="mt-1 text-2xl font-light tabular-nums">{counter}</span>
            )}
          </div>
        </div>

        <div className="mt-6 flex w-full flex-col gap-3">
          <select
            aria-label="Breathing pattern"
            value={pattern}
            onChange={(e) => {
              stop();
              updateSettings({ breathingPattern: e.target.value });
            }}
            className="zen-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          >
            {BUILTIN_BREATHING_PATTERNS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
            {customPatterns.map((cp) => (
              <option key={cp.id} value={cp.pattern}>
                {cp.name} ({cp.pattern})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => (isActive ? stop() : setIsActive(true))}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-white transition hover:opacity-90 cursor-pointer"
            style={{
              background: isActive ? 'var(--accent-warm)' : 'var(--accent-primary)'
            }}
          >
            {isActive ? 'Stop Exercise' : 'Start Breathing'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
