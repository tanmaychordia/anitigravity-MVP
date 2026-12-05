import { extractDate } from '../parser';
import type { RawMessage } from '../types';

export interface CsvColumnMapping {
  dateCol: number;
  descriptionCol: number;
  debitCol: number;
  creditCol: number;
  /** Optional single-amount column when bank uses Amount + Type (Dr/Cr) instead of separate Debit/Credit columns */
  amountCol: number;
  typeCol: number;
  balanceCol: number;
}

export interface CsvPreview {
  headers: string[];
  headerRowIndex: number;
  rows: string[][];
  sampleRows: string[][];
  mapping: CsvColumnMapping;
  confident: boolean;
  warnings: string[];
}

export interface CsvImportResult {
  messages: RawMessage[];
  totalRows: number;
  debitRowsImported: number;
  warnings: string[];
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, embedded commas, escaped quotes, and CRLF.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, ''); // Strip UTF-8 BOM if present

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

function matchHeader(headers: string[], patterns: RegExp[]): number {
  for (const pattern of patterns) {
    const idx = headers.findIndex((h) => pattern.test(h.trim()));
    if (idx !== -1) return idx;
  }
  return -1;
}

/**
 * Locate the header row (skipping bank statement metadata preamble lines like "Account No: ...").
 */
function findHeaderRowIndex(rows: string[][]): number {
  const limit = Math.min(rows.length, 15);
  for (let i = 0; i < limit; i++) {
    const row = rows[i] ?? [];
    if (row.length < 3) continue;
    const joined = row.join(' ').toLowerCase();
    const hasDate = /\bdate\b/.test(joined);
    const hasDesc = /\b(?:narration|description|particulars|remarks|details)\b/.test(joined);
    const hasAmt = /\b(?:debit|withdrawal|credit|deposit|amount|dr)\b/.test(joined);
    if (hasDate && (hasDesc || hasAmt)) {
      return i;
    }
  }
  return 0;
}

export function detectCsvMapping(headers: string[]): {
  mapping: CsvColumnMapping;
  confident: boolean;
} {
  const dateCol = matchHeader(headers, [
    /^(?:txn|transaction)\s*date$/i,
    /^date$/i,
    /date/i,
  ]);
  const descriptionCol = matchHeader(headers, [
    /^narration$/i,
    /^(?:transaction\s*)?(?:description|remarks|particulars|details)$/i,
    /(?:narration|description|particulars|remarks|merchant|payee)/i,
  ]);
  const debitCol = matchHeader(headers, [
    /^withdrawal\s*(?:amt\.?|amount)?(?:\s*\(.*\))?$/i,
    /^debit\s*(?:amt\.?|amount)?(?:\s*\(.*\))?$/i,
    /\b(?:debit|withdrawal|dr\s*amt)\b/i,
  ]);
  const creditCol = matchHeader(headers, [
    /^deposit\s*(?:amt\.?|amount)?(?:\s*\(.*\))?$/i,
    /^credit\s*(?:amt\.?|amount)?(?:\s*\(.*\))?$/i,
    /\b(?:credit|deposit|cr\s*amt)\b/i,
  ]);
  const amountCol =
    debitCol === -1
      ? matchHeader(headers, [/^(?:txn\s*|transaction\s*)?amount(?:\s*\(.*\))?$/i, /amount/i])
      : -1;
  const typeCol = matchHeader(headers, [/^(?:cr\/dr|dr\/cr|type|txn\s*type|indicator)$/i]);
  const balanceCol = matchHeader(headers, [/(?:closing\s*)?balance/i]);

  const confident =
    dateCol !== -1 && descriptionCol !== -1 && (debitCol !== -1 || amountCol !== -1);

  return {
    mapping: {
      dateCol,
      descriptionCol,
      debitCol,
      creditCol,
      amountCol,
      typeCol,
      balanceCol,
    },
    confident,
  };
}

/**
 * Inspect a bank statement CSV and auto-detect column headers for confirmation in the UI.
 */
