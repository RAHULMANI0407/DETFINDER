import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ContentItem, ContentType, EpisodeMatch, EpisodeOverride, Language, SearchResult } from '../types';
import { SearchBox } from './SearchBox';
import { ResultCard } from './ResultCard';
import { EpisodeMatchCard } from './EpisodeMatchCard';
import { EpisodeExplorer } from './EpisodeExplorer';
import { searchCatalogLocally, sortSearchResultMatches } from '../lib/searchEngine';

export type LandingPageType =
  | 'episode-finder'
  | 'tamil-movies'
  | 'story-finder'
  | 'doraemon-tamil';

interface LandingPageViewProps {
  pageType: LandingPageType;
  combinedDataset: ContentItem[];
  customDataset: ContentItem[];
  episodeOverrides?: Record<string, EpisodeOverride>;
  onSelectItem: (item: ContentItem) => void;
  onReportBroken: (item: ContentItem) => void;
  onSuggestCorrection?: (episode: EpisodeMatch, query: string) => void;
}

const INTERNAL_LINKS = [
  {
    to: '/',
    title: 'DET Finder Home',
    desc: 'All-in-one AI Doraemon search and interactive movie recommender.',
    icon: 'fa-house',
  },
  {
    to: '/doraemon-episode-finder',
    title: 'Doraemon Episode Finder',
    desc: 'Browse and search Doraemon episodes in Tamil by season or gadget.',
    icon: 'fa-tv',
  },
  {
    to: '/doraemon-tamil-movies',
    title: 'Doraemon Tamil Movies',
    desc: 'Explore Doraemon feature films, IMDb ratings, and Tamil releases.',
    icon: 'fa-film',
  },
  {
    to: '/find-doraemon-episodes-by-story',
    title: 'Find by Story or Scene',
    desc: 'Describe a scene, character, or gadget to identify the episode.',
    icon: 'fa-wand-magic-sparkles',
  },
  {
    to: '/doraemon-tamil',
    title: 'Doraemon Tamil Hub',
    desc: 'Central hub for Tamil-dubbed episodes, movies, and specials.',
    icon: 'fa-language',
  },
];

