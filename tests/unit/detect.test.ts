import { describe, expect, it } from 'vitest';
import { computeDashboardMetrics } from '@/lib/detect/analytics';
import {
  detectRecurringSubscriptions,
  filterRefundedDebits,
  inferCadence,
  predictNextDebitDate,
} from '@/lib/detect';
import { formatINR, normalizeToMonthly } from '@/lib/format';
import { parseMessage, parseMessages } from '@/lib/parser';
import { generateSampleDataset } from '@/lib/sample/dataset';
import type { RawMessage } from '@/lib/types';

function makeMsg(id: string, body: string, timestamp?: string, sender = 'VM-HDFCBK'): RawMessage {
  return { id, source: 'paste', sender, body, timestamp };
}

describe('recurring detection edge cases', () => {
  it('detects exact monthly series with high confidence', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.649 debited at Netflix on 05-08-26.'),
      makeMsg('2', 'Rs.649 debited at Netflix on 05-09-26.'),
      makeMsg('3', 'Rs.649 debited at Netflix on 05-10-26.'),
      makeMsg('4', 'Rs.649 debited at Netflix on 05-11-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-11-20' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.cadence).toBe('monthly');
    expect(subs[0]?.confidence).toBe('high');
    expect(subs[0]?.currentAmount).toBe(649);
    expect(subs[0]?.nextDebitDate).toBe('2026-12-05');
    expect(subs[0]?.confidenceReason).toContain('4 debits');
  });

  it('tolerates ±3 day jitter on monthly debits', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.149 debited to YouTube Premium on 03-08-26.'),
      makeMsg('2', 'Rs.149 debited to YouTube Premium on 05-09-26.'), // +33 days
      makeMsg('3', 'Rs.149 debited to YouTube Premium on 02-10-26.'), // +27 days
      makeMsg('4', 'Rs.149 debited to YouTube Premium on 04-11-26.'), // +33 days
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-11-10' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.cadence).toBe('monthly');
    expect(subs[0]?.confidence).toBe('high');
  });

  it('tolerates a price change mid-series and flags it clearly', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.119 debited to Spotify via UPI AutoPay on 14-07-26.'),
      makeMsg('2', 'Rs.119 debited to Spotify via UPI AutoPay on 14-08-26.'),
      makeMsg('3', 'Rs.119 debited to Spotify via UPI AutoPay on 14-09-26.'),
      makeMsg('4', 'Rs.139 debited to Spotify via UPI AutoPay on 14-10-26.'),
      makeMsg('5', 'Rs.139 debited to Spotify via UPI AutoPay on 14-11-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-11-20' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.currentAmount).toBe(139);
    expect(subs[0]?.priceChange).not.toBeNull();
    expect(subs[0]?.priceChange?.previousAmount).toBe(119);
    expect(subs[0]?.priceChange?.newAmount).toBe(139);
    expect(subs[0]?.priceChange?.delta).toBe(20);
    expect(subs[0]?.priceChange?.summary).toBe('Spotify went from ₹119 to ₹139 in Oct');
  });

  it('tolerates one skipped monthly cycle', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.943 debited to Airtel Postpaid on 10-06-26.'),
      makeMsg('2', 'Rs.943 debited to Airtel Postpaid on 10-07-26.'),
      // August skipped!
      makeMsg('3', 'Rs.943 debited to Airtel Postpaid on 10-09-26.'),
      makeMsg('4', 'Rs.943 debited to Airtel Postpaid on 10-10-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-10-20' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.cadence).toBe('monthly');
    expect(subs[0]?.confidenceReason).toContain('skipped cycle');
  });

  it('detects yearly subscription with only 1 debit plus a mandate message', () => {
    const msgs = parseMessages([
      makeMsg('1', 'NACH e-Mandate registered for HDFC ERGO up to Rs.18,450 yearly on 10-09-26.'),
      makeMsg('2', 'Rs.18,450 auto-debited towards HDFC ERGO annual policy via NACH on 12-09-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-12-05' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.cadence).toBe('yearly');
    expect(subs[0]?.currentAmount).toBe(18450);
    expect(subs[0]?.monthlyNormalizedAmount).toBe(1537.5);
    expect(subs[0]?.nextDebitDate).toBe('2027-09-12');
    expect(subs[0]?.confidence).toBe('medium');
  });

  it('separates two different concurrent subscriptions from the same merchant (Google Play)', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.130 debited to Google Play via UPI AutoPay on 05-08-26.'),
      makeMsg('2', 'Rs.499 debited to Google Play via UPI AutoPay on 18-08-26.'),
      makeMsg('3', 'Rs.130 debited to Google Play via UPI AutoPay on 05-09-26.'),
      makeMsg('4', 'Rs.499 debited to Google Play via UPI AutoPay on 18-09-26.'),
      makeMsg('5', 'Rs.130 debited to Google Play via UPI AutoPay on 05-10-26.'),
      makeMsg('6', 'Rs.499 debited to Google Play via UPI AutoPay on 18-10-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-10-25' });
    expect(subs).toHaveLength(2);
    const amounts = subs.map((s) => s.currentAmount).sort((a, b) => a - b);
    expect(amounts).toEqual([130, 499]);
    expect(subs.every((s) => s.cadence === 'monthly')).toBe(true);
  });

  it('does NOT turn a one-off purchase from a subscription merchant into a recurring payment', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.649.00 spent on HDFC Bank Credit Card XX4821 at Netflix on 12-11-26.'),
      makeMsg('2', 'Rs.1,499.00 debited from A/c XX4102 to Amazon Prime on 18-11-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-12-05' });
    expect(subs).toHaveLength(0);
  });

  it('cancels a debit when a matching refund arrives within 14 days', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.649 debited at Netflix on 05-10-26.'),
      makeMsg('2', 'Rs.649 debited at Netflix on 05-11-26.'),
      makeMsg('3', 'Refund of Rs.649 from Netflix credited to your card on 08-11-26.'),
    ]);
    const filtered = filterRefundedDebits(msgs);
    expect(filtered.filter((m) => m.messageType === 'debit')).toHaveLength(1);

    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-11-20' });
    expect(subs).toHaveLength(0);
  });

  it('detects weekly and quarterly cadences accurately', () => {
    const weekly = parseMessages([
      makeMsg('w1', 'Rs.199 debited towards Cult.fit on 01-11-26.'),
      makeMsg('w2', 'Rs.199 debited towards Cult.fit on 08-11-26.'),
      makeMsg('w3', 'Rs.199 debited towards Cult.fit on 15-11-26.'),
    ]);
    const wSubs = detectRecurringSubscriptions(weekly, { referenceDateISO: '2026-11-18' });
    expect(wSubs[0]?.cadence).toBe('weekly');
    expect(wSubs[0]?.nextDebitDate).toBe('2026-11-22');

    const quarterly = parseMessages([
      makeMsg('q1', 'Rs.1,200 debited towards The Ken on 15-02-26.'),
      makeMsg('q2', 'Rs.1,200 debited towards The Ken on 15-05-26.'),
      makeMsg('q3', 'Rs.1,200 debited towards The Ken on 15-08-26.'),
    ]);
    const qSubs = detectRecurringSubscriptions(quarterly, { referenceDateISO: '2026-09-01' });
    expect(qSubs[0]?.cadence).toBe('quarterly');
    expect(qSubs[0]?.monthlyNormalizedAmount).toBe(400);
    expect(qSubs[0]?.nextDebitDate).toBe('2026-11-15');
  });

  it('marks revoked/paused mandates inactive with null nextDebitDate', () => {
    const msgs = parseMessages([
      makeMsg('1', 'Rs.299 debited to SonyLIV via UPI AutoPay on 15-09-26.'),
      makeMsg('2', 'Rs.299 debited to SonyLIV via UPI AutoPay on 15-10-26.'),
      makeMsg('3', 'Your UPI AutoPay mandate for SonyLIV has been revoked on 20-10-26.'),
    ]);
    const subs = detectRecurringSubscriptions(msgs, { referenceDateISO: '2026-11-01' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.status).toBe('revoked');
    expect(subs[0]?.nextDebitDate).toBeNull();
  });

  it('infers cadence gracefully for irregular intervals', () => {
    const res = inferCadence(['2026-01-01', '2026-01-14', '2026-03-20'], []);
    expect(res.cadence).toBe('irregular');
  });
});

