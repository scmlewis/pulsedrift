import { create } from 'zustand';
import type {
  AchievementDefinition,
  AmbientSoundId,
  AppDataV2,
  AppSettings,
  BellSoundId,
  CustomAudioMeta,
  GuidedSettings,
  MoodId,
  PostSessionMood,
  Ritual,
  SessionRecord,
  SessionTemplate,
  ToastItem
} from '../types';
import {
  COMPLETION_MESSAGES,
  MOOD_RECOMMENDATIONS,
  REFLECTION_PROMPTS,
  TIMER_CONFIG
} from '../core/constants';
import {
  exportAppDataJSON,
  loadAppData,
  mergeAppData,
  parseImportedData,
  saveAppData
} from '../core/storage';
import { audioEngine } from '../core/audioEngine';
import { timerEngine } from '../core/timerEngine';
import { guidanceEngine } from '../core/guidanceEngine';
import { evaluateNewAchievements } from '../core/analytics';
import {
  deleteCustomAudioFile,
  listCustomAudioMeta,
  saveCustomAudioFile
} from '../core/customAudioDb';

interface CompletionState {
  session: SessionRecord;
  message: string;
  reflectionPrompt: string;
  unlockedAchievements: AchievementDefinition[];
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface AppStore {
  // Persisted domain data
  data: AppDataV2;
  customAudios: CustomAudioMeta[];

  // Live timer state
  duration: number;
  remaining: number;
  isRunning: boolean;
  isPaused: boolean;

  // UI state
  focusMode: boolean;
  activeModal: null | 'settings' | 'history' | 'breathing' | 'grounding';
  completion: CompletionState | null;
  confirmDialog: ConfirmDialogState | null;
  toasts: ToastItem[];
  activeMood: MoodId | null;

  // Lifecycle
  hydrate: () => Promise<void>;

  // Timer actions
  setDuration: (seconds: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  resetTimer: () => void;

  // Settings & Guided actions
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateGuided: (patch: Partial<GuidedSettings>) => void;
  setIntention: (text: string) => void;
  applyMoodRecommendation: (mood: MoodId) => void;

  // Audio actions
  previewBell: (bell: BellSoundId) => void;
  previewAmbient: (ambient: AmbientSoundId) => void;
  uploadCustomAudio: (file: File) => Promise<void>;
  removeCustomAudio: (id: string) => Promise<void>;

  // Templates & Rituals & Custom Breathing
  saveTemplate: (name: string) => void;
  loadTemplate: (id: string) => void;
  deleteTemplate: (id: string) => void;

  saveRitual: (name: string, includeWarmupBreathing: boolean, warmupMinutes?: number) => void;
  runRitual: (id: string) => void;
  deleteRitual: (id: string) => void;

  addCustomPattern: (pattern: string, name?: string) => void;
  deleteCustomPattern: (id: string) => void;

  // Session completion, Journal, Gratitude, History
  saveCompletionReflection: (mood: PostSessionMood | null, notes: string) => void;
  dismissCompletion: () => void;
  addGratitude: (text: string) => void;
  deleteGratitude: (id: string) => void;
  clearHistory: () => void;

  // Import / Export
  exportData: () => string;
  importData: (rawJson: string, mode: 'merge' | 'replace') => boolean;

  // UI Helpers
  toggleFocusMode: (force?: boolean) => void;
  setActiveModal: (modal: AppStore['activeModal']) => void;
  openConfirm: (dialog: ConfirmDialogState) => void;
  closeConfirm: () => void;
  addToast: (message: string, variant?: ToastItem['variant']) => void;
  removeToast: (id: string) => void;
}

function persist(data: AppDataV2) {
  saveAppData(data);
}

function sendBrowserNotification(title: string, body: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore
    }
  }
}

