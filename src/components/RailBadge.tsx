'use client';

import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { RAIL_EXPLANATIONS, RAIL_LABELS, type PaymentRail } from '@/lib/types';

interface RailBadgeProps {
  rail: PaymentRail;
}

export function RailBadge({ rail }: RailBadgeProps) {
  const [open, setOpen] = useState(false);
  const label = RAIL_LABELS[rail];
  const explanation = RAIL_EXPLANATIONS[rail];

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        aria-label={`${label}: ${explanation}`}
        title={explanation}
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-ink-muted transition-colors hover:border-slate-300 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span>{label}</span>
        <HelpCircle className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-20 mb-1.5 w-60 rounded-xl border border-slate-200 bg-ink p-2.5 text-left text-xs font-normal leading-relaxed text-white shadow-lg"
        >
          {explanation}
        </span>
      )}
    </span>
  );
}
