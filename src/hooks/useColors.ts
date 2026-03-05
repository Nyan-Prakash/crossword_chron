/**
 * useColors — returns the active colour palette, respecting the
 * isDarkMode setting from settingsStore.
 *
 * Usage:
 *   const C = useColors();
 *   <View style={{ backgroundColor: C.background }} />
 *
 * PRD §14.1
 */
import { useMemo } from 'react';
import { useSettingsStore } from '@/stores/settings.store';
import { LightColors, DarkColors, type AppColors } from '@/theme/colors';

export type { AppColors };

/**
 * Returns the correct palette for the current dark-mode setting.
 */
export function useColors(): AppColors {
  const isDarkMode = useSettingsStore((s) => s.isDarkMode);
  return useMemo(
    () => (isDarkMode ? DarkColors : LightColors),
    [isDarkMode]
  );
}
