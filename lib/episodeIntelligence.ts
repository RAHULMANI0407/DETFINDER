import { CURATED_EPISODE_OVERRIDES, CURATED_EXTRA_SEGMENTS } from '../data/episodeOverrides';
import {
  EpisodeMatch,
  EpisodeOverride,
  EpisodeSegment,
  EpisodeVerificationStatus,
} from '../types';

// Dynamic lazy-loaded chunk for the 1,114-segment Wikipedia DB (reduces initial bundle!)
let lazyRawSegments: EpisodeSegment[] | null = null;
let loadPromise: Promise<EpisodeSegment[]> | null = null;

export const EXPECTED_TOTAL_SEGMENTS = 1114 + CURATED_EXTRA_SEGMENTS.length;

export function isEpisodeDatabaseLoaded(): boolean {
  return lazyRawSegments !== null;
}

export function ensureEpisodeDatabaseLoaded(): Promise<EpisodeSegment[]> {
  if (lazyRawSegments) return Promise.resolve(lazyRawSegments);
  if (!loadPromise) {
    loadPromise = import('../data/episodeSegments.json')
      .then((mod) => {
        const data = (mod.default || mod) as EpisodeSegment[];
        lazyRawSegments = Array.isArray(data) ? data : [];
        // Force doc cache rebuild once full dataset arrives
        cachedIndexKey = '';
        cachedDocs = [];
        return lazyRawSegments;
      })
      .catch((err) => {
        console.warn('Lazy episode DB load failed, using curated segments only:', err);
        lazyRawSegments = [];
        return lazyRawSegments;
      });
  }
  return loadPromise;
}

/**
 * Tamil (Unicode + Tanglish), Hindi (Devanagari + Hinglish), Japanese Romaji
 * -> Canonical English concept expansion for cross-language search.
 */
