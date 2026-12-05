import {
  addMonthsClamped,
  daysBetween,
  formatINR,
  monthLongName,
  monthShortName,
  todayISO,
  yearMonthKey,
} from '../format';
import { CATEGORY_LABELS, CATEGORY_ORDER, type Category, type RecurringSubscription } from '../types';

export interface UpcomingItem {
  subscription: RecurringSubscription;
  daysLeft: number;
  isUrgent: boolean; // due within 3 days
}

export interface CategoryTotal {
  category: Category;
  label: string;
  monthlyTotal: number;
  count: number;
}

export interface MonthlyTrendPoint {
  yearMonth: string; // YYYY-MM
  label: string; // e.g., "Oct"
  total: number;
}

export interface DashboardMetrics {
  activeSubscriptions: RecurringSubscription[];
  inactiveSubscriptions: RecurringSubscription[];
  dismissedCount: number;
  monthlyTotal: number;
  activeCount: number;
  dueNext7DaysAmount: number;
  dueNext7DaysCount: number;
  upcomingRenewals: UpcomingItem[];
  byCategory: CategoryTotal[];
  trendMonths: MonthlyTrendPoint[];
  trendCallout: string;
  priceHikes: RecurringSubscription[];
  possiblyForgotten: RecurringSubscription[];
  potentialMonthlySavings: number;
  potentialYearlySavings: number;
  planToCancelCount: number;
}

/**
 * Compute all dashboard KPIs, upcoming renewals, category totals, 3-month trend,
 * price hike alerts, possibly forgotten items, and cancel savings.
 */
export function computeDashboardMetrics(
  subscriptions: RecurringSubscription[],
  referenceDateISO: string = todayISO()
): DashboardMetrics {
  const visible = subscriptions.filter((s) => !s.isDismissed);
  const dismissedCount = subscriptions.length - visible.length;

  const activeSubscriptions = visible.filter((s) => s.status === 'active');
  const inactiveSubscriptions = visible.filter((s) => s.status !== 'active');

  const monthlyTotal = Math.round(
    activeSubscriptions.reduce((sum, s) => sum + s.monthlyNormalizedAmount, 0) * 100
  ) / 100;

  const upcomingRenewals: UpcomingItem[] = activeSubscriptions
    .filter((s) => s.nextDebitDate !== null)
    .map((s) => {
      const daysLeft = daysBetween(referenceDateISO, s.nextDebitDate!);
      return {
        subscription: s,
        daysLeft,
        isUrgent: daysLeft >= 0 && daysLeft <= 3,
      };
    })
    .filter((item) => item.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const dueNext7 = upcomingRenewals.filter((u) => u.daysLeft <= 7);
  const dueNext7DaysAmount = Math.round(
    dueNext7.reduce((sum, u) => sum + u.subscription.currentAmount, 0) * 100
  ) / 100;

  // By category
  const byCategory: CategoryTotal[] = CATEGORY_ORDER.map((category) => {
    const items = activeSubscriptions.filter((s) => s.category === category);
    const total = Math.round(
      items.reduce((sum, s) => sum + s.monthlyNormalizedAmount, 0) * 100
    ) / 100;
    return {
      category,
      label: CATEGORY_LABELS[category],
      monthlyTotal: total,
      count: items.length,
    };
  });

  // 3-month trend vs current month (4 bars: M-3, M-2, M-1, Current)
  // For past months, sum executed debits in each calendar month; for current month, use projected
  // monthly total (actual debits so far + remaining active debits scheduled before month end)
  // so an early-in-the-month date doesn't look artificially low.
  const monthKeys: string[] = [];
  for (let offset = -3; offset <= 0; offset++) {
    const dt = addMonthsClamped(`${referenceDateISO.slice(0, 7)}-15`, offset);
    monthKeys.push(yearMonthKey(dt));
  }

  const totalsByYM = new Map<string, number>();
  for (const ym of monthKeys) totalsByYM.set(ym, 0);

  for (const sub of visible) {
    for (const tx of sub.transactions) {
      if (tx.messageType !== 'debit' || !tx.date || tx.amount === null) continue;
      const ym = yearMonthKey(tx.date);
      if (totalsByYM.has(ym)) {
        totalsByYM.set(ym, (totalsByYM.get(ym) ?? 0) + tx.amount);
      }
    }
  }

  // For the current month, add active subscriptions whose nextDebitDate falls later this same month
  // (or manual subscriptions if no debits yet) so the current month bar is fair and realistic.
  const currentYM = monthKeys[monthKeys.length - 1]!;
  for (const sub of activeSubscriptions) {
    const alreadyDebitedThisMonth = sub.transactions.some(
      (tx) => tx.messageType === 'debit' && tx.date && yearMonthKey(tx.date) === currentYM
    );
    if (
      !alreadyDebitedThisMonth &&
      sub.nextDebitDate &&
      yearMonthKey(sub.nextDebitDate) === currentYM
    ) {
      totalsByYM.set(currentYM, (totalsByYM.get(currentYM) ?? 0) + sub.currentAmount);
    }
  }

  const trendMonths: MonthlyTrendPoint[] = monthKeys.map((ym) => ({
    yearMonth: ym,
    label: monthShortName(`${ym}-01`),
    total: Math.round((totalsByYM.get(ym) ?? 0) * 100) / 100,
  }));

  const currentMonthTotal = trendMonths[trendMonths.length - 1]?.total ?? 0;
  const prevMonth = trendMonths[trendMonths.length - 2];
  let trendCallout = 'Not enough history for a month-over-month comparison yet.';
  if (prevMonth && prevMonth.total > 0) {
    const diff = Math.round(currentMonthTotal - prevMonth.total);
    const prevName = monthLongName(prevMonth.yearMonth);
    if (diff > 0) {
      trendCallout = `${formatINR(diff)} more than ${prevName}`;
    } else if (diff < 0) {
      trendCallout = `${formatINR(Math.abs(diff))} less than ${prevName}`;
    } else {
      trendCallout = `Same as ${prevName}`;
    }
  }

  const priceHikes = activeSubscriptions.filter(
    (s) => s.priceChange !== null && s.priceChange.delta > 0
  );

  const possiblyForgotten = activeSubscriptions.filter(
    (s) => s.userIntent === 'not_sure' || s.monthsActive >= 6
  );

  const cancelList = activeSubscriptions.filter((s) => s.userIntent === 'plan_to_cancel');
  const potentialMonthlySavings = Math.round(
    cancelList.reduce((sum, s) => sum + s.monthlyNormalizedAmount, 0) * 100
  ) / 100;
  const potentialYearlySavings = Math.round(potentialMonthlySavings * 12 * 100) / 100;

  return {
    activeSubscriptions,
    inactiveSubscriptions,
    dismissedCount,
    monthlyTotal,
    activeCount: activeSubscriptions.length,
    dueNext7DaysAmount,
    dueNext7DaysCount: dueNext7.length,
    upcomingRenewals,
    byCategory,
    trendMonths,
    trendCallout,
    priceHikes,
    possiblyForgotten,
    potentialMonthlySavings,
    potentialYearlySavings,
    planToCancelCount: cancelList.length,
  };
}