export function previewBankCsv(csvText: string): CsvPreview {
  const warnings: string[] = [];
  const allRows = parseCsvRows(csvText);

  if (allRows.length < 2) {
    return {
      headers: allRows[0] ?? [],
      headerRowIndex: 0,
      rows: [],
      sampleRows: [],
      mapping: {
        dateCol: -1,
        descriptionCol: -1,
        debitCol: -1,
        creditCol: -1,
        amountCol: -1,
        typeCol: -1,
        balanceCol: -1,
      },
      confident: false,
      warnings: ['CSV file has fewer than 2 rows. Please upload a valid bank statement CSV.'],
    };
  }

  const headerRowIndex = findHeaderRowIndex(allRows);
  const headers = allRows[headerRowIndex] ?? [];
  const dataRows = allRows
    .slice(headerRowIndex + 1)
    .filter((r) => r.length >= 2 && r.some((cell) => cell.length > 0));

  const { mapping, confident } = detectCsvMapping(headers);
  if (!confident) {
    warnings.push(
      'Could not confidently detect all columns. Please confirm the Date, Description, and Debit columns below.'
    );
  }

  return {
    headers,
    headerRowIndex,
    rows: dataRows,
    sampleRows: dataRows.slice(0, 5),
    mapping,
    confident,
    warnings,
  };
}

function parseNumericCell(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/[₹$,\s]/g, '')
    .replace(/^(?:rs\.?|inr)/i, '')
    .replace(/(?:dr|cr)$/i, '')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned === '--') return null;
  const val = Number.parseFloat(cleaned);
  return Number.isFinite(val) ? val : null;
}

/**
 * Convert parsed CSV data rows into RawMessage items using the confirmed column mapping.
 */
export function importBankCsvRows(
  rows: string[][],
  mapping: CsvColumnMapping
): CsvImportResult {
  const warnings: string[] = [];
  const messages: RawMessage[] = [];

  if (
    mapping.dateCol < 0 ||
    mapping.descriptionCol < 0 ||
    (mapping.debitCol < 0 && mapping.amountCol < 0)
  ) {
    return {
      messages: [],
      totalRows: rows.length,
      debitRowsImported: 0,
      warnings: ['Please select Date, Description, and Debit/Amount columns before importing.'],
    };
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const rawDate = row[mapping.dateCol]?.trim() ?? '';
    const rawDesc = row[mapping.descriptionCol]?.trim() ?? '';
    if (!rawDesc) continue;

    let debitAmount: number | null = null;

    if (mapping.debitCol >= 0) {
      const val = parseNumericCell(row[mapping.debitCol]);
      if (val !== null && val > 0) {
        debitAmount = Math.abs(val);
      }
    } else if (mapping.amountCol >= 0) {
      const val = parseNumericCell(row[mapping.amountCol]);
      const typeCell = mapping.typeCol >= 0 ? (row[mapping.typeCol] ?? '').toLowerCase() : '';
      if (val !== null) {
        if (mapping.typeCol >= 0) {
          if (/\b(?:dr|debit|withdrawal)\b/.test(typeCell) && val > 0) {
            debitAmount = Math.abs(val);
          }
        } else if (val < 0) {
          debitAmount = Math.abs(val);
        }
      }
    }

    if (debitAmount === null || debitAmount <= 0) {
      continue;
    }

    const isoDate = extractDate(rawDate) ?? undefined;
    const datePhrase = isoDate ? ` on ${isoDate}` : rawDate ? ` on ${rawDate}` : '';

    messages.push({
      id: `csv-${i + 1}`,
      source: 'csv',
      sender: 'BANK-CSV',
      body: `Rs.${debitAmount.toFixed(2)} debited${datePhrase} towards ${rawDesc}`,
      timestamp: isoDate,
    });
  }

  return {
    messages,
    totalRows: rows.length,
    debitRowsImported: messages.length,
    warnings,
  };
}
