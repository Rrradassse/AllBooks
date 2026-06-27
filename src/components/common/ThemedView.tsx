import React from 'react';
import { View, ViewProps, useColorScheme } from 'react-native';
import { Colors } from '../../lib/theme';

interface ThemedViewProps extends ViewProps {
  variant?: 'background' | 'surface' | 'card';
}

export function ThemedView({ style, variant = 'background', ...props }: ThemedViewProps) {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';

  const bg = variant === 'background'
    ? (dark ? Colors.bgNight : Colors.bgDay)
    : variant === 'card'
    ? (dark ? Colors.bgNightCard : Colors.surface)
    : (dark ? Colors.surfaceDark : Colors.surface);

  return <View style={[{ backgroundColor: bg }, style]} {...props} />;
}
