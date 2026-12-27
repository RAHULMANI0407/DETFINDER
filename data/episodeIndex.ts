export interface IndexedEpisode {
  id: string;
  title: string;
  altTitles: string[];
  seriesEra: '1979' | '2005' | 'Special';
  indiaSeason?: string;
  indiaEpisode?: string;
  japanRef: string;
  gadgets: string[];
  characters: string[];
  summary: string;
  keywords: string[];
  matchedCatalogId?: string;
  note?: string;
}

export interface SeasonPackGuide {
  seasonNumber: number;
  catalogId: string;
  indiaLabel: string;
  seriesEra: '1979' | '2005';
  tvdbYearHint?: string;
  aliases: string[];
  summary: string;
}

/**
 * Verified mapping of DET Finder's Tamil episode season packs.
 * Note: Indian TV broadcasters (Hungama / Disney Channel / JioHotstar) group
 * episodes into ~52-episode blocks that may differ from Japanese air-year lists.
 */
export const SEASON_PACK_GUIDE: SeasonPackGuide[] = [
  {
    seasonNumber: 1,
    catalogId: 'ep-s14',
    indiaLabel: 'Season 1',
    seriesEra: '1979',
    tvdbYearHint: '1979 Classic Series (Early Tamil Dub)',
    aliases: ['season 1', 's1', 's01', '1st season', 'classic', 'first season', 'old episodes', '1979'],
    summary: 'Early classic Doraemon adventures where Nobita first meets Doraemon and classic gadgets are introduced.'
  },
  {
    seasonNumber: 14,
    catalogId: 'ep-s14-real',
    indiaLabel: 'Season 14',
    seriesEra: '2005',
    tvdbYearHint: '2005 HD Series (India S14 / TVDB ~2018)',
    aliases: ['season 14', 's14', '14th season', '2018'],
    summary: 'Early HD 2005-style Doraemon episodes aired in India as Season 14 with modernized animation.'
  },
  {
    seasonNumber: 15,
    catalogId: 'ep-s15',
    indiaLabel: 'Season 15',
    seriesEra: '2005',
    tvdbYearHint: '2005 HD Series (India S15 / TVDB ~2019)',
    aliases: ['season 15', 's15', '15th season', '2019'],
    summary: 'Modern HD Doraemon Season 15 Tamil-dubbed episodes featuring time-space mishaps and unique gadgets.'
  },
  {
    seasonNumber: 16,
    catalogId: 'ep-s16',
    indiaLabel: 'Season 16',
    seriesEra: '2005',
    tvdbYearHint: '2005 HD Series (India S16 / TVDB ~2020)',
    aliases: ['season 16', 's16', '16th season', '2020'],
    summary: 'Modern HD Doraemon Season 16 Tamil-dubbed episodes focused on school life and gadget backfires.'
  },
  {
    seasonNumber: 17,
    catalogId: 'ep-s17',
    indiaLabel: 'Season 17',
    seriesEra: '2005',
    tvdbYearHint: '2005 HD Series (India S17 / TVDB ~2021)',
    aliases: ['season 17', 's17', '17th season', '2021'],
    summary: 'Modern HD Doraemon Season 17 Tamil-dubbed episodes featuring newer 22nd-century gadgets.'
  },
  {
    seasonNumber: 18,
    catalogId: 'ep-s18',
    indiaLabel: 'Season 18',
    seriesEra: '2005',
    tvdbYearHint: '2005 HD Series (India S18 / TVDB ~2022)',
    aliases: ['season 18', 's18', '18th season', '2022'],
    summary: 'Modern HD Doraemon Season 18 Tamil-dubbed episodes, including JioHotstar S18 blocks.'
  },
  {
    seasonNumber: 19,
    catalogId: 'ep-s19',
    indiaLabel: 'Season 19',
    seriesEra: '2005',
    tvdbYearHint: '2005 HD Series (India S19 / TVDB ~2023)',
    aliases: ['season 19', 's19', '19th season', '2023'],
    summary: 'Recent HD Doraemon Season 19 Tamil-dubbed episodes with modern settings and high-quality animation.'
  }
];

