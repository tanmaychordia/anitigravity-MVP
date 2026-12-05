import type { MessageType, ParsedMessage, PaymentRail, RawMessage } from '../types';
import { findMerchantByText, normalizeUnknownMerchant } from './merchants';
import {
  BANK_PATTERNS,
  MERCHANT_EXTRACTION_PATTERNS,
  MESSAGE_TYPE_PATTERNS,
  NOISE_PATTERNS,
  RAIL_PATTERNS,
} from './patterns';

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isValidYMD(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function formatYMD(year: number, month: number, day: number): string | null {
  if (!isValidYMD(year, month, day)) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Extract transaction or scheduled debit amount in INR.
 * Strips balance / credit limit suffixes so "Avl Bal Rs. 45,000" is never mistaken for the debit.
 */
export function extractAmount(text: string): number | null {
  // Remove balance / limit clauses before scanning for primary amount
  const cleaned = text
    .replace(
      /\b(?:avl\.?\s*bal(?:ance)?|available\s*(?:bal(?:ance)?|limit)|bal(?:ance)?\s*(?:is|:)|closing\s*bal(?:ance)?|credit\s*limit|total\s*limit)\b[^.;\n]*/gi,
      ' '
    )
    .replace(/\b(?:min(?:imum)?\s*due|total\s*due)\b[^.;\n]*/gi, ' ');

  const amountRegex =
    /(?:₹|rs\.?|inr)\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/gi;

  const matches: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = amountRegex.exec(cleaned)) !== null) {
    const rawNum = match[1]?.replace(/,/g, '');
    if (!rawNum) continue;
    const value = Number.parseFloat(rawNum);
    if (Number.isFinite(value) && value > 0 && value < 10_000_000) {
      matches.push(Math.round(value * 100) / 100);
    }
  }

  return matches[0] ?? null;
}

/**
 * Extract normalized ISO date (YYYY-MM-DD) from Indian bank SMS formats,
 * falling back to the SMS timestamp when no date is present in the message body.
 */
export function extractDate(text: string, fallbackTimestamp?: string): string | null {
  let fallbackYear = new Date().getFullYear();
  let fallbackMonth = new Date().getMonth() + 1;
  let fallbackISO: string | null = null;

  if (fallbackTimestamp) {
    const isoMatch = fallbackTimestamp.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]);
      const d = Number(isoMatch[3]);
      const validated = formatYMD(y, m, d);
      if (validated) {
        fallbackYear = y;
        fallbackMonth = m;
        fallbackISO = validated;
      }
    } else {
      const parsed = new Date(fallbackTimestamp);
      if (!Number.isNaN(parsed.getTime())) {
        fallbackYear = parsed.getUTCFullYear();
        fallbackMonth = parsed.getUTCMonth() + 1;
        fallbackISO = formatYMD(fallbackYear, fallbackMonth, parsed.getUTCDate());
      }
    }
  }

  // 1. ISO YYYY-MM-DD
  const isoInBody = text.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (isoInBody) {
    const res = formatYMD(Number(isoInBody[1]), Number(isoInBody[2]), Number(isoInBody[3]));
    if (res) return res;
  }

  // 2. DD-Mon-YYYY or DD Mon YYYY or DD-Mon-YY or DD Mon YY (e.g., 05-Dec-26, 5 Oct 2026)
  const dMonY = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\s/-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[,\s/-]+(\d{2}|\d{4})\b/i
  );
  if (dMonY) {
    const day = Number(dMonY[1]);
    const month = MONTH_MAP[dMonY[2]!.toLowerCase()];
    const rawYear = Number(dMonY[3]);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    if (month) {
      const res = formatYMD(year, month, day);
      if (res) return res;
    }
  }

  // 3. Mon DD, YYYY (e.g., Dec 05, 2026)
  const monDY = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(0?[1-9]|[12]\d|3[01]),?\s+(\d{4})\b/i
  );
  if (monDY) {
    const month = MONTH_MAP[monDY[1]!.toLowerCase()];
    const day = Number(monDY[2]);
    const year = Number(monDY[3]);
    if (month) {
      const res = formatYMD(year, month, day);
      if (res) return res;
    }
  }

  // 4. DD-MM-YYYY / DD/MM/YYYY / DD-MM-YY / DD/MM/YY (Indian default day-first)
  const dmy = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](\d{2}|\d{4})\b/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const rawYear = Number(dmy[3]);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    const res = formatYMD(year, month, day);
    if (res) return res;
  }

  // 5. DD Mon without year (e.g., "05 Dec", "14-Nov")
  const dMon = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\s-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  if (dMon) {
    const day = Number(dMon[1]);
    const month = MONTH_MAP[dMon[2]!.toLowerCase()];
    if (month) {
      let year = fallbackYear;
      // Handle year-end rollover (e.g., Dec SMS scheduling a Jan debit, or Jan SMS referring to Dec)
      if (fallbackMonth === 12 && month === 1) {
        year = fallbackYear + 1;
      } else if (fallbackMonth === 1 && month === 12) {
        year = fallbackYear - 1;
      }
      const res = formatYMD(year, month, day);
      if (res) return res;
    }
  }

  return fallbackISO;
}

