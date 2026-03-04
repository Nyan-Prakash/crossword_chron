/**
 * Streak calculation utilities.
 * Streak is alive if the user played today OR yesterday.
 * Breaks when 2+ consecutive days are missed.
 *
 * PRD §6.2
 */
import { format, subDays, parseISO } from 'date-fns';
import type { MilestoneType } from '@/types/streak';

/**
 * Calculate the current streak from an array of completed date strings.
 * @param completedDates - Array of 'YYYY-MM-DD' strings (unsorted OK).
 * @returns Current streak count (0 if broken).
 */
export function calculateStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;

  const sorted = [...completedDates].sort().reverse();
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');

  // Streak only counts if played today or yesterday
  if (!sorted.includes(today) && !sorted.includes(yesterday)) return 0;

  let streak = 0;
  let checkDate = sorted.includes(today) ? today : yesterday;

  for (const date of sorted) {
    if (date === checkDate) {
      streak++;
      checkDate = format(subDays(parseISO(checkDate), 1), 'yyyy-MM-dd');
    } else if (date < checkDate) {
      // Gap found — streak ends
      break;
    }
    // Skip future dates (shouldn't happen, but defensive)
  }

  return streak;
}

/**
 * Calculate the longest ever streak from an array of completed date strings.
 * @param completedDates - Array of 'YYYY-MM-DD' strings (unsorted OK).
 * @returns Longest streak count.
 */
export function calculateLongestStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;

  const sorted = [...new Set(completedDates)].sort();
  let longest = 1;
  let current = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prev = parseISO(sorted[i - 1]);
    const curr = parseISO(sorted[i]);
    const expectedNext = format(subDays(curr, 1), 'yyyy-MM-dd');

    if (sorted[i - 1] === expectedNext) {
      current++;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }

  return longest;
}

/**
 * Check if a given date string is today.
 */
export function isToday(date: string): boolean {
  return date === format(new Date(), 'yyyy-MM-dd');
}

/**
 * Get today's date string in YYYY-MM-DD format.
 */
export function getTodayString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

const MILESTONES: MilestoneType[] = [3, 7, 14, 30, 60, 100, 365];

/**
 * Returns the milestone value if the streak is exactly a milestone number,
 * otherwise returns null.
 * PRD §6.3
 */
export function getMilestone(streak: number): MilestoneType | null {
  if ((MILESTONES as number[]).includes(streak)) {
    return streak as MilestoneType;
  }
  return null;
}

/**
 * Returns a warm, encouraging message appropriate for the current streak length.
 */
export function getStreakMessage(streak: number): string {
  if (streak === 0) return "Start your streak today! Play today's puzzle.";
  if (streak === 1) return "Great start! Come back tomorrow to keep it going.";
  if (streak < 7) return `${streak} days in a row — you're building a habit!`;
  if (streak < 14) return `${streak} days! A whole week of puzzles — fantastic!`;
  if (streak < 30) return `${streak} days and counting — you're on fire! 🔥`;
  if (streak < 60) return `${streak} days! A whole month of puzzles — incredible!`;
  if (streak < 100) return `${streak} days straight — you're a crossword champion!`;
  if (streak < 365) return `${streak} days! You're in rare company now. Keep going!`;
  return `${streak} days! A full year of puzzles — you're a legend! 👑`;
}

/**
 * Returns true if the user played yesterday but has NOT played today yet.
 * This means their streak is at risk of breaking at midnight.
 * PRD §12.1
 */
export function isStreakAtRisk(completedDates: string[]): boolean {
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  return completedDates.includes(yesterday) && !completedDates.includes(today);
}
