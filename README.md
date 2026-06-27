# AllBooks

A multiplatform ebook reader for Android, iOS, and web — built with React Native + Expo. Designed to recapture and exceed the Aldiko experience with public domain catalogs, rich annotations, multi-device sync, and an optional AI layer.

## Tech Stack

**React Native + Expo (SDK 51)** was chosen over Flutter for:
- Larger ecosystem for EPUB/ebook libraries
- First-class Supabase JS SDK support
- Superior Expo Web/PWA story out-of-the-box
- Larger TypeScript community for long-term maintenance
- epub.js is JavaScript-native; WebView integration is seamless

**Key Libraries:**
| Purpose | Library |
|---|---|
| Navigation | Expo Router (file-based) |
| State management | Zustand |
| Local DB | expo-sqlite |
| EPUB rendering | epub.js (in WebView) |
| Sync backend | Supabase JS v2 |
| OPDS feed parsing | fast-xml-parser |
| File management | expo-file-system, expo-document-picker |
| Dictionary | Wiktionary REST API |
| Google Drive | REST API via expo-auth-session |

---

## Features (Phase 1)

### EPUB Reader
- Full EPUB 2 & 3 rendering via epub.js in WebView
- Paginated (horizontal) and continuous scroll modes
- Font, size, line height, margin, and color customization
- Preset themes: Day (#F7F3EE), Sepia, Night (#1A1A2E)
- Reading position saved per-book (EPUB CFI)
- Table of contents navigation
- Full-text search within current book

### Annotations
- Multi-color highlights (yellow, green, blue, pink)
- 4 categories: Quote / Idea / Question / Important
- Margin notes (tap-to-add comments on any passage)
- Bookmarks with optional labels
- Consolidated annotation view (sorted by position or color)
- Export to Markdown (shareable)

### Library
- Import EPUB files from device storage
- Auto-detect metadata from EPUB OPF manifest
- Grid and list view
- Filter by status, collection, genre, language
- Sort by date added, title, author, last read
- Collections / custom shelves
- Duplicate detection

### OPDS Discovery
Built-in catalogs:
- Project Gutenberg
- Feedbooks (Public Domain)
- Gallica / BnF
- Standard Ebooks
- Open Library
- Bibliothèque numérique romande

Plus: unified search across all catalogs, add custom OPDS feeds.

### Open Bookstores
Links to DRM-free and open stores (Smashwords, itch.io, Leanpub, Ko-fi, Standard Ebooks, Open Library) with clear explanations of why Amazon/Kobo/Google are not supported.

### Multi-device Sync (Supabase)
- Account (email + password or OAuth Google)
- Sync: reading position, highlights, bookmarks, notes, settings
- Last-write-wins conflict resolution
- Fully offline — syncs on reconnect

### Dictionary
- Tap any word → Wiktionary definition popup
- Multi-language support

### Google Drive Integration
- OAuth2 scoped to a single Drive folder
- Auto-detect and import EPUB files from Drive
- Files stay on Drive; AllBooks accesses them without duplication

---

## Phase 2 (AI — Planned)

| Feature | Implementation |
|---|---|
| Text-to-speech | Edge TTS (Microsoft, free, neural voices) |
| Per-character voices | Dialogue detection + voice assignment |
| Translation | LibreTranslate or MyMemory API |
| AI summary ("where was I?") | Gemini free tier / Mistral (user's key) |
| Passage explanation | Same AI layer |
| Book Q&A chatbot | Contextual prompts with book content |

Phase 2 is architecturally ready — the settings store already accepts `aiProvider` and `aiApiKey`.

---

## Getting Started

### Prerequisites
- Node.js 18+
- Expo CLI: `npm install -g expo@latest`
- EAS CLI (for builds): `npm install -g eas-cli`

### Install
```bash
git clone https://github.com/your-org/allbooks.git
cd allbooks
npm install
cp .env.example .env
# Edit .env with your Supabase and Google credentials
```

### Run
```bash
# iOS simulator
npm run ios

# Android emulator
npm run android

# Web (PWA)
npm run web
```

---

## Supabase Configuration

1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase/migrations/001_initial.sql`
3. Copy your **Project URL** and **anon key** from Settings → API
4. Add them to `.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xyz.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
5. Enable Email auth in Authentication → Providers

---

## Google Drive Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project → Enable **Google Drive API**
3. Create OAuth 2.0 credentials (type: iOS/Android)
4. Add `allbooks://` as an authorized redirect URI
5. Copy the Client ID to `.env`:
   ```
   EXPO_PUBLIC_GOOGLE_CLIENT_ID=xyz.apps.googleusercontent.com
   ```

---

## Build for Production

### Android (APK / AAB)
```bash
eas build --platform android --profile preview     # APK
eas build --platform android --profile production  # Play Store AAB
```

### iOS (IPA)
```bash
eas build --platform ios --profile production
```

### Web (static PWA)
```bash
npx expo export --platform web
# Deploy the dist/ folder to Vercel, Netlify, etc.
```

---

## Project Structure

```
AllBooks/
├── app/                    # Expo Router screens
│   ├── (tabs)/             # Tab navigator (Library / Discover / Stores / Profile)
│   ├── reader/[bookId].tsx # Full-screen reader
│   └── auth/login.tsx      # Authentication
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── reader/         # EpubViewer, ReaderControls, TOC, AnnotationPanel
│   │   ├── library/        # BookCard, FilterBar
│   │   ├── opds/           # OpdsBrowser
│   │   └── common/         # ThemedView, ThemedText, LoadingSpinner
│   ├── lib/                # Core business logic
│   │   ├── epub/           # EPUB parser, WebView HTML template
│   │   ├── opds/           # OPDS client, parser, catalog list
│   │   ├── supabase/       # Supabase client, sync logic
│   │   ├── google-drive/   # Drive OAuth + file API
│   │   ├── annotations/    # Export to Markdown
│   │   ├── dictionary/     # Wiktionary API
│   │   └── database/       # expo-sqlite schema
│   ├── store/              # Zustand stores
│   │   ├── libraryStore.ts
│   │   ├── readerStore.ts
│   │   ├── settingsStore.ts
│   │   └── authStore.ts
│   └── types/index.ts      # All TypeScript types
├── supabase/
│   └── migrations/001_initial.sql
├── .env.example
└── README.md
```

---

## Design System

| Token | Value |
|---|---|
| Day background | `#F7F3EE` |
| Night background | `#1A1A2E` |
| Accent | `#4A6FA5` (slate blue) |
| Title font | Serif (Lora / Playfair Display) |
| UI font | Sans-serif (Inter) |

No red, no gaudy green. Designed for long reading sessions.

---

## Privacy & Data

- **EPUB files** stay on device or Google Drive — never uploaded to AllBooks servers
- **Sync data** (position, annotations, settings) goes through your own Supabase instance
- **No ads**, no analytics SDKs, no third-party tracking
- **AI features** require a user-supplied API key; no key = no AI calls

---

## License

MIT
