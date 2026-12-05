'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAppState } from '@/context/AppStateContext';

export default function LandingPage() {
  const router = useRouter();
  const { loadSampleData, hasData, isHydrated } = useAppState();

  const handleTrySample = async () => {
    await loadSampleData();
    router.push('/dashboard');
  };

  return (
    <AppShell hideNav>
      <div className="mx-auto max-w-4xl space-y-12 py-4 sm:py-10">
        {/* Hero */}
        <section className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-[1.12]">
              Every auto-debit in one clear place.
            </h1>

            <p className="text-base leading-relaxed text-ink-muted sm:text-lg">
              See every auto-debit in one place, know what renews next, and cancel what you
              don&apos;t use. Nothing leaves your device.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                id="btn-try-sample"
                onClick={handleTrySample}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Try it with sample data
              </button>

              <Link
                href="/import"
                id="btn-use-own"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-surface px-6 py-3 text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Use my own messages
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {isHydrated && hasData && (
              <div className="rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
                >
                  You already have saved data on this device — return to dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}

            <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs font-medium text-ink-muted">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                No sign-up or login
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                No app install
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                Works offline (PWA)
              </li>
            </ul>
          </div>

          {/* Static preview card — lightweight, zero chart JS on landing */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div>
                  <p className="text-xs font-medium text-ink-muted">Monthly auto-debits</p>
                  <p className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-ink tabular-nums-inr">
                    ₹26,706
                  </p>
                </div>
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
                  12 active
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-amber-950">Netflix · Due in 2 days</p>
                    <p className="text-[11px] text-amber-900">Card Standing Instruction</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-amber-950 tabular-nums-inr">
                    ₹649
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-canvas px-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-ink">Spotify · Price went up</p>
                    <p className="text-[11px] text-ink-muted">₹119 → ₹139 via UPI AutoPay</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-ink tabular-nums-inr">
                    ₹139
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-canvas px-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-ink">Groww SIP · Monthly</p>
                    <p className="text-[11px] text-ink-muted">NACH e-Mandate</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-ink tabular-nums-inr">
                    ₹5,000
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — 3 concise columns */}
        <section aria-labelledby="how-it-works-heading" className="grid gap-4 sm:grid-cols-3">
          <h2 id="how-it-works-heading" className="sr-only">
            Key features
          </h2>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <Smartphone className="h-5 w-5 text-accent" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-bold text-ink">Built for Indian payment rails</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Reads UPI AutoPay, credit card standing instructions, and NACH e-mandates from HDFC,
              ICICI, SBI, Axis, Kotak, and more — OTTs, SIPs, insurance, EMIs, and telecom.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <ShieldCheck className="h-5 w-5 text-accent" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-bold text-ink">Spot hikes &amp; cancel fast</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Flags price increases, upcoming renewals due this week, and 6+ month subscriptions,
              with step-by-step cancel guides and calendar reminders.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <Lock className="h-5 w-5 text-accent" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-bold text-ink">100% on-device privacy</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              A rules-based parser runs right inside your browser. Your messages stay in local
              IndexedDB storage — no server, no LLM API, no analytics, no tracking.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
