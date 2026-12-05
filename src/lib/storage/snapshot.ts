import type { AppDataSnapshot } from '../types';

export function createEmptySnapshot(): AppDataSnapshot {
  return {
    version: 1,
    isSampleData: false,
    messages: [],
    overrides: {},
    manualSubscriptions: [],
    lastImport: null,
  };
}

export function serializeSnapshot(snapshot: AppDataSnapshot): string {
  return JSON.stringify(snapshot, null, 2);
}

/**
 * Validate and parse a user-exported JSON backup file for cross-device portability.
 */
export function parseSnapshotJson(jsonText: string): {
  snapshot: AppDataSnapshot | null;
  error: string | null;
} {
  try {
    const raw: unknown = JSON.parse(jsonText);
    if (!raw || typeof raw !== 'object') {
      return { snapshot: null, error: 'Backup file must be a JSON object.' };
    }
    const obj = raw as Record<string, unknown>;
    if (obj.version !== 1) {
      return { snapshot: null, error: 'Unsupported backup version.' };
    }
    if (!Array.isArray(obj.messages) || !Array.isArray(obj.manualSubscriptions)) {
      return { snapshot: null, error: 'Backup file is missing required messages or subscriptions lists.' };
    }
    const overrides =
      obj.overrides && typeof obj.overrides === 'object' && !Array.isArray(obj.overrides)
        ? (obj.overrides as AppDataSnapshot['overrides'])
        : {};

    const snapshot: AppDataSnapshot = {
      version: 1,
      isSampleData: Boolean(obj.isSampleData),
      messages: obj.messages as AppDataSnapshot['messages'],
      overrides,
      manualSubscriptions: obj.manualSubscriptions as AppDataSnapshot['manualSubscriptions'],
      lastImport:
        obj.lastImport && typeof obj.lastImport === 'object'
          ? (obj.lastImport as AppDataSnapshot['lastImport'])
          : null,
    };

    return { snapshot, error: null };
  } catch {
    return { snapshot: null, error: 'Could not read JSON file. Please check the file and try again.' };
  }
}
