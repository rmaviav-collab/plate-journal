import { describe, expect, it } from 'vitest';
import { AI_MAX_ITEMS, parseAiAnswer } from './aiAnswer';

const good = {
  name: 'פיתה',
  kcal: 275,
  protein: 9,
  carbs: 55,
  fat: 1.2,
  sugar: 1,
  fiber: 2,
  sodium: 530,
  calcium: 86,
  iron: 2.6,
  potassium: 120,
  vitamin_c: 0,
  b12: 0,
  quality: 'ok',
  produce: false,
  assumption: 'פיתה רגילה, 100 גרם',
};

describe('AI answer validation', () => {
  it('maps fields and keeps a clean item', () => {
    const a = parseAiAnswer({
      items: [good, { ...good, name: 'סלט', vitamin_c: 30, produce: true, quality: 'good' }],
      tip: '  כל הכבוד  ',
    });
    expect(a.partial).toBe(false);
    expect(a.tip).toBe('כל הכבוד');
    expect(a.items[0]).toMatchObject({
      name: 'פיתה',
      quality: 'ok',
      produce: false,
      assumption: 'פיתה רגילה, 100 גרם',
    });
    expect(a.items[0]!.nutrients).toMatchObject({ kcal: 275, sodium: 530, iron: 2.6 });
    expect(a.items[1]!.nutrients.vitaminC).toBe(30);
  });

  it('drops unusable items and says the answer was partial', () => {
    const a = parseAiAnswer({
      items: [
        good,
        { name: '', kcal: 10 },
        { name: 'X', kcal: 'הרבה' },
        { name: 'Y', kcal: 99999 },
        'junk',
      ],
    });
    expect(a.items).toHaveLength(1);
    expect(a.partial).toBe(true);
  });

  it('cleans values: no negatives, sugar not above carbs, caps, unknown quality', () => {
    const a = parseAiAnswer({
      items: [
        { ...good, fat: -5, sugar: 80, carbs: 20, sodium: 50000, quality: 'great', kcal: 99.6 },
      ],
    });
    const n = a.items[0]!.nutrients;
    expect(n).toMatchObject({ fat: 0, sugar: 20, sodium: 8000, kcal: 100 });
    expect(a.items[0]!.quality).toBe('ok');
  });

  it(`keeps at most ${AI_MAX_ITEMS} items`, () => {
    const a = parseAiAnswer({ items: Array.from({ length: 30 }, () => good) });
    expect(a.items).toHaveLength(AI_MAX_ITEMS);
    expect(a.partial).toBe(true);
  });

  it('reads JSON text, also inside a code block, and survives broken text', () => {
    expect(parseAiAnswer(JSON.stringify({ items: [good] })).items).toHaveLength(1);
    expect(
      parseAiAnswer('```json\n' + JSON.stringify({ items: [good] }) + '\n```').items,
    ).toHaveLength(1);
    expect(parseAiAnswer('{"items": [ {"name": "פית')).toEqual({
      items: [],
      tip: '',
      partial: true,
    });
    expect(parseAiAnswer(null).partial).toBe(true);
  });
});
