/**
 * React Query hook for streak data.
 * Updates streak.store on success.
 *
 * PRD §14.2
 */
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { StreakDataSchema } from '@/api/schemas';
import { useStreakStore } from '@/stores/streak.store';
import type { StreakData } from '@/types/streak';

export function useStreak(deviceId: string | null) {
  const setStreakData = useStreakStore((s) => s.setStreakData);

  return useQuery<StreakData>({
    queryKey: ['streak', deviceId],
    queryFn: async () => {
      const data = await apiClient.get('/streaks/me', StreakDataSchema);
      setStreakData(data);
      return data;
    },
    enabled: !!deviceId,
    staleTime: 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
}
