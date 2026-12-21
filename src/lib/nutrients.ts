import { NUTRIENT_KEYS, type LoggedItem, type NutrientKey, type Nutrients } from './types';

export interface NutrientInfo {
  label: string;
  unit: 'kcal' | 'g' | 'mg' | 'µg';
  /** Decimal places to show. */
  digits: number;
  group: 'energy' | 'macro' | 'micro';
}

export const NUTRIENT_INFO: Record<NutrientKey, NutrientInfo> = {
  kcal: { label: 'קלוריות', unit: 'kcal', digits: 0, group: 'energy' },
  protein: { label: 'חלבון', unit: 'g', digits: 0, group: 'macro' },
  carbs: { label: 'פחמימות', unit: 'g', digits: 0, group: 'macro' },
  fat: { label: 'שומן', unit: 'g', digits: 0, group: 'macro' },
  sugar: { label: 'סוכרים', unit: 'g', digits: 0, group: 'macro' },
  fiber: { label: 'סיבים תזונתיים', unit: 'g', digits: 0, group: 'macro' },
  sodium: { label: 'נתרן (מלח)', unit: 'mg', digits: 0, group: 'micro' },
  calcium: { label: 'סידן', unit: 'mg', digits: 0, group: 'micro' },
  iron: { label: 'ברזל', unit: 'mg', digits: 1, group: 'micro' },
  potassium: { label: 'אשלגן', unit: 'mg', digits: 0, group: 'micro' },
  vitaminC: { label: 'ויטמין C', unit: 'mg', digits: 0, group: 'micro' },
  b12: { label: 'ויטמין B12', unit: 'µg', digits: 1, group: 'micro' },
};

export function zeroNutrients(): Nutrients {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Nutrients;
}

/** Turns any loose object (AI answer, stored data) into clean, non-negative nutrients. */
export function cleanNutrients(raw: Partial<Record<NutrientKey, unknown>>): Nutrients {
  const out = zeroNutrients();
  for (const k of NUTRIENT_KEYS) {
    const v = Number(raw[k]);
    out[k] = Number.isFinite(v) && v > 0 ? v : 0;
  }
  return out;
}

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  const out = zeroNutrients();
  for (const k of NUTRIENT_KEYS) out[k] = n[k] * factor;
  return out;
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  const out = zeroNutrients();
  for (const k of NUTRIENT_KEYS) out[k] = a[k] + b[k];
  return out;
}

export function itemTotal(item: Pick<LoggedItem, 'perUnit' | 'quantity'>): Nutrients {
  return scaleNutrients(item.perUnit, item.quantity);
}

export function sumItems(items: readonly Pick<LoggedItem, 'perUnit' | 'quantity'>[]): Nutrients {
  return items.reduce((acc, it) => addNutrients(acc, itemTotal(it)), zeroNutrients());
}

export function produceServings(
  items: readonly Pick<LoggedItem, 'produce' | 'quantity'>[],
): number {
  return items.reduce((n, it) => n + (it.produce ? it.quantity : 0), 0);
}
