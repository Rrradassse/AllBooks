import React, { useState } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity, useColorScheme, SafeAreaView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { ThemedView } from '../../src/components/common/ThemedView';
import { ThemedText } from '../../src/components/common/ThemedText';
import { Colors, Radius, Shadow, Spacing } from '../../src/lib/theme';

interface Store {
  id: string;
  name: string;
  url: string;
  description: string;
  icon: string;
  tag?: string;
}

const OPEN_STORES: Store[] = [
  {
    id: 'smashwords',
    name: 'Smashwords / Draft2Digital',
    url: 'https://www.smashwords.com',
    description: 'Large indie ebook marketplace — no DRM options, direct EPUB download.',
    icon: '📖',
    tag: 'DRM-free available',
  },
  {
    id: 'standardebooks',
    name: 'Standard Ebooks',
    url: 'https://standardebooks.org',
    description: 'Beautifully typeset public domain ebooks, free forever.',
    icon: '✨',
    tag: 'Free · Public domain',
  },
  {
    id: 'gutenberg',
    name: 'Project Gutenberg',
    url: 'https://gutenberg.org',
    description: 'Over 70,000 free ebooks in the public domain.',
    icon: '📜',
    tag: 'Free · Public domain',
  },
  {
    id: 'itchio',
    name: 'itch.io (Books)',
    url: 'https://itch.io/books',
    description: 'Indie books, zines, and tabletop RPGs from independent creators.',
    icon: '🎮',
    tag: 'Indie · Pay what you want',
  },
  {
    id: 'leanpub',
    name: 'Leanpub',
    url: 'https://leanpub.com',
    description: 'Technical books and courses from expert authors, DRM-free EPUB.',
    icon: '💡',
    tag: 'DRM-free',
  },
  {
    id: 'kofi',
    name: 'Ko-fi (Books)',
    url: 'https://ko-fi.com',
    description: 'Support independent authors and download their books directly.',
    icon: '☕',
    tag: 'Support indie authors',
  },
  {
    id: 'openlibrary',
    name: 'Open Library',
    url: 'https://openlibrary.org',
    description: 'Internet Archive — borrow or download millions of books for free.',
    icon: '🏛️',
    tag: 'Free · Borrowable',
  },
];

const CLOSED_STORES = [
  { name: 'Amazon Kindle', reason: 'Uses proprietary AZW/KFX DRM — files cannot be read outside Kindle ecosystem.' },
  { name: 'Kobo / Fnac', reason: 'Uses Adobe DRM (ADEPT) — requires Adobe Digital Editions to decrypt files.' },
  { name: 'Google Play Books', reason: 'DRM-protected files are locked to Google accounts and cannot be exported.' },
];

export default function StoresScreen() {
  const [activeStoreUrl, setActiveStoreUrl] = useState<string | null>(null);
  const [activeStoreName, setActiveStoreName] = useState('');
  const dark = useColorScheme() === 'dark';

  if (activeStoreUrl) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.webHeader}>
            <TouchableOpacity onPress={() => setActiveStoreUrl(null)} style={styles.backBtn}>
              <ThemedText size="xl">‹</ThemedText>
            </TouchableOpacity>
            <ThemedText bold size="md" style={{ flex: 1 }} numberOfLines={1}>
              {activeStoreName}
            </ThemedText>
          </View>
          <WebView source={{ uri: activeStoreUrl }} style={{ flex: 1 }} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText variant="title" size="2xl" bold>Bookstores</ThemedText>
        </View>
        <ThemedText variant="muted" size="sm" style={styles.subtitle}>
          DRM-free and open stores where you can download EPUB files directly.
        </ThemedText>

        <FlatList
          data={OPEN_STORES}
          keyExtractor={(s) => s.id}
          renderItem={({ item }) => (
            <StoreCard
              store={item}
              dark={dark}
              onPress={() => { setActiveStoreUrl(item.url); setActiveStoreName(item.name); }}
            />
          )}
          ListFooterComponent={<ClosedStoresSection dark={dark} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

function StoreCard({ store, dark, onPress }: { store: Store; dark: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.card,
        { backgroundColor: dark ? Colors.bgNightCard : Colors.surface },
        Shadow.card,
      ]}
      activeOpacity={0.75}
    >
      <ThemedText size="2xl">{store.icon}</ThemedText>
      <View style={styles.cardInfo}>
        <ThemedText bold size="md">{store.name}</ThemedText>
        <ThemedText variant="muted" size="sm" numberOfLines={2}>{store.description}</ThemedText>
        {store.tag && (
          <View style={styles.tag}>
            <ThemedText size="xs" style={{ color: Colors.accent }}>{store.tag}</ThemedText>
          </View>
        )}
      </View>
      <ThemedText size="xl" variant="muted">›</ThemedText>
    </TouchableOpacity>
  );
}

function ClosedStoresSection({ dark }: { dark: boolean }) {
  return (
    <View style={styles.closedSection}>
      <View style={styles.closedHeader}>
        <ThemedText size="lg">🔒</ThemedText>
        <ThemedText bold size="md" style={{ flex: 1 }}>
          Incompatible stores
        </ThemedText>
      </View>
      <ThemedText variant="muted" size="sm" style={styles.closedSubtitle}>
        These platforms use DRM (Digital Rights Management) that prevents EPUB export. AllBooks cannot open books purchased there.
      </ThemedText>
      {CLOSED_STORES.map((s) => (
        <View
          key={s.name}
          style={[styles.closedCard, { backgroundColor: dark ? Colors.bgNightCard : '#FAF8F5', borderColor: dark ? Colors.borderDark : Colors.border }]}
        >
          <ThemedText bold size="sm">{s.name}</ThemedText>
          <ThemedText variant="muted" size="xs" style={{ marginTop: 2 }}>{s.reason}</ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.xs,
  },
  subtitle: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.md },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: 80, gap: Spacing.md },
  card: {
    flexDirection: 'row', alignItems: 'center',
    padding: Spacing.lg, borderRadius: Radius.md, gap: Spacing.md,
  },
  cardInfo: { flex: 1, gap: 4 },
  tag: {
    alignSelf: 'flex-start',
    borderWidth: 1, borderColor: Colors.accent,
    borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 2,
    marginTop: 4,
  },
  closedSection: { marginTop: Spacing.xl, gap: Spacing.sm },
  closedHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  closedSubtitle: { marginBottom: Spacing.sm },
  closedCard: {
    padding: Spacing.md, borderRadius: Radius.md,
    borderWidth: 1,
  },
  webHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
  },
  backBtn: { padding: Spacing.sm },
});
