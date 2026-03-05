/**
 * Crossword Chronicles — Border Radius Tokens
 */
export const radius = {
  /** 4pt — subtle rounding (keyboard keys) */
  sm: 4,
  /** 8pt — standard rounding (badges, tags) */
  md: 8,
  /** 12pt — card rounding */
  lg: 12,
  /** 16pt — prominent cards */
  xl: 16,
  /** 24pt — pills, modals */
  '2xl': 24,
  /** Fully round */
  full: 9999,
} as const;

export type RadiusKey = keyof typeof radius;