export const MULTILINGUAL_ALIASES: Record<string, string[]> = {
  // Tamil Unicode
  'ரொட்டி': ['bread', 'memory bread'],
  'நினைவாற்றல்': ['memory', 'memory bread'],
  'பரீட்சை': ['test', 'exam', 'memory bread'],
  'தேர்வு': ['test', 'exam'],
  'டைனோசர்': ['dinosaur'],
  'பாட்டி': ['grandma', 'grandmother'],
  'திருமணம்': ['wedding', 'marriage'],
  'கல்யாணம்': ['wedding', 'marriage'],
  'பட்டாசு': ['fireworks'],
  'வளர்க்கும்': ['grow', 'growing', 'fireworks'],
  'பிரிக்கும்': ['dividing', 'split'],
  'கேட்ஜெட்': ['gadget'],
  'சுத்தியல்': ['hammer', 'dividing hammer'],
  'சர்வாதிகாரி': ['dictator', 'dictator switch'],
  'சுவிட்ச்': ['switch'],
  'சிவப்பு': ['red'],
  'காலணி': ['shoe', 'shoes'],
  'மீன்': ['fish', 'fishing'],
  'குளம்': ['pond'],
  'பிஸ்கட்': ['biscuit', 'biscuits'],
  'உருமாறும்': ['transformation'],
  'மிக்சர்': ['mixer', 'ultra mixer'],
  'தும்மல்': ['sneeze', 'sneeze busters'],
  'சிப்பி': ['clam'],
  'எலி': ['mouse', 'rat'],
  'காது': ['ears'],
  'பிறப்பு': ['birth'],
  'பொய்': ['lies', 'lies 800'],
  'கண்ணாடி': ['mirror'],
  'ரோபோ': ['robot'],
  'மந்திரம்': ['magic'],
  'கடல்': ['ocean', 'sea', 'underwater'],
  'பூனை': ['cat'],
  'நாய்': ['dog'],
  'நேரம்': ['time', 'time machine'],
  'கனவு': ['dream'],
  'நகரம்': ['town', 'city'],
  'சிரிப்பு': ['funny', 'laugh'],
  'காமெடி': ['funny', 'comedy'],
  // Hindi Devanagari
  'ब्रेड': ['bread', 'memory bread'],
  'याददाश्त': ['memory', 'memory bread'],
  'परीक्षा': ['test', 'exam', 'memory bread'],
  'डायनासोर': ['dinosaur'],
  'दादी': ['grandma', 'grandmother'],
  'शादी': ['wedding', 'marriage'],
  'पटाखे': ['fireworks'],
  'उगाने': ['grow', 'growing', 'fireworks'],
  'बांटने': ['dividing', 'split'],
  'गैजेट': ['gadget'],
  'हथौड़ा': ['hammer', 'dividing hammer'],
  'तानाशाह': ['dictator', 'dictator switch'],
  'स्विच': ['switch'],
  'लाल': ['red'],
  'जूते': ['shoes', 'shoe'],
  'जूतों': ['shoes', 'shoe'],
  'मछली': ['fish', 'fishing'],
  'तालाब': ['pond'],
  'बिस्किट': ['biscuit', 'biscuits'],
  'मिक्सर': ['mixer', 'ultra mixer'],
  'छींक': ['sneeze', 'sneeze busters'],
  'चूहा': ['mouse', 'rat'],
  'कान': ['ears'],
  'जन्म': ['birth'],
  'झूठ': ['lies', 'lies 800'],
  'दर्पण': ['mirror'],
  'रोबोट': ['robot'],
  'जादू': ['magic'],
  'समय': ['time', 'time machine'],
  'सपनों': ['dream'],
  'शहर': ['town', 'city'],
  'अलविदा': ['goodbye', 'farewell'],
  'वापस': ['back', 'comes back'],
  'खो': ['lost'],
  'गायब': ['lost', 'disappear'],
  'मां': ['mom', 'mother'],
  'अंतरिक्ष': ['space'],
  'स्कूल': ['school'],
  'होमवर्क': ['homework'],
  // Hinglish
  'dadi': ['grandma', 'grandmother', 'memories'],
  'daadi': ['grandma', 'grandmother'],
  'nani': ['grandma', 'grandmother'],
  'shadi': ['wedding', 'marriage'],
  'shaadi': ['wedding', 'marriage'],
  'patakhe': ['fireworks'],
  'hathoda': ['hammer', 'dividing hammer'],
  'tanashah': ['dictator', 'dictator switch'],
  'laal': ['red'],
  'joota': ['shoe', 'shoes'],
  'joote': ['shoes', 'shoe'],
  'jooton': ['shoes', 'shoe'],
  'machli': ['fish', 'fishing'],
  'machhli': ['fish', 'fishing'],
  'talaab': ['pond'],
  'yaadasht': ['memory', 'memory bread'],
  'pariksha': ['test', 'exam'],
  'chuha': ['mouse', 'rat'],
  'kaan': ['ears'],
  'jhooth': ['lies', 'lies 800'],
  'jhoot': ['lies', 'lies 800'],
  'alvida': ['goodbye', 'farewell'],
  'neela': ['blue'],
  'neeli': ['blue'],
  'darpan': ['mirror'],
  'aaina': ['mirror'],
  'jadu': ['magic'],
  'jaadu': ['magic'],
  'billi': ['cat'],
  'kutta': ['dog'],
  'padhai': ['study', 'test', 'exam'],
  'sapna': ['dream'],
  'sapno': ['dream'],
  'chhink': ['sneeze'],
  // Tanglish extras
  'meen': ['fish', 'fishing'],
  'kulam': ['pond'],
  'suthiyal': ['hammer', 'dividing hammer'],
  'pattasu': ['fireworks'],
  'thumbal': ['sneeze'],
  'kanavu': ['dream'],
  'sivappu': ['red'],
  'kaalani': ['shoes'],
  'poivai': ['goodbye'],
  'paati': ['grandma', 'grandmother'],
  'paatti': ['grandma', 'grandmother'],
  'kalyanam': ['wedding', 'marriage'],
  'poy': ['lies', 'lies 800'],
  'eli': ['mouse'],
  'kathu': ['ears'],
  'kannaadi': ['mirror'],
  'roti': ['bread', 'memory bread'],
  'padikkura': ['study', 'memory bread'],
};

