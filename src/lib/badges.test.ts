import { describe, expect, it } from 'vitest';
import { BADGES, newBadges, qualifyingBadges, type BadgeContext } from './badges';

function ctx(over: Partial<BadgeContext> = {}): BadgeContext {
  return {
    everLogged: false,
    streak: 0,
    produceServings: 0,
    fiber: 0,
    fiberGoal: 25,
    waterLiters: 0,
    last7Kcal: [0, 0, 0, 0, 0, 0, 0],
    target: 1800,
    weights: [],
    currentBmi: 25,
    everWorkedOut: false,
    weekMinutes: 0,
    ...over,
  };
}

describe('surprise badges', () => {
  it('a brand-new user qualifies for nothing', () => {
    expect(qualifyingBadges(ctx())).toEqual([]);
  });

  it('awards the first log and streak badges', () => {
    expect(qualifyingBadges(ctx({ everLogged: true, streak: 7 }))).toEqual([
      'firstLog',
      'streak3',
      'streak7',
    ]);
  });

  it('awards produce, fiber and water goals', () => {
    const ids = qualifyingBadges(ctx({ produceServings: 5, fiber: 25, waterLiters: 2 }));
    expect(ids).toEqual(expect.arrayContaining(['produce5', 'fiberGoal', 'water2']));
  });

  it('awards a week on target only when every day ate enough and stayed near the target', () => {
    expect(qualifyingBadges(ctx({ last7Kcal: Array(7).fill(1700) }))).toContain('weekOnTarget');
    const underEating = [1700, 1700, 900, 1700, 1700, 1700, 1700];
    expect(qualifyingBadges(ctx({ last7Kcal: underEating }))).not.toContain('weekOnTarget');
    const over = [1700, 1700, 2100, 1700, 1700, 1700, 1700];
    expect(qualifyingBadges(ctx({ last7Kcal: over }))).not.toContain('weekOnTarget');
  });

  it('awards weight badges from the first weight', () => {
    expect(qualifyingBadges(ctx({ weights: [80, 79.5, 78.9] }))).toContain('kg1');
    expect(qualifyingBadges(ctx({ weights: [80, 76.9] }))).toEqual(
      expect.arrayContaining(['kg1', 'kg3']),
    );
  });

  it('never celebrates weight loss into underweight', () => {
    expect(qualifyingBadges(ctx({ weights: [55, 52], currentBmi: 18 }))).not.toContain('kg1');
  });

  it('awards exercise badges', () => {
    expect(qualifyingBadges(ctx({ everWorkedOut: true, weekMinutes: 150 }))).toEqual([
      'firstWorkout',
      'active150',
    ]);
  });

  it('only returns badges not owned yet', () => {
    expect(newBadges(ctx({ everLogged: true, streak: 3 }), ['firstLog'])).toEqual(['streak3']);
  });

  it('every badge id is defined once', () => {
    const ids = BADGES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
