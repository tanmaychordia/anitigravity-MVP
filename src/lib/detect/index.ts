import {
  addDaysISO,
  addMonthsClamped,
  daysBetween,
  formatINR,
  monthShortName,
  normalizeToMonthly,
  parseISODate,
  todayISO,
} from '../format';
import { getMerchantById } from '../parser/merchants';
import type {
  Cadence,
  Confidence,
  ManualSubscription,
  ParsedMessage,
  PaymentRail,
  PriceChange,
  RecurringSubscription,
  SubscriptionOverride,
  SubscriptionStatus,
} from '../types';

const EXPLICIT_AUTOPAY_RE =
  /\b(?:auto-?debited|auto-?debit|upi\s*auto-?pay|upi-?autopay|upi\s*mandate|standing\s*instruction|sihub|via\s+si\b|nach|e-?mandate|emandate|ecs\s*(?:debit|mandate|dr)|ach[\s/-]?(?:dr|debit)|recurring)\b/i;

const YEARLY_CUE_RE = /\b(?:yearly|annual(?:ly)?|per\s*year|12\s*months)\b/i;
const QUARTERLY_CUE_RE = /\b(?:quarterly|every\s*3\s*months|3\s*months)\b/i;
const WEEKLY_CUE_RE = /\b(?:weekly|every\s*week)\b/i;
const PAUSED_CUE_RE = /\b(?:paused|suspended)\b/i;

export function hasExplicitAutopaySignal(body: string): boolean {
  return EXPLICIT_AUTOPAY_RE.test(body);
}

/**
 * Remove executed debits that were cancelled by a matching refund for the same merchant & amount within 14 days.
 */
export function filterRefundedDebits(messages: ParsedMessage[]): ParsedMessage[] {
  const refunds = messages.filter(
    (m) =>
      m.messageType === 'irrelevant' &&
      m.reason === 'refund' &&
      m.merchantId !== null &&
      m.amount !== null &&
      m.date !== null
  );

  if (refunds.length === 0) return messages;

  const cancelledDebitIds = new Set<string>();

  for (const refund of refunds) {
    const match = messages.find((m) => {
      if (m.messageType !== 'debit') return false;
      if (cancelledDebitIds.has(m.id)) return false;
      if (m.merchantId !== refund.merchantId) return false;
      if (m.amount === null || refund.amount === null) return false;
      if (Math.abs(m.amount - refund.amount) > 0.01) return false;
      if (!m.date || !refund.date) return false;
      const diff = daysBetween(m.date, refund.date);
      return diff >= -2 && diff <= 14;
    });
    if (match) {
      cancelledDebitIds.add(match.id);
    }
  }

  return messages.filter((m) => !cancelledDebitIds.has(m.id));
}

