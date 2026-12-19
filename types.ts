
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

export interface SearchResult {
  matches: ContentItem[];
  reasoningMap?: Record<string, string[]>;
  matchTypeMap?: Record<string, MatchType>;
  relevanceScoreMap?: Record<string, number>;
  rejectionMap?: Record<string, string>;
  didYouMean?: string;
  isLowConfidence?: boolean;
  isVagueQuery?: boolean;
  intentType?: string;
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
