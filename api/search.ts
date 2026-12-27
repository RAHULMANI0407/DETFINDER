import { GoogleGenAI, Type } from "@google/genai";
import { dataset } from "../data/dataset";
import { ContentType } from "../types";
import {
  buildAiSearchPrompt,
  mergeHybridResults,
  searchCatalogLocally,
} from "../lib/searchEngine";
import { ensureEpisodeDatabaseLoaded } from "../lib/episodeIntelligence";

const keys = [
  process.env.GEMINI_API_KEY_1,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
  process.env.GEMINI_API_KEY,
].filter(Boolean) as string[];

let index = 0;
const getKey = () => keys[index++ % keys.length];

const SEARCH_RESPONSE_SCHEMA = {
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

export default async function handler(req: any, res: any) {
  try {
    const query = String(req.query?.q || "").trim();
    const rawType = String(req.query?.type || "All").trim();
    const contentType = (Object.values(ContentType) as string[]).includes(rawType)
      ? (rawType as ContentType)
      : "All";

    if (!query) {
      return res.status(400).json({ matches: [], episodeMatches: [] });
    }

    await ensureEpisodeDatabaseLoaded();

    const filteredDataset =
      contentType !== "All"
        ? dataset.filter((d) => d.type === contentType)
        : dataset;

    const localResult = searchCatalogLocally(query, dataset, contentType);

    if (keys.length === 0) {
      return res.status(200).json(localResult);
    }

    const prompt = buildAiSearchPrompt(query, filteredDataset, contentType, localResult);

    let aiResponse: any = null;
    for (let i = 0; i < keys.length; i++) {
      try {
        const ai = new GoogleGenAI({ apiKey: getKey() });
        aiResponse = await ai.models.generateContent({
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
        // try next key
      }
    }

    if (!aiResponse) {
      return res.status(200).json(localResult);
    }

    let parsed: { results?: any[]; episodeMatches?: any[] } = {};
    try {
      parsed = JSON.parse(aiResponse.text || "{}");
    } catch {
      parsed = {};
    }

    const merged = mergeHybridResults(localResult, parsed, dataset, contentType);
    return res.status(200).json(merged);
  } catch (e: any) {
    console.error("API error:", e);
    return res.status(500).json({ error: "Search failed" });
  }
}
