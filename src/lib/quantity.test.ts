import { describe, expect, it } from 'vitest';
import { quantityBefore, removeSpan } from './quantity';
import { findFoods } from './search';

/** Finds `food` in `text` and reads its quantity. */
function qty(text: string, food: string) {
  const m = findFoods(text, 10).find((x) => x.food.name === food);
  if (!m) throw new Error(`${food} not found in ${text}`);
  return quantityBefore(text, m.start, m.food);
}

describe('quantity before a food', () => {
  it.each([
    ['2 פרוסות לחם מלא', 'לחם מלא', 2],
    ['לחם מלא', 'לחם מלא', 1],
    ['כוס אורז', 'אורז לבן מבושל', 1],
    ['1.5 כוסות אורז', 'אורז לבן מבושל', 1.5],
    ['שלוש ביצים', 'ביצה', 3],
    ['גבינה וחצי אבוקדו', 'אבוקדו', 0.5],
    ['1 וחצי פיתה', 'פיתה', 1.5],
    ['½ אבוקדו', 'אבוקדו', 0.5],
    ['1/2 פיתה', 'פיתה', 0.5],
    ['200 גרם חזה עוף', 'חזה עוף', 2],
    ['330 מ"ל קולה', 'קולה', 1],
  ])('"%s" → %s × %s', (text, food, expected) => {
    expect(qty(text, food).quantity).toBe(expected);
  });

  it('marks where the quantity phrase starts', () => {
    expect(qty('קפה ו2 פרוסות לחם מלא', 'לחם מלא')).toEqual({ quantity: 2, start: 4 });
  });
});

describe('removing a chosen food keeps the rest of the text', () => {
  function pick(text: string, food: string) {
    const m = findFoods(text, 10).find((x) => x.food.name === food)!;
    const { start } = quantityBefore(text, m.start, m.food);
    return removeSpan(text, start, m.end);
  }

  it('removes the food with its quantity and the joining "עם"', () => {
    const text = '2 פרוסות לחם מלא עם גבינה לבנה וחצי אבוקדו';
    expect(pick(text, 'לחם מלא')).toBe('גבינה לבנה וחצי אבוקדו');
    expect(pick('גבינה לבנה וחצי אבוקדו', 'אבוקדו')).toBe('גבינה לבנה');
  });

  it('works in the middle of a list', () => {
    expect(pick('קפה, לחם מלא, ותה', 'לחם מלא')).toBe('קפה ותה');
  });

  it('leaves an empty box when nothing else was written', () => {
    expect(pick('3 ביצים', 'ביצה')).toBe('');
  });
});
