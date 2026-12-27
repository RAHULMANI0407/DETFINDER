import { EpisodeOverride, EpisodeSegment } from '../types';

/**
 * Curated & verified enrichment overlay layered ON TOP of ingested Wikipedia data.
 * Re-running `scripts/ingest-episodes.mjs` never overwrites entries here.
 *
 * IMPORTANT: Only verified Indian TV / JioHotstar / Hungama mappings carry
 * `indiaStatus: 'verified'`. All TVDB year-based mappings remain explicitly
 * labelled `indiaStatus: 'year_mapped'` (estimates).
 */
export const CURATED_EPISODE_OVERRIDES: Record<string, EpisodeOverride> = {
  '1979-ep1': {
    id: '1979-ep1',
    ta: 'கனவு நகரம் நோபிதா லேண்ட் (Nobita Land)',
    hi: 'सपनों का शहर नोबिता लैंड (Nobita Land)',
    alt: ['Dream Town, Nobita Land', 'Nobita Land', 'First Episode 1979', 'Yume no Machi Nobita Land'],
    indiaSeason: 'Season 1',
    indiaStatus: 'verified',
    gadgets: ['Instant Miniature Manufacturing Camera'],
    catalogId: 'ep-s14',
    status: 'verified',
    note: '1979 anime series premiere (Apr 2, 1979); also adapted in later series.',
  },
  '1979-ep2': {
    id: '1979-ep2',
    ta: 'உருமாறும் பிஸ்கட் (Transformation Biscuits)',
    hi: 'रूप बदलने वाला बिस्किट (Henshin Biscuit)',
    alt: ['Transformation Biscuits', 'Animal Biscuits', 'Henshin Biscuit'],
    indiaSeason: 'Season 1',
    indiaStatus: 'year_mapped',
    gadgets: ['Transformation Biscuits'],
    catalogId: 'ep-s14',
    status: 'verified',
    note: 'Classic 1979 episode; India season number is an estimate (classic dub block).',
  },
  '1979-ep3': {
    id: '1979-ep3',
    ta: 'நினைவாற்றல் ரொட்டி (Memory Bread)',
    hi: 'याददाश्त वाली ब्रेड (Memory Bread)',
    alt: ['Memory Bread', 'Memorization Bread for Testing', 'Anki Pan', 'Exam Bread', 'Test Bread', 'Padikkura Bread'],
    indiaSeason: 'Season 1',
    indiaStatus: 'verified',
    gadgets: ['Memory Bread', 'Anki Pan'],
    summary: 'To pass his upcoming test without studying, Nobita presses Memory Bread onto his textbook pages and eats them, then gets a stomachache from eating too much.',
    catalogId: 'ep-s14',
    status: 'verified',
    note: 'Iconic classic episode; remade across multiple seasons.',
  },
  '1979-ep8': {
    id: '1979-ep8',
    ta: 'டைனோசர் வேட்டை (Dinosaur Hunting)',
    hi: 'डायनासोर का शिकार (Dinosaur Hunting)',
    alt: ['Dino Hunting', 'Kyoryu Gari', 'Prehistoric Dinosaur Episode'],
    indiaSeason: 'Season 1',
    indiaStatus: 'verified',
    gadgets: ['Time Machine', 'Small Light'],
    catalogId: 'ep-s14',
    status: 'verified',
    note: 'Distinct from the theatrical movie "Nobita’s Dinosaur".',
  },
  '2005-ep3-p1': {
    id: '2005-ep3-p1',
    ta: 'சர்வாதிகாரி சுவிட்ச் (Dictator Switch)',
    hi: 'तानाशाह स्विच (Dictator Switch)',
    alt: ['Dictator Switch', 'Dokusai Switch', 'Erase People Switch', 'Disappear Button'],
    gadgets: ['Dictator Switch'],
    summary: 'Fed up with Gian and Suneo bullying him, Nobita presses the Dictator Switch to erase them—until he accidentally erases everyone on Earth and feels terrified alone.',
    catalogId: 'ep-s14',
    status: 'verified',
    note: 'Remade in both 1979 and 2005 series; iconic dark/emotional story.',
  },
  '2005-ep1-p1': {
    id: '2005-ep1-p1',
    ta: 'படிப்பறையில் மீன் குளம் (Study Room Fishing Pond)',
    hi: 'स्टडी रूम में मछली का तालाब (Fishing Pond)',
    alt: ['Fishing Pond in My Study Room', 'Study Room Fishing Pond'],
    gadgets: ['Indoor Fishing Pond'],
    catalogId: 'ep-s14',
    status: 'verified',
    note: '2005 TV series premiere segment (remake of 1979 Ep 0).',
  },
  '2005-ep1-p2': {
    id: '2005-ep1-p2',
    ta: 'டைம் மெஷின் காணாமல் போனது! (Time Machine Lost)',
    hi: 'टाइम मशीन खो गई! (Time Machine is Lost)',
    alt: ['Time Machine Lost', 'Missing Time Machine'],
    gadgets: ['Time Machine'],
    catalogId: 'ep-s14',
    status: 'verified',
  },
};

