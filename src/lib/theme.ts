import { StyleSheet } from 'react-native';

export const Colors = {
  // Brand
  accent: '#4A6FA5',
  accentLight: '#7BA3D0',
  accentDark: '#2E4F7A',

  // Day mode
  bgDay: '#F7F3EE',
  bgSepia: '#F4ECD8',
  textDay: '#2C2C2C',
  textSepia: '#3B2F1E',

  // Night mode
  bgNight: '#1A1A2E',
  bgNightCard: '#242438',
  textNight: '#E0E0E0',

  // UI
  surface: '#FFFFFF',
  surfaceDark: '#2A2A3E',
  border: '#E0DDD8',
  borderDark: '#3A3A4E',
  muted: '#9E9E9E',
  mutedDark: '#6B6B80',
  error: '#D32F2F',
  success: '#388E3C',
  warning: '#F57C00',

  // Highlights
  highlightYellow: 'rgba(255,235,59,0.5)',
  highlightGreen: 'rgba(76,175,80,0.4)',
  highlightBlue: 'rgba(33,150,243,0.4)',
  highlightPink: 'rgba(233,30,99,0.4)',
};

export const Typography = {
  fontTitle: 'serif',       // Lora / Playfair Display
  fontBody: 'sans-serif',   // Inter
  fontMono: 'monospace',

  scale: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 19,
    xl: 22,
    '2xl': 26,
    '3xl': 32,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
};

export const Radius = {
  sm: 6,
  md: 10,
  lg: 16,
  full: 9999,
};

export const Shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  book: {
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
  },
};

export const commonStyles = StyleSheet.create({
  flex1: { flex: 1 },
  row: { flexDirection: 'row' },
  center: { alignItems: 'center', justifyContent: 'center' },
  screenPad: { paddingHorizontal: Spacing.lg },
});