function inferCadenceFromText(messages: ParsedMessage[]): Cadence | null {
  for (const m of messages) {
    if (YEARLY_CUE_RE.test(m.raw.body)) return 'yearly';
    if (QUARTERLY_CUE_RE.test(m.raw.body)) return 'quarterly';
    if (WEEKLY_CUE_RE.test(m.raw.body)) return 'weekly';
  }
  return null;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

interface CadenceInference {
  cadence: Cadence;
  avgGapDays: number | null;
  skippedCycles: number;
}

/**
 * Infer cadence from chronologically sorted debit dates, tolerating ±3 day monthly jitter
 * and up to one skipped cycle.
 */
export function inferCadence(
  debitDates: string[],
  allMessages: ParsedMessage[]
): CadenceInference {
  const uniqueDates = Array.from(new Set(debitDates)).sort();

  if (uniqueDates.length < 2) {
    const textHint = inferCadenceFromText(allMessages);
    return { cadence: textHint ?? 'monthly', avgGapDays: null, skippedCycles: 0 };
  }

  const gaps: number[] = [];
  for (let i = 1; i < uniqueDates.length; i++) {
    gaps.push(daysBetween(uniqueDates[i - 1]!, uniqueDates[i]!));
  }

  // Test candidate cadences in order of specificity
  const candidates: Array<{
    cadence: Exclude<Cadence, 'irregular'>;
    min: number;
    max: number;
    skipMin: number;
    skipMax: number;
  }> = [
    { cadence: 'weekly', min: 5, max: 9, skipMin: 12, skipMax: 16 },
    { cadence: 'monthly', min: 25, max: 35, skipMin: 55, skipMax: 66 },
    { cadence: 'quarterly', min: 84, max: 98, skipMin: 174, skipMax: 192 },
    { cadence: 'yearly', min: 355, max: 376, skipMin: 715, skipMax: 745 },
  ];

  for (const c of candidates) {
    let normalMatches = 0;
    let skipMatches = 0;
    const normalGaps: number[] = [];

    for (const g of gaps) {
      if (g >= c.min && g <= c.max) {
        normalMatches++;
        normalGaps.push(g);
      } else if (g >= c.skipMin && g <= c.skipMax) {
        skipMatches++;
      }
    }

    const totalMatched = normalMatches + skipMatches;
    // Allow at most 1 skipped cycle, and require at least 1 normal-length interval (unless >=2 gaps all match)
    if (
      totalMatched === gaps.length &&
      skipMatches <= 1 &&
      (normalMatches >= 1 || (gaps.length === 1 && skipMatches === 1 && inferCadenceFromText(allMessages) === c.cadence))
    ) {
      const avg =
        normalGaps.length > 0
          ? Math.round(normalGaps.reduce((s, v) => s + v, 0) / normalGaps.length)
          : Math.round(median(gaps));
      return { cadence: c.cadence, avgGapDays: avg, skippedCycles: skipMatches };
    }
  }

  const textHint = inferCadenceFromText(allMessages);
  if (textHint) {
    return { cadence: textHint, avgGapDays: Math.round(median(gaps)), skippedCycles: 0 };
  }

  return { cadence: 'irregular', avgGapDays: Math.round(median(gaps)), skippedCycles: 0 };
}

/**
 * Predict the next debit date on or after `referenceDateISO`, preserving month-end anchor days
 * (e.g., Jan 31 -> Feb 28/29 -> Mar 31) and honoring future pre-debit notifications.
 */
export function predictNextDebitDate(params: {
  cadence: Cadence;
  debitDates: string[];
  preDebitDates: string[];
  fallbackDate: string;
  referenceDateISO: string;
  status: SubscriptionStatus;
}): string | null {
  const { cadence, debitDates, preDebitDates, fallbackDate, referenceDateISO, status } = params;
  if (status === 'revoked' || status === 'paused') return null;

  const sortedDebits = [...debitDates].sort();
  const latestDebit = sortedDebits[sortedDebits.length - 1] ?? null;

  // Prefer an explicit upcoming pre-debit notification dated on/after today and after last debit
  const futurePreDebits = preDebitDates
    .filter((d) => d >= referenceDateISO && (!latestDebit || d > latestDebit))
    .sort();
  if (futurePreDebits[0]) {
    return futurePreDebits[0];
  }

  const baseDate = latestDebit ?? fallbackDate;
  if (!baseDate) return null;

  // Choose anchor day-of-month: max day observed among debits when month-end clamping may have occurred
  const daysOfMonth = sortedDebits.map((d) => parseISODate(d).getUTCDate());
  const maxDay = daysOfMonth.length > 0 ? Math.max(...daysOfMonth) : parseISODate(baseDate).getUTCDate();
  const hasMonthEnd = daysOfMonth.some((day) => day >= 29);
  const anchorDay = hasMonthEnd
    ? maxDay
    : daysOfMonth.length > 0
      ? Math.round(median(daysOfMonth))
      : parseISODate(baseDate).getUTCDate();

  let candidate = baseDate;
  let guard = 0;

  while (candidate < referenceDateISO && guard < 120) {
    guard++;
    switch (cadence) {
      case 'weekly':
        candidate = addDaysISO(candidate, 7);
        break;
      case 'monthly':
        candidate = addMonthsClamped(candidate, 1, anchorDay);
        break;
      case 'quarterly':
        candidate = addMonthsClamped(candidate, 3, anchorDay);
        break;
      case 'yearly':
        candidate = addMonthsClamped(candidate, 12, anchorDay);
        break;
      case 'irregular':
        candidate = addMonthsClamped(candidate, 1, anchorDay);
        break;
    }
  }

  // If latestDebit was today, advance by one cycle so next debit is the upcoming renewal
  if (latestDebit && candidate === latestDebit) {
    switch (cadence) {
      case 'weekly':
        return addDaysISO(candidate, 7);
      case 'monthly':
        return addMonthsClamped(candidate, 1, anchorDay);
      case 'quarterly':
        return addMonthsClamped(candidate, 3, anchorDay);
      case 'yearly':
        return addMonthsClamped(candidate, 12, anchorDay);
      case 'irregular':
        return addMonthsClamped(candidate, 1, anchorDay);
    }
  }

  return candidate;
}

/**
 * Split a merchant's messages into separate buckets when the user has multiple concurrent
 * subscriptions at different price points (e.g., two Google Play subscriptions at ₹130 & ₹499),
 * while keeping sequential price changes (e.g., Spotify ₹119 -> ₹139) in a single bucket.
 */
function splitConcurrentSubscriptions(messages: ParsedMessage[]): ParsedMessage[][] {
  const debits = messages
    .filter((m) => m.messageType === 'debit' && m.amount !== null && m.date !== null)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));

  if (debits.length < 2) return [messages];

  const distinctAmounts = Array.from(new Set(debits.map((d) => Math.round((d.amount ?? 0) * 100) / 100)));
  if (distinctAmounts.length <= 1) return [messages];

  // Check whether different amounts interleave in time or occur within 15 days of each other
  let interleaved = false;
  const seenRuns: number[] = [];
  for (const d of debits) {
    const amt = Math.round((d.amount ?? 0) * 100) / 100;
    if (seenRuns[seenRuns.length - 1] !== amt) {
      if (seenRuns.includes(amt)) {
        interleaved = true;
        break;
      }
      seenRuns.push(amt);
    }
  }

  let sameCycleMultipleAmounts = false;
  for (let i = 1; i < debits.length; i++) {
    const prev = debits[i - 1]!;
    const curr = debits[i]!;
    if (
      prev.amount !== curr.amount &&
      prev.date &&
      curr.date &&
      daysBetween(prev.date, curr.date) <= 20
    ) {
      sameCycleMultipleAmounts = true;
      break;
    }
  }

  if (!interleaved && !sameCycleMultipleAmounts) {
    // Sequential shift (e.g., price hike or plan upgrade): keep in one series
    return [messages];
  }

  // Group debits by amount bucket, and attach non-debit messages to the matching amount bucket (or closest)
  const buckets = new Map<number, ParsedMessage[]>();
  for (const d of debits) {
    const amt = Math.round((d.amount ?? 0) * 100) / 100;
    const list = buckets.get(amt) ?? [];
    list.push(d);
    buckets.set(amt, list);
  }

  const nonDebits = messages.filter((m) => m.messageType !== 'debit');
  const bucketKeys = Array.from(buckets.keys());

  for (const m of nonDebits) {
    if (m.amount !== null && buckets.has(Math.round(m.amount * 100) / 100)) {
      buckets.get(Math.round(m.amount * 100) / 100)!.push(m);
    } else if (bucketKeys[0] !== undefined) {
      buckets.get(bucketKeys[0])!.push(m);
    }
  }

  return Array.from(buckets.values());
}

