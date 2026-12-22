import type { MyFood } from './myFoods';
/** Shared domain types. Kept free of UI and Firebase so the logic is easy to test. */

export type Sex = 'female' | 'male';
export type Goal = 'lose' | 'maintain';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
}

export const NUTRIENT_KEYS = [
  'kcal',
  'protein',
  'carbs',
  'fat',
  'sugar',
  'fiber',
  'sodium',
  'calcium',
  'iron',
  'potassium',
  'vitaminC',
  'b12',
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];
export type Nutrients = Record<NutrientKey, number>;

export type MealId = 'breakfast' | 'morningSnack' | 'lunch' | 'dinner' | 'snacks';
export type Quality = 'good' | 'ok' | 'treat';
export type ItemSource = 'database' | 'ai' | 'manual' | 'myFood';

export interface LoggedItem {
  id: string;
  meal: MealId;
  name: string;
  /** Nutrients for ONE unit; the item's total is perUnit × quantity. */
  perUnit: Nutrients;
  quantity: number;
  unitLabel?: string;
  quality: Quality;
  /** A serving of vegetables or fruit. */
  produce: boolean;
  source: ItemSource;
  foodId?: string;
  /** What the AI (or the user) assumed, shown next to the item. */
  assumption?: string;
  createdAt: number;
}

export type WorkoutType = 'walking' | 'running' | 'strength' | 'swimming' | 'yoga' | 'other';

export interface Workout {
  id: string;
  type: WorkoutType;
  minutes: number;
  createdAt: number;
}

export interface DayLog {
  date: string; // yyyy-mm-dd, local time
  items: LoggedItem[];
  waterLiters: number;
  workouts: Workout[];
}

/** Per-person data that isn't tied to one day. */
export interface Meta {
  /** Days with at least one logged item (for the streak). */
  loggedDays: string[];
  /** Weight in kg by date. */
  weights: Record<string, number>;
  /** Earned badge ids, in the order earned. */
  badges: string[];
  /** Foods entered by hand and kept for next time, newest first. */
  myFoods: MyFood[];
  /** Week start (yyyy-mm-dd) when the activity-level suggestion was last dismissed. */
  suggestionDismissedWeek?: string;
}
