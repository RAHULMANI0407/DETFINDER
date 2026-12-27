import { ContentItem, ContentType, EpisodeMatch, EpisodeOverride, MatchType, SearchResult } from '../types';
import { SEASON_PACK_GUIDE, VERIFIED_EPISODE_INDEX } from '../data/episodeIndex';
import { searchEpisodeDatabase } from './episodeIntelligence';

export interface ParsedQuery {
  raw: string;
  cleaned: string;
  season?: number;
  episode?: number;
  year?: number;
  terms: string[];
  expandedTerms: string[];
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'in', 'on', 'at', 'of', 'to', 'for', 'with', 'by', 'from',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'this', 'that',
  'these', 'those', 'and', 'or', 'but', 'if', 'about', 'into', 'over',
  'where', 'when', 'what', 'which', 'who', 'whom', 'whose', 'how', 'why',
  'can', 'could', 'would', 'should', 'do', 'does', 'did', 'has', 'have', 'had',
  'find', 'search', 'show', 'give', 'tell', 'want', 'need', 'please', 'pls',
  'me', 'my', 'i', 'you', 'your', 'we', 'our', 'they', 'their', 'him', 'her',
  'get', 'gets', 'got', 'goes', 'went', 'one', 'some', 'any', 'very', 'just'
]);

const GENERIC_SERIES_WORDS = new Set([
  'doraemon', 'doremon', 'doramon', 'doraeman', 'nobita', 'nobitha', 'tamil',
  'dub', 'dubbed', 'full', 'watch', 'download', 'link', 'telegram'
]);

/**
 * Tanglish / Tamil-transliteration / typo / gadget alias expansion table.
 * Each key expands into high-signal English terms matching our catalog and episode index.
 */
const ALIAS_EXPANSIONS: Record<string, string[]> = {
  // Common character / title misspellings
  doremon: ['doraemon'],
  doramon: ['doraemon'],
  doraeman: ['doraemon'],
  dorameon: ['doraemon'],
  nobitha: ['nobita'],
  nobeta: ['nobita'],
  sizuka: ['shizuka'],
  shizuga: ['shizuka'],
  shisuka: ['shizuka'],
  shizukka: ['shizuka'],
  sunio: ['suneo'],
  suniyo: ['suneo'],
  jiyan: ['gian'],
  giyan: ['gian'],
  gihan: ['gian'],
  takeshi: ['gian'],
  lilu: ['riruru', 'steel troops'],
  reeru: ['riruru', 'steel troops'],
  riruru: ['steel troops'],
  pipo: ['pippo', 'steel troops'],
  zanda: ['zanda claus', 'steel troops'],
  santa: ['zanda claus', 'steel troops'],
  pisuke: ['pisuke', 'dinosaur'],
  peesuke: ['pisuke', 'dinosaur'],
  keebo: ['kibo', 'green giant'],
  fooko: ['fuko', 'windmasters'],
  fuuko: ['fuko', 'windmasters'],
  mika: ['micca', 'earth symphony'],
  pako: ['peko', 'explorer bow'],
  peko: ['explorer bow'],
  sbm: ['stand by me'],
  sbm1: ['stand by me', '2014'],
  sbm2: ['stand by me 2', '2020'],
  standbyme: ['stand by me'],
  steel: ['steel troops'],
  trops: ['troops'],
  troop: ['troops'],
  dino: ['dinosaur'],
  dinosour: ['dinosaur'],
  dinasour: ['dinosaur'],
  dinosar: ['dinosaur'],
  symphny: ['symphony'],
  sympony: ['symphony'],
  utopia: ['sky utopia'],
  mermade: ['mermaid'],
  labyrynth: ['labyrinth'],
  labrinth: ['labyrinth'],
  antarctica: ['antarctic', 'kachi kochi'],
  kachikochi: ['kachi kochi'],
  dorabian: ['dorabian nights'],
  arabian: ['dorabian nights'],
  sinbad: ['dorabian nights'],
  wan: ['wan nyan'],
  nyan: ['wan nyan'],
  golmaal: ['spiral city'],
  moshimo: ['what-if phone booth'],
  ankipan: ['memory bread'],
  dokodemo: ['anywhere door'],
  takecopter: ['take-copter'],
  takocopter: ['take-copter'],
  bamboocopter: ['take-copter'],
  dokusai: ['dictator switch'],
  uso: ['lies 800'],
  // Tanglish / Tamil words
  padam: ['movie'],
  film: ['movie'],
  cinema: ['movie'],
  katha: ['story'],
  kadhai: ['story'],
  paati: ['grandmother', 'grandma'],
  paatti: ['grandmother', 'grandma'],
  ammamma: ['grandmother', 'grandma'],
  kalyanam: ['wedding', 'bride'],
  marriage: ['wedding', 'bride'],
  eli: ['mouse'],
  rat: ['mouse'],
  kathu: ['ears'],
  kaathu: ['ears'],
  parakkura: ['flying', 'birds', 'sky'],
  parakum: ['flying', 'birds', 'sky'],
  paravai: ['birds', 'winged braves'],
  bird: ['birds', 'winged braves'],
  puyal: ['wind', 'storm', 'windmasters'],
  kaatru: ['wind', 'windmasters'],
  pey: ['demon', 'underworld'],
  bhootham: ['demon', 'underworld'],
  asuran: ['demon', 'underworld'],
  ghost: ['demon', 'underworld'],
  mandhiram: ['magic', 'spell', 'underworld'],
  magic: ['magic', 'underworld', 'swordsmen'],
  wizard: ['magic', 'underworld'],
  kadal: ['ocean', 'underwater', 'sea', 'mermaid'],
  thanni: ['water', 'ocean', 'underwater'],
  megam: ['cloud', 'clouds', 'sky'],
  vaanam: ['sky', 'clouds'],
  maram: ['plant', 'tree', 'green giant', 'forest'],
  chedi: ['plant', 'green giant'],
  kaadu: ['jungle', 'forest'],
  naai: ['dog', 'explorer bow', 'wan nyan'],
  puppy: ['dog'],
  poonai: ['cat', 'wan nyan'],
  roti: ['bread', 'memory bread'],
  saapadu: ['bread'],
  pasi: ['bread'],
  pani: ['ice', 'antarctic', 'snow'],
  snow: ['ice', 'antarctic'],
  kadavul: ['god', 'creation', 'world'],
  ulagam: ['world', 'planet'],
  kappal: ['ship', 'pirates', 'treasure'],
  kollai: ['pirates', 'treasure'],
  pirate: ['pirates', 'treasure island', 'south sea'],
  rail: ['train', 'galaxy express'],
  rayil: ['train', 'galaxy express'],
  paatu: ['music', 'symphony', 'concert'],
  isai: ['music', 'symphony'],
  song: ['music', 'symphony', 'concert'],
  nila: ['moon', 'lunar'],
  muyal: ['rabbit', 'moon'],
  muttai: ['egg', 'dinosaur'],
  chinna: ['tiny', 'shrunken', 'miniature'],
  kutty: ['tiny', 'shrunken', 'miniature'],
  kannaadi: ['mirror', 'mirror world'],
  pattasu: ['fireworks'],
  thumbal: ['sneeze'],
  poy: ['lies', 'lies 800'],
  marai: ['disappear', 'dictator switch'],
  exam: ['test', 'memory bread'],
  homework: ['school', 'test'],
  pazhaya: ['classic', 'season 1'],
  puthusu: ['modern', 'new'],
  robot: ['robots', 'steel troops', 'robot kingdom', 'tin labyrinth'],
  alien: ['aliens', 'space'],
  aliens: ['space', 'universe', 'star war', 'space heroes'],
  space: ['universe', 'galaxy', 'space heroes', 'space blazer', 'moon']
};

