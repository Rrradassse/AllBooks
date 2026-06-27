import React, { useState, useCallback } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity, TextInput,
  Alert, useColorScheme, SafeAreaView, Modal,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import { useLibraryStore } from '../../src/store/libraryStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { OpdsCatalog, OpdsEntry } from '../../src/types';
import { BUILT_IN_CATALOGS } from '../../src/lib/opds/catalogs';
import { downloadEpub, searchAllCatalogs } from '../../src/lib/opds/client';
import { OpdsBrowser } from '../../src/components/opds/OpdsBrowser';
import { ThemedView } from '../../src/components/common/ThemedView';
import { ThemedText } from '../../src/components/common/ThemedText';
import { LoadingSpinner } from '../../src/components/common/LoadingSpinner';
import { Colors, Radius, Shadow, Spacing } from '../../src/lib/theme';
import { createBookFromFile } from '../../src/lib/epub/parser';

const BOOKS_DIR = `${FileSystem.documentDirectory}books/`;

export default function DiscoverScreen() {
  const { addBook, books } = useLibraryStore();
  const { appSettings, updateAppSettings } = useSettingsStore();
  const [selectedCatalog, setSelectedCatalog] = useState<OpdsCatalog | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OpdsEntry[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [addCatalogVisible, setAddCatalogVisible] = useState(false);
  const [newCatalogUrl, setNewCatalogUrl] = useState('');
  const [newCatalogName, setNewCatalogName] = useState('');
  const dark = useColorScheme() === 'dark';

  const allCatalogs = [...BUILT_IN_CATALOGS, ...(appSettings.customOpdsCatalogs ?? [])];

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchResults(null);
    try {
      const results = await searchAllCatalogs(allCatalogs, searchQuery.trim());
      setSearchResults(results);
    } catch (err) {
      Alert.alert('Search Error', String(err));
    } finally {
      setSearching(false);
    }
  }, [searchQuery, allCatalogs]);

  const handleDownload = useCallback(async (entry: OpdsEntry) => {
    const exists = books.some(
      (b) => b.title.toLowerCase() === entry.title.toLowerCase()
        && (b.author?.toLowerCase() ?? '') === (entry.author?.toLowerCase() ?? '')
    );
    if (exists) {
      Alert.alert('Already in Library', `"${entry.title}" is already in your library.`);
      return;
    }

    setDownloadingId(entry.id);
    try {
      await FileSystem.makeDirectoryAsync(BOOKS_DIR, { intermediates: true });
      const filePath = await downloadEpub(entry, BOOKS_DIR, (p) => {
        // progress could be shown in UI
      });
      const book = await createBookFromFile(filePath);
      // Use OPDS metadata as override for better accuracy
      const enrichedBook = {
        ...book,
        title: entry.title || book.title,
        author: entry.author || book.author,
        description: entry.summary || book.description,
        language: entry.language || book.language,
        coverUrl: entry.coverUrl || book.coverUrl,
        opdsSource: entry.catalogId,
        addedAt: new Date().toISOString(),
      };
      await addBook(enrichedBook);
      Alert.alert('Downloaded!', `"${entry.title}" has been added to your library.`);
    } catch (err) {
      Alert.alert('Download Error', String(err));
    } finally {
      setDownloadingId(null);
    }
  }, [books, addBook]);

  const addCustomCatalog = useCallback(async () => {
    if (!newCatalogUrl.trim()) return;
    const custom: OpdsCatalog = {
      id: `custom-${Date.now()}`,
      name: newCatalogName.trim() || 'Custom Catalog',
      url: newCatalogUrl.trim(),
      isBuiltIn: false,
    };
    await updateAppSettings({
      customOpdsCatalogs: [...(appSettings.customOpdsCatalogs ?? []), custom],
    });
    setAddCatalogVisible(false);
    setNewCatalogUrl('');
    setNewCatalogName('');
  }, [newCatalogUrl, newCatalogName, appSettings.customOpdsCatalogs, updateAppSettings]);

  if (selectedCatalog) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setSelectedCatalog(null)} style={styles.backBtn}>
              <ThemedText size="xl">‹</ThemedText>
            </TouchableOpacity>
            <ThemedText bold size="lg" numberOfLines={1} style={{ flex: 1 }}>
              {selectedCatalog.name}
            </ThemedText>
          </View>
          <OpdsBrowser
            catalog={selectedCatalog}
            onDownload={(entry) => handleDownload(entry)}
          />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText variant="title" size="2xl" bold>Discover</ThemedText>
          <TouchableOpacity onPress={() => setAddCatalogVisible(true)} style={styles.addBtn}>
            <ThemedText style={{ color: '#fff' }}>+ Catalog</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Global Search */}
        <View style={styles.searchRow}>
          <TextInput
            style={[
              styles.searchInput,
              { backgroundColor: dark ? Colors.bgNightCard : '#EEEAE4', color: dark ? Colors.textNight : Colors.textDay },
            ]}
            placeholder="Search all catalogs..."
            placeholderTextColor={Colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
            <ThemedText style={{ color: '#fff' }}>Search</ThemedText>
          </TouchableOpacity>
        </View>

        {searching && <LoadingSpinner message="Searching all catalogs..." />}

        {searchResults ? (
          <View style={{ flex: 1 }}>
            <View style={styles.resultsHeader}>
              <ThemedText size="md">{searchResults.length} results for "{searchQuery}"</ThemedText>
              <TouchableOpacity onPress={() => setSearchResults(null)}>
                <ThemedText variant="accent" size="sm">Clear</ThemedText>
              </TouchableOpacity>
            </View>
            <FlatList
              data={searchResults}
              keyExtractor={(item, i) => `${item.id}-${i}`}
              renderItem={({ item }) => (
                <SearchResultCard
                  entry={item}
                  dark={dark}
                  downloading={downloadingId === item.id}
                  onDownload={() => handleDownload(item)}
                />
              )}
              contentContainerStyle={styles.resultsList}
            />
          </View>
        ) : (
          <FlatList
            data={allCatalogs}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <CatalogCard catalog={item} dark={dark} onPress={() => setSelectedCatalog(item)} />
            )}
            contentContainerStyle={styles.catalogList}
            ListHeaderComponent={
              <ThemedText variant="muted" size="sm" style={styles.catalogsLabel}>
                Free public domain catalogs
              </ThemedText>
            }
          />
        )}
      </SafeAreaView>

      {/* Add Custom Catalog Modal */}
      <Modal visible={addCatalogVisible} animationType="slide" transparent onRequestClose={() => setAddCatalogVisible(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setAddCatalogVisible(false)} />
        <ThemedView variant="card" style={styles.addModal}>
          <ThemedText bold size="lg" style={{ marginBottom: Spacing.lg }}>Add OPDS Catalog</ThemedText>
          <TextInput
            style={[styles.modalInput, { color: dark ? Colors.textNight : Colors.textDay, borderColor: dark ? Colors.borderDark : Colors.border }]}
            placeholder="Catalog name (optional)"
            placeholderTextColor={Colors.muted}
            value={newCatalogName}
            onChangeText={setNewCatalogName}
          />
          <TextInput
            style={[styles.modalInput, { color: dark ? Colors.textNight : Colors.textDay, borderColor: dark ? Colors.borderDark : Colors.border }]}
            placeholder="OPDS URL (required)"
            placeholderTextColor={Colors.muted}
            value={newCatalogUrl}
            onChangeText={setNewCatalogUrl}
            autoCapitalize="none"
            keyboardType="url"
          />
          <View style={styles.modalActions}>
            <TouchableOpacity onPress={() => setAddCatalogVisible(false)} style={styles.cancelBtn}>
              <ThemedText variant="muted">Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity onPress={addCustomCatalog} style={styles.confirmBtn}>
              <ThemedText style={{ color: '#fff' }} bold>Add</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>
    </ThemedView>
  );
}

