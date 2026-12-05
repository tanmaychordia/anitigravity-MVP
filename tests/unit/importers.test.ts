import { describe, expect, it } from 'vitest';
import { detectRecurringSubscriptions } from '@/lib/detect';
import {
  importBankCsvRows,
  parseCsvRows,
  previewBankCsv,
} from '@/lib/importers/bankCsv';
import { parseSmsBackupXml } from '@/lib/importers/smsXml';
import { parseMessages } from '@/lib/parser';
import {
  createEmptySnapshot,
  parseSnapshotJson,
  serializeSnapshot,
} from '@/lib/storage/snapshot';

describe('SMS Backup & Restore XML importer', () => {
  it('parses standard Android SMS Backup & Restore XML with entities and epoch ms dates', () => {
    const xml = `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?>
<smses count="4">
  <sms protocol="0" address="VM-HDFCBK" date="1762300800000" type="1" body="Rs.649.00 debited from HDFC Card at NETFLIX.COM &amp; Co on 05-11-25 via Standing Instruction." />
  <sms protocol="0" address="AX-ICICIB" date="1764892800000" type="1" body="Rs.139.00 debited to Spotify via UPI AutoPay on 05-12-25." />
  <sms protocol="0" address="+919876543210" date="1764892800000" type="2" body="Sent message should be skipped" />
  <sms protocol="0" address="JD-SBIUPI" date="1764900000" type="1" body="Paid &#x20B9;149 to YouTube Premium via UPI AutoPay." />
</smses>`;

    const result = parseSmsBackupXml(xml);
    expect(result.totalTagsFound).toBe(4);
    expect(result.skippedCount).toBe(1);
    expect(result.messages).toHaveLength(3);
    expect(result.warnings).toHaveLength(0);
    expect(result.messages[0]?.sender).toBe('VM-HDFCBK');
    expect(result.messages[0]?.body).toContain('NETFLIX.COM & Co');
    expect(result.messages[0]?.timestamp).toBe('2025-11-05');
    expect(result.messages[2]?.body).toContain('₹149');
  });

  it('tolerates truncated/partial XML files and reports a warning', () => {
    const partialXml = `<smses count="2">
  <sms address="VM-HDFCBK" date="2026-11-05" type="1" body="Rs.649 debited at Netflix via Standing Instruction on 05-11-26." />
  <sms address="AX-ICICIB" date="2026-12-05" type="1" body="Truncated without closing`;

    const result = parseSmsBackupXml(partialXml);
    expect(result.messages).toHaveLength(1);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('handles malformed, empty, and non-XML files cleanly', () => {
    expect(parseSmsBackupXml('').messages).toEqual([]);
    expect(parseSmsBackupXml('plain text not xml').warnings.length).toBeGreaterThan(0);
    expect(parseSmsBackupXml('<smses></smses>').warnings.length).toBeGreaterThan(0);
  });
});

describe('Bank statement CSV importer (multiple Indian bank header layouts)', () => {
  it('Layout 1: HDFC style (Date, Narration, Chq./Ref.No., Value Dt, Withdrawal Amt., Deposit Amt., Closing Balance)', () => {
    const hdfcCsv = `Date,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance
05/09/2026,"SI-NETFLIX.COM MUMBAI",00001,05/09/2026,"649.00","","1,10,000.00"
05/10/2026,"SI-NETFLIX.COM MUMBAI",00002,05/10/2026,"649.00","","1,09,351.00"
05/11/2026,"SI-NETFLIX.COM MUMBAI",00003,05/11/2026,"649.00","","1,08,702.00"
30/11/2026,"SALARY CREDIT ACME CORP",00004,30/11/2026,"","1,15,000.00","2,23,702.00"`;

    const preview = previewBankCsv(hdfcCsv);
    expect(preview.confident).toBe(true);
    expect(preview.mapping.dateCol).toBe(0);
    expect(preview.mapping.descriptionCol).toBe(1);
    expect(preview.mapping.debitCol).toBe(4);
    expect(preview.mapping.creditCol).toBe(5);

    const imported = importBankCsvRows(preview.rows, preview.mapping);
    expect(imported.debitRowsImported).toBe(3);

    const parsed = parseMessages(imported.messages);
    const subs = detectRecurringSubscriptions(parsed, { referenceDateISO: '2026-11-20' });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.merchantId).toBe('netflix');
    expect(subs[0]?.currentAmount).toBe(649);
  });

  it('Layout 2: SBI style (Txn Date, Value Date, Description, Ref No, Debit, Credit, Balance)', () => {
    const sbiCsv = `Txn Date,Value Date,Description,Ref No,Debit,Credit,Balance
10-09-2026,10-09-2026,ACH/DR/GROWW MUTUAL FUND SIP,REF1,"5,000.00",,45000.00
10-10-2026,10-10-2026,ACH/DR/GROWW MUTUAL FUND SIP,REF2,"5,000.00",,40000.00
10-11-2026,10-11-2026,ACH/DR/GROWW MUTUAL FUND SIP,REF3,"5,000.00",,35000.00`;

    const preview = previewBankCsv(sbiCsv);
    expect(preview.confident).toBe(true);
    expect(preview.mapping.descriptionCol).toBe(2);
    expect(preview.mapping.debitCol).toBe(4);

    const imported = importBankCsvRows(preview.rows, preview.mapping);
    expect(imported.debitRowsImported).toBe(3);

    const subs = detectRecurringSubscriptions(parseMessages(imported.messages), {
      referenceDateISO: '2026-11-20',
    });
    expect(subs[0]?.merchantId).toBe('groww-sip');
    expect(subs[0]?.rail).toBe('nach');
  });

  it('Layout 3: ICICI style with preamble metadata lines + Transaction Remarks', () => {
    const iciciCsv = `Account Statement for XX7319
Generated on 05-Dec-2026

Transaction Date,Transaction Remarks,Withdrawal Amount (INR),Deposit Amount (INR),Balance (INR)
14-Sep-26,UPI/DR/Spotify India/UPI AutoPay,119.00,,50000.00
14-Oct-26,UPI/DR/Spotify India/UPI AutoPay,139.00,,49861.00
14-Nov-26,UPI/DR/Spotify India/UPI AutoPay,139.00,,49722.00`;

    const preview = previewBankCsv(iciciCsv);
    expect(preview.confident).toBe(true);
    expect(preview.headerRowIndex).toBe(2);

    const imported = importBankCsvRows(preview.rows, preview.mapping);
    expect(imported.debitRowsImported).toBe(3);

    const subs = detectRecurringSubscriptions(parseMessages(imported.messages), {
      referenceDateISO: '2026-11-20',
    });
    expect(subs[0]?.merchantId).toBe('spotify');
    expect(subs[0]?.priceChange?.delta).toBe(20);
  });

  it('Layout 4: Single Amount + Dr/Cr Type column and manual column mapping override', () => {
    const singleAmtCsv = `Date,Particulars,Type,Amount
02/10/2026,YouTube Premium UPI AutoPay,DR,149.00
02/11/2026,YouTube Premium UPI AutoPay,DR,149.00
05/11/2026,Interest Credit,CR,420.00`;

    const preview = previewBankCsv(singleAmtCsv);
    expect(preview.confident).toBe(true);
    expect(preview.mapping.amountCol).toBe(3);
    expect(preview.mapping.typeCol).toBe(2);

    const imported = importBankCsvRows(preview.rows, preview.mapping);
    expect(imported.debitRowsImported).toBe(2);

    // Unrecognized headers trigger low-confidence preview so user can confirm mapping
    const weirdCsv = `ColA,ColB,ColC
02/10/2026,Airtel Postpaid,943`;
    const weirdPreview = previewBankCsv(weirdCsv);
    expect(weirdPreview.confident).toBe(false);
    expect(parseCsvRows('"a,b","c""d"\r\n1,2')).toEqual([
      ['a,b', 'c"d'],
      ['1', '2'],
    ]);
  });
});

describe('Snapshot JSON export/import validation', () => {
  it('round-trips valid snapshots and rejects malformed JSON', () => {
    const empty = createEmptySnapshot();
    const json = serializeSnapshot(empty);
    const parsed = parseSnapshotJson(json);
    expect(parsed.error).toBeNull();
    expect(parsed.snapshot?.version).toBe(1);

    expect(parseSnapshotJson('not json').error).not.toBeNull();
    expect(parseSnapshotJson('{"version": 99}').error).not.toBeNull();
    expect(parseSnapshotJson('{"version": 1}').error).not.toBeNull();
  });
});
