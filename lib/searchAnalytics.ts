import { addDoc, collection, getDocs, limit, orderBy, query as fsQuery, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { EpisodeFeedback, SearchResult } from '../types';

export interface SearchAnalyticsEvent {
  id?: string;
  query: string;
  normalizedQuery: string;
  category: string;
  catalogMatchCount: number;
  episodeMatchCount: number;
  topEpisodeId: string;
  topEpisodeTitle: string;
  isZeroResult: boolean;
  createdAt?: any;
}

export interface SearchAnalyticsSummary {
  totalSearches: number;
  zeroResultCount: number;
  zeroResultRate: number;
  topQueries: { label: string; count: number }[];
  failedQueries: { label: string; count: number }[];
  popularEpisodes: { id: string; title: string; count: number }[];
  flaggedEpisodes: { title: string; corrections: number; helpful: number }[];
}

// Prevent duplicate logging of the exact same query within 10 seconds in one tab
const recentLogged = new Map<string, number>();

export async function trackSearchEvent(
  rawQuery: string,
  category: string,
  result: SearchResult
): Promise<void> {
  const q = rawQuery.trim();
  if (q.length < 2) return;

  const normalizedQuery = q.toLowerCase().replace(/\s+/g, ' ').slice(0, 180);
  const dedupeKey = `${normalizedQuery}__${category}`;
  const now = Date.now();
  const prev = recentLogged.get(dedupeKey) || 0;
  if (now - prev < 10_000) return;
  recentLogged.set(dedupeKey, now);

  const catalogMatchCount = result.matches?.length || 0;
  const episodeMatchCount = result.episodeMatches?.length || 0;
  const topEp = result.episodeMatches?.[0];

  try {
    await addDoc(collection(db, 'search_analytics'), {
      query: q.slice(0, 200),
      normalizedQuery,
      category: category || 'All',
      catalogMatchCount,
      episodeMatchCount,
      topEpisodeId: topEp?.id || '',
      topEpisodeTitle: (topEp?.title || '').slice(0, 200),
      isZeroResult: catalogMatchCount === 0 && episodeMatchCount === 0,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Non-blocking: never interrupt search UX if analytics write is blocked
    console.warn('Search analytics write skipped:', err);
  }
}

export async function fetchSearchAnalyticsSummary(
  feedbackList: EpisodeFeedback[] = []
): Promise<SearchAnalyticsSummary> {
  const snap = await getDocs(
    fsQuery(
      collection(db, 'search_analytics'),
      orderBy('createdAt', 'desc'),
      limit(500)
    )
  );

  const queryCounts = new Map<string, { label: string; count: number }>();
  const failCounts = new Map<string, { label: string; count: number }>();
  const epCounts = new Map<string, { id: string; title: string; count: number }>();

  let totalSearches = 0;
  let zeroResultCount = 0;

  snap.forEach((d) => {
    const data = d.data() as SearchAnalyticsEvent;
    totalSearches++;

    const qKey = (data.normalizedQuery || data.query || '').toLowerCase();
    if (qKey) {
      const existing = queryCounts.get(qKey);
      if (existing) existing.count++;
      else queryCounts.set(qKey, { label: data.query || qKey, count: 1 });
    }

    if (data.isZeroResult) {
      zeroResultCount++;
      if (qKey) {
        const ef = failCounts.get(qKey);
        if (ef) ef.count++;
        else failCounts.set(qKey, { label: data.query || qKey, count: 1 });
      }
    }

    if (data.topEpisodeTitle) {
      const eKey = data.topEpisodeId || data.topEpisodeTitle.toLowerCase();
      const ee = epCounts.get(eKey);
      if (ee) ee.count++;
      else epCounts.set(eKey, { id: data.topEpisodeId || '', title: data.topEpisodeTitle, count: 1 });
    }
  });

  // Aggregate feedback to surface episodes users flag as incorrect most often
  const fbMap = new Map<string, { title: string; corrections: number; helpful: number }>();
  for (const fb of feedbackList) {
    const key = (fb.episodeId || fb.episodeTitle || '').toLowerCase();
    if (!key) continue;
    const entry = fbMap.get(key) || { title: fb.episodeTitle, corrections: 0, helpful: 0 };
    if (fb.feedbackType === 'helpful') entry.helpful++;
    else entry.corrections++;
    fbMap.set(key, entry);
  }

  return {
    totalSearches,
    zeroResultCount,
    zeroResultRate: totalSearches > 0 ? Math.round((zeroResultCount / totalSearches) * 100) : 0,
    topQueries: Array.from(queryCounts.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    failedQueries: Array.from(failCounts.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    popularEpisodes: Array.from(epCounts.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    flaggedEpisodes: Array.from(fbMap.values())
      .filter((x) => x.corrections > 0)
      .sort((a, b) => b.corrections - a.corrections)
      .slice(0, 10),
  };
}
