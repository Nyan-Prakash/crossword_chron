/**
 * AppIconButton — circular icon/emoji button with 48pt touch target.
 */
import React from 'react';
import { Pressable, Text, StyleSheet, type ViewStyle } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface AppIconButtonProps {
  icon: string;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  style?: ViewStyle;
}

export function AppIconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 44,
  style,
}: AppIconButtonProps): React.ReactElement {
  const C = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: C.borderLight,
        },
        pressed && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.icon, { color: C.textPrimary }]} allowFontScaling={false}>
        {icon}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 48,
    minHeight: 48,
  },
  icon: {
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.92 }],
  },
});
