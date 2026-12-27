import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '../data/episodeSegments.json');

const HEADERS = {
  'User-Agent': 'DETFinderBot/1.0 (https://detfinder.space; episode-intelligence-indexer)',
};

const KNOWN_GADGETS = [
  { name: 'Anywhere Door', re: /\b(?:anywhere door|dokodemo door|dokodemodoa)\b/i },
  { name: 'Take-copter', re: /\b(?:take-?copter|bamboo copter|takokoput)/i },
  { name: 'Time Machine', re: /\b(?:time machine|taimu mashin|taimu masin)\b/i },
  { name: 'Memory Bread', re: /\b(?:memory bread|memorization bread|anki ?pan)\b/i },
  { name: 'What-If Phone Booth', re: /\b(?:what-?if (?:phone )?booth|moshimo ?(?:box|bokkusu))\b/i },
  { name: 'Small Light', re: /\b(?:small light|sumōru raito)\b/i },
  { name: 'Big Light', re: /\b(?:big light|biggu raito)\b/i },
  { name: 'Dictator Switch', re: /\b(?:dictator switch|dokusai suitchi)\b/i },
  { name: 'Translation Konjac', re: /\b(?:translation (?:jelly|konjac|gummy)|hon'?yaku konnyaku)\b/i },
  { name: 'Pass Loop', re: /\b(?:pass loop|tōri nuke fūpu)\b/i },
  { name: 'Air Cannon', re: /\b(?:air cannon|kūki hō)\b/i },
  { name: 'Copying Toast', re: /\b(?:copying toast|kopī)\b/i },
  { name: 'Transformation Biscuits', re: /\b(?:transformation biscuits?|henshin bisuketto)\b/i },
  { name: 'Woodcutter’s Spring', re: /\b(?:woodcutter'?s? spring|kikori no izumi)\b/i },
  { name: 'Time Cloth', re: /\b(?:time cloth|time kerchief|taimu furoshiki)\b/i },
  { name: 'Entry Mirror', re: /\b(?:mirror world|entry mirror|opposite world|hairikomi kagami)\b/i },
  { name: 'Lying Beak', re: /\b(?:lying beak|uso 800|lies 800|uso ?happyaku)\b/i },
  { name: 'Time TV', re: /\b(?:time tv|time television|taimu terebi)\b/i },
  { name: 'Gulliver Tunnel', re: /\b(?:gulliver tunnel|garibā tonneru)\b/i },
  { name: 'Dress-Up Camera', re: /\b(?:dress-?up camera|kisekae kamera)\b/i },
  { name: 'Dividing Hammer', re: /\b(?:dividing hammer|bunshin hanmā)\b/i },
  { name: 'Shrink Ray', re: /\b(?:shrink ray|chijimi)\b/i },
  { name: 'Dream Machine', re: /\b(?:dream machine|yume)\b/i },
  { name: 'Invisible Cape', re: /\b(?:invisible cape|tōmei manto|invisibility)\b/i },
  { name: 'Mood Orchestra', re: /\b(?:mood orchestra|mūdo)\b/i },
  { name: 'Friendship Capsule', re: /\b(?:friendship|yūjō)\b/i },
  { name: 'Substitute Sticker', re: /\b(?:substitute|kawarimi)\b/i },
  { name: 'Gravity Paint', re: /\b(?:gravity paint|jūryoku penki)\b/i },
];

const KNOWN_CHARS = [
  'Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo', 'Dorami', 'Dekisugi',
  'Sewashi', 'Jaiko', 'Teacher', 'Tamako', 'Nobisuke', 'Grandma', 'Grandmother',
];

// TVDB year -> approximate India 2005-HD season mapping (explicitly marked year_mapped, NOT verified Hungama ep#)
const YEAR_TO_TVDB_SEASON = {
  2018: { season: 14, catalogId: 'ep-s14-real' },
  2019: { season: 15, catalogId: 'ep-s15' },
  2020: { season: 16, catalogId: 'ep-s16' },
  2021: { season: 17, catalogId: 'ep-s17' },
  2022: { season: 18, catalogId: 'ep-s18' },
  2023: { season: 19, catalogId: 'ep-s19' },
};

function cleanWikiText(raw = '') {
  return raw
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/>]*\/>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{\{(?:nihongo|lang|translit|efn|noteTag)[^}]*\}\}/gi, (m) => {
      const parts = m.slice(2, -2).split('|').slice(1);
      return parts.find((p) => p && !p.includes('=')) || '';
    })
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/<br\s*\/?>/gi, ' / ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseAirDate(raw = '') {
  const m = raw.match(/(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})/);
  if (m) {
    const [, y, mo, d] = m;
    return {
      year: parseInt(y, 10),
      airDate: `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`,
    };
  }
  const yOnly = raw.match(/\b(19\d{2}|20\d{2})\b/);
  return {
    year: yOnly ? parseInt(yOnly[1], 10) : 0,
    airDate: yOnly ? yOnly[1] : '',
  };
}

