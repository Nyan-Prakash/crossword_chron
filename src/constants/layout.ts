/**
 * Crossword Chronicles — Layout Constants
 * All layout/sizing constants used across the application.
 */
export const Layout = {
  /** Minimum touch target for all interactive elements (pt) — WCAG AA */
  MIN_TOUCH_TARGET: 48,

  /** Minimum cell size for an 11×11 grid (pt) */
  MIN_CELL_SIZE_11: 32,

  /** Minimum cell size for a 15×15 grid (pt) */
  MIN_CELL_SIZE_15: 26,

  /** Horizontal padding around the crossword grid (pt) */
  GRID_PADDING: 16,

  /** Height reserved for the custom crossword keyboard (pt) */
  KEYBOARD_HEIGHT: 220,

  /** Height of the active-clue panel above the keyboard (pt) */
  CLUE_PANEL_HEIGHT: 60,
} as const;

export type LayoutKey = keyof typeof Layout;
