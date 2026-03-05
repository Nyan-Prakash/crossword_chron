/**
 * Crossword Chronicles — Design System Colors
 *
 * Warm, newspaper-inspired palette. Restrained and high-contrast.
 * Semantic tokens map to both light and dark modes.
 *
 * Design direction: "Sunday newspaper + cozy modern"
 * Avoid: neon, gamer aesthetics, low-contrast grays
 */

// ─── Primitive palette ────────────────────────────────────────────────────────

const palette = {
  // Warm neutrals (not cold GitHub gray)
  ink:          '#1C1917',    // stone-900 — primary text
  charcoal:     '#292524',    // stone-800
  warmGray700:  '#44403C',    // stone-700
  warmGray500:  '#78716C',    // stone-500 — secondary text
  warmGray400:  '#A8A29E',    // stone-400
  warmGray300:  '#D6D3D1',    // stone-300 — borders
  warmGray200:  '#E7E5E3',    // stone-200
  warmGray100:  '#F5F5F4',    // stone-100 — surfaces
  warmGray50:   '#FAFAF9',    // stone-50  — page background
  cream:        '#FFFDF7',    // warm white

  // Brand blue — muted, trustworthy navy
  navy:         '#1E3A5F',
  navyLight:    '#2D5A8E',
  navyMuted:    '#4A7AB5',
  skyBlue:      '#DBEAFE',    // active word highlight
  skyBlueDeep:  '#BFDBFE',

  // Accent gold — streak, celebration
  gold:         '#92400E',    // amber-800
  goldMedium:   '#B45309',    // amber-700
  goldLight:    '#FEF3C7',    // amber-100
  goldBorder:   '#FDE68A',    // amber-200

  // Semantic — success / error
  forest:       '#166534',    // green-800
  forestLight:  '#DCFCE7',    // green-100
  crimson:      '#B91C1C',    // red-700
  crimsonLight: '#FEE2E2',    // red-100

  // Utility
  white:        '#FFFFFF',
  black:        '#000000',
  transparent:  'transparent',
} as const;

// ─── Light theme (semantic tokens) ────────────────────────────────────────────

export const LightColors = {
  // Backgrounds
  background:       palette.warmGray50,
  surface:          palette.white,
  surfaceElevated:  palette.white,

  // Text
  textPrimary:      palette.ink,
  textSecondary:    palette.warmGray500,
  textMuted:        palette.warmGray400,
  textInverse:      palette.white,

  // Brand
  primary:          palette.navy,
  primaryHover:     palette.navyLight,
  primaryMuted:     palette.navyMuted,
  primaryLight:     palette.skyBlue,
  primaryLighter:   '#EFF6FF', // blue-50

  // Borders
  border:           palette.warmGray300,
  borderLight:      palette.warmGray200,
  borderFocus:      palette.navy,

  // Streak / gold
  streak:           palette.gold,
  streakText:       palette.goldMedium,
  streakBg:         palette.goldLight,
  streakBorder:     palette.goldBorder,

  // Feedback
  success:          palette.forest,
  successBg:        palette.forestLight,
  error:            palette.crimson,
  errorBg:          palette.crimsonLight,

  // Grid
  blackCell:        palette.charcoal,
  cellBorder:       palette.warmGray300,
  selectedCell:     palette.navy,
  activeWord:       palette.skyBlue,

  // Keyboard
  keyboardBg:       palette.warmGray200,
  keyDefault:       palette.white,
  keyCorrect:       palette.forest,

  // Overlay
  overlay:          'rgba(28, 25, 23, 0.55)',
  overlayLight:     'rgba(28, 25, 23, 0.35)',

  // Utility
  white:            palette.white,
  cream:            palette.cream,
  shimmer:          palette.warmGray200,

  // Tab bar
  tabBarBg:         palette.white,
  tabBarBorder:     palette.warmGray200,
  tabActive:        palette.navy,
  tabInactive:      palette.warmGray400,
} as const;

// ─── Dark theme ───────────────────────────────────────────────────────────────

export const DarkColors: Record<keyof typeof LightColors, string> = {
  background:       '#0C0A09',  // stone-950
  surface:          '#1C1917',  // stone-900
  surfaceElevated:  '#292524',  // stone-800

  textPrimary:      '#FAFAF9',  // stone-50
  textSecondary:    '#A8A29E',  // stone-400
  textMuted:        '#78716C',  // stone-500
  textInverse:      '#1C1917',

  primary:          '#60A5FA',  // blue-400
  primaryHover:     '#93C5FD',
  primaryMuted:     '#3B82F6',
  primaryLight:     '#1E293B',  // slate-800
  primaryLighter:   '#0F172A',  // slate-900

  border:           '#44403C',
  borderLight:      '#292524',
  borderFocus:      '#60A5FA',

  streak:           '#F59E0B',  // amber-500
  streakText:       '#FBBF24',  // amber-400
  streakBg:         '#1C1612',
  streakBorder:     '#78350F',

  success:          '#4ADE80',  // green-400
  successBg:        '#14532D',
  error:            '#F87171',  // red-400
  errorBg:          '#450A0A',

  blackCell:        '#000000',
  cellBorder:       '#44403C',
  selectedCell:     '#3B82F6',
  activeWord:       '#1E293B',

  keyboardBg:       '#292524',
  keyDefault:       '#44403C',
  keyCorrect:       '#166534',

  overlay:          'rgba(0, 0, 0, 0.65)',
  overlayLight:     'rgba(0, 0, 0, 0.45)',

  white:            '#1C1917',
  cream:            '#1C1917',
  shimmer:          '#292524',

  tabBarBg:         '#1C1917',
  tabBarBorder:     '#292524',
  tabActive:        '#60A5FA',
  tabInactive:      '#78716C',
} as const;

export type AppColors = Record<keyof typeof LightColors, string>;
export type ColorToken = keyof AppColors;

// Re-export old Colors shape for backwards compat during migration
export const Colors = {
  primary:      LightColors.primary,
  primaryLight: LightColors.primaryLight,
  correct:      LightColors.success,
  error:        LightColors.error,
  blackCell:    LightColors.blackCell,
  surface:      LightColors.background,
  border:       LightColors.border,
  textPrimary:  LightColors.textPrimary,
  textMuted:    LightColors.textSecondary,
  streak:       LightColors.streak,
  streakLight:  LightColors.streakBg,
  white:        LightColors.white,
} as const;
