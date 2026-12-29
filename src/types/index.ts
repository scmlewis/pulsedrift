export type ThemeId = 'default' | 'ocean' | 'forest' | 'sunset' | 'light';

export type BellSoundId = 'singing-bowl' | 'soft-gong' | 'bell' | 'silence';

export type BuiltinAmbientSoundId =
  | 'silence'
  | 'rain'
  | 'waves'
  | 'forest'
  | 'wind'
  | 'zen'
  | 'fire'
  | 'brownNoise'
  | 'chants';

export type AmbientSoundId = BuiltinAmbientSoundId | `custom_${string}`;

export type MoodId = 'anxious' | 'stressed' | 'restless' | 'sad' | 'tired' | 'calm';

export type PostSessionMood = 'peaceful' | 'focused' | 'neutral' | 'restless';

export type BreathingPhaseName = 'idle' | 'inhale' | 'hold' | 'exhale' | 'hold2';

export interface BreathingPhase {
  name: Exclude<BreathingPhaseName, 'idle'>;
  label: string;
  duration: number;
}

export interface CustomBreathingPattern {
  id: string;
  name: string;
  pattern: string; // e.g., "4-4-4-4"
}

export interface SessionRecord {
  id: string;
  date: string; // ISO string
  duration: number; // seconds
  completed: boolean;
  intention?: string | null;
  mood?: PostSessionMood | null;
  notes?: string;
}

export interface JournalEntry {
  id: string;
  sessionId?: string;
  date: string;
  mood: PostSessionMood | null;
  notes: string;
  prompt?: string;
}

export interface GratitudeEntry {
  id: string;
  text: string;
  date: string;
}

export interface SessionTemplate {
  id: string;
  name: string;
  duration: number;
  bellSound: BellSoundId;
  ambientSound: AmbientSoundId;
  breathingPattern: string;
  createdAt: string;
}

export interface RitualStep {
  type: 'breathing' | 'timer';
  duration: number; // seconds
  pattern?: string;
  ambient?: AmbientSoundId;
  bell?: BellSoundId;
}

export interface Ritual {
  id: string;
  name: string;
  steps: RitualStep[];
  createdAt: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface CustomAudioMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  createdAt: string;
}

export interface AppSettings {
  theme: ThemeId;
  bellSound: BellSoundId;
  ambientSound: AmbientSoundId;
  volume: number; // 0 to 1
  intervalBell: number; // minutes, 0 = off
  breathingPattern: string;
  autoBreathing: boolean;
  notifications: boolean;
  wakeLock: boolean;
}

export interface GuidedSettings {
  breathingGuidanceEnabled: boolean;
  mantraEnabled: boolean;
  mantraText: string;
  mantraIntervalMs: number;
  voiceURI: string;
  voiceRate: number;
}

export interface AppDataV2 {
  version: 2;
  settings: AppSettings;
  guided: GuidedSettings;
  intention: string;
  sessions: SessionRecord[];
  templates: SessionTemplate[];
  rituals: Ritual[];
  journal: JournalEntry[];
  gratitude: GratitudeEntry[];
  achievements: string[];
  customPatterns: CustomBreathingPattern[];
}

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'zen';
}
