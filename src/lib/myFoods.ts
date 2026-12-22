/** Foods the user entered by hand and chose to keep ("המזונות שלי"). */
import type { Food } from './foodItem';
import { normalize } from './hebrew';
import type { LoggedItem, MealId, Nutrients, Quality } from './types';

export interface MyFood {
  id: string;
  name: string;
  /** Nutrients for one unit, as the user entered them. */
  perUnit: Nutrients;
  /** e.g. "מנה", "כוס"; empty means one serving. */
  unit: string;
  quality: Quality;
  produce: boolean;
  createdAt: number;
}

export const MY_FOODS_MAX = 200;
export const MY_FOOD_PREFIX = 'my:';
export const DEFAULT_UNIT = 'מנה';

/** Lets the same search and picker work for personal foods. One unit = "100 g" here. */
export function myFoodToFood(f: MyFood): Food {
  return {
    id: MY_FOOD_PREFIX + f.id,
    name: f.name,
    aliases: [],
    category: 'dishes',
    unit: f.unit || DEFAULT_UNIT,
    grams: 100,
    quality: f.quality,
    produce: f.produce,
    per100: f.perUnit,
  };
}

export const isMyFoodId = (foodId: string) => foodId.startsWith(MY_FOOD_PREFIX);

export function myFoodToItem(
  f: MyFood,
  quantity: number,
  meal: MealId,
  id: string,
  now = Date.now(),
): LoggedItem {
  return {
    id,
    meal,
    name: f.name,
    perUnit: { ...f.perUnit },
    quantity,
    unitLabel: f.unit || DEFAULT_UNIT,
    quality: f.quality,
    produce: f.produce,
    source: 'myFood',
    foodId: f.id,
    createdAt: now,
  };
}

/** Adds a food, replacing one with the same name; newest first, capped. */
export function upsertMyFood(list: readonly MyFood[], food: MyFood): MyFood[] {
  const key = normalize(food.name);
  const rest = list.filter((f) => normalize(f.name) !== key && f.id !== food.id);
  return [food, ...rest].slice(0, MY_FOODS_MAX);
}
