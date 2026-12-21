import type { MealId } from './types';

export interface MealInfo {
  id: MealId;
  label: string;
  color: string; // CSS variable
}

export const MEALS: readonly MealInfo[] = [
  { id: 'breakfast', label: 'בוקר', color: 'var(--saf)' },
  { id: 'morningSnack', label: 'ארוחת עשר', color: 'var(--plum)' },
  { id: 'lunch', label: 'צהריים', color: 'var(--red)' },
  { id: 'dinner', label: 'ערב', color: 'var(--blue)' },
  { id: 'snacks', label: 'נשנושים', color: 'var(--green)' },
];

export const MEAL_LABEL = Object.fromEntries(MEALS.map((m) => [m.id, m.label])) as Record<
  MealId,
  string
>;

/** The meal that fits the clock: 4–10 breakfast, 10–12 snack, 12–16 lunch, 16–21 dinner. */
export function mealForHour(hour: number): MealId {
  if (hour < 4) return 'snacks';
  if (hour < 10) return 'breakfast';
  if (hour < 12) return 'morningSnack';
  if (hour < 16) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snacks';
}
