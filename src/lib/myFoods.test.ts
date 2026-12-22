import { describe, expect, it } from 'vitest';
import { foodPerUnit } from './foodItem';
import { MY_FOODS_MAX, myFoodToFood, myFoodToItem, upsertMyFood, type MyFood } from './myFoods';
import { nutrients } from './test-helpers';

const food = (over: Partial<MyFood> = {}): MyFood => ({
  id: 'f1',
  name: 'עוגת שמרים של סבתא',
  perUnit: nutrients({ kcal: 280, sugar: 18 }),
  unit: 'פרוסה',
  quality: 'treat',
  produce: false,
  createdAt: 1,
  ...over,
});

describe('my foods', () => {
  it('works with the database helpers: one unit keeps the entered values', () => {
    const f = myFoodToFood(food());
    expect(f.id).toBe('my:f1');
    expect(foodPerUnit(f).kcal).toBe(280);
    expect(f.unit).toBe('פרוסה');
    expect(myFoodToFood(food({ unit: '' })).unit).toBe('מנה');
  });

  it('becomes a logged item marked as a personal food', () => {
    const it = myFoodToItem(food(), 2, 'snacks', 'x', 5);
    expect(it).toMatchObject({
      id: 'x',
      quantity: 2,
      meal: 'snacks',
      source: 'myFood',
      foodId: 'f1',
    });
    expect(it.perUnit).not.toBe(food().perUnit);
  });

  it('replaces a food with the same name (ignoring spelling marks) and puts it first', () => {
    const list = [food({ id: 'a', name: 'שייק בננה' }), food({ id: 'b', name: 'פשטידה' })];
    const next = upsertMyFood(list, food({ id: 'c', name: 'שיק בננה ' }));
    expect(next.map((f) => f.id)).toEqual(['c', 'b']);
  });

  it(`keeps at most ${MY_FOODS_MAX}`, () => {
    let list: MyFood[] = [];
    for (let i = 0; i < MY_FOODS_MAX + 5; i++)
      list = upsertMyFood(list, food({ id: String(i), name: `מזון ${i}` }));
    expect(list).toHaveLength(MY_FOODS_MAX);
    expect(list[0]!.id).toBe(String(MY_FOODS_MAX + 4));
  });
});
