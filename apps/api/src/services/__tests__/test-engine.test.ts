import { describe, it, expect } from 'vitest';
import { testEngine } from '../test-engine.js';

describe('testEngine.getPeriodBounds', () => {
  describe('weekly', () => {
    it('returns Monday 00:00 to Sunday 23:59:59 for a Wednesday', () => {
      // 2025-01-15 is a Wednesday
      const ref = new Date(2025, 0, 15, 10, 30, 0);
      const { start, end } = testEngine.getPeriodBounds('weekly', ref)!;

      expect(start.getFullYear()).toBe(2025);
      expect(start.getMonth()).toBe(0);
      expect(start.getDate()).toBe(13); // Monday
      expect(start.getHours()).toBe(0);
      expect(start.getMinutes()).toBe(0);
      expect(start.getSeconds()).toBe(0);
      expect(start.getMilliseconds()).toBe(0);

      expect(end.getDate()).toBe(19); // Sunday
      expect(end.getHours()).toBe(23);
      expect(end.getMinutes()).toBe(59);
      expect(end.getSeconds()).toBe(59);
      expect(end.getMilliseconds()).toBe(999);
    });

    it('returns correct bounds when reference is a Monday', () => {
      // 2025-01-13 is a Monday
      const ref = new Date(2025, 0, 13, 8, 0, 0);
      const { start, end } = testEngine.getPeriodBounds('weekly', ref)!;

      expect(start.getDate()).toBe(13); // same Monday
      expect(end.getDate()).toBe(19); // Sunday
    });

    it('returns correct bounds when reference is a Sunday', () => {
      // 2025-01-19 is a Sunday
      const ref = new Date(2025, 0, 19, 20, 0, 0);
      const { start, end } = testEngine.getPeriodBounds('weekly', ref)!;

      expect(start.getDate()).toBe(13); // Monday
      expect(end.getDate()).toBe(19); // same Sunday
    });
  });

  describe('monthly', () => {
    it('returns 1st to last day of month', () => {
      // January 2025 has 31 days
      const ref = new Date(2025, 0, 15);
      const { start, end } = testEngine.getPeriodBounds('monthly', ref)!;

      expect(start.getFullYear()).toBe(2025);
      expect(start.getMonth()).toBe(0);
      expect(start.getDate()).toBe(1);
      expect(start.getHours()).toBe(0);

      expect(end.getDate()).toBe(31);
      expect(end.getHours()).toBe(23);
      expect(end.getMinutes()).toBe(59);
      expect(end.getSeconds()).toBe(59);
      expect(end.getMilliseconds()).toBe(999);
    });

    it('handles February in a non-leap year', () => {
      // 2025 is not a leap year
      const ref = new Date(2025, 1, 10);
      const { start, end } = testEngine.getPeriodBounds('monthly', ref)!;

      expect(start.getDate()).toBe(1);
      expect(end.getDate()).toBe(28);
    });

    it('handles February in a leap year', () => {
      // 2024 is a leap year
      const ref = new Date(2024, 1, 10);
      const { start, end } = testEngine.getPeriodBounds('monthly', ref)!;

      expect(start.getDate()).toBe(1);
      expect(end.getDate()).toBe(29);
    });
  });

  describe('annual', () => {
    it('returns Jan 1 to Dec 31', () => {
      const ref = new Date(2025, 5, 15);
      const { start, end } = testEngine.getPeriodBounds('annual', ref)!;

      expect(start.getFullYear()).toBe(2025);
      expect(start.getMonth()).toBe(0);
      expect(start.getDate()).toBe(1);
      expect(start.getHours()).toBe(0);

      expect(end.getFullYear()).toBe(2025);
      expect(end.getMonth()).toBe(11);
      expect(end.getDate()).toBe(31);
      expect(end.getHours()).toBe(23);
      expect(end.getMinutes()).toBe(59);
      expect(end.getSeconds()).toBe(59);
      expect(end.getMilliseconds()).toBe(999);
    });
  });

  describe('unknown frequency', () => {
    it('throws for unknown frequency', () => {
      expect(() => testEngine.getPeriodBounds('daily', new Date())).toThrowError(
        'Unknown frequency: daily',
      );
    });
  });
});
