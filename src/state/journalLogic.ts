/** Pure state changes for the journal, kept apart from React so they are easy to test. */
import type { DayLog, LoggedItem, MealId, Meta, Workout } from '../lib/types';
import { newId } from '../lib/id';
import { addWater, removeWater } from '../lib/water';

export function withItems(day: DayLog, items: readonly LoggedItem[]): DayLog {
  return { ...day, items: [...day.items, ...items] };
}

export function withoutItem(day: DayLog, id: string): DayLog {
  return { ...day, items: day.items.filter((i) => i.id !== id) };
}

export function withItemChanges(
  day: DayLog,
  id: string,
  changes: { quantity?: number; meal?: MealId },
): DayLog {
  return { ...day, items: day.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) };
}

export function withWater(day: DayLog, direction: 1 | -1): DayLog {
  return {
    ...day,
    waterLiters: direction > 0 ? addWater(day.waterLiters) : removeWater(day.waterLiters),
  };
}

/** Keeps the list of logged days (for the streak) in step with the day's items. */
export function syncLoggedDays(meta: Meta, day: DayLog): Meta {
  const has = meta.loggedDays.includes(day.date);
  if (day.items.length && !has)
    return { ...meta, loggedDays: [...meta.loggedDays, day.date].sort().slice(-800) };
  if (!day.items.length && has)
    return { ...meta, loggedDays: meta.loggedDays.filter((d) => d !== day.date) };
  return meta;
}

/** Fresh copies of one meal's items from another day (new ids, so both days stay independent). */
export function copiedMeal(
  from: DayLog | undefined,
  meal: MealId,
  now = Date.now(),
  makeId: () => string = newId,
): LoggedItem[] {
  return (from?.items ?? [])
    .filter((i) => i.meal === meal)
    .map((i) => ({ ...i, id: makeId(), createdAt: now }));
}

export function withWorkout(day: DayLog, workout: Workout): DayLog {
  return { ...day, workouts: [...day.workouts, workout] };
}

export function withoutWorkout(day: DayLog, id: string): DayLog {
  return { ...day, workouts: day.workouts.filter((w) => w.id !== id) };
}
