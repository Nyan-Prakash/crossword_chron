/**
 * Button — reusable button component.
 *
 * Variants:
 *  - primary   : blue background, white text
 *  - secondary : blue border, blue text, transparent background
 *  - text      : no background or border, blue text
 *
 * - Min 48pt height (PRD §8.2)
 * - Loading state: shows ActivityIndicator instead of label
 *
 * PRD §8.2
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
import { LightColors } from '@/theme/colors';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ButtonVariant = 'primary' | 'secondary' | 'text';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  ...rest
}: ButtonProps): React.ReactElement {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? LightColors.white : LightColors.primary}
        />
      ) : (
        <Text
          style={[styles.label, styles[`${variant}Label`], textStyle]}
          allowFontScaling={false}
          numberOfLines={1}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.45,
  },

  // ── Variant backgrounds ──
  primary: {
    backgroundColor: LightColors.primary,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: LightColors.primary,
  },
  text: {
    backgroundColor: 'transparent',
  },

  // ── Variant label colors ──
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryLabel: {
    color: LightColors.white,
  },
  secondaryLabel: {
    color: LightColors.primary,
  },
  textLabel: {
    color: LightColors.primary,
  },
});