export function detectBank(text: string, sender?: string): string | null {
  const combined = `${sender ?? ''} ${text}`;
  for (const { bank, pattern } of BANK_PATTERNS) {
    if (pattern.test(combined)) {
      return bank;
    }
  }
  return null;
}

export function detectRail(text: string): PaymentRail {
  for (const { rail, pattern } of RAIL_PATTERNS) {
    if (pattern.test(text)) {
      return rail;
    }
  }
  return 'unknown';
}

function classifyMessageType(text: string): { type: MessageType; reason: string } {
  // 1. Hard noise filters
  if (NOISE_PATTERNS.otp.test(text)) {
    return { type: 'irrelevant', reason: 'otp' };
  }
  if (NOISE_PATTERNS.statementSummary.test(text)) {
    return { type: 'irrelevant', reason: 'statement_summary' };
  }
  if (NOISE_PATTERNS.refund.test(text)) {
    return { type: 'irrelevant', reason: 'refund' };
  }
  if (NOISE_PATTERNS.credit.test(text)) {
    return { type: 'irrelevant', reason: 'credit' };
  }

  // Check promo only if no real executed transaction or mandate action verb is present
  const hasRealAction =
    MESSAGE_TYPE_PATTERNS.mandateRevoked.some((p) => p.test(text)) ||
    MESSAGE_TYPE_PATTERNS.failedDebit.some((p) => p.test(text)) ||
    MESSAGE_TYPE_PATTERNS.preDebit.some((p) => p.test(text)) ||
    MESSAGE_TYPE_PATTERNS.mandateCreated.some((p) => p.test(text)) ||
    /\b(?:debited|auto-?debited|deducted|charged|spent|withdrawn)\b/i.test(text);

  if (NOISE_PATTERNS.promo.test(text) && !hasRealAction) {
    return { type: 'irrelevant', reason: 'promotional' };
  }

  // 2. Mandate revoked / paused
  if (MESSAGE_TYPE_PATTERNS.mandateRevoked.some((p) => p.test(text))) {
    return { type: 'mandate_revoked', reason: 'mandate_revoked_keyword' };
  }

  // 3. Failed debit
  if (MESSAGE_TYPE_PATTERNS.failedDebit.some((p) => p.test(text))) {
    return { type: 'failed_debit', reason: 'failed_debit_keyword' };
  }

  // 4. Pre-debit upcoming notification
  if (MESSAGE_TYPE_PATTERNS.preDebit.some((p) => p.test(text))) {
    return { type: 'pre_debit', reason: 'pre_debit_keyword' };
  }

  // 5. Mandate created / registered
  if (MESSAGE_TYPE_PATTERNS.mandateCreated.some((p) => p.test(text))) {
    return { type: 'mandate_created', reason: 'mandate_created_keyword' };
  }

  // 6. Executed debit
  if (MESSAGE_TYPE_PATTERNS.debit.some((p) => p.test(text))) {
    return { type: 'debit', reason: 'debit_keyword' };
  }

  // 7. Pure balance alert or other non-transactional SMS
  if (NOISE_PATTERNS.pureBalance.test(text)) {
    return { type: 'irrelevant', reason: 'balance_alert' };
  }

  return { type: 'irrelevant', reason: 'unmatched' };
}

