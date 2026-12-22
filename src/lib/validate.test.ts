import { describe, expect, it } from 'vitest';
import { parseDay, parseMeta, parseProfile } from './validate';
import { item, profile } from './test-helpers';

describe('stored data validation', () => {
  it('accepts a valid profile and rejects a broken one', () => {
    expect(parseProfile(profile())).toEqual(profile());
    expect(parseProfile({ ...profile(), age: 12 })).toBeNull();
    expect(parseProfile({ ...profile(), activity: 'couch' })).toBeNull();
    expect(parseProfile('hello')).toBeNull();
  });

  it('keeps good items and drops broken ones', () => {
    const day = parseDay(
      { items: [item({ id: 'a' }), { name: 'no id' }, null, item({ id: 'b', quantity: -1 })] },
      '2026-12-21',
    );
    expect(day.items.map((i) => i.id)).toEqual(['a']);
  });

  it('cleans nutrient values and unknown fields', () => {
    const raw = { ...item({ id: 'x' }), perUnit: { kcal: '90', protein: -5 }, meal: 'brunch' };
    const [it0] = parseDay({ items: [raw] }, '2026-12-21').items;
    expect(it0?.perUnit.kcal).toBe(90);
    expect(it0?.perUnit.protein).toBe(0);
    expect(it0?.meal).toBe('snacks');
  });

  it('caps water and drops bad workouts', () => {
    const day = parseDay(
      {
        waterLiters: 99,
        workouts: [
          { id: 'w', type: 'running', minutes: 30 },
          { id: 'z', type: 'flying', minutes: 30 },
        ],
      },
      '2026-12-21',
    );
    expect(day.waterLiters).toBe(0);
    expect(day.workouts).toHaveLength(1);
  });

  it('returns an empty day for missing data', () => {
    expect(parseDay(null, '2026-12-21')).toEqual({
      date: '2026-12-21',
      items: [],
      waterLiters: 0,
      workouts: [],
    });
  });

  it('cleans meta: valid dates only, sorted and unique', () => {
    const m = parseMeta({
      loggedDays: ['2026-12-21', 'nope', '2026-12-20', '2026-12-21'],
      weights: { '2026-12-01': 80, bad: 70, '2026-12-02': 999 },
      badges: ['firstLog', 5],
    });
    expect(m).toEqual({
      loggedDays: ['2026-12-20', '2026-12-21'],
      weights: { '2026-12-01': 80 },
      badges: ['firstLog'],
      myFoods: [],
    });
  });

  it('keeps well-formed personal foods and drops broken ones', () => {
    const m = parseMeta({
      myFoods: [
        {
          id: 'a',
          name: ' עוגת סבתא ',
          perUnit: { kcal: 320, sugar: -4 },
          unit: 'פרוסה',
          quality: 'treat',
        },
        { id: 'b', name: '', perUnit: { kcal: 10 } },
        { id: 'c', name: 'בלי ערכים' },
        'junk',
      ],
    });
    expect(m.myFoods).toHaveLength(1);
    expect(m.myFoods[0]).toMatchObject({
      name: 'עוגת סבתא',
      unit: 'פרוסה',
      quality: 'treat',
      produce: false,
    });
    expect(m.myFoods[0]!.perUnit).toMatchObject({ kcal: 320, sugar: 0 });
  });
});
