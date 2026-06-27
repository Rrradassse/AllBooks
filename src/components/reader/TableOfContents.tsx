import React from 'react';
import {
  Modal, View, StyleSheet, FlatList, TouchableOpacity, useColorScheme,
} from 'react-native';
import { TocItem } from '../../store/readerStore';
import { ThemedText } from '../common/ThemedText';
import { ThemedView } from '../common/ThemedView';
import { Colors, Radius, Spacing } from '../../lib/theme';

interface TableOfContentsProps {
  visible: boolean;
  toc: TocItem[];
  currentChapter?: string;
  onNavigate: (href: string) => void;
  onClose: () => void;
}

export function TableOfContents({ visible, toc, currentChapter, onNavigate, onClose }: TableOfContentsProps) {
  const dark = useColorScheme() === 'dark';

  const flattenToc = (items: TocItem[]): TocItem[] =>
    items.flatMap((item) => [item, ...flattenToc(item.children ?? [])]);

  const flatToc = flattenToc(toc);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <ThemedView variant="card" style={styles.sheet}>
        <View style={styles.header}>
          <ThemedText bold size="lg">Table of Contents</ThemedText>
          <TouchableOpacity onPress={onClose}>
            <ThemedText variant="muted" size="xl">✕</ThemedText>
          </TouchableOpacity>
        </View>
        <FlatList
          data={flatToc}
          keyExtractor={(item, i) => `${item.id}-${i}`}
          renderItem={({ item }) => (
            <TocRow
              item={item}
              active={item.href === currentChapter}
              dark={dark}
              onPress={() => { onNavigate(item.href); onClose(); }}
            />
          )}
          contentContainerStyle={styles.list}
        />
      </ThemedView>
    </Modal>
  );
}

function TocRow({ item, active, dark, onPress }: {
  item: TocItem; active: boolean; dark: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.row,
        { paddingLeft: Spacing.lg + item.level * Spacing.lg },
        active && { backgroundColor: dark ? Colors.accentDark : Colors.accentLight + '33' },
      ]}
    >
      <ThemedText
        size={item.level === 0 ? 'md' : 'sm'}
        bold={item.level === 0}
        variant={active ? 'accent' : 'body'}
        numberOfLines={2}
      >
        {item.label}
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    maxHeight: '75%',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  list: { paddingBottom: 40 },
  row: {
    paddingVertical: Spacing.md,
    paddingRight: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
});
