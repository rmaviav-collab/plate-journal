import { describe, expect, it } from 'vitest';
import { allowedTypos, editDistance, loose, normalize, prefixForms } from './hebrew';

describe('Hebrew normalization', () => {
  it('removes quote marks, vowel marks and final letters', () => {
    expect(normalize("קוטג'")).toBe('קוטג');
    expect(normalize('צ׳יפס')).toBe('ציפס');
    expect(normalize('שָׁלוֹם')).toBe('שלומ');
    expect(normalize('תפו"א')).toBe('תפוא');
  });
  it('treats full and defective spelling alike', () => {
    expect(normalize('עגבנייה')).toBe(normalize('עגבניה'));
    expect(loose(normalize('קישוא'))).toBe(loose(normalize('קשוא')));
  });
  it('turns punctuation and maqaf into spaces', () => {
    expect(normalize('  לחם־מלא,  טחינה ')).toBe('לחמ מלא טחינה');
  });
  it('strips up to two attached prefix letters', () => {
    expect(prefixForms('ולחם')).toEqual(['ולחם', 'לחם']);
    expect(prefixForms('והחומוס')).toEqual(['והחומוס', 'החומוס', 'חומוס']);
    expect(prefixForms('חלב')).toEqual(['חלב']);
  });
});

describe('edit distance', () => {
  it('counts insertions, deletions, substitutions and swaps', () => {
    expect(editDistance('בננה', 'בננה')).toBe(0);
    expect(editDistance('שנצל', 'שניצל')).toBe(1);
    expect(editDistance('אבוקאדו', 'אבוקדו')).toBe(1);
    expect(editDistance('בנאנה', 'בננה')).toBe(1);
    expect(editDistance('חומסו', 'חומוס')).toBe(1); // swapped neighbours
  });
  it('stops early when far apart', () => {
    expect(editDistance('אבטיח', 'שוקולד', 1)).toBeGreaterThan(1);
  });
  it('allows more typos in longer words', () => {
    expect([allowedTypos(3), allowedTypos(5), allowedTypos(7)]).toEqual([0, 1, 2]);
  });
});
