import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../src/store/settingsStore';
import { useAuthStore } from '../src/store/authStore';
import { useLibraryStore } from '../src/store/libraryStore';
import { Colors } from '../src/lib/theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { loadSettings } = useSettingsStore();
  const { initialize: initAuth } = useAuthStore();
  const { loadLibrary } = useLibraryStore();

  useEffect(() => {
    Promise.all([loadSettings(), initAuth(), loadLibrary()]);
  }, []);

  const dark = colorScheme === 'dark';

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: dark ? Colors.bgNight : Colors.bgDay },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="reader/[bookId]"
          options={{ headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="book/[bookId]"
          options={{ headerShown: true, title: '', headerTransparent: true }}
        />
        <Stack.Screen name="auth/login" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}
