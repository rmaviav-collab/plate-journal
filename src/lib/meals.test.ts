import { describe, expect, it } from 'vitest';
import { MEALS, mealForHour } from './meals';

describe('meals', () => {
  it('has five meals in order', () => {
    expect(MEALS.map((m) => m.label)).toEqual(['בוקר', 'ארוחת עשר', 'צהריים', 'ערב', 'נשנושים']);
  });
  it.each([
    [2, 'snacks'],
    [7, 'breakfast'],
    [10, 'morningSnack'],
    [11, 'morningSnack'],
    [13, 'lunch'],
    [16, 'dinner'],
    [20, 'dinner'],
    [22, 'snacks'],
  ] as const)('at %i:00 picks %s', (hour, meal) => {
    expect(mealForHour(hour)).toBe(meal);
  });
});
