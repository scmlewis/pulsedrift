import type { CustomAudioMeta } from '../types';

const DB_NAME = 'pulsedrift-audio-db';
const DB_VERSION = 1;
const STORE_NAME = 'custom-sounds';

interface StoredAudioRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  createdAt: string;
  blob: Blob;
}

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomAudioFile(file: File): Promise<CustomAudioMeta | null> {
  const db = await openAudioDb();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const name = file.name.replace(/\.[^.]+$/, '');
  const record: StoredAudioRecord = {
    id,
    name,
    size: file.size,
    type: file.type,
    createdAt: new Date().toISOString(),
    blob: file
  };

  if (!db) {
    return { id, name, size: file.size, type: file.type, createdAt: record.createdAt };
  }

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () =>
      resolve({ id, name, size: file.size, type: file.type, createdAt: record.createdAt });
    tx.onerror = () => resolve(null);
  });
}

export async function listCustomAudioMeta(): Promise<CustomAudioMeta[]> {
  const db = await openAudioDb();
  if (!db) return [];

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const records = (req.result as StoredAudioRecord[]) ?? [];
      resolve(
        records.map(({ id, name, size, type, createdAt }) => ({
          id,
          name,
          size,
          type,
          createdAt
        }))
      );
    };
    req.onerror = () => resolve([]);
  });
}

export async function getCustomAudioBlob(id: string): Promise<Blob | null> {
  const db = await openAudioDb();
  if (!db) return null;

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      const record = req.result as StoredAudioRecord | undefined;
      resolve(record?.blob ?? null);
    };
    req.onerror = () => resolve(null);
  });
}

export async function deleteCustomAudioFile(id: string): Promise<boolean> {
  const db = await openAudioDb();
  if (!db) return true;

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}
