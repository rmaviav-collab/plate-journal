import { describe, expect, it } from 'vitest';
import { g } from './text';

describe('gendered text', () => {
  const forms = { f: 'כתבי', m: 'כתוב', n: 'אפשר לכתוב' };
  it('addresses by the profile sex', () => {
    expect(g('female', forms)).toBe('כתבי');
    expect(g('male', forms)).toBe('כתוב');
  });
  it('is neutral before there is a profile', () => {
    expect(g(undefined, forms)).toBe('אפשר לכתוב');
  });
});
