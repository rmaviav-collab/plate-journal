import { zeroNutrients } from './nutrients';
import type { LoggedItem, Nutrients, Profile, Workout } from './types';

export function profile(over: Partial<Profile> = {}): Profile {
  return {
    sex: 'female',
    age: 30,
    heightCm: 165,
    weightKg: 70,
    activity: 'moderate',
    goal: 'lose',
    ...over,
  };
}

export function nutrients(over: Partial<Nutrients> = {}): Nutrients {
  return { ...zeroNutrients(), ...over };
}

let seq = 0;
export function item(over: Partial<LoggedItem> = {}): LoggedItem {
  return {
    id: `i${++seq}`,
    meal: 'lunch',
    name: 'פריט',
    perUnit: nutrients({ kcal: 100 }),
    quantity: 1,
    quality: 'ok',
    produce: false,
    source: 'database',
    createdAt: 0,
    ...over,
  };
}

export function workout(over: Partial<Workout> = {}): Workout {
  return { id: `w${++seq}`, type: 'walking', minutes: 30, createdAt: 0, ...over };
}
