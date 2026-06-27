import React, { useState } from 'react';
import {
  View, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, ScrollView, Alert, useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { ThemedView } from '../../src/components/common/ThemedView';
import { ThemedText } from '../../src/components/common/ThemedText';
import { LoadingSpinner } from '../../src/components/common/LoadingSpinner';
import { Colors, Radius, Spacing } from '../../src/lib/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signUp, isLoading, error } = useAuthStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const dark = useColorScheme() === 'dark';

  const inputStyle = [
    styles.input,
    {
      color: dark ? Colors.textNight : Colors.textDay,
      backgroundColor: dark ? Colors.bgNightCard : '#F0ECE6',
      borderColor: dark ? Colors.borderDark : Colors.border,
    },
  ];

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password, displayName.trim() || undefined);
      }
      router.back();
    } catch (err) {
      Alert.alert('Error', String(err));
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ThemedText variant="title" size="3xl" bold style={styles.logo}>AllBooks</ThemedText>
          <ThemedText variant="muted" size="md" style={styles.subtitle}>
            {mode === 'login' ? 'Sign in to sync your library' : 'Create a free account'}
          </ThemedText>

          {mode === 'register' && (
            <TextInput
              style={inputStyle}
              placeholder="Display name (optional)"
              placeholderTextColor={Colors.muted}
              value={displayName}
              onChangeText={setDisplayName}
            />
          )}
          <TextInput
            style={inputStyle}
            placeholder="Email"
            placeholderTextColor={Colors.muted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <TextInput
            style={inputStyle}
            placeholder="Password"
            placeholderTextColor={Colors.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />

          {error && (
            <ThemedText style={styles.errorText}>{error}</ThemedText>
          )}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isLoading}
            style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
          >
            {isLoading
              ? <LoadingSpinner size="small" />
              : <ThemedText style={{ color: '#fff' }} bold size="md">
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </ThemedText>
            }
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMode(mode === 'login' ? 'register' : 'login')}
            style={styles.switchMode}
          >
            <ThemedText variant="muted" size="sm">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <ThemedText variant="accent" size="sm">
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </ThemedText>
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity onPress={router.back} style={styles.skipBtn}>
            <ThemedText variant="muted" size="sm">Skip — use without account</ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  logo: { textAlign: 'center', marginBottom: Spacing.xs },
  subtitle: { textAlign: 'center', marginBottom: Spacing.lg },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  errorText: { color: Colors.error, textAlign: 'center' },
  submitBtn: {
    backgroundColor: Colors.accent,
    padding: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  submitBtnDisabled: { opacity: 0.6 },
  switchMode: { alignItems: 'center', paddingVertical: Spacing.sm },
  skipBtn: { alignItems: 'center', paddingVertical: Spacing.sm },
});
