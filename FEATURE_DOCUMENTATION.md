# DET Finder — Feature Documentation

This document details every user-facing and administrative feature currently implemented in DET Finder, along with its exact behavior, data dependencies, and known limitations.

---

## 1. AI-Powered Content Search (`SearchBox.tsx` + `services/geminiService.ts`)

- **Purpose:** Allows users to find Doraemon movies, episodes, specials, and short films by title, story description, scene, or keywords.
- **Search Flow:**
  1. User enters a query and presses `Enter` or clicks **Find** (shows a custom CSS "Searching 4D Pocket..." Doraemon animation).
  2. `SearchBox.handlePerformSearch` checks Firestore `search_cache` (`where("queryKey", "==", query.trim().toLowerCase())`).
  3. On cache miss, calls `SearchService.fuzzySearch(query, activeCategory)`:
     - Checks in-memory `Map` (`memoryCache`).
     - Checks Firestore Lite `search_cache` doc by normalized token key (`normalizeKey(query, contentType)`).
     - Computes local Levenshtein + substring matches (`score > 0.6`, max 8 items) as a fallback.
     - Calls `gemini-3-flash-preview` with the filtered dataset and JSON response schema (`itemId`, `matchType`, `relevanceScore`, `reasoning`).
  4. Saves the result back to Firestore `search_cache`.
- **Result Display (`App.tsx`, `ResultCard.tsx`):**
  - Sorted by `matchType` priority (`Title-match` > `Story-based` > `Event-based` > `Scene-based` > `Keyword-based`) and then `relevanceScore`.
  - Split into **Best Match** (`Title-match` or score >= 95) and **Related Results**.
  - Cards display match badge, "Why this matches" reasoning bullets, season/language/IMDb badges, up to 3 `#keywords`, **Open Telegram** button, and **Share** button (Web Share API with clipboard fallback).
- **Known Bug:** `SearchBox.tsx` calls `SearchService.getSuggestions(val)` on input `>= 2` characters, but `getSuggestions` does not exist on `SearchService` (throws a runtime `TypeError`).

---

## 2. Category Browsing & Navigation (`App.tsx`)

- **Categories:** `All` ("MOVIE FINDER" / "All Content"), `Movie`, `Episode`, `Special`. (`ContentType.SHORT_FILM` exists in `types.ts` and `dataset.ts` but has no dedicated nav button.)
- **Responsive Navigation:**
  - Desktop (`lg+`): Top header buttons.
  - Mobile/Tablet (`< lg`): Sticky horizontal pill bar below the header + fixed bottom navigation bar (`Home`, `Movies`, `Episodes`, `AI Finder` quick-scroll button).
- **Content Detail Modal (`DetailModal.tsx`):**
  - Clicking any `ResultCard` or recommender result opens a modal with full poster, language/type/IMDb badges, full story description, all `#keywords`, and a **Watch on Telegram** CTA.

---

## 3. Movie Recommender Quiz (`MovieRecommender.tsx`)

- **Purpose:** Interactive 5-question quiz ("Which Doraemon Tamil Movie Should You Watch?") shown on the home view when no search or category filter is active.
- **Questions & Weights:**
  1. **Mood** (`Emotional`, `Happy`, `Goosebumps`, `Thought-provoking`) — Weight `+3`
  2. **Story Type** (`Friendship & bonding`, `Adventure & action`, `Sci-fi & gadgets`, `Life lesson`) — Weight `+2`
  3. **Character Focus** (`Nobita`, `Doraemon`, `All friends`, `Any`) — Weight `+2`
  4. **Ending** (`Happy`, `Emotional`, `Surprise`, `Any`) — Weight `+1`
  5. **Era / Animation Style** (`Modern`, `Classic`, `Any`) — Weight `+1`
- **Scoring & Diversity:**
  - Anti-dominance penalty (`-1`) for over-popular titles (`Stand by Me 1 & 2`, `New Steel Troops`, `Nobita's Dinosaur`).
  - Recent history penalty (`-2`) for the last 5 recommended movie IDs stored in `localStorage` (`det_recent_recommendations`).
  - Random selection among candidates within 1 point of the highest score (`score >= maxScore - 1`).
- **Actions on Result:** **View Details** (opens `DetailModal`), **Find Scenes** (runs a local title substring filter in `App.tsx`), **Restart**.
- **Known Limitation:** Only 16 unique dataset IDs are in `recommendationDatabase`, and `m-little-star-wars` is missing from `data/dataset.ts` (falls back to the first movie in `dataset.ts`).

---

## 4. Pocket AI Assistant (`AIAssistant.tsx`)

- **Purpose:** Floating bottom-right chat widget ("Pocket Assistant • Online from 2124").
- **Behavior:** Lazily initializes a Gemini chat session via `SearchService.startChat()` when opened and streams responses chunk-by-chunk using `sendMessageStream`.
- **Limitation:** Does not have access to `dataset.ts` or Telegram links in its system instruction—it is a general Doraemon-persona conversational assistant.

---

## 5. Admin Authentication & Content Dashboard (`Login.tsx`, `AdminDashboard.tsx`)

- **Login (`Login.tsx`):** Modal triggered by the header **ADMIN** button. Validates hardcoded username/password in the browser and persists `det_user` in `localStorage`.
- **Admin Dashboard (`AdminDashboard.tsx`):** Modal form for adding a `ContentItem` (Title, Type, Language, Telegram Link, Image URL, Keywords, IMDb Rating, Description) directly to Firestore collection `content_items`.
- **Known Gaps:**
  - `content_items` is never fetched by `App.tsx` or `SearchService`, so newly added items do not appear in the app.
  - `App.tsx` passes `onAddItem={handleAddItem}` (which updates `localStorage`), but `AdminDashboard.tsx` does not accept or call `onAddItem`.
  - Form inputs use an undefined `.input` CSS class.

---

## 6. Community Growth & Telegram Inline Bot

- **Instagram Banner & Popup (`App.tsx`, `FollowPopup.tsx`):**
  - Sticky gradient banner linking to `@doraemon_ever_tamil` on Instagram.
  - `FollowPopup` automatically opens 2 seconds after page load on every visit (no dismissal persistence).
- **Telegram Channel & Inline Bot (`api/telegram-webhook.ts`):**
  - Header/footer **JOIN** links point to `https://t.me/doraemon_ever_tamil`.
  - Serverless webhook responds to Telegram inline queries by searching `data/dataset.ts` (title & description) and returning up to 50 formatted article results with watch links.
