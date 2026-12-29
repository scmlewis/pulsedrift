import type {
  AppDataV2,
  CustomBreathingPattern,
  GratitudeEntry,
  JournalEntry,
  Ritual,
  SessionRecord,
  SessionTemplate,
  ThemeId,
  BellSoundId,
  AmbientSoundId
} from '../types';
import { DEFAULT_GUIDED_SETTINGS, DEFAULT_SETTINGS } from './constants';

export const STORAGE_KEY_V2 = 'pulsedrift:v2';

const LEGACY_KEYS = {
  SETTINGS: 'pulsedrift_settings',
  SESSIONS: 'pulsedrift_sessions',
  VOLUME: 'pulsedrift_volume',
  BELL_SOUND: 'pulsedrift_bell',
  AMBIENT_SOUND: 'pulsedrift_ambient',
  INTENTION: 'pulsedrift_intention',
  TEMPLATES: 'pulsedrift-templates',
  JOURNAL: 'pulsedrift-journal',
  ACHIEVEMENTS: 'pulsedrift-achievements',
  GUIDED_SETTINGS: 'pulsedrift_guided_settings',
  CUSTOM_PATTERNS: 'pulsedrift_custom_patterns',
  RITUALS: 'pulsedrift_rituals',
  GRATITUDE: 'pulsedrift_gratitude'
} as const;

export function createDefaultAppData(): AppDataV2 {
  return {
    version: 2,
    settings: { ...DEFAULT_SETTINGS },
    guided: { ...DEFAULT_GUIDED_SETTINGS },
    intention: '',
    sessions: [],
    templates: [],
    rituals: [],
    journal: [],
    gratitude: [],
    achievements: [],
    customPatterns: []
  };
}

function safeParseJSON<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeSessions(raw: unknown): SessionRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id ?? `legacy-${idx}-${Date.now()}`),
      date: typeof item.date === 'string' ? item.date : new Date().toISOString(),
      duration: typeof item.duration === 'number' && item.duration > 0 ? item.duration : 600,
      completed: item.completed !== false,
      intention: typeof item.intention === 'string' ? item.intention : null,
      mood:
        item.mood === 'peaceful' ||
        item.mood === 'focused' ||
        item.mood === 'neutral' ||
        item.mood === 'restless'
          ? item.mood
          : null,
      notes: typeof item.notes === 'string' ? item.notes : undefined
    }));
}

function normalizeTemplates(raw: unknown): SessionTemplate[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id ?? `tpl-${idx}`),
      name: typeof item.name === 'string' ? item.name : 'Untitled Template',
      duration: typeof item.duration === 'number' && item.duration > 0 ? item.duration : 600,
      bellSound: (typeof item.bellSound === 'string' ? item.bellSound : 'singing-bowl') as BellSoundId,
      ambientSound: (typeof item.ambientSound === 'string' ? item.ambientSound : 'silence') as AmbientSoundId,
      breathingPattern: typeof item.breathingPattern === 'string' ? item.breathingPattern : '4-4',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
    }));
}

function normalizeRituals(raw: unknown): Ritual[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id ?? `rit-${idx}`),
      name: typeof item.name === 'string' ? item.name : 'Untitled Ritual',
      steps: Array.isArray(item.steps) ? item.steps : [],
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
    }));
}

function normalizeJournal(raw: unknown): JournalEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id ?? `jrn-${idx}`),
      sessionId: item.sessionId ? String(item.sessionId) : undefined,
      date: typeof item.date === 'string' ? item.date : new Date().toISOString(),
      mood:
        item.mood === 'peaceful' ||
        item.mood === 'focused' ||
        item.mood === 'neutral' ||
        item.mood === 'restless'
          ? item.mood
          : null,
      notes: typeof item.notes === 'string' ? item.notes : '',
      prompt: typeof item.prompt === 'string' ? item.prompt : undefined
    }));
}

function normalizeGratitude(raw: unknown): GratitudeEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id ?? `grat-${idx}`),
      text: typeof item.text === 'string' ? item.text : '',
      date: typeof item.date === 'string' ? item.date : new Date().toISOString()
    }))
    .filter((g) => g.text.length > 0);
}

function normalizeCustomPatterns(raw: unknown): CustomBreathingPattern[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): CustomBreathingPattern | null => {
      if (typeof item === 'string') {
        return { id: `pat-${idx}`, name: `Custom (${item})`, pattern: item };
      }
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const pattern = typeof obj.pattern === 'string' ? obj.pattern : '';
        if (!pattern) return null;
        return {
          id: String(obj.id ?? `pat-${idx}`),
          name: typeof obj.name === 'string' ? obj.name : `Custom (${pattern})`,
          pattern
        };
      }
      return null;
    })
    .filter((p): p is CustomBreathingPattern => p !== null);
}

