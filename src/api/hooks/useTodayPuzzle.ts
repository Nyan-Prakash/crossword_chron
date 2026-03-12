/**
 * React Query hook for today's puzzle.
 * Saves to AsyncStorage on success for offline fallback.
 *
 * PRD §14.2
 */
import { useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@/api/client';
import { PuzzleWithProgressSchema } from '@/api/schemas';
import { useDeviceStore } from '@/stores/device.store';
import type { PuzzleWithProgress } from '@/types/puzzle';

const OFFLINE_KEY = 'offline:puzzle:today';

export function useTodayPuzzle() {
  const isInitialised = useDeviceStore((s) => s.isInitialised);

  return useQuery<PuzzleWithProgress>({
    queryKey: ['puzzle', 'today'],
    enabled: isInitialised,
    queryFn: async () => {
      try {
        const data = await apiClient.get('/puzzles/today', PuzzleWithProgressSchema);
        void AsyncStorage.setItem(OFFLINE_KEY, JSON.stringify(data));
        return data;
      } catch {
        const cached = await AsyncStorage.getItem(OFFLINE_KEY);
        if (cached) {
          return PuzzleWithProgressSchema.parse(JSON.parse(cached) as unknown);
        }
        throw new Error('No puzzle available offline');
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
