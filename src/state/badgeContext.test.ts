import { describe, expect, it } from 'vitest';
import { addDays } from '../lib/dates';
import { item, nutrients, profile, workout } from '../lib/test-helpers';
import type { DayLog } from '../lib/types';
import { emptyDay, emptyMeta } from '../lib/validate';
import { awardBadges, buildBadgeContext } from './badgeContext';

const today = '2026-12-22';

function dayWith(date: string, kcal: number, extra: Partial<DayLog> = {}): DayLog {
  return { ...emptyDay(date), items: [item({ perUnit: nutrients({ kcal }) })], ...extra };
}

describe('badge context from the journal', () => {
  it('reads the last 7 days of calories, oldest first, with 0 for empty days', () => {
    const history = new Map([[addDays(today, -1), dayWith(addDays(today, -1), 1500)]]);
    const ctx = buildBadgeContext({
      today,
      day: dayWith(today, 700),
      meta: emptyMeta(),
      history,
      profile: profile(),
    });
    expect(ctx.last7Kcal).toEqual([0, 0, 0, 0, 0, 1500, 700]);
  });

  it('notices workouts anywhere in the loaded history', () => {
    const history = new Map([
      [addDays(today, -3), { ...emptyDay(addDays(today, -3)), workouts: [workout()] }],
    ]);
    const ctx = buildBadgeContext({
      today,
      day: emptyDay(today),
      meta: emptyMeta(),
      history,
      profile: null,
    });
    expect(ctx.everWorkedOut).toBe(true);
  });

  it('orders weights by date', () => {
    const meta = { ...emptyMeta(), weights: { '2026-12-20': 79, '2026-12-01': 81 } };
    const ctx = buildBadgeContext({
      today,
      day: emptyDay(today),
      meta,
      history: new Map(),
      profile: profile(),
    });
    expect(ctx.weights).toEqual([81, 79]);
  });
});

describe('awarding badges', () => {
  it('awards the first-log badge once', () => {
    const meta = { ...emptyMeta(), loggedDays: [today] };
    const first = awardBadges({
      today,
      day: dayWith(today, 300),
      meta,
      history: new Map(),
      profile: profile(),
    });
    expect(first.earned).toEqual(['firstLog']);
    const again = awardBadges({
      today,
      day: dayWith(today, 300),
      meta: first.meta,
      history: new Map(),
      profile: profile(),
    });
    expect(again.earned).toEqual([]);
    expect(again.meta).toBe(first.meta);
  });
});
