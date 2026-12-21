import { describe, expect, it } from 'vitest';
import { emptyDay, emptyMeta } from '../lib/validate';
import { item } from '../lib/test-helpers';
import { syncLoggedDays, withItemChanges, withItems, withoutItem, withWater } from './journalLogic';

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
