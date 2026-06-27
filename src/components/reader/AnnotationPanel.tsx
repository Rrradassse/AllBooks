import React, { useState } from 'react';
import {
  Modal, View, StyleSheet, FlatList, TouchableOpacity,
  TextInput, useColorScheme, Alert,
} from 'react-native';
import { Highlight, Bookmark, MarginNote, HighlightColor, HighlightCategory } from '../../types';
import { ThemedText } from '../common/ThemedText';
import { ThemedView } from '../common/ThemedView';
import { Colors, Radius, Spacing, Typography } from '../../lib/theme';
import { formatDate } from '../../lib/utils';

type Tab = 'highlights' | 'bookmarks' | 'notes';

interface AnnotationPanelProps {
  visible: boolean;
  highlights: Highlight[];
  bookmarks: Bookmark[];
  marginNotes: MarginNote[];
  onNavigate: (cfi: string) => void;
  onUpdateHighlight: (id: string, updates: Partial<Pick<Highlight, 'color' | 'category' | 'note'>>) => void;
  onRemoveHighlight: (id: string) => void;
  onRemoveBookmark: (id: string) => void;
  onRemoveNote: (id: string) => void;
  onExport: () => void;
  onClose: () => void;
}

export function AnnotationPanel({
  visible, highlights, bookmarks, marginNotes,
  onNavigate, onUpdateHighlight, onRemoveHighlight, onRemoveBookmark, onRemoveNote,
  onExport, onClose,
}: AnnotationPanelProps) {
  const [tab, setTab] = useState<Tab>('highlights');
  const dark = useColorScheme() === 'dark';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <ThemedView variant="card" style={styles.sheet}>
        <View style={styles.header}>
          <ThemedText bold size="lg">Annotations</ThemedText>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={onExport} style={styles.exportBtn}>
              <ThemedText size="sm" variant="accent">Export</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose}>
              <ThemedText variant="muted" size="xl">✕</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.tabs}>
          {(['highlights', 'bookmarks', 'notes'] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            >
              <ThemedText
                size="sm"
                style={{ color: tab === t ? Colors.accent : undefined }}
                bold={tab === t}
              >
                {t === 'highlights' ? `Highlights (${highlights.length})`
                  : t === 'bookmarks' ? `Bookmarks (${bookmarks.length})`
                  : `Notes (${marginNotes.length})`}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'highlights' && (
          <FlatList
            data={highlights}
            keyExtractor={(h) => h.id}
            renderItem={({ item }) => (
              <HighlightRow
                highlight={item}
                dark={dark}
                onNavigate={() => { onNavigate(item.cfi); onClose(); }}
                onUpdate={(updates) => onUpdateHighlight(item.id, updates)}
                onRemove={() => {
                  Alert.alert('Remove Highlight', 'Are you sure?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Remove', style: 'destructive', onPress: () => onRemoveHighlight(item.id) },
                  ]);
                }}
              />
            )}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<EmptyState text="No highlights yet" />}
          />
        )}

        {tab === 'bookmarks' && (
          <FlatList
            data={bookmarks}
            keyExtractor={(b) => b.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.listRow}
                onPress={() => { onNavigate(item.cfi); onClose(); }}
              >
                <ThemedText size="lg">🔖</ThemedText>
                <View style={styles.rowContent}>
                  <ThemedText size="sm" bold>{item.label || 'Bookmark'}</ThemedText>
                  <ThemedText variant="muted" size="xs">{item.chapter ?? ''} · {formatDate(item.createdAt)}</ThemedText>
                </View>
                <TouchableOpacity onPress={() => onRemoveBookmark(item.id)} style={styles.delBtn}>
                  <ThemedText variant="muted">✕</ThemedText>
                </TouchableOpacity>
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<EmptyState text="No bookmarks yet" />}
          />
        )}

        {tab === 'notes' && (
          <FlatList
            data={marginNotes}
            keyExtractor={(n) => n.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.listRow}
                onPress={() => { onNavigate(item.cfi); onClose(); }}
              >
                <View style={styles.rowContent}>
                  <ThemedText size="sm" bold numberOfLines={1}>{item.chapter ?? 'Note'}</ThemedText>
                  <ThemedText size="sm" numberOfLines={3}>{item.text}</ThemedText>
                  <ThemedText variant="muted" size="xs">{formatDate(item.createdAt)}</ThemedText>
                </View>
                <TouchableOpacity onPress={() => onRemoveNote(item.id)} style={styles.delBtn}>
                  <ThemedText variant="muted">✕</ThemedText>
                </TouchableOpacity>
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<EmptyState text="No notes yet" />}
          />
        )}
      </ThemedView>
    </Modal>
  );
}

