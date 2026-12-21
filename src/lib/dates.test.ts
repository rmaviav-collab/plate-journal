import { describe, expect, it } from 'vitest';
import { addDays, isValidIsoDate, lastDays, toIsoDate, weekStart } from './dates';

describe('dates', () => {
  it('uses local time, not UTC', () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('lists the last N days, oldest first', () => {
    expect(lastDays('2026-12-21', 3)).toEqual(['2026-12-19', '2026-12-20', '2026-12-21']);
  });
  it('starts the week on Sunday', () => {
    expect(weekStart('2026-12-21')).toBe('2026-12-20'); // Monday → Sunday
    expect(weekStart('2026-12-20')).toBe('2026-12-20');
    expect(weekStart('2026-12-26')).toBe('2026-12-20'); // Saturday
  });
  it('validates date strings', () => {
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('../etc')).toBe(false);
  });
});
