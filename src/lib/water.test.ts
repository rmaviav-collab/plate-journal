import { describe, expect, it } from 'vitest';
import { addWater, removeWater, waterMessage } from './water';

describe('water', () => {
  it('moves in half-liter steps between 0 and 4', () => {
    expect(addWater(0)).toBe(0.5);
    expect(addWater(4)).toBe(4);
    expect(removeWater(0)).toBe(0);
    expect(removeWater(1)).toBe(0.5);
  });
  it('encourages at each step', () => {
    expect(waterMessage(0.5).title).toContain('חצי ליטר');
    expect(waterMessage(2).title).toContain('2 ליטר');
    expect(waterMessage(2).body).not.toBe('');
    expect(waterMessage(3).title).toContain('מעבר ליעד');
  });
});
