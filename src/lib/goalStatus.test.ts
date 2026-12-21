import { describe, expect, it } from 'vitest';
import { goalStatus } from './goalStatus';

describe('goal bar', () => {
  it('is green below 90%', () => {
    expect(goalStatus(1000, 1800)).toMatchObject({
      state: 'ok',
      message: expect.stringContaining('800'),
    });
  });
  it('turns saffron from 90%', () => {
    expect(goalStatus(1620, 1800).state).toBe('near');
    expect(goalStatus(1800, 1800).state).toBe('near');
  });
  it('turns red above the target, with a calm message', () => {
    const s = goalStatus(2000, 1800);
    expect(s.state).toBe('over');
    expect(s.fill).toBe(1);
    expect(s.message).toContain('200');
    expect(s.message).toContain('זה בסדר');
  });
});
