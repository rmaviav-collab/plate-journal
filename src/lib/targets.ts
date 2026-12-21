import type { ActivityLevel, NutrientKey, Profile } from './types';

export const ACTIVITY: Record<ActivityLevel, { factor: number; label: string; sessions: string }> =
  {
    sedentary: { factor: 1.2, label: 'כמעט ללא', sessions: 'עבודה בישיבה' },
    light: { factor: 1.375, label: 'קלה', sessions: '1–3 אימונים בשבוע' },
    moderate: { factor: 1.55, label: 'בינונית', sessions: '3–5 אימונים בשבוע' },
    active: { factor: 1.725, label: 'גבוהה', sessions: '6–7 אימונים בשבוע' },
    veryActive: { factor: 1.9, label: 'גבוהה מאוד', sessions: 'עבודה פיזית + אימונים' },
  };

/** Safety rules for weight loss. */
export const MAX_DEFICIT = 500;
export const MIN_KCAL = { female: 1200, male: 1500 } as const;
export const UNDERWEIGHT_BMI = 18.5;

export type GoalKind = 'min' | 'max';
export interface NutrientGoal {
  value: number;
  /** min: aim to reach it. max: try to stay under it. */
  kind: GoalKind;
}

export interface Targets {
  bmr: number;
  tdee: number;
  bmi: number;
  /** Daily calorie target, a multiple of 10. */
  target: number;
  /** How far below maintenance the target is (0 when maintaining). */
  deficit: number;
  /** True when the person asked to lose weight but BMI is under 18.5. */
  weightLossBlocked: boolean;
  /** True when a safety floor (rest rate or 1,200/1,500) raised the target. */
  floorApplied: boolean;
  goals: Record<Exclude<NutrientKey, 'kcal'>, NutrientGoal>;
}

/** Mifflin–St Jeor resting energy expenditure. */
export function bmrMifflin(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
}

export function bmiOf(p: Pick<Profile, 'heightCm' | 'weightKg'>): number {
  return p.weightKg / (p.heightCm / 100) ** 2;
}

const round10 = (n: number) => Math.round(n / 10) * 10;
/** Rounding UP keeps the deficit at 500 or less. */
const ceil10 = (n: number) => Math.ceil(n / 10) * 10;

/**
 * Daily recommended amounts (adults, US/Israeli DRI). Sodium and sugar are upper limits.
 * Protein supports muscle during weight loss; carbs and fat are a balanced share of the target.
 */
export function nutrientGoals(p: Profile, targetKcal: number): Targets['goals'] {
  const male = p.sex === 'male';
  const teen = p.age < 19;
  const older = p.age > 50;
  const protein = Math.round(
    Math.max(0.8 * p.weightKg, Math.min(1.2 * p.weightKg, (targetKcal * 0.35) / 4)),
  );
  return {
    protein: { value: protein, kind: 'min' },
    carbs: { value: Math.round((targetKcal * 0.45) / 4), kind: 'min' },
    fat: { value: Math.round((targetKcal * 0.3) / 9), kind: 'min' },
    sugar: { value: Math.round((targetKcal * 0.1) / 4), kind: 'max' },
    fiber: { value: male ? 30 : 25, kind: 'min' },
    sodium: { value: 2300, kind: 'max' },
    calcium: {
      value: teen ? 1300 : (!male && older) || (male && p.age > 70) ? 1200 : 1000,
      kind: 'min',
    },
    iron: { value: male ? (teen ? 11 : 8) : teen ? 15 : older ? 8 : 18, kind: 'min' },
    potassium: { value: male ? (teen ? 3000 : 3400) : teen ? 2300 : 2600, kind: 'min' },
    vitaminC: { value: male ? (teen ? 75 : 90) : teen ? 65 : 75, kind: 'min' },
    b12: { value: 2.4, kind: 'min' },
  };
}

export function calcTargets(p: Profile): Targets {
  const bmr = bmrMifflin(p);
  const tdee = bmr * ACTIVITY[p.activity].factor;
  const bmi = bmiOf(p);
  const weightLossBlocked = p.goal === 'lose' && bmi < UNDERWEIGHT_BMI;

  let target = round10(tdee);
  let floorApplied = false;
  if (p.goal === 'lose' && !weightLossBlocked) {
    const wanted = tdee - MAX_DEFICIT;
    const floor = Math.max(bmr, MIN_KCAL[p.sex]);
    if (wanted < floor) floorApplied = true;
    target = ceil10(Math.max(wanted, floor));
  }
  const rounded = target;
  return {
    bmr,
    tdee,
    bmi,
    target: rounded,
    deficit: Math.max(0, Math.round(tdee - rounded)),
    weightLossBlocked,
    floorApplied,
    goals: nutrientGoals(p, rounded),
  };
}

export const PROFILE_LIMITS = {
  age: { min: 18, max: 100 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 35, max: 250 },
} as const;

/** Returns a Hebrew error per invalid field; empty object when valid. */
export function validateProfile(
  p: Partial<Pick<Profile, 'age' | 'heightCm' | 'weightKg'>>,
): Partial<Record<'age' | 'heightCm' | 'weightKg', string>> {
  const errors: Partial<Record<'age' | 'heightCm' | 'weightKg', string>> = {};
  const label = { age: 'גיל', heightCm: 'גובה', weightKg: 'משקל' } as const;
  for (const k of ['age', 'heightCm', 'weightKg'] as const) {
    const v = p[k];
    const { min, max } = PROFILE_LIMITS[k];
    if (v === undefined || !Number.isFinite(v) || v < min || v > max)
      errors[k] = `${label[k]} צריך להיות בין ${min} ל־${max}`;
  }
  return errors;
}
