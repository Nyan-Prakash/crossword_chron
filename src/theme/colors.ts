/**
 * Crossword Chronicles — Design System Colors
 *
 * Warm, welcoming palette designed for adults 50+.
 * Rich burgundy brand, creamy backgrounds, generous contrast.
 *
 * Design direction: "Sunday morning paper + leather-bound warmth"
 * Avoid: neon, cold blues, gamer aesthetics, low-contrast grays
 */

// ─── Primitive palette ────────────────────────────────────────────────────────

const palette = {
  // Warm neutrals — ivory/parchment family
  ink:          '#2D2019',    // warm espresso — primary text
  charcoal:     '#3B2F27',    // warm dark brown
  warmGray700:  '#5C4F47',    // mocha
  warmGray500:  '#8B7E75',    // warm taupe — secondary text
  warmGray400:  '#A89E96',    // soft taupe
  warmGray300:  '#D4CBC4',    // warm sand — borders
  warmGray200:  '#E8E2DC',    // linen
  warmGray100:  '#F3EDE7',    // parchment
  warmGray50:   '#FAF6F1',    // soft ivory — page background
  cream:        '#FFF9F0',    // warm cream

  // Brand — rich burgundy/wine (warm, sophisticated, bookish)
  burgundy:     '#7B2D3B',    // primary brand
  burgundyLight:'#9B4455',    // hover / lighter variant
  burgundyMuted:'#B86B7A',    // muted accent
  roseLight:    '#FAEAED',    // active word highlight
  roseLighter:  '#FDF4F5',    // subtle rose tint

  // Accent gold — streak, celebration (richer, deeper)
  gold:         '#8B5E10',    // deep honey
  goldMedium:   '#A67316',    // warm amber
  goldLight:    '#FFF5D6',    // soft buttercream
  goldBorder:   '#F0D98C',    // warm gold border

  // Semantic — success / error (softer, warmer)
  sage:         '#3D6B4F',    // sage green
  sageLight:    '#E5F2EA',    // mint cream
  crimson:      '#B33B3B',    // warm red
  crimsonLight: '#FCEAEA',    // soft blush

  // Utility
  white:        '#FFFFFF',
  black:        '#000000',
  transparent:  'transparent',
} as const;

// ─── Light theme (semantic tokens) ────────────────────────────────────────────

export const LightColors = {
  // Backgrounds
  background:       palette.warmGray50,
  surface:          palette.cream,
  surfaceElevated:  palette.white,

  // Text
  textPrimary:      palette.ink,
  textSecondary:    palette.warmGray500,
  textMuted:        palette.warmGray400,
  textInverse:      palette.white,

  // Brand
  primary:          palette.burgundy,
  primaryHover:     palette.burgundyLight,
  primaryMuted:     palette.burgundyMuted,
  primaryLight:     palette.roseLight,
  primaryLighter:   palette.roseLighter,

  // Borders
  border:           palette.warmGray300,
  borderLight:      palette.warmGray200,
  borderFocus:      palette.burgundy,

  // Streak / gold
  streak:           palette.gold,
  streakText:       palette.goldMedium,
  streakBg:         palette.goldLight,
  streakBorder:     palette.goldBorder,

  // Feedback
  success:          palette.sage,
  successBg:        palette.sageLight,
  error:            palette.crimson,
  errorBg:          palette.crimsonLight,

  // Grid
  blackCell:        palette.charcoal,
  cellBorder:       palette.warmGray300,
  selectedCell:     palette.burgundy,
  activeWord:       palette.roseLight,

  // Keyboard
  keyboardBg:       palette.warmGray200,
  keyDefault:       palette.white,
  keyCorrect:       palette.sage,

  // Overlay
  overlay:          'rgba(45, 32, 25, 0.55)',
  overlayLight:     'rgba(45, 32, 25, 0.35)',

  // Utility
  white:            palette.white,
  cream:            palette.cream,
  shimmer:          palette.warmGray200,

  // Tab bar
  tabBarBg:         palette.cream,
  tabBarBorder:     palette.warmGray200,
  tabActive:        palette.burgundy,
  tabInactive:      palette.warmGray400,
} as const;

// ─── Dark theme ───────────────────────────────────────────────────────────────

export const DarkColors: Record<keyof typeof LightColors, string> = {
  background:       '#110D0A',  // deep warm black
  surface:          '#1E1814',  // warm charcoal
  surfaceElevated:  '#2C2420',  // warm brown-black

  textPrimary:      '#FAF6F1',  // ivory
  textSecondary:    '#A89E96',  // soft taupe
  textMuted:        '#8B7E75',  // warm taupe
  textInverse:      '#1E1814',

  primary:          '#E09BAA',  // soft rose
  primaryHover:     '#EBBAC5',
  primaryMuted:     '#C67A8B',
  primaryLight:     '#2C1E22',  // deep rose-black
  primaryLighter:   '#1E1518',  // darkest rose-black

  border:           '#3B2F27',
  borderLight:      '#2C2420',
  borderFocus:      '#E09BAA',

  streak:           '#E5A534',  // warm gold
  streakText:       '#F0C05A',  // bright gold
  streakBg:         '#1E1810',
  streakBorder:     '#6B4A10',

  success:          '#6FBF8A',  // sage green light
  successBg:        '#1A2E22',
  error:            '#E87070',  // warm red light
  errorBg:          '#2E1515',

  blackCell:        '#000000',
  cellBorder:       '#3B2F27',
  selectedCell:     '#C67A8B',
  activeWord:       '#2C1E22',

  keyboardBg:       '#2C2420',
  keyDefault:       '#3B2F27',
  keyCorrect:       '#2D5A3F',

  overlay:          'rgba(0, 0, 0, 0.65)',
  overlayLight:     'rgba(0, 0, 0, 0.45)',

  white:            '#1E1814',
  cream:            '#1E1814',
  shimmer:          '#2C2420',

  tabBarBg:         '#1E1814',
  tabBarBorder:     '#2C2420',
  tabActive:        '#E09BAA',
  tabInactive:      '#8B7E75',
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
