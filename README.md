# Autopay Tracker

**Live App:** https://tanmaychordia.github.io/anitigravity-MVP/

> **See every auto-debit in one place, know what renews next, and cancel what you don't use. Nothing leaves your device.**

People in India have recurring payments scattered across OTT apps, Google Play/App Store, UPI AutoPay mandates, card standing instructions, mutual fund SIPs, insurance premiums, and loan EMIs — each buried in a different app. Autopay Tracker turns the bank and UPI alerts already sitting on your phone into one clear, private dashboard in under 30 seconds with zero sign-up, zero app install, and zero server storage.

![Autopay Tracker Dashboard](docs/dashboard-desktop.png)

---

## Try it in 30 seconds (no setup)

1. Open **https://tanmaychordia.github.io/anitigravity-MVP/** on your phone or laptop.
2. Tap **"Try it with sample data"**.
3. Immediately explore a realistic 6-month Indian SMS dataset (dates computed relative to today) showing:
   - Your normalized monthly auto-debit total and active count
   - **This week's digest** and upcoming renewals (highlighted when due within 3 days)
   - A **Spotify price-hike alert** (`₹119 → ₹139`)
   - Category breakdown, 3-month spending trend, and 6+ month **"Still using it?"** checks
   - Step-by-step **cancel/pause guides**, potential savings, and `.ics` calendar reminders

---

## Use your own data

Tap **"Use my own messages"** (or **"Clear and use my own"** from the sample banner) and pick any of three 100% client-side import options:

1. **Paste SMS or email alerts:** Copy bank/UPI messages and paste them directly (blank-line or one-per-line separated). OTPs, promos, credits, and balance alerts are filtered out automatically.
2. **Android SMS Backup & Restore XML:**
   - Install **SMS Backup & Restore** on Android → tap *Set up a backup* → enable *Messages* only.
   - Choose *Your phone* as the storage location and tap *Back up now* to save an `.xml` file.
   - Upload that `.xml` file on the Import page (`<smses><sms address="..." date="..." body="..." /></smses>`).
3. **Bank Statement CSV:** Upload CSV exports from HDFC, ICICI, SBI, Axis, Kotak, or other Indian banks. Columns (`Date`, `Narration/Description`, `Debit/Withdrawal`, `Credit`, `Balance`) are auto-detected and can be confirmed or adjusted before importing.

---

## Privacy & Trust

- **Zero backend, zero database, zero LLM APIs:** The rules-based parser and recurring detector run entirely in your browser.
- **On-device storage only:** Messages, overrides, and manual entries are saved only in IndexedDB on your device.
- **Zero tracking or external runtime requests:** Fonts are self-hosted via Fontsource, there are no analytics scripts, and a Playwright network-interception test verifies zero external requests or user-data egress.
- **Full control:** Export a portable JSON backup anytime, restore it on another device, or erase everything with **Settings → Delete all my data**.

---

## Detection Accuracy

Evaluated against both the labelled synthetic dataset (159 SMS) and an independent, untouched hand-written held-out dataset (48 SMS across 9 Indian banks + adversarial distractors). Full methodology and error analysis are in [`EVALUATION.md`](EVALUATION.md).

| Dataset | Granularity | Precision | Recall | F1 |
| --- | --- | ---: | ---: | ---: |
| Labelled Sample (159 SMS) | Recurring entity | 1.000 | 1.000 | **1.000** |
| Held-Out Set (48 SMS) | Recurring entity | 1.000 | 1.000 | **1.000** |
| Held-Out Set (48 SMS) | Message level | 1.000 | 0.958 | **0.979** |

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, `output: 'export'` static site) + React 19 + TypeScript (strict mode)
- **Styling & Charts:** Tailwind CSS, Recharts, Lucide icons, self-hosted Plus Jakarta Sans & JetBrains Mono
- **Storage & PWA:** IndexedDB (`idb`) with `localStorage` fallback, Web App Manifest, custom offline Service Worker (`public/sw.js`)
- **Testing & CI:** Vitest (`@vitest/coverage-v8`), Playwright (Desktop Chrome + Pixel 7 mobile), `@axe-core/playwright`, GitHub Actions CI & GitHub Pages deployment

---

## Run Locally

No environment variables, API keys, or external accounts are required.

```bash
git clone https://github.com/tanmaychordia/anitigravity-MVP.git
cd anitigravity-MVP
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Testing & Verification

```bash
npm run lint           # ESLint
npm run typecheck      # TypeScript strict check
npm test               # 126 Vitest unit tests (parser, detector, importers, .ics, guides)
npm run test:coverage  # Coverage report on src/lib (92%+ line coverage)
npm run eval           # Precision / Recall / F1 report on sample + held-out sets
npm run build          # Static production build into out/
npm run e2e            # 22 Playwright E2E tests (Desktop Chrome + Pixel 7, privacy, offline, axe)
```

---

## Documentation

- [`DECISIONS.md`](DECISIONS.md) — Architecture and product trade-offs
- [`EVALUATION.md`](EVALUATION.md) — Detection accuracy methodology and held-out F1 results
- [`CONTRIBUTING-PARSERS.md`](CONTRIBUTING-PARSERS.md) — How to add new Indian bank regexes, merchants, and cancel guides
- [`PROGRESS.md`](PROGRESS.md) — Phase-by-phase build log

---

## Next (Out of Scope for This MVP)

- Automatic SMS reading via a native Android app (requires APK install and SMS permissions)
- Gmail integration (Google's restricted-scope OAuth verification makes it unsuitable for a zero-setup demo)
- Bank account aggregation via the RBI Account Aggregator framework
- Server-side push notifications

---

Built by **Tanmay Chordia** · Your data never leaves this device.