export function extractSeasonEpisode(rawQuery: string): {
  season?: number;
  episode?: number;
  year?: number;
} {
  const q = rawQuery.toLowerCase();
  let season: number | undefined;
  let episode: number | undefined;
  let year: number | undefined;

  // Patterns: "s14 e5", "s14e05", "s14 ep 5", "s 14 ep5"
  const compactMatch = q.match(/\bs(?:eason)?\s*(\d{1,2})\s*(?:ep(?:isode)?|e)\s*(\d{1,3})\b/);
  if (compactMatch) {
    season = parseInt(compactMatch[1], 10);
    episode = parseInt(compactMatch[2], 10);
  } else {
    // Season only: "season 14", "s14", "s01", "14th season", "1st season"
    const sMatch =
      q.match(/\bseason\s*(\d{1,2})\b/) ||
      q.match(/\bs(\d{1,2})\b/) ||
      q.match(/\b(\d{1,2})(?:st|nd|rd|th)\s+season\b/);
    if (sMatch) {
      season = parseInt(sMatch[1], 10);
    }

    // Episode only: "episode 3", "ep 3", "ep3", "e3"
    const eMatch =
      q.match(/\bepisode\s*(\d{1,3})\b/) ||
      q.match(/\bep\.?\s*(\d{1,3})\b/) ||
      q.match(/\be(\d{1,3})\b/);
    if (eMatch) {
      episode = parseInt(eMatch[1], 10);
    }
  }

  // Year detection (1979-2026)
  const yMatch = q.match(/\b(1979|19[89]\d|20[0-2]\d)\b/);
  if (yMatch) {
    year = parseInt(yMatch[1], 10);
  }

  return { season, episode, year };
}

export function parseSearchQuery(rawQuery: string): ParsedQuery {
  const { season, episode, year } = extractSeasonEpisode(rawQuery);
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const rawTokens = cleaned
    .split(/[\s-]+/)
    .filter((w) => w.length > 0);

  // Preserve numeric tokens (1, 2, 14..19) and season/ep markers; strip stopwords
  let terms = rawTokens.filter((w) => /^\d+$/.test(w) || !STOPWORDS.has(w));
  if (terms.length === 0) {
    terms = rawTokens;
  }

  // Expand aliases & Tanglish variants
  const expandedSet = new Set<string>();
  for (const t of terms) {
    expandedSet.add(t);
    const expansion = ALIAS_EXPANSIONS[t];
    if (expansion) {
      for (const phrase of expansion) {
        expandedSet.add(phrase);
        for (const pw of phrase.split(/\s+/)) {
          expandedSet.add(pw);
        }
      }
    }
  }

  // Add normalized season/episode phrase hints
  if (season !== undefined) {
    expandedSet.add(`season ${season}`);
    expandedSet.add(`s${season}`);
  }
  if (episode !== undefined) {
    expandedSet.add(`episode ${episode}`);
    expandedSet.add(`ep ${episode}`);
  }
  if (year !== undefined) {
    expandedSet.add(String(year));
  }

  return {
    raw: rawQuery.trim(),
    cleaned,
    season,
    episode,
    year,
    terms,
    expandedTerms: Array.from(expandedSet),
  };
}

/**
 * Collision-free cache key generator.
 * Fixes the legacy bug where words <= 2 chars (like "1", "2", "14", "15", "s1") were dropped.
 */
