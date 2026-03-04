/**
 * API response wrapper types.
 * All API responses are validated through Zod schemas — these types
 * are the inferred TypeScript shape after validation.
 * PRD §9.3
 */
import type { Puzzle, DeviceProgress } from './puzzle';

export interface ApiResponse<T> {
  data: T;
}

export interface ApiError {
  status: number;
  message: string;
}

export interface PuzzleResponse {
  puzzle: Puzzle;
  deviceProgress: DeviceProgress | null;
}
