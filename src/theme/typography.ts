/**
 * Crossword Chronicles — Typography Design Tokens
 *
 * Two families: PlayfairDisplay for headings, system font for body.
 * All sizes on a modular scale. Line heights generous for 50+ readability.
 */

export const fontFamily = {
  serif:       'PlayfairDisplay-Regular',
  serifBold:   'PlayfairDisplay-Bold',
  /** System default — San Francisco on iOS */
  sans:        'System',
} as const;

/**
 * Type scale — each step ~1.25× the previous
 */
export const fontSize = {
  xs:    11,
  sm:    13,
  base:  15,
  md:    16,
  lg:    18,
  xl:    20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 34,
  '5xl': 42,
  '6xl': 52,
  '7xl': 64,
  '8xl': 80,
} as const;

export const lineHeight = {
  xs:    16,
  sm:    18,
  base:  22,
  md:    24,
  lg:    26,
  xl:    28,
  '2xl': 32,
  '3xl': 36,
  '4xl': 42,
  '5xl': 50,
  '6xl': 60,
  '7xl': 72,
  '8xl': 88,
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
} as const;

export type TypeStyle = keyof typeof typeStyles;
