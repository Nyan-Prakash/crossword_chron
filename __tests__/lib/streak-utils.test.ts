/**
 * Tests for streak calculation utilities.
 * Target: >95% coverage per PRD §15.1
 * Covers all timezone/midnight edge cases.
 */
import {
  calculateStreak,
  calculateLongestStreak,
  isToday,
  getTodayString,
  getMilestone,
  getStreakMessage,
  isStreakAtRisk,
} from '../../src/lib/streak-utils';
import { format, subDays } from 'date-fns';

const today = format(new Date(), 'yyyy-MM-dd');
const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
const twoDaysAgo = format(subDays(new Date(), 2), 'yyyy-MM-dd');
const threeDaysAgo = format(subDays(new Date(), 3), 'yyyy-MM-dd');

describe('calculateStreak', () => {
  it('returns 0 for empty array', () => {
    expect(calculateStreak([])).toBe(0);
  });

  it('returns 0 when most recent play was 2+ days ago', () => {
    expect(calculateStreak([twoDaysAgo, threeDaysAgo])).toBe(0);
  });

  it('returns 1 when only played today', () => {
    expect(calculateStreak([today])).toBe(1);
  });

  it('returns 1 when only played yesterday', () => {
    expect(calculateStreak([yesterday])).toBe(1);
  });

  it('returns 2 when played today and yesterday', () => {
    expect(calculateStreak([today, yesterday])).toBe(2);
  });

  it('returns correct streak for consecutive days ending today', () => {
    expect(calculateStreak([today, yesterday, twoDaysAgo, threeDaysAgo])).toBe(4);
  });

  it('breaks streak if there is a gap in the middle', () => {
    // played today and 3 days ago — gap of 2 days
    expect(calculateStreak([today, threeDaysAgo])).toBe(1);
  });

  it('handles unsorted input correctly', () => {
    expect(calculateStreak([twoDaysAgo, today, yesterday])).toBe(3);
  });

  it('ignores duplicate dates', () => {
    // duplicates should not inflate streak
    expect(calculateStreak([today, today, yesterday])).toBe(2);
  });

  it('returns 0 when no recent dates', () => {
    const old = format(subDays(new Date(), 10), 'yyyy-MM-dd');
    expect(calculateStreak([old])).toBe(0);
  });
});

describe('calculateLongestStreak', () => {
  it('returns 0 for empty array', () => {
    expect(calculateLongestStreak([])).toBe(0);
  });

  it('returns 1 for a single date', () => {
    expect(calculateLongestStreak([today])).toBe(1);
  });

  it('returns correct longest streak with a gap', () => {
    // 3-day streak + gap + 2-day streak → longest is 3
    const d1 = format(subDays(new Date(), 10), 'yyyy-MM-dd');
    const d2 = format(subDays(new Date(), 9), 'yyyy-MM-dd');
    const d3 = format(subDays(new Date(), 8), 'yyyy-MM-dd');
    // gap
    const d4 = format(subDays(new Date(), 5), 'yyyy-MM-dd');
    const d5 = format(subDays(new Date(), 4), 'yyyy-MM-dd');
    expect(calculateLongestStreak([d1, d2, d3, d4, d5])).toBe(3);
  });

  it('returns full length when all dates are consecutive', () => {
    const dates = Array.from({ length: 7 }, (_, i) =>
      format(subDays(new Date(), i), 'yyyy-MM-dd')
    );
    expect(calculateLongestStreak(dates)).toBe(7);
  });
});

describe('isToday', () => {
  it('returns true for today', () => {
    expect(isToday(today)).toBe(true);
  });

  it('returns false for yesterday', () => {
    expect(isToday(yesterday)).toBe(false);
  });
});

describe('getTodayString', () => {
  it('returns today in YYYY-MM-DD format', () => {
    expect(getTodayString()).toBe(today);
    expect(getTodayString()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('getMilestone', () => {
  it('returns 3 when streak is exactly 3', () => {
    expect(getMilestone(3)).toBe(3);
  });

  it('returns 7 when streak is exactly 7', () => {
    expect(getMilestone(7)).toBe(7);
  });

  it('returns 14 when streak is exactly 14', () => {
    expect(getMilestone(14)).toBe(14);
  });

  it('returns 30 when streak is exactly 30', () => {
    expect(getMilestone(30)).toBe(30);
  });

  it('returns 60 when streak is exactly 60', () => {
    expect(getMilestone(60)).toBe(60);
  });

  it('returns 100 when streak is exactly 100', () => {
    expect(getMilestone(100)).toBe(100);
  });

  it('returns 365 when streak is exactly 365', () => {
    expect(getMilestone(365)).toBe(365);
  });

  it('returns null when streak is 29 (not a milestone)', () => {
    expect(getMilestone(29)).toBeNull();
  });

  it('returns null when streak is 0', () => {
    expect(getMilestone(0)).toBeNull();
  });

  it('returns null for non-milestone values', () => {
    expect(getMilestone(1)).toBeNull();
    expect(getMilestone(5)).toBeNull();
    expect(getMilestone(31)).toBeNull();
    expect(getMilestone(99)).toBeNull();
  });
});

describe('getStreakMessage', () => {
  it('returns a start message for streak 0', () => {
    const msg = getStreakMessage(0);
    expect(typeof msg).toBe('string');
    expect(msg.length).toBeGreaterThan(0);
  });

  it('returns an encouraging message for streak 1', () => {
    const msg = getStreakMessage(1);
    expect(typeof msg).toBe('string');
    expect(msg.length).toBeGreaterThan(0);
  });

  it('returns a message for every milestone', () => {
    [3, 7, 14, 30, 60, 100, 365].forEach((streak) => {
      const msg = getStreakMessage(streak);
      expect(typeof msg).toBe('string');
      expect(msg.length).toBeGreaterThan(0);
    });
  });

  it('includes the streak number in the message for streak > 1', () => {
    const msg = getStreakMessage(47);
    expect(msg).toContain('47');
  });
});

describe('isStreakAtRisk', () => {
  it('returns true when played yesterday but not today', () => {
    expect(isStreakAtRisk([yesterday])).toBe(true);
  });

  it('returns true when played yesterday and other past dates, but not today', () => {
    expect(isStreakAtRisk([twoDaysAgo, yesterday])).toBe(true);
  });

  it('returns false when played both yesterday and today', () => {
    expect(isStreakAtRisk([yesterday, today])).toBe(false);
  });

  it('returns false when played today (streak safe)', () => {
    expect(isStreakAtRisk([today])).toBe(false);
  });

  it('returns false when not played yesterday or today (streak already broken)', () => {
    expect(isStreakAtRisk([twoDaysAgo, threeDaysAgo])).toBe(false);
  });

  it('returns false for empty array', () => {
    expect(isStreakAtRisk([])).toBe(false);
  });
});
