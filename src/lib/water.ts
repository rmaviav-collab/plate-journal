export const WATER_GOAL_L = 2;
export const WATER_STEP_L = 0.5;
export const WATER_MAX_L = 4;

export function addWater(current: number): number {
  return Math.min(WATER_MAX_L, current + WATER_STEP_L);
}
export function removeWater(current: number): number {
  return Math.max(0, current - WATER_STEP_L);
}

const STEPS = [
  'חצי ליטר ראשון, התחלה מצוינת',
  'כבר ליטר! חצי מהדרך',
  'ליטר וחצי, עוד קצת',
  '2 ליטר! הגוף שלך מודה לך',
];

/** Encouragement after reaching `liters`. */
export function waterMessage(liters: number): { title: string; body: string } {
  const i = Math.round(liters / WATER_STEP_L) - 1;
  const title = STEPS[i] ?? 'מעבר ליעד המים, יופי';
  return { title, body: i === 3 ? 'מים עוזרים לשובע, לריכוז ולאנרגיה.' : '' };
}
