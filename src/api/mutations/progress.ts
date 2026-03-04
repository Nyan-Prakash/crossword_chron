/**
 * React Query mutations for progress and notifications.
 * PRD §9.3
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { ValidationResultSchema } from '@/api/schemas';
import type { ValidationResult } from '@/types/puzzle';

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
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['progress', variables.date] });
    },
  });
}

interface ValidatePuzzlePayload {
  date: string;
  filledCells: Record<string, string>;
}

export function useValidatePuzzle() {
  return useMutation<ValidationResult, Error, ValidatePuzzlePayload>({
    mutationFn: ({ date, filledCells }) =>
      apiClient.post(`/puzzles/${date}/validate`, { filledCells }, ValidationResultSchema),
  });
}

export function useRegisterPushToken() {
  return useMutation({
    mutationFn: (token: string) => apiClient.post('/notifications/token', { token }),
  });
}
