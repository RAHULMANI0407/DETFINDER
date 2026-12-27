import { EpisodeMatch, EpisodeOverride, EpisodeSegment } from '../types';
import { getAllMergedSegments } from './episodeIntelligence';

export type EmotionKey =
  | 'funny'
  | 'emotional'
  | 'adventure'
  | 'friendship'
  | 'school-life'
  | 'nostalgic';

export interface EmotionDefinition {
  key: EmotionKey;
  label: string;
  taLabel: string;
  hiLabel: string;
  icon: string;
  description: string;
  colorClass: string;
  activeClass: string;
  keywords: RegExp;
}

export const EMOTION_OPTIONS: EmotionDefinition[] = [
  {
    key: 'funny',
    label: 'Funny',
    taLabel: 'சிரிப்பு / காமெடி',
    hiLabel: 'मज़ेदार / कॉमेडी',
    icon: 'fa-face-laugh-squint',
    description: 'Gadget backfires, pranks, Gian stew & comedy chaos',
    colorClass: 'bg-amber-50 text-amber-700 border-amber-200 hover:border-amber-400',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-md',
    keywords: /\b(funny|comedy|laugh|prank|trick|gag|mishap|backfire|stew|sneeze|biscuit|hammer|lie|lies|lazy|jealous|silly|crazy|chaos|nosebubble|stomachache|mess|fool|joke|trouble|run away|switch|swap|copy|invisible|cheat|steal|monster|ghost|scare|eat|hungry|snack|candy|toy|game|dog|cat|rat|mouse|concert|sing)\b/i,
  },
  {
    key: 'emotional',
    label: 'Emotional',
    taLabel: 'உணர்ச்சிகரமானது',
    hiLabel: 'भावुक / इमोशनल',
    icon: 'fa-heart',
    description: 'Heartfelt farewells, grandma, regrets & touching bonds',
    colorClass: 'bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-400',
    activeClass: 'bg-rose-500 text-white border-rose-500 shadow-md',
    keywords: /\b(goodbye|farewell|grandma|grandmother|red shoe|shoes|wedding|bride|cry|tears|heart|emotional|sad|sorry|apologize|regret|alone|lonely|miss|memory|memories|remember|leave|leaves|return|promise|mother|mom|father|dad|kind|love|warm|forever|birth|blue|ears|lost|thank|christmas)\b/i,
  },
  {
    key: 'adventure',
    label: 'Adventure',
    taLabel: 'சாகசம்',
    hiLabel: 'रोमांच / एडवेंचर',
    icon: 'fa-compass',
    description: 'Dinosaurs, space, treasure hunts, magic & battles',
    colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-md',
    keywords: /\b(dinosaur|hunting|hunt|space|planet|star|galaxy|comet|treasure|island|pirate|ship|sea|ocean|desert|sahara|jungle|forest|mountain|cave|battle|sword|musashi|gunfighter|magic|monster|dragon|ghost|time travel|prehistoric|camp|fishing|rocket|fly|sky|cloud|city|land|world|robot|medusa|miniscape|mushroom|snow fight|halloween|festival|locomotive)\b/i,
  },
  {
    key: 'friendship',
    label: 'Friendship',
    taLabel: 'நட்பு',
    hiLabel: 'दोस्ती',
    icon: 'fa-handshake',
    description: 'Nobita, Doraemon, Shizuka, Gian & Suneo sticking together',
    colorClass: 'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400',
    activeClass: 'bg-blue-600 text-white border-blue-600 shadow-md',
    keywords: /\b(friend|friends|friendship|together|help|save|protect|share|promise|team|group|bond|trust|forgive|kind|care|cheer|invite|party|club|birthday|gift|present|capsule|stand by|partner|allies|reunite|welcome|support)\b/i,
  },
  {
    key: 'school-life',
    label: 'School-Life',
    taLabel: 'பள்ளி வாழ்க்கை',
    hiLabel: 'स्कूल लाइफ',
    icon: 'fa-graduation-cap',
    description: 'Tests, homework, Memory Bread, Teacher & class mishaps',
    colorClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:border-indigo-400',
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-md',
    keywords: /\b(school|test|exam|study|homework|teacher|class|classroom|math|zero|grade|score|report card|book|textbook|read|write|memoriz|memory bread|late|tardy|recess|baseball|club|vacation|summer break|library|student|pencil|notebook|drawing|paint|lesson|dekisugi)\b/i,
  },
  {
    key: 'nostalgic',
    label: 'Nostalgic',
    taLabel: 'பழைய நினைவுகள்',
    hiLabel: 'पुरानी यादें',
    icon: 'fa-clock-rotate-left',
    description: 'Classic 1979 gems, origin stories, childhood & time capsules',
    colorClass: 'bg-purple-50 text-purple-700 border-purple-200 hover:border-purple-400',
    activeClass: 'bg-purple-600 text-white border-purple-600 shadow-md',
    keywords: /\b(memories|memory|nostalg|childhood|grandma|grandmother|past|old|classic|first|premiere|birth|origin|time capsule|red shoe|dream town|nobita land|summer break|wedding|goodbye|farewell|future|remember|100 year|year old|days)\b/i,
  },
];

