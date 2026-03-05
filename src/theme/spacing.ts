/**
 * Crossword Chronicles — Spacing Scale
 *
 * 4pt base, primarily using 8pt multiples.
 * Consistent spacing prevents the "AI-generated" cramped look.
 */

export const spacing = {
  /** 2pt — hairline gaps */
  '0.5': 2,
  /** 4pt — tight internal padding */
  '1': 4,
  /** 8pt — small gaps */
  '2': 8,
  /** 12pt — compact padding */
  '3': 12,
  /** 16pt — standard padding / gap */
  '4': 16,
  /** 20pt — comfortable padding */
  '5': 20,
  /** 24pt — section spacing */
  '6': 24,
  /** 32pt — large section gaps */
  '8': 32,
  /** 40pt — hero spacing */
  '10': 40,
  /** 48pt — generous spacing */
  '12': 48,
  /** 56pt */
  '14': 56,
  /** 64pt — screen-level vertical rhythm */
  '16': 64,
  /** 80pt */
  '20': 80,
} as const;

/** Horizontal page padding — consistent across all screens */
export const PAGE_PADDING = spacing['6']; // 24pt

export type SpacingKey = keyof typeof spacing;
