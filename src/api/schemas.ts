/**
 * Zod schemas for validating all API responses.
 * PRD rule: Zod for ALL API responses. Zero `any`.
 */
import { z } from 'zod';

export const PuzzleCellSchema = z.object({
  id: z.string(),
  row: z.number(),
  col: z.number(),
  isBlack: z.boolean(),
  letter: z.string(),
  userLetter: z.string(),
  number: z.number().optional(),
  acrossWordId: z.string().optional(),
  downWordId: z.string().optional(),
  revealed: z.boolean(),
  isError: z.boolean(),
});

export const PuzzleClueSchema = z.object({
  id: z.string(),
  direction: z.enum(['across', 'down']),
  number: z.number(),
  text: z.string(),
  answer: z.string().optional().default(''),
  startRow: z.number(),
  startCol: z.number(),
  length: z.number(),
});

export const PuzzleSchema = z.object({
  id: z.string(),
  date: z.string(),
  theme: z.string(),
  themeDescription: z.string(),
  themeArtUrl: z.string(),
  gridSize: z.number(),
  cells: z.array(z.array(PuzzleCellSchema)),
  acrossClues: z.array(PuzzleClueSchema),
  downClues: z.array(PuzzleClueSchema),
  difficulty: z.enum(['gentle', 'moderate']),
  publishedAt: z.string(),
});

export const DeviceProgressSchema = z.object({
  filledCells: z.record(z.string(), z.string()),
  hintsUsed: z.number(),
  isComplete: z.boolean(),
  completedAt: z.string().nullable(),
  timeSeconds: z.number().nullable(),
});

export const PuzzleWithProgressSchema = z.object({
  puzzle: PuzzleSchema,
  deviceProgress: DeviceProgressSchema,
});

export const StreakDataSchema = z.object({
  currentStreak: z.number(),
  longestStreak: z.number(),
  completedDates: z.array(z.string()),
});

export const ValidationResultSchema = z.object({
  isComplete: z.boolean(),
  incorrectCells: z.array(z.string()),
});

export const CheckResultSchema = z.object({
  incorrectCells: z.array(z.string()),
});

export const RevealResultSchema = z.object({
  letter: z.string(),
});
