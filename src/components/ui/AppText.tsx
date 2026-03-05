/**
 * AppText — the only way text is rendered in the app.
 *
 * Variants map to typeStyles from the design system.
 * Automatically applies theme colors.
 *
 * Usage:
 *   <AppText variant="h1">Heading</AppText>
 *   <AppText variant="body" color="textSecondary">Muted text</AppText>
 */
import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { typeStyles, type TypeStyle } from '@/theme/typography';
import { useColors, type AppColors } from '@/hooks/useColors';

export interface AppTextProps extends TextProps {
  variant?: TypeStyle;
  color?: keyof AppColors;
  align?: TextStyle['textAlign'];
  children: React.ReactNode;
}

export function AppText({
  variant = 'body',
  color,
  align,
  style,
  children,
  ...rest
}: AppTextProps): React.ReactElement {
  const C = useColors();

  const defaultColor = (() => {
    switch (variant) {
      case 'caption':
      case 'overline':
        return C.textSecondary;
      default:
        return C.textPrimary;
    }
  })();

  return (
    <Text
      style={[
        typeStyles[variant] as TextStyle,
        { color: color ? C[color] : defaultColor },
        align ? { textAlign: align } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