const STOPWORDS = new Set([
  'the', 'a', 'an', 'in', 'on', 'at', 'of', 'to', 'for', 'with', 'by', 'from',
  'is', 'are', 'was', 'were', 'be', 'and', 'or', 'but', 'it', 'this', 'that',
  'where', 'when', 'what', 'which', 'who', 'how', 'why', 'find', 'search',
  'episode', 'episodes', 'ep', 'season', 'doraemon', 'nobita', 'tamil', 'hindi',
  'english', 'dub', 'dubbed', 'full', 'watch', 'link', 'show', 'story', 'scene',
  'ka', 'ki', 'ke', 'wala', 'wali', 'me', 'mein', 'se', 'padam', 'movie',
  // Common Tamil & Hindi filler / question words
  'எபிசோட்', 'கதை', 'காட்சி', 'ஒரு', 'எந்த', 'என்ன', 'அந்த', 'இந்த', 'படம்', 'கேட்ஜெட்',
  'एपिसोड', 'कहानी', 'सीन', 'को', 'ने', 'है', 'था', 'थे', 'जाना', 'मिलने', 'वापस', 'गैजेट',
]);

function tokenizeMultilingual(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\u0B80-\u0BFF\u0900-\u097F\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
}

interface IndexedDoc {
  seg: EpisodeSegment;
  verificationStatus: EpisodeVerificationStatus;
  overrideNote?: string;
  enLower: string;
  hayLower: string;
  titleTokens: Set<string>;
  multiTitleTokens: Set<string>;
  gadgetTokens: Set<string>;
  bodyTokens: Set<string>;
}

let cachedIndexKey = '';
let cachedDocs: IndexedDoc[] = [];

