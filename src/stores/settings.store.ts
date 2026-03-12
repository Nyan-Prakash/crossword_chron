/**
 * Settings Store — local-only app preferences.
 * Persisted to AsyncStorage via zustand/middleware.
 *
 * PRD §14.1
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type FontSize = 'sm' | 'md' | 'lg' | 'xl';

interface SettingsState {
  fontSize: FontSize;
  highContrast: boolean;
  isDarkMode: boolean;
  notificationsEnabled: boolean;
  largeKeyboard: boolean;

  setFontSize: (size: FontSize) => void;
  setHighContrast: (value: boolean) => void;
  setDarkMode: (value: boolean) => void;
  setNotificationsEnabled: (value: boolean) => void;
  setLargeKeyboard: (value: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      fontSize: 'md',
      highContrast: false,
      isDarkMode: false,
      notificationsEnabled: true,
      largeKeyboard: false,

      setFontSize: (size) => set({ fontSize: size }),
      setHighContrast: (value) => set({ highContrast: value }),
      setDarkMode: (value) => set({ isDarkMode: value }),
      setNotificationsEnabled: (value) => set({ notificationsEnabled: value }),
      setLargeKeyboard: (value) => set({ largeKeyboard: value }),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
