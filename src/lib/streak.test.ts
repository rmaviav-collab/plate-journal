import { describe, expect, it } from 'vitest';
import { streakLength } from './streak';

describe('streak', () => {
  it('is 0 with nothing logged', () => {
    expect(streakLength([], '2026-12-21')).toBe(0);
  });
  it('counts consecutive days ending today', () => {
    expect(streakLength(['2026-12-19', '2026-12-20', '2026-12-21'], '2026-12-21')).toBe(3);
  });
  it('does not break before today is logged', () => {
    expect(streakLength(['2026-12-19', '2026-12-20'], '2026-12-21')).toBe(2);
  });
  it('breaks on a missed day', () => {
    expect(
      streakLength(['2026-12-17', '2026-12-18', '2026-12-20', '2026-12-21'], '2026-12-21'),
    ).toBe(2);
    expect(streakLength(['2026-12-18', '2026-12-19'], '2026-12-21')).toBe(0);
  });
  it('crosses month boundaries', () => {
    expect(streakLength(['2026-11-30', '2026-12-01'], '2026-12-01')).toBe(2);
  });
});