export function buildSearchCacheKey(query: string, type?: string): string {
  const parsed = parseSearchQuery(query);
  // Keep Tamil/Hindi Unicode characters too so non-ASCII queries never collide!
  const unicodeRaw = query
    .toLowerCase()
    .replace(/[^\u0B80-\u0BFF\u0900-\u097Fa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const hasNonAscii = /[\u0B80-\u0BFF\u0900-\u097F]/.test(unicodeRaw);
  const coreTokens = parsed.terms
    .filter((t) => /^\d+$/.test(t) || t.length >= 2)
    .map((t) => {
      if (/^\d+$/.test(t) || t.length <= 3) return t;
      if (t.endsWith('ies')) return t.slice(0, -3) + 'y';
      if (t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
      return t;
    });

  const uniqueSorted = Array.from(new Set(coreTokens)).sort();
  if (parsed.season !== undefined) uniqueSorted.push(`__s${parsed.season}`);
  if (parsed.episode !== undefined) uniqueSorted.push(`__e${parsed.episode}`);
  if (hasNonAscii) {
    // Simple deterministic hash for Unicode Tamil/Hindi scripts so Firestore doc IDs stay ASCII-safe
    let hash = 0;
    for (let i = 0; i < unicodeRaw.length; i++) {
      hash = (hash * 31 + unicodeRaw.charCodeAt(i)) >>> 0;
    }
    uniqueSorted.push(`__u${hash.toString(36)}`);
  }

  const base = uniqueSorted.join('_') || parsed.cleaned.replace(/\s+/g, '_') || 'empty';
  return `${base}__${type || 'All'}`;
}

export function getLevenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : Math.min(prev, dp[j], dp[j - 1]) + 1;
      prev = temp;
    }
  }
  return dp[n];
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeToken(haystack: string, token: string): boolean {
  if (!token) return false;
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(token)}(?:$|[^a-z0-9])`, 'i');
  return re.test(haystack);
}

function tokenFuzzyMatch(queryToken: string, candidateWords: string[]): number {
  if (!queryToken) return 0;
  // Numbers must match exactly on word boundaries ("1" must NOT match "14"!)
  if (/^\d+$/.test(queryToken)) {
    return candidateWords.includes(queryToken) ? 1 : 0;
  }
  if (candidateWords.includes(queryToken)) return 1;

  // Allow safe prefix match for longer terms (e.g., "dino" -> "dinosaur")
  if (queryToken.length >= 4) {
    for (const cw of candidateWords) {
      if (cw.startsWith(queryToken) || (cw.length >= 5 && queryToken.startsWith(cw))) {
        return 0.85;
      }
    }
  }

  // Safe edit-distance match only for words length >= 4
  if (queryToken.length >= 4) {
    const maxDist = queryToken.length >= 7 ? 2 : 1;
    let best = 0;
    for (const cw of candidateWords) {
      if (Math.abs(cw.length - queryToken.length) > maxDist) continue;
      if (cw.length < 3) continue;
      const dist = getLevenshteinDistance(queryToken, cw);
      if (dist <= maxDist) {
        const sim = 1 - dist / Math.max(queryToken.length, cw.length);
        if (sim > best) best = sim;
      }
    }
    return best >= 0.7 ? best * 0.85 : 0;
  }

  return 0;
}

function tokenizeField(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
}

function scoreEpisodeIndex(parsed: ParsedQuery): EpisodeMatch[] {
  const scored: { ep: EpisodeMatch; score: number }[] = [];
  const informativeTerms = parsed.terms.filter((t) => !GENERIC_SERIES_WORDS.has(t));
  const activeTerms = informativeTerms.length > 0 ? informativeTerms : parsed.terms;

  for (const entry of VERIFIED_EPISODE_INDEX) {
    const titleLower = entry.title.toLowerCase();
    const altLower = entry.altTitles.map((a) => a.toLowerCase());
    const gadgetLower = entry.gadgets.map((g) => g.toLowerCase());
    const kwLower = entry.keywords.map((k) => k.toLowerCase());
    const summaryLower = entry.summary.toLowerCase();
    const fullHaystack = `${titleLower} ${altLower.join(' ')} ${gadgetLower.join(' ')} ${kwLower.join(' ')} ${summaryLower} ${entry.japanRef.toLowerCase()} ${(entry.indiaSeason || '').toLowerCase()} ${(entry.indiaEpisode || '').toLowerCase()}`;

    const titleWords = tokenizeField(`${titleLower} ${altLower.join(' ')}`);
    const gadgetWords = tokenizeField(gadgetLower.join(' '));
    const kwWords = tokenizeField(kwLower.join(' '));
    const summaryWords = tokenizeField(summaryLower);

    let score = 0;
    let matchedCount = 0;

    // Exact phrase match in title/altTitles/gadgets
    const queryLower = parsed.cleaned;
    if (queryLower.length >= 4) {
      if (titleLower === queryLower || altLower.includes(queryLower)) {
        score += 95;
        matchedCount += activeTerms.length;
      } else if (titleLower.includes(queryLower) || altLower.some((a) => a.includes(queryLower))) {
        score += 65;
      }
      if (gadgetLower.some((g) => g === queryLower || g.includes(queryLower))) {
        score += 60;
      }
    }

    // Exact India season + episode boost
    if (parsed.season !== undefined && entry.indiaSeason) {
      const sNumMatch = entry.indiaSeason.match(/\d+/);
      const entrySeason = sNumMatch ? parseInt(sNumMatch[0], 10) : undefined;
      if (entrySeason === parsed.season) {
        score += 42;
        if (parsed.episode !== undefined && entry.indiaEpisode) {
          const eNumMatch = entry.indiaEpisode.match(/\d+/);
          const entryEp = eNumMatch ? parseInt(eNumMatch[0], 10) : undefined;
          if (entryEp === parsed.episode) {
            score += 55;
          }
        }
      }
    }

    // Exact Japan 1979 episode match (e.g., "episode 3", "1979 ep 8")
    if (parsed.episode !== undefined && parsed.season === undefined) {
      if (containsWholeToken(entry.japanRef, `episode ${parsed.episode}`)) {
        score += 45;
      }
    }

    // Token + alias overlap
    for (const term of activeTerms) {
      const expand = [term, ...(ALIAS_EXPANSIONS[term] || []).flatMap((p) => p.split(/\s+/))];
      let bestTermScore = 0;
      for (const t of expand) {
        if (GENERIC_SERIES_WORDS.has(t) && activeTerms.length > 1) continue;
        const ts = tokenFuzzyMatch(t, titleWords) * 28;
        const gs = tokenFuzzyMatch(t, gadgetWords) * 26;
        const ks = tokenFuzzyMatch(t, kwWords) * 18;
        const ss = tokenFuzzyMatch(t, summaryWords) * 11;
        const m = Math.max(ts, gs, ks, ss);
        if (m > bestTermScore) bestTermScore = m;
      }
      if (bestTermScore > 0) {
        matchedCount += 1;
        score += bestTermScore;
      }
    }

    // Multi-word phrase check inside keywords
    for (const kw of kwLower) {
      if (kw.includes(' ') && queryLower.includes(kw)) {
        score += 30;
      }
    }

    // Bonus for hitting most informative terms
    if (activeTerms.length >= 2 && matchedCount > 0) {
      const coverage = matchedCount / activeTerms.length;
      score *= 0.65 + 0.55 * coverage;
    }

    // Require strong minimum evidence so unrelated queries don't trigger episode cards
    if (score >= 28 && (matchedCount >= 1 || (parsed.season !== undefined && fullHaystack.includes(`season ${parsed.season}`)))) {
      const normalizedConfidence = Math.min(96, Math.max(58, Math.round(52 + score * 0.45)));
      scored.push({
        score,
        ep: {
          title: entry.title,
          seriesEra: entry.seriesEra,
          indiaSeason: entry.indiaSeason,
          indiaEpisode: entry.indiaEpisode,
          japanRef: entry.japanRef,
          gadgets: entry.gadgets,
          summary: entry.summary,
          confidence: normalizedConfidence,
          source: 'verified_index',
          matchedCatalogId: entry.matchedCatalogId,
          note: entry.note,
        },
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.ep);
}

export function normalizeMatchType(raw?: string): MatchType {
  const s = (raw || '').toLowerCase();
  if (s.includes('title')) return 'Title-match';
  if (s.includes('story')) return 'Story-based';
  if (s.includes('event')) return 'Event-based';
  if (s.includes('scene')) return 'Scene-based';
  return 'Keyword-based';
}

export function searchCatalogLocally(
  query: string,
  allItems: ContentItem[],
  contentType?: ContentType | 'All',
  liveOverrides: Record<string, EpisodeOverride> = {}
): SearchResult {
  if (!query.trim()) {
    return {
      matches: [],
      episodeMatches: [],
      reasoningMap: {},
      matchTypeMap: {},
      relevanceScoreMap: {},
    };
  }

  const parsed = parseSearchQuery(query);
  const filteredDataset =
    contentType && contentType !== 'All'
      ? allItems.filter((d) => d.type === contentType)
      : allItems;

  // Combine 1,100+ ingested Episode Intelligence DB with curated index
  const dbEpisodes =
    contentType === ContentType.MOVIE
      ? []
      : searchEpisodeDatabase(query, {
          season: parsed.season,
          episode: parsed.episode,
          year: parsed.year,
          limit: 4,
          liveOverrides,
        });

  const legacyEpisodes =
    contentType === ContentType.MOVIE ? [] : scoreEpisodeIndex(parsed);

  const episodeMatches: EpisodeMatch[] = [];
  const seenEpKeys = new Set<string>();
  for (const ep of [...dbEpisodes, ...legacyEpisodes]) {
    const key = ep.title.toLowerCase().replace(/[^a-z0-9\u0B80-\u0BFF\u0900-\u097F]/g, '');
    if (!key || seenEpKeys.has(key)) continue;
    seenEpKeys.add(key);
    episodeMatches.push(ep);
    if (episodeMatches.length >= 4) break;
  }

  const episodeBoostMap = new Map<string, { ep: EpisodeMatch; rank: number }>();
  episodeMatches.forEach((em, idx) => {
    if (em.matchedCatalogId && !episodeBoostMap.has(em.matchedCatalogId)) {
      episodeBoostMap.set(em.matchedCatalogId, { ep: em, rank: idx });
    }
  });

  const informativeTerms = parsed.terms.filter((t) => !GENERIC_SERIES_WORDS.has(t));
  const activeTerms = informativeTerms.length > 0 ? informativeTerms : parsed.terms;

  const queryLower = parsed.cleaned;

  // Check if query targets a specific season pack (Season 1, 14..19)
  const targetSeasonGuide =
    parsed.season !== undefined
      ? SEASON_PACK_GUIDE.find((g) => g.seasonNumber === parsed.season)
      : undefined;

  const scoredItems: {
    item: ContentItem;
    score: number;
    matchType: MatchType;
    reasons: string[];
  }[] = [];

  for (const item of filteredDataset) {
    const titleLower = item.title.toLowerCase();
    const descLower = (item.description || '').toLowerCase();
    const seasonLower = (item.season || '').toLowerCase();
    const kwList = (item.keywords || []).map((k) => k.toLowerCase());
    const typeLower = item.type.toLowerCase();

    const titleWords = tokenizeField(titleLower);
    const kwWords = tokenizeField(kwList.join(' '));
    const descWords = tokenizeField(descLower);
    const seasonWords = tokenizeField(seasonLower);

    let score = 0;
    let matchType: MatchType = 'Keyword-based';
    const reasons: string[] = [];
    const matchedTerms = new Set<string>();

    // 1. Exact season check (strict word boundary: "season 1" will NOT match "season 14"!)
    const itemSeasonMatch = seasonLower.match(/\d+/);
    const itemSeasonNum = itemSeasonMatch ? parseInt(itemSeasonMatch[0], 10) : undefined;

    if (parsed.season !== undefined) {
      if (itemSeasonNum === parsed.season) {
        score += 110;
        matchType = 'Title-match';
        reasons.push(`Exact match for Season ${parsed.season}${parsed.episode ? ` (Episode ${parsed.episode} is inside this season range/series)` : ''}`);
      } else if (item.type === ContentType.EPISODE && itemSeasonNum !== undefined && itemSeasonNum !== parsed.season) {
        // Heavily penalize wrong season packs when user explicitly asks for a season number
        score -= 40;
      }
    }

    // Check year mapping to season packs (e.g., "2018" -> Season 14, "2022" -> Season 18)
    if (parsed.year !== undefined) {
      const seasonGuideForItem = SEASON_PACK_GUIDE.find((g) => g.catalogId === item.id);
      if (seasonGuideForItem && seasonGuideForItem.aliases.includes(String(parsed.year))) {
        score += 55;
        reasons.push(`Corresponds to ${parsed.year} broadcast year (${seasonGuideForItem.tvdbYearHint})`);
      } else if (titleLower.includes(String(parsed.year))) {
        score += 75;
        matchType = 'Title-match';
        reasons.push(`Matches release year ${parsed.year}`);
      }
    }

    // 2. Exact title / subtitle match
    const strippedTitle = titleLower
      .replace(/^doraemon:\s*/i, '')
      .replace(/^doraemon movie:\s*/i, '')
      .replace(/^nobita(?:'s| and the| in the| the)?\s*/i, '')
      .replace(/['’`]/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (queryLower.length >= 3) {
      if (titleLower === queryLower || strippedTitle === queryLower) {
        score += 115;
        matchType = 'Title-match';
        reasons.push('Exact title match');
      } else if (
        containsWholeToken(titleLower, queryLower) ||
        (strippedTitle.length >= 3 && containsWholeToken(strippedTitle, queryLower))
      ) {
        score += 88;
        matchType = 'Title-match';
        reasons.push('Title matches your query');
      } else if (queryLower.length >= 6 && strippedTitle.includes(queryLower)) {
        score += 76;
        matchType = 'Title-match';
        reasons.push('Title closely matches your query');
      }
    }

    // 3. Exact phrase match inside keywords
    for (const kw of kwList) {
      if (kw === queryLower) {
        score += 70;
        if (matchType !== 'Title-match') matchType = 'Keyword-based';
        reasons.push(`Direct keyword match: #${kw}`);
      } else if (kw.length >= 4 && kw.includes(' ') && queryLower.includes(kw)) {
        score += 48;
        reasons.push(`Matched theme: #${kw}`);
      }
    }

    // 4. Special handling for "Stand by Me" 1 vs 2 disambiguation
    if (queryLower.includes('stand by me')) {
      const wants2 = /\b2\b/.test(queryLower) || /\b2020\b/.test(queryLower) || queryLower.includes('grandma') || queryLower.includes('wedding');
      if (item.id === 's-stand-by-me-2') {
        score += wants2 ? 40 : -15;
      } else if (item.id === 's-stand-by-me-1') {
        score += wants2 ? -10 : 35;
      }
    }

    // 5. Special handling for "New Dinosaur" vs classic "Dinosaur"
    if (queryLower.includes('dinosaur') && !queryLower.includes('knight')) {
      if (queryLower.includes('new') || queryLower.includes('kyu') || queryLower.includes('myu') || queryLower.includes('twin') || queryLower.includes('two')) {
        if (item.id === 'm-new-dinosaur') {
          score += 55;
          matchType = 'Story-based';
          reasons.push('Matches Kyu & Myu (two dinosaur eggs)');
        }
      } else if (queryLower.includes('pisuke') || queryLower.includes('pi-suke') || queryLower.includes('classic')) {
        if (item.id === 'm-dinosaur') {
          score += 55;
          matchType = 'Story-based';
          reasons.push('Matches classic Pi-suke dinosaur story');
        }
      }
    }

    // 6. Token-level weighted scoring with typo tolerance & Tanglish alias expansion
    const matchedReasonsList: string[] = [];
    for (const term of activeTerms) {
      // Skip bare "season" token when numeric season was already handled
      if (parsed.season !== undefined && (term === 'season' || term === String(parsed.season) || term === `s${parsed.season}`)) {
        continue;
      }
      if (parsed.episode !== undefined && (term === 'episode' || term === 'ep' || term === String(parsed.episode))) {
        continue;
      }

      const candidates = [term, ...(ALIAS_EXPANSIONS[term] || []).flatMap((p) => p.split(/\s+/))];
      let bestTermScore = 0;
      let hitField = '';

      for (const c of candidates) {
        if (GENERIC_SERIES_WORDS.has(c) && activeTerms.length > 1) continue;
        // Exact alias phrase boost inside title/description
        if (c.length >= 3) {
          const ts = tokenFuzzyMatch(c, titleWords) * 32;
          const ss = tokenFuzzyMatch(c, seasonWords) * 36;
          const ks = tokenFuzzyMatch(c, kwWords) * 24;
          const ds = tokenFuzzyMatch(c, descWords) * 14;
          const tys = tokenFuzzyMatch(c, [typeLower]) * 12;

          const top = Math.max(ts, ss, ks, ds, tys);
          if (top > bestTermScore) {
            bestTermScore = top;
            hitField =
              top === ts ? 'title' : top === ss ? 'season' : top === ks ? 'keyword' : top === ds ? 'story' : 'type';
          }
        } else if (/^\d+$/.test(c)) {
          // Only match bare numbers against episode/season numbers when query is short (e.g. "15", "s 15")
          // or explicitly mentions season/ep — avoids false hits like "iphone 15 pro max" -> Season 15.
          const allowBareSeasonNum =
            parsed.season !== undefined ||
            parsed.episode !== undefined ||
            activeTerms.length <= 2;
          const isEpisodeSeasonItem = item.type === ContentType.EPISODE && itemSeasonNum !== undefined;
          const ts =
            isEpisodeSeasonItem && !allowBareSeasonNum
              ? 0
              : tokenFuzzyMatch(c, titleWords) * 35;
          const ss = allowBareSeasonNum ? tokenFuzzyMatch(c, seasonWords) * 40 : 0;
          const top = Math.max(ts, ss);
          if (top > bestTermScore) {
            bestTermScore = top;
            hitField = top === ss && ss > 0 ? 'season' : 'title';
          }
        }
      }

      if (bestTermScore > 0) {
        matchedTerms.add(term);
        score += bestTermScore;
        if (hitField === 'story' && matchType === 'Keyword-based') {
          matchType = 'Story-based';
        }
        if (hitField === 'title' && matchedReasonsList.length < 2) {
          matchedReasonsList.push(`Title contains "${term}"`);
        } else if (hitField === 'story' && matchedReasonsList.length < 2) {
          matchedReasonsList.push(`Story mentions "${term}"`);
        } else if (hitField === 'keyword' && matchedReasonsList.length < 2) {
          matchedReasonsList.push(`Keyword match: "${term}"`);
        }
      }
    }

    // Check multi-word alias phrases (e.g., "steel troops", "what-if phone booth")
    for (const term of activeTerms) {
      const expansions = ALIAS_EXPANSIONS[term] || [];
      for (const phrase of expansions) {
        if (phrase.includes(' ')) {
          if (titleLower.includes(phrase)) {
            score += 42;
            matchType = matchType === 'Title-match' ? 'Title-match' : 'Story-based';
          } else if (descLower.includes(phrase) || kwList.some((k) => k.includes(phrase))) {
            score += 24;
          }
        }
      }
    }

    // 7. Coverage multiplier so queries matching ALL terms outrank partial hits
    const nonSeasonTerms = activeTerms.filter(
      (t) =>
        !(parsed.season !== undefined && (t === 'season' || t === String(parsed.season) || t === `s${parsed.season}`)) &&
        !(parsed.episode !== undefined && (t === 'episode' || t === 'ep' || t === String(parsed.episode)))
    );
    if (nonSeasonTerms.length >= 2 && matchedTerms.size > 0) {
      const coverage = matchedTerms.size / nonSeasonTerms.length;
      score *= 0.6 + 0.55 * coverage;
      if (coverage >= 0.75 && matchType === 'Keyword-based') {
        matchType = 'Story-based';
      }
    }

    // 8. Boost catalog items linked by matched episodes (rank-weighted so #1 match wins ties)
    const linkedEntry = episodeBoostMap.get(item.id);
    if (linkedEntry && linkedEntry.ep.confidence >= 65) {
      const { ep: linkedEp, rank } = linkedEntry;
      const rankFactor = rank === 0 ? 1.0 : rank === 1 ? 0.65 : 0.4;
      const verifyBonus =
        linkedEp.verificationStatus === 'verified' ||
        linkedEp.verificationStatus === 'community_verified'
          ? 14
          : 0;
      score += Math.round(linkedEp.confidence * 0.6 * rankFactor) + verifyBonus;
      if (matchType === 'Keyword-based') matchType = 'Scene-based';
      reasons.unshift(
        `Contains/relates to "${linkedEp.title}"${linkedEp.indiaSeason ? ` (${linkedEp.indiaSeason}${linkedEp.indiaEpisode ? ` ${linkedEp.indiaEpisode}` : ''})` : ''}`
      );
    }

    if (reasons.length === 0 && matchedReasonsList.length > 0) {
      reasons.push(...matchedReasonsList);
    } else if (matchedReasonsList.length > 0) {
      reasons.push(...matchedReasonsList.slice(0, 1));
    }

    // Strict noise filter
    if (score >= 24) {
      scoredItems.push({
        item,
        score,
        matchType,
        reasons: Array.from(new Set(reasons)).slice(0, 3),
      });
    }
  }

  // If query specifically asked for a season pack we have (e.g., "Season 15"), ensure it's included even if other terms missed
  if (targetSeasonGuide && !scoredItems.some((s) => s.item.id === targetSeasonGuide.catalogId)) {
    const pack = filteredDataset.find((d) => d.id === targetSeasonGuide.catalogId);
    if (pack) {
      scoredItems.unshift({
        item: pack,
        score: 120,
        matchType: 'Title-match',
        reasons: [`Matches ${targetSeasonGuide.indiaLabel} (${targetSeasonGuide.tvdbYearHint})`],
      });
    }
  }

  scoredItems.sort((a, b) => b.score - a.score);

  const topItems = scoredItems.slice(0, 8);
  const matches = topItems.map((e) => e.item);
  const reasoningMap: Record<string, string[]> = {};
  const matchTypeMap: Record<string, MatchType> = {};
  const relevanceScoreMap: Record<string, number> = {};

  for (const e of topItems) {
    reasoningMap[e.item.id] = e.reasons;
    matchTypeMap[e.item.id] = e.matchType;
    relevanceScoreMap[e.item.id] = Math.min(
      99,
      Math.max(45, Math.round(e.score >= 100 ? 94 + Math.min(5, (e.score - 100) / 20) : 38 + e.score * 0.56))
    );
  }

  // Suggest closest title when no strong match exists
  let didYouMean: string | undefined;
  if (matches.length === 0) {
    let bestSim = 0;
    for (const item of filteredDataset) {
      const cleanTitle = item.title
        .toLowerCase()
        .replace(/^doraemon:\s*/i, '')
        .replace(/^nobita(?:'s| and the| in the| the)?\s*/i, '');
      const d = getLevenshteinDistance(queryLower, cleanTitle);
      const sim = 1 - d / Math.max(queryLower.length, cleanTitle.length);
      if (sim > bestSim && sim >= 0.45) {
        bestSim = sim;
        didYouMean = item.title;
      }
    }
  }

  return {
    matches,
    episodeMatches,
    reasoningMap,
    matchTypeMap,
    relevanceScoreMap,
    didYouMean,
    isLowConfidence: matches.length === 0 || (relevanceScoreMap[matches[0].id] || 0) < 62,
    parsedQuery: {
      season: parsed.season,
      episode: parsed.episode,
      year: parsed.year,
      normalizedTerms: parsed.terms,
    },
  };
}

export function buildAiSearchPrompt(
  query: string,
  filteredDataset: ContentItem[],
  contentType?: ContentType | 'All',
  localHints?: SearchResult
): string {
  const parsed = parseSearchQuery(query);
  const catalogLines = filteredDataset
    .map(
      (d) =>
        `ID:${d.id} | Type:${d.type} | Title:${d.title}${d.season ? ` | Season:${d.season}` : ''} | Lang:${d.language} | Keywords:${(d.keywords || []).join(', ')} | Desc:${d.description}`
    )
    .join('\n');

  const seasonGuideLines = SEASON_PACK_GUIDE.map(
    (s) => `- ${s.indiaLabel} -> CatalogID:${s.catalogId} (${s.tvdbYearHint})`
  ).join('\n');

  const hintText =
    localHints?.episodeMatches && localHints.episodeMatches.length > 0
      ? `\nVERIFIED EPISODE HINTS:\n${localHints.episodeMatches
          .map(
            (e) =>
              `- ${e.title} | Era:${e.seriesEra} | India:${e.indiaSeason || 'N/A'} ${e.indiaEpisode || ''} | Japan:${e.japanRef || 'N/A'} | CatalogID:${e.matchedCatalogId || 'N/A'}`
          )
          .join('\n')}\n`
      : '';

  return `You are DET Finder's expert Doraemon search engine for Tamil fans (Hungama TV / Disney Channel India / JioHotstar + Japanese 1979/2005 series).

USER QUERY: "${query}"
FILTER CATEGORY: "${contentType || 'All'}"
PARSED SIGNALS: season=${parsed.season ?? 'none'}, episode=${parsed.episode ?? 'none'}, year=${parsed.year ?? 'none'}

YOUR TWO JOBS:
1. Rank the BEST matching items from the CATALOG below (up to 6 items).
   - Understand English, Tamil-transliterated (Tanglish, e.g., "padam"=movie, "paati"=grandma, "kalyanam"=wedding, "eli"=mouse, "parakkura"=flying, "mandhiram"=magic, "kadal"=ocean, "kannaadi"=mirror, "poy"=lies), typos, character names, and gadgets.
   - Return ONLY genuinely relevant items with relevanceScore >= 50. NEVER pad with random unrelated items. If nothing fits, return an empty "results" array.
   - If user asks for a specific season (e.g. Season 14), prioritize ONLY that season pack, NOT other seasons.
   - Order "results" from BEST match to least relevant.
   - Valid matchType values: "Title-match", "Story-based", "Event-based", "Scene-based", "Keyword-based".

2. Identify the MOST LIKELY Doraemon TV episode(s) and season(s) matching the user's scene, gadget, or story query (up to 3 items in "episodeMatches").
   - Provide BOTH:
     * japanRef: Japanese series era (1979 or 2005), approximate episode/year if you genuinely know it.
     * indiaSeason: India/Tamil TV season (Hungama/Disney/JioHotstar, e.g. "Season 1", "Season 14"–"Season 19") if reasonably known; omit or leave empty string if unsure.
     * indiaEpisode: Only include if you are genuinely confident in the exact episode number; otherwise leave empty string "". NEVER fabricate random numbers!
   - Include honest "confidence" (0-90):
     * 80-90: Iconic, unmistakable episode/gadget/scene you clearly know.
     * 65-79: Strong match on plot/gadget, but exact season/episode may vary between 1979/2005 remakes or Indian TV blocks.
     * 50-64: Tentative guess — be transparent in "note".
   - If the query is clearly ONLY a theatrical movie title (e.g. "Steel Troops"), you may return an empty "episodeMatches" array.
   - Map "matchedCatalogId" to the best Tamil season pack or movie ID from the SEASON GUIDE or CATALOG when appropriate.

SEASON PACK GUIDE (Tamil Episode Collections):
${seasonGuideLines}
${hintText}
CATALOG:
${catalogLines}

Return STRICT JSON ONLY:
{
  "results": [
    {
      "itemId": "exact ID from CATALOG",
      "matchType": "Title-match | Story-based | Event-based | Scene-based | Keyword-based",
      "relevanceScore": 0-100,
      "reasoning": ["short clear reason"]
    }
  ],
  "episodeMatches": [
    {
      "title": "Official English episode/segment title",
      "seriesEra": "1979 | 2005 | Special | Movie | Unknown",
      "indiaSeason": "e.g. Season 18 or empty string",
      "indiaEpisode": "e.g. Episode 1 or empty string",
      "japanRef": "e.g. 1979 Series • Episode 3 or 2005 Series (2018)",
      "gadgets": ["gadget name"],
      "summary": "1-2 sentence plot matching the user's description",
      "confidence": 0-90,
      "matchedCatalogId": "exact ID from CATALOG or empty string",
      "note": "Brief honest caveat if remade or numbering differs across TV/JioHotstar"
    }
  ]
}`;
}

export function sortSearchResultMatches(result: SearchResult): ContentItem[] {
  const priority: Record<string, number> = {
    'Title-match': 1,
    'Story-based': 2,
    'Event-based': 3,
    'Scene-based': 4,
    'Keyword-based': 5,
  };
  return [...(result.matches || [])].sort((a, b) => {
    const scoreA = result.relevanceScoreMap?.[a.id] || 0;
    const scoreB = result.relevanceScoreMap?.[b.id] || 0;
    if (Math.abs(scoreB - scoreA) >= 5) return scoreB - scoreA;
    const pA = priority[result.matchTypeMap?.[a.id] || ''] || 99;
    const pB = priority[result.matchTypeMap?.[b.id] || ''] || 99;
    if (pA !== pB) return pA - pB;
    return scoreB - scoreA;
  });
}

export function mergeHybridResults(
  localResult: SearchResult,
  aiPayload: { results?: any[]; episodeMatches?: any[] },
  allItems: ContentItem[],
  contentType?: ContentType | 'All'
): SearchResult {
  const allowedItems =
    contentType && contentType !== 'All'
      ? allItems.filter((i) => i.type === contentType)
      : allItems;
  const itemById = new Map<string, ContentItem>(allowedItems.map((i) => [i.id, i]));
  const allItemById = new Map<string, ContentItem>(allItems.map((i) => [i.id, i]));

  const reasoningMap: Record<string, string[]> = { ...(localResult.reasoningMap || {}) };
  const matchTypeMap: Record<string, MatchType> = { ...(localResult.matchTypeMap || {}) };
  const relevanceScoreMap: Record<string, number> = { ...(localResult.relevanceScoreMap || {}) };

  const orderedIds: string[] = [];
  const seenIds = new Set<string>();

  // 1. Add AI-ranked catalog hits (strictly validated & ordered!)
  const aiResults = Array.isArray(aiPayload?.results) ? aiPayload.results : [];
  for (const r of aiResults) {
    const id = String(r?.itemId || '').trim();
    const score = Number(r?.relevanceScore || 0);
    if (!id || !itemById.has(id) || seenIds.has(id) || score < 48) continue;

    seenIds.add(id);
    orderedIds.push(id);

    const localScore = localResult.relevanceScoreMap?.[id] || 0;
    // Blend AI score with exact local match signal for stability
    const blended = localScore >= 90 ? Math.max(score, localScore) : Math.round(score * 0.78 + localScore * 0.22);
    relevanceScoreMap[id] = Math.min(99, Math.max(48, blended));

    matchTypeMap[id] =
      localResult.matchTypeMap?.[id] === 'Title-match' && localScore >= 90
        ? 'Title-match'
        : normalizeMatchType(r?.matchType);

    if (Array.isArray(r?.reasoning) && r.reasoning.length > 0) {
      reasoningMap[id] = r.reasoning.slice(0, 3).map(String);
    }
  }

  // 2. Preserve high-confidence exact local matches (e.g., exact Season 14 or exact Title hit) that AI may have missed
  for (const item of localResult.matches) {
    if (seenIds.has(item.id)) continue;
    const localScore = localResult.relevanceScoreMap?.[item.id] || 0;
    const isStrongLocal = localScore >= 78 || orderedIds.length === 0;
    if (isStrongLocal && itemById.has(item.id)) {
      seenIds.add(item.id);
      orderedIds.push(item.id);
    }
  }

  // 3. Merge episodeMatches: verified_index FIRST, then non-duplicate AI estimates (honestly capped)
  const mergedEpisodes: EpisodeMatch[] = [];
  const seenEpTitles = new Set<string>();

  for (const ep of localResult.episodeMatches || []) {
    const key = ep.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!key || seenEpTitles.has(key)) continue;
    seenEpTitles.add(key);
    mergedEpisodes.push(ep);
  }

  const aiEpisodes = Array.isArray(aiPayload?.episodeMatches) ? aiPayload.episodeMatches : [];
  for (const rawEp of aiEpisodes) {
    const title = String(rawEp?.title || '').trim();
    if (!title) continue;
    const key = title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seenEpTitles.has(key)) continue;

    // Avoid near-duplicate episode titles
    const isDup = Array.from(seenEpTitles).some(
      (existing) => existing.includes(key) || key.includes(existing)
    );
    if (isDup) continue;

    const rawConf = Number(rawEp?.confidence || 0);
    if (rawConf < 50) continue;

    const eraRaw = String(rawEp?.seriesEra || 'Unknown');
    const validEra: EpisodeMatch['seriesEra'] =
      eraRaw === '1979' || eraRaw === '2005' || eraRaw === 'Special' || eraRaw === 'Movie'
        ? eraRaw
        : 'Unknown';

    const rawCatalogId = String(rawEp?.matchedCatalogId || '').trim();
    const matchedCatalogId = rawCatalogId && allItemById.has(rawCatalogId) ? rawCatalogId : undefined;

    seenEpTitles.add(key);
    mergedEpisodes.push({
      title,
      seriesEra: validEra,
      indiaSeason: rawEp?.indiaSeason ? String(rawEp.indiaSeason).trim() || undefined : undefined,
      indiaEpisode: rawEp?.indiaEpisode ? String(rawEp.indiaEpisode).trim() || undefined : undefined,
      indiaMappingStatus: rawEp?.indiaEpisode ? 'unverified' : 'unverified',
      japanRef: rawEp?.japanRef ? String(rawEp.japanRef).trim() || undefined : undefined,
      gadgets: Array.isArray(rawEp?.gadgets) ? rawEp.gadgets.slice(0, 4).map(String).filter(Boolean) : undefined,
      summary: String(rawEp?.summary || '').trim(),
      // Cap unverified AI estimates honestly at 88%
      confidence: Math.min(88, Math.max(50, Math.round(rawConf))),
      source: 'ai_estimate',
      verificationStatus: 'ai_estimate',
      matchedCatalogId,
      note: rawEp?.note ? String(rawEp.note).trim() || undefined : undefined,
    });
  }

  // Sort merged episodes by confidence (verified/community gets +6 tiebreak)
  mergedEpisodes.sort((a, b) => {
    const scoreA = a.confidence + (a.source !== 'ai_estimate' ? 6 : 0);
    const scoreB = b.confidence + (b.source !== 'ai_estimate' ? 6 : 0);
    return scoreB - scoreA;
  });

  // Ensure exact explicit season request pins the matching season pack at #1
  const seasonNum = localResult.parsedQuery?.season;
  if (seasonNum !== undefined) {
    const guide = SEASON_PACK_GUIDE.find((g) => g.seasonNumber === seasonNum);
    if (guide && itemById.has(guide.catalogId)) {
      if (!seenIds.has(guide.catalogId)) {
        orderedIds.unshift(guide.catalogId);
      } else {
        const idx = orderedIds.indexOf(guide.catalogId);
        if (idx > 0) {
          orderedIds.splice(idx, 1);
          orderedIds.unshift(guide.catalogId);
        }
      }
      relevanceScoreMap[guide.catalogId] = Math.max(relevanceScoreMap[guide.catalogId] || 0, 98);
      matchTypeMap[guide.catalogId] = 'Title-match';
    }
  }

  const finalMatches = orderedIds
    .map((id) => itemById.get(id)!)
    .filter(Boolean)
    .slice(0, 8);

  const combined: SearchResult = {
    matches: finalMatches,
    episodeMatches: mergedEpisodes.slice(0, 4),
    reasoningMap,
    matchTypeMap,
    relevanceScoreMap,
    didYouMean: finalMatches.length === 0 ? localResult.didYouMean : undefined,
    isLowConfidence:
      finalMatches.length === 0 ||
      (relevanceScoreMap[finalMatches[0].id] || 0) < 62,
    parsedQuery: localResult.parsedQuery,
  };

  combined.matches = sortSearchResultMatches(combined);
  return combined;
}