function makeIndiaSegment(
  id: string,
  en: string,
  indiaSeason: string,
  indiaEp: string,
  catalogId: string,
  opts: Partial<EpisodeSegment> = {}
): EpisodeSegment {
  return {
    id,
    series: '2005',
    jpEp: opts.jpEp || 0,
    year: opts.year || 0,
    airDate: opts.airDate || '',
    en,
    indiaSeason,
    indiaEp,
    indiaStatus: 'verified',
    catalogId,
    source: 'curated',
    ...opts,
  };
}

/**
 * Verified India OTT/TV episode segments (JioHotstar / Tata Play Binge Tamil+Hindi+Telugu listings)
 * + standalone iconic specials.
 *
 * Notice how India Season packaging differs from Japanese broadcast years:
 * e.g. "Spending Summer Break with Monsters" is JP 2005-Series Ep 341 (Aug 2010),
 * but packaged in India under Season 18!
 */
export const CURATED_EXTRA_SEGMENTS: EpisodeSegment[] = [
  // === VERIFIED INDIA SEASON 17 (Ep 1–10, 19 segments) ===
  makeIndiaSegment('in-s17-e1-ultra-mixer', 'Ultra Mixer', 'Season 17', 'Episode 1', 'ep-s17', {
    ta: 'அல்ட்ரா மிக்சர் (Ultra Mixer)',
    hi: 'अल्ट्रा मिक्सर (Ultra Mixer)',
    alt: ['Gadget Mixer', 'Combine Objects Mixer'],
    summary: 'A futuristic mixer gadget that combines two different objects or animals into one hybrid creation.',
    gadgets: ['Ultra Mixer'],
    chars: ['Nobita', 'Doraemon'],
    crossRefs: [{ label: 'Paired with Sneeze Busters! (India S17 E1)', targetId: 'in-s17-e1-sneeze', series: '2005', season: 'Season 17', episode: 'Episode 1' }],
  }),
  makeIndiaSegment('in-s17-e1-sneeze', 'Sneeze Busters!', 'Season 17', 'Episode 1', 'ep-s17', {
    ta: 'தும்மல் பஸ்டர்ஸ்! (Sneeze Busters)',
    hi: 'छींक बस्टर्स! (Sneeze Busters)',
    alt: ['Sneeze Busters', 'Cold Busters', 'Thumbal Gadget'],
    summary: 'Doraemon uses a special gadget to fight colds and sneezing with chaotic results.',
    gadgets: ['Sneeze Busters'],
    chars: ['Nobita', 'Doraemon'],
    crossRefs: [{ label: 'Paired with Ultra Mixer (India S17 E1)', targetId: 'in-s17-e1-ultra-mixer', series: '2005', season: 'Season 17', episode: 'Episode 1' }],
  }),
  makeIndiaSegment('in-s17-e2-demons-bean', 'Demons In! Luck In! Bean', 'Season 17', 'Episode 2', 'ep-s17', {
    alt: ['Demons In Luck In Bean', 'Setsubun Bean'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e2-goodbye-shizuka', 'Good-Bye Shizuka Part II', 'Season 17', 'Episode 2', 'ep-s17', {
    alt: ['Goodbye Shizuka', 'Shizuka Leaves'],
    chars: ['Nobita', 'Doraemon', 'Shizuka'],
  }),
  makeIndiaSegment('in-s17-e3-gian-stew', "Gian's Stew", 'Season 17', 'Episode 3', 'ep-s17', {
    alt: ['Gian Stew', 'Gian Cooking'],
    chars: ['Gian', 'Nobita', 'Doraemon', 'Suneo', 'Shizuka'],
  }),
  makeIndiaSegment('in-s17-e3-animal-shop', 'Animal Training Shop Opens!', 'Season 17', 'Episode 3', 'ep-s17', {
    alt: ['Animal Training Shop'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e4-warm-snow', 'A Warm Snow Fight', 'Season 17', 'Episode 4', 'ep-s17', {
    alt: ['Warm Snow Fight', 'Snowball Fight'],
    chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
  }),
  makeIndiaSegment('in-s17-e4-suneo-goda', 'Suneo Works At the Goda Family', 'Season 17', 'Episode 4', 'ep-s17', {
    alt: ['Suneo Works at Gian Store', 'Goda Family'],
    chars: ['Suneo', 'Gian', 'Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e5-tv-station', 'We Started a TV Station', 'Season 17', 'Episode 5', 'ep-s17', {
    alt: ['Started a TV Station', 'Nobita TV Station'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e5-freeze', 'Freeze', 'Season 17', 'Episode 5', 'ep-s17', {
    alt: ['Freeze Episode S17'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e6-horsetail', 'Devotion Horsetail', 'Season 17', 'Episode 6', 'ep-s17', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e6-delay-candy', 'Delay Candy', 'Season 17', 'Episode 6', 'ep-s17', {
    gadgets: ['Delay Candy'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e7-enjoy-life', "Let's Enjoy Life", 'Season 17', 'Episode 7', 'ep-s17', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e7-nobita-son', "Nobita's Son Has Run Away From Home", 'Season 17', 'Episode 7', 'ep-s17', {
    alt: ['Nobita Son Run Away', 'Nobisuke Jr'],
    chars: ['Nobita', 'Doraemon', 'Shizuka'],
  }),
  makeIndiaSegment('in-s17-e8-hot-spring', 'Delicious Hot Spring Bathing', 'Season 17', 'Episode 8', 'ep-s17', {
    chars: ['Nobita', 'Doraemon', 'Shizuka'],
  }),
  makeIndiaSegment('in-s17-e8-treasure-kit', 'Treasure Hunting Kit', 'Season 17', 'Episode 8', 'ep-s17', {
    gadgets: ['Treasure Hunting Kit'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e9-100yr-capsule', "Doraemon's 100 Year Time Capsule", 'Season 17', 'Episode 9', 'ep-s17', {
    alt: ['100 Year Time Capsule', 'Time Capsule Special'],
    gadgets: ['Time Capsule'],
    chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
  }),
  makeIndiaSegment('in-s17-e10-golden-week', 'A Golden Week Sheltered from People', 'Season 17', 'Episode 10', 'ep-s17', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s17-e10-apartment-tree', 'The Apartment Tree', 'Season 17', 'Episode 10', 'ep-s17', {
    alt: ['Apartment Tree'],
    gadgets: ['Apartment Tree'],
    chars: ['Nobita', 'Doraemon', 'Gian', 'Suneo', 'Shizuka'],
  }),

  // === VERIFIED INDIA SEASON 18 (Ep 1–10 + Clam Pack, 20 segments) ===
  makeIndiaSegment('in-s18-e1-fireworks', "Let's Grow Fireworks!", 'Season 18', 'Episode 1', 'ep-s18', {
    ta: 'பட்டாசு வளர்ப்போம்! (Fireworks Growing)',
    hi: 'चलो पटाखे उगाते हैं! (Fireworks)',
    alt: ['Grow Fireworks', 'Paper Fireworks', 'Pattasu Episode', 'Patakhe Episode'],
    summary: 'Doraemon gives Nobita a gadget that transforms paper drawings into dazzling real fireworks.',
    gadgets: ['Fireworks Growing Kit'],
    chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
    crossRefs: [{ label: 'Paired with Dividing Hammer (India S18 E1)', targetId: 'in-s18-e1-hammer', series: '2005', season: 'Season 18', episode: 'Episode 1' }],
  }),
  makeIndiaSegment('in-s18-e1-hammer', 'Dividing Hammer', 'Season 18', 'Episode 1', 'ep-s18', {
    ta: 'பிரிக்கும் சுத்தியல் (Dividing Hammer)',
    hi: 'बांटने वाला हथौड़ा (Dividing Hammer)',
    alt: ['Split Hammer', 'Two Nobitas', 'Clone Hammer', 'Bunshin Hammer'],
    summary: 'Doraemon lends Nobita a hammer that splits him into two separate versions of himself to finish tasks at once.',
    gadgets: ['Dividing Hammer'],
    chars: ['Nobita', 'Doraemon'],
    crossRefs: [{ label: "Paired with Let's Grow Fireworks! (India S18 E1)", targetId: 'in-s18-e1-fireworks', series: '2005', season: 'Season 18', episode: 'Episode 1' }],
  }),
  makeIndiaSegment('in-s18-e2-monsters', 'Spending Summer Break with Monsters', 'Season 18', 'Episode 2', 'ep-s18', {
    jpEp: 341,
    year: 2010,
    alt: ['Obake to Kurashita Natsuyasumi', 'Summer Vacation with Monsters'],
    summary: 'Originally JP 2005-Series Ep 341 (Aug 2010), packaged in India under Season 18 — proving JP broadcast years differ from Indian TV season blocks.',
    chars: ['Nobita', 'Doraemon'],
    crossRefs: [{ label: 'JP 2005 Series Ep 341 (2010)', series: '2005', episode: 'Ep 341' }],
  }),
  makeIndiaSegment('in-s18-e2-shine-solidifier', 'Shine Solidifier', 'Season 18', 'Episode 2', 'ep-s18', {
    gadgets: ['Shine Solidifier'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e3-summer-festival', "Nobita's Big Summer Festival Plan!", 'Season 18', 'Episode 3', 'ep-s18', {
    chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
  }),
  makeIndiaSegment('in-s18-e3-sahara', "I Can't Study in the Sahara Desert", 'Season 18', 'Episode 3', 'ep-s18', {
    alt: ['Sahara Desert Study'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e4-energy', "Nobita's Energy Usage", 'Season 18', 'Episode 4', 'ep-s18', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e4-nosebubbles', 'Fly the Nosebubbles', 'Season 18', 'Episode 4', 'ep-s18', {
    alt: ['Fly Nose Bubbles'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e5-locomotive', 'Human Locomotive', 'Season 18', 'Episode 5', 'ep-s18', {
    alt: ['Human Train', 'Locomotive'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e5-mushroom', 'Mushroom-gathering in the Miniscape', 'Season 18', 'Episode 5', 'ep-s18', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e6-halloween', 'What is Halloween?', 'Season 18', 'Episode 6', 'ep-s18', {
    chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
  }),
  makeIndiaSegment('in-s18-e6-tasting-spoon', 'Tasting Spoon', 'Season 18', 'Episode 6', 'ep-s18', {
    gadgets: ['Tasting Spoon'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e7-magical-hand', 'Go Wild with Magical Hand', 'Season 18', 'Episode 7', 'ep-s18', {
    gadgets: ['Magical Hand'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e7-medusa', 'Medusa Head', 'Season 18', 'Episode 7', 'ep-s18', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e8-sweet-potato', 'The Feelings of a Roasted Sweet Potato', 'Season 18', 'Episode 8', 'ep-s18', {
    chars: ['Nobita', 'Doraemon', 'Shizuka'],
  }),
  makeIndiaSegment('in-s18-e8-comet', 'A Dazzling Comet', 'Season 18', 'Episode 8', 'ep-s18', {
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e9-musashi', 'Nobita vs. Musashi Just Before the Battle of Ganryu', 'Season 18', 'Episode 9', 'ep-s18', {
    alt: ['Nobita vs Musashi', 'Battle of Ganryu'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e10-fur-ring', 'Fur Ring', 'Season 18', 'Episode 10', 'ep-s18', {
    gadgets: ['Fur Ring'],
    chars: ['Nobita', 'Doraemon'],
  }),
  makeIndiaSegment('in-s18-e10-christmas', 'Sparkling Christmas Strategy', 'Season 18', 'Episode 10', 'ep-s18', {
    chars: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
  }),
  {
    id: 'in-s18-clam-pack',
    series: '2005',
    jpEp: 0,
    year: 0,
    airDate: '',
    en: 'Clam Pack',
    ta: 'சிப்பி பேக் (Clam Pack)',
    hi: 'क्लैम पैक (Clam Pack)',
    alt: ['Clam Storage Pack', 'Shell Pack'],
    summary: 'A shell-shaped storage gadget that safely hides people or belongings inside clam packs.',
    gadgets: ['Clam Pack'],
    chars: ['Nobita', 'Doraemon'],
    indiaSeason: 'Season 18',
    indiaStatus: 'verified',
    catalogId: 'ep-s18',
    source: 'curated',
  },

  // === ICONIC CLASSIC SPECIALS & ARCS ===
  {
    id: 'sp-first-meeting',
    series: '1979',
    jpEp: 0,
    year: 1979,
    airDate: '1979-04-02',
    en: 'All the Way from the Future, Doraemon',
    ta: 'எதிர்காலத்திலிருந்து டோரேமான் (First Meeting)',
    hi: 'भविष्य की दुनिया से आया डोरेमोन (First Meeting)',
    alt: ['Doraemon Arrives', 'First Meeting', 'Sewashi Sends Doraemon', 'Desk Drawer Time Machine'],
    summary: 'Sewashi arrives from the 22nd century via Nobita’s desk drawer Time Machine and leaves Doraemon behind to change Nobita’s unlucky future.',
    gadgets: ['Time Machine', 'Take-copter'],
    chars: ['Nobita', 'Doraemon', 'Sewashi', 'Shizuka', 'Gian', 'Suneo'],
    indiaSeason: 'Season 1',
    indiaStatus: 'verified',
    catalogId: 's-stand-by-me-1',
    source: 'curated',
    crossRefs: [
      { label: 'Stand by Me Doraemon (2014)', targetId: 's-stand-by-me-1', series: 'Special' },
    ],
  },
  {
    id: 'sp-grandma-memories',
    series: '1979',
    jpEp: 0,
    year: 2000,
    airDate: '',
    en: 'Memories of Grandma',
    ta: 'பாட்டியின் நினைவுகள் (Memories of Grandma)',
    hi: 'दादी की यादें (Dadi ki Yaadein)',
    alt: ['Obaachan no Omoide', 'Nobita Grandma', 'Paati Story', 'Dadi Episode', 'Grandmother Teddy Bear'],
    summary: 'After finding his old stuffed bear, Nobita uses the Time Machine to visit his late grandmother, who lovingly recognizes him even as an older boy.',
    gadgets: ['Time Machine'],
    chars: ['Nobita', 'Doraemon', 'Grandmother'],
    catalogId: 's-stand-by-me-2',
    source: 'curated',
    crossRefs: [
      { label: 'Stand by Me Doraemon 2 (2020)', targetId: 's-stand-by-me-2', series: 'Special' },
    ],
  },
  {
    id: 'sp-red-shoes',
    series: '1979',
    jpEp: 0,
    year: 1979,
    airDate: '',
    en: 'The Girl with the Red Shoes',
    ta: 'சிவப்பு காலணி அணிந்த சிறுமி (Red Shoes Girl)',
    hi: 'लाल जूतों वाली लड़की (Laal Jooton Wali Ladki)',
    alt: ['Memories of the Red Shoe', 'Akai Kutsu no Onnanoko', 'Non-chan', 'Nonchan'],
    summary: 'Finding an old red shoe reminds Nobita of his childhood friend Non-chan who moved to America; he travels back in time to apologize.',
    gadgets: ['Time Machine'],
    chars: ['Nobita', 'Doraemon'],
    indiaSeason: 'Season 1',
    indiaStatus: 'year_mapped',
    catalogId: 'ep-s14',
    source: 'curated',
  },
  {
    id: 'sp-goodbye-doraemon',
    series: '1979',
    jpEp: 0,
    year: 1981,
    airDate: '',
    en: 'Goodbye, Doraemon',
    ta: 'போய் வா டோரேமான் (Goodbye Doraemon)',
    hi: 'अलविदा डोरेमोन (Alvida Doraemon)',
    alt: ['Sayonara Doraemon', 'Doraemon Leaves', 'Doraemon Returns to Future', 'Nobita Fights Gian Alone'],
    summary: 'When Doraemon must return to the 22nd century, Nobita fights Gian alone without giving up to prove he can stand on his own.',
    gadgets: ['Lies 800'],
    chars: ['Nobita', 'Doraemon', 'Gian'],
    catalogId: 's-stand-by-me-1',
    source: 'curated',
    crossRefs: [
      { label: 'Stand by Me Doraemon (2014)', targetId: 's-stand-by-me-1', series: 'Special' },
      { label: 'Sequel: Lies 800 (Doraemon Comes Back)', targetId: 'sp-lies-800', series: 'Special' },
    ],
  },
  {
    id: 'sp-lies-800',
    series: '1979',
    jpEp: 0,
    year: 1998,
    airDate: '',
    en: 'Doraemon Comes Back (Lies 800)',
    ta: 'டோரேமான் திரும்பி வருகிறான் (Lies 800)',
    hi: 'डोरेमोन वापस आ गया (Lies 800 / Jhooth 800)',
    alt: ['Lies 800', 'Uso 800', 'Gadget that makes lies come true', 'Poy Sonna Unmai', 'Jhooth Sach Hone Wali Dawa'],
    summary: 'Missing Doraemon, Nobita drinks the Lies 800 potion so every lie becomes true—saying Doraemon will never come back.',
    gadgets: ['Lies 800', 'Uso 800'],
    chars: ['Nobita', 'Doraemon', 'Gian', 'Suneo'],
    catalogId: 's-stand-by-me-1',
    source: 'curated',
    crossRefs: [
      { label: 'Part 1: Goodbye, Doraemon', targetId: 'sp-goodbye-doraemon', series: 'Special' },
      { label: 'Stand by Me Doraemon (2014)', targetId: 's-stand-by-me-1', series: 'Special' },
    ],
  },
  {
    id: 'sp-birth-2112',
    series: '1979',
    jpEp: 0,
    year: 1995,
    airDate: '1995-03-04',
    en: '2112: The Birth of Doraemon',
    ta: 'டோரேமான் பிறப்பு (Why Doraemon Turned Blue)',
    hi: 'डोरेमोन का जन्म (Doraemon Neela Kyun Hua)',
    alt: ['The Birth of Doraemon', 'Yellow Doraemon', 'Lost Ears to Mouse', 'Eli Kathu', 'Chuha Kaan'],
    summary: 'Shows how yellow robot Doraemon lost his ears to a robot mouse, cried his paint off turning blue, and was sent to help Nobita.',
    gadgets: ['Matsushiba Robot Factory'],
    chars: ['Doraemon', 'Dorami', 'Sewashi'],
    catalogId: 'sf-birth',
    source: 'curated',
  },
  {
    id: 'sp-night-before-wedding',
    series: '1979',
    jpEp: 0,
    year: 1999,
    airDate: '1999-03-06',
    en: "Nobita's the Night Before a Wedding",
    ta: 'திருமணத்திற்கு முந்தைய இரவு (Night Before Wedding)',
    hi: 'शादी से पहले की रात (Shadi Se Pehle Ki Raat)',
    alt: ['Night Before Wedding', 'Shizuka Dad Speech', 'Shizuka Kalyanam', 'Shizuka Father'],
    summary: 'Nobita and Doraemon visit the night before the wedding where Shizuka’s father delivers a moving speech praising Nobita’s kindness.',
    gadgets: ['Time Machine'],
    chars: ['Nobita', 'Doraemon', 'Shizuka'],
    catalogId: 's-stand-by-me-1',
    source: 'curated',
    crossRefs: [
      { label: 'Stand by Me Doraemon (2014)', targetId: 's-stand-by-me-1', series: 'Special' },
    ],
  },
];