/**
 * Migrate legacy v1 localStorage keys into the unified v2 schema.
 * Non-destructive: leaves legacy keys untouched until overwritten or cleared.
 */
export function migrateLegacyV1Data(storage: Storage = window.localStorage): AppDataV2 | null {
  const hasAnyLegacy = Object.values(LEGACY_KEYS).some((key) => storage.getItem(key) !== null);
  if (!hasAnyLegacy) return null;

  const base = createDefaultAppData();

  const legacySettings = safeParseJSON<Record<string, unknown>>(
    storage.getItem(LEGACY_KEYS.SETTINGS),
    {}
  );
  const rawVolume = storage.getItem(LEGACY_KEYS.VOLUME);
  const rawBell = storage.getItem(LEGACY_KEYS.BELL_SOUND);
  const rawAmbient = storage.getItem(LEGACY_KEYS.AMBIENT_SOUND);
  const rawIntention = storage.getItem(LEGACY_KEYS.INTENTION);

  base.settings = {
    ...base.settings,
    intervalBell:
      typeof legacySettings.intervalBell === 'number'
        ? legacySettings.intervalBell
        : base.settings.intervalBell,
    breathingPattern:
      typeof legacySettings.breathingPattern === 'string'
        ? legacySettings.breathingPattern
        : base.settings.breathingPattern,
    notifications:
      typeof legacySettings.notifications === 'boolean'
        ? legacySettings.notifications
        : base.settings.notifications,
    autoBreathing:
      typeof legacySettings.autoBreathing === 'boolean'
        ? legacySettings.autoBreathing
        : base.settings.autoBreathing,
    theme: (typeof legacySettings.theme === 'string'
      ? legacySettings.theme
      : 'default') as ThemeId,
    volume: rawVolume !== null && !Number.isNaN(parseFloat(rawVolume))
      ? Math.min(1, Math.max(0, parseFloat(rawVolume)))
      : base.settings.volume,
    bellSound: (rawBell || base.settings.bellSound) as BellSoundId,
    ambientSound: (rawAmbient || base.settings.ambientSound) as AmbientSoundId
  };

  const legacyGuided = safeParseJSON<Record<string, unknown>>(
    storage.getItem(LEGACY_KEYS.GUIDED_SETTINGS),
    {}
  );
  base.guided = {
    ...base.guided,
    breathingGuidanceEnabled:
      typeof legacyGuided.breathingGuidanceEnabled === 'boolean'
        ? legacyGuided.breathingGuidanceEnabled
        : base.guided.breathingGuidanceEnabled,
    mantraEnabled:
      typeof legacyGuided.mantraEnabled === 'boolean'
        ? legacyGuided.mantraEnabled
        : base.guided.mantraEnabled,
    mantraText:
      typeof legacyGuided.mantraText === 'string'
        ? legacyGuided.mantraText
        : base.guided.mantraText,
    mantraIntervalMs:
      typeof legacyGuided.mantraInterval === 'number'
        ? legacyGuided.mantraInterval
        : base.guided.mantraIntervalMs,
    voiceURI:
      typeof legacyGuided.voiceURI === 'string' ? legacyGuided.voiceURI : base.guided.voiceURI,
    voiceRate:
      typeof legacyGuided.voiceRate === 'number' ? legacyGuided.voiceRate : base.guided.voiceRate
  };

  base.intention = rawIntention ?? '';
  base.sessions = normalizeSessions(safeParseJSON(storage.getItem(LEGACY_KEYS.SESSIONS), []));
  base.templates = normalizeTemplates(safeParseJSON(storage.getItem(LEGACY_KEYS.TEMPLATES), []));
  base.rituals = normalizeRituals(safeParseJSON(storage.getItem(LEGACY_KEYS.RITUALS), []));
  base.journal = normalizeJournal(safeParseJSON(storage.getItem(LEGACY_KEYS.JOURNAL), []));
  base.gratitude = normalizeGratitude(safeParseJSON(storage.getItem(LEGACY_KEYS.GRATITUDE), []));

  const rawAch = safeParseJSON<unknown>(storage.getItem(LEGACY_KEYS.ACHIEVEMENTS), []);
  base.achievements = Array.isArray(rawAch) ? rawAch.map(String) : [];

  base.customPatterns = normalizeCustomPatterns(
    safeParseJSON(storage.getItem(LEGACY_KEYS.CUSTOM_PATTERNS), [])
  );

  return base;
}