function detectPriceChange(
  merchantName: string,
  sortedDebits: ParsedMessage[]
): PriceChange | null {
  if (sortedDebits.length < 2) return null;

  const latest = sortedDebits[sortedDebits.length - 1]!;
  if (latest.amount === null || !latest.date) return null;

  // Walk backward to find the most recent transition to the current amount
  let changedIdx = sortedDebits.length - 1;
  while (
    changedIdx > 0 &&
    sortedDebits[changedIdx - 1]?.amount !== null &&
    Math.abs((sortedDebits[changedIdx - 1]!.amount ?? 0) - latest.amount) < 0.01
  ) {
    changedIdx--;
  }

  if (changedIdx === 0) return null;

  const prior = sortedDebits[changedIdx - 1]!;
  const changedMsg = sortedDebits[changedIdx]!;
  if (prior.amount === null || !changedMsg.date) return null;

  const delta = Math.round((latest.amount - prior.amount) * 100) / 100;
  if (Math.abs(delta) < 1) return null;

  const month = monthShortName(changedMsg.date);
  return {
    previousAmount: prior.amount,
    newAmount: latest.amount,
    changedOn: changedMsg.date,
    delta,
    summary: `${merchantName} went from ${formatINR(prior.amount)} to ${formatINR(latest.amount)} in ${month}`,
  };
}

