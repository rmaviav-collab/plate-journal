import { describe, expect, it } from 'vitest';
import { FOODS, FOODS_NOTE, foodById, foodPerUnit, foodToItem } from './foods';
import { itemTotal } from './nutrients';
import tsv from '../../data/foods.tsv?raw';

describe('food database', () => {
  it('has about 300 common Israeli foods', () => {
    expect(FOODS.length).toBeGreaterThanOrEqual(300);
  });

  it('is in sync with data/foods.tsv (run `npm run foods` after editing it)', () => {
    const rows = tsv.split('\n').filter((l) => l.trim() && !l.startsWith('#'));
    expect(FOODS.length).toBe(rows.length);
  });

  it('says the values are estimates', () => {
    expect(FOODS_NOTE).toContain('משוערים');
  });

  it('has unique ids and names', () => {
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length);
    expect(new Set(FOODS.map((f) => f.name)).size).toBe(FOODS.length);
  });

  it('has a unit and sane values for every food', () => {
    for (const f of FOODS) {
      expect(f.unit, f.id).not.toBe('');
      expect(f.grams, f.id).toBeGreaterThan(0);
      expect(f.per100.kcal, f.id).toBeLessThanOrEqual(900);
      expect(f.per100.sugar, f.id).toBeLessThanOrEqual(f.per100.carbs + 0.5);
      expect(['good', 'ok', 'treat']).toContain(f.quality);
    }
  });

  it('covers every kind of food', () => {
    const cats = new Set(FOODS.map((f) => f.category));
    for (const c of ['bread', 'dairy', 'meat', 'fish', 'legumes', 'vegetables', 'fruits', 'drinks'])
      expect(cats).toContain(c);
    expect(FOODS.filter((f) => f.produce).length).toBeGreaterThan(50);
  });

  it('computes values per unit from values per 100 g', () => {
    const bread = foodById('bread-whole-wheat')!;
    const unit = foodPerUnit(bread);
    expect(unit.kcal).toBeCloseTo(75); // 250 × 30/100
    expect(unit.protein).toBeCloseTo(3.75);
  });

  it('turns a food into a logged item', () => {
    const item = foodToItem(foodById('egg')!, 2, 'breakfast', 'x1', 1000);
    expect(item).toMatchObject({
      name: 'ביצה',
      quantity: 2,
      meal: 'breakfast',
      source: 'database',
    });
    expect(itemTotal(item).kcal).toBeCloseTo(143);
  });
});
