# DET Finder — Technical Roadmap & Audit Findings

This roadmap documents all bugs, security vulnerabilities, performance bottlenecks, and architectural gaps found during the codebase audit, organized into prioritized phases. **No code changes have been made yet; awaiting approval before implementation.**

---

## 1. Critical Security Vulnerabilities (Fix First)

| # | Finding | Location | Risk | Recommended Fix |
|---|---|---|---|---|
| **S1** | **Client-side Gemini API keys exposed in bundle** | `services/geminiService.ts`, `vite.config.ts` | Anyone inspecting network requests or `dist/assets/*.js` can extract `VITE_GEMINI_KEY_1..3` and abuse quota/billing. | Move all Gemini search & chat calls to Vercel serverless endpoints (`/api/search`, `/api/chat`) and remove `VITE_GEMINI_*` and `vite.config.ts` `define` key injection. |
| **S2** | **Hardcoded Admin credentials in client JS** | `components/Login.tsx` (line 20) | Plaintext username & password are shipped in the public JS bundle; `localStorage` `det_user` can also be spoofed. | Replace with **Firebase Authentication** (Email/Password or Google Sign-In) + custom claims or admin UID check in Firestore Security Rules. |
| **S3** | **Unauthenticated Firestore writes** | `SearchBox.tsx`, `lib/searchCache.ts`, `AdminDashboard.tsx` | Any visitor can spam `search_cache` or write to `content_items` if Firestore rules allow unauthenticated writes. | Enforce Firestore Security Rules: restrict `content_items` writes to authenticated admins; move `search_cache` writes server-side or enforce strict schema/rate limits. |
| **S4** | **Unverified Telegram webhook** | `api/telegram-webhook.ts` | Any caller can POST forged updates to `/api/telegram-webhook`. | Verify the `X-Telegram-Bot-Api-Secret-Token` header against an env var (`TELEGRAM_WEBHOOK_SECRET`). |

---

## 2. Existing Bugs & Broken / Incomplete Features

| # | Bug / Gap | Location | Impact |
|---|---|---|---|
| **B1** | **`SearchService.getSuggestions` is missing** | `components/SearchBox.tsx:101` | Typing 2+ characters in the search bar throws `TypeError: SearchService.getSuggestions is not a function`, breaking autocomplete and causing uncaught errors. |
| **B2** | **TypeScript build check fails (`11` errors)** | `api/search.ts`, `SearchBox.tsx`, `lib/firebase.ts`, `services/geminiService.ts` | `npx tsc --noEmit` fails due to missing `@vercel/node` types, missing `vite/client` `ImportMeta.env` types, and missing `getSuggestions`. |
| **B3** | **Firestore `content_items` is write-only** | `AdminDashboard.tsx`, `App.tsx`, `services/geminiService.ts` | Items added via Admin Dashboard are saved to Firestore `content_items` but never loaded into `App.tsx`, `SearchService`, or `telegram-webhook.ts`. Also `App.tsx` passes an unused `onAddItem` prop. |
| **B4** | **Duplicate & conflicting `search_cache` logic** | `SearchBox.tsx` vs `lib/searchCache.ts` | `SearchBox.tsx` caches by `query.trim().toLowerCase()` **without** `activeCategory`, returning wrong-category cached results when switching tabs (e.g., Movies -> Episodes). It also uses `addDoc` instead of `setDoc` by normalized key. |
| **B5** | **Missing dataset ID in Movie Recommender** | `components/MovieRecommender.tsx:149` | `m-little-star-wars` does not exist in `data/dataset.ts`, causing a silent fallback to the first movie in `dataset.ts`. `m-steel-troops` is also duplicated in `recommendationDatabase`. |
| **B6** | **Missing `.input` CSS class** | `components/AdminDashboard.tsx` | Form inputs use `className="input"`, which is not defined in `index.html` or any stylesheet. |
| **B7** | **Sticky header / banner overlap on mobile** | `App.tsx:258, 326` | Both the mobile category `<nav>` and the Instagram `<a>` banner use `sticky top-[61px]`, causing visual overlap when scrolling on `< lg` screens. |
| **B8** | **Unused `/api/search.ts` stub** | `api/search.ts` | Returns raw Gemini text without `dataset.ts` context or JSON schema; unused by the frontend. |

---

## 3. Performance & SEO Improvements

1. **Replace Tailwind Play CDN with Build-Time Tailwind CSS:**
   - Currently `index.html` loads `https://cdn.tailwindcss.com` at runtime. Installing `tailwindcss` as a build-time dependency eliminates runtime CSS compilation and prevents FOUC.
2. **Remove Unused `next` Dependency:**
   - `package.json` includes `"next": "^16.1.0"`, inflating `node_modules` and install times despite being a Vite SPA.
3. **Improve Image Loading & CLS:**
   - Add `loading="lazy"` and explicit aspect-ratio containers / dimensions on `ResultCard` images to reduce Largest Contentful Paint (LCP) and Cumulative Layout Shift (CLS).
4. **FollowPopup Dismissal Persistence:**
   - Persist dismissal in `localStorage` or `sessionStorage` so returning users are not interrupted 2 seconds after every page load.
5. **SEO & AdSense Readiness:**
   - Add `public/ads.txt` for Google AdSense publisher verification (`ca-pub-1880209350657938`).
   - Consider URL query/hash syncing (e.g., `?q=...` or `?category=movies`) so shared links and search engines can deep-link into categories and items.

---

## 4. Phased Development Roadmap (Proposed)

### Phase 1 — Stability & Bug Fixes (Immediate)
- Implement `SearchService.getSuggestions()` (or restore local title/keyword autocomplete).
- Fix `tsconfig.json` (`vite/client` types) and add `@vercel/node` devDependency so `tsc --noEmit` passes cleanly.
- Unify `search_cache` into a single category-aware Firestore cache helper (`lib/searchCache.ts`) and remove duplicate `addDoc` logic from `SearchBox.tsx`.
- Fix `m-little-star-wars` in `data/dataset.ts` (or align IDs in `MovieRecommender.tsx`).
- Fix `.input` styling in `AdminDashboard.tsx` and mobile sticky offset overlap in `App.tsx`.

### Phase 2 — Security & Backend Consolidation
- Migrate `SearchService.fuzzySearch` and `AIAssistant` chat streaming to Vercel serverless routes (`/api/search`, `/api/chat`) so Gemini API keys stay strictly server-side.
- Replace hardcoded `Login.tsx` credentials with **Firebase Authentication** and connect `App.tsx` to read `content_items` from Firestore (merging with `dataset.ts`).
- Add `X-Telegram-Bot-Api-Secret-Token` verification to `api/telegram-webhook.ts`.

### Phase 3 — Performance, SEO & Feature Growth
- Migrate from Tailwind CDN to PostCSS/Vite Tailwind build and remove unused `next` package.
- Add `public/ads.txt` and URL-based category/item deep-linking.
- Expand `MovieRecommender` to cover all movies/series in `dataset.ts` + Firestore `content_items`.
- Add episode-level search indexing and user-friendly toast notifications (replacing `alert()`).
