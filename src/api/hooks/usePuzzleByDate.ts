/**
 * React Query hook for a puzzle by date.
 *
 * PRD §14.2
 */
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { PuzzleWithProgressSchema } from '@/api/schemas';
import { useDeviceStore } from '@/stores/device.store';
import type { PuzzleWithProgress } from '@/types/puzzle';

export function usePuzzleByDate(date: string) {
  const isInitialised = useDeviceStore((s) => s.isInitialised);

  return useQuery<PuzzleWithProgress>({
    queryKey: ['puzzle', date],
    enabled: isInitialised,
    queryFn: () => apiClient.get(`/puzzles/${date}`, PuzzleWithProgressSchema),
    staleTime: 5 * 60 * 1000,
    gcTime: 7 * 24 * 60 * 60 * 1000,
    retry: 1,
  });
}
