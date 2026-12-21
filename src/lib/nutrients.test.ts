import { describe, expect, it } from 'vitest';
import { cleanNutrients, itemTotal, produceServings, sumItems } from './nutrients';
import { item, nutrients } from './test-helpers';

describe('nutrients', () => {
  it('multiplies per-unit values by quantity', () => {
    const t = itemTotal({ perUnit: nutrients({ kcal: 75, protein: 3.5 }), quantity: 2 });
    expect(t.kcal).toBe(150);
    expect(t.protein).toBe(7);
  });

  it('sums all 12 nutrients across items', () => {
    const t = sumItems([
      item({ perUnit: nutrients({ kcal: 100, iron: 1.5, b12: 0.4 }) }),
      item({ perUnit: nutrients({ kcal: 50, iron: 0.5, vitaminC: 30 }), quantity: 2 }),
    ]);
    expect(t).toMatchObject({ kcal: 200, iron: 2.5, b12: 0.4, vitaminC: 60 });
  });

  it('returns zeros for an empty day', () => {
    expect(sumItems([]).kcal).toBe(0);
  });

  it('cleans loose input: negatives, text and missing keys become 0', () => {
    const n = cleanNutrients({ kcal: '120', protein: -3, fat: 'abc' as unknown });
    expect(n.kcal).toBe(120);
    expect(n.protein).toBe(0);
    expect(n.fat).toBe(0);
    expect(n.b12).toBe(0);
  });

  it('counts produce servings with quantity', () => {
    expect(
      produceServings([
        item({ produce: true, quantity: 2 }),
        item({ produce: false }),
        item({ produce: true }),
      ]),
    ).toBe(3);
  });
});
