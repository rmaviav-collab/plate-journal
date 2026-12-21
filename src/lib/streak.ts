import { addDays } from './dates';

/**
 * Consecutive days with at least one logged item, ending today.
 * Today not logged yet does not break the streak: it counts back from yesterday.
 */
export function streakLength(loggedDays: Iterable<string>, todayIso: string): number {
  const set = new Set(loggedDays);
  let day = set.has(todayIso) ? todayIso : addDays(todayIso, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