export const useAppStore = create<AppStore>((set, get) => {
  const initialData = typeof window !== 'undefined' ? loadAppData() : loadAppData();

  return {
    data: initialData,
    customAudios: [],
    duration: TIMER_CONFIG.DEFAULT_DURATION,
    remaining: TIMER_CONFIG.DEFAULT_DURATION,
    isRunning: false,
    isPaused: false,
    focusMode: false,
    activeModal: null,
    completion: null,
    confirmDialog: null,
    toasts: [],
    activeMood: null,

    hydrate: async () => {
      const data = loadAppData();
      audioEngine.setVolume(data.settings.volume);
      timerEngine.configure(TIMER_CONFIG.DEFAULT_DURATION, data.settings.intervalBell);
      const customAudios = await listCustomAudioMeta();
      set({ data, customAudios });
    },

    setDuration: (seconds) => {
      const clamped = Math.min(
        TIMER_CONFIG.MAX_SECONDS,
        Math.max(TIMER_CONFIG.MIN_SECONDS, Math.floor(seconds))
      );
      if (get().isRunning) {
        get().pauseTimer();
      }
      timerEngine.configure(clamped, get().data.settings.intervalBell);
      set({
        duration: clamped,
        remaining: clamped,
        isRunning: false,
        isPaused: false
      });
    },

    startTimer: () => {
      const { remaining, duration, data, isRunning } = get();
      if (isRunning) return;

      if (remaining <= 0) {
        timerEngine.configure(duration, data.settings.intervalBell);
      } else if (!get().isPaused) {
        timerEngine.configure(duration, data.settings.intervalBell);
      }

      audioEngine.setVolume(data.settings.volume);
      audioEngine.playBell(data.settings.bellSound, 1, false);

      if (data.settings.ambientSound !== 'silence') {
        void audioEngine.startAmbient(data.settings.ambientSound, 2000);
      }

      if (data.guided.mantraEnabled) {
        guidanceEngine.startMantras(data.guided, () => {
          audioEngine.playBell(data.settings.bellSound, 0.3, false);
        });
      }

      set({ isRunning: true, isPaused: false });

      timerEngine.start(
        {
          onTick: (rem) => {
            set({ remaining: rem });
          },
          onIntervalBell: () => {
            audioEngine.playBell(get().data.settings.bellSound, 0.45, false);
          },
          onComplete: (completedDuration) => {
            audioEngine.stopAmbient(1500);
            guidanceEngine.stopMantras();
            audioEngine.playBell(get().data.settings.bellSound, 1, true);

            const current = get().data;
            const session: SessionRecord = {
              id: `${Date.now()}`,
              date: new Date().toISOString(),
              duration: completedDuration,
              completed: true,
              intention: current.intention.trim() || null
            };

            const nextSessions = [session, ...current.sessions];
            const newlyUnlocked = evaluateNewAchievements(
              nextSessions,
              current.achievements,
              session
            );
            const nextAchievements = [
              ...current.achievements,
              ...newlyUnlocked.map((a) => a.id)
            ];

            const nextData: AppDataV2 = {
              ...current,
              sessions: nextSessions,
              achievements: nextAchievements
            };
            persist(nextData);

            const message =
              COMPLETION_MESSAGES[Math.floor(Math.random() * COMPLETION_MESSAGES.length)];
            const reflectionPrompt =
              REFLECTION_PROMPTS[Math.floor(Math.random() * REFLECTION_PROMPTS.length)];

            set({
              data: nextData,
              isRunning: false,
              isPaused: false,
              remaining: get().duration,
              completion: {
                session,
                message,
                reflectionPrompt,
                unlockedAchievements: newlyUnlocked
              }
            });

            sendBrowserNotification(
              'Meditation Complete',
              `You completed ${Math.round(completedDuration / 60)} minutes of mindfulness.`,
              current.settings.notifications
            );

            void guidanceEngine.playCompletionSequence(current.guided);
          }
        },
        data.settings.wakeLock
      );
    },

    pauseTimer: () => {
      if (!get().isRunning) return;
      timerEngine.pause();
      audioEngine.stopAmbient(1200);
      guidanceEngine.stopMantras();
      set({
        isRunning: false,
        isPaused: true,
        remaining: timerEngine.getRemainingSeconds()
      });
    },

    toggleTimer: () => {
      if (get().isRunning) {
        get().pauseTimer();
      } else {
        get().startTimer();
      }
    },

    resetTimer: () => {
      timerEngine.reset(get().duration);
      audioEngine.stopAmbient(600);
      guidanceEngine.stopMantras();
      set({
        isRunning: false,
        isPaused: false,
        remaining: get().duration
      });
    },

    updateSettings: (patch) => {
      const nextSettings: AppSettings = { ...get().data.settings, ...patch };
      const nextData: AppDataV2 = { ...get().data, settings: nextSettings };
      persist(nextData);

      if (patch.volume !== undefined) {
        audioEngine.setVolume(patch.volume);
      }
      if (patch.intervalBell !== undefined) {
        timerEngine.setIntervalBell(patch.intervalBell);
      }
      if (patch.ambientSound !== undefined && get().isRunning) {
        void audioEngine.startAmbient(patch.ambientSound, 1000);
      }

      set({ data: nextData });
    },

    updateGuided: (patch) => {
      const nextGuided: GuidedSettings = { ...get().data.guided, ...patch };
      const nextData: AppDataV2 = { ...get().data, guided: nextGuided };
      persist(nextData);
      set({ data: nextData });
    },

    setIntention: (text) => {
      const nextData: AppDataV2 = { ...get().data, intention: text };
      persist(nextData);
      set({ data: nextData });
    },

    applyMoodRecommendation: (mood) => {
      const rec = MOOD_RECOMMENDATIONS[mood];
      if (!rec) return;
      get().setDuration(rec.duration);
      get().updateSettings({
        ambientSound: rec.ambient,
        breathingPattern: rec.pattern
      });
      get().updateGuided({ mantraText: rec.mantra });
      set({ activeMood: mood });
      get().addToast(
        `${rec.label}: ${Math.round(rec.duration / 60)} min • ${rec.pattern} breath • ${rec.ambient}`,
        'zen'
      );
    },

    previewBell: (bell) => {
      audioEngine.setVolume(get().data.settings.volume);
      audioEngine.playBell(bell, 0.55, false);
    },

    previewAmbient: (ambient) => {
      if (get().isRunning) return;
      audioEngine.setVolume(get().data.settings.volume);
      audioEngine.previewAmbient(ambient, 3500);
    },

    uploadCustomAudio: async (file) => {
      const meta = await saveCustomAudioFile(file);
      if (!meta) {
        get().addToast('Could not save custom audio file', 'warning');
        return;
      }
      const next = [...get().customAudios, meta];
      set({ customAudios: next });
      get().updateSettings({ ambientSound: `custom_${meta.id}` });
      get().addToast(`Added "${meta.name}" to ambient sounds`, 'success');
    },

    removeCustomAudio: async (id) => {
      await deleteCustomAudioFile(id);
      const next = get().customAudios.filter((a) => a.id !== id);
      set({ customAudios: next });
      if (get().data.settings.ambientSound === `custom_${id}`) {
        get().updateSettings({ ambientSound: 'silence' });
      }
      get().addToast('Custom sound removed', 'info');
    },

    saveTemplate: (name) => {
      const trimmed = name.trim();
      if (!trimmed) {
        get().addToast('Please enter a template name', 'warning');
        return;
      }
      const { duration, data } = get();
      const template: SessionTemplate = {
        id: `${Date.now()}`,
        name: trimmed,
        duration,
        bellSound: data.settings.bellSound,
        ambientSound: data.settings.ambientSound,
        breathingPattern: data.settings.breathingPattern,
        createdAt: new Date().toISOString()
      };
      const nextData: AppDataV2 = {
        ...data,
        templates: [template, ...data.templates]
      };
      persist(nextData);
      set({ data: nextData });
      get().addToast(`Template "${trimmed}" saved`, 'success');
    },

    loadTemplate: (id) => {
      const tpl = get().data.templates.find((t) => t.id === id);
      if (!tpl) return;
      get().setDuration(tpl.duration);
      get().updateSettings({
        bellSound: tpl.bellSound,
        ambientSound: tpl.ambientSound,
        breathingPattern: tpl.breathingPattern
      });
      get().addToast(`Loaded template: ${tpl.name}`, 'success');
    },

    deleteTemplate: (id) => {
      const nextData: AppDataV2 = {
        ...get().data,
        templates: get().data.templates.filter((t) => t.id !== id)
      };
      persist(nextData);
      set({ data: nextData });
      get().addToast('Template deleted', 'info');
    },

    saveRitual: (name, includeWarmupBreathing, warmupMinutes = 2) => {
      const trimmed = name.trim();
      if (!trimmed) {
        get().addToast('Please enter a ritual name', 'warning');
        return;
      }
      const { duration, data } = get();
      const steps: Ritual['steps'] = [];
      if (includeWarmupBreathing) {
        steps.push({
          type: 'breathing',
          duration: warmupMinutes * 60,
          pattern: data.settings.breathingPattern
        });
      }
      steps.push({
        type: 'timer',
        duration,
        ambient: data.settings.ambientSound,
        bell: data.settings.bellSound
      });
      const ritual: Ritual = {
        id: `${Date.now()}`,
        name: trimmed,
        steps,
        createdAt: new Date().toISOString()
      };
      const nextData: AppDataV2 = {
        ...data,
        rituals: [ritual, ...data.rituals]
      };
      persist(nextData);
      set({ data: nextData });
      get().addToast(`Ritual "${trimmed}" saved`, 'success');
    },

    runRitual: (id) => {
      const ritual = get().data.rituals.find((r) => r.id === id);
      if (!ritual || ritual.steps.length === 0) return;

      const timerStep = ritual.steps.find((s) => s.type === 'timer');
      const breathStep = ritual.steps.find((s) => s.type === 'breathing');

      if (timerStep) {
        get().setDuration(timerStep.duration);
        get().updateSettings({
          ...(timerStep.ambient ? { ambientSound: timerStep.ambient } : {}),
          ...(timerStep.bell ? { bellSound: timerStep.bell } : {})
        });
      }
      if (breathStep?.pattern) {
        get().updateSettings({ breathingPattern: breathStep.pattern });
      }
      set({ activeModal: breathStep ? 'breathing' : null });
      get().addToast(
        breathStep
          ? `Ritual "${ritual.name}": begin with breathing warm-up`
          : `Ritual "${ritual.name}" loaded — press Start`,
        'zen'
      );
    },

    deleteRitual: (id) => {
      const nextData: AppDataV2 = {
        ...get().data,
        rituals: get().data.rituals.filter((r) => r.id !== id)
      };
      persist(nextData);
      set({ data: nextData });
      get().addToast('Ritual deleted', 'info');
    },

    addCustomPattern: (pattern, name) => {
      const trimmed = pattern.trim();
      if (!/^\d+-\d+(-\d+)?(-\d+)?$/.test(trimmed)) {
        get().addToast('Invalid breathing ratio', 'warning');
        return;
      }
      const nextData: AppDataV2 = {
        ...get().data,
        customPatterns: [
          ...get().data.customPatterns,
          { id: `${Date.now()}`, name: name?.trim() || `Custom (${trimmed})`, pattern: trimmed }
        ]
      };
      persist(nextData);
      set({ data: nextData });
      get().updateSettings({ breathingPattern: trimmed });
      get().addToast(`Added breathing pattern ${trimmed}`, 'success');
    },

    deleteCustomPattern: (id) => {
      const nextData: AppDataV2 = {
        ...get().data,
        customPatterns: get().data.customPatterns.filter((p) => p.id !== id)
      };
      persist(nextData);
      set({ data: nextData });
    },

    saveCompletionReflection: (mood, notes) => {
      const comp = get().completion;
      if (!comp) return;
      const trimmed = notes.trim();
      const current = get().data;

      const updatedSessions = current.sessions.map((s) =>
        s.id === comp.session.id ? { ...s, mood, notes: trimmed || undefined } : s
      );

      const nextJournal =
        mood || trimmed
          ? [
              {
                id: `${Date.now()}`,
                sessionId: comp.session.id,
                date: comp.session.date,
                mood,
                notes: trimmed,
                prompt: comp.reflectionPrompt
              },
              ...current.journal
            ]
          : current.journal;

      const nextData: AppDataV2 = {
        ...current,
        sessions: updatedSessions,
        journal: nextJournal
      };
      persist(nextData);
      set({ data: nextData, completion: null });
    },

    dismissCompletion: () => {
      guidanceEngine.stop();
      set({ completion: null });
    },

    addGratitude: (text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const nextData: AppDataV2 = {
        ...get().data,
        gratitude: [
          { id: `${Date.now()}`, text: trimmed, date: new Date().toISOString() },
          ...get().data.gratitude
        ]
      };
      persist(nextData);
      set({ data: nextData });
      get().addToast('Gratitude saved', 'success');
    },

    deleteGratitude: (id) => {
      const nextData: AppDataV2 = {
        ...get().data,
        gratitude: get().data.gratitude.filter((g) => g.id !== id)
      };
      persist(nextData);
      set({ data: nextData });
    },

    clearHistory: () => {
      const nextData: AppDataV2 = {
        ...get().data,
        sessions: [],
        journal: []
      };
      persist(nextData);
      set({ data: nextData });
      get().addToast('Session history cleared', 'info');
    },

    exportData: () => exportAppDataJSON(get().data),

    importData: (rawJson, mode) => {
      const parsed = parseImportedData(rawJson);
      if (!parsed) {
        get().addToast('Invalid PulseDrift backup file', 'warning');
        return false;
      }
      const nextData = mode === 'merge' ? mergeAppData(get().data, parsed) : parsed;
      persist(nextData);
      audioEngine.setVolume(nextData.settings.volume);
      set({ data: nextData });
      get().addToast(
        mode === 'merge' ? 'Data merged successfully' : 'Data restored successfully',
        'success'
      );
      return true;
    },

    toggleFocusMode: (force) => {
      set((s) => ({ focusMode: force !== undefined ? force : !s.focusMode }));
    },

    setActiveModal: (modal) => {
      set({ activeModal: modal });
    },

    openConfirm: (dialog) => {
      set({ confirmDialog: dialog });
    },

    closeConfirm: () => {
      set({ confirmDialog: null });
    },

    addToast: (message, variant = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, variant }] }));
      setTimeout(() => {
        get().removeToast(id);
      }, 3500);
    },

    removeToast: (id) => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }
  };
});
