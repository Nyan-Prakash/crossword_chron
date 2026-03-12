/**
 * Crossword Chronicles — Layout Constants
 * All layout/sizing constants used across the application.
 */
export const Layout = {
  /** Minimum touch target for all interactive elements (pt) — WCAG AA */
  MIN_TOUCH_TARGET: 48,

  /** Minimum cell size for small grids (5×5 – 10×10) */
  MIN_CELL_SIZE_SMALL: 36,

  /** Minimum cell size for medium grids (11×11 – 13×13) */
  MIN_CELL_SIZE_MEDIUM: 28,

  /** Minimum cell size for large grids (14×14 – 16×16) */
  MIN_CELL_SIZE_LARGE: 22,

  /** @deprecated Use MIN_CELL_SIZE_MEDIUM — kept for back-compat */
  MIN_CELL_SIZE_11: 28,

  /** @deprecated Use MIN_CELL_SIZE_LARGE — kept for back-compat */
  MIN_CELL_SIZE_15: 22,

  /** Horizontal padding around the crossword grid (pt) */
  GRID_PADDING: 16,

  /** Height reserved for the custom crossword keyboard (pt) */
  KEYBOARD_HEIGHT: 220,

  /** Height of the active-clue panel above the keyboard (pt) */
  CLUE_PANEL_HEIGHT: 60,
} as const;

export type LayoutKey = keyof typeof Layout;

/**
 * Returns the minimum cell size for a given grid dimension.
 * Supports any grid size from 8–16.
 */
export function getMinCellSize(gridSize: number): number {
  if (gridSize <= 10) return Layout.MIN_CELL_SIZE_SMALL;
  if (gridSize <= 13) return Layout.MIN_CELL_SIZE_MEDIUM;
  return Layout.MIN_CELL_SIZE_LARGE;
}