export interface CharacterOption {
  id: string;
  label: string;
  icon: string;
  aliases: RegExp;
}

export const CHARACTER_OPTIONS: CharacterOption[] = [
  { id: 'Nobita', label: 'Nobita', icon: '🤓', aliases: /\b(nobita|noby|nobisuke jr)\b/i },
  { id: 'Doraemon', label: 'Doraemon', icon: '🐱', aliases: /\bdoraemon\b/i },
  { id: 'Shizuka', label: 'Shizuka', icon: '🎀', aliases: /\b(shizuka|sue)\b/i },
  { id: 'Gian', label: 'Gian', icon: '🎤', aliases: /\b(gian|takeshi|goda|big g)\b/i },
  { id: 'Suneo', label: 'Suneo', icon: '🦊', aliases: /\b(suneo|sneech)\b/i },
  { id: 'Dorami', label: 'Dorami', icon: '💛', aliases: /\bdorami\b/i },
  { id: 'Jaiko', label: 'Jaiko', icon: '🎨', aliases: /\bjaiko\b/i },
  { id: 'Grandmother', label: 'Grandma', icon: '👵', aliases: /\b(grandma|grandmother|obaachan)\b/i },
  { id: 'Teacher', label: 'Teacher', icon: '📚', aliases: /\b(teacher|sensei)\b/i },
  { id: 'Dekisugi', label: 'Dekisugi', icon: '⭐', aliases: /\bdekisugi\b/i },
  { id: 'Sewashi', label: 'Sewashi', icon: '🚀', aliases: /\bsewashi\b/i },
];

