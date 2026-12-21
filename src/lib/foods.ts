import data from '../data/foods.json';
import type { Food } from './foodItem';

export type { Food, FoodCategory } from './foodItem';
export { foodPerUnit, foodToItem } from './foodItem';

export const FOODS: readonly Food[] = data.foods as Food[];
export const FOODS_NOTE: string = data.note;

const byId = new Map(FOODS.map((f) => [f.id, f]));
export function foodById(id: string): Food | undefined {
  return byId.get(id);
}
