import { GoogleGenAI, Type, Chat } from "@google/genai";
import { dataset } from "../data/dataset";
import { VERIFIED_EPISODE_INDEX } from "../data/episodeIndex";
import { SearchResult, ContentType, ContentItem, EpisodeOverride } from "../types";
import { getCachedSearch, saveCachedSearch } from "../lib/searchCache";
import { ensureEpisodeDatabaseLoaded, searchEpisodeDatabase } from "../lib/episodeIntelligence";
import {
  buildAiSearchPrompt,
  buildSearchCacheKey,
  mergeHybridResults,
  searchCatalogLocally,
} from "../lib/searchEngine";

/* =======================
   API KEY ROTATION
======================= */

const keys = [
  import.meta.env.VITE_GEMINI_KEY_1,
  import.meta.env.VITE_GEMINI_KEY_2,
  import.meta.env.VITE_GEMINI_KEY_3,
].filter(Boolean) as string[];

let idx = 0;
const getKey = () => keys[idx++ % keys.length];

/* =======================
   IN-MEMORY CACHE
======================= */

const memoryCache = new Map<string, SearchResult>();

/* =======================
   GEMINI RESPONSE SCHEMA
======================= */

export const SEARCH_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    results: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          itemId: { type: Type.STRING },
          matchType: {
            type: Type.STRING,
            enum: [
              "Title-match",
              "Story-based",
              "Event-based",
              "Scene-based",
              "Keyword-based",
            ],
          },
          relevanceScore: { type: Type.INTEGER },
          reasoning: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["itemId", "matchType", "relevanceScore", "reasoning"],
      },
    },
    episodeMatches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          seriesEra: {
            type: Type.STRING,
            enum: ["1979", "2005", "Special", "Movie", "Unknown"],
          },
          indiaSeason: { type: Type.STRING },
          indiaEpisode: { type: Type.STRING },
          japanRef: { type: Type.STRING },
          gadgets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          summary: { type: Type.STRING },
          confidence: { type: Type.INTEGER },
          matchedCatalogId: { type: Type.STRING },
          note: { type: Type.STRING },
        },
        required: ["title", "seriesEra", "summary", "confidence"],
      },
    },
  },
  required: ["results", "episodeMatches"],
};

/* =======================
   SEARCH SERVICE
======================= */

export class SearchService {
  static clearMemoryCache(): void {
    memoryCache.clear();
  }

  static getSuggestions(
    query: string,
    extraItems: ContentItem[] = [],
    liveOverrides: Record<string, EpisodeOverride> = {}
  ): string[] {
    const q = query.toLowerCase().trim();
    if (q.length < 2) return [];

    const allItems = [...dataset, ...extraItems];
    const seen = new Set<string>();
    const suggestions: string[] = [];

    const addSuggestion = (val: string) => {
      const key = val.toLowerCase();
      if (!seen.has(key) && suggestions.length < 8) {
        seen.add(key);
        suggestions.push(val);
      }
    };

    // 1. Direct title matches from catalog
    for (const item of allItems) {
      if (item.title.toLowerCase().includes(q) || (item.season && item.season.toLowerCase().includes(q))) {
        addSuggestion(item.title);
      }
    }

    // 2. Multilingual Episode Intelligence DB suggestions (EN / TA / HI / gadgets)
    if (suggestions.length < 8) {
      const epHits = searchEpisodeDatabase(q, { limit: 5, liveOverrides });
      for (const ep of epHits) {
        addSuggestion(ep.title);
      }
    }

    // 3. Verified episode & gadget titles
    for (const ep of VERIFIED_EPISODE_INDEX) {
      if (ep.title.toLowerCase().includes(q) || ep.altTitles.some((a) => a.toLowerCase().includes(q))) {
        addSuggestion(ep.title);
      }
      for (const g of ep.gadgets) {
        if (g.toLowerCase().includes(q)) addSuggestion(g);
      }
    }

    // 4. Keywords fallback
    if (suggestions.length < 8) {
      for (const item of allItems) {
        for (const kw of item.keywords || []) {
          if (kw.toLowerCase().includes(q)) {
            addSuggestion(kw);
          }
        }
      }
    }

    return suggestions;
  }

