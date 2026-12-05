# Architecture & Product Decisions

Every judgement call made during the build is recorded here along with the rationale.

## 1. Static Export + Client-Only Architecture
- **Decision:** Next.js 15 App Router configured with `output: 'export'`, `trailingSlash: true`, and zero API routes or server runtime.
- **Rationale:** Guarantees zero backend, zero environment variables, instant static hosting on GitHub Pages or Vercel, and enforces the core privacy promise ("Nothing leaves your device") at the architectural level.

## 2. Deployment Target: GitHub Pages (with Vercel Zero-Config Compatibility)
- **Decision:** Enabled public repository visibility and deployed via GitHub Actions to GitHub Pages (`https://tanmaychordia.github.io/anitigravity-MVP/`) using optional `NEXT_PUBLIC_BASE_PATH` during the Pages build, while keeping `NEXT_PUBLIC_BASE_PATH` empty by default so `npm install && npm run dev` and Vercel deploys work at `/` with zero configuration.
- **Rationale:** GitHub Free requires public visibility for GitHub Pages, and the MVP itself is designed as a public recruiter/visitor demo with a GitHub link in the footer and zero secrets. Relative paths in `manifest.webmanifest` and `public/sw.js` let the PWA work identically at `/` or `/anitigravity-MVP/`.

## 3. Self-Hosted Fonts via Fontsource
- **Decision:** Bundle `@fontsource/plus-jakarta-sans` and `@fontsource/jetbrains-mono` directly in the app CSS instead of loading Google Fonts at runtime.
- **Rationale:** Strictly satisfies the privacy requirement (zero external runtime network requests after initial load) and keeps builds deterministic even in offline/restricted environments.

## 4. Persistence: IndexedDB (`idb`) with LocalStorage Fallback
- **Decision:** Store parsed messages, user overrides (renames, categories, keep/cancel status, false positives), and manually added subscriptions in IndexedDB via `idb`, with a clean JSON export/import schema.
- **Rationale:** IndexedDB comfortably handles thousands of raw SMS messages and CSV rows without hitting the 5MB `localStorage` limit, while remaining 100% on-device.

## 5. Custom Lightweight Service Worker
- **Decision:** Ship a hand-crafted, audited `public/sw.js` instead of webpack-based Workbox plugins.
- **Rationale:** Works reliably with Next.js 15 static export and `basePath`, caches only same-origin assets, never intercepts cross-origin requests, and cleanly supports offline navigation.

## 6. Refund Handling Between Parser and Detector
- **Decision:** The rules-based parser classifies refunds as `messageType: 'irrelevant'` with `reason: 'refund'` while still preserving extracted `merchantId`, `amount`, and `date`.
- **Rationale:** Keeps refunds out of executed debits at the parser layer while giving the recurring detector enough metadata to cancel a matching debit within ±14 days for the same merchant.
