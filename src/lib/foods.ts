import data from '../data/foods.json';
import { scaleNutrients } from './nutrients';
import type { LoggedItem, MealId, Nutrients, Quality } from './types';

export type FoodCategory =
  | 'bread'
  | 'grains'
  | 'dairy'
  | 'eggs'
  | 'meat'
  | 'fish'
  | 'legumes'
  | 'vegetables'
  | 'fruits'
  | 'nuts'
  | 'spreads'
  | 'fats'
  | 'condiments'
  | 'soups'
  | 'dishes'
  | 'snacks'
  | 'sweets'
  | 'drinks'
  | 'alcohol';

export interface Food {
  id: string;
  name: string;
  aliases: string[];
  category: FoodCategory;
  /** Common unit in Hebrew, e.g. "פרוסה (30 גרם)". */
  unit: string;
  /** Weight of one unit in grams (or ml). */
  grams: number;
  quality: Quality;
  produce: boolean;
  /** Estimated values per 100 g. */
  per100: Nutrients;
}

export const FOODS: readonly Food[] = data.foods as Food[];
export const FOODS_NOTE: string = data.note;

const byId = new Map(FOODS.map((f) => [f.id, f]));
export function foodById(id: string): Food | undefined {
  return byId.get(id);
}

/** Nutrients for one unit of the food. */
export function foodPerUnit(food: Pick<Food, 'per100' | 'grams'>): Nutrients {
  return scaleNutrients(food.per100, food.grams / 100);
}

export function foodToItem(
  food: Food,
  quantity: number,
  meal: MealId,
  id: string,
  now = Date.now(),
): LoggedItem {
  return {
    id,
    meal,
    name: food.name,
    perUnit: foodPerUnit(food),
    quantity,
    unitLabel: food.unit,
    quality: food.quality,
    produce: food.produce,
    source: 'database',
    foodId: food.id,
    createdAt: now,
  };
}
