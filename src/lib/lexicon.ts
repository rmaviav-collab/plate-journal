import { normalize } from './hebrew';

/** Hebrew number words. */
export const NUMBER_WORDS: ReadonlyMap<string, number> = new Map(
  Object.entries({
    רבע: 0.25,
    חצי: 0.5,
    אחד: 1,
    אחת: 1,
    שני: 2,
    שתי: 2,
    שניים: 2,
    שתיים: 2,
    זוג: 2,
    שלוש: 3,
    שלושה: 3,
    ארבע: 4,
    ארבעה: 4,
    חמש: 5,
    חמישה: 5,
    שש: 6,
    שישה: 6,
    שבע: 7,
    שבעה: 7,
    שמונה: 8,
    תשע: 9,
    תשעה: 9,
    עשר: 10,
    עשרה: 10,
  }).map(([w, n]) => [normalize(w), n]),
);

/** Serving words that sit between a number and a food ("2 פרוסות לחם"). */
export const UNIT_WORDS: ReadonlySet<string> = new Set(
  [
    ...['פרוסה', 'פרוסות', 'כף', 'כפות', 'כפית', 'כפיות', 'כוס', 'כוסות', 'יחידה', 'יחידות'],
    ...['חופן', 'חופנים', 'קערה', 'קערות', 'צלחת', 'צלחות', 'ספל', 'ספלים', 'גביע', 'גביעים'],
    ...['פחית', 'פחיות', 'בקבוק', 'בקבוקים', 'מנה', 'מנות', 'חתיכה', 'חתיכות', 'קופסה'],
    ...['קופסאות', 'כדור', 'כדורים', 'שקית', 'שקיות', 'משולש', 'משולשים', 'קובייה', 'קוביות'],
    ...['פלח', 'פלחים'],
  ].map(normalize),
);

export const GRAM_WORDS: ReadonlySet<string> = new Set(
  ['גרם', 'גר', 'ג', 'מל', 'ml', 'g'].map(normalize),
);

/** Everyday words that should never be read as a food. */
export const STOPWORDS: ReadonlySet<string> = new Set(
  [
    ...['עם', 'ו', 'של', 'על', 'בלי', 'גם', 'קצת', 'הרבה', 'אני', 'אכלתי', 'שתיתי', 'היה', 'היו'],
    ...['עוד', 'או', 'את', 'זה', 'זאת', 'בבוקר', 'בצהריים', 'בערב', 'בלילה', 'אחרי', 'לפני'],
    ...['ארוחת', 'ארוחה', 'קטן', 'קטנה', 'גדול', 'גדולה', 'בינוני', 'בינונית', 'מלא'],
  ].map(normalize),
);

/** Quantity and filler words: they match a food only when spelled exactly like its name. */
export function isNonFoodWord(norm: string): boolean {
  const bare = norm.startsWith('ו') && norm.length > 2 ? norm.slice(1) : norm;
  return [norm, bare].some(
    (w) =>
      NUMBER_WORDS.has(w) ||
      UNIT_WORDS.has(w) ||
      GRAM_WORDS.has(w) ||
      STOPWORDS.has(w) ||
      /^\d/.test(w),
  );
}
