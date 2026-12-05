'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAppState } from '@/context/AppStateContext';
import { todayISO } from '@/lib/format';
import { downloadTextFile } from '@/lib/ics';

export default function SettingsPage() {
  const {
    snapshot,
    metrics,
    hasData,
    clearAllData,
    exportJsonBackup,
    importJsonBackup,
  } = useAppState();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [swActive, setSwActive] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        setSwActive(Boolean(reg?.active));
      });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleDownloadBackup = () => {
    setErrorMessage(null);
    const json = exportJsonBackup();
    downloadTextFile(
      `autopay-tracker-backup-${todayISO()}.json`,
      json,
      'application/json;charset=utf-8'
    );
    setStatusMessage('Downloaded your local data backup (.json).');
  };

  const handleImportBackup = async (file: File | null) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) return;
    const text = await file.text();
    const res = await importJsonBackup(text);
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Could not import that backup file.');
      return;
    }
    setStatusMessage('Backup restored successfully to this device.');
  };

  const handleConfirmDelete = async () => {
    setErrorMessage(null);
    await clearAllData();
    setConfirmDelete(false);
    setStatusMessage('All data has been permanently deleted from this device.');
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Privacy &amp; settings
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage your local data, move between devices, or wipe everything in one click.
          </p>
        </div>

        {statusMessage && (
          <div
            role="status"
            data-testid="settings-status"
            className="flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm font-medium text-ink"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Privacy & Trust Badge */}
        <section
          id="privacy"
          aria-labelledby="privacy-heading"
          className="rounded-2xl border border-accent-border bg-surface p-5 shadow-sm sm:p-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Everything stays on this device
          </div>
          <h2 id="privacy-heading" className="mt-3 text-lg font-bold text-ink">
            Zero servers, zero APIs, zero tracking
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Autopay Tracker is a static web application with no backend database and no LLM calls.
            Every bank SMS, Android XML backup, and bank statement CSV you import is parsed by a
            deterministic rules engine running inside your browser and stored only in this
            browser&apos;s local IndexedDB storage. Fonts are self-hosted, analytics are absent, and
            zero bytes of your financial data ever cross the network.
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-ink-muted">Stored messages</dt>
              <dd data-testid="stored-message-count" className="mt-0.5 font-mono text-sm font-bold text-ink">
                {snapshot.messages.length}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Active autopays</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-ink">
                {metrics.activeCount}
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-ink-muted">Offline status</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-ink">
                {isOnline ? (
                  <Wifi className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                )}
                <span>
                  {isOnline ? 'Online' : 'Offline mode'} ·{' '}
                  {swActive ? 'Ready offline' : 'Caching app'}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        {/* Export / Import JSON */}
        <section
          aria-labelledby="backup-heading"
          className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm sm:p-6"
        >
          <h2 id="backup-heading" className="text-base font-bold text-ink">
            Move your data between devices
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Export a portable JSON backup of your messages, edits, and manual subscriptions, or
            restore a backup exported earlier.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              id="btn-download-json"
              onClick={handleDownloadBackup}
              disabled={!hasData}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download my data (.json)
            </button>

            <label
              htmlFor="json-backup-input"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-accent" aria-hidden="true" />
              Restore from backup (.json)
            </label>
            <input
              id="json-backup-input"
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportBackup(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </div>
        </section>

        {/* Delete all data */}
        <section
          aria-labelledby="danger-heading"
          className="rounded-2xl border border-red-200 bg-surface p-5 shadow-sm sm:p-6"
        >
          <h2 id="danger-heading" className="text-base font-bold text-red-900">
            Delete all my data
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Permanently erases all imported messages, edits, and manual subscriptions from this
            browser&apos;s IndexedDB and localStorage.
          </p>

          {!confirmDelete ? (
            <button
              type="button"
              id="btn-delete-all"
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete all my data
            </button>
          ) : (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-950">
                Are you sure? This cannot be undone unless you downloaded a JSON backup.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  id="btn-confirm-delete-all"
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Yes, permanently delete everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {!hasData && (
            <p className="mt-3 text-xs text-ink-muted">
              Storage is currently empty.{' '}
              <Link href="/import" className="font-semibold text-accent hover:underline">
                Import messages
              </Link>{' '}
              or{' '}
              <Link href="/" className="font-semibold text-accent hover:underline">
                try sample data
              </Link>
              .
            </p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
