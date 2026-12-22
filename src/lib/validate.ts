/**
 * Turns stored data (browser storage now, Firestore later) into well-formed objects.
 * Anything malformed is dropped or replaced with a safe default instead of crashing the app.
 */
import { isValidIsoDate } from './dates';
import { cleanNutrients } from './nutrients';
import { ACTIVITY } from './targets';
import type {
  DayLog,
  ItemSource,
  LoggedItem,
  MealId,
  Meta,
  Profile,
  Quality,
  Workout,
  WorkoutType,
} from './types';
import { WORKOUTS } from './exercise';
import { WATER_MAX_L } from './water';
import { MY_FOODS_MAX, type MyFood } from './myFoods';

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');

const MEALS: MealId[] = ['breakfast', 'morningSnack', 'lunch', 'dinner', 'snacks'];
const QUALITIES: Quality[] = ['good', 'ok', 'treat'];
const SOURCES: ItemSource[] = ['database', 'ai', 'manual', 'myFood'];

export function parseProfile(raw: unknown): Profile | null {
  if (!isObj(raw)) return null;
  const age = num(raw.age, 18, 100);
  const heightCm = num(raw.heightCm, 120, 230);
  const weightKg = num(raw.weightKg, 35, 250);
  const sex = raw.sex === 'male' || raw.sex === 'female' ? raw.sex : null;
  const activity =
    typeof raw.activity === 'string' && raw.activity in ACTIVITY ? raw.activity : null;
  const goal = raw.goal === 'lose' || raw.goal === 'maintain' ? raw.goal : null;
  if (age === null || heightCm === null || weightKg === null || !sex || !activity || !goal)
    return null;
  return { sex, age, heightCm, weightKg, activity: activity as Profile['activity'], goal };
}

export function parseItem(raw: unknown): LoggedItem | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id, 80);
  const name = str(raw.name, 120).trim();
  const quantity = num(raw.quantity, 0.01, 100);
  if (!id || !name || quantity === null || !isObj(raw.perUnit)) return null;
  const item: LoggedItem = {
    id,
    meal: MEALS.includes(raw.meal as MealId) ? (raw.meal as MealId) : 'snacks',
    name,
    perUnit: cleanNutrients(raw.perUnit),
    quantity,
    quality: QUALITIES.includes(raw.quality as Quality) ? (raw.quality as Quality) : 'ok',
    produce: raw.produce === true,
    source: SOURCES.includes(raw.source as ItemSource) ? (raw.source as ItemSource) : 'manual',
    createdAt: num(raw.createdAt, 0, 1e14) ?? 0,
  };
  const unitLabel = str(raw.unitLabel, 80);
  if (unitLabel) item.unitLabel = unitLabel;
  const foodId = str(raw.foodId, 80);
  if (foodId) item.foodId = foodId;
  const assumption = str(raw.assumption, 200);
  if (assumption) item.assumption = assumption;
  return item;
}

export function parseWorkout(raw: unknown): Workout | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id, 80);
  const minutes = num(raw.minutes, 1, 600);
  const type =
    typeof raw.type === 'string' && raw.type in WORKOUTS ? (raw.type as WorkoutType) : null;
  if (!id || minutes === null || !type) return null;
  return { id, type, minutes, createdAt: num(raw.createdAt, 0, 1e14) ?? 0 };
}

export function emptyDay(date: string): DayLog {
  return { date, items: [], waterLiters: 0, workouts: [] };
}

export function parseDay(raw: unknown, date: string): DayLog {
  if (!isObj(raw)) return emptyDay(date);
  const list = <T>(v: unknown, parse: (x: unknown) => T | null): T[] =>
    Array.isArray(v) ? v.map(parse).filter((x): x is T => x !== null) : [];
  return {
    date,
    items: list(raw.items, parseItem),
    waterLiters: num(raw.waterLiters, 0, WATER_MAX_L) ?? 0,
    workouts: list(raw.workouts, parseWorkout),
  };
}

export function emptyMeta(): Meta {
  return { loggedDays: [], weights: {}, badges: [], myFoods: [] };
}

export function parseMeta(raw: unknown): Meta {
  if (!isObj(raw)) return emptyMeta();
  const loggedDays = Array.isArray(raw.loggedDays)
    ? raw.loggedDays.filter((d): d is string => typeof d === 'string' && isValidIsoDate(d))
    : [];
  const weights: Record<string, number> = {};
  if (isObj(raw.weights))
    for (const [d, w] of Object.entries(raw.weights)) {
      const kg = num(w, 35, 250);
      if (isValidIsoDate(d) && kg !== null) weights[d] = kg;
    }
  const badges = Array.isArray(raw.badges)
    ? raw.badges.filter((b): b is string => typeof b === 'string').slice(0, 100)
    : [];
  const myFoods = Array.isArray(raw.myFoods)
    ? raw.myFoods
        .map(parseMyFood)
        .filter((f): f is MyFood => f !== null)
        .slice(0, MY_FOODS_MAX)
    : [];
  const meta: Meta = { loggedDays: [...new Set(loggedDays)].sort(), weights, badges, myFoods };
  const dismissed = str(raw.suggestionDismissedWeek, 10);
  if (isValidIsoDate(dismissed)) meta.suggestionDismissedWeek = dismissed;
  return meta;
}

export function parseMyFood(raw: unknown): MyFood | null {
  if (!isObj(raw) || !isObj(raw.perUnit)) return null;
  const id = str(raw.id, 80);
  const name = str(raw.name, 60).trim();
  if (!id || !name) return null;
  return {
    id,
    name,
    perUnit: cleanNutrients(raw.perUnit),
    unit: str(raw.unit, 40).trim(),
    quality: QUALITIES.includes(raw.quality as Quality) ? (raw.quality as Quality) : 'ok',
    produce: raw.produce === true,
    createdAt: num(raw.createdAt, 0, 1e14) ?? 0,
  };
}
