import { addDaysISO, formatFullDate, formatINR } from '../format';
import { RAIL_LABELS, type RecurringSubscription } from '../types';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function isoToCompactDate(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, '');
}

function formatUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function buildVEvent(sub: RecurringSubscription, dtstamp: string): string | null {
  if (!sub.nextDebitDate || sub.status !== 'active') return null;

  const reminderDate = addDaysISO(sub.nextDebitDate, -2);
  const endDate = addDaysISO(reminderDate, 1);
  const amountLabel = formatINR(sub.currentAmount);

  const summary = escapeIcsText(
    `Autopay reminder: ${sub.merchantName} (${amountLabel}) renews in 2 days`
  );
  const description = escapeIcsText(
    `${sub.merchantName} is predicted to auto-debit ${amountLabel} on ${formatFullDate(sub.nextDebitDate)} via ${RAIL_LABELS[sub.rail]}. Cancel or pause at least 24 hours before the debit if you no longer use it.`
  );
  const uid = `${sub.id.replace(/[^a-zA-Z0-9._-]/g, '-')}-${isoToCompactDate(sub.nextDebitDate)}@autopay-tracker.local`;

  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;VALUE=DATE:${isoToCompactDate(reminderDate)}`,
    `DTEND;VALUE=DATE:${isoToCompactDate(endDate)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n');
}

/**
 * Generate an RFC-5545 compliant .ics calendar file for a single recurring payment,
 * placing an all-day reminder event 2 days before the predicted debit date.
 */
export function generateSubscriptionIcs(
  subscription: RecurringSubscription,
  now: Date = new Date()
): string {
  return generateAllSubscriptionsIcs([subscription], now);
}

/**
 * Generate an RFC-5545 compliant .ics calendar file for all active recurring payments
 * that have a predicted next debit date.
 */
export function generateAllSubscriptionsIcs(
  subscriptions: RecurringSubscription[],
  now: Date = new Date()
): string {
  const dtstamp = formatUtcTimestamp(now);
  const events = subscriptions
    .filter((s) => !s.isDismissed && s.status === 'active' && s.nextDebitDate)
    .map((s) => buildVEvent(s, dtstamp))
    .filter((e): e is string => Boolean(e));

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Autopay Tracker//Renewal Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Autopay Renewal Reminders',
    ...events,
    'END:VCALENDAR',
    '',
  ];

  return lines.join('\r\n');
}

/**
 * Trigger a purely client-side file download for an .ics string.
 */
export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
