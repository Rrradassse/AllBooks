import { supabase } from './client';
import { getDatabase } from '../database/schema';
import { Book, ReadingPosition, Highlight, Bookmark, MarginNote } from '../../types';

interface SyncConflict {
  table: string;
  id: string;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  conflicts: SyncConflict[];
}

export async function syncAll(userId: string): Promise<SyncResult> {
  let pushed = 0;
  let pulled = 0;
  const conflicts: SyncConflict[] = [];

  const [posResult, hlResult, bmResult, mnResult] = await Promise.allSettled([
    syncReadingPositions(userId),
    syncHighlights(userId),
    syncBookmarks(userId),
    syncMarginNotes(userId),
  ]);

  for (const r of [posResult, hlResult, bmResult, mnResult]) {
    if (r.status === 'fulfilled') {
      pushed += r.value.pushed;
      pulled += r.value.pulled;
      conflicts.push(...r.value.conflicts);
    }
  }

  return { pushed, pulled, conflicts };
}

async function syncReadingPositions(userId: string): Promise<SyncResult> {
  const db = await getDatabase();
  const pushed = 0;
  const pulled = 0;
  const conflicts: SyncConflict[] = [];

  // Push local positions to Supabase
  const localPositions = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM reading_positions'
  );

  for (const pos of localPositions) {
    const { error } = await supabase.from('reading_positions').upsert({
      user_id: userId,
      book_id: pos.book_id,
      cfi: pos.cfi,
      chapter: pos.chapter,
      percentage: pos.percentage,
      updated_at: pos.updated_at,
    }, { onConflict: 'user_id,book_id' });
    if (error) console.warn('Sync position error:', error.message);
  }

  // Pull remote positions
  const { data: remotePositions } = await supabase
    .from('reading_positions')
    .select('*')
    .eq('user_id', userId);

  if (remotePositions) {
    for (const remote of remotePositions) {
      const local = localPositions.find((p) => p.book_id === remote.book_id);
      if (!local || new Date(remote.updated_at) > new Date(local.updated_at as string)) {
        await db.runAsync(
          `INSERT OR REPLACE INTO reading_positions(book_id,cfi,chapter,percentage,updated_at)
           VALUES(?,?,?,?,?)`,
          [remote.book_id, remote.cfi, remote.chapter, remote.percentage, remote.updated_at]
        );
      }
    }
  }

  return { pushed, pulled, conflicts };
}

async function syncHighlights(userId: string): Promise<SyncResult> {
  const db = await getDatabase();
  const conflicts: SyncConflict[] = [];

  const localHighlights = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM highlights');

  for (const h of localHighlights) {
    await supabase.from('highlights').upsert({
      id: h.id,
      user_id: userId,
      book_id: h.book_id,
      cfi: h.cfi,
      text: h.text,
      color: h.color,
      category: h.category,
      note: h.note,
      chapter: h.chapter,
      created_at: h.created_at,
      updated_at: h.updated_at,
    }, { onConflict: 'id' });
  }

  const { data: remoteHighlights } = await supabase
    .from('highlights')
    .select('*')
    .eq('user_id', userId);

  if (remoteHighlights) {
    for (const remote of remoteHighlights) {
      const local = localHighlights.find((h) => h.id === remote.id);
      if (!local) {
        await db.runAsync(
          `INSERT OR IGNORE INTO highlights(id,book_id,cfi,text,color,category,note,chapter,created_at,updated_at)
           VALUES(?,?,?,?,?,?,?,?,?,?)`,
          [remote.id, remote.book_id, remote.cfi, remote.text, remote.color,
           remote.category, remote.note, remote.chapter, remote.created_at, remote.updated_at]
        );
      } else if (new Date(remote.updated_at) > new Date(local.updated_at as string)) {
        conflicts.push({
          table: 'highlights',
          id: remote.id as string,
          localUpdatedAt: local.updated_at as string,
          remoteUpdatedAt: remote.updated_at as string,
        });
        // Last write wins
        await db.runAsync(
          `UPDATE highlights SET text=?,color=?,category=?,note=?,updated_at=? WHERE id=?`,
          [remote.text, remote.color, remote.category, remote.note, remote.updated_at, remote.id]
        );
      }
    }
  }

  return { pushed: localHighlights.length, pulled: remoteHighlights?.length ?? 0, conflicts };
}

async function syncBookmarks(userId: string): Promise<SyncResult> {
  const db = await getDatabase();
  const localBookmarks = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM bookmarks');

  for (const bm of localBookmarks) {
    await supabase.from('bookmarks').upsert({
      id: bm.id,
      user_id: userId,
      book_id: bm.book_id,
      cfi: bm.cfi,
      label: bm.label,
      chapter: bm.chapter,
      created_at: bm.created_at,
    }, { onConflict: 'id' });
  }

  const { data: remoteBookmarks } = await supabase
    .from('bookmarks')
    .select('*')
    .eq('user_id', userId);

  if (remoteBookmarks) {
    for (const remote of remoteBookmarks) {
      const local = localBookmarks.find((b) => b.id === remote.id);
      if (!local) {
        await db.runAsync(
          `INSERT OR IGNORE INTO bookmarks(id,book_id,cfi,label,chapter,created_at) VALUES(?,?,?,?,?,?)`,
          [remote.id, remote.book_id, remote.cfi, remote.label, remote.chapter, remote.created_at]
        );
      }
    }
  }

  return { pushed: localBookmarks.length, pulled: remoteBookmarks?.length ?? 0, conflicts: [] };
}

async function syncMarginNotes(userId: string): Promise<SyncResult> {
  const db = await getDatabase();
  const localNotes = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM margin_notes');

  for (const n of localNotes) {
    await supabase.from('margin_notes').upsert({
      id: n.id,
      user_id: userId,
      book_id: n.book_id,
      cfi: n.cfi,
      text: n.text,
      chapter: n.chapter,
      created_at: n.created_at,
      updated_at: n.updated_at,
    }, { onConflict: 'id' });
  }

  return { pushed: localNotes.length, pulled: 0, conflicts: [] };
}