function HighlightRow({ highlight, dark, onNavigate, onUpdate, onRemove }: {
  highlight: Highlight;
  dark: boolean;
  onNavigate: () => void;
  onUpdate: (updates: Partial<Pick<Highlight, 'color' | 'category' | 'note'>>) => void;
  onRemove: () => void;
}) {
  const [editingNote, setEditingNote] = useState(false);
  const [noteText, setNoteText] = useState(highlight.note ?? '');

  const bgColors: Record<HighlightColor, string> = {
    yellow: 'rgba(255,235,59,0.3)',
    green: 'rgba(76,175,80,0.3)',
    blue: 'rgba(33,150,243,0.3)',
    pink: 'rgba(233,30,99,0.3)',
  };

  return (
    <View style={[styles.highlightRow, { backgroundColor: bgColors[highlight.color] }]}>
      <TouchableOpacity onPress={onNavigate}>
        <ThemedText size="sm" numberOfLines={3} style={styles.highlightText}>
          "{highlight.text}"
        </ThemedText>
        <ThemedText variant="muted" size="xs" style={{ marginTop: 4 }}>
          {highlight.category} · {formatDate(highlight.createdAt)}
        </ThemedText>
      </TouchableOpacity>

      <View style={styles.colorRow}>
        {(['yellow', 'green', 'blue', 'pink'] as HighlightColor[]).map((c) => (
          <TouchableOpacity
            key={c}
            onPress={() => onUpdate({ color: c })}
            style={[
              styles.colorDot,
              { backgroundColor: bgColors[c].replace('0.3', '0.8') },
              highlight.color === c && styles.colorDotActive,
            ]}
          />
        ))}
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={() => setEditingNote(!editingNote)} style={styles.noteBtn}>
          <ThemedText size="xs" variant="accent">{highlight.note ? '✏️ Note' : '+ Note'}</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity onPress={onRemove} style={styles.delBtn}>
          <ThemedText variant="muted" size="sm">✕</ThemedText>
        </TouchableOpacity>
      </View>

      {editingNote && (
        <View>
          <TextInput
            style={[styles.noteInput, {
              color: dark ? Colors.textNight : Colors.textDay,
              borderColor: dark ? Colors.borderDark : Colors.border,
            }]}
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Add a note..."
            placeholderTextColor={Colors.muted}
            multiline
          />
          <TouchableOpacity
            onPress={() => { onUpdate({ note: noteText }); setEditingNote(false); }}
            style={styles.saveBtn}
          >
            <ThemedText size="sm" style={{ color: '#fff' }}>Save</ThemedText>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <ThemedText variant="muted" size="md">{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    maxHeight: '80%',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  exportBtn: { paddingHorizontal: Spacing.sm },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  tabBtn: {
    flex: 1, alignItems: 'center', paddingVertical: Spacing.md,
  },
  tabBtnActive: { borderBottomWidth: 2, borderColor: Colors.accent },
  list: { paddingBottom: 40 },
  listRow: {
    flexDirection: 'row', padding: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
    alignItems: 'flex-start', gap: Spacing.sm,
  },
  rowContent: { flex: 1, gap: 2 },
  delBtn: { padding: Spacing.sm },
  highlightRow: {
    padding: Spacing.md,
    margin: Spacing.sm,
    borderRadius: Radius.md,
    gap: Spacing.sm,
  },
  highlightText: { fontStyle: 'italic' },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  colorDot: {
    width: 20, height: 20, borderRadius: 10,
  },
  colorDotActive: { borderWidth: 2, borderColor: Colors.accent },
  noteBtn: {},
  noteInput: {
    borderWidth: 1, borderRadius: Radius.sm,
    padding: Spacing.sm, marginTop: Spacing.sm,
    fontSize: Typography.scale.sm, minHeight: 60,
  },
  saveBtn: {
    backgroundColor: Colors.accent, alignSelf: 'flex-end',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.sm, marginTop: Spacing.xs,
  },
  empty: { padding: Spacing['2xl'], alignItems: 'center' },
});
