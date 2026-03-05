/**
 * AppButton — primary, secondary, ghost button variants.
 *
 * All buttons enforce 48pt minimum touch target.
 * Warm, restrained styling — no excessive shadows or gradients.
 */
import React from 'react';
import {
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  type PressableProps,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { typeStyles } from '@/theme/typography';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export type AppButtonVariant = 'primary' | 'secondary' | 'ghost';

interface AppButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  /** Full-width button */
  fullWidth?: boolean;
  /** Minimum height override (default: 52) */
  height?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function AppButton({
  label,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = false,
  height = 52,
  style,
  textStyle,
  ...rest
}: AppButtonProps): React.ReactElement {
  const C = useColors();
  const isDisabled = disabled || loading;

  const variantStyles = (() => {
    switch (variant) {
      case 'primary':
        return {
          container: {
            backgroundColor: C.primary,
            borderWidth: 0,
          } as ViewStyle,
          label: {
            color: C.textInverse,
          } as TextStyle,
          indicatorColor: C.textInverse,
        };
      case 'secondary':
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 1.5,
            borderColor: C.primary,
          } as ViewStyle,
          label: {
            color: C.primary,
          } as TextStyle,
          indicatorColor: C.primary,
        };
      case 'ghost':
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 0,
          } as ViewStyle,
          label: {
            color: C.primary,
          } as TextStyle,
          indicatorColor: C.primary,
        };
    }
  })();

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { minHeight: height },
        variantStyles.container,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantStyles.indicatorColor} />
      ) : (
        <Text
          style={[
            typeStyles.button as TextStyle,
            variantStyles.label,
            textStyle,
          ]}
          allowFontScaling={false}
          numberOfLines={1}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: spacing['6'],
    paddingVertical: spacing['3'],
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.4,
  },
});
