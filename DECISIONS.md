# Architecture & Product Decisions

Every judgement call made during the build is recorded here along with the rationale.

## 1. Static Export + Client-Only Architecture
- **Decision:** Next.js 15 App Router configured with `output: 'export'`, `trailingSlash: true`, and zero API routes or server runtime.
- **Rationale:** Guarantees zero backend, zero environment variables, instant static hosting on GitHub Pages or Vercel, and enforces the core privacy promise ("Nothing leaves your device") at the architectural level.

## 2. Deployment Target: GitHub Pages (with Vercel Zero-Config Compatibility)
- **Decision:** Deploy via GitHub Actions to GitHub Pages (`actions/deploy-pages@v4`) using optional `NEXT_PUBLIC_BASE_PATH` during the Pages build, while keeping `NEXT_PUBLIC_BASE_PATH` empty by default so `npm install && npm run dev` and Vercel deploys work at `/` with zero configuration.
- **Rationale:** GitHub credentials are already available in the repository workflow without requiring external Vercel tokens. Relative paths in `manifest.webmanifest` and `public/sw.js` let the PWA work identically at `/` or `/anitigravity-MVP/`.

## 3. Self-Hosted Fonts via Fontsource
- **Decision:** Bundle `@fontsource/plus-jakarta-sans` and `@fontsource/jetbrains-mono` directly in the app CSS instead of loading Google Fonts at runtime.
- **Rationale:** Strictly satisfies the privacy requirement (zero external runtime network requests after initial load) and keeps builds deterministic even in offline/restricted environments.

## 4. Persistence: IndexedDB (`idb`) with LocalStorage Fallback
- **Decision:** Store parsed messages, user overrides (renames, categories, keep/cancel status, false positives), and manually added subscriptions in IndexedDB via `idb`, with a clean JSON export/import schema.
- **Rationale:** IndexedDB comfortably handles thousands of raw SMS messages and CSV rows without hitting the 5MB `localStorage` limit, while remaining 100% on-device.

## 5. Custom Lightweight Service Worker
- **Decision:** Ship a hand-crafted, audited `public/sw.js` instead of webpack-based Workbox plugins.
- **Rationale:** Works reliably with Next.js 15 static export and `basePath`, caches only same-origin assets, never intercepts cross-origin requests, and cleanly supports offline navigation.
