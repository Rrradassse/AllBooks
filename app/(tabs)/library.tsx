import React, { useState, useMemo, useCallback } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity, TextInput,
  Alert, useColorScheme, SafeAreaView,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useRouter } from 'expo-router';
import { useLibraryStore } from '../../src/store/libraryStore';
import { Book, ReadingStatus } from '../../src/types';
import { BookCard } from '../../src/components/library/BookCard';
import { FilterBar, LibraryFilter, LibrarySortKey } from '../../src/components/library/FilterBar';
import { ThemedView } from '../../src/components/common/ThemedView';
import { ThemedText } from '../../src/components/common/ThemedText';
import { LoadingSpinner } from '../../src/components/common/LoadingSpinner';
import { Colors, Radius, Spacing, Shadow } from '../../src/lib/theme';
import { createBookFromFile } from '../../src/lib/epub/parser';

const BOOKS_DIR = `${FileSystem.documentDirectory}books/`;

export default function LibraryScreen() {
  const router = useRouter();
  const { books, collections, isLoading, addBook, removeBook, setStatus } = useLibraryStore();
  const [filter, setFilter] = useState<LibraryFilter>({ status: 'all' });
  const [sortKey, setSortKey] = useState<LibrarySortKey>('addedAt');
  const [isGrid, setIsGrid] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [importing, setImporting] = useState(false);
  const dark = useColorScheme() === 'dark';

  const filteredBooks = useMemo(() => {
    let result = [...books];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
      );
    }

    if (filter.status && filter.status !== 'all') {
      result = result.filter((b) => b.status === filter.status);
    }

    if (filter.collection) {
      result = result.filter((b) => b.collections.includes(filter.collection!));
    }

    if (filter.genre) {
      result = result.filter((b) => b.genre?.toLowerCase() === filter.genre?.toLowerCase());
    }

    result.sort((a, b) => {
      if (sortKey === 'title') return a.title.localeCompare(b.title);
      if (sortKey === 'author') return a.author.localeCompare(b.author);
      if (sortKey === 'lastOpenedAt') {
        return (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? '');
      }
      return b.addedAt.localeCompare(a.addedAt);
    });

    return result;
  }, [books, filter, sortKey, searchQuery]);

  const importBook = useCallback(async () => {
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/epub+zip',
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (result.canceled || !result.assets?.length) return;

      await FileSystem.makeDirectoryAsync(BOOKS_DIR, { intermediates: true });

      for (const asset of result.assets) {
        const destPath = `${BOOKS_DIR}${Date.now()}_${asset.name}`;
        await FileSystem.copyAsync({ from: asset.uri, to: destPath });

        const book = await createBookFromFile(destPath);
        const exists = books.some(
          (b) => b.title === book.title && b.author === book.author
        );
        if (exists) {
          Alert.alert('Duplicate', `"${book.title}" is already in your library.`);
          await FileSystem.deleteAsync(destPath, { idempotent: true });
        } else {
          await addBook(book);
        }
      }
    } catch (err) {
      Alert.alert('Import Error', String(err));
    } finally {
      setImporting(false);
    }
  }, [books, addBook]);

  const handleLongPress = useCallback((book: Book) => {
    Alert.alert(
      book.title,
      'Choose action',
      [
        { text: 'Mark as Reading', onPress: () => setStatus(book.id, 'reading') },
        { text: 'Mark as Finished', onPress: () => setStatus(book.id, 'finished') },
        { text: 'Mark as To Read', onPress: () => setStatus(book.id, 'to_read') },
        {
          text: 'Remove from Library',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Remove Book', `Remove "${book.title}" from your library?`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Remove', style: 'destructive', onPress: () => removeBook(book.id) },
            ]),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  }, [setStatus, removeBook]);

  if (isLoading && books.length === 0) {
    return <LoadingSpinner fullScreen message="Loading library..." />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText variant="title" size="2xl" bold>AllBooks</ThemedText>
          <TouchableOpacity
            onPress={importBook}
            style={[styles.importBtn, importing && styles.importBtnDisabled]}
            disabled={importing}
          >
            {importing
              ? <LoadingSpinner size="small" />
              : <ThemedText style={{ color: '#fff' }} bold>+ Import</ThemedText>
            }
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <TextInput
            style={[
              styles.searchInput,
              {
                backgroundColor: dark ? Colors.bgNightCard : '#EEEAE4',
                color: dark ? Colors.textNight : Colors.textDay,
              },
            ]}
            placeholder="Search books..."
            placeholderTextColor={Colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Filters */}
        <FilterBar
          filter={filter}
          sortKey={sortKey}
          collections={collections}
          onFilterChange={setFilter}
          onSortChange={setSortKey}
          onToggleLayout={() => setIsGrid(!isGrid)}
          isGrid={isGrid}
        />

        {/* Book Grid/List */}
        {filteredBooks.length === 0 ? (
          <View style={styles.empty}>
            <ThemedText size="3xl" style={styles.emptyIcon}>📚</ThemedText>
            <ThemedText variant="muted" size="lg" style={styles.emptyText}>
              {searchQuery ? 'No books match your search' : 'Your library is empty'}
            </ThemedText>
            {!searchQuery && (
              <TouchableOpacity onPress={importBook} style={styles.emptyImportBtn}>
                <ThemedText style={{ color: '#fff' }} bold>Import your first EPUB</ThemedText>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredBooks}
            keyExtractor={(b) => b.id}
            numColumns={isGrid ? 3 : 1}
            key={isGrid ? 'grid' : 'list'}
            renderItem={({ item }) => (
              <BookCard
                book={item}
                size={isGrid ? 'grid' : 'list'}
                onPress={() => router.push(`/reader/${item.id}`)}
                onLongPress={() => handleLongPress(item)}
              />
            )}
            contentContainerStyle={isGrid ? styles.gridContent : styles.listContent}
            columnWrapperStyle={isGrid ? styles.gridRow : undefined}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  importBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    minWidth: 90,
    alignItems: 'center',
  },
  importBtnDisabled: { opacity: 0.6 },
  searchWrap: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    fontSize: 15,
  },
  gridContent: { paddingHorizontal: Spacing.sm, paddingBottom: 80 },
  listContent: { paddingBottom: 80 },
  gridRow: { justifyContent: 'flex-start' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing['3xl'] },
  emptyIcon: { marginBottom: Spacing.md },
  emptyText: { textAlign: 'center', marginBottom: Spacing.xl },
  emptyImportBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.full,
  },
});
