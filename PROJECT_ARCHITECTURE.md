# DET Finder — Project Architecture

> **Live Domain:** `https://www.detfinder.space/`  
> **Repository:** `RAHULMANI0407/DETFINDER`  
> **Audit Scope:** Full static analysis & TypeScript check (`npx tsc --noEmit`) of the existing codebase. No source code was modified.

---

## 1. High-Level Overview

DET Finder is a single-page web application (SPA) built with **React 19**, **TypeScript**, and **Vite 6**, deployed on **Vercel** with serverless API routes under `api/`. It helps Doraemon fans in Tamil discover movies, episode seasons, specials, and short films via AI-assisted semantic search, a rule-based movie quiz recommender, a streaming Doraemon-persona AI chat assistant, and a Telegram inline bot.

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Client (Vite + React 19)                     │
│                                                                      │
│  App.tsx ──┬── MovieRecommender.tsx (5-step quiz + localStorage)     │
│            ├── SearchBox.tsx ──► Firestore (search_cache via addDoc) │
│            │                 └──► SearchService (geminiService.ts)   │
│            │                        ├── Memory Cache (Map)           │
│            │                        ├── Firestore Lite (search_cache)│
│            │                        ├── Local Levenshtein Fallback   │
│            │                        └── @google/genai (client-side)  │
│            ├── ResultCard.tsx / DetailModal.tsx                      │
│            ├── AIAssistant.tsx ──► SearchService.startChat()         │
│            ├── Login.tsx (hardcoded credentials + localStorage)      │
│            └── AdminDashboard.tsx ──► Firestore (content_items)      │
├──────────────────────────────────────────────────────────────────────┤
│                    Vercel Serverless Functions (api/)                │
│                                                                      │
│  /api/search.ts           (Unused Gemini stub endpoint)              │
│  /api/telegram-webhook.ts (Telegram inline_query bot using dataset)  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack & Dependencies

| Layer | Technology | Version / Source | Notes |
|---|---|---|---|
| **UI Framework** | React & ReactDOM | `^19.2.3` | Mounted in `index.tsx` with `React.StrictMode` |
| **Language** | TypeScript | `~5.8.2` | Configured in `tsconfig.json` (`ES2022`, `react-jsx`) |
| **Build Tool** | Vite + `@vitejs/plugin-react` | `^6.2.0` / `^5.0.0` | Dev server on port `3000` (`vite.config.ts`) |
| **Styling** | Tailwind CSS (Play CDN) + Font Awesome 6.4.0 | CDN in `index.html` | No local Tailwind build/PostCSS config |
| **AI SDK** | `@google/genai` | `^1.34.0` | Model: `gemini-3-flash-preview` |
| **Database** | Firebase Firestore | `^12.7.0` | `firebase/firestore` & `firebase/firestore/lite` |
| **Hosting / Serverless** | Vercel | `.vercel/project.json` | Project `detfinder` (`api/*.ts`) |
| **Unused Dependency** | `next` | `^16.1.0` | Listed in `package.json`, not used in app |

---

## 3. Directory & File Structure

```text
DETFINDER/
├── api/
│   ├── search.ts               # Vercel serverless endpoint (unused by frontend)
│   └── telegram-webhook.ts     # Telegram Bot inline query webhook
├── components/
│   ├── AIAssistant.tsx         # Floating streaming Gemini chat widget
│   ├── AdminDashboard.tsx      # Modal form writing to Firestore `content_items`
│   ├── DetailModal.tsx         # Content detail & Telegram redirect modal
│   ├── FollowPopup.tsx         # Instagram follow modal (auto-opens after 2s)
│   ├── Login.tsx               # Admin login modal (hardcoded client check)
│   ├── MovieRecommender.tsx    # 5-question weighted movie recommender quiz
│   ├── ResultCard.tsx          # Search/browse card with share & match badges
│   └── SearchBox.tsx           # Search input, 4D-pocket loader, Firestore cache
├── data/
│   └── dataset.ts              # Static catalog (46 items: 36 Movies, 7 Episodes, 2 Specials, 1 Short Film)
├── lib/
│   ├── firebase.ts             # Firebase App & Firestore initialization
│   └── searchCache.ts          # Firestore Lite `getCachedSearch` / `saveCachedSearch`
├── public/
│   ├── googlecb34c4f8e22407d5.html  # Google Search Console verification
│   ├── robots.txt              # Allows all crawlers, points to sitemap.xml
│   └── sitemap.xml             # Root URL sitemap
├── services/
│   └── geminiService.ts        # `SearchService` (memory + Firestore cache, fuzzy search, Gemini search & chat)
├── App.tsx                     # Root state, navigation, filtering, layout
├── index.html                  # SEO meta tags, JSON-LD, Google AdSense, Tailwind/FA CDNs
├── index.tsx                   # React root mount
├── metadata.json               # App metadata manifest
├── package.json                # Dependencies and Vite scripts
├── tsconfig.json               # TypeScript compiler options
├── types.ts                    # Shared enums & interfaces (`ContentItem`, `SearchResult`, `User`)
└── vite.config.ts              # Vite config with `@` alias and `GEMINI_API_KEY` define
```

