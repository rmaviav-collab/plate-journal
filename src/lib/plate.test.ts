import { describe, expect, it } from 'vitest';
import { layoutPlate, MAX_PIECES, pieceKind, pieceRadius, PLATE } from './plate';
import { item, nutrients } from './test-helpers';

describe('plate', () => {
  it('sizes pieces by calories, within limits', () => {
    expect(pieceRadius(0)).toBe(8);
    expect(pieceRadius(100)).toBe(13);
    expect(pieceRadius(5000)).toBe(24);
  });

  it('colours by kind: produce, nutritious, ordinary, treat', () => {
    expect(pieceKind({ quality: 'good', produce: true })).toBe('produce');
    expect(pieceKind({ quality: 'good', produce: false })).toBe('good');
    expect(pieceKind({ quality: 'treat', produce: false })).toBe('treat');
  });

  it('keeps every piece inside the plate', () => {
    const items = Array.from({ length: 50 }, (_, i) =>
      item({ id: `p${i}`, perUnit: nutrients({ kcal: 50 + i * 20 }) }),
    );
    const pieces = layoutPlate(items);
    expect(pieces).toHaveLength(MAX_PIECES);
    for (const p of pieces) {
      const d = Math.hypot(p.x - PLATE.cx, p.y - PLATE.cy);
      expect(d + p.r).toBeLessThanOrEqual(PLATE.well);
    }
  });

  it('is stable: the same item always looks the same', () => {
    const [a] = layoutPlate([item({ id: 'same' })]);
    const [b] = layoutPlate([item({ id: 'same' })]);
    expect(a).toEqual(b);
  });
});
