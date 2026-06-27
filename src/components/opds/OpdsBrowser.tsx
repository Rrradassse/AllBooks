import React, { useState, useCallback } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity, Image, ActivityIndicator,
  useColorScheme,
} from 'react-native';
import { OpdsEntry, OpdsCatalog } from '../../types';
import { ThemedText } from '../common/ThemedText';
import { ThemedView } from '../common/ThemedView';
import { Colors, Radius, Shadow, Spacing } from '../../lib/theme';
import { fetchOpdsFeed } from '../../lib/opds/client';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface OpdsBrowserProps {
  catalog: OpdsCatalog;
  onDownload: (entry: OpdsEntry) => void;
}

export function OpdsBrowser({ catalog, onDownload }: OpdsBrowserProps) {
  const [entries, setEntries] = useState<OpdsEntry[]>([]);
  const [nextUrl, setNextUrl] = useState<string | undefined>(catalog.url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dark = useColorScheme() === 'dark';

  const loadMore = useCallback(async () => {
    if (!nextUrl || loading) return;
    setLoading(true);
    setError(null);
    try {
      const feed = await fetchOpdsFeed(nextUrl, catalog.id);
      setEntries((prev) => [...prev, ...feed.entries]);
      setNextUrl(feed.nextUrl);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [nextUrl, loading, catalog.id]);

  React.useEffect(() => {
    loadMore();
  }, []);

  return (
    <FlatList
      data={entries}
      keyExtractor={(item, i) => `${item.id}-${i}`}
      renderItem={({ item }) => (
        <OpdsEntryCard entry={item} dark={dark} onDownload={() => onDownload(item)} />
      )}
      onEndReached={loadMore}
      onEndReachedThreshold={0.3}
      ListFooterComponent={
        loading ? <LoadingSpinner message="Loading..." /> :
        error ? <ThemedText style={styles.errorText} variant="muted">{error}</ThemedText> :
        nextUrl ? (
          <TouchableOpacity onPress={loadMore} style={styles.loadMoreBtn}>
            <ThemedText variant="accent">Load more</ThemedText>
          </TouchableOpacity>
        ) : null
      }
      contentContainerStyle={styles.list}
    />
  );
}

function OpdsEntryCard({ entry, dark, onDownload }: {
  entry: OpdsEntry; dark: boolean; onDownload: () => void;
}) {
  return (
    <ThemedView variant="card" style={[styles.card, Shadow.card]}>
      {entry.coverUrl && (
        <Image source={{ uri: entry.coverUrl }} style={styles.cover} resizeMode="cover" />
      )}
      <View style={styles.info}>
        <ThemedText bold size="md" numberOfLines={2}>{entry.title}</ThemedText>
        {entry.author && (
          <ThemedText variant="muted" size="sm" numberOfLines={1}>{entry.author}</ThemedText>
        )}
        {entry.summary && (
          <ThemedText size="sm" numberOfLines={3} style={styles.summary}>{entry.summary}</ThemedText>
        )}
        {entry.categories && (
          <View style={styles.tags}>
            {entry.categories.slice(0, 3).map((cat, i) => (
              <View key={i} style={[styles.tag, { backgroundColor: dark ? Colors.bgNightCard : Colors.border }]}>
                <ThemedText size="xs">{cat}</ThemedText>
              </View>
            ))}
          </View>
        )}
        {entry.downloadUrl && (
          <TouchableOpacity onPress={onDownload} style={styles.downloadBtn}>
            <ThemedText style={{ color: '#fff' }} size="sm" bold>⬇ Download EPUB</ThemedText>
          </TouchableOpacity>
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.md, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    overflow: 'hidden',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  cover: { width: 72, height: 108, borderRadius: Radius.sm },
  info: { flex: 1, gap: Spacing.xs },
  summary: { marginTop: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  tag: {
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: Radius.full,
  },
  downloadBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  errorText: { textAlign: 'center', padding: Spacing.lg },
  loadMoreBtn: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
});
