import { toISODate } from '../format';
import type { RawMessage } from '../types';

export interface XmlImportResult {
  messages: RawMessage[];
  totalTagsFound: number;
  skippedCount: number;
  warnings: string[];
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function extractAttributes(tagBody: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(tagBody)) !== null) {
    const key = match[1]?.toLowerCase();
    const rawVal = match[2] ?? match[3] ?? '';
    if (key) {
      attrs[key] = decodeXmlEntities(rawVal);
    }
  }
  return attrs;
}

function parseXmlTimestamp(rawDate?: string): string | undefined {
  if (!rawDate) return undefined;
  const trimmed = rawDate.trim();
  if (/^\d{12,14}$/.test(trimmed)) {
    const dt = new Date(Number(trimmed));
    if (!Number.isNaN(dt.getTime())) return toISODate(dt);
  }
  if (/^\d{9,10}$/.test(trimmed)) {
    const dt = new Date(Number(trimmed) * 1000);
    if (!Number.isNaN(dt.getTime())) return toISODate(dt);
  }
  const dt = new Date(trimmed);
  if (!Number.isNaN(dt.getTime())) {
    return toISODate(dt);
  }
  return undefined;
}

/**
 * Parse Android "SMS Backup & Restore" XML files (<smses><sms address="..." date="..." body="..." /></smses>).
 * Tolerates partial or truncated files by extracting every complete <sms ... /> entry and returning warnings.
 */
export function parseSmsBackupXml(xmlContent: string): XmlImportResult {
  const warnings: string[] = [];
  const trimmed = xmlContent.trim();

  if (!trimmed) {
    return {
      messages: [],
      totalTagsFound: 0,
      skippedCount: 0,
      warnings: ['The uploaded file is empty.'],
    };
  }

  if (!/<smses\b/i.test(trimmed) && !/<sms\b/i.test(trimmed)) {
    return {
      messages: [],
      totalTagsFound: 0,
      skippedCount: 0,
      warnings: [
        'This file does not look like an SMS Backup & Restore XML file (no <sms> entries found).',
      ],
    };
  }

  if (/<smses\b/i.test(trimmed) && !/<\/smses>/i.test(trimmed)) {
    warnings.push(
      'The XML file appears truncated (missing closing </smses> tag). Imported all complete SMS entries found.'
    );
  }

  const messages: RawMessage[] = [];
  let totalTagsFound = 0;
  let skippedCount = 0;

  // Match self-closing <sms ... /> or <sms ...>...</sms>
  const smsTagRe = /<sms\b([^>]*?)(?:\/>|>([\s\S]*?)<\/sms>)/gi;
  let match: RegExpExecArray | null;

  while ((match = smsTagRe.exec(trimmed)) !== null) {
    totalTagsFound++;
    const attrs = extractAttributes(match[1] ?? '');
    const innerText = match[2] ? decodeXmlEntities(match[2]).trim() : '';

    // In Android SMS Backup & Restore, type="1" is received (inbox) and type="2" is sent.
    if (attrs.type && attrs.type !== '1') {
      skippedCount++;
      continue;
    }

    const body = (attrs.body ?? innerText).trim();
    if (!body) {
      skippedCount++;
      continue;
    }

    const sender = attrs.address?.trim() || undefined;
    const timestamp = parseXmlTimestamp(attrs.date ?? attrs.readable_date);

    messages.push({
      id: `xml-${messages.length + 1}`,
      source: 'xml',
      sender,
      body,
      timestamp,
    });
  }

  if (totalTagsFound === 0) {
    warnings.push('No valid <sms> entries could be read from this XML file.');
  }

  return {
    messages,
    totalTagsFound,
    skippedCount,
    warnings,
  };
}
