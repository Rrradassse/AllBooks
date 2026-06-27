import { create } from 'zustand';
import { ReadingPosition, Highlight, Bookmark, MarginNote, HighlightColor, HighlightCategory } from '../types';
import { getDatabase } from '../lib/database/schema';
import { generateId } from '../lib/utils';

interface ReaderStore {
  currentBookId: string | null;
  position: ReadingPosition | null;
  highlights: Highlight[];
  bookmarks: Bookmark[];
  marginNotes: MarginNote[];
  toc: TocItem[];
  isLoading: boolean;

  openBook: (bookId: string) => Promise<void>;
  savePosition: (position: Omit<ReadingPosition, 'updatedAt'>) => Promise<void>;
  loadPosition: (bookId: string) => Promise<ReadingPosition | null>;

  addHighlight: (data: Omit<Highlight, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Highlight>;
  updateHighlight: (id: string, updates: Partial<Pick<Highlight, 'color' | 'category' | 'note'>>) => Promise<void>;
  removeHighlight: (id: string) => Promise<void>;

  addBookmark: (data: Omit<Bookmark, 'id' | 'createdAt'>) => Promise<Bookmark>;
  removeBookmark: (id: string) => Promise<void>;

  addMarginNote: (data: Omit<MarginNote, 'id' | 'createdAt' | 'updatedAt'>) => Promise<MarginNote>;
  updateMarginNote: (id: string, text: string) => Promise<void>;
  removeMarginNote: (id: string) => Promise<void>;

  setToc: (toc: TocItem[]) => void;
  closeBook: () => void;
}

export interface TocItem {
  id: string;
  label: string;
  href: string;
  level: number;
  children?: TocItem[];
}

export const useReaderStore = create<ReaderStore>((set, get) => ({
  currentBookId: null,
  position: null,
  highlights: [],
  bookmarks: [],
  marginNotes: [],
  toc: [],
  isLoading: false,

  openBook: async (bookId) => {
    set({ isLoading: true, currentBookId: bookId });
    const db = await getDatabase();
    const [posRow, hlRows, bmRows, mnRows] = await Promise.all([
      db.getFirstAsync<Record<string, unknown>>('SELECT * FROM reading_positions WHERE book_id=?', [bookId]),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM highlights WHERE book_id=? ORDER BY created_at DESC', [bookId]),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM bookmarks WHERE book_id=? ORDER BY created_at DESC', [bookId]),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM margin_notes WHERE book_id=? ORDER BY created_at DESC', [bookId]),
    ]);

    const position: ReadingPosition | null = posRow
      ? {
          bookId: posRow.book_id as string,
          cfi: posRow.cfi as string,
          chapter: posRow.chapter as string,
          percentage: posRow.percentage as number,
          updatedAt: posRow.updated_at as string,
        }
      : null;

    const highlights: Highlight[] = hlRows.map((r) => ({
      id: r.id as string,
      bookId: r.book_id as string,
      cfi: r.cfi as string,
      text: r.text as string,
      color: r.color as HighlightColor,
      category: r.category as HighlightCategory,
      note: r.note as string | undefined,
      chapter: r.chapter as string | undefined,
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
    }));

    const bookmarks: Bookmark[] = bmRows.map((r) => ({
      id: r.id as string,
      bookId: r.book_id as string,
      cfi: r.cfi as string,
      label: r.label as string | undefined,
      chapter: r.chapter as string | undefined,
      createdAt: r.created_at as string,
    }));

    const marginNotes: MarginNote[] = mnRows.map((r) => ({
      id: r.id as string,
      bookId: r.book_id as string,
      cfi: r.cfi as string,
      text: r.text as string,
      chapter: r.chapter as string | undefined,
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
    }));

    set({ position, highlights, bookmarks, marginNotes, isLoading: false });
  },

  savePosition: async (pos) => {
    const now = new Date().toISOString();
    const position: ReadingPosition = { ...pos, updatedAt: now };
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO reading_positions(book_id,cfi,chapter,percentage,updated_at)
       VALUES(?,?,?,?,?)`,
      [pos.bookId, pos.cfi, pos.chapter, pos.percentage, now]
    );
    set({ position });
  },

  loadPosition: async (bookId) => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      'SELECT * FROM reading_positions WHERE book_id=?', [bookId]
    );
    if (!row) return null;
    return {
      bookId: row.book_id as string,
      cfi: row.cfi as string,
      chapter: row.chapter as string,
      percentage: row.percentage as number,
      updatedAt: row.updated_at as string,
    };
  },

  addHighlight: async (data) => {
    const now = new Date().toISOString();
    const highlight: Highlight = { ...data, id: generateId(), createdAt: now, updatedAt: now };
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO highlights(id,book_id,cfi,text,color,category,note,chapter,created_at,updated_at)
       VALUES(?,?,?,?,?,?,?,?,?,?)`,
      [highlight.id, highlight.bookId, highlight.cfi, highlight.text,
       highlight.color, highlight.category, highlight.note ?? null,
       highlight.chapter ?? null, now, now]
    );
    set({ highlights: [highlight, ...get().highlights] });
    return highlight;
  },

  updateHighlight: async (id, updates) => {
    const now = new Date().toISOString();
    const db = await getDatabase();
    const fields = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
    await db.runAsync(
      `UPDATE highlights SET ${fields}, updated_at=? WHERE id=?`,
      [...Object.values(updates), now, id]
    );
    set({
      highlights: get().highlights.map((h) =>
        h.id === id ? { ...h, ...updates, updatedAt: now } : h
      ),
    });
  },

  removeHighlight: async (id) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM highlights WHERE id=?', [id]);
    set({ highlights: get().highlights.filter((h) => h.id !== id) });
  },

  addBookmark: async (data) => {
    const now = new Date().toISOString();
    const bookmark: Bookmark = { ...data, id: generateId(), createdAt: now };
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO bookmarks(id,book_id,cfi,label,chapter,created_at) VALUES(?,?,?,?,?,?)`,
      [bookmark.id, bookmark.bookId, bookmark.cfi, bookmark.label ?? null, bookmark.chapter ?? null, now]
    );
    set({ bookmarks: [bookmark, ...get().bookmarks] });
    return bookmark;
  },

  removeBookmark: async (id) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM bookmarks WHERE id=?', [id]);
    set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) });
  },

  addMarginNote: async (data) => {
    const now = new Date().toISOString();
    const note: MarginNote = { ...data, id: generateId(), createdAt: now, updatedAt: now };
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO margin_notes(id,book_id,cfi,text,chapter,created_at,updated_at) VALUES(?,?,?,?,?,?,?)`,
      [note.id, note.bookId, note.cfi, note.text, note.chapter ?? null, now, now]
    );
    set({ marginNotes: [note, ...get().marginNotes] });
    return note;
  },

  updateMarginNote: async (id, text) => {
    const now = new Date().toISOString();
    const db = await getDatabase();
    await db.runAsync('UPDATE margin_notes SET text=?,updated_at=? WHERE id=?', [text, now, id]);
    set({
      marginNotes: get().marginNotes.map((n) => (n.id === id ? { ...n, text, updatedAt: now } : n)),
    });
  },

  removeMarginNote: async (id) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM margin_notes WHERE id=?', [id]);
    set({ marginNotes: get().marginNotes.filter((n) => n.id !== id) });
  },

  setToc: (toc) => set({ toc }),
  closeBook: () => set({ currentBookId: null, position: null, highlights: [], bookmarks: [], marginNotes: [], toc: [] }),
}));
