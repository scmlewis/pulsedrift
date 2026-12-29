import type { BreathingPhaseName, GuidedSettings } from '../types';

const PHASE_CUES: Record<Exclude<BreathingPhaseName, 'idle'>, string> = {
  inhale: 'Inhale slowly',
  hold: 'Hold gently',
  exhale: 'Exhale completely',
  hold2: 'Rest and hold'
};

const COMPLETION_SEGMENTS = [
  'Your meditation practice is complete.',
  'Take a few moments to notice how you feel.',
  'Carry this peace with you throughout your day.',
  'Namaste.'
];

export class GuidanceEngine {
  private mantraTimerId: ReturnType<typeof setTimeout> | null = null;
  private isSpeaking = false;

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
  }

  public speak(
    text: string,
    settings: Pick<GuidedSettings, 'voiceURI' | 'voiceRate'>,
    options?: { volume?: number; pitch?: number; rateMultiplier?: number }
  ): Promise<void> {
    return new Promise((resolve) => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof window.SpeechSynthesisUtterance === 'undefined'
      ) {
        resolve();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.rate = Math.min(
          2,
          Math.max(0.5, (settings.voiceRate || 0.95) * (options?.rateMultiplier ?? 1))
        );
        utterance.pitch = options?.pitch ?? 1;
        utterance.volume = options?.volume ?? 0.8;

        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          let chosen: SpeechSynthesisVoice | undefined;
          if (settings.voiceURI && settings.voiceURI !== 'default') {
            chosen = voices.find((v) => v.voiceURI === settings.voiceURI);
          }
          if (!chosen) {
            chosen =
              voices.find(
                (v) =>
                  v.name.includes('Google UK English Female') ||
                  v.name.includes('Samantha') ||
                  v.lang.startsWith('en')
              ) ?? voices[0];
          }
          if (chosen) utterance.voice = chosen;
        }

        utterance.onend = () => {
          this.isSpeaking = false;
          resolve();
        };
        utterance.onerror = () => {
          this.isSpeaking = false;
          resolve();
        };

        this.isSpeaking = true;
        window.speechSynthesis.speak(utterance);
      } catch {
        this.isSpeaking = false;
        resolve();
      }
    });
  }

  public stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.isSpeaking = false;
  }

  public playBreathingPhase(phase: BreathingPhaseName, settings: GuidedSettings): void {
    if (!settings.breathingGuidanceEnabled || phase === 'idle') return;
    void this.speak(PHASE_CUES[phase], settings, { volume: 0.65, rateMultiplier: 0.9 });
  }

  public async playCompletionSequence(settings: GuidedSettings): Promise<void> {
    if (!settings.breathingGuidanceEnabled) return;
    for (const line of COMPLETION_SEGMENTS) {
      await this.speak(line, settings, { volume: 0.75, rateMultiplier: 0.9 });
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  public startMantras(settings: GuidedSettings, onBeforeSpeak?: () => void): void {
    this.stopMantras();
    if (!settings.mantraEnabled || !settings.mantraText.trim()) return;

    const interval = Math.max(60_000, settings.mantraIntervalMs || 300_000);
    const schedule = () => {
      this.mantraTimerId = setTimeout(() => {
        onBeforeSpeak?.();
        void this.speak(settings.mantraText, settings, { volume: 0.55, rateMultiplier: 0.85 });
        schedule();
      }, interval);
    };
    schedule();
  }

  public stopMantras(): void {
    if (this.mantraTimerId !== null) {
      clearTimeout(this.mantraTimerId);
      this.mantraTimerId = null;
    }
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
  }
}

export const guidanceEngine = new GuidanceEngine();