function extractTemplates(wikitext) {
  const blocks = [];
  const marker = /\{\{#invoke:Episode list\|list\b/gi;
  let match;
  while ((match = marker.exec(wikitext)) !== null) {
    let depth = 0;
    let i = match.index;
    while (i < wikitext.length) {
      if (wikitext[i] === '{' && wikitext[i + 1] === '{') {
        depth++;
        i += 2;
      } else if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
        depth--;
        i += 2;
        if (depth === 0) {
          blocks.push(wikitext.slice(match.index, i));
          break;
        }
      } else {
        i++;
      }
    }
  }
  return blocks;
}

function parseFields(block) {
  const inner = block.slice(block.indexOf('\n') >= 0 ? block.indexOf('\n') : 0, -2);
  const fields = {};
  const lines = inner.split('\n');
  let currentKey = '';
  for (const line of lines) {
    const m = line.match(/^\s*\|\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (m) {
      currentKey = m[1].trim();
      fields[currentKey] = m[2].trim();
    } else if (currentKey && !line.trim().startsWith('|')) {
      fields[currentKey] += ' ' + line.trim();
    }
  }
  return fields;
}

function detectGadgetsAndChars(en, rm, summary) {
  const hay = `${en} ${rm} ${summary}`;
  const gadgets = [];
  for (const g of KNOWN_GADGETS) {
    if (g.re.test(hay)) gadgets.push(g.name);
  }
  const chars = [];
  for (const c of KNOWN_CHARS) {
    if (new RegExp(`\\b${c}\\b`, 'i').test(hay)) chars.push(c === 'Grandma' ? 'Grandmother' : c);
  }
  return {
    gadgets: gadgets.length ? Array.from(new Set(gadgets)) : undefined,
    chars: chars.length ? Array.from(new Set(chars)) : undefined,
  };
}

function normMatchTitle(s = '') {
  return s
    .toLowerCase()
    .replace(/\b(?:the|a|an|of|to|in|on|is|and|my|your)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

async function fetchSectionList(page) {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=sections&format=json&origin=*`;
  const r = await fetch(url, { headers: HEADERS });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${page}`);
  const j = await r.json();
  return j.parse?.sections || [];
}

async function fetchSectionWikitext(page, sectionIndex) {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&section=${sectionIndex}&format=json&origin=*`;
  const r = await fetch(url, { headers: HEADERS });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${page} sec ${sectionIndex}`);
  const j = await r.json();
  return j.parse?.wikitext?.['*'] || '';
}

async function ingestPage(page, series, yearFilter) {
  const sections = await fetchSectionList(page);
  const yearSections = sections.filter((s) => /^\d{4}$/.test(s.line.trim()) && yearFilter(parseInt(s.line.trim(), 10)));
  const items = [];

  for (const sec of yearSections) {
    const secYear = parseInt(sec.line.trim(), 10);
    console.log(`Fetching ${series} / ${secYear}...`);
    const wt = await fetchSectionWikitext(page, sec.index);
    const blocks = extractTemplates(wt);

    for (const block of blocks) {
      const f = parseFields(block);
      const epNumRaw = String(f.EpisodeNumber || '').match(/\d+/);
      const epNum = epNumRaw ? parseInt(epNumRaw[0], 10) : 0;
      const { year: parsedYear, airDate } = parseAirDate(f.OriginalAirDate || '');
      const year = parsedYear || secYear;
      const summary = cleanWikiText(f.ShortSummary || '').slice(0, 260);

      // Multi-part episode entries (Title_1, Title_2, Title_3)
      const numParts = parseInt(f.NumParts || '0', 10);
      const partIndices = [];
      for (let p = 1; p <= Math.max(numParts, 6); p++) {
        if (f[`Title_${p}`]) partIndices.push(p);
      }

      if (partIndices.length > 0) {
        for (const p of partIndices) {
          const en = cleanWikiText(f[`Title_${p}`]);
          if (!en || en === 'TBA') continue;
          const rm = cleanWikiText(f[`TranslitTitle_${p}`] || '');
          const jp = cleanWikiText(f[`NativeTitle_${p}`] || '');
          const { gadgets, chars } = detectGadgetsAndChars(en, rm, summary);
          const tvdbMap = series === '2005' ? YEAR_TO_TVDB_SEASON[year] : undefined;
          items.push({
            id: `${series}-ep${epNum}-p${p}`,
            series,
            jpEp: epNum,
            jpSeg: p,
            year,
            airDate,
            en,
            ...(jp ? { jp } : {}),
            ...(rm ? { rm } : {}),
            ...(summary && partIndices.length === 1 ? { summary } : {}),
            ...(gadgets ? { gadgets } : {}),
            ...(chars ? { chars } : {}),
            ...(tvdbMap
              ? {
                  tvdbSeason: tvdbMap.season,
                  indiaSeason: `Season ${tvdbMap.season}`,
                  indiaStatus: 'year_mapped',
                  catalogId: tvdbMap.catalogId,
                }
              : series === '1979' && year === 1979
                ? { indiaSeason: 'Season 1', indiaStatus: 'year_mapped', catalogId: 'ep-s14' }
                : {}),
            source: 'wikipedia',
          });
        }
      } else {
        const en = cleanWikiText(f.Title || '');
        if (!en || en === 'TBA') continue;
        const rm = cleanWikiText(f.TranslitTitle || '');
        const jp = cleanWikiText(f.NativeTitle || '');
        const { gadgets, chars } = detectGadgetsAndChars(en, rm, summary);
        const tvdbMap = series === '2005' ? YEAR_TO_TVDB_SEASON[year] : undefined;
        items.push({
          id: `${series}-ep${epNum}`,
          series,
          jpEp: epNum,
          year,
          airDate,
          en,
          ...(jp ? { jp } : {}),
          ...(rm ? { rm } : {}),
          ...(summary ? { summary } : {}),
          ...(gadgets ? { gadgets } : {}),
          ...(chars ? { chars } : {}),
          ...(tvdbMap
            ? {
                tvdbSeason: tvdbMap.season,
                indiaSeason: `Season ${tvdbMap.season}`,
                indiaStatus: 'year_mapped',
                catalogId: tvdbMap.catalogId,
              }
            : series === '1979' && year === 1979
              ? { indiaSeason: 'Season 1', indiaStatus: 'year_mapped', catalogId: 'ep-s14' }
              : {}),
          source: 'wikipedia',
        });
      }
    }
    // Gentle delay for Wikipedia rate politeness
    await new Promise((res) => setTimeout(res, 150));
  }

  return items;
}

function addCrossReferences(segments) {
  const byTitleKey = new Map();
  for (const s of segments) {
    const key = normMatchTitle(s.en);
    if (key.length < 5) continue;
    if (!byTitleKey.has(key)) byTitleKey.set(key, []);
    byTitleKey.get(key).push(s);
  }

  let linkCount = 0;
  for (const group of byTitleKey.values()) {
    const has1979 = group.some((x) => x.series === '1979');
    const has2005 = group.some((x) => x.series === '2005');
    if (has1979 && has2005 && group.length <= 5) {
      for (const item of group) {
        const others = group.filter((x) => x.id !== item.id);
        item.crossRefs = others.slice(0, 3).map((o) => ({
          label: `${o.series} Series Ep ${o.jpEp}${o.jpSeg ? `.${o.jpSeg}` : ''} (${o.year})`,
          targetId: o.id,
          series: o.series,
          season: o.indiaSeason,
          episode: `Ep ${o.jpEp}`,
        }));
        linkCount++;
      }
    }
  }
  return linkCount;
}

async function main() {
  // 1979 series: 1979–1980 (~450 classic iconic segments with summaries!)
  // 2005 series: 2005–2007 early remakes + 2018–2023 (aligning with TVDB/India S14–S19!)
  const s1979 = await ingestPage(
    'List of Doraemon (1979 TV series) episodes (1979–1986)',
    '1979',
    (y) => y >= 1979 && y <= 1980
  );
  const s2005Early = await ingestPage(
    'List of Doraemon (2005 TV series) episodes (2005–2014)',
    '2005',
    (y) => y >= 2005 && y <= 2007
  );
  const s2005Modern = await ingestPage(
    'List of Doraemon (2005 TV series) episodes (2015–2024)',
    '2005',
    (y) => y >= 2018 && y <= 2023
  );

  // Deduplicate by ID
  const map = new Map();
  for (const ep of [...s1979, ...s2005Early, ...s2005Modern]) {
    if (!map.has(ep.id)) map.set(ep.id, ep);
  }
  const all = Array.from(map.values());
  const crossRefCount = addCrossReferences(all);

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(all), 'utf-8');

  const sizeKb = Math.round(fs.statSync(OUT_FILE).size / 1024);
  console.log(`\nDONE! Wrote ${all.length} real episode segments (${sizeKb} KB)`);
  console.log(`  1979 series: ${s1979.length}`);
  console.log(`  2005 early (2005–2007): ${s2005Early.length}`);
  console.log(`  2005 modern (2018–2023 / S14–S19): ${s2005Modern.length}`);
  console.log(`  Cross-referenced 1979<->2005 remake entries: ${crossRefCount}`);
}

main().catch((err) => {
  console.error('Ingest failed:', err);
  process.exit(1);
});
