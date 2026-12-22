import { describe, expect, it } from 'vitest';
import { feedbackFor, PRAISE, SWEET_DRINK_TIP, TREAT_TIP } from './feedback';
import { item, nutrients } from './test-helpers';

describe('feedback after logging', () => {
  it('praises a nutritious choice', () => {
    const t = feedbackFor([item({ quality: 'good' })], '', () => 0);
    expect(t.kind).toBe('good');
    expect(t.title).toBe(PRAISE[0]);
  });
  it('counts several nutritious items', () => {
    expect(feedbackFor([item({ quality: 'good' }), item({ quality: 'good' })]).body).toContain('2');
  });
  it('gives a warm tip for a treat, never a rule', () => {
    const t = feedbackFor([item({ quality: 'treat' })]);
    expect(t.kind).toBe('tip');
    expect(t.body).toBe(TREAT_TIP);
    expect(t.body).toContain('אין מזון אסור');
  });
  it('suggests a swap for a sweet drink', () => {
    const cola = item({ quality: 'treat', perUnit: nutrients({ kcal: 140, sugar: 35 }) });
    expect(feedbackFor([cola]).body).toBe(SWEET_DRINK_TIP);
  });
  it('prefers the AI tip when there is one', () => {
    expect(feedbackFor([item({ quality: 'treat' })], 'טיפ מה־AI').body).toBe('טיפ מה־AI');
    expect(feedbackFor([item({ quality: 'good' })], 'טיפ מה־AI').body).toBe('טיפ מה־AI');
  });
  it('a treat tip wins over praise in a mixed meal', () => {
    expect(feedbackFor([item({ quality: 'good' }), item({ quality: 'treat' })]).kind).toBe('tip');
  });
  it('says "logged" for ordinary food', () => {
    expect(feedbackFor([item()]).kind).toBe('ok');
  });
});
