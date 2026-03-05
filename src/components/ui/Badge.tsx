/**
 * Badge — streak badge, status badge, etc.
 *
 * Variants:
 *  - streak:  gold styling with flame
 *  - status:  colored pill (success, error, neutral)
 */
import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { typeStyles } from '@/theme/typography';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

type BadgeVariant = 'streak' | 'success' | 'info' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  /** Show flame emoji prefix for streak badges */
  showIcon?: boolean;
  style?: ViewStyle;
}

export function Badge({
  label,
  variant = 'neutral',
  showIcon = false,
  style,
}: BadgeProps): React.ReactElement {
  const C = useColors();

  const variantStyles = (() => {
    switch (variant) {
      case 'streak':
        return { bg: C.streakBg, border: C.streakBorder, text: C.streakText };
      case 'success':
        return { bg: C.successBg, border: C.success, text: C.success };
      case 'info':
        return { bg: C.primaryLighter, border: C.primary, text: C.primary };
      case 'neutral':
      default:
        return { bg: C.borderLight, border: C.border, text: C.textSecondary };
    }
  })();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: variantStyles.bg,
          borderColor: variantStyles.border,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: variantStyles.text },
        ]}
        allowFontScaling={false}
      >
        {showIcon && variant === 'streak' ? `🔥 ${label}` : label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.md,
    paddingHorizontal: spacing['3'],
    paddingVertical: spacing['1'],
    borderWidth: 1,
  },
  label: {
    ...typeStyles.caption,
    fontWeight: '600',
  },
});
