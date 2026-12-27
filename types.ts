
export enum ContentType {
  MOVIE = 'Movie',
  EPISODE = 'Episode',
  SPECIAL = 'Special',
  SHORT_FILM = 'Short Film'
}

export enum Language {
  TAMIL = 'Tamil',
  NOT_IN_TAMIL = 'Not in Tamil'
}

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
  GUEST = 'GUEST'
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
}

export interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  season?: string;
  description: string;
  language: Language;
  keywords: string[];
  telegram_link: string;
  image?: string;
  imdbRating?: string;
}

export type MatchType = 'Title-match' | 'Event-based' | 'Scene-based' | 'Story-based' | 'Keyword-based';

export type EpisodeVerificationStatus =
  | 'verified'
  | 'community_verified'
  | 'year_mapped'
  | 'ai_estimate';

export type IndiaMappingStatus = 'verified' | 'year_mapped' | 'unverified';

export interface EpisodeCrossRef {
  label: string;
  targetId?: string;
  series?: '1979' | '2005' | 'Special' | 'Movie';
  season?: string;
  episode?: string;
}

export interface EpisodeSegment {
  id: string;
  series: '1979' | '2005';
  jpEp: number;
  jpSeg?: number;
  year: number;
  airDate: string;
  en: string;
  jp?: string;
  rm?: string;
  ta?: string;
  hi?: string;
  alt?: string[];
  summary?: string;
  gadgets?: string[];
  chars?: string[];
  indiaSeason?: string;
  indiaEp?: string;
  indiaStatus?: IndiaMappingStatus;
  tvdbSeason?: number;
  catalogId?: string;
  tgLink?: string;
  tgMsgId?: string;
  crossRefs?: EpisodeCrossRef[];
  source?: 'wikipedia' | 'curated' | 'telegram' | 'community';
}

export interface EpisodeOverride {
  id: string;
  en?: string;
  ta?: string;
  hi?: string;
  alt?: string[];
  indiaSeason?: string;
  indiaEp?: string;
  indiaStatus?: IndiaMappingStatus;
  gadgets?: string[];
  summary?: string;
  catalogId?: string;
  tgLink?: string;
  tgMsgId?: string;
  status: 'verified' | 'community_verified';
  note?: string;
  updatedAt?: any;
}

export interface EpisodeFeedback {
  id: string;
  episodeId?: string;
  episodeTitle: string;
  query: string;
  feedbackType: 'helpful' | 'correction' | 'missing_mapping';
  suggestedIndiaSeason?: string;
  suggestedIndiaEp?: string;
  suggestedTaTitle?: string;
  suggestedHiTitle?: string;
  suggestedTgLink?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: any;
}

export interface EpisodeMatch {
  id?: string;
  title: string;
  taTitle?: string;
  hiTitle?: string;
  jpTitle?: string;
  jpRomaji?: string;
  airDate?: string;
  altTitles?: string[];
  seriesEra: '1979' | '2005' | 'Special' | 'Movie' | 'Unknown';
  indiaSeason?: string;
  indiaEpisode?: string;
  indiaMappingStatus?: IndiaMappingStatus;
  japanRef?: string;
  gadgets?: string[];
  summary: string;
  confidence: number;
  source: 'verified_index' | 'community_verified' | 'ai_estimate';
  verificationStatus?: EpisodeVerificationStatus;
  matchedCatalogId?: string;
  telegramLink?: string;
  crossRefs?: EpisodeCrossRef[];
  note?: string;
}

export interface SearchResult {
  matches: ContentItem[];
  episodeMatches?: EpisodeMatch[];
  reasoningMap?: Record<string, string[]>;
  matchTypeMap?: Record<string, MatchType>;
  relevanceScoreMap?: Record<string, number>;
  rejectionMap?: Record<string, string>;
  didYouMean?: string;
  isLowConfidence?: boolean;
  isVagueQuery?: boolean;
  intentType?: string;
  parsedQuery?: {
    season?: number;
    episode?: number;
    year?: number;
    normalizedTerms?: string[];
  };
  status?: 'ok' | 'limit_reached';
}

export type AnnouncementPlacement = 'top' | 'bottom' | 'side' | 'popup';
export type AnnouncementTiming = 'immediate' | 'after_instagram' | 'delay_5s';

export interface AnnouncementConfig {
  enabled: boolean;
  title: string;
  message: string;
  buttonText: string;
  link: string;
  placement: AnnouncementPlacement;
  timing: AnnouncementTiming;
  updatedAt: string;
}

export interface SiteSettings {
  adSlots: {
    belowHero: boolean;
    betweenResults: boolean;
    aboveFooter: boolean;
  };
  adSlotIds: {
    belowHero: string;
    betweenResults: string;
    aboveFooter: string;
  };
  announcementText: string;
  announcementLink: string;
  telegramLink: string;
  instagramLink: string;
  announcement?: AnnouncementConfig;
}

export interface UserRequest {
  id: string;
  type: 'request' | 'broken_link';
  title: string;
  details: string;
  itemId?: string;
  status: 'pending' | 'resolved';
  createdAt?: any;
}
