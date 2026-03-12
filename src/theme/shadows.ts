/**
 * Crossword Chronicles — Shadow Tokens
 *
 * Warm-tinted shadows using espresso tone. Slightly more
 * pronounced than before for a richer, more tactile feel.
 */
import { type ViewStyle } from 'react-native';

export const shadows = {
  /** No shadow */
  none: {} as ViewStyle,

  /** Subtle lift — cards at rest */
  sm: {
    shadowColor: '#2D2019',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  } as ViewStyle,

  /** Standard card shadow */
  md: {
    shadowColor: '#2D2019',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 3,
  } as ViewStyle,

  /** Elevated (modals, overlays) */
  lg: {
    shadowColor: '#2D2019',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  } as ViewStyle,
} as const;

export type ShadowKey = keyof typeof shadows;
