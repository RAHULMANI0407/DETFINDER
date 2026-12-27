import React, { useEffect, useMemo, useState } from 'react';
import { ContentItem, EpisodeMatch, EpisodeOverride } from '../types';
import { ensureEpisodeDatabaseLoaded } from '../lib/episodeIntelligence';
import {
  CHARACTER_COMBO_PRESETS,
  CHARACTER_OPTIONS,
  EMOTION_OPTIONS,
  EmotionKey,
  exploreEpisodes,
  getGadgetCatalog,
  SCENE_EXAMPLES,
} from '../lib/episodeExplorer';
import { SearchService } from '../services/geminiService';
import { EpisodeMatchCard } from './EpisodeMatchCard';

type ExplorerTab = 'scene' | 'characters' | 'gadgets' | 'emotions';

interface EpisodeExplorerProps {
  catalogItems: ContentItem[];
  customDataset: ContentItem[];
  episodeOverrides: Record<string, EpisodeOverride>;
  onOpenCatalogItem: (item: ContentItem) => void;
  onSuggestCorrection: (episode: EpisodeMatch, query: string) => void;
}

export const EpisodeExplorer: React.FC<EpisodeExplorerProps> = ({
  catalogItems,
  customDataset,
  episodeOverrides,
  onOpenCatalogItem,
  onSuggestCorrection,
}) => {
  const [activeTab, setActiveTab] = useState<ExplorerTab>('scene');
  const [dbLoaded, setDbLoaded] = useState(false);

  // Filters
  const [seriesFilter, setSeriesFilter] = useState<'all' | '1979' | '2005'>('all');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [showLimit, setShowLimit] = useState(9);

  // Scene search state
  const [sceneText, setSceneText] = useState('');
  const [sceneLoading, setSceneLoading] = useState(false);
  const [sceneResults, setSceneResults] = useState<EpisodeMatch[] | null>(null);
  const [sceneQueryUsed, setSceneQueryUsed] = useState('');

  // Character combo state
  const [selectedChars, setSelectedChars] = useState<string[]>([
    'Nobita',
    'Doraemon',
    'Shizuka',
  ]);

  // Gadget Explorer state
  const [gadgetSearch, setGadgetSearch] = useState('');
  const [selectedGadget, setSelectedGadget] = useState<string>('Time Machine');

  // Emotion search state
  const [selectedEmotion, setSelectedEmotion] = useState<EmotionKey>('funny');

  // Lazily load the 1,160-segment chunk when user interacts with non-scene tabs
  useEffect(() => {
    if (activeTab !== 'scene' && !dbLoaded) {
      void ensureEpisodeDatabaseLoaded().then(() => setDbLoaded(true));
    }
  }, [activeTab, dbLoaded]);

  const runSceneSearch = async (query: string) => {
    const q = query.trim();
    if (!q) return;
    setSceneText(q);
    setSceneLoading(true);
    setSceneQueryUsed(q);
    try {
      await ensureEpisodeDatabaseLoaded();
      setDbLoaded(true);
      const res = await SearchService.fuzzySearch(q, 'All', customDataset, episodeOverrides);
      setSceneResults(res.episodeMatches || []);
    } catch {
      setSceneResults([]);
    } finally {
      setSceneLoading(false);
    }
  };

  const toggleCharacter = (charId: string) => {
    setShowLimit(9);
    setSelectedChars((prev) =>
      prev.includes(charId) ? prev.filter((c) => c !== charId) : [...prev, charId]
    );
  };

  const gadgetCatalog = useMemo(() => {
    if (!dbLoaded && activeTab !== 'gadgets') return [];
    const all = getGadgetCatalog(episodeOverrides);
    const q = gadgetSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.hint || '').toLowerCase().includes(q)
    );
  }, [dbLoaded, activeTab, gadgetSearch, episodeOverrides]);

  const charResults = useMemo(() => {
    if (activeTab !== 'characters') return { total: 0, items: [] as EpisodeMatch[] };
    return exploreEpisodes(
      {
        characters: selectedChars,
        series: seriesFilter,
        onlyVerifiedIndia: onlyVerified,
        limit: showLimit,
      },
      episodeOverrides
    );
  }, [activeTab, selectedChars, seriesFilter, onlyVerified, showLimit, episodeOverrides, dbLoaded]);

  const gadgetResults = useMemo(() => {
    if (activeTab !== 'gadgets' || !selectedGadget) return { total: 0, items: [] as EpisodeMatch[] };
    return exploreEpisodes(
      {
        gadget: selectedGadget,
        series: seriesFilter,
        onlyVerifiedIndia: onlyVerified,
        limit: showLimit,
      },
      episodeOverrides
    );
  }, [activeTab, selectedGadget, seriesFilter, onlyVerified, showLimit, episodeOverrides, dbLoaded]);

  const emotionResults = useMemo(() => {
    if (activeTab !== 'emotions') return { total: 0, items: [] as EpisodeMatch[] };
    return exploreEpisodes(
      {
        emotion: selectedEmotion,
        series: seriesFilter,
        onlyVerifiedIndia: onlyVerified,
        limit: showLimit,
      },
      episodeOverrides
    );
  }, [activeTab, selectedEmotion, seriesFilter, onlyVerified, showLimit, episodeOverrides, dbLoaded]);

  const activeResultBundle =
    activeTab === 'characters'
      ? charResults
      : activeTab === 'gadgets'
        ? gadgetResults
        : activeTab === 'emotions'
          ? emotionResults
          : null;

  const tabs: { id: ExplorerTab; label: string; icon: string }[] = [
    { id: 'scene', label: 'Scene Search', icon: 'fa-wand-magic-sparkles' },
    { id: 'characters', label: 'Characters', icon: 'fa-users' },
    { id: 'gadgets', label: 'Gadget Explorer', icon: 'fa-screwdriver-wrench' },
    { id: 'emotions', label: 'By Emotion', icon: 'fa-heart' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-12">
      <div className="bg-white border border-blue-100 rounded-[2rem] shadow-sm p-5 sm:p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-widest mb-2 border border-indigo-100">
              <i className="fa-solid fa-brain"></i>
              Episode Intelligence Explorer
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Discover Episodes Your Way
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Search by scene (Tamil / Hindi / English), character combo, gadget, or mood across 1,160+ segments.
            </p>
          </div>

          {/* Series / Verified Quick Filters for faceted tabs */}
          {activeTab !== 'scene' && (
            <div className="flex flex-wrap items-center gap-2">
              {(['all', '1979', '2005'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSeriesFilter(s);
                    setShowLimit(9);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                    seriesFilter === s
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {s === 'all' ? 'All Eras' : `${s} Series`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setOnlyVerified((v) => !v);
                  setShowLimit(9);
                }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                  onlyVerified
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {onlyVerified ? '✓ Verified India Only' : 'Verified India Only'}
              </button>
            </div>
          )}
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 border-b border-slate-100">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setShowLimit(9);
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black whitespace-nowrap flex items-center gap-2 transition-all border ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-100'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <i className={`fa-solid ${tab.icon}`}></i>
              {tab.label}
            </button>
          ))}
        </div>

        {/* MODE 1: SCENE-TO-EPISODE SEARCH */}
        {activeTab === 'scene' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                rows={2}
                value={sceneText}
                onFocus={() => { void ensureEpisodeDatabaseLoaded().then(() => setDbLoaded(true)); }}
                onChange={(e) => setSceneText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void runSceneSearch(sceneText);
                  }
                }}
                placeholder="Describe any scene in Tamil, Hindi, or English… (e.g. 'Nobita eats bread stamped on textbook pages', 'பட்டாசு வளர்க்கும் கேட்ஜெட்', 'दादी से मिलने जाना')"
                className="flex-grow bg-slate-50 border-2 border-blue-100 focus:border-blue-500 rounded-2xl p-4 text-sm text-slate-900 focus:outline-none resize-none"
              />
              <button
                type="button"
                disabled={sceneLoading || !sceneText.trim()}
                onClick={() => void runSceneSearch(sceneText)}
                className="sm:w-44 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-black text-xs uppercase tracking-wider rounded-2xl px-5 py-4 shadow-md transition-all"
              >
                {sceneLoading ? 'Finding...' : 'Find Episode'}
              </button>
            </div>

            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                Try a scene in English, தமிழ் or हिन्दी:
              </div>
              <div className="flex flex-wrap gap-2">
                {SCENE_EXAMPLES.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => void runSceneSearch(ex.query)}
                    className="px-3 py-1.5 rounded-full bg-blue-50/70 hover:bg-blue-100 border border-blue-100 text-xs font-semibold text-slate-700 transition-all text-left"
                  >
                    <span className="text-[9px] font-black uppercase text-blue-600 mr-1.5">
                      {ex.lang}
                    </span>
                    “{ex.query}”
                  </button>
                ))}
              </div>
            </div>

            {sceneResults !== null && (
              <div className="pt-4">
                {sceneResults.length > 0 ? (
                  <EpisodeMatchCard
                    episodes={sceneResults}
                    catalogItems={catalogItems}
                    query={sceneQueryUsed}
                    onOpenCatalogItem={onOpenCatalogItem}
                    onSuggestCorrection={(ep) => onSuggestCorrection(ep, sceneQueryUsed)}
                  />
                ) : (
                  <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">
                    No matching episode found for “{sceneQueryUsed}”. Try mentioning a gadget, character, or place!
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 2: CHARACTER COMBINATION SEARCH */}
        {activeTab === 'characters' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {CHARACTER_OPTIONS.map((ch) => {
                const isSelected = selectedChars.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleCharacter(ch.id)}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <span>{ch.icon}</span>
                    <span>{ch.label}</span>
                  </button>
                );
              })}
              {selectedChars.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedChars([])}
                  className="px-3 py-2 rounded-2xl text-xs font-bold text-slate-400 hover:text-red-500"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Quick Combos:
              </span>
              {CHARACTER_COMBO_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setSelectedChars(preset.chars);
                    setShowLimit(9);
                  }}
                  className="px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-[11px] font-bold text-indigo-700 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MODE 3: GADGET EXPLORER */}
        {activeTab === 'gadgets' && (
          <div className="space-y-4">
            <input
              type="text"
              value={gadgetSearch}
              onChange={(e) => setGadgetSearch(e.target.value)}
              placeholder="Filter gadgets… (e.g. Memory Bread, Time Machine, Dictator Switch, பட்டாசு)"
              className="w-full max-w-md bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto pr-1">
              {gadgetCatalog.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => {
                    setSelectedGadget(g.name);
                    setShowLimit(9);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                    selectedGadget === g.name
                      ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-cyan-400'
                  }`}
                >
                  <span>🔧 {g.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      selectedGadget === g.name
                        ? 'bg-white/25 text-white'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {g.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MODE 4: EMOTION-BASED SEARCH */}
        {activeTab === 'emotions' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {EMOTION_OPTIONS.map((em) => {
              const active = selectedEmotion === em.key;
              return (
                <button
                  key={em.key}
                  type="button"
                  onClick={() => {
                    setSelectedEmotion(em.key);
                    setShowLimit(9);
                  }}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1 ${
                    active ? em.activeClass : em.colorClass
                  }`}
                >
                  <i className={`fa-solid ${em.icon} text-lg mb-0.5`}></i>
                  <div className="font-black text-xs">{em.label}</div>
                  <div className="text-[10px] opacity-80 leading-tight">{em.taLabel}</div>
                </button>
              );
            })}
          </div>
        )}

        {/* Shared Results Area for Characters, Gadgets, Emotions */}
        {activeResultBundle && (
          <div className="mt-7 pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs font-black uppercase tracking-wider text-slate-500">
                {!dbLoaded ? 'Loading 1,160+ episode segments…' : `${activeResultBundle.total} matching episode${activeResultBundle.total === 1 ? '' : 's'}`}
                {activeTab === 'characters' && selectedChars.length > 0 && (
                  <span className="text-blue-600 ml-1">
                    featuring {selectedChars.join(' + ')}
                  </span>
                )}
                {activeTab === 'gadgets' && selectedGadget && (
                  <span className="text-cyan-600 ml-1">with {selectedGadget}</span>
                )}
                {activeTab === 'emotions' && (
                  <span className="text-rose-600 ml-1">({selectedEmotion})</span>
                )}
              </div>
            </div>

            {activeResultBundle.items.length > 0 ? (
              <>
                <EpisodeMatchCard
                  episodes={activeResultBundle.items}
                  catalogItems={catalogItems}
                  query={
                    activeTab === 'characters'
                      ? selectedChars.join(' + ')
                      : activeTab === 'gadgets'
                        ? selectedGadget
                        : selectedEmotion
                  }
                  onOpenCatalogItem={onOpenCatalogItem}
                  onSuggestCorrection={(ep) =>
                    onSuggestCorrection(
                      ep,
                      activeTab === 'characters'
                        ? selectedChars.join(' + ')
                        : activeTab === 'gadgets'
                          ? selectedGadget
                          : selectedEmotion
                    )
                  }
                />
                {activeResultBundle.total > activeResultBundle.items.length && (
                  <div className="text-center -mt-6">
                    <button
                      type="button"
                      onClick={() => setShowLimit((prev) => prev + 12)}
                      className="px-6 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider shadow-md"
                    >
                      Show More ({activeResultBundle.total - activeResultBundle.items.length} remaining)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">
                No episodes match this exact filter combination. Try removing a character or turning off “Verified India Only”.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
