// ── Book ───────────────────────────────────────────────────────────────────
export type ReadingStatus = 'to_read' | 'reading' | 'finished';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  coverBase64?: string;
  description?: string;
  genre?: string;
  language?: string;
  publisher?: string;
  publishDate?: string;
  identifier?: string;
  localPath?: string;        // path on device filesystem
  driveFileId?: string;      // Google Drive file ID
  opdsSource?: string;       // which OPDS catalog it came from
  status: ReadingStatus;
  userRating?: number;       // 1–5
  collections: string[];
  addedAt: string;           // ISO date
  lastOpenedAt?: string;
  isDuplicate?: boolean;
}

export interface ReadingPosition {
  bookId: string;
  cfi: string;               // EPUB CFI location string
  chapter: string;
  percentage: number;
  updatedAt: string;
}

// ── Annotations ────────────────────────────────────────────────────────────
export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink';
export type HighlightCategory = 'quote' | 'idea' | 'question' | 'important';

export interface Highlight {
  id: string;
  bookId: string;
  cfi: string;
  text: string;
  color: HighlightColor;
  category: HighlightCategory;
  note?: string;
  chapter?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  bookId: string;
  cfi: string;
  label?: string;
  chapter?: string;
  createdAt: string;
}

export interface MarginNote {
  id: string;
  bookId: string;
  cfi: string;
  text: string;
  chapter?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Reader Settings ─────────────────────────────────────────────────────────
export type FontFamily = 'serif' | 'sans-serif' | 'monospace' | string;
export type ThemeMode = 'day' | 'sepia' | 'night' | 'custom' | 'auto';
export type ScrollMode = 'paginated' | 'scrolled';

export interface ReaderSettings {
  fontFamily: FontFamily;
  fontSize: number;        // 12–32
  lineHeight: number;      // 1.0–2.5
  marginHorizontal: number; // 0–50 px
  theme: ThemeMode;
  backgroundColor: string;
  textColor: string;
  scrollMode: ScrollMode;
  brightness: number;      // 0–1
  customFonts: string[];
}

// ── OPDS ───────────────────────────────────────────────────────────────────
export interface OpdsCatalog {
  id: string;
  name: string;
  url: string;
  description?: string;
  language?: string;
  isBuiltIn: boolean;
  iconUrl?: string;
}

export interface OpdsEntry {
  id: string;
  title: string;
  author?: string;
  summary?: string;
  coverUrl?: string;
  downloadUrl?: string;
  downloadFormat?: string;
  language?: string;
  published?: string;
  categories?: string[];
  catalogId: string;
}

export interface OpdsFeed {
  title: string;
  entries: OpdsEntry[];
  totalResults?: number;
  startIndex?: number;
  nextUrl?: string;
}

// ── Auth ───────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  googleRefreshToken?: string;
}

// ── App Settings ───────────────────────────────────────────────────────────
export interface AppSettings {
  defaultLanguage: string;
  translationLanguage: string;
  autoNightMode: boolean;
  nightModeStart: string;  // HH:MM
  nightModeEnd: string;
  showPageNumbers: boolean;
  keepScreenOn: boolean;
  syncOnWifi: boolean;
  dictionaryLanguage: string;
  aiApiKey?: string;
  aiProvider?: 'gemini' | 'mistral';
  driveFolder?: string;
  customOpdsCatalogs: OpdsCatalog[];
}

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontFamily: 'serif',
  fontSize: 18,
  lineHeight: 1.6,
  marginHorizontal: 24,
  theme: 'day',
  backgroundColor: '#F7F3EE',
  textColor: '#2C2C2C',
  scrollMode: 'paginated',
  brightness: 1.0,
  customFonts: [],
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  defaultLanguage: 'fr',
  translationLanguage: 'fr',
  autoNightMode: false,
  nightModeStart: '21:00',
  nightModeEnd: '07:00',
  showPageNumbers: true,
  keepScreenOn: true,
  syncOnWifi: false,
  dictionaryLanguage: 'en',
  customOpdsCatalogs: [],
};

export const THEME_PRESETS: Record<ThemeMode, { backgroundColor: string; textColor: string }> = {
  day:    { backgroundColor: '#F7F3EE', textColor: '#2C2C2C' },
  sepia:  { backgroundColor: '#F4ECD8', textColor: '#3B2F1E' },
  night:  { backgroundColor: '#1A1A2E', textColor: '#E0E0E0' },
  custom: { backgroundColor: '#FFFFFF', textColor: '#000000' },
  auto:   { backgroundColor: '#F7F3EE', textColor: '#2C2C2C' },
};
