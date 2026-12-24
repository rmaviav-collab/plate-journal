import { describe, expect, it } from 'vitest';
import { daySummary, shouldShowSummary } from './summary';
import { calcTargets } from './targets';
import { item, nutrients, profile } from './test-helpers';

const targets = calcTargets(profile()); // target 1710

function summary(over: Partial<Parameters<typeof daySummary>[0]> = {}) {
  return daySummary({
    totals: nutrients({ kcal: 1600, protein: 80, fiber: 26, sugar: 30, sodium: 1800 }),
    items: [item({ produce: true, quantity: 5 })],
    targets,
    waterLiters: 2,
    workoutMinutesToday: 0,
    weekMinutes: 0,
    ...over,
  });
}

describe('day summary', () => {
  it('appears only after dinner is logged', () => {
    expect(shouldShowSummary([item({ meal: 'lunch' })])).toBe(false);
    expect(shouldShowSummary([item({ meal: 'lunch' }), item({ meal: 'dinner' })])).toBe(true);
  });

  it('lists what went well on a good day, with no number score', () => {
    const s = summary();
    expect(s.headline).toBe('יום מצוין!');
    expect(s.wentWell.length).toBeGreaterThanOrEqual(4);
    expect(s.ideas).toEqual([]);
    expect(s.headline).not.toMatch(/\d/);
  });

  it('saves "excellent" for a day within the target, so it never contradicts the ideas', () => {
    const s = summary({
      totals: nutrients({ kcal: 2100, protein: 80, fiber: 26, sugar: 30, sodium: 1800 }),
      workoutMinutesToday: 40,
    });
    expect(s.wentWell.length).toBeGreaterThanOrEqual(4);
    expect(s.ideas[0]).toMatch(/עבר את היעד/);
    expect(s.headline).toBe('יום טוב, כל הכבוד');
  });

  it('never gives more than 3 ideas', () => {
    const s = summary({
      totals: nutrients({ kcal: 1600, sugar: 200, sodium: 5000 }),
      items: [],
      waterLiters: 0,
    });
    expect(s.ideas).toHaveLength(3);
  });

  it('puts the gentle under-eating tip first below 60% of the target', () => {
    const s = summary({ totals: nutrients({ kcal: 900 }), items: [], waterLiters: 0 });
    expect(s.ideas[0]).toContain('הרבה פחות מהיעד');
    expect(s.wentWell.join()).not.toContain('ביעד הקלוריות');
  });

  it('is calm, not scolding, above the target', () => {
    const s = summary({ totals: nutrients({ kcal: 2400, protein: 80, fiber: 26 }) });
    const text = s.ideas.join(' ');
    expect(text).toContain('קורה לכולם');
    expect(text).not.toMatch(/אסור|נכשל|רע/);
  });

  it('celebrates movement', () => {
    const s = summary({ workoutMinutesToday: 40, weekMinutes: 160 });
    expect(s.wentWell.join()).toContain('40 דקות');
    expect(s.wentWell.join()).toContain('150 דקות');
  });
});
