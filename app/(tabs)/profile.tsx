import React, { useState } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Switch, ScrollView,
  TextInput, Alert, useColorScheme, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { ThemedView } from '../../src/components/common/ThemedView';
import { ThemedText } from '../../src/components/common/ThemedText';
import { LoadingSpinner } from '../../src/components/common/LoadingSpinner';
import { Colors, Radius, Shadow, Spacing } from '../../src/lib/theme';
import { syncAll } from '../../src/lib/supabase/sync';

export default function ProfileScreen() {
  const { user, signOut, isLoading } = useAuthStore();
  const { appSettings, updateAppSettings } = useSettingsStore();
  const [syncing, setSyncing] = useState(false);
  const dark = useColorScheme() === 'dark';

  const handleSync = async () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to sync your library.');
      return;
    }
    setSyncing(true);
    try {
      const result = await syncAll(user.id);
      Alert.alert(
        'Sync Complete',
        `Pushed: ${result.pushed} items\nPulled: ${result.pulled} items${result.conflicts.length ? `\nConflicts resolved: ${result.conflicts.length}` : ''}`
      );
    } catch (err) {
      Alert.alert('Sync Error', String(err));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ThemedText variant="title" size="2xl" bold style={styles.title}>Profile</ThemedText>

          {/* Account */}
          <Section title="Account">
            {user ? (
              <View style={styles.accountCard}>
                <View style={styles.avatar}>
                  <ThemedText size="xl" style={{ color: '#fff' }}>
                    {(user.displayName ?? user.email)[0].toUpperCase()}
                  </ThemedText>
                </View>
                <View style={styles.accountInfo}>
                  <ThemedText bold size="md">{user.displayName ?? 'Reader'}</ThemedText>
                  <ThemedText variant="muted" size="sm">{user.email}</ThemedText>
                </View>
                <TouchableOpacity
                  onPress={() => Alert.alert('Sign Out', 'Are you sure?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Sign Out', style: 'destructive', onPress: signOut },
                  ])}
                >
                  <ThemedText size="sm" style={{ color: Colors.error }}>Sign Out</ThemedText>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {/* TODO: route to auth */}}
                style={styles.signInBtn}
              >
                <ThemedText style={{ color: '#fff' }} bold>Sign In / Create Account</ThemedText>
              </TouchableOpacity>
            )}
          </Section>

          {/* Sync */}
          <Section title="Sync">
            <SettingRow
              label="Sync on Wi-Fi only"
              right={
                <Switch
                  value={appSettings.syncOnWifi}
                  onValueChange={(v) => updateAppSettings({ syncOnWifi: v })}
                  trackColor={{ true: Colors.accent }}
                />
              }
            />
            <TouchableOpacity
              onPress={handleSync}
              disabled={syncing}
              style={[styles.syncBtn, syncing && styles.syncBtnDisabled]}
            >
              {syncing
                ? <LoadingSpinner size="small" />
                : <ThemedText style={{ color: '#fff' }} bold>Sync Now</ThemedText>
              }
            </TouchableOpacity>
            {!user && (
              <ThemedText variant="muted" size="xs" style={styles.syncNote}>
                Sign in to enable multi-device sync via Supabase.
              </ThemedText>
            )}
          </Section>

          {/* Reading preferences */}
          <Section title="Reading">
            <SettingRow
              label="Auto night mode"
              right={
                <Switch
                  value={appSettings.autoNightMode}
                  onValueChange={(v) => updateAppSettings({ autoNightMode: v })}
                  trackColor={{ true: Colors.accent }}
                />
              }
            />
            {appSettings.autoNightMode && (
              <View style={styles.timeRow}>
                <ThemedText size="sm" variant="muted">Night: {appSettings.nightModeStart} – {appSettings.nightModeEnd}</ThemedText>
              </View>
            )}
            <SettingRow
              label="Keep screen on while reading"
              right={
                <Switch
                  value={appSettings.keepScreenOn}
                  onValueChange={(v) => updateAppSettings({ keepScreenOn: v })}
                  trackColor={{ true: Colors.accent }}
                />
              }
            />
          </Section>

          {/* AI Features */}
          <Section title="AI Features (Phase 2)">
            <ThemedText variant="muted" size="sm" style={styles.aiNote}>
              AI features (contextual summary, text explanation, character Q&A) require a free API key from Gemini or Mistral. No data is shared without your key.
            </ThemedText>
            <SettingRow label="AI Provider" />
            <View style={styles.providerRow}>
              {(['gemini', 'mistral'] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => updateAppSettings({ aiProvider: p })}
                  style={[
                    styles.providerBtn,
                    appSettings.aiProvider === p && styles.providerBtnActive,
                  ]}
                >
                  <ThemedText size="sm" style={appSettings.aiProvider === p ? { color: '#fff' } : {}}>
                    {p === 'gemini' ? 'Gemini (Google)' : 'Mistral'}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[
                styles.apiKeyInput,
                {
                  color: dark ? Colors.textNight : Colors.textDay,
                  borderColor: dark ? Colors.borderDark : Colors.border,
                },
              ]}
              placeholder="Paste your free API key here"
              placeholderTextColor={Colors.muted}
              value={appSettings.aiApiKey ?? ''}
              onChangeText={(v) => updateAppSettings({ aiApiKey: v })}
              secureTextEntry
              autoCapitalize="none"
            />
            <ThemedText variant="muted" size="xs">
              Get a free Gemini key at ai.google.dev · 60 req/min free tier
            </ThemedText>
          </Section>

          {/* About */}
          <Section title="About">
            <ThemedText size="sm" variant="muted" style={styles.about}>
              AllBooks v1.0.0 — Open source ebook reader.{'\n'}
              No ads. No tracking. Your books stay on your device.{'\n\n'}
              Powered by Supabase (sync), epub.js (reader), and Wiktionary (dictionary).
            </ThemedText>
          </Section>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText bold size="sm" variant="muted" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </ThemedText>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

function SettingRow({ label, right }: { label: string; right?: React.ReactNode }) {
  return (
    <View style={styles.settingRow}>
      <ThemedText size="md" style={{ flex: 1 }}>{label}</ThemedText>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scroll: { padding: Spacing.lg, gap: Spacing.xl, paddingBottom: 100 },
  title: { marginBottom: Spacing.sm },
  section: { gap: Spacing.sm },
  sectionTitle: { letterSpacing: 0.8, marginBottom: 4 },
  sectionContent: {
    gap: Spacing.sm,
  },
  accountCard: {
    flexDirection: 'row', alignItems: 'center',
    gap: Spacing.md, padding: Spacing.md,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  accountInfo: { flex: 1 },
  signInBtn: {
    backgroundColor: Colors.accent,
    padding: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  syncBtn: {
    backgroundColor: Colors.accent,
    padding: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  syncBtnDisabled: { opacity: 0.6 },
  syncNote: { marginTop: 4 },
  timeRow: { paddingHorizontal: Spacing.sm },
  aiNote: { marginBottom: Spacing.sm },
  providerRow: { flexDirection: 'row', gap: Spacing.sm },
  providerBtn: {
    flex: 1, padding: Spacing.sm, borderRadius: Radius.md,
    alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  providerBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  apiKeyInput: {
    borderWidth: 1, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    fontSize: 14,
  },
  about: { lineHeight: 22 },
});
