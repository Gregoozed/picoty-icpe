import { describe, it, expect } from 'vitest';
import { parsePeriodToDate } from '../dates.js';

describe('parsePeriodToDate', () => {
  it('returns a Date ~7 days ago for "7d"', () => {
    const result = parsePeriodToDate('7d');
    expect(result).toBeInstanceOf(Date);
    const diffMs = Date.now() - result!.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    // The function zeroes hours, so diff can be up to ~1 day more
    expect(diffDays).toBeGreaterThanOrEqual(7);
    expect(diffDays).toBeLessThanOrEqual(8);
  });

  it('returns a Date ~30 days ago for "30d"', () => {
    const result = parsePeriodToDate('30d');
    expect(result).toBeInstanceOf(Date);
    const diffMs = Date.now() - result!.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeGreaterThanOrEqual(30);
    expect(diffDays).toBeLessThanOrEqual(31);
  });

  it('returns a Date ~3 months ago for "3m"', () => {
    const result = parsePeriodToDate('3m');
    expect(result).toBeInstanceOf(Date);
    const diffMs = Date.now() - result!.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    // 3 months is roughly 89-92 days
    expect(diffDays).toBeGreaterThanOrEqual(85);
    expect(diffDays).toBeLessThanOrEqual(95);
  });

  it('returns a Date ~6 months ago for "6m"', () => {
    const result = parsePeriodToDate('6m');
    expect(result).toBeInstanceOf(Date);
    const diffMs = Date.now() - result!.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeGreaterThanOrEqual(175);
    expect(diffDays).toBeLessThanOrEqual(190);
  });

  it('returns a Date ~1 year ago for "12m"', () => {
    const result = parsePeriodToDate('12m');
    expect(result).toBeInstanceOf(Date);
    const diffMs = Date.now() - result!.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeGreaterThanOrEqual(364);
    expect(diffDays).toBeLessThanOrEqual(367);
  });

  it('returns undefined for unknown period like "xyz"', () => {
    expect(parsePeriodToDate('xyz')).toBeUndefined();
  });

  it('returns undefined for empty string', () => {
    expect(parsePeriodToDate('')).toBeUndefined();
  });

  it('sets hours to 0,0,0,0', () => {
    const result = parsePeriodToDate('7d')!;
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });
});
