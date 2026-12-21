import { fromIsoDate } from './dates';
import type { NutrientInfo } from './nutrients';

export const UNIT_HE: Record<NutrientInfo['unit'], string> = {
  kcal: 'קל׳',
  g: 'גרם',
  mg: 'מ״ג',
  µg: 'מק״ג',
};

/** "היום", "אתמול" or e.g. "יום שני, 15.12". */
export function dayLabel(iso: string, todayIso: string): string {
  if (iso === todayIso) return 'היום';
  const d = fromIsoDate(iso);
  const t = fromIsoDate(todayIso);
  if (Math.round((t.getTime() - d.getTime()) / 86_400_000) === 1) return 'אתמול';
  return d.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' });
}

/** "2 × לחם מלא" when the quantity isn't 1. */
export function itemTitle(name: string, quantity: number): string {
  if (quantity === 1) return name;
  const q = Number.isInteger(quantity)
    ? String(quantity)
    : quantity.toLocaleString('he-IL', { maximumFractionDigits: 2 });
  return `${q} × ${name}`;
}