function buildDocs(liveOverrides: Record<string, EpisodeOverride> = {}): IndexedDoc[] {
  const loadedFlag = lazyRawSegments ? `L${lazyRawSegments.length}` : 'L0';
  const overrideSig = Object.keys(liveOverrides)
    .sort()
    .map((k) => `${k}:${liveOverrides[k].tgLink || ''}:${liveOverrides[k].indiaEp || ''}:${liveOverrides[k].status}`)
    .join('|');
  const key = `${loadedFlag}::${overrideSig}`;

  if (cachedDocs.length > 0 && cachedIndexKey === key) {
    return cachedDocs;
  }

  const baseList: EpisodeSegment[] = [
    ...CURATED_EXTRA_SEGMENTS,
    ...(lazyRawSegments || []),
  ];

  const mergedOverrides: Record<string, EpisodeOverride> = {
    ...CURATED_EPISODE_OVERRIDES,
    ...liveOverrides,
  };

  const docs: IndexedDoc[] = [];
  const seenIds = new Set<string>();

  for (const rawSeg of baseList) {
    if (seenIds.has(rawSeg.id)) continue;
    seenIds.add(rawSeg.id);

    const ov = mergedOverrides[rawSeg.id];
    const seg: EpisodeSegment = ov
      ? {
          ...rawSeg,
          en: ov.en || rawSeg.en,
          ta: ov.ta || rawSeg.ta,
          hi: ov.hi || rawSeg.hi,
          alt: Array.from(new Set([...(rawSeg.alt || []), ...(ov.alt || [])])),
          indiaSeason: ov.indiaSeason || rawSeg.indiaSeason,
          indiaEp: ov.indiaEp || rawSeg.indiaEp,
          indiaStatus: ov.indiaStatus || rawSeg.indiaStatus,
          gadgets: ov.gadgets
            ? Array.from(new Set([...(rawSeg.gadgets || []), ...ov.gadgets]))
            : rawSeg.gadgets,
          summary: ov.summary || rawSeg.summary,
          catalogId: ov.catalogId || rawSeg.catalogId,
          tgLink: ov.tgLink || rawSeg.tgLink,
          tgMsgId: ov.tgMsgId || rawSeg.tgMsgId,
        }
      : rawSeg;

    const verificationStatus: EpisodeVerificationStatus =
      ov?.status === 'community_verified'
        ? 'community_verified'
        : ov?.status === 'verified' || seg.source === 'curated' || seg.indiaStatus === 'verified'
          ? 'verified'
          : seg.indiaStatus === 'year_mapped'
            ? 'year_mapped'
            : 'verified';

    const enLower = (seg.en || '').toLowerCase();
    const altText = (seg.alt || []).join(' ');
    const multiText = [seg.ta || '', seg.hi || '', seg.jp || '', seg.rm || '', altText].join(' ');
    const gadgetText = (seg.gadgets || []).join(' ');
    const bodyText = [seg.summary || '', (seg.chars || []).join(' '), seg.indiaSeason || '', seg.indiaEp || ''].join(' ');

    docs.push({
      seg,
      verificationStatus,
      overrideNote: ov?.note,
      enLower,
      hayLower: `${enLower} ${multiText.toLowerCase()} ${gadgetText.toLowerCase()} ${bodyText.toLowerCase()}`,
      titleTokens: new Set(tokenizeMultilingual(`${seg.en} ${altText} ${seg.rm || ''}`)),
      multiTitleTokens: new Set(tokenizeMultilingual(multiText)),
      gadgetTokens: new Set(tokenizeMultilingual(gadgetText)),
      bodyTokens: new Set(tokenizeMultilingual(bodyText)),
    });
  }

  for (const [id, ov] of Object.entries(liveOverrides)) {
    if (seenIds.has(id) || !ov.en) continue;
    const seg: EpisodeSegment = {
      id,
      series: '2005',
      jpEp: 0,
      year: 0,
      airDate: '',
      en: ov.en,
      ta: ov.ta,
      hi: ov.hi,
      alt: ov.alt,
      summary: ov.summary,
      gadgets: ov.gadgets,
      indiaSeason: ov.indiaSeason,
      indiaEp: ov.indiaEp,
      indiaStatus: ov.indiaStatus || 'verified',
      catalogId: ov.catalogId,
      tgLink: ov.tgLink,
      tgMsgId: ov.tgMsgId,
      source: 'community',
    };
    docs.push({
      seg,
      verificationStatus: ov.status,
      overrideNote: ov.note,
      enLower: seg.en.toLowerCase(),
      hayLower: `${seg.en} ${seg.ta || ''} ${seg.hi || ''} ${seg.summary || ''}`.toLowerCase(),
      titleTokens: new Set(tokenizeMultilingual(`${seg.en} ${(seg.alt || []).join(' ')}`)),
      multiTitleTokens: new Set(tokenizeMultilingual(`${seg.ta || ''} ${seg.hi || ''}`)),
      gadgetTokens: new Set(tokenizeMultilingual((seg.gadgets || []).join(' '))),
      bodyTokens: new Set(tokenizeMultilingual(seg.summary || '')),
    });
  }

  cachedIndexKey = key;
  cachedDocs = docs;
  return docs;
}

export function getEpisodeIntelligenceStats(liveOverrides: Record<string, EpisodeOverride> = {}) {
  const docs = buildDocs(liveOverrides);
  const segs = docs.map((d) => d.seg);
  return {
    loaded: isEpisodeDatabaseLoaded(),
    total: segs.length,
    series1979: segs.filter((s) => s.series === '1979').length,
    series2005: segs.filter((s) => s.series === '2005').length,
    verifiedIndia: segs.filter((s) => s.indiaStatus === 'verified').length,
    yearMapped: segs.filter((s) => s.indiaStatus === 'year_mapped').length,
    withTamil: segs.filter((s) => Boolean(s.ta)).length,
    withHindi: segs.filter((s) => Boolean(s.hi)).length,
    withGadgets: segs.filter((s) => (s.gadgets?.length || 0) > 0).length,
    withCrossRefs: segs.filter((s) => (s.crossRefs?.length || 0) > 0).length,
    withTelegram: segs.filter((s) => Boolean(s.tgLink)).length,
  };
}

export interface EpisodeSearchOptions {
  season?: number;
  episode?: number;
  year?: number;
  series?: '1979' | '2005';
  limit?: number;
  liveOverrides?: Record<string, EpisodeOverride>;
}

