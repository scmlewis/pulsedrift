import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportAppDataJSON,
  loadAppData,
  mergeAppData,
  parseImportedData,
  STORAGE_KEY_V2
} from '../storage';

describe('Storage & V1 -> V2 Migration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates legacy v1 keys into unified v2 schema without losing data', () => {
    localStorage.setItem(
      'pulsedrift_settings',
      JSON.stringify({ theme: 'ocean', intervalBell: 5, breathingPattern: '4-7-8' })
    );
    localStorage.setItem('pulsedrift_volume', '0.5');
    localStorage.setItem('pulsedrift_bell', 'soft-gong');
    localStorage.setItem('pulsedrift_ambient', 'rain');
    localStorage.setItem('pulsedrift_intention', 'Stay grounded');
    localStorage.setItem(
      'pulsedrift_sessions',
      JSON.stringify([{ id: 1, date: '2026-05-01T08:00:00Z', duration: 600, completed: true }])
    );
    localStorage.setItem(
      'pulsedrift-templates',
      JSON.stringify([
        {
          id: 't1',
          name: 'Morning',
          duration: 900,
          bellSound: 'bell',
          ambientSound: 'wind',
          breathingPattern: '4-4'
        }
      ])
    );
    localStorage.setItem(
      'pulsedrift_gratitude',
      JSON.stringify([{ id: 'g1', text: 'Warm tea', date: '2026-05-01T09:00:00Z' }])
    );

    const data = loadAppData();
    expect(data.version).toBe(2);
    expect(data.settings.theme).toBe('ocean');
    expect(data.settings.volume).toBe(0.5);
    expect(data.settings.bellSound).toBe('soft-gong');
    expect(data.settings.ambientSound).toBe('rain');
    expect(data.intention).toBe('Stay grounded');
    expect(data.sessions).toHaveLength(1);
    expect(data.templates).toHaveLength(1);
    expect(data.gratitude).toHaveLength(1);
    expect(localStorage.getItem(STORAGE_KEY_V2)).not.toBeNull();
  });

  it('exports and re-imports v2 JSON and supports merging without duplicates', () => {
    const initial = loadAppData();
    initial.sessions.push({
      id: 's1',
      date: '2026-05-01T08:00:00Z',
      duration: 600,
      completed: true
    });

    const exported = exportAppDataJSON(initial);
    const parsed = parseImportedData(exported);
    expect(parsed).not.toBeNull();
    expect(parsed!.sessions).toHaveLength(1);

    const incoming = {
      ...parsed!,
      sessions: [
        ...parsed!.sessions,
        { id: 's2', date: '2026-05-02T08:00:00Z', duration: 900, completed: true }
      ]
    };

    const merged = mergeAppData(initial, incoming);
    expect(merged.sessions).toHaveLength(2);
    expect(merged.sessions[0].id).toBe('s2');
  });

  it('returns null on invalid JSON import', () => {
    expect(parseImportedData('not-json')).toBeNull();
    expect(parseImportedData('{}')).toBeNull();
  });
});
