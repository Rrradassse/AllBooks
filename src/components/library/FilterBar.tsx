import React from 'react';
import { ScrollView, TouchableOpacity, StyleSheet, View, useColorScheme } from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { Colors, Radius, Spacing } from '../../lib/theme';
import { ReadingStatus } from '../../types';

export type LibraryFilter = {
  status?: ReadingStatus | 'all';
  genre?: string;
  language?: string;
  collection?: string;
};

export type LibrarySortKey = 'addedAt' | 'title' | 'author' | 'lastOpenedAt';

interface FilterBarProps {
  filter: LibraryFilter;
  sortKey: LibrarySortKey;
  collections: string[];
  onFilterChange: (filter: LibraryFilter) => void;
  onSortChange: (sort: LibrarySortKey) => void;
  onToggleLayout: () => void;
  isGrid: boolean;
}

const STATUS_OPTIONS: Array<{ label: string; value: ReadingStatus | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'To Read', value: 'to_read' },
  { label: 'Reading', value: 'reading' },
  { label: 'Finished', value: 'finished' },
];

export function FilterBar({
  filter,
  sortKey,
  collections,
  onFilterChange,
  onSortChange,
  onToggleLayout,
  isGrid,
}: FilterBarProps) {
  const dark = useColorScheme() === 'dark';

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scroll}
      >
        {STATUS_OPTIONS.map((opt) => {
          const active = (filter.status ?? 'all') === opt.value;
          return (
            <Chip
              key={opt.value}
              label={opt.label}
              active={active}
              dark={dark}
              onPress={() => onFilterChange({ ...filter, status: opt.value })}
            />
          );
        })}
        {collections.map((col) => {
          const active = filter.collection === col;
          return (
            <Chip
              key={col}
              label={col}
              active={active}
              dark={dark}
              onPress={() => onFilterChange({ ...filter, collection: active ? undefined : col })}
            />
          );
        })}
      </ScrollView>

      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(['addedAt', 'title', 'author', 'lastOpenedAt'] as LibrarySortKey[]).map((key) => (
            <Chip
              key={key}
              label={sortLabels[key]}
              active={sortKey === key}
              dark={dark}
              onPress={() => onSortChange(key)}
              small
            />
          ))}
        </ScrollView>
        <TouchableOpacity onPress={onToggleLayout} style={styles.layoutBtn}>
          <ThemedText size="lg">{isGrid ? '☰' : '⊞'}</ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const sortLabels: Record<LibrarySortKey, string> = {
  addedAt: 'Date Added',
  title: 'Title',
  author: 'Author',
  lastOpenedAt: 'Last Read',
};

function Chip({ label, active, dark, onPress, small }: {
  label: string; active: boolean; dark: boolean; onPress: () => void; small?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        small && styles.chipSmall,
        {
          backgroundColor: active ? Colors.accent : (dark ? Colors.bgNightCard : '#EEEAE4'),
        },
      ]}
    >
      <ThemedText
        size={small ? 'xs' : 'sm'}
        style={{ color: active ? '#fff' : undefined }}
      >
        {label}
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingVertical: Spacing.sm },
  scrollContent: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full,
  },
  chipSmall: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
  },
  layoutBtn: {
    paddingHorizontal: Spacing.lg,
  },
});