export const CHARACTER_COMBO_PRESETS: { label: string; chars: string[] }[] = [
  { label: 'Nobita + Doraemon + Shizuka', chars: ['Nobita', 'Doraemon', 'Shizuka'] },
  { label: 'Nobita + Doraemon + Gian', chars: ['Nobita', 'Doraemon', 'Gian'] },
  { label: 'Nobita + Doraemon + Suneo', chars: ['Nobita', 'Doraemon', 'Suneo'] },
  { label: 'All 5 Friends', chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'] },
  { label: 'Gian + Suneo', chars: ['Gian', 'Suneo'] },
  { label: 'Nobita + Grandma', chars: ['Nobita', 'Grandmother'] },
];

export const SCENE_EXAMPLES: { lang: string; label: string; query: string }[] = [
  { lang: 'EN', label: 'English', query: 'Nobita eats bread stamped on textbook pages to pass his test' },
  { lang: 'EN', label: 'English', query: 'Doraemon gives a hammer that splits Nobita into two' },
  { lang: 'EN', label: 'English', query: 'Nobita uses a button to erase bullies and ends up alone' },
  { lang: 'TA', label: 'தமிழ்', query: 'பட்டாசு வளர்க்கும் கேட்ஜெட் எபிசோட்' },
  { lang: 'TA', label: 'தமிழ்', query: 'நினைவாற்றல் ரொட்டி பரீட்சை' },
  { lang: 'HI', label: 'हिन्दी', query: 'दादी से मिलने टाइम मशीन से वापस जाना' },
  { lang: 'HI', label: 'हिन्दी', query: 'लाल जूतों वाली लड़की' },
];

const GADGET_MULTILINGUAL_HINTS: Record<string, string> = {
  'Memory Bread': 'நினைவாற்றல் ரொட்டி • याददाश्त ब्रेड',
  'Time Machine': 'டைம் மெஷின் • टाइम मशीन',
  'Anywhere Door': 'எனிவேர் டோர் • एनीवेयर डोर',
  'Take-copter': 'டேக்-காப்டர் • टेक-कॉप्टर',
  'Dictator Switch': 'சர்வாதிகாரி சுவிட்ச் • तानाशाह स्विच',
  'Dividing Hammer': 'பிரிக்கும் சுத்தியல் • बांटने वाला हथौड़ा',
  'Ultra Mixer': 'அல்ட்ரா மிக்சர் • अल्ट्रा मिक्सर',
  'Sneeze Busters': 'தும்மல் பஸ்டர்ஸ் • छींक बस्टर्स',
  'Clam Pack': 'சிப்பி பேக் • क्लैम पैक',
  'Lies 800': 'பொய் 800 • झूठ 800',
  'What-If Phone Booth': 'வாட்-இஃப் போன் பூத் • व्हाट-इफ फोन बूथ',
  'Small Light': 'ஸ்மால் லைட் • स्मॉल लाइट',
  'Transformation Biscuits': 'உருமாறும் பிஸ்கட் • रूप बदलने वाला बिस्किट',
  'Woodcutter’s Spring': 'மரம் வெட்டி நீரூற்று • लकड़हारे का झरना',
  'Fireworks Growing Kit': 'பட்டாசு வளர்க்கும் கருவி • पटाखे उगाने वाला गैजेट',
};

export interface GadgetEntry {
  name: string;
  count: number;
  hint?: string;
}

function getSegmentText(seg: EpisodeSegment): string {
  return [
    seg.en,
    seg.ta || '',
    seg.hi || '',
    seg.rm || '',
    (seg.alt || []).join(' '),
    seg.summary || '',
    (seg.gadgets || []).join(' '),
  ]
    .join(' ')
    .toLowerCase();
}

export function getSegmentCharacters(seg: EpisodeSegment): Set<string> {
  const result = new Set<string>(seg.chars || []);
  const hay = `${seg.en} ${seg.summary || ''}`;
  for (const opt of CHARACTER_OPTIONS) {
    if (opt.aliases.test(hay)) result.add(opt.id);
  }
  return result;
}

export function getSegmentEmotions(seg: EpisodeSegment): EmotionKey[] {
  const hay = getSegmentText(seg);
  const moods: EmotionKey[] = [];
  const chars = getSegmentCharacters(seg);

  for (const def of EMOTION_OPTIONS) {
    if (def.keywords.test(hay)) {
      moods.push(def.key);
    }
  }

  // Structural boosts
  if (seg.series === '1979' && !moods.includes('nostalgic') && (seg.year <= 1980 || seg.source === 'curated')) {
    moods.push('nostalgic');
  }
  if (
    !moods.includes('friendship') &&
    chars.has('Nobita') &&
    chars.has('Doraemon') &&
    (chars.has('Shizuka') || chars.has('Gian') || chars.has('Suneo'))
  ) {
    moods.push('friendship');
  }

  return moods;
}

export function getGadgetCatalog(
  liveOverrides: Record<string, EpisodeOverride> = {}
): GadgetEntry[] {
  const segs = getAllMergedSegments(liveOverrides);
  const counts = new Map<string, number>();

  for (const seg of segs) {
    if (!seg.gadgets) continue;
    for (const raw of seg.gadgets) {
      const name = raw.trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({
      name,
      count,
      hint: GADGET_MULTILINGUAL_HINTS[name],
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function segmentToEpisodeMatch(seg: EpisodeSegment): EpisodeMatch {
  const isVerified = seg.source === 'curated' || seg.indiaStatus === 'verified';
  const verificationStatus =
    seg.source === 'community'
      ? 'community_verified'
      : isVerified
        ? 'verified'
        : seg.indiaStatus === 'year_mapped'
          ? 'year_mapped'
          : 'verified';

  const jpRefParts = [
    `${seg.series} Series`,
    seg.jpEp > 0 ? `Ep ${seg.jpEp}${seg.jpSeg ? `.${seg.jpSeg}` : ''}` : '',
    seg.airDate ? `(${seg.airDate})` : seg.year > 0 ? `(${seg.year})` : '',
  ].filter(Boolean);

  let note: string | undefined;
  if (seg.indiaStatus === 'year_mapped' && seg.indiaSeason) {
    note = `Year-based estimate only: ${seg.indiaSeason} is inferred from Japanese air year (${seg.year}), NOT a verified Hungama/Disney TV season mapping.`;
  } else if (seg.crossRefs && seg.crossRefs.length > 0) {
    note = `Also cross-referenced with ${seg.crossRefs.map((c) => c.label).join(', ')}.`;
  }

  return {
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
    confidence: isVerified ? 92 : 76,
    source: seg.source === 'community' ? 'community_verified' : 'verified_index',
    verificationStatus,
    matchedCatalogId: seg.catalogId,
    telegramLink: seg.tgLink,
    crossRefs: seg.crossRefs,
    note,
  };
}

export interface ExploreFilter {
  characters?: string[];
  gadget?: string;
  emotion?: EmotionKey | '';
  series?: 'all' | '1979' | '2005';
  onlyVerifiedIndia?: boolean;
  textQuery?: string;
  limit?: number;
}

export function exploreEpisodes(
  filter: ExploreFilter,
  liveOverrides: Record<string, EpisodeOverride> = {}
): { total: number; items: EpisodeMatch[] } {
  const segs = getAllMergedSegments(liveOverrides);
  const requiredChars = filter.characters || [];
  const targetGadget = (filter.gadget || '').trim().toLowerCase();
  const targetEmotion = filter.emotion || '';
  const textQ = (filter.textQuery || '').trim().toLowerCase();

  const matches: { seg: EpisodeSegment; rank: number }[] = [];

  for (const seg of segs) {
    if (filter.series && filter.series !== 'all' && seg.series !== filter.series) continue;
    if (filter.onlyVerifiedIndia && seg.indiaStatus !== 'verified') continue;

    if (requiredChars.length > 0) {
      const charSet = getSegmentCharacters(seg);
      if (!requiredChars.every((c) => charSet.has(c))) continue;
    }

    if (targetGadget) {
      const hasGadget = (seg.gadgets || []).some(
        (g) => g.toLowerCase() === targetGadget || g.toLowerCase().includes(targetGadget)
      );
      if (!hasGadget) continue;
    }

    if (targetEmotion) {
      const moods = getSegmentEmotions(seg);
      if (!moods.includes(targetEmotion)) continue;
    }

    if (textQ) {
      const hay = getSegmentText(seg);
      if (!hay.includes(textQ)) continue;
    }

    // Prioritize verified India + TA/HI enriched + summaries + cross-refs
    let rank = 0;
    if (seg.indiaStatus === 'verified') rank += 40;
    if (seg.source === 'curated') rank += 25;
    if (seg.ta || seg.hi) rank += 15;
    if (seg.summary) rank += 10;
    if (seg.gadgets?.length) rank += 8;
    if (seg.crossRefs?.length) rank += 5;
    if (seg.tgLink) rank += 20;

    matches.push({ seg, rank });
  }

  matches.sort((a, b) => b.rank - a.rank);

  // Deduplicate exact same English title
  const deduped: EpisodeSegment[] = [];
  const seen = new Set<string>();
  for (const m of matches) {
    const key = m.seg.en.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(m.seg);
  }

  const limit = filter.limit || 18;
  return {
    total: deduped.length,
    items: deduped.slice(0, limit).map(segmentToEpisodeMatch),
  };
}