describe('next-date prediction (month-end & leap years)', () => {
  it('handles 31st -> Feb 28 in non-leap year and restores Mar 31', () => {
    const feb = predictNextDebitDate({
      cadence: 'monthly',
      debitDates: ['2025-12-31', '2026-01-31'],
      preDebitDates: [],
      fallbackDate: '2026-01-31',
      referenceDateISO: '2026-02-01',
      status: 'active',
    });
    expect(feb).toBe('2026-02-28');

    const mar = predictNextDebitDate({
      cadence: 'monthly',
      debitDates: ['2026-01-31', '2026-02-28'],
      preDebitDates: [],
      fallbackDate: '2026-02-28',
      referenceDateISO: '2026-03-01',
      status: 'active',
    });
    expect(mar).toBe('2026-03-31');
  });

  it('handles leap year Feb 29 correctly', () => {
    const leapFeb = predictNextDebitDate({
      cadence: 'monthly',
      debitDates: ['2024-01-31'],
      preDebitDates: [],
      fallbackDate: '2024-01-31',
      referenceDateISO: '2024-02-01',
      status: 'active',
    });
    expect(leapFeb).toBe('2024-02-29');

    const leapYearly = predictNextDebitDate({
      cadence: 'yearly',
      debitDates: ['2024-02-29'],
      preDebitDates: [],
      fallbackDate: '2024-02-29',
      referenceDateISO: '2024-03-01',
      status: 'active',
    });
    expect(leapYearly).toBe('2025-02-28');
  });

  it('handles Mar 31 -> Apr 30 month-end clamping', () => {
    const apr = predictNextDebitDate({
      cadence: 'monthly',
      debitDates: ['2026-03-31'],
      preDebitDates: [],
      fallbackDate: '2026-03-31',
      referenceDateISO: '2026-04-01',
      status: 'active',
    });
    expect(apr).toBe('2026-04-30');
  });

  it('prefers upcoming pre-debit date when available', () => {
    const next = predictNextDebitDate({
      cadence: 'monthly',
      debitDates: ['2026-11-05'],
      preDebitDates: ['2026-12-07'],
      fallbackDate: '2026-11-05',
      referenceDateISO: '2026-12-05',
      status: 'active',
    });
    expect(next).toBe('2026-12-07');
  });
});