function pickRail(messages: ParsedMessage[], merchantId: string): PaymentRail {
  const counts: Record<PaymentRail, number> = {
    upi_autopay: 0,
    card_si: 0,
    nach: 0,
    unknown: 0,
  };
  for (const m of messages) {
    if (m.rail !== 'unknown') {
      counts[m.rail]++;
    }
  }
  const ranked: PaymentRail[] = ['upi_autopay', 'nach', 'card_si'];
  ranked.sort((a, b) => counts[b] - counts[a]);
  const topRail = ranked[0];
  if (topRail && counts[topRail] > 0) {
    return topRail;
  }
  const dict = getMerchantById(merchantId);
  return dict?.defaultRail ?? 'unknown';
}

function buildCancelGuideId(merchantId: string, rail: PaymentRail, category: RecurringSubscription['category']): string {
  const dict = getMerchantById(merchantId);
  if (dict?.cancelGuideId) return dict.cancelGuideId;
  if (category === 'investment') return 'sip-pause';
  if (rail === 'upi_autopay') return 'upi-autopay';
  if (rail === 'card_si' || rail === 'nach') return 'card-si';
  return 'upi-autopay';
}

function monthsBetweenDates(firstISO: string, refISO: string): number {
  const days = Math.max(0, daysBetween(firstISO, refISO));
  return Math.max(1, Math.round(days / 30.4375));
}

export interface DetectOptions {
  referenceDateISO?: string;
  overrides?: Record<string, SubscriptionOverride>;
  manualSubscriptions?: ManualSubscription[];
}

/**
 * Detect recurring payments from parsed messages, predict next debit dates, flag price changes,
 * and merge user overrides and manually added subscriptions.
 */
