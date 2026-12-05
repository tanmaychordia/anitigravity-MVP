'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { addDaysISO, todayISO } from '@/lib/format';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  RAIL_LABELS,
  type Cadence,
  type Category,
  type PaymentRail,
} from '@/lib/types';

interface ManualSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: {
    merchantName: string;
    category: Category;
    rail: PaymentRail;
    cadence: Exclude<Cadence, 'irregular'>;
    amount: number;
    nextDebitDate: string;
  }) => Promise<void>;
}

export function ManualSubscriptionModal({
  open,
  onClose,
  onSave,
}: ManualSubscriptionModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('ott');
  const [cadence, setCadence] = useState<Exclude<Cadence, 'irregular'>>('monthly');
  const [rail, setRail] = useState<PaymentRail>('upi_autopay');
  const [nextDebitDate, setNextDebitDate] = useState(() => addDaysISO(todayISO(), 7));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number.parseFloat(amount);
    if (!name.trim()) {
      setError('Enter a name for this subscription or autopay.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    setError(null);
    await onSave({
      merchantName: name.trim(),
      category,
      rail,
      cadence,
      amount: parsedAmount,
      nextDebitDate,
    });
    setName('');
    setAmount('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-sub-title"
    >
      <div className="w-full max-w-md rounded-t-2xl bg-surface p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="manual-sub-title" className="text-lg font-bold text-ink">
            Add recurring payment
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-slate-100 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="manual-name" className="block text-xs font-semibold text-ink-muted">
              Merchant or subscription name
            </label>
            <input
              id="manual-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cult.fit, SIP, Newspaper"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="manual-amount" className="block text-xs font-semibold text-ink-muted">
                Amount (₹)
              </label>
              <input
                id="manual-amount"
                type="number"
                step="0.01"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="499"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div>
              <label htmlFor="manual-cadence" className="block text-xs font-semibold text-ink-muted">
                Frequency
              </label>
              <select
                id="manual-cadence"
                value={cadence}
                onChange={(e) => setCadence(e.target.value as Exclude<Cadence, 'irregular'>)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="manual-category" className="block text-xs font-semibold text-ink-muted">
                Category
              </label>
              <select
                id="manual-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="manual-rail" className="block text-xs font-semibold text-ink-muted">
                Payment method
              </label>
              <select
                id="manual-rail"
                value={rail}
                onChange={(e) => setRail(e.target.value as PaymentRail)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {(['upi_autopay', 'card_si', 'nach', 'unknown'] as PaymentRail[]).map((r) => (
                  <option key={r} value={r}>
                    {RAIL_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="manual-next-date" className="block text-xs font-semibold text-ink-muted">
              Next debit date
            </label>
            <input
              id="manual-next-date"
              type="date"
              required
              value={nextDebitDate}
              onChange={(e) => setNextDebitDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="btn-save-manual"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Add autopay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
