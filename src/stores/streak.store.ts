/**
 * Streak Store — local cache of streak data.
 * Primary truth is AsyncStorage; synced with backend by device ID.
 *
 * PRD §14.1
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { calculateStreak, calculateLongestStreak } from '@/lib/streak-utils';

interface StreakState {
  currentStreak: number;
  longestStreak: number;
  completedDates: string[]; // 'YYYY-MM-DD'[]

  addCompletedDate: (date: string) => void;
  setStreakData: (data: { currentStreak: number; longestStreak: number; completedDates: string[] }) => void;
  recalculate: () => void;
}

export const useStreakStore = create<StreakState>()(
  persist(
    (set, get) => ({
      currentStreak: 0,
      longestStreak: 0,
      completedDates: [],

      addCompletedDate: (date) => {
        const { completedDates } = get();
        if (completedDates.includes(date)) return;

        const next = [...completedDates, date];
        const currentStreak = calculateStreak(next);
        const longestStreak = Math.max(get().longestStreak, calculateLongestStreak(next));

        set({ completedDates: next, currentStreak, longestStreak });
      },

      setStreakData: (data) => set(data),

      recalculate: () => {
        const { completedDates, longestStreak } = get();
        const currentStreak = calculateStreak(completedDates);
        const newLongest = Math.max(longestStreak, calculateLongestStreak(completedDates));
        set({ currentStreak, longestStreak: newLongest });
      },
    }),
    {
      name: 'streak',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
