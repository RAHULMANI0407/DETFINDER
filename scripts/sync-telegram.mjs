import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Telegram Catalogue Synchronization CLI
 *
 * Usage:
 *   node scripts/sync-telegram.mjs <path-to-telegram-export.json> [--channel=Doraemonevrtamilepisode]
 *
 * Reads a Telegram Desktop JSON export (messages array), extracts Season/Episode/Title
 * references, matches them against data/episodeSegments.json, and writes:
 *   - data/telegramSyncOutput.json (ready to import in Admin Dashboard -> Episode Intel -> Telegram Sync)
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEGMENTS_PATH = path.resolve(__dirname, '../data/episodeSegments.json');
const OUTPUT_PATH = path.resolve(__dirname, '../data/telegramSyncOutput.json');

function extractText(msg) {
  if (!msg || !msg.text) return '';
  if (typeof msg.text === 'string') return msg.text;
  if (Array.isArray(msg.text)) {
    return msg.text
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join(' ');
  }
  return '';
}

function normalize(s = '') {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const args = process.argv.slice(2);
  const inputPath = args.find((a) => !a.startsWith('--'));
  const channelArg = args.find((a) => a.startsWith('--channel='));
  const channel = channelArg ? channelArg.split('=')[1].replace(/^@/, '') : 'Doraemonevrtamilepisode';

  if (!inputPath) {
    console.log('Usage: node scripts/sync-telegram.mjs <telegram-export.json> [--channel=Doraemonevrtamilepisode]');
    process.exit(1);
  }

  const resolvedInput = path.resolve(process.cwd(), inputPath);
  if (!fs.existsSync(resolvedInput)) {
    console.error(`File not found: ${resolvedInput}`);
    process.exit(1);
  }

  const exportData = JSON.parse(fs.readFileSync(resolvedInput, 'utf-8'));
  const messages = Array.isArray(exportData.messages) ? exportData.messages : [];
  const segments = JSON.parse(fs.readFileSync(SEGMENTS_PATH, 'utf-8'));

  // Build quick normalized lookup
  const segByTitle = segments.map((seg) => ({
    seg,
    normEn: normalize(seg.en),
    normWords: new Set(normalize(seg.en).split(' ').filter((w) => w.length >= 4)),
  }));

  const synced = [];
  const unmatched = [];

  for (const msg of messages) {
    if (msg.type !== 'message') continue;
    const rawText = extractText(msg).trim();
    if (!rawText || rawText.length < 4) continue;

    const normText = normalize(rawText);
    const sMatch = rawText.match(/\bs(?:eason)?\s*(\d{1,2})\b/i);
    const eMatch = rawText.match(/\b(?:ep(?:isode)?|e)\s*(\d{1,3})\b/i);
    const indiaSeason = sMatch ? `Season ${parseInt(sMatch[1], 10)}` : undefined;
    const indiaEp = eMatch ? `Episode ${parseInt(eMatch[1], 10)}` : undefined;
    const tgLink = `https://t.me/${channel}/${msg.id}`;

    // Find best matching episode segment by title overlap
    let best = null;
    let bestScore = 0;

    for (const candidate of segByTitle) {
      if (candidate.normEn.length >= 6 && normText.includes(candidate.normEn)) {
        best = candidate.seg;
        bestScore = 100;
        break;
      }
      if (candidate.normWords.size >= 2) {
        let hits = 0;
        for (const w of candidate.normWords) {
          if (normText.includes(w)) hits++;
        }
        const ratio = hits / candidate.normWords.size;
        if (ratio >= 0.75 && hits >= 2) {
          const score = Math.round(ratio * 85);
          if (score > bestScore) {
            bestScore = score;
            best = candidate.seg;
          }
        }
      }
    }

    if (best) {
      synced.push({
        id: best.id,
        title: best.en,
        indiaSeason: indiaSeason || best.indiaSeason,
        indiaEp: indiaEp || best.indiaEp,
        indiaStatus: indiaSeason && indiaEp ? 'verified' : best.indiaStatus || 'year_mapped',
        tgLink,
        tgMsgId: String(msg.id),
        matchScore: bestScore,
        status: 'verified',
        rawPreview: rawText.slice(0, 120),
      });
    } else if (indiaSeason || indiaEp) {
      unmatched.push({
        tgMsgId: String(msg.id),
        tgLink,
        indiaSeason,
        indiaEp,
        rawPreview: rawText.slice(0, 160),
      });
    }
  }

  fs.writeFileSync(
    OUTPUT_PATH,
    JSON.stringify({ channel, syncedAt: new Date().toISOString(), synced, unmatched }, null, 2),
    'utf-8'
  );

  console.log(`Synced ${synced.length} matched messages, ${unmatched.length} unmatched season/ep posts.`);
  console.log(`Output written to: ${OUTPUT_PATH}`);
}

main();
