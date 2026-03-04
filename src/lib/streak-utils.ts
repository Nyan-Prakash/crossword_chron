/**
 * Streak calculation utilities.
 * Streak is alive if the user played today OR yesterday.
 * Breaks when 2+ consecutive days are missed.
 *
 * PRD §6.2
 */
import { format, subDays, parseISO } from 'date-fns';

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