const STORY_PROMPTS = [
  'Nobita finds a giant robot in the North Pole',
  'Doraemon and Nobita travel to a dinosaur era',
  'Shizuka and Nobita enter a mirror world',
  'Gadget that makes lies come true',
  'Stand By Me Doraemon future wedding',
  'Train to the galaxy with Gian and Suneo',
];

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  pageType,
  combinedDataset,
  customDataset,
  episodeOverrides = {},
  onSelectItem,
  onReportBroken,
  onSuggestCorrection,
}) => {
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [currentQuery, setCurrentQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [onlyTamil, setOnlyTamil] = useState(pageType === 'doraemon-tamil');

  const activeCategory: ContentType | 'All' =
    pageType === 'episode-finder'
      ? ContentType.EPISODE
      : pageType === 'tamil-movies'
        ? ContentType.MOVIE
        : 'All';

  const handleLocalSearch = (results: SearchResult, query: string) => {
    setSearchResults(results);
    setCurrentQuery(query);
  };

  const handleExamplePrompt = (prompt: string) => {
    const result = searchCatalogLocally(prompt, combinedDataset, activeCategory, episodeOverrides);
    setSearchResults(result);
    setCurrentQuery(prompt);
  };

  const catalogItems = useMemo(() => {
    let items = combinedDataset;
    if (pageType === 'episode-finder') {
      items = items.filter(
        (i) => i.type === ContentType.EPISODE || i.type === ContentType.SPECIAL
      );
    } else if (pageType === 'tamil-movies') {
      items = items.filter((i) => i.type === ContentType.MOVIE);
    }
    if (onlyTamil) {
      items = items.filter((i) => i.language === Language.TAMIL);
    }
    return items;
  }, [combinedDataset, pageType, onlyTamil]);

  const tamilStats = useMemo(() => {
    const tamilItems = combinedDataset.filter((i) => i.language === Language.TAMIL);
    return {
      total: tamilItems.length,
      episodes: tamilItems.filter((i) => i.type === ContentType.EPISODE).length,
      movies: tamilItems.filter((i) => i.type === ContentType.MOVIE).length,
      specials: tamilItems.filter((i) => i.type === ContentType.SPECIAL).length,
    };
  }, [combinedDataset]);

  const displayedItems = useMemo(() => {
    if (searchResults) {
      let sorted = sortSearchResultMatches(searchResults);
      if (onlyTamil) {
        sorted = sorted.filter((i) => i.language === Language.TAMIL);
      }
      return sorted;
    }
    return catalogItems.slice(0, 12);
  }, [searchResults, catalogItems, onlyTamil]);

  const pageCopy = {
    'episode-finder': {
      badge: 'DET Finder • Episode Index',
      h1: 'Doraemon Episode Finder in Tamil',
      subtitle:
        'Search classic and modern Doraemon episodes in Tamil by season, gadget, or storyline. Quickly locate Season 1, Seasons 14–18, and special episodes.',
      h2Catalog: 'Indexed Doraemon Episodes & Specials',
      guideTitle: 'How the Doraemon Episode Finder Works',
      guideBody:
        'Finding a specific Doraemon episode out of hundreds of broadcasts can be tough when you only remember a gadget or a single school mishap. DET Finder organizes Tamil-dubbed episode collections by season and indexes key themes, characters, and gadgets so you can jump straight to the right reference.',
      faqs: [
        {
          q: 'How do I use the Doraemon Episode Finder on DET Finder?',
          a: 'Type a season number, gadget name, character, or short plot summary into the search bar above to filter matching Doraemon episodes in Tamil.',
        },
        {
          q: 'Which Doraemon seasons are indexed in Tamil?',
          a: 'DET Finder indexes classic and modern Doraemon Tamil collections including Season 1 as well as Seasons 14 through 18 and special episodes.',
        },
        {
          q: 'Does DET Finder host video files?',
          a: 'No. DET Finder is an indexed search tool that helps fans locate episode and movie references shared on external platforms like Telegram.',
        },
      ],
    },
    'tamil-movies': {
      badge: 'DET Finder • Movie Catalog',
      h1: 'Doraemon Tamil Movies & Feature Films',
      subtitle:
        'Explore our organized catalog of Doraemon Tamil movies. Filter by Tamil availability, check IMDb ratings, read story summaries, or search by adventure theme.',
      h2Catalog: 'Browse Doraemon Movies',
      guideTitle: 'Discover Classic & Modern Doraemon Movies in Tamil',
      guideBody:
        'From timeless adventures like Nobita and the Steel Troops and Tin Labyrinth to modern 3D releases like Stand By Me Doraemon, Doraemon feature films blend sci-fi gadgets with heartfelt friendship. Use the filter below to view Tamil-dubbed releases or search by plot.',
      faqs: [
        {
          q: 'Can I search Doraemon Tamil movies by plot or theme?',
          a: 'Yes. Enter a movie title, character, or adventure theme such as robots, dinosaurs, space, or magic to find matching Doraemon movies.',
        },
        {
          q: 'Are both Tamil-dubbed and non-Tamil Doraemon movies listed?',
          a: 'Yes. Each movie card clearly indicates whether Tamil audio is available, and you can toggle the Tamil-only filter above the catalog.',
        },
      ],
    },
    'story-finder': {
      badge: 'DET Finder • AI Scene Search',
      h1: 'Find Doraemon Episodes by Story or Scene',
      subtitle:
        'Forgot the episode or movie title? Describe the scene, gadget, or plot twist you remember and let DET Finder match it for you.',
      h2Catalog: searchResults ? 'Matching Story & Scene Results' : 'Popular Catalog Highlights',
      guideTitle: '3 Steps to Identify Any Doraemon Scene',
      guideBody:
        'You do not need an exact title to find your favorite Doraemon moment. DET Finder matches your description against episode plots, movie synopses, and gadget keywords.',
      faqs: [
        {
          q: 'What details give the best story search results?',
          a: 'Mention the main gadget, a setting (such as school, space, or an underground world), or characters like Nobita, Shizuka, Gian, Suneo, or Riruru.',
        },
        {
          q: 'Can story search find both episodes and movies?',
          a: 'Yes. By default, story search scans episodes, movies, and specials together and ranks Title-match, Story-based, Event-based, and Scene-based hits.',
        },
      ],
    },
    'doraemon-tamil': {
      badge: 'DET Finder • Doraemon Ever Tamil',
      h1: 'Doraemon Tamil — Episodes, Movies & Specials',
      subtitle:
        'Your central hub for Doraemon in Tamil. Browse verified Tamil-dubbed episodes, Doraemon Tamil movies, and specials indexed for the Doraemon Ever Tamil community.',
      h2Catalog: 'Doraemon Tamil Collection',
      guideTitle: 'About the Doraemon Tamil Archive on DET Finder',
      guideBody:
        'Doraemon has been a favorite for Tamil-speaking audiences across generations. DET Finder brings together Tamil-dubbed seasons, classic feature films, and special episodes in one fast, mobile-friendly index so fans can find what they are looking for in seconds.',
      faqs: [
        {
          q: 'What is included in the Doraemon Tamil hub?',
          a: 'The hub brings together Tamil-dubbed TV seasons, Doraemon Tamil movies, and special episodes, along with direct search tools.',
        },
        {
          q: 'How is DET Finder connected to Doraemon Ever Tamil?',
          a: 'DET Finder indexes community-shared references and provides quick navigation to the Doraemon Ever Tamil Telegram and Instagram channels.',
        },
      ],
    },
  }[pageType];

  return (
    <div className="bg-gradient-to-b from-blue-50 via-white to-white">
      {/* Breadcrumb + Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold text-slate-500 mb-6 flex items-center gap-2">
          <Link to="/" className="hover:text-blue-600 transition-colors">
            DET Finder
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-blue-700 font-bold">{pageCopy.h1}</span>
        </nav>

        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-block px-4 py-1.5 mb-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black uppercase tracking-widest shadow-sm">
            {pageCopy.badge}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 mb-5 leading-tight tracking-tight">
            {pageCopy.h1}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed">
            {pageCopy.subtitle}
          </p>

          <SearchBox
            onSearch={handleLocalSearch}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
            activeCategory={activeCategory}
            customDataset={customDataset}
            episodeOverrides={episodeOverrides}
          />
        </div>

        {/* Page-specific interactive helpers */}
        {pageType === 'story-finder' && (
          <div className="mt-8 max-w-4xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 text-center mb-3">
              Try an example story or scene search:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {STORY_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleExamplePrompt(prompt)}
                  className="px-3.5 py-2 rounded-full bg-white border border-blue-100 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all shadow-sm"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          </div>
        )}

        {pageType === 'doraemon-tamil' && (
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="bg-white border border-blue-100 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-black text-blue-600">{tamilStats.total}</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Tamil Entries</div>
            </div>
            <div className="bg-white border border-blue-100 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-black text-blue-600">{tamilStats.episodes}</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Episode Sets</div>
            </div>
            <div className="bg-white border border-blue-100 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-black text-blue-600">{tamilStats.movies}</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Tamil Movies</div>
            </div>
            <div className="bg-white border border-blue-100 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-black text-blue-600">{tamilStats.specials}</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Specials</div>
            </div>
          </div>
        )}
      </section>

      {/* Catalog / Results Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {searchResults ? `Results for "${currentQuery}"` : pageCopy.h2Catalog}
            </h2>
            <p className="text-sm text-slate-500">
              {displayedItems.length} {displayedItems.length === 1 ? 'item' : 'items'} shown
            </p>
          </div>
          <div className="flex items-center gap-3">
            {searchResults && (
              <button
                onClick={() => {
                  setSearchResults(null);
                  setCurrentQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors"
              >
                Clear Search
              </button>
            )}
            <button
              onClick={() => setOnlyTamil((prev) => !prev)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                onlyTamil
                  ? 'bg-green-600 text-white border-green-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
              }`}
            >
              {onlyTamil ? 'Tamil Only: ON' : 'Filter: Tamil Only'}
            </button>
          </div>
        </div>

        {searchResults?.episodeMatches && searchResults.episodeMatches.length > 0 && (
          <EpisodeMatchCard
            episodes={searchResults.episodeMatches}
            catalogItems={combinedDataset}
            query={currentQuery}
            onOpenCatalogItem={onSelectItem}
            onSuggestCorrection={
              onSuggestCorrection
                ? (ep) => onSuggestCorrection(ep, currentQuery)
                : undefined
            }
          />
        )}

        {displayedItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayedItems.map((item) => (
              <ResultCard
                key={item.id}
                item={item}
                searchReasoning={searchResults?.reasoningMap?.[item.id]}
                matchType={searchResults?.matchTypeMap?.[item.id]}
                onClick={() => onSelectItem(item)}
              />
            ))}
          </div>
        ) : !(searchResults?.episodeMatches?.length) ? (
          <div className="bg-white border border-blue-100 rounded-3xl p-10 text-center">
            <p className="text-slate-600 font-semibold mb-3">
              No items matched your current filter.
            </p>
            <button
              onClick={() => {
                setOnlyTamil(false);
                setSearchResults(null);
                setCurrentQuery('');
              }}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : null}
      </section>

      {/* Editorial Guide + FAQ */}
      {(pageType === 'episode-finder' || pageType === 'story-finder') && (
        <div className="pt-4">
          <EpisodeExplorer
            catalogItems={combinedDataset}
            customDataset={customDataset}
            episodeOverrides={episodeOverrides}
            onOpenCatalogItem={onSelectItem}
            onSuggestCorrection={(ep, q) => onSuggestCorrection?.(ep, q)}
          />
        </div>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white border border-blue-100 rounded-3xl p-6 sm:p-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-3">
            {pageCopy.guideTitle}
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-8 max-w-4xl">
            {pageCopy.guideBody}
          </p>

          <h3 className="text-sm font-black uppercase tracking-widest text-blue-700 mb-4">
            Frequently Asked Questions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pageCopy.faqs.map((faq) => (
              <div key={faq.q} className="bg-blue-50/50 border border-blue-100 rounded-2xl p-5">
                <h4 className="font-bold text-slate-900 text-sm mb-2">{faq.q}</h4>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Internal Links Hub */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <h2 className="text-lg font-black text-slate-900 mb-4">
          Explore More Doraemon Finders on DET Finder
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {INTERNAL_LINKS.filter((link) => {
            const currentPath =
              pageType === 'episode-finder'
                ? '/doraemon-episode-finder'
                : pageType === 'tamil-movies'
                  ? '/doraemon-tamil-movies'
                  : pageType === 'story-finder'
                    ? '/find-doraemon-episodes-by-story'
                    : '/doraemon-tamil';
            return link.to !== currentPath;
          }).map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="bg-white border border-blue-100 hover:border-blue-400 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <i className={`fa-solid ${link.icon} text-sm`}></i>
              </div>
              <div className="font-bold text-slate-900 text-sm mb-1 group-hover:text-blue-600">
                {link.title}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{link.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