function CatalogCard({ catalog, dark, onPress }: { catalog: OpdsCatalog; dark: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.catalogCard, { backgroundColor: dark ? Colors.bgNightCard : Colors.surface }, Shadow.card]}
    >
      <View style={styles.catalogInfo}>
        <ThemedText bold size="md">{catalog.name}</ThemedText>
        {catalog.description && (
          <ThemedText variant="muted" size="sm" numberOfLines={2}>{catalog.description}</ThemedText>
        )}
        {catalog.language && (
          <ThemedText size="xs" variant="accent">{catalog.language.toUpperCase()}</ThemedText>
        )}
      </View>
      <ThemedText size="xl">›</ThemedText>
    </TouchableOpacity>
  );
}

function SearchResultCard({ entry, dark, downloading, onDownload }: {
  entry: OpdsEntry; dark: boolean; downloading: boolean; onDownload: () => void;
}) {
  return (
    <ThemedView variant="card" style={[styles.resultCard, Shadow.card]}>
      <View style={styles.resultInfo}>
        <ThemedText bold numberOfLines={2}>{entry.title}</ThemedText>
        {entry.author && <ThemedText variant="muted" size="sm">{entry.author}</ThemedText>}
        <ThemedText size="xs" variant="muted">{entry.catalogId}</ThemedText>
      </View>
      {entry.downloadUrl && (
        <TouchableOpacity onPress={onDownload} disabled={downloading} style={styles.dlBtn}>
          {downloading ? <LoadingSpinner size="small" /> : <ThemedText style={{ color: '#fff' }} size="sm">⬇</ThemedText>}
        </TouchableOpacity>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.sm,
  },
  backBtn: { padding: Spacing.sm, marginRight: Spacing.sm },
  addBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  searchRow: {
    flexDirection: 'row', gap: Spacing.sm,
    paddingHorizontal: Spacing.lg, marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1, borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, fontSize: 15,
  },
  searchBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderRadius: Radius.full, justifyContent: 'center',
  },
  catalogsLabel: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm },
  catalogList: { paddingHorizontal: Spacing.lg, paddingBottom: 80, gap: Spacing.md },
  catalogCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: Spacing.lg, borderRadius: Radius.md, gap: Spacing.md,
  },
  catalogInfo: { flex: 1, gap: 4 },
  resultsHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm,
  },
  resultsList: { paddingHorizontal: Spacing.lg, paddingBottom: 80, gap: Spacing.sm },
  resultCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: Spacing.md, borderRadius: Radius.md, gap: Spacing.md,
  },
  resultInfo: { flex: 1, gap: 2 },
  dlBtn: {
    backgroundColor: Colors.accent,
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  addModal: {
    borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg,
    padding: Spacing.xl,
  },
  modalInput: {
    borderWidth: 1, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    marginBottom: Spacing.md, fontSize: 15,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.md },
  cancelBtn: { padding: Spacing.md },
  confirmBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
  },
});
