/**
 * Crossword Chronicles — Design System Colors
 * All colors used across the application.
 * Source of truth — do not hardcode hex values elsewhere.
 */
export const Colors = {
  /** Primary interactive blue */
  primary: '#0969DA',
  /** Light blue background for selected cells / highlights */
  primaryLight: '#DDF4FF',

  /** Correct answer indicator (green) */
  correct: '#1A7F37',
  /** Error / wrong letter indicator (red) */
  error: '#CF222E',

  /** Black cells in the crossword grid */
  blackCell: '#24292F',

  /** Page / card surface background */
  surface: '#F6F8FA',
  /** Border / divider */
  border: '#D0D7DE',

  /** Primary text */
  textPrimary: '#24292F',
  /** Muted / secondary text */
  textMuted: '#656D76',

  /** Streak gold */
  streak: '#9A6700',
  /** Streak light background */
  streakLight: '#FFF8C5',

  /** Pure white */
  white: '#FFFFFF',
} as const;

export type ColorKey = keyof typeof Colors;
