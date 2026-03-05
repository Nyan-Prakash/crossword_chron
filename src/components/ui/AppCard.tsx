/**
 * AppCard — consistent card container.
 *
 * Subtle elevation, warm border, generous padding.
 * The only way cards should be styled in the app.
 */
import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { shadows } from '@/theme/shadows';

interface AppCardProps {
  children: React.ReactNode;
  /** Remove internal padding (e.g., for edge-to-edge images) */
  noPadding?: boolean;
  style?: ViewStyle;
}

export function AppCard({
  children,
  noPadding = false,
  style,
}: AppCardProps): React.ReactElement {
  const C = useColors();

  return (
    <View
      style={[
        styles.card,
        shadows.sm,
        {
          backgroundColor: C.surface,
          borderColor: C.borderLight,
        },
        !noPadding && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  padded: {
    padding: spacing['5'],
  },
});
