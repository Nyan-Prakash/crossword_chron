/**
 * React Query mutation for saving puzzle progress.
 * Retries 3x. Optimistically writes to AsyncStorage before the network call.
 *
 * PRD §9.3
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@/api/client';

interface SaveProgressPayload {
  date: string;
  filledCells: Record<string, string>;
  isComplete: boolean;
  hintsUsed: number;
  timeSeconds: number | null;
}

export function useSaveProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveProgressPayload) =>
      apiClient.post('/progress', payload),
    retry: 3,
    onMutate: async (variables) => {
      // Optimistic AsyncStorage update so offline reads see the latest
      void AsyncStorage.setItem(
        `progress:${variables.date}`,
        JSON.stringify(variables.filledCells)
      );
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['progress', variables.date] });
    },
  });
}
