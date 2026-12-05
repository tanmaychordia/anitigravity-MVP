import { describe, expect, it } from 'vitest';
import { CANCEL_GUIDES, getCancelGuide } from '@/lib/guides/cancelGuides';
import {
  generateAllSubscriptionsIcs,
  generateSubscriptionIcs,
} from '@/lib/ics';
import type { RecurringSubscription } from '@/lib/types';

function makeSub(overrides: Partial<RecurringSubscription> = {}): RecurringSubscription {
  return {
    id: 'netflix',
    merchantId: 'netflix',
    merchantName: 'Netflix',
    category: 'ott',
    rail: 'card_si',
    cadence: 'monthly',
    status: 'active',
    currentAmount: 649,
    monthlyNormalizedAmount: 649,
    nextDebitDate: '2026-12-07',
    lastDebitDate: '2026-11-07',
    firstSeenDate: '2026-03-07',
    monthsActive: 9,
    confidence: 'high',
    confidenceReason: '9 debits, ~30 days apart, same amount',
    priceChange: null,
    cancelGuideId: 'netflix',
    logoInitial: 'N',
    transactions: [],
    isManual: false,
    userIntent: 'none',
    isDismissed: false,
    ...overrides,
  };
}

describe('.ics calendar reminder generator', () => {
  it('generates RFC-5545 compliant VCALENDAR with an event 2 days before debit and amount in title', () => {
    const ics = generateSubscriptionIcs(
      makeSub({ merchantName: 'Netflix', currentAmount: 649, nextDebitDate: '2026-12-07' }),
      new Date('2026-12-05T10:00:00Z')
    );

    expect(ics).toContain('\r\n');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics).toContain('VERSION:2.0\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('END:VEVENT\r\n');
    // 2 days before 2026-12-07 is 2026-12-05
    expect(ics).toContain('DTSTART;VALUE=DATE:20261205\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20261206\r\n');
    expect(ics).toContain('SUMMARY:Autopay reminder: Netflix (₹649) renews in 2 days\r\n');
    expect(ics).toContain('BEGIN:VALARM\r\n');
    expect(ics).toContain('END:VALARM\r\n');
  });

  it('exports multiple active subscriptions and excludes revoked or dismissed items', () => {
    const subs = [
      makeSub({ id: 'netflix', merchantName: 'Netflix', nextDebitDate: '2026-12-07' }),
      makeSub({
        id: 'spotify',
        merchantId: 'spotify',
        merchantName: 'Spotify, Inc.',
        currentAmount: 139,
        nextDebitDate: '2026-12-14',
      }),
      makeSub({ id: 'sonyliv', status: 'revoked', nextDebitDate: null }),
      makeSub({ id: 'hidden', isDismissed: true, nextDebitDate: '2026-12-10' }),
    ];

    const ics = generateAllSubscriptionsIcs(subs, new Date('2026-12-05T10:00:00Z'));
    const eventCount = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
    expect(eventCount).toBe(2);
    // Verifies comma escaping per RFC-5545
    expect(ics).toContain('Spotify\\, Inc.');
  });
});

describe('curated cancel / pause guides', () => {
  const requiredIds = [
    'netflix',
    'amazon-prime',
    'jiohotstar',
    'spotify',
    'youtube-premium',
    'google-play',
    'apple-subscriptions',
    'zee5',
    'sonyliv',
    'upi-autopay',
    'card-si',
    'sip-pause',
  ];

  it('includes all required Indian OTT, app store, UPI AutoPay, card SI, and SIP guides', () => {
    for (const id of requiredIds) {
      const guide = CANCEL_GUIDES[id];
      expect(guide, `Missing cancel guide: ${id}`).toBeDefined();
      expect(guide!.steps.length).toBeGreaterThanOrEqual(3);
      expect(guide!.officialUrl.startsWith('https://')).toBe(true);
      expect(guide!.lastChecked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('falls back to generic UPI AutoPay guide for unknown ids', () => {
    expect(getCancelGuide('nonexistent-id').id).toBe('upi-autopay');
  });
});
