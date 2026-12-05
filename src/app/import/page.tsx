'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  FileText,
  Lock,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAppState } from '@/context/AppStateContext';
import { formatINR } from '@/lib/format';
import {
  importBankCsvRows,
  previewBankCsv,
  type CsvColumnMapping,
  type CsvPreview,
} from '@/lib/importers/bankCsv';
import { parseSmsBackupXml } from '@/lib/importers/smsXml';
import { splitPastedMessages } from '@/lib/parser';
import type { ImportSummary } from '@/lib/types';

type TabId = 'paste' | 'xml' | 'csv' | 'sample';

export default function ImportPage() {
  const router = useRouter();
  const { loadSampleData, importMessages, hasData, snapshot } = useAppState();

  const [activeTab, setActiveTab] = useState<TabId>('paste');
  const [pasteText, setPasteText] = useState('');
  const [mergeMode, setMergeMode] = useState<'replace' | 'merge'>('replace');
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  // CSV preview state for header mapping confirmation
  const [csvPreview, setCsvPreview] = useState<CsvPreview | null>(null);
  const [csvMapping, setCsvMapping] = useState<CsvColumnMapping | null>(null);
  const [csvFilename, setCsvFilename] = useState<string>('');

  const handleLoadSample = async () => {
    setError(null);
    setWarnings([]);
    const res = await loadSampleData();
    setSummary(res);
    router.push('/dashboard');
  };

  const handlePasteImport = async () => {
    setError(null);
    setWarnings([]);
    const msgs = splitPastedMessages(pasteText);
    if (msgs.length === 0) {
      setError('Paste at least one bank or UPI SMS message above.');
      return;
    }
    const res = await importMessages(msgs, 'paste', mergeMode);
    setSummary(res);
  };

  const handleXmlUpload = async (file: File | null) => {
    setError(null);
    setWarnings([]);
    if (!file) return;
    const text = await file.text();
    const parsed = parseSmsBackupXml(text);
    setWarnings(parsed.warnings);
    if (parsed.messages.length === 0) {
      setError(parsed.warnings[0] ?? 'No SMS messages found in that XML file.');
      return;
    }
    const res = await importMessages(parsed.messages, 'xml', mergeMode);
    setSummary(res);
  };

  const handleCsvFileSelect = async (file: File | null) => {
    setError(null);
    setWarnings([]);
    setSummary(null);
    if (!file) return;
    setCsvFilename(file.name);
    const text = await file.text();
    const preview = previewBankCsv(text);
    setCsvPreview(preview);
    setCsvMapping(preview.mapping);
    setWarnings(preview.warnings);
    if (preview.rows.length === 0) {
      setError(preview.warnings[0] ?? 'Could not read rows from that CSV.');
    }
  };

  const handleConfirmCsvImport = async () => {
    if (!csvPreview || !csvMapping) return;
    setError(null);
    const result = importBankCsvRows(csvPreview.rows, csvMapping);
    if (result.messages.length === 0) {
      setError(
        result.warnings[0] ??
          'No debit rows found using the selected columns. Try adjusting the Debit/Amount column.'
      );
      return;
    }
    const res = await importMessages(result.messages, 'csv', mergeMode);
    setSummary(res);
  };

  const tabs: Array<{ id: TabId; label: string; icon: typeof ClipboardPaste }> = [
    { id: 'paste', label: 'Paste SMS', icon: ClipboardPaste },
    { id: 'xml', label: 'SMS Backup XML', icon: FileText },
    { id: 'csv', label: 'Bank CSV', icon: FileSpreadsheet },
    { id: 'sample', label: 'Sample data', icon: Sparkles },
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Import your messages
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Parse bank SMS, UPI AutoPay alerts, Android SMS backups, or bank statement CSVs directly
            in your browser. Nothing is uploaded anywhere.
          </p>
        </div>

        {/* Summary banner after import */}
        {summary && (
          <div
            role="status"
            data-testid="import-summary"
            className="flex flex-col justify-between gap-4 rounded-2xl border border-accent-border bg-accent-soft p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-ink">
                  Read {summary.totalMessagesRead} message
                  {summary.totalMessagesRead === 1 ? '' : 's'} → found {summary.recurringCount}{' '}
                  recurring payment{summary.recurringCount === 1 ? '' : 's'},{' '}
                  <span className="font-mono tabular-nums-inr">
                    {formatINR(summary.monthlyTotal)}/month
                  </span>
                  .
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Saved locally in your browser&apos;s IndexedDB.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Open dashboard →
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {warnings.length > 0 && !error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            {warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}

        {/* Mode selector if user already has personal data */}
        {hasData && !snapshot.isSampleData && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm">
            <span className="font-medium text-ink">When importing new data:</span>
            <div className="flex items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-ink-muted">
                <input
                  type="radio"
                  name="import-mode"
                  value="replace"
                  checked={mergeMode === 'replace'}
                  onChange={() => setMergeMode('replace')}
                  className="accent-accent"
                />
                Replace existing
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-ink-muted">
                <input
                  type="radio"
                  name="import-mode"
                  value="merge"
                  checked={mergeMode === 'merge'}
                  onChange={() => setMergeMode('merge')}
                  className="accent-accent"
                />
                Add to existing
              </label>
            </div>
          </div>
        )}

        {/* Import method tabs */}
        <div
          role="tablist"
          aria-label="Import methods"
          className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-surface p-1.5 sm:grid-cols-4"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={active}
                aria-controls={`panel-${id}`}
                onClick={() => {
                  setActiveTab(id);
                  setError(null);
                  setWarnings([]);
                }}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm ${
                  active
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Panel 1: Paste SMS */}
        {activeTab === 'paste' && (
          <section
            role="tabpanel"
            id="panel-paste"
            aria-labelledby="tab-paste"
            className="space-y-4 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <div>
              <label htmlFor="paste-sms-input" className="block text-sm font-semibold text-ink">
                Paste bank SMS or email alerts
              </label>
              <p className="mt-1 text-xs text-ink-muted">
                Separate multiple messages with a blank line (or put one SMS per line). OTPs,
                promos, and balance alerts are ignored automatically.
              </p>
            </div>
            <textarea
              id="paste-sms-input"
              rows={9}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Example:\nVM-HDFCBK: Rs.649.00 debited from HDFC Bank Credit Card XX4821 at NETFLIX.COM on 05-11-26 via Standing Instruction.\n\nAX-ICICIB: ICICI Bank Acct XX7319 debited for Rs.139.00 on 14-11-26; UPI AutoPay to Spotify India.`}
              className="w-full rounded-xl border border-slate-300 bg-canvas p-3.5 font-mono text-xs leading-relaxed text-ink placeholder:text-slate-400 focus:border-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <Lock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                Parsed 100% locally in your browser
              </p>
              <button
                type="button"
                id="btn-parse-pasted"
                onClick={handlePasteImport}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Analyze pasted messages
              </button>
            </div>
          </section>
        )}

        {/* Panel 2: Android SMS Backup & Restore XML */}
        {activeTab === 'xml' && (
          <section
            role="tabpanel"
            id="panel-xml"
            aria-labelledby="tab-xml"
            className="space-y-5 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <div>
              <h2 className="text-base font-bold text-ink">
                Upload an Android SMS Backup XML file
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Supports the standard XML format exported by the free Android app{' '}
                <strong className="font-semibold text-ink">SMS Backup &amp; Restore</strong>.
              </p>
            </div>

            {/* Illustrated 3-step guide */}
            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  step: '1',
                  title: 'Install & back up',
                  desc: 'Open SMS Backup & Restore on Android → tap Set up a backup → turn on Messages only.',
                },
                {
                  step: '2',
                  title: 'Save to phone',
                  desc: 'Choose "Your phone" as the backup location and tap Back up now to save an .xml file.',
                },
                {
                  step: '3',
                  title: 'Select XML below',
                  desc: 'Pick that .xml file here. Only debit, mandate, and pre-debit SMS are read locally.',
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-canvas p-3.5"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.desc}</p>
                </li>
              ))}
            </ol>

            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-canvas p-6 text-center">
              <label
                htmlFor="xml-file-input"
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
              >
                Choose SMS Backup .xml file
              </label>
              <input
                id="xml-file-input"
                type="file"
                accept=".xml,text/xml,application/xml"
                onChange={(e) => handleXmlUpload(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <p className="mt-2 text-xs text-ink-muted">
                Reads <code>&lt;smses&gt;&lt;sms address=&quot;...&quot; date=&quot;...&quot; body=&quot;...&quot; /&gt;&lt;/smses&gt;</code>{' '}
                offline on your device.
              </p>
            </div>
          </section>
        )}

        {/* Panel 3: Bank Statement CSV */}
        {activeTab === 'csv' && (
          <section
            role="tabpanel"
            id="panel-csv"
            aria-labelledby="tab-csv"
            className="space-y-5 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <div>
              <h2 className="text-base font-bold text-ink">Upload a bank statement CSV</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Works with HDFC, ICICI, SBI, Axis, Kotak, and other Indian bank CSV exports
                (Date, Narration/Description, Debit/Withdrawal, Credit, Balance).
              </p>
            </div>

            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-canvas p-6 text-center">
              <label
                htmlFor="csv-file-input"
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
              >
                {csvFilename ? `Selected: ${csvFilename} (Change)` : 'Choose bank statement .csv'}
              </label>
              <input
                id="csv-file-input"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleCsvFileSelect(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <p className="mt-2 text-xs text-ink-muted">
                Columns are auto-detected, and you can confirm or adjust them before importing.
              </p>
            </div>

            {csvPreview && csvMapping && csvPreview.headers.length > 0 && (
              <div className="space-y-4 rounded-xl border border-slate-200 bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink">
                    Confirm CSV columns ({csvPreview.rows.length} rows detected)
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      csvPreview.confident
                        ? 'bg-accent-soft text-accent'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {csvPreview.confident ? 'Auto-detected' : 'Please check mapping'}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="csv-col-date" className="block text-xs font-semibold text-ink-muted">
                      Date column
                    </label>
                    <select
                      id="csv-col-date"
                      value={csvMapping.dateCol}
                      onChange={(e) =>
                        setCsvMapping({ ...csvMapping, dateCol: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-ink"
                    >
                      <option value={-1}>— Select —</option>
                      {csvPreview.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Column ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="csv-col-desc" className="block text-xs font-semibold text-ink-muted">
                      Narration / Description
                    </label>
                    <select
                      id="csv-col-desc"
                      value={csvMapping.descriptionCol}
                      onChange={(e) =>
                        setCsvMapping({ ...csvMapping, descriptionCol: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-ink"
                    >
                      <option value={-1}>— Select —</option>
                      {csvPreview.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Column ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="csv-col-debit" className="block text-xs font-semibold text-ink-muted">
                      Debit / Withdrawal
                    </label>
                    <select
                      id="csv-col-debit"
                      value={csvMapping.debitCol >= 0 ? csvMapping.debitCol : csvMapping.amountCol}
                      onChange={(e) =>
                        setCsvMapping({
                          ...csvMapping,
                          debitCol: Number(e.target.value),
                          amountCol: -1,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-ink"
                    >
                      <option value={-1}>— Select —</option>
                      {csvPreview.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Column ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {csvPreview.sampleRows.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                    <table className="min-w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-ink-muted">
                        <tr>
                          {csvPreview.headers.map((h, i) => (
                            <th key={i} className="whitespace-nowrap px-3 py-2 font-semibold">
                              {h || `Col ${i + 1}`}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {csvPreview.sampleRows.slice(0, 3).map((row, rIdx) => (
                          <tr key={rIdx}>
                            {csvPreview.headers.map((_, cIdx) => (
                              <td
                                key={cIdx}
                                className="max-w-[200px] truncate whitespace-nowrap px-3 py-2 text-ink"
                              >
                                {row[cIdx] ?? ''}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    id="btn-confirm-csv"
                    onClick={handleConfirmCsvImport}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
                  >
                    Import CSV transactions
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Panel 4: Sample dataset */}
        {activeTab === 'sample' && (
          <section
            role="tabpanel"
            id="panel-sample"
            aria-labelledby="tab-sample"
            className="space-y-4 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-ink">Try a realistic 6-month Indian dataset</h2>
            <p className="text-sm text-ink-muted">
              Loads ~159 synthetic SMS from HDFC, ICICI, SBI, Axis, and Kotak with 12 active
              recurring payments (OTT, SIPs, insurance, loan EMI, telecom), 1 revoked mandate, a
              Spotify price hike, and a Netflix renewal due in 2 days — plus ~60% realistic OTP and
              UPI noise.
            </p>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
            >
              Load sample data &amp; view dashboard
            </button>
          </section>
        )}
      </div>
    </AppShell>
  );
}