---

## 4. State Management & Data Flow

There is no external state library (Redux/Zustand) or client-side router (`react-router-dom`). All view state lives in `App.tsx`:

- **Auth State (`user`)**: Loaded from `localStorage` (`det_user`). No Firebase Auth session.
- **Catalog Data (`combinedDataset`)**: Merges static `data/dataset.ts` (46 items) with `localStorage` (`det_custom_data`). Firestore `content_items` is **not** fetched on load.
- **Navigation (`activeCategory`, `searchResults`)**:
  - `isShowingList = searchResults !== null || activeCategory !== 'All'`.
  - When `isShowingList` is `false`, `MovieRecommender` and the hero section are shown.
  - When `isShowingList` is `true`, results are split into `bestMatches` (`Title-match` or `relevanceScore >= 95`) and `relatedMatches`.

---

## 5. Backend, Database & External Integrations

### 5.1 Firebase / Firestore (`lib/firebase.ts`)
- Configured via `import.meta.env.VITE_FIREBASE_*` environment variables (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
- **Firebase Authentication**: Not implemented (`firebase/auth` is not imported).
- **Firestore Collections**:
  1. `search_cache`:
     - Accessed by `SearchBox.tsx` (`firebase/firestore`) using `addDoc` and `where("queryKey", "==", queryKey)` where `queryKey = query.trim().toLowerCase()`.
     - Also accessed by `lib/searchCache.ts` (`firebase/firestore/lite`) using `doc(db, "search_cache", cacheKey)` where `cacheKey` is normalized tokens + `_${type || "All"}`.
  2. `content_items`:
     - Written by `AdminDashboard.tsx` via `addDoc`. Currently **never read** by the frontend or APIs.

### 5.2 Google Gemini AI (`@google/genai`)
- **Client-side (`services/geminiService.ts`)**:
  - Rotates across `VITE_GEMINI_KEY_1`, `VITE_GEMINI_KEY_2`, `VITE_GEMINI_KEY_3`.
  - `SearchService.fuzzySearch()`: Sends the entire `filteredDataset` in the prompt to `gemini-3-flash-preview` requesting structured JSON (`itemId`, `matchType`, `relevanceScore`, `reasoning`). Falls back to local Levenshtein/substring scoring if keys are missing or all keys fail.
  - `SearchService.startChat()`: Creates a streaming chat session on `gemini-3-flash-preview` with a Doraemon-style system instruction.
- **Server-side (`api/search.ts`)**:
  - Reads `GEMINI_API_KEY_1..3` from `process.env`, calls `gemini-3-flash-preview` with a plain prompt, and returns `{ text }`. Not called anywhere in the frontend.

### 5.3 Telegram Bot Webhook (`api/telegram-webhook.ts`)
- Handles Telegram `POST` `inline_query` updates (and returns health JSON on `GET`).
- Filters static `data/dataset.ts` by `title` and `description` (case-insensitive substring), maps up to 50 items to Telegram `article` inline results with Markdown links, and posts to `https://api.telegram.org/bot${BOT_TOKEN}/answerInlineQuery`.

---

## 6. SEO & Monetization Architecture

- **SEO (`index.html`, `public/`)**:
  - Canonical URL, Open Graph (`og:*`), Twitter Card (`twitter:*`), and JSON-LD `@graph` (`WebSite` + `WebApplication` schema).
  - `robots.txt`, `sitemap.xml`, and Google Search Console HTML verification (`googlecb34c4f8e22407d5.html`).
- **Google AdSense (`index.html`)**:
  - Loads `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1880209350657938` asynchronously in `<head>` (Auto Ads mode).