export function searchEpisodeDatabase(
  rawQuery: string,
  options: EpisodeSearchOptions = {}
): EpisodeMatch[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const docs = buildDocs(options.liveOverrides || {});
  const rawTokens = tokenizeMultilingual(trimmed);
  const informative = rawTokens.filter((t) => !STOPWORDS.has(t));
  const queryTerms = informative.length > 0 ? informative : rawTokens;
  const queryLower = trimmed.toLowerCase();

  const want1979 = /\b1979\b/.test(queryLower) || options.series === '1979';
  const want2005 = /\b2005\b/.test(queryLower) || options.series === '2005';

  const expandedGroups = queryTerms.map((term) => {
    const group = new Set<string>([term]);
    const alias = MULTILINGUAL_ALIASES[term];
    if (alias) {
      for (const phrase of alias) {
        for (const w of tokenizeMultilingual(phrase)) {
          group.add(w);
        }
      }
    }
    return { raw: term, expanded: Array.from(group) };
  });

  const wantsJpSeriesEp = (want1979 || want2005) && options.episode !== undefined;

  if (
    queryTerms.length === 0 &&
    options.season === undefined &&
    options.episode === undefined
  ) {
    return [];
  }

  const scored: { doc: IndexedDoc; score: number }[] = [];

  for (const doc of docs) {
    const { seg } = doc;
    let score = 0;
    let matchedGroups = 0;

    if (wantsJpSeriesEp) {
      if (
        ((want1979 && seg.series === '1979') || (want2005 && seg.series === '2005')) &&
        seg.jpEp === options.episode
      ) {
        score += 120;
        matchedGroups = expandedGroups.length;
      }
    } else if (options.episode !== undefined && options.season === undefined && seg.jpEp === options.episode) {
      score += 22;
      if (seg.series === '1979') score += 8;
    }

    if (options.season !== undefined && seg.indiaSeason) {
      const sNum = parseInt(seg.indiaSeason.match(/\d+/)?.[0] || '-1', 10);
      if (sNum === options.season) {
        score += seg.indiaStatus === 'verified' ? 48 : 26;
        if (options.episode !== undefined && seg.indiaEp) {
          const eNum = parseInt(seg.indiaEp.match(/\d+/)?.[0] || '-1', 10);
          if (eNum === options.episode) {
            score += 80;
          }
        }
      }
    }

    if (queryLower.length >= 4) {
      if (doc.enLower === queryLower) {
        score += 110;
        matchedGroups = expandedGroups.length;
      } else if (doc.enLower.includes(queryLower)) {
        score += 65;
      } else if (doc.hayLower.includes(queryLower)) {
        score += 48;
      }
    }

    for (const grp of expandedGroups) {
      if (
        options.season !== undefined &&
        (grp.raw === String(options.season) || grp.raw === `s${options.season}`)
      ) {
        continue;
      }
      if (
        options.episode !== undefined &&
        (grp.raw === String(options.episode) || grp.raw === `e${options.episode}` || grp.raw === `ep${options.episode}`)
      ) {
        continue;
      }
      if (/^\d+$/.test(grp.raw) && options.season === undefined && options.episode === undefined && expandedGroups.length > 2) {
        continue;
      }

      let best = 0;
      for (const t of grp.expanded) {
        if (t.length < 2) continue;
        if (doc.titleTokens.has(t)) best = Math.max(best, 32);
        else if (doc.multiTitleTokens.has(t)) best = Math.max(best, 30);
        else if (doc.gadgetTokens.has(t)) best = Math.max(best, 28);
        else if (doc.bodyTokens.has(t)) best = Math.max(best, 16);
        else if (t.length >= 5) {
          for (const dt of doc.titleTokens) {
            if (dt.length >= 5 && (dt.startsWith(t) || t.startsWith(dt))) {
              best = Math.max(best, 20);
              break;
            }
          }
        }
      }
      if (best > 0) {
        matchedGroups++;
        score += best;
      }
    }

    const nonMetaCount = expandedGroups.filter(
      (g) =>
        !(options.season !== undefined && (g.raw === String(options.season) || g.raw === `s${options.season}`)) &&
        !(options.episode !== undefined && (g.raw === String(options.episode) || g.raw === `e${options.episode}` || g.raw === `ep${options.episode}`))
    ).length;

    if (nonMetaCount >= 2 && matchedGroups > 0) {
      const cov = matchedGroups / nonMetaCount;
      score *= 0.55 + 0.65 * cov;
    }

    if (score >= 30) {
      if (doc.verificationStatus === 'verified') score += 8;
      if (doc.verificationStatus === 'community_verified') score += 10;
      if (seg.ta || seg.hi) score += 4;
      if (seg.summary) score += 3;
      if (seg.crossRefs?.length) score += 2;
      if (want1979 && seg.series === '1979') score += 15;
      if (want2005 && seg.series === '2005') score += 15;

      scored.push({ doc, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const results: EpisodeMatch[] = [];
  const seenTitles = new Set<string>();
  const limit = options.limit || 4;

  for (const { doc, score } of scored) {
    const titleKey = doc.enLower.replace(/[^a-z0-9\u0B80-\u0BFF\u0900-\u097F]/g, '');
    if (seenTitles.has(titleKey)) continue;
    seenTitles.add(titleKey);

    const { seg } = doc;
    const jpRefParts = [
      `${seg.series} Series`,
      seg.jpEp > 0 ? `Ep ${seg.jpEp}${seg.jpSeg ? `.${seg.jpSeg}` : ''}` : '',
      seg.airDate ? `(${seg.airDate})` : seg.year > 0 ? `(${seg.year})` : '',
    ].filter(Boolean);

    const confidence = Math.min(97, Math.max(55, Math.round(48 + score * 0.42)));

    // Make year-based estimate caveats unmistakable!
    let note = doc.overrideNote;
    if (!note) {
      if (seg.indiaStatus === 'year_mapped' && seg.indiaSeason) {
        note = `Year-based estimate only: ${seg.indiaSeason} is inferred from Japanese air year (${seg.year}), NOT a verified Hungama/Disney TV season mapping.`;
      } else if (seg.crossRefs && seg.crossRefs.length > 0) {
        note = `Also cross-referenced with ${seg.crossRefs.map((c) => c.label).join(', ')}.`;
      }
    }

    results.push({
      id: seg.id,
      title: seg.en,
      taTitle: seg.ta,
      hiTitle: seg.hi,
      jpTitle: seg.jp,
      jpRomaji: seg.rm,
      airDate: seg.airDate || undefined,
      altTitles: seg.alt,
      seriesEra: seg.source === 'curated' && seg.jpEp === 0 && !seg.indiaEp ? 'Special' : seg.series,
      indiaSeason: seg.indiaSeason,
      indiaEpisode: seg.indiaEp,
      indiaMappingStatus: seg.indiaStatus || 'unverified',
      japanRef: jpRefParts.join(' • '),
      gadgets: seg.gadgets,
      summary:
        seg.summary ||
        `Original Japanese title: ${seg.jp || seg.en}${seg.rm ? ` (${seg.rm})` : ''}.`,
      confidence,
      source:
        doc.verificationStatus === 'community_verified'
          ? 'community_verified'
          : 'verified_index',
      verificationStatus: doc.verificationStatus,
      matchedCatalogId: seg.catalogId,
      telegramLink: seg.tgLink,
      crossRefs: seg.crossRefs,
      note,
    });

    if (results.length >= limit) break;
  }

  return results;
}

export function getAllMergedSegments(
  liveOverrides: Record<string, EpisodeOverride> = {}
): EpisodeSegment[] {
  return buildDocs(liveOverrides).map((d) => d.seg);
}

export function getEpisodeById(
  id: string,
  liveOverrides: Record<string, EpisodeOverride> = {}
): EpisodeSegment | undefined {
  const docs = buildDocs(liveOverrides);
  return docs.find((d) => d.seg.id === id)?.seg;
}
