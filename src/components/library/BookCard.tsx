import React from 'react';
import {
  TouchableOpacity, View, StyleSheet, Image, useColorScheme
} from 'react-native';
import { Book } from '../../types';
import { ThemedText } from '../common/ThemedText';
import { Colors, Radius, Shadow, Spacing } from '../../lib/theme';

interface BookCardProps {
  book: Book;
  onPress: () => void;
  onLongPress?: () => void;
  size?: 'grid' | 'list';
}

const COVER_WIDTH = 100;
const COVER_HEIGHT = 148;

export function BookCard({ book, onPress, onLongPress, size = 'grid' }: BookCardProps) {
  const dark = useColorScheme() === 'dark';

  if (size === 'list') {
    return (
      <TouchableOpacity
        onPress={onPress}
        onLongPress={onLongPress}
        style={[styles.listItem, { backgroundColor: dark ? Colors.bgNightCard : Colors.surface }]}
        activeOpacity={0.7}
      >
        <BookCover book={book} width={60} height={89} />
        <View style={styles.listInfo}>
          <ThemedText bold size="md" numberOfLines={2}>{book.title}</ThemedText>
          <ThemedText variant="muted" size="sm" numberOfLines={1}>{book.author}</ThemedText>
          {book.status !== 'to_read' && (
            <StatusBadge status={book.status} />
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.gridItem}
      activeOpacity={0.75}
    >
      <View style={[styles.coverWrapper, Shadow.book]}>
        <BookCover book={book} width={COVER_WIDTH} height={COVER_HEIGHT} />
      </View>
      <ThemedText size="sm" bold numberOfLines={2} style={styles.gridTitle}>
        {book.title}
      </ThemedText>
      <ThemedText variant="muted" size="xs" numberOfLines={1}>
        {book.author}
      </ThemedText>
    </TouchableOpacity>
  );
}

function BookCover({ book, width, height }: { book: Book; width: number; height: number }) {
  const dark = useColorScheme() === 'dark';
  const coverUri = book.coverBase64
    ? `data:image/jpeg;base64,${book.coverBase64}`
    : book.coverUrl;

  if (coverUri) {
    return (
      <Image
        source={{ uri: coverUri }}
        style={[styles.cover, { width, height, borderRadius: Radius.sm }]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.cover,
        styles.coverPlaceholder,
        { width, height, backgroundColor: dark ? '#3A3A5E' : Colors.accentLight },
      ]}
    >
      <ThemedText size="xs" style={{ color: '#fff', textAlign: 'center', padding: 4 }} numberOfLines={3}>
        {book.title}
      </ThemedText>
    </View>
  );
}

function StatusBadge({ status }: { status: Book['status'] }) {
  const label = status === 'reading' ? 'Reading' : 'Finished';
  const bg = status === 'reading' ? Colors.accent : Colors.success;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <ThemedText size="xs" style={{ color: '#fff' }}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  gridItem: {
    width: COVER_WIDTH + 8,
    margin: Spacing.sm,
    alignItems: 'center',
  },
  coverWrapper: {
    borderRadius: Radius.sm,
  },
  cover: {
    borderRadius: Radius.sm,
  },
  coverPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    marginTop: Spacing.xs,
    textAlign: 'center',
    width: COVER_WIDTH + 8,
  },
  listItem: {
    flexDirection: 'row',
    padding: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.xs,
    borderRadius: Radius.md,
    ...Shadow.card,
  },
  listInfo: {
    flex: 1,
    marginLeft: Spacing.md,
    justifyContent: 'center',
    gap: 4,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    marginTop: 4,
  },
});
