/**
 * Crossword Chronicles — Border Radius Tokens
 *
 * Slightly more rounded for a friendlier, more approachable feel.
 */
export const radius = {
  /** 5pt — subtle rounding (keyboard keys) */
  sm: 5,
  /** 10pt — standard rounding (badges, tags) */
  md: 10,
  /** 14pt — card rounding */
  lg: 14,
  /** 18pt — prominent cards, settings rows */
  xl: 18,
  /** 26pt — pills, modals */
  '2xl': 26,
  /** Fully round */
  full: 9999,
} as const;

export type RadiusKey = keyof typeof radius;
