/**
 * Crossword Chronicles — Typography Design Tokens
 *
 * Two families: PlayfairDisplay for headings, system font for body.
 * Sizes bumped generously for 50+ readability. Line heights spacious.
 */

export const fontFamily = {
  serif:       'PlayfairDisplay-Regular',
  serifBold:   'PlayfairDisplay-Bold',
  /** System default — San Francisco on iOS */
  sans:        'System',
} as const;

/**
 * Type scale — each step ~1.25× the previous.
 * Base bumped to 16 for better readability.
 */
export const fontSize = {
  xs:    12,
  sm:    14,
  base:  16,
  md:    17,
  lg:    19,
  xl:    21,
  '2xl': 26,
  '3xl': 30,
  '4xl': 36,
  '5xl': 44,
  '6xl': 54,
  '7xl': 66,
  '8xl': 82,
} as const;

export const lineHeight = {
  xs:    17,
  sm:    20,
  base:  24,
  md:    26,
  lg:    28,
  xl:    30,
  '2xl': 34,
  '3xl': 38,
  '4xl': 44,
  '5xl': 52,
  '6xl': 64,
  '7xl': 76,
  '8xl': 92,
} as const;

export const fontWeight = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

/**
 * Pre-composed type styles — use these directly in components.
 */
export const typeStyles = {
  /** App title / wordmark */
  title: {
    fontFamily: fontFamily.serifBold,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
  },
  /** Screen headings */
  h1: {
    fontFamily: fontFamily.serifBold,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
  },
  /** Section headings */
  h2: {
    fontFamily: fontFamily.serifBold,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
  },
  /** Card titles, emphasis */
  h3: {
    fontFamily: fontFamily.serifBold,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
  },
  /** Body text */
  body: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  /** Body large */
  bodyLg: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
  },
  /** Small supporting text */
  caption: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
  },
  /** Tiny labels (section headers, badges) */
  overline: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.semibold,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
  /** Streak hero number */
  streakHero: {
    fontFamily: fontFamily.serifBold,
    fontSize: fontSize['6xl'],
    lineHeight: lineHeight['6xl'],
  },
  /** Big CTA label */
  button: {
    fontFamily: fontFamily.sans,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
    fontWeight: fontWeight.semibold,
  },
  /** Warm greeting text (e.g., "Good morning") */
  greeting: {
    fontFamily: fontFamily.serif,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
  },
} as const;

export type TypeStyle = keyof typeof typeStyles;
