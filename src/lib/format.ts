import type { Cadence } from './types';

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format an amount in Indian numbering format (e.g., ₹1,23,456 or ₹499.50).
 */
export function formatINR(amount: number, forceDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  const hasPaise = Math.abs(rounded - Math.trunc(rounded)) > 0.001;
  if (forceDecimals || hasPaise) {
    return inrDecimalFormatter.format(rounded);
  }
  return inrWholeFormatter.format(Math.round(rounded));
}

/**
 * Normalize a recurring payment amount to its monthly equivalent.
 */
export function normalizeToMonthly(amount: number, cadence: Cadence): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  switch (cadence) {
    case 'weekly':
      return Math.round(((amount * 52) / 12) * 100) / 100;
    case 'monthly':
      return Math.round(amount * 100) / 100;
    case 'quarterly':
      return Math.round((amount / 3) * 100) / 100;
    case 'yearly':
      return Math.round((amount / 12) * 100) / 100;
    case 'irregular':
      return Math.round(amount * 100) / 100;
  }
}

export function toISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const parts = iso.slice(0, 10).split('-').map(Number);
  const year = parts[0] ?? 1970;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  return new Date(Date.UTC(year, month, day));
}

export function daysBetween(startISO: string, endISO: string): number {
  const a = parseISODate(startISO).getTime();
  const b = parseISODate(endISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

/**
 * Add calendar months while clamping to month-end (e.g., Jan 31 + 1 month -> Feb 28/29).
 * Optionally preserves an anchor day-of-month so Feb 28 + 1 month returns Mar 31 when anchored to 31.
 */
export function addMonthsClamped(iso: string, months: number, anchorDay?: number): string {
  const d = parseISODate(iso);
  const startYear = d.getUTCFullYear();
  const startMonth = d.getUTCMonth();
  const targetDay = anchorDay ?? d.getUTCDate();

  const totalMonths = startYear * 12 + startMonth + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;

  const lastDayOfMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(targetDay, lastDayOfMonth);

  return toISODate(new Date(Date.UTC(targetYear, targetMonth, clampedDay)));
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatShortDate(iso: string): string {
  const d = parseISODate(iso);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const mon = MONTH_SHORT[d.getUTCMonth()] ?? 'Jan';
  return `${day} ${mon}`;
}

export function formatFullDate(iso: string): string {
  const d = parseISODate(iso);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const mon = MONTH_SHORT[d.getUTCMonth()] ?? 'Jan';
  return `${day} ${mon} ${d.getUTCFullYear()}`;
}

export function monthShortName(iso: string): string {
  const d = parseISODate(iso);
  return MONTH_SHORT[d.getUTCMonth()] ?? 'Jan';
}

export function monthLongName(yearMonth: string): string {
  const parts = yearMonth.split('-').map(Number);
  const monthIdx = (parts[1] ?? 1) - 1;
  return MONTH_LONG[monthIdx] ?? 'January';
}

export function yearMonthKey(iso: string): string {
  return iso.slice(0, 7);
}
