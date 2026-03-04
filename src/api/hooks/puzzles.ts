/**
 * React Query hooks for puzzle data.
 * PRD §14.2
 */
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { PuzzleWithProgressSchema, StreakDataSchema } from '@/api/schemas';
import type { PuzzleWithProgress } from '@/types/puzzle';
import type { StreakData } from '@/types/streak';

export function useTodaysPuzzle() {
  return useQuery<PuzzleWithProgress>({
    queryKey: ['puzzle', 'today'],
    queryFn: () => apiClient.get('/puzzles/today', PuzzleWithProgressSchema),
    staleTime: 5 * 60 * 1000, // 5 min
    gcTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

export function usePuzzleByDate(date: string) {
  return useQuery<PuzzleWithProgress>({
    queryKey: ['puzzle', date],
    queryFn: () => apiClient.get(`/puzzles/${date}`, PuzzleWithProgressSchema),
    staleTime: Infinity,
    gcTime: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

export function useStreakData(deviceId: string | null) {
  return useQuery<StreakData>({
    queryKey: ['streak', deviceId],
    queryFn: () => apiClient.get('/streaks/me', StreakDataSchema),
    enabled: !!deviceId,
    staleTime: 60 * 1000, // 1 min
    gcTime: 60 * 60 * 1000, // 1 hour
  });
}
