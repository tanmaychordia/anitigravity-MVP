import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppDataSnapshot } from '../types';
import { createEmptySnapshot } from './snapshot';

const DB_NAME = 'autopay-tracker-db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const SNAPSHOT_KEY = 'snapshot';
const LS_FALLBACK_KEY = 'autopay_tracker_snapshot_v1';

interface AutopayDB extends DBSchema {
  app_state: {
    key: string;
    value: AppDataSnapshot;
  };
}

let dbPromise: Promise<IDBPDatabase<AutopayDB>> | null = null;

function getDB(): Promise<IDBPDatabase<AutopayDB>> | null {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return null;
  }
  if (!dbPromise) {
    dbPromise = openDB<AutopayDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadSnapshot(): Promise<AppDataSnapshot> {
  try {
    const db = await getDB();
    if (db) {
      const saved = await db.get(STORE_NAME, SNAPSHOT_KEY);
      if (saved && saved.version === 1) {
        return saved;
      }
    }
  } catch {
    // Fall back to localStorage below
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppDataSnapshot;
        if (parsed && parsed.version === 1) return parsed;
      }
    } catch {
      // Ignore corrupted localStorage
    }
  }

  return createEmptySnapshot();
}

export async function saveSnapshot(snapshot: AppDataSnapshot): Promise<void> {
  try {
    const db = await getDB();
    if (db) {
      await db.put(STORE_NAME, snapshot, SNAPSHOT_KEY);
      return;
    }
  } catch {
    // Fall back to localStorage below
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota errors
    }
  }
}

export async function clearStoredSnapshot(): Promise<void> {
  try {
    const db = await getDB();
    if (db) {
      await db.clear(STORE_NAME);
    }
  } catch {
    // Ignore IDB clear errors
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LS_FALLBACK_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
