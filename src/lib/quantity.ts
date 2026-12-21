import type { Food } from './foods';
import { GRAM_WORDS, NUMBER_WORDS, UNIT_WORDS } from './lexicon';
import { tokenize } from './search';

const UNICODE_FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3 };

/** A number written as digits, a fraction, or a Hebrew word (also with an attached ו). */
function readNumber(raw: string): number | null {
  // An attached ו: "ו2", "וחצי".
  const norm = raw.length > 1 && raw.startsWith('ו') ? raw.slice(1) : raw;
  if (UNICODE_FRACTIONS[norm] !== undefined) return UNICODE_FRACTIONS[norm]!;
  if (/^\d+(\.\d+)?$/.test(norm)) return Number(norm);
  const frac = /^(\d+)\/(\d+)$/.exec(norm);
  if (frac && Number(frac[2]) > 0) return Number(frac[1]) / Number(frac[2]);
  return NUMBER_WORDS.get(norm) ?? null;
}

export interface QuantityGuess {
  /** Units of the food's common unit. */
  quantity: number;
  /** Where the quantity phrase begins in the text (equals matchStart when none was found). */
  start: number;
}

/**
 * Reads the quantity written just before a food match: "2 פרוסות לחם", "וחצי אבוקדו",
 * "1 וחצי פיתה", "200 גרם חזה עוף" (grams are turned into units of the food).
 */
export function quantityBefore(
  text: string,
  matchStart: number,
  food: Pick<Food, 'grams'>,
): QuantityGuess {
  // "1/2" must stay one token, so tokenize a copy where the slash is kept.
  const tokens = tokenize(text.slice(0, matchStart).replace(/(\d)\/(\d)/g, '$1⁄$2')).map((t) => ({
    ...t,
    norm: t.norm.replace('⁄', '/'),
  }));
  let i = tokens.length - 1;
  let grams = false;
  const unit = tokens[i];
  if (unit && GRAM_WORDS.has(unit.norm)) {
    grams = true;
    i--;
  } else if (unit && UNIT_WORDS.has(unit.norm)) i--;

  let quantity: number | null = null;
  let start = matchStart;
  const t = tokens[i];
  if (t) {
    const n = readNumber(t.norm);
    if (n !== null) {
      quantity = n;
      start = t.start;
      // "1 וחצי": a number, then "and a half".
      const before = tokens[i - 1];
      const beforeN = before ? readNumber(before.norm) : null;
      if (before && beforeN !== null && (t.norm === 'וחצי' || t.norm === 'ורבע')) {
        quantity = beforeN + n;
        start = before.start;
      }
    }
  }
  // A unit word with no number ("כוס אורז") still belongs to the phrase.
  if (quantity === null && i < tokens.length - 1)
    start = tokens[tokens.length - 1]?.start ?? matchStart;
  if (quantity === null) return { quantity: 1, start };
  if (grams) quantity = quantity / food.grams;
  return { quantity: Math.round(quantity * 100) / 100, start };
}

const CONNECTOR = /^(?:\s|[,.;:+\-־]|עם(?=\s|$)|ו(?=\s))+/;
const TRAILING = /(?:\s|[,.;:+\-־]|\sעם|\sו)+$/;

/** The text with a chosen food (and its quantity) removed, keeping everything else. */
export function removeSpan(text: string, start: number, end: number): string {
  const before = text.slice(0, start).replace(TRAILING, '');
  const after = text.slice(end).replace(CONNECTOR, '');
  const joined = before && after ? `${before} ${after}` : before || after;
  return joined
    .replace(/\s{2,}/g, ' ')
    .replace(CONNECTOR, '')
    .trim();
}
