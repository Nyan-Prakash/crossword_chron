/**
 * useColors — returns the active colour palette, respecting the
 * isDarkMode setting from settingsStore.
 *
 * Usage:
 *   const C = useColors();
 *   <View style={{ backgroundColor: C.surface }} />
 *
 * All screens/components should import this hook instead of
 * importing Colors directly when they need dark-mode awareness.
 *
 * PRD §14.1
 */
import { useMemo } from 'react';
import { useSettingsStore } from '@/stores/settings.store';
import { Colors } from '@/constants/colors';

// ─── Dark palette ─────────────────────────────────────────────────────────────

const DarkColors = {
  primary:      '#58A6FF',
  primaryLight: '#1C2B3A',
  correct:      '#3FB950',
  error:        '#F85149',
  blackCell:    '#010409',
  surface:      '#0D1117',
  border:       '#30363D',
  textPrimary:  '#E6EDF3',
  textMuted:    '#8B949E',
  streak:       '#D29922',
  streakLight:  '#272115',
  white:        '#161B22',
} as const;

export type AppColors = typeof Colors;

/**
 * Returns the correct palette for the current dark-mode setting.
 */
export function useColors(): AppColors {
  const isDarkMode = useSettingsStore((s) => s.isDarkMode);
  return useMemo(
    () => (isDarkMode ? (DarkColors as unknown as AppColors) : Colors),
    [isDarkMode]
  );
}
