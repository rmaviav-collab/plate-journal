/**
 * The AI's answer is never trusted as is: every item is checked, values are cleaned and capped,
 * and anything unusable is dropped (and reported as a partial answer).
 */
import { cleanNutrients } from './nutrients';
import type { NutrientKey, Nutrients, Quality } from './types';

/** Field names in the AI's JSON (snake_case, as in the schema sent to the model). */
export const AI_NUTRIENT_FIELDS: Record<NutrientKey, string> = {
  kcal: 'kcal',
  protein: 'protein',
  carbs: 'carbs',
  fat: 'fat',
  sugar: 'sugar',
  fiber: 'fiber',
  sodium: 'sodium',
  calcium: 'calcium',
  iron: 'iron',
  potassium: 'potassium',
  vitaminC: 'vitamin_c',
  b12: 'b12',
};

/** Per-item caps; above these the answer is not believable. */
const CAPS: Record<NutrientKey, number> = {
  kcal: 2500,
  protein: 200,
  carbs: 400,
  fat: 200,
  sugar: 300,
  fiber: 80,
  sodium: 8000,
  calcium: 3000,
  iron: 60,
  potassium: 8000,
  vitaminC: 2000,
  b12: 500,
};

export const AI_MAX_ITEMS = 20;

export interface AiItem {
  name: string;
  /** Nutrients for the whole portion described. */
  nutrients: Nutrients;
  quality: Quality;
  produce: boolean;
  /** What the AI assumed (portion, cooking), shown for review. */
  assumption: string;
}

export interface AiAnswer {
  items: AiItem[];
  tip: string;
  /** Some items were dropped or the list was cut. */
  partial: boolean;
}

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

function parseItem(raw: unknown): AiItem | null {
  if (!isObj(raw)) return null;
  const name = text(raw.name, 60);
  const kcal = Number(raw.kcal);
  if (!name || !Number.isFinite(kcal) || kcal < 0 || kcal > CAPS.kcal) return null;
  const loose: Partial<Record<NutrientKey, unknown>> = {};
  for (const [key, field] of Object.entries(AI_NUTRIENT_FIELDS) as [NutrientKey, string][])
    loose[key] = raw[field];
  const nutrients = cleanNutrients(loose);
  for (const k of Object.keys(CAPS) as NutrientKey[])
    nutrients[k] = Math.min(nutrients[k], CAPS[k]);
  nutrients.kcal = Math.round(nutrients.kcal);
  nutrients.sugar = Math.min(nutrients.sugar, nutrients.carbs);
  const quality: Quality = raw.quality === 'good' || raw.quality === 'treat' ? raw.quality : 'ok';
  return {
    name,
    nutrients,
    quality,
    produce: raw.produce === true,
    assumption: text(raw.assumption, 160),
  };
}

/** Accepts the parsed JSON object, or the raw text the model returned. */
export function parseAiAnswer(raw: unknown): AiAnswer {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      // Some answers wrap the JSON in a code block.
      data = JSON.parse(raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''));
    } catch {
      return { items: [], tip: '', partial: true };
    }
  }
  if (!isObj(data) || !Array.isArray(data.items)) return { items: [], tip: '', partial: true };
  const parsed = data.items.map(parseItem);
  const items = parsed.filter((i): i is AiItem => i !== null).slice(0, AI_MAX_ITEMS);
  return {
    items,
    tip: text(data.tip, 200),
    partial: items.length < data.items.length,
  };
}
