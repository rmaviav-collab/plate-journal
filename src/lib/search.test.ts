import { describe, expect, it } from 'vitest';
import { findFoods } from './search';

const names = (text: string, limit?: number) => findFoods(text, limit).map((m) => m.food.name);
const first = (text: string) => names(text)[0];

describe('food search', () => {
  it('finds exact names first', () => {
    expect(first('לחם מלא')).toBe('לחם מלא');
    expect(first('חומוס')).toBe('חומוס');
    expect(first('טחינה')).toBe('טחינה');
  });

  it('forgives spelling variants and typos', () => {
    expect(first('עגבניה')).toBe('עגבנייה');
    expect(first('קוטג')).toBe("קוטג' 5%");
    expect(first('שנצל')).toBe('שניצל');
    expect(first('בנאנה')).toBe('בננה');
    expect(first('אבוקאדו')).toBe('אבוקדו');
    expect(first('חומסו')).toBe('חומוס');
  });

  it('finds aliases and plurals', () => {
    expect(first('ביצים')).toBe('ביצה');
    expect(first('ספגטי')).toBe('פסטה מבושלת');
    expect(first('נוטלה')).toBe('ממרח שוקולד');
  });

  it('ignores attached prefixes like ו and ה', () => {
    expect(first('ולחם')).toBe('לחם לבן');
    expect(names('מלפפון ועגבניה')).toEqual(['מלפפון', 'עגבנייה']);
  });

  it('suggests while a word is still being typed', () => {
    expect(first('שיבול')).toBe('שיבולת שועל');
    expect(names('לחם מ')).toContain('לחם מלא');
  });

  it('finds every food in a free-text meal', () => {
    const found = names('2 פרוסות לחם מלא עם גבינה לבנה וחצי אבוקדו, קפה הפוך');
    expect(found).toEqual(
      expect.arrayContaining(['לחם מלא', 'גבינה לבנה 5%', 'אבוקדו', 'קפה הפוך']),
    );
    expect(found).toHaveLength(4);
  });

  it('does not read quantity words as foods', () => {
    const found = names('וחצי אבוקדו ושתי פרוסות');
    expect(found).toEqual(['אבוקדו']);
  });

  it('a longer match hides the shorter food inside it', () => {
    expect(names('לחם מלא')).not.toContain('לחם לבן');
    expect(names('גבינה לבנה')).not.toContain('לבנה');
  });

  it('an exact word hides typo guesses on it', () => {
    expect(names('אכלתי פיצה ושתיתי בירה')).toEqual(['פיצה', 'בירה']);
    expect(names('פלפל')).not.toContain('פלאפל');
  });

  it('returns nothing for non-food text', () => {
    expect(names('xyz')).toEqual([]);
    expect(names('אני')).toEqual([]);
    expect(names('ת')).toEqual([]);
    expect(names('')).toEqual([]);
  });

  it('respects the limit and reports where the match is', () => {
    expect(names('לחם', 3)).toHaveLength(3);
    const [m] = findFoods('2 פרוסות לחם מלא');
    expect(m).toMatchObject({ start: 9, end: 16 });
  });
});
