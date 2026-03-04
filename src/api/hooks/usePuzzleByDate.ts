/**
 * React Query hook for a puzzle by date.
 *
 * PRD §14.2
 */
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { PuzzleWithProgressSchema } from '@/api/schemas';
import type { PuzzleWithProgress } from '@/types/puzzle';

export function usePuzzleByDate(date: string) {
  return useQuery<PuzzleWithProgress>({
    queryKey: ['puzzle', date],
    queryFn: () => apiClient.get(`/puzzles/${date}`, PuzzleWithProgressSchema),
    staleTime: Infinity,
    gcTime: 7 * 24 * 60 * 60 * 1000,
  });
}