  static async fuzzySearch(
    query: string,
    contentType?: ContentType | "All",
    extraItems: ContentItem[] = [],
    liveOverrides: Record<string, EpisodeOverride> = {}
  ): Promise<SearchResult> {
    const trimmed = query.trim();
    if (!trimmed) {
      return {
        matches: [],
        episodeMatches: [],
        reasoningMap: {},
        matchTypeMap: {},
        relevanceScoreMap: {},
      };
    }

    const cacheKey = buildSearchCacheKey(trimmed, contentType);

    /* ---------- 1️⃣ MEMORY CACHE ---------- */
    if (memoryCache.has(cacheKey)) {
      return memoryCache.get(cacheKey)!;
    }

    /* ---------- 2️⃣ FIRESTORE CACHE (v2 versioned, collision-free) ---------- */
    const firestoreCached = await getCachedSearch(cacheKey);
    if (firestoreCached) {
      memoryCache.set(cacheKey, firestoreCached);
      return firestoreCached;
    }

    /* ---------- 3️⃣ MERGED DATASET + LAZY EPISODE DB + LOCAL SEARCH ---------- */
    await ensureEpisodeDatabaseLoaded();

    const mergedMap = new Map<string, ContentItem>();
    for (const item of dataset) mergedMap.set(item.id, item);
    for (const item of extraItems) mergedMap.set(item.id, item);
    const allItems = Array.from(mergedMap.values());

    const filteredDataset =
      contentType && contentType !== "All"
        ? allItems.filter((d) => d.type === contentType)
        : allItems;

    const localResult = searchCatalogLocally(trimmed, allItems, contentType, liveOverrides);

    // If no client Gemini keys, try serverless /api/search first, then fall back to localResult
    if (keys.length === 0) {
      try {
        const params = new URLSearchParams({
          q: trimmed,
          type: contentType || "All",
        });
        const apiRes = await fetch(`/api/search?${params.toString()}`);
        if (apiRes.ok) {
          const serverData = await apiRes.json();
          if (serverData && Array.isArray(serverData.matches)) {
            const merged = mergeHybridResults(
              localResult,
              {
                results: serverData.matches.map((m: ContentItem) => ({
                  itemId: m.id,
                  matchType: serverData.matchTypeMap?.[m.id] || "Keyword-based",
                  relevanceScore: serverData.relevanceScoreMap?.[m.id] || 60,
                  reasoning: serverData.reasoningMap?.[m.id] || [],
                })),
                episodeMatches: serverData.episodeMatches || [],
              },
              allItems,
              contentType
            );
            memoryCache.set(cacheKey, merged);
            await saveCachedSearch(cacheKey, merged, trimmed);
            return merged;
          }
        }
      } catch {
        // Silent fallback to localResult
      }

      memoryCache.set(cacheKey, localResult);
      if (localResult.matches.length > 0 || (localResult.episodeMatches?.length || 0) > 0) {
        await saveCachedSearch(cacheKey, localResult, trimmed);
      }
      return localResult;
    }

    /* ---------- 4️⃣ GEMINI HYBRID SEARCH + EPISODE IDENTIFICATION ---------- */
    let response: any = null;
    const prompt = buildAiSearchPrompt(trimmed, filteredDataset, contentType, localResult);

    for (let i = 0; i < keys.length; i++) {
      try {
        const ai = new GoogleGenAI({ apiKey: getKey() });

        response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: prompt,
          config: {
            temperature: 0.15,
            responseMimeType: "application/json",
            responseSchema: SEARCH_RESPONSE_SCHEMA,
          },
        });

        break;
      } catch {
        console.warn("Gemini key failed, trying next key...");
      }
    }

    /* ---------- 5️⃣ HYBRID MERGE + FALLBACK ---------- */
    if (!response) {
      memoryCache.set(cacheKey, localResult);
      if (localResult.matches.length > 0 || (localResult.episodeMatches?.length || 0) > 0) {
        await saveCachedSearch(cacheKey, localResult, trimmed);
      }
      return localResult;
    }

    let parsed: { results?: any[]; episodeMatches?: any[] } = {};
    try {
      parsed = JSON.parse(response.text || "{}");
    } catch {
      parsed = {};
    }

    const finalResult = mergeHybridResults(localResult, parsed, allItems, contentType);

    memoryCache.set(cacheKey, finalResult);
    await saveCachedSearch(cacheKey, finalResult, trimmed);

    return finalResult;
  }

  /* =======================
     CHAT
  ======================= */

  static startChat(): Chat {
    if (keys.length === 0) {
      throw new Error("No Gemini API keys available");
    }

    const ai = new GoogleGenAI({ apiKey: getKey() });

    return ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: `
You are Doraemon-style AI assistant for DET Finder (Doraemon Ever Tamil).
Be friendly, concise, and fun.
When users ask about an episode or movie, give honest season/episode hints (mentioning both India/Tamil TV seasons and Japanese 1979/2005 eras when known) and admit clearly if exact numbering varies.
Use emojis 🐱🚪📦
`,
      },
    });
  }
}
