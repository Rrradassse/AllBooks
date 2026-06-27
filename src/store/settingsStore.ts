import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, ReaderSettings, DEFAULT_APP_SETTINGS, DEFAULT_READER_SETTINGS } from '../types';

const SETTINGS_KEY = '@allbooks/app_settings';
const READER_SETTINGS_KEY = '@allbooks/reader_settings';

interface SettingsStore {
  appSettings: AppSettings;
  readerSettings: ReaderSettings;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  updateAppSettings: (updates: Partial<AppSettings>) => Promise<void>;
  updateReaderSettings: (updates: Partial<ReaderSettings>) => Promise<void>;
  resetReaderSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  appSettings: DEFAULT_APP_SETTINGS,
  readerSettings: DEFAULT_READER_SETTINGS,
  isLoaded: false,

  loadSettings: async () => {
    try {
      const [appRaw, readerRaw] = await Promise.all([
        AsyncStorage.getItem(SETTINGS_KEY),
        AsyncStorage.getItem(READER_SETTINGS_KEY),
      ]);
      set({
        appSettings: appRaw ? { ...DEFAULT_APP_SETTINGS, ...JSON.parse(appRaw) } : DEFAULT_APP_SETTINGS,
        readerSettings: readerRaw ? { ...DEFAULT_READER_SETTINGS, ...JSON.parse(readerRaw) } : DEFAULT_READER_SETTINGS,
        isLoaded: true,
      });
    } catch {
      set({ isLoaded: true });
    }
  },

  updateAppSettings: async (updates) => {
    const next = { ...get().appSettings, ...updates };
    set({ appSettings: next });
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  },

  updateReaderSettings: async (updates) => {
    const next = { ...get().readerSettings, ...updates };
    set({ readerSettings: next });
    await AsyncStorage.setItem(READER_SETTINGS_KEY, JSON.stringify(next));
  },

  resetReaderSettings: async () => {
    set({ readerSettings: DEFAULT_READER_SETTINGS });
    await AsyncStorage.setItem(READER_SETTINGS_KEY, JSON.stringify(DEFAULT_READER_SETTINGS));
  },
}));
