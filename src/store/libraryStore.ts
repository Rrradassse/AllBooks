import { create } from 'zustand';
import { Book, ReadingStatus } from '../types';
import { getDatabase } from '../lib/database/schema';

interface LibraryStore {
  books: Book[];
  collections: string[];
  isLoading: boolean;
  error: string | null;
  loadLibrary: () => Promise<void>;
  addBook: (book: Book) => Promise<void>;
  updateBook: (id: string, updates: Partial<Book>) => Promise<void>;
  removeBook: (id: string) => Promise<void>;
  setStatus: (id: string, status: ReadingStatus) => Promise<void>;
  addToCollection: (bookId: string, collection: string) => Promise<void>;
  removeFromCollection: (bookId: string, collection: string) => Promise<void>;
  createCollection: (name: string) => Promise<void>;
  deleteCollection: (name: string) => Promise<void>;
  detectDuplicates: () => void;
}

export const useLibraryStore = create<LibraryStore>((set, get) => ({
  books: [],
  collections: [],
  isLoading: false,
  error: null,

  loadLibrary: async () => {
    set({ isLoading: true, error: null });
    try {
      const db = await getDatabase();
      const rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM books ORDER BY added_at DESC');
      const collectionsMap: Record<string, string[]> = {};
      const colRows = await db.getAllAsync<{ book_id: string; collection: string }>(
        'SELECT book_id, collection FROM book_collections'
      );
      for (const row of colRows) {
        if (!collectionsMap[row.book_id]) collectionsMap[row.book_id] = [];
        collectionsMap[row.book_id].push(row.collection);
      }

      const books: Book[] = rows.map((r) => ({
        id: r.id as string,
        title: r.title as string,
        author: r.author as string,
        coverUrl: r.cover_url as string | undefined,
        coverBase64: r.cover_base64 as string | undefined,
        description: r.description as string | undefined,
        genre: r.genre as string | undefined,
        language: r.language as string | undefined,
        publisher: r.publisher as string | undefined,
        publishDate: r.publish_date as string | undefined,
        identifier: r.identifier as string | undefined,
        localPath: r.local_path as string | undefined,
        driveFileId: r.drive_file_id as string | undefined,
        opdsSource: r.opds_source as string | undefined,
        status: (r.status as ReadingStatus) ?? 'to_read',
        userRating: r.user_rating as number | undefined,
        collections: collectionsMap[r.id as string] ?? [],
        addedAt: r.added_at as string,
        lastOpenedAt: r.last_opened_at as string | undefined,
        isDuplicate: Boolean(r.is_duplicate),
      }));

      const allCollections = [...new Set(colRows.map((r) => r.collection))];
      set({ books, collections: allCollections, isLoading: false });
    } catch (err) {
      set({ error: String(err), isLoading: false });
    }
  },

  addBook: async (book) => {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR IGNORE INTO books
        (id,title,author,cover_url,cover_base64,description,genre,language,publisher,publish_date,
         identifier,local_path,drive_file_id,opds_source,status,user_rating,added_at,last_opened_at,is_duplicate)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        book.id, book.title, book.author,
        book.coverUrl ?? null, book.coverBase64 ?? null,
        book.description ?? null, book.genre ?? null, book.language ?? null,
        book.publisher ?? null, book.publishDate ?? null,
        book.identifier ?? null, book.localPath ?? null,
        book.driveFileId ?? null, book.opdsSource ?? null,
        book.status, book.userRating ?? null,
        book.addedAt, book.lastOpenedAt ?? null,
        book.isDuplicate ? 1 : 0,
      ]
    );
    for (const col of book.collections) {
      await db.runAsync('INSERT OR IGNORE INTO book_collections(book_id,collection) VALUES(?,?)', [book.id, col]);
    }
    set({ books: [book, ...get().books] });
  },

  updateBook: async (id, updates) => {
    const db = await getDatabase();
    const fields = Object.keys(updates)
      .filter((k) => k !== 'id' && k !== 'collections')
      .map((k) => {
        const col = camelToSnake(k);
        return `${col} = ?`;
      })
      .join(', ');

    if (fields) {
      const vals = Object.entries(updates)
        .filter(([k]) => k !== 'id' && k !== 'collections')
        .map(([, v]) => v);
      await db.runAsync(`UPDATE books SET ${fields} WHERE id = ?`, [...vals, id]);
    }

    if (updates.collections) {
      await db.runAsync('DELETE FROM book_collections WHERE book_id = ?', [id]);
      for (const col of updates.collections) {
        await db.runAsync('INSERT OR IGNORE INTO book_collections(book_id,collection) VALUES(?,?)', [id, col]);
      }
    }

    set({
      books: get().books.map((b) => (b.id === id ? { ...b, ...updates } : b)),
    });
  },

  removeBook: async (id) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM books WHERE id = ?', [id]);
    set({ books: get().books.filter((b) => b.id !== id) });
  },

  setStatus: async (id, status) => {
    await get().updateBook(id, { status });
  },

  addToCollection: async (bookId, collection) => {
    const db = await getDatabase();
    await db.runAsync('INSERT OR IGNORE INTO book_collections(book_id,collection) VALUES(?,?)', [bookId, collection]);
    set({
      books: get().books.map((b) =>
        b.id === bookId && !b.collections.includes(collection)
          ? { ...b, collections: [...b.collections, collection] }
          : b
      ),
      collections: get().collections.includes(collection)
        ? get().collections
        : [...get().collections, collection],
    });
  },

  removeFromCollection: async (bookId, collection) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM book_collections WHERE book_id=? AND collection=?', [bookId, collection]);
    set({
      books: get().books.map((b) =>
        b.id === bookId ? { ...b, collections: b.collections.filter((c) => c !== collection) } : b
      ),
    });
  },

  createCollection: async (name) => {
    if (!get().collections.includes(name)) {
      set({ collections: [...get().collections, name] });
    }
  },

  deleteCollection: async (name) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM book_collections WHERE collection=?', [name]);
    set({
      collections: get().collections.filter((c) => c !== name),
      books: get().books.map((b) => ({ ...b, collections: b.collections.filter((c) => c !== name) })),
    });
  },

  detectDuplicates: () => {
    const { books } = get();
    const seen: Record<string, boolean> = {};
    const updated = books.map((b) => {
      const key = `${b.title.toLowerCase()}|${b.author.toLowerCase()}`;
      const isDuplicate = Boolean(seen[key]);
      seen[key] = true;
      return { ...b, isDuplicate };
    });
    set({ books: updated });
  },
}));

function camelToSnake(str: string): string {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}