describe('monthly normalization, Indian formatting & dashboard analytics', () => {
  it('normalizes yearly, quarterly, weekly, and monthly amounts accurately', () => {
    expect(normalizeToMonthly(12000, 'yearly')).toBe(1000);
    expect(normalizeToMonthly(1499, 'yearly')).toBe(124.92);
    expect(normalizeToMonthly(900, 'quarterly')).toBe(300);
    expect(normalizeToMonthly(100, 'weekly')).toBe(433.33);
    expect(normalizeToMonthly(649, 'monthly')).toBe(649);
    expect(normalizeToMonthly(0, 'monthly')).toBe(0);
  });

  it('formats INR with Indian lakhs/crores grouping', () => {
    expect(formatINR(123456)).toBe('₹1,23,456');
    expect(formatINR(649)).toBe('₹649');
    expect(formatINR(1537.5)).toBe('₹1,537.50');
  });

  it('detects all expected story beats on the full sample dataset', () => {
    const ref = '2026-12-05';
    const sample = generateSampleDataset(ref);
    const parsed = parseMessages(sample.messages);
    const subs = detectRecurringSubscriptions(parsed, { referenceDateISO: ref });
    const metrics = computeDashboardMetrics(subs, ref);

    expect(metrics.activeCount).toBe(12);
    expect(metrics.inactiveSubscriptions.map((s) => s.merchantId)).toEqual(['sonyliv']);

    // Story beat 1: Spotify price hike
    expect(metrics.priceHikes.some((s) => s.merchantId === 'spotify')).toBe(true);
    // Story beat 2: Netflix due within 2 days
    const netflixUpcoming = metrics.upcomingRenewals.find(
      (u) => u.subscription.merchantId === 'netflix'
    );
    expect(netflixUpcoming?.daysLeft).toBe(2);
    expect(netflixUpcoming?.isUrgent).toBe(true);
    // Story beat 3: Subscription running 8+ months
    const netflix = metrics.activeSubscriptions.find((s) => s.merchantId === 'netflix');
    expect(netflix?.monthsActive).toBeGreaterThanOrEqual(8);
    expect(metrics.possiblyForgotten.some((s) => s.merchantId === 'netflix')).toBe(true);
    // Story beat 4: Monthly total & 3-month trend
    expect(metrics.monthlyTotal).toBeGreaterThan(25000);
    expect(metrics.trendMonths).toHaveLength(4);
    expect(metrics.trendCallout.length).toBeGreaterThan(5);
  });

  it('applies user overrides, false-positive dismissal, and manual subscriptions', () => {
    const parsed = [parseMessage(makeMsg('1', 'UPI AutoPay mandate approved for ZEE5 for Rs.299 on 10-11-26.'))];
    const subs = detectRecurringSubscriptions(parsed, {
      referenceDateISO: '2026-12-05',
      overrides: {
        zee5: { id: 'zee5', customName: 'ZEE5 HD', category: 'other', userIntent: 'plan_to_cancel' },
      },
      manualSubscriptions: [
        {
          id: 'manual-gym',
          merchantName: 'Local Gym',
          category: 'other',
          rail: 'upi_autopay',
          cadence: 'monthly',
          amount: 1500,
          nextDebitDate: '2026-12-10',
          userIntent: 'plan_to_cancel',
          createdAt: '2026-12-01',
        },
      ],
    });
    expect(subs).toHaveLength(2);
    const metrics = computeDashboardMetrics(subs, '2026-12-05');
    expect(metrics.potentialMonthlySavings).toBe(1799);
    expect(metrics.potentialYearlySavings).toBe(21588);
    expect(metrics.planToCancelCount).toBe(2);
  });
});
