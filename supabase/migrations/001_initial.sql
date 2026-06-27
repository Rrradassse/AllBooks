-- AllBooks — Supabase initial schema
-- Run this in your Supabase SQL editor after creating your project

-- Enable Row Level Security on all tables
-- Users can only access their own data

-- ── Reading Positions ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.reading_positions (
  user_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id   TEXT NOT NULL,
  cfi       TEXT NOT NULL,
  chapter   TEXT NOT NULL DEFAULT '',
  percentage DOUBLE PRECISION NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, book_id)
);

ALTER TABLE public.reading_positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own reading positions"
  ON public.reading_positions FOR ALL
  USING (auth.uid() = user_id);

-- ── Highlights ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.highlights (
  id          TEXT PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id     TEXT NOT NULL,
  cfi         TEXT NOT NULL,
  text        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT 'yellow',
  category    TEXT NOT NULL DEFAULT 'quote',
  note        TEXT,
  chapter     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.highlights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own highlights"
  ON public.highlights FOR ALL
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_highlights_user_book ON public.highlights(user_id, book_id);

-- ── Bookmarks ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id          TEXT PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id     TEXT NOT NULL,
  cfi         TEXT NOT NULL,
  label       TEXT,
  chapter     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own bookmarks"
  ON public.bookmarks FOR ALL
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_book ON public.bookmarks(user_id, book_id);

-- ── Margin Notes ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.margin_notes (
  id          TEXT PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id     TEXT NOT NULL,
  cfi         TEXT NOT NULL,
  text        TEXT NOT NULL,
  chapter     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.margin_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own margin notes"
  ON public.margin_notes FOR ALL
  USING (auth.uid() = user_id);

-- ── Library Metadata ─────────────────────────────────────────────────────
-- Stores lightweight book metadata for sync (not the EPUB file itself)
CREATE TABLE IF NOT EXISTS public.library_books (
  id          TEXT NOT NULL,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  author      TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'to_read',
  drive_file_id TEXT,
  opds_source TEXT,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, user_id)
);

ALTER TABLE public.library_books ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own library"
  ON public.library_books FOR ALL
  USING (auth.uid() = user_id);

-- ── App Settings ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reader_settings   JSONB,
  app_settings      JSONB,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own settings"
  ON public.user_settings FOR ALL
  USING (auth.uid() = user_id);
