export type SiteCategory = 'All' | 'Search' | 'Video' | 'Social' | 'News' | 'Tools';

export type SearchEngineId = 'google' | 'duckduckgo' | 'bing';

export type AppView = 'home' | 'sites' | 'tools' | 'history' | 'settings';

export type ToolId = 'exam' | 'notes' | 'calculator' | 'media';

export type HomeTemplateId = 'simple' | 'clean_grid' | 'accounts';

export interface AccountGroup {
  id: string;
  name: string;
  emailHint?: string;
  color: string;
  profileId: string;
  isOther?: boolean;
  createdAt: number;
}

export interface QuickSite {
  id: string;
  name: string;
  url: string;
  category: Exclude<SiteCategory, 'All'>;
  accent: string;
  createdAt: number;
  profileId?: string;
  profileLabel?: string;
  groupId?: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  addedAt: number;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: number;
}

export interface MediaQueueItem {
  id: string;
  title: string;
  url: string;
  kind: 'video' | 'music' | 'article' | 'image';
  addedAt: number;
}

export interface BrowserConfig {
  appName: string;
  accentColor: string;
  searchEngine: SearchEngineId;
  openInNewTab: boolean;
}