function extractRawMerchant(text: string): string | null {
  for (const pattern of MERCHANT_EXTRACTION_PATTERNS) {
    const match = text.match(pattern);
    const candidate = match?.[1]?.trim();
    if (
      candidate &&
      candidate.length >= 2 &&
      !/^(?:rs\.?|inr|₹|your|a\/c|acct|account|card|upi|bank|india|mandate|autopay)$/i.test(
        candidate
      )
    ) {
      return candidate;
    }
  }
  return null;
}

/**
 * Parse a single SMS, email snippet, or bank statement narration using deterministic rules.
 */
export function parseMessage(raw: RawMessage): ParsedMessage {
  const body = raw.body.replace(/\s+/g, ' ').trim();
  const bank = detectBank(body, raw.sender);
  const { type: messageType, reason } = classifyMessageType(body);

  // For irrelevant messages other than refunds, avoid over-extracting merchant noise
  const isRefund = messageType === 'irrelevant' && reason === 'refund';
  const amount = messageType !== 'irrelevant' || isRefund ? extractAmount(body) : null;
  const date = extractDate(body, raw.timestamp);
  const rail = messageType !== 'irrelevant' ? detectRail(body) : 'unknown';

  // If a message matched "debit" keyword but has neither an amount nor a mandate signal, treat as irrelevant
  if (messageType === 'debit' && amount === null) {
    return {
      id: raw.id,
      raw,
      messageType: 'irrelevant',
      amount: null,
      date,
      merchantRaw: null,
      merchantId: null,
      merchantName: null,
      category: 'other',
      rail: 'unknown',
      bank,
      reason: 'missing_amount',
    };
  }

  let merchantRaw: string | null = null;
  let merchantId: string | null = null;
  let merchantName: string | null = null;
  let category: ParsedMessage['category'] = 'other';

  if (messageType !== 'irrelevant' || isRefund) {
    const dictMatch = findMerchantByText(body);
    if (dictMatch) {
      merchantRaw = dictMatch.name;
      merchantId = dictMatch.id;
      merchantName = dictMatch.name;
      category = dictMatch.category;
    } else {
      const extracted = extractRawMerchant(body);
      if (extracted) {
        merchantRaw = extracted;
        const normalized = normalizeUnknownMerchant(extracted);
        merchantId = normalized.id;
        merchantName = normalized.name;
        category = normalized.category;
      }
    }
  }

  return {
    id: raw.id,
    raw,
    messageType,
    amount,
    date,
    merchantRaw,
    merchantId,
    merchantName,
    category,
    rail,
    bank,
    reason,
  };
}

export function parseMessages(messages: RawMessage[]): ParsedMessage[] {
  return messages.map(parseMessage);
}

/**
 * Split pasted multi-message text into individual RawMessage records.
 * Handles blank-line separation and heuristic SMS boundary detection.
 */
export function splitPastedMessages(text: string, fallbackTimestamp?: string): RawMessage[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Primary split: double newlines (blank lines)
  let chunks = normalized
    .split(/\n\s*\n+/)
    .map((c) => c.trim())
    .filter(Boolean);

  // If user pasted one message per line without blank lines, split lines when multiple lines look like separate SMS
  if (chunks.length === 1 && chunks[0]!.includes('\n')) {
    const lines = chunks[0]!
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const smsLikeLines = lines.filter((line) =>
      /(?:rs\.?|inr|₹|debited|credited|mandate|autopay|otp|bal|a\/c|card|upi)/i.test(line)
    );
    if (smsLikeLines.length >= 2) {
      chunks = lines;
    }
  }

  return chunks.map((chunk, idx) => {
    // Support optional "SENDER: message body" prefix (e.g., "VM-HDFCBK: Rs.649 debited...")
    const senderMatch = chunk.match(/^([A-Z]{2}-[A-Z0-9]{4,10}|[A-Z]{4,10})\s*[:\-]\s+([\s\S]+)$/);
    if (senderMatch) {
      return {
        id: `paste-${idx + 1}`,
        source: 'paste',
        sender: senderMatch[1],
        body: senderMatch[2]!.trim(),
        timestamp: fallbackTimestamp,
      };
    }
    return {
      id: `paste-${idx + 1}`,
      source: 'paste',
      body: chunk,
      timestamp: fallbackTimestamp,
    };
  });
}
