/**
 * Crossword Chronicles — Shadow Tokens
 *
 * Restrained shadows — only used for elevation, not decoration.
 * Warm-tinted (stone-based) to match the palette.
 */
import { type ViewStyle } from 'react-native';

export const shadows = {
  /** No shadow */
  none: {} as ViewStyle,

  /** Subtle lift — cards at rest */
  sm: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  } as ViewStyle,

  /** Standard card shadow */
  md: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  } as ViewStyle,

  /** Elevated (modals, overlays) */
  lg: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  } as ViewStyle,
} as const;

export type ShadowKey = keyof typeof shadows;
