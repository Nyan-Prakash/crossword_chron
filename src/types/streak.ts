/**
 * Streak & milestone types.
 * PRD §6.3
 */

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  completedDates: string[]; // 'YYYY-MM-DD'[]
}

/**
 * Milestone values the streak can hit.
 * Each triggers an in-app reward and (optionally) a share prompt.
 */
export type MilestoneType = 3 | 7 | 14 | 30 | 60 | 100 | 365;
