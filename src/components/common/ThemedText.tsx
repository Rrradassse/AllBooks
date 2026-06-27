import React from 'react';
import { Text, TextProps, useColorScheme, StyleSheet } from 'react-native';
import { Colors, Typography } from '../../lib/theme';

interface ThemedTextProps extends TextProps {
  variant?: 'body' | 'title' | 'caption' | 'muted' | 'accent';
  size?: keyof typeof Typography.scale;
  bold?: boolean;
}

export function ThemedText({
  style,
  variant = 'body',
  size = 'base',
  bold = false,
  ...props
}: ThemedTextProps) {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';

  const color = variant === 'muted'
    ? (dark ? Colors.mutedDark : Colors.muted)
    : variant === 'accent'
    ? Colors.accent
    : dark ? Colors.textNight : Colors.textDay;

  const fontFamily = variant === 'title' ? Typography.fontTitle : Typography.fontBody;

  return (
    <Text
      style={[
        styles.base,
        {
          color,
          fontFamily,
          fontSize: Typography.scale[size],
          fontWeight: bold ? '700' : '400',
        },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