export function detectRecurringSubscriptions(
  parsedMessages: ParsedMessage[],
  options: DetectOptions = {}
): RecurringSubscription[] {
  const referenceDateISO = options.referenceDateISO ?? todayISO();
  const overrides = options.overrides ?? {};
  const manualSubscriptions = options.manualSubscriptions ?? [];

  // 1. Cancel refunded debits
  const effectiveMessages = filterRefundedDebits(parsedMessages);

  // 2. Group actionable messages by normalized merchantId
  const byMerchant = new Map<string, ParsedMessage[]>();
  for (const m of effectiveMessages) {
    if (m.messageType === 'irrelevant') continue;
    if (!m.merchantId) continue;
    const list = byMerchant.get(m.merchantId) ?? [];
    list.push(m);
    byMerchant.set(m.merchantId, list);
  }

  const results: RecurringSubscription[] = [];

  for (const [merchantId, merchantMessages] of byMerchant.entries()) {
    const clusters = splitConcurrentSubscriptions(merchantMessages);
    const hasMultipleClusters = clusters.length > 1;

    for (const cluster of clusters) {
      const sorted = [...cluster].sort((a, b) =>
        (a.date ?? '').localeCompare(b.date ?? '')
      );
      const debits = sorted.filter(
        (m) => m.messageType === 'debit' && m.amount !== null && m.date !== null
      );
      const mandates = sorted.filter((m) => m.messageType === 'mandate_created');
      const preDebits = sorted.filter((m) => m.messageType === 'pre_debit');
      const revokes = sorted.filter((m) => m.messageType === 'mandate_revoked');
      const explicitAutopayDebits = debits.filter((m) =>
        hasExplicitAutopaySignal(m.raw.body)
      );

      const hasMandateEvidence =
        mandates.length > 0 || preDebits.length > 0 || revokes.length > 0;

      const debitDates = debits.map((d) => d.date!).sort();
      const { cadence, avgGapDays, skippedCycles } = inferCadence(debitDates, sorted);

      // Qualification checks (high precision, high recall)
      let qualifies = false;

      if (hasMandateEvidence) {
        qualifies = true;
      } else if (debits.length >= 2 && cadence !== 'irregular') {
        if (debits.length === 2 && explicitAutopayDebits.length === 0) {
          // Guard against two random one-off orders with wildly different amounts
          const a = debits[0]!.amount ?? 0;
          const b = debits[1]!.amount ?? 0;
          const ratio = Math.min(a, b) > 0 ? Math.max(a, b) / Math.min(a, b) : Infinity;
          qualifies = ratio <= 1.35;
        } else {
          qualifies = true;
        }
      } else if (debits.length === 1 && explicitAutopayDebits.length === 1) {
        qualifies = true;
      }

      if (!qualifies) continue;

      // Determine latest amount
      const latestDebit = debits[debits.length - 1] ?? null;
      const latestAmountMsg =
        latestDebit ??
        [...preDebits, ...mandates].reverse().find((m) => m.amount !== null) ??
        null;
      const currentAmount = latestAmountMsg?.amount ?? 0;
      if (currentAmount <= 0 && revokes.length === 0) continue;

      // Determine status (active vs paused/revoked)
      let status: SubscriptionStatus = 'active';
      const latestRevoke = revokes[revokes.length - 1] ?? null;
      const latestActiveSignalDate = [
        latestDebit?.date ?? '',
        mandates[mandates.length - 1]?.date ?? '',
        preDebits[preDebits.length - 1]?.date ?? '',
      ]
        .filter(Boolean)
        .sort()
        .pop();

      if (
        latestRevoke &&
        (!latestActiveSignalDate || (latestRevoke.date ?? '') >= latestActiveSignalDate)
      ) {
        status = PAUSED_CUE_RE.test(latestRevoke.raw.body) ? 'paused' : 'revoked';
      }

      const dict = getMerchantById(merchantId);
      const baseName = dict?.name ?? sorted[0]?.merchantName ?? 'Unknown Merchant';
      const merchantName = hasMultipleClusters
        ? `${baseName} (${formatINR(currentAmount)})`
        : baseName;

      const id = hasMultipleClusters
        ? `${merchantId}::${Math.round(currentAmount)}`
        : merchantId;

      const rail = pickRail(sorted, merchantId);
      const category = dict?.category ?? sorted[0]?.category ?? 'other';
      const logoInitial =
        dict?.logoInitial ??
        baseName
          .split(' ')
          .map((w) => w[0] ?? '')
          .join('')
          .slice(0, 2)
          .toUpperCase();

      const priceChange = detectPriceChange(baseName, debits);

      // Confidence score & human-readable reason
      let confidence: Confidence;
      let confidenceReason: string;

      if (debits.length >= 3 && cadence !== 'irregular') {
        confidence = 'high';
        const gapPart = avgGapDays ? `~${avgGapDays} days apart` : cadence;
        const amountPart = priceChange
          ? `price changed ${formatINR(priceChange.previousAmount)} → ${formatINR(priceChange.newAmount)}`
          : 'same amount';
        const skipPart = skippedCycles > 0 ? ', 1 skipped cycle' : '';
        confidenceReason = `${debits.length} debits, ${gapPart}, ${amountPart}${skipPart}`;
      } else if (debits.length >= 2 && (hasMandateEvidence || explicitAutopayDebits.length > 0)) {
        confidence = 'high';
        const gapPart = avgGapDays ? `~${avgGapDays} days apart` : cadence;
        confidenceReason = `${debits.length} auto-debits, ${gapPart}, confirmed mandate`;
      } else if (debits.length >= 2) {
        confidence = 'medium';
        const gapPart = avgGapDays ? `~${avgGapDays} days apart` : cadence;
        confidenceReason = `${debits.length} debits, ${gapPart}, ${priceChange ? 'amount varied' : 'same amount'}`;
      } else if (debits.length === 1 && hasMandateEvidence) {
        confidence = 'medium';
        confidenceReason = `Mandate/pre-debit found + 1 debit (${formatINR(currentAmount)})`;
      } else if (debits.length === 1 && explicitAutopayDebits.length === 1) {
        confidence = 'medium';
        confidenceReason = `1 auto-debit with explicit autopay rail (${formatINR(currentAmount)})`;
      } else {
        confidence = 'low';
        confidenceReason =
          preDebits.length > 0
            ? 'Upcoming pre-debit notification received'
            : 'Mandate registered, awaiting first debit';
      }

      const firstSeenDate = sorted.find((m) => m.date)?.date ?? referenceDateISO;
      const lastDebitDate = latestDebit?.date ?? null;
      const preDebitDates = preDebits.map((m) => m.date).filter((d): d is string => Boolean(d));

      const nextDebitDate = predictNextDebitDate({
        cadence,
        debitDates,
        preDebitDates,
        fallbackDate: firstSeenDate,
        referenceDateISO,
        status,
      });

      const override = overrides[id];
      const finalName = override?.customName?.trim() || merchantName;
      const finalCategory = override?.category ?? category;

      results.push({
        id,
        merchantId,
        merchantName: finalName,
        category: finalCategory,
        rail,
        cadence,
        status,
        currentAmount,
        monthlyNormalizedAmount: normalizeToMonthly(currentAmount, cadence),
        nextDebitDate,
        lastDebitDate,
        firstSeenDate,
        monthsActive: monthsBetweenDates(firstSeenDate, referenceDateISO),
        confidence,
        confidenceReason,
        priceChange,
        cancelGuideId: buildCancelGuideId(merchantId, rail, finalCategory),
        logoInitial,
        transactions: sorted,
        isManual: false,
        userIntent: override?.userIntent ?? 'none',
        isDismissed: override?.isDismissed ?? false,
      });
    }
  }

  // Merge manually added subscriptions
  for (const manual of manualSubscriptions) {
    const override = overrides[manual.id];
    const finalName = override?.customName?.trim() || manual.merchantName;
    const finalCategory = override?.category ?? manual.category;
    const words = finalName.split(' ').filter(Boolean);
    const logoInitial =
      words.length >= 2
        ? `${words[0]?.[0] ?? 'S'}${words[1]?.[0] ?? ''}`.toUpperCase()
        : finalName.slice(0, 2).toUpperCase();

    results.push({
      id: manual.id,
      merchantId: manual.id,
      merchantName: finalName,
      category: finalCategory,
      rail: manual.rail,
      cadence: manual.cadence,
      status: 'active',
      currentAmount: manual.amount,
      monthlyNormalizedAmount: normalizeToMonthly(manual.amount, manual.cadence),
      nextDebitDate: manual.nextDebitDate,
      lastDebitDate: null,
      firstSeenDate: manual.createdAt.slice(0, 10),
      monthsActive: monthsBetweenDates(manual.createdAt.slice(0, 10), referenceDateISO),
      confidence: 'high',
      confidenceReason: 'Added manually by you',
      priceChange: null,
      cancelGuideId: buildCancelGuideId(manual.id, manual.rail, finalCategory),
      logoInitial,
      transactions: [],
      isManual: true,
      userIntent: override?.userIntent ?? manual.userIntent ?? 'none',
      isDismissed: override?.isDismissed ?? false,
    });
  }

  // Sort active first, then by soonest nextDebitDate, then by monthly amount descending
  return results.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'active' ? -1 : 1;
    }
    if (a.nextDebitDate && b.nextDebitDate) {
      const cmp = a.nextDebitDate.localeCompare(b.nextDebitDate);
      if (cmp !== 0) return cmp;
    }
    return b.monthlyNormalizedAmount - a.monthlyNormalizedAmount;
  });
}
