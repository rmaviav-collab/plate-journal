/** The journal as files the user can keep: complete JSON, and CSV for spreadsheets. */
import { MEAL_LABEL } from './meals';
import { itemTotal, NUTRIENT_INFO } from './nutrients';
import { NUTRIENT_KEYS, type DayLog, type Meta, type Profile } from './types';

export const EXPORT_VERSION = 1;

export interface JournalExport {
  app: 'plate-journal';
  version: number;
  exportedAt: string;
  profile: Profile | null;
  meta: Meta;
  days: DayLog[];
}

/** Everything, with days sorted and empty days left out. */
export function buildExport(
  profile: Profile | null,
  meta: Meta,
  days: readonly DayLog[],
  now = new Date(),
): JournalExport {
  return {
    app: 'plate-journal',
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    profile,
    meta,
    days: days
      .filter((d) => d.items.length || d.workouts.length || d.waterLiters > 0)
      .sort((a, b) => (a.date < b.date ? -1 : 1)),
  };
}

const QUALITY_HE = { good: 'מזינה', ok: 'רגילה', treat: 'פינוק' } as const;
const SOURCE_HE = { database: 'מאגר', ai: 'AI', manual: 'ידני', myFood: 'המזונות שלי' } as const;
const UNIT_HE = { kcal: '', g: ' (גרם)', mg: ' (מ״ג)', µg: ' (מק״ג)' } as const;

function cell(v: string | number): string {
  const s = String(v);
  // Quote when needed; a leading = + - @ would make spreadsheets run it as a formula.
  const safe = /^[=+\-@]/.test(s) && typeof v === 'string' ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

/** One row per logged item, totals for its quantity. Starts with a BOM so Excel reads Hebrew. */
export function toCsv(days: readonly DayLog[]): string {
  const header = [
    'תאריך',
    'ארוחה',
    'פריט',
    'כמות',
    'יחידה',
    ...NUTRIENT_KEYS.map((k) => NUTRIENT_INFO[k].label + UNIT_HE[NUTRIENT_INFO[k].unit]),
    'סוג',
    'מקור',
    'הנחה',
  ];
  const rows = [...days]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .flatMap((d) =>
      d.items.map((it) => {
        const t = itemTotal(it);
        return [
          d.date,
          MEAL_LABEL[it.meal],
          it.name,
          it.quantity,
          it.unitLabel ?? '',
          ...NUTRIENT_KEYS.map((k) => round(t[k], Math.max(1, NUTRIENT_INFO[k].digits))),
          QUALITY_HE[it.quality],
          SOURCE_HE[it.source],
          it.assumption ?? '',
        ];
      }),
    );
  return '\uFEFF' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export const exportFileName = (ext: 'json' | 'csv', now = new Date()) =>
  `plate-journal-${now.toISOString().slice(0, 10)}.${ext}`;
