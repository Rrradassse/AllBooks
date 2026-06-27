import React, { useState } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Modal, ScrollView,
  Slider, useColorScheme, Switch, TextInput,
} from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { ThemedView } from '../common/ThemedView';
import { Colors, Radius, Shadow, Spacing, Typography } from '../../lib/theme';
import { ReaderSettings, ThemeMode, ScrollMode, THEME_PRESETS } from '../../types';
import { Spacing as S } from '../../lib/theme';

interface ReaderControlsProps {
  visible: boolean;
  settings: ReaderSettings;
  bookTitle: string;
  chapterTitle?: string;
  percentage: number;
  onClose: () => void;
  onSettingsChange: (updates: Partial<ReaderSettings>) => void;
  onShowToc: () => void;
  onShowAnnotations: () => void;
  onBookmark: () => void;
  onSearch: (query: string) => void;
  onBack: () => void;
}

export function ReaderControls({
  visible,
  settings,
  bookTitle,
  chapterTitle,
  percentage,
  onClose,
  onSettingsChange,
  onShowToc,
  onShowAnnotations,
  onBookmark,
  onSearch,
  onBack,
}: ReaderControlsProps) {
  const [tab, setTab] = useState<'main' | 'settings' | 'search'>('main');
  const [searchQuery, setSearchQuery] = useState('');
  const dark = useColorScheme() === 'dark';

  if (!visible) return null;

  const headerBg = dark ? Colors.bgNightCard : Colors.surface;
  const footerBg = headerBg;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Top bar */}
      <ThemedView variant="card" style={[styles.topBar, Shadow.card]}>
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
          <ThemedText size="xl">‹</ThemedText>
        </TouchableOpacity>
        <View style={styles.topCenter}>
          <ThemedText bold numberOfLines={1} size="md">{bookTitle}</ThemedText>
          {chapterTitle && (
            <ThemedText variant="muted" size="xs" numberOfLines={1}>{chapterTitle}</ThemedText>
          )}
        </View>
        <TouchableOpacity onPress={onBookmark} style={styles.iconBtn}>
          <ThemedText size="xl">🔖</ThemedText>
        </TouchableOpacity>
      </ThemedView>

      {/* Bottom bar */}
      <ThemedView variant="card" style={[styles.bottomBar, Shadow.card]}>
        <View style={styles.progressRow}>
          <ThemedText variant="muted" size="xs">{Math.round(percentage)}%</ThemedText>
        </View>
        <View style={styles.bottomActions}>
          <ToolBtn icon="≡" label="Contents" onPress={onShowToc} />
          <ToolBtn icon="✏️" label="Notes" onPress={onShowAnnotations} />
          <ToolBtn icon="🔍" label="Search" onPress={() => setTab('search')} />
          <ToolBtn icon="⚙️" label="Settings" onPress={() => setTab('settings')} />
        </View>
      </ThemedView>

      {/* Settings panel */}
      {tab === 'settings' && (
        <Modal transparent animationType="slide" onRequestClose={() => setTab('main')}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => setTab('main')}
          />
          <ThemedView variant="card" style={styles.panel}>
            <PanelHeader title="Reading Settings" onClose={() => setTab('main')} />
            <ScrollView style={styles.panelScroll} contentContainerStyle={styles.panelContent}>
              {/* Font size */}
              <SettingRow label={`Font Size: ${settings.fontSize}px`}>
                <Slider
                  minimumValue={12}
                  maximumValue={32}
                  step={1}
                  value={settings.fontSize}
                  onValueChange={(v) => onSettingsChange({ fontSize: v })}
                  minimumTrackTintColor={Colors.accent}
                  thumbTintColor={Colors.accent}
                  style={styles.slider}
                />
              </SettingRow>

              {/* Line height */}
              <SettingRow label={`Line Height: ${settings.lineHeight.toFixed(1)}`}>
                <Slider
                  minimumValue={1.0}
                  maximumValue={2.5}
                  step={0.1}
                  value={settings.lineHeight}
                  onValueChange={(v) => onSettingsChange({ lineHeight: Math.round(v * 10) / 10 })}
                  minimumTrackTintColor={Colors.accent}
                  thumbTintColor={Colors.accent}
                  style={styles.slider}
                />
              </SettingRow>

              {/* Margins */}
              <SettingRow label={`Margin: ${settings.marginHorizontal}px`}>
                <Slider
                  minimumValue={0}
                  maximumValue={64}
                  step={4}
                  value={settings.marginHorizontal}
                  onValueChange={(v) => onSettingsChange({ marginHorizontal: v })}
                  minimumTrackTintColor={Colors.accent}
                  thumbTintColor={Colors.accent}
                  style={styles.slider}
                />
              </SettingRow>

              {/* Font family */}
              <SettingRow label="Font">
                <View style={styles.optionRow}>
                  {(['serif', 'sans-serif', 'monospace'] as const).map((f) => (
                    <FontChip
                      key={f}
                      font={f}
                      active={settings.fontFamily === f}
                      onPress={() => onSettingsChange({ fontFamily: f })}
                    />
                  ))}
                </View>
              </SettingRow>

              {/* Theme */}
              <SettingRow label="Theme">
                <View style={styles.optionRow}>
                  {(['day', 'sepia', 'night'] as ThemeMode[]).map((t) => (
                    <ThemeChip
                      key={t}
                      theme={t}
                      active={settings.theme === t}
                      onPress={() => {
                        const preset = THEME_PRESETS[t];
                        onSettingsChange({
                          theme: t,
                          backgroundColor: preset.backgroundColor,
                          textColor: preset.textColor,
                        });
                      }}
                    />
                  ))}
                </View>
              </SettingRow>

              {/* Scroll mode */}
              <SettingRow label="Scroll mode">
                <View style={styles.optionRow}>
                  {(['paginated', 'scrolled'] as ScrollMode[]).map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => onSettingsChange({ scrollMode: m })}
                      style={[
                        styles.chip,
                        { backgroundColor: settings.scrollMode === m ? Colors.accent : (dark ? Colors.bgNightCard : '#EEEAE4') },
                      ]}
                    >
                      <ThemedText size="sm" style={{ color: settings.scrollMode === m ? '#fff' : undefined }}>
                        {m === 'paginated' ? 'Pages' : 'Scroll'}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </SettingRow>
            </ScrollView>
          </ThemedView>
        </Modal>
      )}

      {/* Search panel */}
      {tab === 'search' && (
        <Modal transparent animationType="slide" onRequestClose={() => setTab('main')}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setTab('main')} />
          <ThemedView variant="card" style={styles.panel}>
            <PanelHeader title="Search in Book" onClose={() => setTab('main')} />
            <View style={styles.searchRow}>
              <TextInput
                style={[
                  styles.searchInput,
                  { color: dark ? Colors.textNight : Colors.textDay, borderColor: dark ? Colors.borderDark : Colors.border },
                ]}
                placeholder="Search..."
                placeholderTextColor={Colors.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={() => { onSearch(searchQuery); setTab('main'); }}
                returnKeyType="search"
                autoFocus
              />
              <TouchableOpacity
                onPress={() => { onSearch(searchQuery); setTab('main'); }}
                style={styles.searchBtn}
              >
                <ThemedText style={{ color: '#fff' }} bold>Search</ThemedText>
              </TouchableOpacity>
            </View>
          </ThemedView>
        </Modal>
      )}
    </View>
  );
}

