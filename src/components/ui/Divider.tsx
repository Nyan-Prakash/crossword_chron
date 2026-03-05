/**
 * Divider — horizontal rule between sections.
 */
import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { spacing } from '@/theme/spacing';

interface DividerProps {
  /** Vertical margin above and below (default: spacing[3] = 12pt) */
  spacing?: number;
  style?: ViewStyle;
}

export function Divider({
  spacing: verticalSpacing = spacing['3'],
  style,
}: DividerProps): React.ReactElement {
  const C = useColors();

  return (
    <View
      style={[
        styles.line,
        {
          backgroundColor: C.borderLight,
          marginVertical: verticalSpacing,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
});
