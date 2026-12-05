'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { computeDashboardMetrics, type DashboardMetrics } from '@/lib/detect/analytics';
import { detectRecurringSubscriptions } from '@/lib/detect';
import { todayISO } from '@/lib/format';
import { parseMessages } from '@/lib/parser';
import { clearStoredSnapshot, loadSnapshot, saveSnapshot } from '@/lib/storage/idb';
import {
  createEmptySnapshot,
  parseSnapshotJson,
  serializeSnapshot,
} from '@/lib/storage/snapshot';
import type {
  AppDataSnapshot,
  ImportSource,
  ImportSummary,
  ManualSubscription,
  ParsedMessage,
  RawMessage,
  RecurringSubscription,
  SubscriptionOverride,
} from '@/lib/types';

interface AppStateContextValue {
  snapshot: AppDataSnapshot;
  isHydrated: boolean;
  hasData: boolean;
  parsedMessages: ParsedMessage[];
  subscriptions: RecurringSubscription[];
  metrics: DashboardMetrics;
  loadSampleData: () => Promise<ImportSummary>;
  importMessages: (
    messages: RawMessage[],
    source: ImportSource,
    mode?: 'replace' | 'merge'
  ) => Promise<ImportSummary>;
  updateOverride: (id: string, patch: Omit<SubscriptionOverride, 'id'>) => Promise<void>;
  restoreDismissed: () => Promise<void>;
  addManualSubscription: (
    input: Omit<ManualSubscription, 'id' | 'createdAt'>
  ) => Promise<ManualSubscription>;
  deleteManualSubscription: (id: string) => Promise<void>;
  clearAllData: () => Promise<void>;
  exportJsonBackup: () => string;
  importJsonBackup: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<AppDataSnapshot>(() => createEmptySnapshot());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    loadSnapshot().then((loaded) => {
      if (active) {
        setSnapshot(loaded);
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(async (next: AppDataSnapshot) => {
    setSnapshot(next);
    await saveSnapshot(next);
  }, []);

  const referenceDate = todayISO();

  const parsedMessages = useMemo(
    () => parseMessages(snapshot.messages),
    [snapshot.messages]
  );

  const subscriptions = useMemo(
    () =>
      detectRecurringSubscriptions(parsedMessages, {
        referenceDateISO: referenceDate,
        overrides: snapshot.overrides,
        manualSubscriptions: snapshot.manualSubscriptions,
      }),
    [parsedMessages, referenceDate, snapshot.overrides, snapshot.manualSubscriptions]
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(subscriptions, referenceDate),
    [subscriptions, referenceDate]
  );

  const hasData =
    snapshot.messages.length > 0 || snapshot.manualSubscriptions.length > 0;

  const computeSummary = useCallback(
    (
      nextMessages: RawMessage[],
      nextOverrides: Record<string, SubscriptionOverride>,
      nextManuals: ManualSubscription[],
      source: ImportSource,
      totalMessagesRead: number
    ): ImportSummary => {
      const parsed = parseMessages(nextMessages);
      const detected = detectRecurringSubscriptions(parsed, {
        referenceDateISO: referenceDate,
        overrides: nextOverrides,
        manualSubscriptions: nextManuals,
      });
      const m = computeDashboardMetrics(detected, referenceDate);
      return {
        totalMessagesRead,
        recurringCount: m.activeCount,
        monthlyTotal: m.monthlyTotal,
        source,
        importedAt: new Date().toISOString(),
      };
    },
    [referenceDate]
  );

  const loadSampleData = useCallback(async (): Promise<ImportSummary> => {
    const { generateSampleDataset } = await import('@/lib/sample/dataset');
    const sample = generateSampleDataset(referenceDate);
    const summary = computeSummary(sample.messages, {}, [], 'sample', sample.messages.length);
    const next: AppDataSnapshot = {
      version: 1,
      isSampleData: true,
      messages: sample.messages,
      overrides: {},
      manualSubscriptions: [],
      lastImport: summary,
    };
    await persist(next);
    return summary;
  }, [computeSummary, persist, referenceDate]);

  const importMessages = useCallback(
    async (
      incoming: RawMessage[],
      source: ImportSource,
      mode: 'replace' | 'merge' = 'replace'
    ): Promise<ImportSummary> => {
      const baseMessages =
        mode === 'merge' && !snapshot.isSampleData ? snapshot.messages : [];
      const seenKeys = new Set(
        baseMessages.map((m) => `${m.sender ?? ''}|${m.timestamp ?? ''}|${m.body}`)
      );
      const merged = [...baseMessages];
      let nextIdx = merged.length + 1;

      for (const msg of incoming) {
        const key = `${msg.sender ?? ''}|${msg.timestamp ?? ''}|${msg.body}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          merged.push({ ...msg, id: `${source}-${nextIdx++}` });
        }
      }

      const nextOverrides = mode === 'merge' && !snapshot.isSampleData ? snapshot.overrides : {};
      const nextManuals =
        mode === 'merge' && !snapshot.isSampleData ? snapshot.manualSubscriptions : [];

      const summary = computeSummary(
        merged,
        nextOverrides,
        nextManuals,
        source,
        incoming.length
      );

      const next: AppDataSnapshot = {
        version: 1,
        isSampleData: false,
        messages: merged,
        overrides: nextOverrides,
        manualSubscriptions: nextManuals,
        lastImport: summary,
      };
      await persist(next);
      return summary;
    },
    [computeSummary, persist, snapshot.isSampleData, snapshot.manualSubscriptions, snapshot.messages, snapshot.overrides]
  );

  const updateOverride = useCallback(
    async (id: string, patch: Omit<SubscriptionOverride, 'id'>) => {
      const existing = snapshot.overrides[id] ?? { id };
      const updated: SubscriptionOverride = { ...existing, ...patch, id };
      const next: AppDataSnapshot = {
        ...snapshot,
        overrides: {
          ...snapshot.overrides,
          [id]: updated,
        },
      };
      await persist(next);
    },
    [persist, snapshot]
  );

  const restoreDismissed = useCallback(async () => {
    const nextOverrides: Record<string, SubscriptionOverride> = {};
    for (const [k, v] of Object.entries(snapshot.overrides)) {
      nextOverrides[k] = { ...v, isDismissed: false };
    }
    await persist({ ...snapshot, overrides: nextOverrides });
  }, [persist, snapshot]);

  const addManualSubscription = useCallback(
    async (
      input: Omit<ManualSubscription, 'id' | 'createdAt'>
    ): Promise<ManualSubscription> => {
      const created: ManualSubscription = {
        ...input,
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      const next: AppDataSnapshot = {
        ...snapshot,
        manualSubscriptions: [...snapshot.manualSubscriptions, created],
      };
      await persist(next);
      return created;
    },
    [persist, snapshot]
  );

  const deleteManualSubscription = useCallback(
    async (id: string) => {
      const nextOverrides = { ...snapshot.overrides };
      delete nextOverrides[id];
      const next: AppDataSnapshot = {
        ...snapshot,
        overrides: nextOverrides,
        manualSubscriptions: snapshot.manualSubscriptions.filter((m) => m.id !== id),
      };
      await persist(next);
    },
    [persist, snapshot]
  );

  const clearAllData = useCallback(async () => {
    await clearStoredSnapshot();
    setSnapshot(createEmptySnapshot());
  }, []);

  const exportJsonBackup = useCallback(() => serializeSnapshot(snapshot), [snapshot]);

  const importJsonBackup = useCallback(
    async (jsonText: string): Promise<{ ok: boolean; error?: string }> => {
      const { snapshot: parsed, error } = parseSnapshotJson(jsonText);
      if (!parsed || error) {
        return { ok: false, error: error ?? 'Invalid backup file.' };
      }
      await persist(parsed);
      return { ok: true };
    },
    [persist]
  );

  const value = useMemo<AppStateContextValue>(
    () => ({
      snapshot,
      isHydrated,
      hasData,
      parsedMessages,
      subscriptions,
      metrics,
      loadSampleData,
      importMessages,
      updateOverride,
      restoreDismissed,
      addManualSubscription,
      deleteManualSubscription,
      clearAllData,
      exportJsonBackup,
      importJsonBackup,
    }),
    [
      snapshot,
      isHydrated,
      hasData,
      parsedMessages,
      subscriptions,
      metrics,
      loadSampleData,
      importMessages,
      updateOverride,
      restoreDismissed,
      addManualSubscription,
      deleteManualSubscription,
      clearAllData,
      exportJsonBackup,
      importJsonBackup,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
