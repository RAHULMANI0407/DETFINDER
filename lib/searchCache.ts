import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  Timestamp
} from "firebase/firestore/lite";
import { SearchResult } from "../types";

// Bump version whenever search ranking/schema changes so stale entries are bypassed
export const SEARCH_CACHE_VERSION = "v3";

function sanitizeDocId(key: string): string {
  const safe = key
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 180);
  return `${SEARCH_CACHE_VERSION}_${safe || "query"}`;
}

export async function getCachedSearch(
  key: string
): Promise<SearchResult | null> {
  try {
    const docId = sanitizeDocId(key);
    const ref = doc(db, "search_cache", docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;

    const data = snap.data();
    if (data.version !== SEARCH_CACHE_VERSION || !data.result) {
      return null;
    }

    return data.result as SearchResult;
  } catch (e) {
    console.warn("Firestore read failed", e);
    return null;
  }
}

export async function saveCachedSearch(
  key: string,
  result: SearchResult,
  rawQuery?: string
) {
  try {
    const docId = sanitizeDocId(key);
    const ref = doc(db, "search_cache", docId);
    await setDoc(ref, {
      version: SEARCH_CACHE_VERSION,
      query: (rawQuery || key).trim(),
      queryKey: docId,
      result,
      createdAt: Timestamp.now(),
    });
  } catch (e) {
    console.warn("Firestore write failed", e);
  }
}
