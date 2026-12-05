'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Lock, Settings, Upload } from 'lucide-react';
import { useAppState } from '@/context/AppStateContext';

interface AppShellProps {
  children: React.ReactNode;
  hideNav?: boolean;
}

export function AppShell({ children, hideNav = false }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { snapshot, clearAllData } = useAppState();

  const handleClearSample = async () => {
    await clearAllData();
    router.push('/import');
  };

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/import', label: 'Import', icon: Upload },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname === `${href}/` || pathname?.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent font-mono text-base font-bold text-white shadow-sm"
            >
              ₹
            </span>
            <span className="text-base font-bold tracking-tight text-ink">
              Autopay Tracker
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {!hideNav && (
              <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
                {navLinks.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        active
                          ? 'bg-accent-soft text-accent'
                          : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            )}

            <Link
              href="/settings#privacy"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-xs font-semibold text-accent transition-colors hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Everything stays on this device. Zero network requests."
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>On-device only</span>
            </Link>
          </div>
        </div>

        {!hideNav && (
          <nav
            aria-label="Mobile navigation"
            className="flex items-center justify-around border-t border-slate-200/80 bg-surface px-2 py-1 sm:hidden"
          >
            {navLinks.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${
                    active ? 'bg-accent-soft text-accent' : 'text-ink-muted'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {snapshot.isSampleData && !hideNav && (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-sm text-amber-950"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 sm:px-2">
            <p className="font-medium">
              <span className="mr-1.5 inline-block rounded bg-amber-200/80 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-950">
                Sample data
              </span>
              Exploring a 6-month synthetic Indian SMS dataset.
            </p>
            <button
              type="button"
              onClick={handleClearSample}
              className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 shadow-sm transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Clear and use my own
            </button>
          </div>
        </div>
      )}

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="mt-auto border-t border-slate-200 bg-surface">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-ink-muted sm:flex-row sm:px-6 sm:text-left">
          <p>Built by Tanmay Chordia · Your data never leaves this device</p>
          <a
            href="https://github.com/tanmaychordia/anitigravity-MVP"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-accent underline-offset-2 hover:underline"
          >
            View source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
