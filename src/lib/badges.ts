import { UNDERWEIGHT_BMI } from './targets';
import { UNDER_EATING_SHARE, PRODUCE_GOAL } from './summary';
import { WATER_GOAL_L } from './water';
import { WEEKLY_MINUTES_GOAL } from './exercise';

/**
 * Surprise badges. The list is never shown in advance: the UI renders only earned badges,
 * and the badges area appears after the first one.
 */
export type BadgeId =
  | 'firstLog'
  | 'streak3'
  | 'streak7'
  | 'streak30'
  | 'produce5'
  | 'fiberGoal'
  | 'weekOnTarget'
  | 'water2'
  | 'kg1'
  | 'kg3'
  | 'firstWorkout'
  | 'active150';

export interface BadgeInfo {
  id: BadgeId;
  title: string;
  color: string;
  /** Short glyph drawn inside the badge (text or an icon key). */
  glyph: string;
}

export const BADGES: readonly BadgeInfo[] = [
  { id: 'firstLog', title: 'רישום ראשון', color: 'var(--blue)', glyph: 'check' },
  { id: 'streak3', title: '3 ימים ברצף', color: 'var(--saf)', glyph: '3' },
  { id: 'streak7', title: 'שבוע ברצף', color: 'var(--saf)', glyph: '7' },
  { id: 'streak30', title: 'חודש ברצף', color: 'var(--red)', glyph: '30' },
  { id: 'produce5', title: '5 ירקות ופירות ביום', color: 'var(--green)', glyph: 'leaf' },
  { id: 'fiberGoal', title: 'יעד סיבים', color: 'var(--green)', glyph: 'wheat' },
  { id: 'weekOnTarget', title: 'שבוע שלם ביעד', color: 'var(--blue)', glyph: 'calendar' },
  { id: 'water2', title: '2 ליטר מים ביום', color: 'var(--blue)', glyph: 'drop' },
  { id: 'kg1', title: 'ק"ג ראשון', color: 'var(--red)', glyph: '-1' },
  { id: 'kg3', title: '3 ק"ג', color: 'var(--red)', glyph: '-3' },
  { id: 'firstWorkout', title: 'אימון ראשון', color: 'var(--plum)', glyph: 'shoe' },
  { id: 'active150', title: '150 דקות תנועה בשבוע', color: 'var(--plum)', glyph: '150' },
];

export interface BadgeContext {
  everLogged: boolean;
  streak: number;
  /** Today's numbers. */
  produceServings: number;
  fiber: number;
  fiberGoal: number;
  waterLiters: number;
  /** Calories for each of the last 7 days (0 = nothing logged) and the target. */
  last7Kcal: readonly number[];
  target: number | null;
  /** Weights in date order. */
  weights: readonly number[];
  currentBmi: number | null;
  everWorkedOut: boolean;
  weekMinutes: number;
}

/** All badges the context qualifies for (earned or not yet). */
export function qualifyingBadges(c: BadgeContext): BadgeId[] {
  const ids: BadgeId[] = [];
  if (c.everLogged) ids.push('firstLog');
  if (c.streak >= 3) ids.push('streak3');
  if (c.streak >= 7) ids.push('streak7');
  if (c.streak >= 30) ids.push('streak30');
  if (c.produceServings >= PRODUCE_GOAL) ids.push('produce5');
  if (c.fiberGoal > 0 && c.fiber >= c.fiberGoal) ids.push('fiberGoal');
  if (c.waterLiters >= WATER_GOAL_L) ids.push('water2');

  // A week on target means eating ENOUGH too: under 60% doesn't count.
  const t = c.target;
  if (
    t &&
    c.last7Kcal.length === 7 &&
    c.last7Kcal.every((k) => k >= t * UNDER_EATING_SHARE && k <= t * 1.05)
  )
    ids.push('weekOnTarget');

  // Weight-loss badges are never given when the current BMI is underweight.
  const first = c.weights[0];
  const last = c.weights[c.weights.length - 1];
  if (first !== undefined && last !== undefined && (c.currentBmi ?? 0) >= UNDERWEIGHT_BMI) {
    const lost = first - last;
    if (lost >= 1) ids.push('kg1');
    if (lost >= 3) ids.push('kg3');
  }

  if (c.everWorkedOut) ids.push('firstWorkout');
  if (c.weekMinutes >= WEEKLY_MINUTES_GOAL) ids.push('active150');
  return ids;
}

/** Badges to award now: qualifying ones the person doesn't have yet. */
export function newBadges(c: BadgeContext, owned: readonly string[]): BadgeId[] {
  const have = new Set(owned);
  return qualifyingBadges(c).filter((id) => !have.has(id));
}

export function badgeInfo(id: string): BadgeInfo | undefined {
  return BADGES.find((b) => b.id === id);
}
