import { FOODS, type Food } from './foods';
import { allowedTypos, editDistance, loose, normalize, prefixForms } from './hebrew';
import { isNonFoodWord } from './lexicon';

export interface Token {
  /** Normalized text. */
  norm: string;
  /** Character range in the original text. */
  start: number;
  end: number;
}

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(/\d+\.\d+|[^\s,.;:!?()+/]+/g)) {
    const norm = normalize(m[0]);
    if (norm) out.push({ norm, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

/** How well one typed token matches one word of a food name (0 = no match). */
function tokenScore(typed: string, word: string, typingNow: boolean, minPrefix = 2): number {
  if (isNonFoodWord(typed)) return typed === word ? 1 : 0;
  let best = 0;
  for (const form of prefixForms(typed)) {
    const penalty = form === typed ? 0 : 0.03;
    if (form === word) return 1 - penalty;
    // Spelling variants (כתיב מלא/חסר); too risky for very short words.
    if (word.length >= 4 && loose(form) === loose(word)) best = Math.max(best, 0.9 - penalty);
    // Typos, but the first letter must be right.
    const typos = allowedTypos(word.length);
    if (typos && form[0] === word[0] && editDistance(form, word, typos) <= typos)
      best = Math.max(best, 0.8 - penalty);
    // Still typing this word: a prefix counts (2+ letters; 1 for a later word of the name).
    if (typingNow && form.length >= minPrefix && word.startsWith(form))
      best = Math.max(best, 0.6 + 0.3 * (form.length / word.length) - penalty);
  }
  return best;
}

export interface FoodMatch {
  food: Food;
  score: number;
  /** Character range of the match in the text. */
  start: number;
  end: number;
  /** Number of name words matched; longer names beat their shorter parts. */
  words: number;
}

const MIN_SCORE = 0.6;

function matchTerm(term: string[], tokens: Token[], textEndsWithSpace: boolean) {
  let best: { score: number; start: number; end: number } | null = null;
  for (let i = 0; i < tokens.length; i++) {
    let sum = 0;
    let ok = true;
    let last = i;
    for (let j = 0; j < term.length; j++) {
      const tok = tokens[i + j];
      const word = term[j] ?? '';
      if (!tok) {
        // The text ended in the middle of a multi-word name: fine only while typing.
        if (j > 0 && !textEndsWithSpace && i + j === tokens.length) {
          sum += 0.75 * (term.length - j);
          break;
        }
        ok = false;
        break;
      }
      const typingNow = i + j === tokens.length - 1 && !textEndsWithSpace;
      const s = tokenScore(tok.norm, word, typingNow, j > 0 ? 1 : 2);
      if (s < MIN_SCORE) {
        ok = false;
        break;
      }
      sum += s;
      last = i + j;
    }
    if (!ok) continue;
    const score = sum / term.length;
    const first = tokens[i];
    const lastTok = tokens[last];
    if (first && lastTok && (!best || score > best.score))
      best = { score, start: first.start, end: lastTok.end };
  }
  return best;
}

export interface Indexed {
  food: Food;
  terms: { words: string[]; isName: boolean }[];
}

export function buildIndex(foods: readonly Food[]): Indexed[] {
  return foods.map((food) => ({
    food,
    terms: [food.name, ...food.aliases].map((t, i) => ({
      words: normalize(t).split(' '),
      isName: i === 0,
    })),
  }));
}

const INDEX = buildIndex(FOODS);

/**
 * Foods mentioned in free text, best first. Forgiving: spelling variants, attached prefixes
 * (ו, ה, ב...), typos, and the word still being typed.
 */
export function findFoods(text: string, limit = 6, foods: readonly Indexed[] = INDEX): FoodMatch[] {
  const tokens = tokenize(text);
  if (!tokens.length || normalize(text).length < 2) return [];
  const endsWithSpace = /\s$/.test(text);
  const matches: FoodMatch[] = [];
  for (const { food, terms } of foods) {
    let best: FoodMatch | null = null;
    for (const term of terms) {
      const m = matchTerm(term.words, tokens, endsWithSpace);
      if (!m) continue;
      const score = m.score + (term.isName ? 0.01 : 0);
      if (!best || score > best.score || (score === best.score && term.words.length > best.words))
        best = { food, score, start: m.start, end: m.end, words: term.words.length };
    }
    if (best) matches.push(best);
  }

  // Pass 1, longest names first: a strong longer match hides shorter matches inside it
  // ("גבינה לבנה" hides "לבנה", "לחם מלא" hides "לחם").
  matches.sort((a, b) => b.words - a.words || b.score - a.score);
  const notInside: FoodMatch[] = [];
  for (const m of matches) {
    const inside = notInside.some(
      (k) => k.words > m.words && k.score >= 0.9 && m.start >= k.start && m.end <= k.end,
    );
    if (!inside) notInside.push(m);
  }
  // Pass 2, strongest first: an exact match hides weak typo guesses on the same words
  // ("פיצה" hides "פיתה").
  notInside.sort((a, b) => b.score - a.score || b.words - a.words);
  const kept: FoodMatch[] = [];
  for (const m of notInside) {
    const weaker = kept.some(
      (k) => k.score >= 0.95 && m.score < 0.85 && m.start < k.end && k.start < m.end,
    );
    if (!weaker) kept.push(m);
  }
  return kept
    .sort((a, b) => b.score - a.score || b.words - a.words || a.start - b.start)
    .slice(0, limit);
}
