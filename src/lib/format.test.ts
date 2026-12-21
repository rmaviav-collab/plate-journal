import { describe, expect, it } from 'vitest';
import { dayLabel, itemTitle } from './format';

describe('format', () => {
  it('names today and yesterday', () => {
    expect(dayLabel('2026-12-21', '2026-12-21')).toBe('היום');
    expect(dayLabel('2026-12-20', '2026-12-21')).toBe('אתמול');
    expect(dayLabel('2026-12-15', '2026-12-21')).toContain('15');
  });
  it('shows quantity only when not 1', () => {
    expect(itemTitle('ביצה', 1)).toBe('ביצה');
    expect(itemTitle('ביצה', 2)).toBe('2 × ביצה');
    expect(itemTitle('אבוקדו', 0.5)).toBe('0.5 × אבוקדו');
  });
});