/**
 * Curated index of verified, well-known Doraemon TV episodes and specials.
 * Only verified India/Japan numbering is included — no fabricated numbers.
 */
export const VERIFIED_EPISODE_INDEX: IndexedEpisode[] = [
  {
    id: 'idx-dream-town',
    title: 'Dream Town, Nobita Land',
    altTitles: ['The City of Dreams, Nobita Land', 'Yume no Machi Nobita Land', 'Nobita Land'],
    seriesEra: '1979',
    indiaSeason: 'Season 1',
    japanRef: '1979 Series • Episode 1 (Apr 2, 1979)',
    gadgets: ['Instant Miniature Manufacturing Camera'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
    summary: 'Nobita and his friends take photos of their town to build a miniature play-town called Nobita Land where they shrink down and live freely away from adults.',
    keywords: ['first episode', 'miniature town', 'dream town', 'nobita land', 'shrink', 'small', 'camera', 'premiere'],
    matchedCatalogId: 'ep-s14',
    note: 'Series premiere of the 1979 anime; later adapted in the 2005 series as well.'
  },
  {
    id: 'idx-all-the-way-future',
    title: 'All the Way from the Future, Doraemon',
    altTitles: ['All the Way from the Future', 'The Birth of Friendship', 'Doraemon Arrives', 'First Meeting'],
    seriesEra: '1979',
    indiaSeason: 'Season 1',
    japanRef: '1979 Series • Early Premiere Special',
    gadgets: ['Time Machine', 'Take-copter', 'Bamboo Copter'],
    characters: ['Nobita', 'Doraemon', 'Sewashi', 'Gian', 'Suneo', 'Shizuka'],
    summary: 'Nobita’s great-great-grandson Sewashi arrives from the 22nd century via the desk drawer Time Machine and leaves Doraemon behind to change Nobita’s unlucky future.',
    keywords: ['first meeting', 'sewashi', 'desk drawer', 'time machine', '22nd century', 'origin', 'marry jaiko', 'how they met', 'start'],
    matchedCatalogId: 's-stand-by-me-1',
    note: 'Also retold in Stand by Me Doraemon (2014).'
  },
  {
    id: 'idx-memory-bread',
    title: 'Memorization Bread for Testing',
    altTitles: ['Memory Bread', 'Anki Pan', 'Exam Bread', 'Memorizing Bread', 'Test Bread'],
    seriesEra: '1979',
    indiaSeason: 'Season 1',
    japanRef: '1979 Series • Episode 3',
    gadgets: ['Memory Bread', 'Anki Pan', 'Memorization Bread'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Nobita Mom'],
    summary: 'To pass his upcoming test without studying, Nobita presses slices of Memory Bread onto his textbook pages and eats them, only to eat too much and get a stomachache.',
    keywords: ['memory bread', 'exam', 'test', 'study', 'bread', 'toast', 'book', 'stomachache', 'toilet', 'forget', 'math', 'zero', 'pasi', 'roti'],
    matchedCatalogId: 'ep-s14',
    note: 'One of the most famous classic episodes; remade in multiple seasons.'
  },
  {
    id: 'idx-dinosaur-hunting',
    title: 'Dinosaur Hunting',
    altTitles: ['Dino Hunting', 'Kyoryu Gari'],
    seriesEra: '1979',
    indiaSeason: 'Season 1',
    japanRef: '1979 Series • Episode 8',
    gadgets: ['Time Machine', 'Small Light'],
    characters: ['Nobita', 'Doraemon', 'Suneo', 'Gian'],
    summary: 'Using the Time Machine, Nobita and Doraemon travel to the prehistoric era to hunt and photograph dinosaurs.',
    keywords: ['dinosaur', 'hunting', 'prehistoric', 'time machine', 'episode 8', 'classic'],
    matchedCatalogId: 'ep-s14',
    note: 'Distinct from the theatrical movie "Nobita’s Dinosaur".'
  },
  {
    id: 'idx-dividing-hammer',
    title: 'Dividing Hammer',
    altTitles: ['Bunshin Hammer', 'Split Hammer', 'Two Nobitas'],
    seriesEra: '2005',
    indiaSeason: 'Season 18',
    indiaEpisode: 'Episode 1',
    japanRef: '2005 Series (Aired on JioHotstar India S18 E1)',
    gadgets: ['Dividing Hammer'],
    characters: ['Nobita', 'Doraemon'],
    summary: 'Doraemon gives Nobita the Dividing Hammer, a gadget that splits him into two separate versions of himself to handle tasks at once.',
    keywords: ['dividing hammer', 'hammer', 'split', 'clone', 'two nobita', 'season 18', 's18', 'episode 1', 'double'],
    matchedCatalogId: 'ep-s18',
    note: 'Verified in JioHotstar India Season 18, Episode 1 (paired with Let’s Grow Fireworks!).'
  },
  {
    id: 'idx-grow-fireworks',
    title: "Let's Grow Fireworks!",
    altTitles: ['Grow Fireworks', 'Fireworks Plant', 'Paper Fireworks'],
    seriesEra: '2005',
    indiaSeason: 'Season 18',
    indiaEpisode: 'Episode 1',
    japanRef: '2005 Series (Aired on JioHotstar India S18 E1)',
    gadgets: ['Fireworks Growing Kit'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
    summary: 'Doraemon pulls out a gadget that turns paper drawings into real, dazzling fireworks that can be grown and launched.',
    keywords: ['fireworks', 'drawings', 'paper', 'crackers', 'pattasu', 'season 18', 's18', 'episode 1', 'festival'],
    matchedCatalogId: 'ep-s18',
    note: 'Verified in JioHotstar India Season 18, Episode 1 (paired with Dividing Hammer).'
  },
  {
    id: 'idx-red-shoes',
    title: 'The Girl with the Red Shoes',
    altTitles: ['Memories of the Red Shoe', 'Akai Kutsu no Onnanoko', 'Red Shoes Girl', 'Non-chan'],
    seriesEra: '1979',
    japanRef: '1979 Series (Classic; remade in 1987 as Memories of the Red Shoe)',
    gadgets: ['Time Machine'],
    characters: ['Nobita', 'Doraemon', 'Non-chan'],
    summary: 'Finding an old red shoe reminds Nobita of his childhood friend Non-chan who moved to America. He travels back in time to apologize and return her shoe before she leaves.',
    keywords: ['red shoe', 'red shoes', 'non-chan', 'nonchan', 'girl', 'america', 'childhood friend', 'emotional', 'sorry', 'regret', 'apologize'],
    matchedCatalogId: 'ep-s14',
    note: 'Emotional fan-favorite; adapted in both 1979 and 2005 eras.'
  },
  {
    id: 'idx-grandma-memories',
    title: 'Memories of Grandma',
    altTitles: ['Grandma Memories', 'Obaachan no Omoide', 'Nobita Grandma', 'Meeting Grandma'],
    seriesEra: 'Special',
    japanRef: 'Classic Manga Chapter & 2000 TV Special (Also in Stand by Me 2)',
    gadgets: ['Time Machine'],
    characters: ['Nobita', 'Doraemon', 'Grandmother'],
    summary: 'Overcome with nostalgia after finding his old stuffed bear, Nobita uses the Time Machine to visit his late grandmother, who lovingly recognizes him even as an older boy.',
    keywords: ['grandma', 'grandmother', 'paati', 'paatti', 'stuffed bear', 'teddy bear', 'emotional', 'cry', 'wedding', 'memories'],
    matchedCatalogId: 's-stand-by-me-2',
    note: 'Remade into the core storyline of Stand by Me Doraemon 2 (2020).'
  },
  {
    id: 'idx-goodbye-doraemon',
    title: 'Goodbye, Doraemon',
    altTitles: ['Sayonara Doraemon', 'Doraemon Returns to Future', 'Doraemon Leaves', 'Lies 800'],
    seriesEra: 'Special',
    japanRef: '1979 Series & 1981/2005 Special (Also in Stand by Me 1)',
    gadgets: ['Lies 800', 'Uso 800'],
    characters: ['Nobita', 'Doraemon', 'Gian'],
    summary: 'Forced to return to the 22nd century, Doraemon leaves Nobita behind. To prove he can stand on his own, Nobita fights Gian alone without giving up, and later drinks Lies 800.',
    keywords: ['goodbye', 'farewell', 'doraemon leaves', 'fight gian', 'lies 800', 'uso 800', 'lie becomes true', 'potion', 'emotional', 'cry', 'april fools'],
    matchedCatalogId: 's-stand-by-me-1',
    note: 'Featured prominently in Stand by Me Doraemon (2014).'
  },
  {
    id: 'idx-lies-800',
    title: 'Doraemon Comes Back (Lies 800)',
    altTitles: ['Lies 800', 'Uso 800', 'Gadget that makes lies come true', 'Return of Doraemon'],
    seriesEra: 'Special',
    japanRef: 'Classic Story Arc (Sequel to Goodbye, Doraemon)',
    gadgets: ['Lies 800', 'Uso 800'],
    characters: ['Nobita', 'Doraemon', 'Gian', 'Suneo'],
    summary: 'Missing Doraemon after he departs, Nobita drinks the Lies 800 potion so every lie he tells comes true—culminating in saying Doraemon will never come back.',
    keywords: ['lies 800', 'uso 800', 'lie', 'lies come true', 'poy', 'doraemon comes back', 'potion', 'bottle', 'return'],
    matchedCatalogId: 's-stand-by-me-1',
    note: 'Adapted in the 1998 special "Doraemon Comes Back" and Stand by Me Doraemon (2014).'
  },
  {
    id: 'idx-birth-of-doraemon',
    title: 'The Birth of Doraemon',
    altTitles: ['2112: The Birth of Doraemon', 'Yellow Doraemon', 'Lost Ears', 'Robot Mouse'],
    seriesEra: 'Special',
    japanRef: '1995 Short Film / Special (2112: The Birth of Doraemon)',
    gadgets: ['Matsushiba Robot Factory'],
    characters: ['Doraemon', 'Dorami', 'Sewashi', 'Noramyako'],
    summary: 'Shows how Doraemon was manufactured as a yellow cat robot, lost his ears to a robot mouse, cried off his yellow paint to turn blue, and eventually came to help Nobita.',
    keywords: ['birth', 'yellow doraemon', 'ears', 'mouse', 'eli', 'kathu', 'why blue', 'turned blue', 'factory', 'origin', '2112', 'noramyako'],
    matchedCatalogId: 'sf-birth',
    note: 'Available directly in DET Finder as a Short Film.'
  },
  {
    id: 'idx-ultra-mixer',
    title: 'Ultra Mixer',
    altTitles: ['Gadget Mixer', 'Mix Anything'],
    seriesEra: '2005',
    indiaSeason: 'Season 17',
    japanRef: '2005 Series (India Season 17 block)',
    gadgets: ['Ultra Mixer'],
    characters: ['Nobita', 'Doraemon'],
    summary: 'A futuristic mixer gadget that combines two different objects or animals into a brand-new hybrid creation.',
    keywords: ['ultra mixer', 'mixer', 'combine', 'merge', 'season 17', 's17'],
    matchedCatalogId: 'ep-s17',
    note: 'Part of India streaming/TV Season 17 catalog; exact sub-episode number may vary by broadcaster.'
  },
  {
    id: 'idx-sneeze-busters',
    title: 'Sneeze Busters!',
    altTitles: ['Sneeze Busters', 'Cold Busters'],
    seriesEra: '2005',
    indiaSeason: 'Season 17',
    japanRef: '2005 Series (India Season 17 block)',
    gadgets: ['Sneeze Busters'],
    characters: ['Nobita', 'Doraemon'],
    summary: 'Doraemon uses a special gadget to help deal with sneezing and colds with chaotic results.',
    keywords: ['sneeze busters', 'sneeze', 'cold', 'thumbal', 'season 17', 's17'],
    matchedCatalogId: 'ep-s17',
    note: 'Part of India streaming/TV Season 17 catalog.'
  },
  {
    id: 'idx-clam-pack',
    title: 'Clam Pack',
    altTitles: ['Clam Storage Pack', 'Shell Pack'],
    seriesEra: '2005',
    indiaSeason: 'Season 18',
    japanRef: '2005 Series (India Season 18 block)',
    gadgets: ['Clam Pack'],
    characters: ['Nobita', 'Doraemon'],
    summary: 'A shell-like storage gadget that hides people or belongings safely inside clam packs.',
    keywords: ['clam pack', 'clam', 'shell', 'hide', 'storage', 'season 18', 's18'],
    matchedCatalogId: 'ep-s18',
    note: 'Part of India streaming/TV Season 18 catalog.'
  },
  {
    id: 'idx-mirror-world',
    title: 'Inside the Mirror World (Reverse World)',
    altTitles: ['Mirror World', 'Opposite World', 'Entry Mirror', 'Entering Mirror'],
    seriesEra: '2005',
    japanRef: 'Recurring Classic Story (1979 & 2005 Series)',
    gadgets: ['Entry Mirror', 'Opposite World Mirror'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Gian', 'Suneo'],
    summary: 'Doraemon uses a magic mirror gadget to step into an empty mirrored version of their town where everything is reversed and nobody else exists.',
    keywords: ['mirror world', 'reverse world', 'kannaadi', 'opposite', 'empty town', 'shizuka mirror', 'mirror'],
    matchedCatalogId: 'm-steel-troops',
    note: 'The Mirror World also serves as the major setting in Nobita and the New Steel Troops (2011).'
  },
  {
    id: 'idx-what-if-magic',
    title: 'What-If Phone Booth (World of Magic)',
    altTitles: ['Moshimo Box', 'If Phone Booth', 'Magic World'],
    seriesEra: '2005',
    japanRef: 'Classic What-If Phone Booth Arc (1979, 2005 & 2007 Movie)',
    gadgets: ['What-If Phone Booth', 'Moshimo Box'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Miyoko'],
    summary: 'Nobita speaks into the What-If Phone Booth wishing for a world run by magic instead of science, leading to unexpected spells and demonic danger.',
    keywords: ['what if phone booth', 'moshimo box', 'phone booth', 'magic world', 'spells', 'broom', 'wizard', 'mandhiram'],
    matchedCatalogId: 'm-underworld',
    note: 'Full-length version is the movie Nobita’s New Great Adventure into the Underworld.'
  },
  {
    id: 'idx-anywhere-door',
    title: 'The Anywhere Door (Dokodemo Door)',
    altTitles: ['Dokodemo Door', 'Anywhere Door', 'Magic Pink Door'],
    seriesEra: '1979',
    indiaSeason: 'Season 1',
    japanRef: 'Recurring Signature Gadget (1979 & 2005 Series)',
    gadgets: ['Anywhere Door', 'Dokodemo Door'],
    characters: ['Nobita', 'Doraemon', 'Shizuka'],
    summary: 'The iconic pink door that opens straight to any destination you name—often leading Nobita accidentally into Shizuka’s bathroom.',
    keywords: ['anywhere door', 'dokodemo door', 'pink door', 'teleport', 'door', 'shizuka bath'],
    matchedCatalogId: 'ep-s14',
    note: 'Featured across nearly every season and movie; exact episode depends on the specific scene.'
  },
  {
    id: 'idx-woodcutter-spring',
    title: 'The Woodcutter’s Spring (Handsome Gian)',
    altTitles: ['Woodcutter Spring', 'Honest Gian', 'Handsome Gian', 'Golden Axe Spring'],
    seriesEra: '1979',
    japanRef: 'Classic Story (1979 & 2005 Series)',
    gadgets: ['Woodcutter’s Spring'],
    characters: ['Nobita', 'Doraemon', 'Gian', 'Robot Goddess'],
    summary: 'A spring with a robot goddess trades dropped items for better versions—when Gian falls in, a super handsome, polite Gian emerges.',
    keywords: ['woodcutter spring', 'handsome gian', 'nice gian', 'good gian', 'spring', 'pond', 'goddess', 'golden axe', 'funny'],
    matchedCatalogId: 'ep-s14',
    note: 'Viral classic gag episode remade in both 1979 and 2005 series.'
  },
  {
    id: 'idx-dictator-switch',
    title: 'Dictator Switch',
    altTitles: ['Dokusai Switch', 'Erase People Switch', 'Make People Disappear'],
    seriesEra: '1979',
    japanRef: 'Classic Story (1979 & 2005 Series)',
    gadgets: ['Dictator Switch'],
    characters: ['Nobita', 'Doraemon', 'Gian', 'Suneo'],
    summary: 'Fed up with Gian and Suneo bullying him, Nobita presses the Dictator Switch to erase them—until he accidentally erases everyone in the world and feels terrifying loneliness.',
    keywords: ['dictator switch', 'switch', 'erase', 'disappear', 'button', 'empty world', 'alone', 'lonely', 'marai', 'vanish'],
    matchedCatalogId: 'ep-s14',
    note: 'One of the darkest and most memorable Doraemon episodes; remade in 2005 series.'
  },
  {
    id: 'idx-night-before-wedding',
    title: "Nobita's the Night Before a Wedding",
    altTitles: ['Night Before Wedding', 'Shizuka Dad Speech', 'Shizuka Father Wedding'],
    seriesEra: 'Special',
    japanRef: '1999 Short Film / Classic Manga & Stand by Me 1',
    gadgets: ['Time Machine'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Shizuka’s Father'],
    summary: 'Doraemon and Nobita travel to the night before Nobita and Shizuka’s wedding, where Shizuka’s father delivers a moving speech praising Nobita’s kindness and empathy.',
    keywords: ['night before wedding', 'shizuka dad', 'father speech', 'kalyanam', 'marriage', 'wedding', 'bride', 'emotional'],
    matchedCatalogId: 's-stand-by-me-1',
    note: 'Iconic emotional scene also featured in Stand by Me Doraemon (2014).'
  },
  {
    id: 'idx-stand-by-me-wedding',
    title: 'Nobita’s Wedding Day (Adult Nobita Runs Away)',
    altTitles: ['Adult Nobita Wedding', 'Cold Feet Wedding', 'Stand by Me 2'],
    seriesEra: 'Special',
    japanRef: 'Feature Special (2020) — Stand by Me Doraemon 2',
    gadgets: ['Time Machine', 'Swap Rope'],
    characters: ['Nobita', 'Doraemon', 'Shizuka', 'Grandmother'],
    summary: 'Adult Nobita gets nervous and runs away on his wedding day; young Nobita steps in to help while fulfilling his grandmother’s wish to see his bride.',
    keywords: ['stand by me 2', 'adult nobita', 'runs away', 'wedding', 'kalyanam', 'grandma', 'paati', '2020'],
    matchedCatalogId: 's-stand-by-me-2'
  },
  {
    id: 'idx-gian-concert',
    title: 'Gian’s Recital (Concert)',
    altTitles: ['Gian Singing', 'Gian Concert', 'Takeshi Recital'],
    seriesEra: '1979',
    japanRef: 'Recurring Classic Theme (Multiple Episodes)',
    gadgets: ['Soundproofing Gadgets', 'Reverse Tickets'],
    characters: ['Gian', 'Nobita', 'Doraemon', 'Suneo', 'Shizuka'],
    summary: 'Gian forces everyone in the neighborhood to attend his dreadful singing concert at the vacant lot, sending Nobita and Doraemon scrambling for gadgets to survive or cancel it.',
    keywords: ['gian song', 'gian concert', 'singing', 'recital', 'paatu', 'vacant lot', 'pipes', 'bad singer'],
    matchedCatalogId: 'ep-s14',
    note: 'Recurring plot across classic and modern seasons (Season 1, 14–19).'
  }
];
