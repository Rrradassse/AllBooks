import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Alert, Modal, TextInput,
  useColorScheme, StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useReaderStore } from '../../src/store/readerStore';
import { useLibraryStore } from '../../src/store/libraryStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { EpubViewer, EpubViewerRef } from '../../src/components/reader/EpubViewer';
import { ReaderControls } from '../../src/components/reader/ReaderControls';
import { TableOfContents } from '../../src/components/reader/TableOfContents';
import { AnnotationPanel } from '../../src/components/reader/AnnotationPanel';
import { ThemedText } from '../../src/components/common/ThemedText';
import { ThemedView } from '../../src/components/common/ThemedView';
import { LoadingSpinner } from '../../src/components/common/LoadingSpinner';
import { Colors, Radius, Spacing } from '../../src/lib/theme';
import { lookupWord } from '../../src/lib/dictionary/wiktionary';
import { exportAnnotationsMarkdown } from '../../src/lib/annotations/export';
import { TocItem } from '../../src/store/readerStore';
import { HighlightColor, HighlightCategory } from '../../src/types';

export default function ReaderScreen() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const router = useRouter();
  const dark = useColorScheme() === 'dark';

  const { books, updateBook } = useLibraryStore();
  const {
    openBook, closeBook, savePosition, setToc,
    addHighlight, updateHighlight, removeHighlight,
    addBookmark, removeBookmark,
    addMarginNote, removeMarginNote,
    highlights, bookmarks, marginNotes, toc, position,
  } = useReaderStore();
  const { readerSettings, updateReaderSettings, appSettings } = useSettingsStore();

  const viewerRef = useRef<EpubViewerRef>(null);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [tocVisible, setTocVisible] = useState(false);
  const [annotationsVisible, setAnnotationsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentChapter, setCurrentChapter] = useState('');
  const [percentage, setPercentage] = useState(0);

  // Selection state for highlights
  const [selection, setSelection] = useState<{ cfi: string; text: string } | null>(null);
  const [highlightModalVisible, setHighlightModalVisible] = useState(false);

  // Dictionary popup
  const [dictWord, setDictWord] = useState<string | null>(null);
  const [dictResult, setDictResult] = useState<Awaited<ReturnType<typeof lookupWord>>>(null);
  const [dictLoading, setDictLoading] = useState(false);

  // Bookmark label modal
  const [bookmarkModalVisible, setBookmarkModalVisible] = useState(false);
  const [bookmarkLabel, setBookmarkLabel] = useState('');

  const book = books.find((b) => b.id === bookId);

  if (appSettings.keepScreenOn) {
    useKeepAwake();
  }

  useEffect(() => {
    if (!bookId) return;
    openBook(bookId);
    updateBook(bookId, { lastOpenedAt: new Date().toISOString(), status: 'reading' });

    return () => {
      closeBook();
    };
  }, [bookId]);

  const handlePosition = useCallback(
    (cfi: string, chapter: string, pct: number) => {
      setCurrentChapter(chapter);
      setPercentage(pct);
      if (bookId) {
        savePosition({ bookId, cfi, chapter, percentage: pct });
      }
    },
    [bookId, savePosition]
  );

  const handleSelection = useCallback(async (cfi: string, text: string) => {
    setSelection({ cfi, text });

    // Long word → dictionary lookup
    const wordMatch = text.trim().match(/^\w+$/);
    if (wordMatch && text.trim().split(' ').length === 1) {
      setDictWord(text.trim());
      setDictLoading(true);
      setDictResult(null);
      const def = await lookupWord(text.trim(), appSettings.dictionaryLanguage);
      setDictResult(def);
      setDictLoading(false);
    } else {
      setHighlightModalVisible(true);
    }
  }, [appSettings.dictionaryLanguage]);

  const handleHighlight = useCallback(async (color: HighlightColor, category: HighlightCategory) => {
    if (!selection || !bookId) return;
    const highlight = await addHighlight({
      bookId,
      cfi: selection.cfi,
      text: selection.text,
      color,
      category,
      chapter: currentChapter,
    });
    viewerRef.current?.addHighlight(selection.cfi, color);
    setHighlightModalVisible(false);
    setSelection(null);
  }, [selection, bookId, currentChapter, addHighlight]);

  const handleBookmark = useCallback(() => {
    setBookmarkLabel('');
    setBookmarkModalVisible(true);
  }, []);

  const saveBookmark = useCallback(async () => {
    if (!position || !bookId) return;
    await addBookmark({
      bookId,
      cfi: position.cfi,
      label: bookmarkLabel.trim() || undefined,
      chapter: currentChapter,
    });
    setBookmarkModalVisible(false);
    Alert.alert('Bookmarked!', 'Page saved to your bookmarks.');
  }, [position, bookId, bookmarkLabel, currentChapter, addBookmark]);

  const handleExportAnnotations = useCallback(async () => {
    if (!book) return;
    try {
      await exportAnnotationsMarkdown(book, highlights, bookmarks, marginNotes);
    } catch (err) {
      Alert.alert('Export Error', String(err));
    }
  }, [book, highlights, bookmarks, marginNotes]);

  if (!book) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>Book not found</ThemedText>
        <TouchableOpacity onPress={router.back}>
          <ThemedText variant="accent">Go back</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (!book.localPath) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>No local file available for this book.</ThemedText>
        <TouchableOpacity onPress={router.back} style={{ marginTop: 16 }}>
          <ThemedText variant="accent">Go back</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: readerSettings.backgroundColor }]}>
      <StatusBar hidden={!controlsVisible} />

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner message="Opening book..." />
        </View>
      )}

      <TouchableOpacity
        style={styles.tapArea}
        activeOpacity={1}
        onPress={() => setControlsVisible(!controlsVisible)}
      >
        <EpubViewer
          ref={viewerRef}
          bookPath={book.localPath}
          startCfi={position?.cfi}
          settings={readerSettings}
          highlights={highlights}
          onPosition={handlePosition}
          onSelection={handleSelection}
          onToc={(newToc: TocItem[]) => setToc(newToc)}
          onReady={() => setIsLoading(false)}
        />
      </TouchableOpacity>

      <ReaderControls
        visible={controlsVisible}
        settings={readerSettings}
        bookTitle={book.title}
        chapterTitle={currentChapter}
        percentage={percentage}
        onClose={() => setControlsVisible(false)}
        onSettingsChange={(updates) => {
          updateReaderSettings(updates);
          viewerRef.current?.getPosition();
        }}
        onShowToc={() => { setTocVisible(true); setControlsVisible(false); }}
        onShowAnnotations={() => { setAnnotationsVisible(true); setControlsVisible(false); }}
        onBookmark={handleBookmark}
        onSearch={(q) => viewerRef.current?.search(q)}
        onBack={() => { setControlsVisible(false); router.back(); }}
      />

      <TableOfContents
        visible={tocVisible}
        toc={toc}
        currentChapter={currentChapter}
        onNavigate={(href) => viewerRef.current?.navigateToHref(href)}
        onClose={() => setTocVisible(false)}
      />

      <AnnotationPanel
        visible={annotationsVisible}
        highlights={highlights}
        bookmarks={bookmarks}
        marginNotes={marginNotes}
        onNavigate={(cfi) => viewerRef.current?.navigateTo(cfi)}
        onUpdateHighlight={updateHighlight}
        onRemoveHighlight={(id) => {
          const h = highlights.find((hl) => hl.id === id);
          if (h) viewerRef.current?.removeHighlight(h.cfi);
          removeHighlight(id);
        }}
        onRemoveBookmark={removeBookmark}
        onRemoveNote={removeMarginNote}
        onExport={handleExportAnnotations}
        onClose={() => setAnnotationsVisible(false)}
      />

      {/* Highlight color picker modal */}
      <Modal visible={highlightModalVisible} transparent animationType="fade" onRequestClose={() => setHighlightModalVisible(false)}>
        <TouchableOpacity style={styles.backdrop} onPress={() => { setHighlightModalVisible(false); setSelection(null); }} />
        <ThemedView variant="card" style={styles.highlightPicker}>
          <ThemedText bold style={{ marginBottom: Spacing.md }}>Highlight as:</ThemedText>
          <View style={styles.colorGrid}>
            {HIGHLIGHT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={`${opt.color}-${opt.category}`}
                onPress={() => handleHighlight(opt.color, opt.category)}
                style={[styles.hlChip, { backgroundColor: opt.bg }]}
              >
                <ThemedText size="xs" style={{ color: opt.textColor ?? '#333' }}>{opt.label}</ThemedText>
              </TouchableOpacity>
            ))}
          </View>
          {selection && (
            <ThemedText variant="muted" size="xs" numberOfLines={2} style={{ marginTop: Spacing.sm }}>
              "{selection.text}"
            </ThemedText>
          )}
        </ThemedView>
      </Modal>

      {/* Bookmark modal */}
      <Modal visible={bookmarkModalVisible} transparent animationType="fade" onRequestClose={() => setBookmarkModalVisible(false)}>
        <TouchableOpacity style={styles.backdrop} onPress={() => setBookmarkModalVisible(false)} />
        <ThemedView variant="card" style={styles.bookmarkModal}>
          <ThemedText bold size="lg" style={{ marginBottom: Spacing.md }}>Add Bookmark</ThemedText>
          <TextInput
            style={[
              styles.bookmarkInput,
              { color: dark ? Colors.textNight : Colors.textDay, borderColor: dark ? Colors.borderDark : Colors.border },
            ]}
            placeholder="Label (optional)"
            placeholderTextColor={Colors.muted}
            value={bookmarkLabel}
            onChangeText={setBookmarkLabel}
          />
          <View style={styles.modalActions}>
            <TouchableOpacity onPress={() => setBookmarkModalVisible(false)}>
              <ThemedText variant="muted">Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveBookmark} style={styles.saveBtn}>
              <ThemedText style={{ color: '#fff' }} bold>Save</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>

      {/* Dictionary popup */}
      <Modal visible={Boolean(dictWord)} transparent animationType="slide" onRequestClose={() => setDictWord(null)}>
        <TouchableOpacity style={styles.backdrop} onPress={() => setDictWord(null)} />
        <ThemedView variant="card" style={styles.dictPanel}>
          <View style={styles.dictHeader}>
            <ThemedText bold size="xl">{dictWord}</ThemedText>
            <TouchableOpacity onPress={() => setDictWord(null)}>
              <ThemedText variant="muted" size="xl">✕</ThemedText>
            </TouchableOpacity>
          </View>
          {dictLoading && <LoadingSpinner message="Looking up..." />}
          {!dictLoading && dictResult && (
            <View style={{ gap: Spacing.sm }}>
              {dictResult.definitions.slice(0, 2).map((def, i) => (
                <View key={i}>
                  <ThemedText size="xs" variant="accent" style={{ fontStyle: 'italic' }}>
                    {def.partOfSpeech}
                  </ThemedText>
                  {def.definitions.slice(0, 2).map((d, j) => (
                    <ThemedText key={j} size="sm" style={{ marginTop: 2 }}>• {d}</ThemedText>
                  ))}
                </View>
              ))}
            </View>
          )}
          {!dictLoading && !dictResult && (
            <ThemedText variant="muted">No definition found.</ThemedText>
          )}
          {selection && dictWord && (
            <TouchableOpacity
              onPress={() => { setDictWord(null); setHighlightModalVisible(true); }}
              style={[styles.saveBtn, { alignSelf: 'flex-start', marginTop: Spacing.md }]}
            >
              <ThemedText style={{ color: '#fff' }} size="sm">Highlight this word</ThemedText>
            </TouchableOpacity>
          )}
        </ThemedView>
      </Modal>
    </View>
  );
}

const HIGHLIGHT_OPTIONS: Array<{
  label: string;
  color: HighlightColor;
  category: HighlightCategory;
  bg: string;
  textColor?: string;
}> = [
  { label: '💛 Quote', color: 'yellow', category: 'quote', bg: 'rgba(255,235,59,0.5)' },
  { label: '💚 Idea', color: 'green', category: 'idea', bg: 'rgba(76,175,80,0.4)' },
  { label: '💙 Question', color: 'blue', category: 'question', bg: 'rgba(33,150,243,0.4)', textColor: '#1a1a1a' },
  { label: '🩷 Important', color: 'pink', category: 'important', bg: 'rgba(233,30,99,0.4)' },
];

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  tapArea: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  highlightPicker: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.xl,
    paddingBottom: 40,
  },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  hlChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  bookmarkModal: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.xl,
    paddingBottom: 40,
  },
  bookmarkInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
    fontSize: 15,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: Spacing.lg },
  saveBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
  },
  dictPanel: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.xl,
    paddingBottom: 40,
  },
  dictHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
});
