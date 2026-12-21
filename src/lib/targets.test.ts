import { describe, expect, it } from 'vitest';
import {
  bmiOf,
  bmrMifflin,
  calcTargets,
  MAX_DEFICIT,
  nutrientGoals,
  validateProfile,
} from './targets';
import { profile } from './test-helpers';

describe('Mifflin–St Jeor', () => {
  it('matches the formula for women and men', () => {
    // 10×70 + 6.25×165 − 5×30 − 161
    expect(bmrMifflin(profile())).toBeCloseTo(1420.25);
    // 10×90 + 6.25×180 − 5×40 + 5
    expect(bmrMifflin(profile({ sex: 'male', weightKg: 90, heightCm: 180, age: 40 }))).toBe(1830);
  });

  it('computes BMI', () => {
    expect(bmiOf({ heightCm: 165, weightKg: 70 })).toBeCloseTo(25.71, 2);
  });
});

describe('calorie target', () => {
  it('takes up to 500 off maintenance for weight loss', () => {
    const t = calcTargets(profile()); // tdee = 1420.25 × 1.55 = 2201.4
    expect(t.tdee).toBeCloseTo(2201.39, 1);
    expect(t.target).toBe(1710);
    expect(t.deficit).toBeLessThanOrEqual(MAX_DEFICIT);
    expect(t.floorApplied).toBe(false);
  });

  it('never has a deficit above 500, for many profiles', () => {
    for (const sex of ['female', 'male'] as const)
      for (let w = 45; w <= 150; w += 7)
        for (let age = 18; age <= 90; age += 9)
          for (const activity of [
            'sedentary',
            'light',
            'moderate',
            'active',
            'veryActive',
          ] as const) {
            const t = calcTargets(profile({ sex, weightKg: w, age, activity }));
            expect(t.deficit).toBeLessThanOrEqual(MAX_DEFICIT);
          }
  });

  it('never goes below the resting rate', () => {
    const t = calcTargets(profile({ activity: 'sedentary' })); // tdee−500 = 1204 < bmr 1420
    expect(t.target).toBeGreaterThanOrEqual(t.bmr);
    expect(t.target).toBe(1430);
    expect(t.floorApplied).toBe(true);
  });

  it('never goes below 1,200 for women and 1,500 for men', () => {
    const woman = calcTargets(
      profile({ age: 70, heightCm: 150, weightKg: 52, activity: 'sedentary' }),
    );
    expect(woman.target).toBe(1200);
    const man = calcTargets(
      profile({ sex: 'male', age: 80, heightCm: 158, weightKg: 56, activity: 'sedentary' }),
    );
    expect(man.target).toBe(1500);
  });

  it('does not suggest weight loss when BMI is under 18.5', () => {
    const p = profile({ heightCm: 170, weightKg: 50 });
    const t = calcTargets(p);
    expect(t.bmi).toBeLessThan(18.5);
    expect(t.weightLossBlocked).toBe(true);
    expect(t.deficit).toBe(0);
    expect(t.target).toBe(Math.round(t.tdee / 10) * 10);
  });

  it('keeps maintenance as the target when maintaining', () => {
    const t = calcTargets(profile({ goal: 'maintain' }));
    expect(t.target).toBe(2200);
    expect(t.weightLossBlocked).toBe(false);
  });

  it('raises the target with more activity', () => {
    const low = calcTargets(profile({ activity: 'light' })).target;
    const high = calcTargets(profile({ activity: 'active' })).target;
    expect(high).toBeGreaterThan(low);
  });
});

describe('daily nutrient goals by sex and age', () => {
  it('gives women 18 mg iron until 50, then 8', () => {
    expect(nutrientGoals(profile({ age: 30 }), 1800).iron.value).toBe(18);
    expect(nutrientGoals(profile({ age: 55 }), 1800).iron.value).toBe(8);
    expect(nutrientGoals(profile({ sex: 'male' }), 2200).iron.value).toBe(8);
  });

  it('raises calcium for women over 50 and men over 70', () => {
    expect(nutrientGoals(profile({ age: 40 }), 1800).calcium.value).toBe(1000);
    expect(nutrientGoals(profile({ age: 51 }), 1800).calcium.value).toBe(1200);
    expect(nutrientGoals(profile({ sex: 'male', age: 60 }), 2200).calcium.value).toBe(1000);
    expect(nutrientGoals(profile({ sex: 'male', age: 71 }), 2200).calcium.value).toBe(1200);
  });

  it('uses the teen values at 18', () => {
    const g = nutrientGoals(profile({ age: 18 }), 1800);
    expect(g.calcium.value).toBe(1300);
    expect(g.iron.value).toBe(15);
  });

  it('differs by sex for fiber, potassium and vitamin C', () => {
    const f = nutrientGoals(profile(), 1800);
    const m = nutrientGoals(profile({ sex: 'male' }), 2200);
    expect([f.fiber.value, m.fiber.value]).toEqual([25, 30]);
    expect([f.potassium.value, m.potassium.value]).toEqual([2600, 3400]);
    expect([f.vitaminC.value, m.vitaminC.value]).toEqual([75, 90]);
  });

  it('treats sodium and sugar as upper limits', () => {
    const g = nutrientGoals(profile(), 1800);
    expect(g.sodium).toEqual({ value: 2300, kind: 'max' });
    expect(g.sugar).toEqual({ value: 45, kind: 'max' }); // 10% of 1800 kcal ÷ 4
  });

  it('keeps protein between 0.8 and 1.2 g per kg', () => {
    const g = nutrientGoals(profile({ weightKg: 70 }), 1800);
    expect(g.protein.value).toBeGreaterThanOrEqual(56);
    expect(g.protein.value).toBeLessThanOrEqual(84);
  });
});

describe('profile validation', () => {
  it('accepts a valid profile', () => {
    expect(validateProfile({ age: 30, heightCm: 165, weightKg: 70 })).toEqual({});
  });
  it('rejects out-of-range and missing values with Hebrew messages', () => {
    const e = validateProfile({ age: 15, heightCm: 300 });
    expect(e.age).toContain('גיל');
    expect(e.heightCm).toContain('גובה');
    expect(e.weightKg).toContain('משקל');
  });
});