function ToolBtn({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.toolBtn}>
      <ThemedText size="xl">{icon}</ThemedText>
      <ThemedText variant="muted" size="xs">{label}</ThemedText>
    </TouchableOpacity>
  );
}

function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View style={styles.panelHeader}>
      <ThemedText bold size="lg">{title}</ThemedText>
      <TouchableOpacity onPress={onClose}>
        <ThemedText size="xl" variant="muted">✕</ThemedText>
      </TouchableOpacity>
    </View>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.settingRow}>
      <ThemedText size="sm" variant="muted" style={styles.settingLabel}>{label}</ThemedText>
      {children}
    </View>
  );
}

function FontChip({ font, active, onPress }: { font: string; active: boolean; onPress: () => void }) {
  const dark = useColorScheme() === 'dark';
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? Colors.accent : (dark ? Colors.bgNightCard : '#EEEAE4') }]}
    >
      <ThemedText
        size="sm"
        style={{ fontFamily: font, color: active ? '#fff' : undefined }}
      >
        {font === 'serif' ? 'Serif' : font === 'sans-serif' ? 'Sans' : 'Mono'}
      </ThemedText>
    </TouchableOpacity>
  );
}

function ThemeChip({ theme, active, onPress }: { theme: ThemeMode; active: boolean; onPress: () => void }) {
  const preset = THEME_PRESETS[theme];
  const label = theme === 'day' ? '☀️' : theme === 'sepia' ? '📜' : '🌙';
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: preset.backgroundColor,
          borderWidth: active ? 2 : 1,
          borderColor: active ? Colors.accent : Colors.border,
        },
      ]}
    >
      <ThemedText size="sm" style={{ color: preset.textColor }}>{label} {theme}</ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  topBar: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  topCenter: { flex: 1, alignItems: 'center' },
  iconBtn: { padding: Spacing.sm },
  bottomBar: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    paddingBottom: 32,
    paddingTop: Spacing.sm,
  },
  progressRow: { alignItems: 'center', marginBottom: 4 },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.lg,
  },
  toolBtn: { alignItems: 'center', padding: Spacing.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  panel: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    maxHeight: '70%',
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  panelScroll: { flex: 1 },
  panelContent: { padding: Spacing.lg, gap: Spacing.lg },
  settingRow: { gap: Spacing.sm },
  settingLabel: { marginBottom: 4 },
  slider: { width: '100%', height: 32 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  searchRow: {
    flexDirection: 'row',
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: Typography.scale.base,
  },
  searchBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    justifyContent: 'center',
  },
});