export function loadAppData(storage: Storage = window.localStorage): AppDataV2 {
  try {
    const rawV2 = storage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<AppDataV2>;
      const defaults = createDefaultAppData();
      return {
        version: 2,
        settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
        guided: { ...defaults.guided, ...(parsed.guided ?? {}) },
        intention: typeof parsed.intention === 'string' ? parsed.intention : '',
        sessions: normalizeSessions(parsed.sessions),
        templates: normalizeTemplates(parsed.templates),
        rituals: normalizeRituals(parsed.rituals),
        journal: normalizeJournal(parsed.journal),
        gratitude: normalizeGratitude(parsed.gratitude),
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements.map(String) : [],
        customPatterns: normalizeCustomPatterns(parsed.customPatterns)
      };
    }

    const migrated = migrateLegacyV1Data(storage);
    if (migrated) {
      saveAppData(migrated, storage);
      return migrated;
    }
  } catch (err) {
    console.warn('Failed to load PulseDrift data, using defaults:', err);
  }

  return createDefaultAppData();
}

export function saveAppData(data: AppDataV2, storage: Storage = window.localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY_V2, JSON.stringify(data));
    return true;
  } catch (err) {
    console.warn('Failed to save PulseDrift data:', err);
    return false;
  }
}

export function exportAppDataJSON(data: AppDataV2): string {
  return JSON.stringify(
    {
      app: 'PulseDrift',
      exportVersion: '2.0',
      exportedAt: new Date().toISOString(),
      data
    },
    null,
    2
  );
}

/**
 * Parse both v2 exports and legacy v1 exports cleanly.
 */
export function parseImportedData(rawJson: string): AppDataV2 | null {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    // v2 format
    if (parsed.data && typeof parsed.data === 'object') {
      const d = parsed.data as Partial<AppDataV2>;
      const defaults = createDefaultAppData();
      return {
        version: 2,
        settings: { ...defaults.settings, ...(d.settings ?? {}) },
        guided: { ...defaults.guided, ...(d.guided ?? {}) },
        intention: typeof d.intention === 'string' ? d.intention : '',
        sessions: normalizeSessions(d.sessions),
        templates: normalizeTemplates(d.templates),
        rituals: normalizeRituals(d.rituals),
        journal: normalizeJournal(d.journal),
        gratitude: normalizeGratitude(d.gratitude),
        achievements: Array.isArray(d.achievements) ? d.achievements.map(String) : [],
        customPatterns: normalizeCustomPatterns(d.customPatterns)
      };
    }

    // Legacy v1 flat export format
    if ('sessions' in parsed || 'settings' in parsed || 'templates' in parsed) {
      const defaults = createDefaultAppData();
      return {
        version: 2,
        settings: {
          ...defaults.settings,
          ...((parsed.settings as Partial<AppDataV2['settings']>) ?? {})
        },
        guided: defaults.guided,
        intention: typeof parsed.intention === 'string' ? parsed.intention : '',
        sessions: normalizeSessions(parsed.sessions),
        templates: normalizeTemplates(parsed.templates),
        rituals: normalizeRituals(parsed.rituals),
        journal: normalizeJournal(parsed.journal),
        gratitude: normalizeGratitude(parsed.gratitude),
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements.map(String) : [],
        customPatterns: normalizeCustomPatterns(parsed.customPatterns)
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function mergeAppData(current: AppDataV2, incoming: AppDataV2): AppDataV2 {
  const dedupeById = <T extends { id: string }>(a: T[], b: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of a) map.set(item.id, item);
    for (const item of b) map.set(item.id, item);
    return Array.from(map.values());
  };

  return {
    version: 2,
    settings: { ...current.settings, ...incoming.settings },
    guided: { ...current.guided, ...incoming.guided },
    intention: incoming.intention || current.intention,
    sessions: dedupeById(current.sessions, incoming.sessions).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    ),
    templates: dedupeById(current.templates, incoming.templates),
    rituals: dedupeById(current.rituals, incoming.rituals),
    journal: dedupeById(current.journal, incoming.journal),
    gratitude: dedupeById(current.gratitude, incoming.gratitude),
    achievements: Array.from(new Set([...current.achievements, ...incoming.achievements])),
    customPatterns: dedupeById(current.customPatterns, incoming.customPatterns)
  };
}
