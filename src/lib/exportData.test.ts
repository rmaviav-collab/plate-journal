import { describe, expect, it } from 'vitest';
import { buildExport, exportFileName, toCsv } from './exportData';
import { item, nutrients, profile, workout } from './test-helpers';
import { emptyDay, emptyMeta } from './validate';

const days = [
  {
    ...emptyDay('2026-12-22'),
    items: [
      item({
        name: 'פיתה',
        meal: 'lunch',
        quantity: 2,
        perUnit: nutrients({ kcal: 275, iron: 1.3 }),
        unitLabel: 'פיתה',
        source: 'database',
      }),
    ],
  },
  {
    ...emptyDay('2026-12-20'),
    items: [
      item({
        name: 'סלט, "ישראלי"',
        meal: 'dinner',
        perUnit: nutrients({ kcal: 60 }),
        quality: 'good',
        source: 'ai',
        assumption: 'קערה',
      }),
    ],
  },
  emptyDay('2026-12-21'),
  { ...emptyDay('2026-12-19'), workouts: [workout()] },
];

describe('export', () => {
  it('JSON has everything, days sorted, empty days left out', () => {
    const e = buildExport(
      profile(),
      { ...emptyMeta(), badges: ['firstLog'] },
      days,
      new Date('2026-12-22T10:00:00Z'),
    );
    expect(e).toMatchObject({
      app: 'plate-journal',
      version: 1,
      exportedAt: '2026-12-22T10:00:00.000Z',
    });
    expect(e.profile).toEqual(profile());
    expect(e.meta.badges).toEqual(['firstLog']);
    expect(e.days.map((d) => d.date)).toEqual(['2026-12-19', '2026-12-20', '2026-12-22']);
  });

  it('CSV: Hebrew header, one row per item with totals, quoting, BOM for Excel', () => {
    const csv = toCsv(days);
    expect(csv.startsWith('\uFEFFתאריך,ארוחה,פריט,כמות,יחידה,קלוריות,חלבון (גרם)')).toBe(true);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(
      '2026-12-20,ערב,"סלט, ""ישראלי""",1,,60,0,0,0,0,0,0,0,0,0,0,0,מזינה,AI,קערה',
    );
    expect(lines[2]).toContain('2026-12-22,צהריים,פיתה,2,פיתה,550,');
    expect(lines[2]).toContain(',2.6,'); // iron: 1.3 × 2
  });

  it('CSV never lets a cell start a spreadsheet formula', () => {
    const csv = toCsv([{ ...emptyDay('2026-12-22'), items: [item({ name: '=HYPERLINK("x")' })] }]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('names files by date', () => {
    expect(exportFileName('csv', new Date('2026-12-22T10:00:00Z'))).toBe(
      'plate-journal-2026-12-22.csv',
    );
  });
});
