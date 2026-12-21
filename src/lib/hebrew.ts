/** Hebrew text helpers for forgiving search. */

// Vowel and cantillation marks; leaves Hebrew punctuation (maqaf, sof pasuq, nun hafukha) alone.
const NIQQUD = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g;
const QUOTES = /['"`׳״’‘“”]/g;
const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };

/**
 * Canonical form: no vowel marks or quote marks, regular instead of final letters,
 * double vav/yod collapsed (full vs. defective spelling), single spaces.
 */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(NIQQUD, '')
    .replace(QUOTES, '')
    .replace(/[ךםןףץ]/g, (c) => FINALS[c] ?? c)
    .replace(/יי/g, 'י')
    .replace(/וו/g, 'ו')
    .replace(/(?<!\d)\.|\.(?!\d)|[־\-–_/,;:!?()+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Looser still: drops vav and yod (except a leading one), so כתיב מלא/חסר compare equal. */
export function loose(s: string): string {
  return s.length > 1 ? s[0] + s.slice(1).replace(/[וי]/g, '') : s;
}

const PREFIX_LETTERS = new Set(['ו', 'ה', 'ב', 'ל', 'כ', 'מ', 'ש']);

/** The token and its forms without one or two attached prefix letters (ו, ה, ב, ל, כ, מ, ש). */
export function prefixForms(token: string): string[] {
  const forms = [token];
  let t = token;
  for (let i = 0; i < 2; i++) {
    const first = t[0];
    if (!first || !PREFIX_LETTERS.has(first) || t.length <= 3) break;
    t = t.slice(1);
    forms.push(t);
  }
  return forms;
}

/** Optimal-string-alignment distance (edits incl. swapping two neighbours), stops early above `max`. */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = new Array(b.length + 1).fill(0);
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, (prev2[j - 2] ?? 0) + 1);
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
  }
  return prev[b.length] ?? 0;
}

/** Typos allowed for a word of this length. */
export function allowedTypos(length: number): number {
  return length <= 3 ? 0 : length <= 5 ? 1 : 2;
}
