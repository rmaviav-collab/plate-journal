import { describe, expect, it } from 'vitest';
import { dayBalance, dayBurn, suggestActivityLevel, weekMinutes, workoutKcal } from './exercise';
import { addDays, weekStart } from './dates';
import { workout } from './test-helpers';
import type { DayLog } from './types';

describe('exercise burn (net MET × kg × hours)', () => {
  it('estimates walking 60 minutes at 70 kg', () => {
    expect(workoutKcal('walking', 60, 70)).toBe(175); // (3.5−1)×70×1
  });
  it('scales with minutes and weight', () => {
    expect(workoutKcal('running', 30, 80)).toBe(320); // 8×80×0.5
    expect(workoutKcal('running', 0, 80)).toBe(0);
    expect(workoutKcal('running', -10, 80)).toBe(0);
  });
  it('sums a day', () => {
    expect(dayBurn([workout({ minutes: 60 }), workout({ type: 'yoga', minutes: 60 })], 70)).toBe(
      280,
    );
  });
});

describe('exercise is a bonus, not more food', () => {
  it('adds burn to the deficit while the target stays the same', () => {
    const b = dayBalance(2200, 1710, 1700, 175);
    expect(b.plannedDeficit).toBe(490);
    expect(b.exerciseBonus).toBe(175);
    expect(b.totalDeficit).toBe(675);
  });
});

function days(entries: Record<string, number[]>): Map<string, Pick<DayLog, 'workouts'>> {
  return new Map(
    Object.entries(entries).map(([d, mins]) => [
      d,
      { workouts: mins.map((m) => workout({ minutes: m })) },
    ]),
  );
}

describe('weekly minutes (Sunday to Saturday)', () => {
  it('counts only this week', () => {
    const d = days({ '2026-12-19': [60], '2026-12-20': [30], '2026-12-21': [45, 15] });
    expect(weekMinutes(d, '2026-12-21')).toBe(90);
  });
});

describe('activity-level suggestion', () => {
  const today = '2026-12-21';
  /** n sessions of `mins` in each of the last `weeks` full weeks. */
  function regular(weeks: number, n: number, mins: number) {
    const out: Record<string, number[]> = {};
    const start = weekStart(today);
    for (let w = 1; w <= weeks; w++)
      for (let s = 0; s < n; s++) out[addDays(start, -7 * w + s)] = [mins];
    return days(out);
  }

  it('suggests moderate to a sedentary person training 3×50 every week', () => {
    expect(suggestActivityLevel('sedentary', regular(3, 3, 50), today)).toBe('moderate');
  });
  it('suggests light for 2 sessions a week', () => {
    expect(suggestActivityLevel('sedentary', regular(3, 2, 40), today)).toBe('light');
  });
  it('needs all 3 weeks, not just one', () => {
    expect(suggestActivityLevel('sedentary', regular(2, 3, 50), today)).toBeNull();
  });
  it('never suggests a lower or equal level', () => {
    expect(suggestActivityLevel('moderate', regular(3, 3, 50), today)).toBeNull();
    expect(suggestActivityLevel('veryActive', regular(3, 7, 60), today)).toBeNull();
  });
  it('ignores very short sessions when counting', () => {
    expect(suggestActivityLevel('sedentary', regular(3, 6, 10), today)).toBeNull();
  });
});
