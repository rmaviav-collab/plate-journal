import { describe, expect, it } from 'vitest';
import { emptyDay, emptyMeta } from '../lib/validate';
import { item } from '../lib/test-helpers';
import {
  copiedMeal,
  syncLoggedDays,
  withItemChanges,
  withItems,
  withoutItem,
  withWater,
} from './journalLogic';

const day = emptyDay('2026-12-21');

describe('journal state changes', () => {
  it('adds, changes and removes items without touching the original', () => {
    const a = withItems(day, [item({ id: 'a' }), item({ id: 'b' })]);
    expect(day.items).toHaveLength(0);
    const b = withItemChanges(a, 'a', { quantity: 3, meal: 'dinner' });
    expect(b.items[0]).toMatchObject({ quantity: 3, meal: 'dinner' });
    expect(withoutItem(b, 'a').items.map((i) => i.id)).toEqual(['b']);
  });

  it('moves water in half liters', () => {
    expect(withWater(day, 1).waterLiters).toBe(0.5);
    expect(withWater(day, -1).waterLiters).toBe(0);
  });

  it('records a logged day for the streak, and removes it when emptied', () => {
    const logged = syncLoggedDays(emptyMeta(), withItems(day, [item()]));
    expect(logged.loggedDays).toEqual(['2026-12-21']);
    expect(syncLoggedDays(logged, day).loggedDays).toEqual([]);
  });

  it('returns the same meta object when nothing changed', () => {
    const meta = emptyMeta();
    expect(syncLoggedDays(meta, day)).toBe(meta);
  });
});

describe('copying a meal', () => {
  it('copies only that meal, with new ids', () => {
    const from = {
      date: '2026-12-21',
      items: [item({ id: 'a', meal: 'breakfast' }), item({ id: 'b', meal: 'lunch' })],
      waterLiters: 0,
      workouts: [],
    };
    let n = 0;
    const copy = copiedMeal(from, 'breakfast', 99, () => `new${++n}`);
    expect(copy).toHaveLength(1);
    expect(copy[0]).toMatchObject({ id: 'new1', meal: 'breakfast', createdAt: 99 });
    expect(copiedMeal(undefined, 'lunch')).toEqual([]);
  });
});
