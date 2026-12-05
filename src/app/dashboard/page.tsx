'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  Clock,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ManualSubscriptionModal } from '@/components/ManualSubscriptionModal';
import { RailBadge } from '@/components/RailBadge';
import { useAppState } from '@/context/AppStateContext';
import { requestAndTriggerRenewalNotification } from '@/lib/alerts/notifications';
import { formatINR, formatShortDate } from '@/lib/format';
import { downloadTextFile, generateAllSubscriptionsIcs } from '@/lib/ics';
import { CADENCE_LABELS, CATEGORY_LABELS } from '@/lib/types';

const CategoryBreakdownChart = dynamic(
  () => import('@/components/DashboardCharts').then((m) => m.CategoryBreakdownChart),
  {
    ssr: false,
    loading: () => <div className="h-64 w-full animate-pulse rounded-xl bg-slate-100" />,
  }
);

const ThreeMonthTrendChart = dynamic(
  () => import('@/components/DashboardCharts').then((m) => m.ThreeMonthTrendChart),
  {
    ssr: false,
    loading: () => <div className="h-56 w-full animate-pulse rounded-xl bg-slate-100" />,
  }
);

export default function DashboardPage() {
  const {
    isHydrated,
    hasData,
    metrics,
    loadSampleData,
    updateOverride,
    restoreDismissed,
    addManualSubscription,
  } = useAppState();

  const [manualOpen, setManualOpen] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const handleExportAllIcs = () => {
    const ics = generateAllSubscriptionsIcs(metrics.activeSubscriptions);
    downloadTextFile('autopay-reminders.ics', ics, 'text/calendar;charset=utf-8');
  };

  const handleEnableReminders = async () => {
    const res = await requestAndTriggerRenewalNotification(metrics.upcomingRenewals);
    setNotifFeedback(res.message);
  };

  if (!isHydrated) {
    return (
      <AppShell>
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      </AppShell>
    );
  }

  if (!hasData) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-surface p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-ink">No data yet. Try the sample to see how it works.</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Load 6 months of realistic Indian bank SMS in one click, or paste your own bank alerts
            to build your dashboard privately on this device.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void loadSampleData()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Try it with sample data
            </button>
            <Link
              href="/import"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              Import my own messages
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const dueThisWeek = metrics.upcomingRenewals.filter((u) => u.daysLeft <= 7);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Your autopays
            </h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              Yearly and quarterly plans are normalized to monthly equivalents in your total.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="btn-export-all-ics"
              onClick={handleExportAllIcs}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-3.5 py-2 text-xs font-semibold text-ink shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              <CalendarPlus className="h-4 w-4 text-accent" aria-hidden="true" />
              Export all (.ics)
            </button>
            <button
              type="button"
              id="btn-enable-notifications"
              onClick={() => void handleEnableReminders()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-3.5 py-2 text-xs font-semibold text-ink shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              <Bell className="h-4 w-4 text-accent" aria-hidden="true" />
              Reminders
            </button>
            <button
              type="button"
              id="btn-add-manual"
              onClick={() => setManualOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add manually
            </button>
          </div>
        </div>

        {notifFeedback && (
          <div
            role="status"
            className="rounded-xl border border-accent-border bg-accent-soft px-4 py-2.5 text-xs font-medium text-ink"
          >
            {notifFeedback}
          </div>
        )}

        {/* 1. Header KPI Numbers */}
        <section
          aria-label="Key totals"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Monthly auto-debits
            </p>
            <p
              data-testid="kpi-monthly-total"
              className="mt-1.5 font-mono text-3xl font-bold tracking-tight text-ink tabular-nums-inr"
            >
              {formatINR(metrics.monthlyTotal)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              ≈ {formatINR(metrics.monthlyTotal * 12)} / year
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Active autopays
            </p>
            <p
              data-testid="kpi-active-count"
              className="mt-1.5 font-mono text-3xl font-bold tracking-tight text-ink tabular-nums-inr"
            >
              {metrics.activeCount}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {metrics.inactiveSubscriptions.length > 0
                ? `${metrics.inactiveSubscriptions.length} paused or revoked`
                : 'All detected mandates active'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Due in next 7 days
            </p>
            <p
              data-testid="kpi-due-7d"
              className="mt-1.5 font-mono text-3xl font-bold tracking-tight text-ink tabular-nums-inr"
            >
              {formatINR(metrics.dueNext7DaysAmount)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {metrics.dueNext7DaysCount === 0
                ? 'Nothing due in the next week'
                : `${metrics.dueNext7DaysCount} renewal${metrics.dueNext7DaysCount === 1 ? '' : 's'} coming up`}
            </p>
          </div>
        </section>

        {/* This week digest card */}
        {dueThisWeek.length > 0 && (
          <section
            aria-labelledby="this-week-heading"
            data-testid="this-week-digest"
            className="rounded-2xl border border-accent-border bg-accent-soft/70 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-accent" aria-hidden="true" />
                <h2 id="this-week-heading" className="text-sm font-bold text-ink">
                  This week&apos;s digest — {dueThisWeek.length} debit
                  {dueThisWeek.length === 1 ? '' : 's'} totalling{' '}
                  <span className="font-mono tabular-nums-inr">
                    {formatINR(metrics.dueNext7DaysAmount)}
                  </span>
                </h2>
              </div>
              <span className="text-xs font-medium text-accent">
                Keep balance ready or cancel 24h before debit
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {dueThisWeek.map(({ subscription, daysLeft }) => (
                <Link
                  key={subscription.id}
                  href={`/subscription?id=${encodeURIComponent(subscription.id)}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-accent-border bg-white px-3 py-2 text-xs font-semibold text-ink shadow-sm transition-colors hover:border-accent"
                >
                  <span>{subscription.merchantName}</span>
                  <span className="font-mono text-accent tabular-nums-inr">
                    {formatINR(subscription.currentAmount)}
                  </span>
                  <span className="text-ink-muted">
                    ({daysLeft === 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : `in ${daysLeft}d`})
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Potential savings banner (when items marked Plan to cancel) */}
        {metrics.planToCancelCount > 0 && (
          <section
            aria-label="Potential savings"
            data-testid="potential-savings-card"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                Potential savings ({metrics.planToCancelCount} planned to cancel)
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-950 tabular-nums-inr">
                {formatINR(metrics.potentialMonthlySavings)}/month ·{' '}
                {formatINR(metrics.potentialYearlySavings)}/year
              </p>
            </div>
            <p className="text-xs text-emerald-900">
              Tap any planned subscription below to follow its cancel guide.
            </p>
          </section>
        )}

        {/* Price change alerts */}
        {metrics.priceHikes.length > 0 && (
          <section
            aria-labelledby="price-hike-heading"
            data-testid="price-hike-alerts"
            className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5"
          >
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-amber-800" aria-hidden="true" />
              <h2 id="price-hike-heading" className="text-sm font-bold text-amber-950">
                Price increase detected
              </h2>
            </div>
            <ul className="mt-2.5 space-y-2">
              {metrics.priceHikes.map((sub) => (
                <li key={sub.id}>
                  <Link
                    href={`/subscription?id=${encodeURIComponent(sub.id)}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-sm transition-colors hover:border-amber-400"
                  >
                    <span className="font-medium text-ink">
                      {sub.priceChange?.summary}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-amber-800 tabular-nums-inr">
                      +{formatINR(sub.priceChange?.delta ?? 0)}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 2. Upcoming renewals (sorted by date, highlight <= 3 days) */}
        <section
          aria-labelledby="upcoming-heading"
          className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="upcoming-heading" className="text-base font-bold text-ink">
              Upcoming renewals
            </h2>
            <span className="text-xs text-ink-muted">Sorted by soonest date</span>
          </div>

          {metrics.upcomingRenewals.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">No upcoming renewals scheduled.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {metrics.upcomingRenewals.map(({ subscription, daysLeft, isUrgent }) => (
                <li key={subscription.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/subscription?id=${encodeURIComponent(subscription.id)}`}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                          isUrgent
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-accent-soft text-accent'
                        }`}
                      >
                        {subscription.logoInitial}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-ink">
                            {subscription.merchantName}
                          </span>
                          {subscription.userIntent === 'plan_to_cancel' && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                              Plan to cancel
                            </span>
                          )}
                          {subscription.userIntent === 'keep' && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Keep
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          <span>
                            {subscription.nextDebitDate
                              ? formatShortDate(subscription.nextDebitDate)
                              : 'TBD'}
                          </span>
                          <span>·</span>
                          <span
                            className={
                              isUrgent
                                ? 'rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-950'
                                : ''
                            }
                          >
                            {daysLeft === 0
                              ? 'Due today'
                              : daysLeft === 1
                                ? 'Due tomorrow'
                                : `${daysLeft} days left`}
                          </span>
                          <span className="hidden sm:inline">·</span>
                          <span className="hidden sm:inline">
                            {CADENCE_LABELS[subscription.cadence]}
                          </span>
                        </div>
                      </div>
                    </Link>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="font-mono text-sm font-bold text-ink tabular-nums-inr">
                        {formatINR(subscription.currentAmount)}
                      </span>
                      <RailBadge rail={subscription.rail} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 3. By category + 3-month trend */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="by-category-heading"
            className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <h2 id="by-category-heading" className="text-base font-bold text-ink">
              By category
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">Monthly normalized totals</p>

            <div className="mt-4">
              <CategoryBreakdownChart data={metrics.byCategory} />
            </div>

            <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-100 pt-2 text-xs">
              {metrics.byCategory
                .filter((c) => c.count > 0)
                .map((c) => (
                  <div key={c.category} className="flex items-center justify-between py-2">
                    <dt className="font-medium text-ink">
                      {c.label}{' '}
                      <span className="text-ink-muted">({c.count})</span>
                    </dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums-inr">
                      {formatINR(c.monthlyTotal)}/mo
                    </dd>
                  </div>
                ))}
            </dl>
          </section>

          <section
            aria-labelledby="trend-heading"
            className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <h2 id="trend-heading" className="text-base font-bold text-ink">
              3-month trend
            </h2>
            <p
              data-testid="trend-callout"
              className="mt-0.5 text-sm font-semibold text-accent"
            >
              {metrics.trendCallout}
            </p>

            <div className="mt-4">
              <ThreeMonthTrendChart data={metrics.trendMonths} />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              {metrics.trendMonths.map((pt) => (
                <div key={pt.yearMonth}>
                  <p className="text-ink-muted">{pt.label}</p>
                  <p className="mt-0.5 font-mono font-semibold text-ink tabular-nums-inr">
                    {formatINR(pt.total)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 4. Possibly forgotten */}
        {metrics.possiblyForgotten.length > 0 && (
          <section
            aria-labelledby="forgotten-heading"
            className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 id="forgotten-heading" className="text-base font-bold text-ink">
                Worth a quick check
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              We can&apos;t see whether you actually opened an app, so we surface anything running
              6+ months or marked &ldquo;Not sure&rdquo;.
            </p>

            <ul className="mt-4 space-y-2.5">
              {metrics.possiblyForgotten.map((sub) => (
                <li
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-canvas px-4 py-3"
                >
                  <div>
                    <Link
                      href={`/subscription?id=${encodeURIComponent(sub.id)}`}
                      className="text-sm font-semibold text-ink hover:text-accent hover:underline"
                    >
                      {sub.merchantName}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      Running for {sub.monthsActive} month{sub.monthsActive === 1 ? '' : 's'}. Still
                      using it? ·{' '}
                      <span className="font-mono font-medium text-ink tabular-nums-inr">
                        {formatINR(sub.monthlyNormalizedAmount)}/mo
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void updateOverride(sub.id, { userIntent: 'keep' })}
                      className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                        sub.userIntent === 'keep'
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white text-ink hover:bg-slate-50'
                      }`}
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateOverride(sub.id, { userIntent: 'plan_to_cancel' })}
                      className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                        sub.userIntent === 'plan_to_cancel'
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-slate-300 bg-white text-ink hover:bg-slate-50'
                      }`}
                    >
                      Plan to cancel
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 5. Paused or Revoked mandates */}
        {metrics.inactiveSubscriptions.length > 0 && (
          <section
            aria-labelledby="inactive-heading"
            className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <h2 id="inactive-heading" className="text-base font-bold text-ink">
                Paused &amp; revoked mandates
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Excluded from your monthly total because a revoke or pause SMS was detected.
            </p>
            <ul className="mt-3 divide-y divide-slate-100">
              {metrics.inactiveSubscriptions.map((sub) => (
                <li key={sub.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link
                    href={`/subscription?id=${encodeURIComponent(sub.id)}`}
                    className="min-w-0 flex-1 hover:underline"
                  >
                    <span className="text-sm font-semibold text-ink">{sub.merchantName}</span>
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-ink-muted">
                      {sub.status}
                    </span>
                    <p className="text-xs text-ink-muted">{CATEGORY_LABELS[sub.category]}</p>
                  </Link>
                  <span className="font-mono text-sm text-ink-muted line-through tabular-nums-inr">
                    {formatINR(sub.currentAmount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Dismissed false-positives restore link */}
        {metrics.dismissedCount > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-surface px-4 py-3 text-xs text-ink-muted">
            <span>
              {metrics.dismissedCount} item{metrics.dismissedCount === 1 ? '' : 's'} hidden as
              &ldquo;Not a subscription&rdquo;.
            </span>
            <button
              type="button"
              onClick={() => void restoreDismissed()}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore hidden
            </button>
          </div>
        )}
      </div>

      <ManualSubscriptionModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onSave={async (input) => {
          await addManualSubscription(input);
        }}
      />
    </AppShell>
  );
}
