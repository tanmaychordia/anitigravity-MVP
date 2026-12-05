'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ExternalLink,
  EyeOff,
  LifeBuoy,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { RailBadge } from '@/components/RailBadge';
import { useAppState } from '@/context/AppStateContext';
import { formatFullDate, formatINR } from '@/lib/format';
import { getCancelGuide } from '@/lib/guides/cancelGuides';
import { downloadTextFile, generateSubscriptionIcs } from '@/lib/ics';
import {
  CADENCE_LABELS,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  type Category,
  type UserIntent,
} from '@/lib/types';

function SubscriptionDetailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get('id') ?? '';

  const {
    isHydrated,
    subscriptions,
    metrics,
    updateOverride,
    deleteManualSubscription,
  } = useAppState();

  const sub = subscriptions.find((s) => s.id === id);

  const [nameInput, setNameInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<Category>('other');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (sub) {
      setNameInput(sub.merchantName);
      setCategoryInput(sub.category);
    }
  }, [sub]);

  if (!isHydrated) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  if (!sub) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-surface p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-ink">Subscription not found</h1>
        <p className="mt-2 text-sm text-ink-muted">
          It may have been removed or cleared from this device.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </div>
    );
  }

  const cancelGuide = getCancelGuide(sub.cancelGuideId);
  const railFallbackGuide =
    sub.rail === 'upi_autopay' && cancelGuide.id !== 'upi-autopay'
      ? getCancelGuide('upi-autopay')
      : sub.rail === 'card_si' && cancelGuide.id !== 'card-si'
        ? getCancelGuide('card-si')
        : null;

  const handleExportIcs = () => {
    const ics = generateSubscriptionIcs(sub);
    const slug = sub.merchantName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug}-reminder.ics`, ics, 'text/calendar;charset=utf-8');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateOverride(sub.id, {
      customName: nameInput.trim() || sub.merchantName,
      category: categoryInput,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSetIntent = async (intent: UserIntent) => {
    const next = sub.userIntent === intent ? 'none' : intent;
    await updateOverride(sub.id, { userIntent: next });
  };

  const handleMarkFalsePositive = async () => {
    await updateOverride(sub.id, { isDismissed: true });
    router.push('/dashboard');
  };

  const handleDeleteManual = async () => {
    await deleteManualSubscription(sub.id);
    router.push('/dashboard');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>

        {sub.status === 'active' && sub.nextDebitDate && (
          <button
            type="button"
            id="btn-export-sub-ics"
            onClick={handleExportIcs}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-3.5 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50"
          >
            <CalendarPlus className="h-4 w-4 text-accent" aria-hidden="true" />
            Add reminder (.ics)
          </button>
        )}
      </div>

      {/* Header card */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-sm font-bold text-accent"
            >
              {sub.logoInitial}
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {sub.merchantName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span>{CATEGORY_LABELS[sub.category]}</span>
                <span>·</span>
                <span>{CADENCE_LABELS[sub.cadence]}</span>
                <span>·</span>
                <RailBadge rail={sub.rail} />
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-2xl font-bold text-ink tabular-nums-inr">
              {formatINR(sub.currentAmount)}
            </p>
            <p className="text-xs text-ink-muted">
              {sub.cadence === 'monthly'
                ? 'per month'
                : `≈ ${formatINR(sub.monthlyNormalizedAmount)}/month`}
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-ink-muted">Next debit</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {sub.nextDebitDate ? formatFullDate(sub.nextDebitDate) : 'None (inactive)'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Detection confidence</dt>
            <dd className="mt-0.5 font-semibold capitalize text-ink">{sub.confidence}</dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-ink-muted">Why detected</dt>
            <dd className="mt-0.5 font-medium text-ink">{sub.confidenceReason}</dd>
          </div>
        </dl>

        {sub.priceChange && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950">
            <TrendingUp className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span>{sub.priceChange.summary}</span>
          </div>
        )}

        {/* Quick Keep / Plan to cancel / Not sure controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-ink-muted">Your plan:</span>
            <button
              type="button"
              id="btn-intent-keep"
              onClick={() => void handleSetIntent('keep')}
              className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                sub.userIntent === 'keep'
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-300 bg-white text-ink hover:bg-slate-50'
              }`}
            >
              Keep
            </button>
            <button
              type="button"
              id="btn-intent-cancel"
              onClick={() => void handleSetIntent('plan_to_cancel')}
              className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                sub.userIntent === 'plan_to_cancel'
                  ? 'border-red-700 bg-red-700 text-white'
                  : 'border-slate-300 bg-white text-ink hover:bg-slate-50'
              }`}
            >
              Plan to cancel
            </button>
            <button
              type="button"
              id="btn-intent-unsure"
              onClick={() => void handleSetIntent('not_sure')}
              className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                sub.userIntent === 'not_sure'
                  ? 'border-amber-700 bg-amber-700 text-white'
                  : 'border-slate-300 bg-white text-ink hover:bg-slate-50'
              }`}
            >
              Not sure
            </button>
          </div>

          {metrics.planToCancelCount > 0 && (
            <p
              data-testid="detail-savings-summary"
              className="rounded-lg bg-emerald-50 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-900 tabular-nums-inr"
            >
              Potential savings: {formatINR(metrics.potentialMonthlySavings)}/mo (
              {formatINR(metrics.potentialYearlySavings)}/yr)
            </p>
          )}
        </div>
      </section>

      {/* Cancel / Pause Guide */}
      <section
        aria-labelledby="cancel-guide-heading"
        data-testid="cancel-guide"
        className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 id="cancel-guide-heading" className="text-base font-bold text-ink">
              {cancelGuide.title}
            </h2>
          </div>
          <span className="text-xs text-ink-muted">
            Last checked: {formatFullDate(cancelGuide.lastChecked)}
          </span>
        </div>

        <p className="mt-1.5 text-xs text-ink-muted">{cancelGuide.subtitle}</p>

        <ol className="mt-4 space-y-2.5 text-sm text-ink">
          {cancelGuide.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                {i + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>

        {cancelGuide.note && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
            {cancelGuide.note}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <a
            href={cancelGuide.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-teal-100"
          >
            {cancelGuide.officialLabel}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          {railFallbackGuide && (
            <details className="w-full rounded-xl border border-slate-200 bg-canvas p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-ink">
                Or stop it directly via {railFallbackGuide.title}
              </summary>
              <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-ink-muted">
                {railFallbackGuide.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </details>
          )}
        </div>
      </section>

      {/* Edit details + False Positive */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
        <h2 className="text-base font-bold text-ink">Edit details</h2>
        <form onSubmit={handleSaveEdit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-sub-name" className="block text-xs font-semibold text-ink-muted">
              Display name
            </label>
            <input
              id="edit-sub-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <div>
            <label
              htmlFor="edit-sub-category"
              className="block text-xs font-semibold text-ink-muted"
            >
              Category
            </label>
            <select
              id="edit-sub-category"
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value as Category)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {CATEGORY_ORDER.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <button
              type="submit"
              id="btn-save-edit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              {savedNotice && <Check className="h-4 w-4" aria-hidden="true" />}
              {savedNotice ? 'Saved' : 'Save changes'}
            </button>

            {sub.isManual ? (
              <button
                type="button"
                id="btn-delete-manual"
                onClick={() => void handleDeleteManual()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete manual autopay
              </button>
            ) : (
              <button
                type="button"
                id="btn-not-subscription"
                onClick={() => void handleMarkFalsePositive()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-muted hover:bg-slate-50 hover:text-ink"
              >
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Not a subscription
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Transaction / Message History */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
        <h2 className="text-base font-bold text-ink">
          Debit &amp; mandate history ({sub.transactions.length})
        </h2>
        {sub.transactions.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            Added manually — no SMS messages attached.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {[...sub.transactions].reverse().map((tx) => (
              <li key={tx.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-ink">
                      {tx.date ? formatFullDate(tx.date) : 'Date unknown'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-ink-muted">
                      {tx.messageType.replace('_', ' ')}
                    </span>
                    {tx.bank && <span className="text-ink-muted">{tx.bank}</span>}
                  </div>
                  {tx.amount !== null && (
                    <span className="font-mono text-sm font-semibold text-ink tabular-nums-inr">
                      {formatINR(tx.amount)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{tx.raw.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function SubscriptionDetailPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />}>
        <SubscriptionDetailContent />
      </Suspense>
    </AppShell>
  );
}
