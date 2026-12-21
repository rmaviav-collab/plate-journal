/** Layout of the illustrated plate: every logged item lands on it as a piece of food. */
import { itemTotal } from './nutrients';
import type { LoggedItem } from './types';

export type PieceKind = 'produce' | 'good' | 'ok' | 'treat';

export interface Piece {
  id: string;
  name: string;
  kind: PieceKind;
  x: number;
  y: number;
  r: number;
  /** Stable pseudo-random number from the id, for colour and rotation. */
  seed: number;
}

export const PLATE = { cx: 150, cy: 115, well: 74 } as const;
export const MAX_PIECES = 36;

export function hashString(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function pieceKind(item: Pick<LoggedItem, 'quality' | 'produce'>): PieceKind {
  if (item.produce) return 'produce';
  return item.quality;
}

/** Bigger for more calories, within limits that keep small items visible. */
export function pieceRadius(kcal: number): number {
  return Math.max(8, Math.min(24, Math.sqrt(Math.max(0, kcal)) * 1.3));
}

/** Places pieces on a sunflower spiral so they spread evenly inside the plate's well. */
export function layoutPlate(items: readonly LoggedItem[]): Piece[] {
  return items.slice(-MAX_PIECES).map((it, i) => {
    const r = pieceRadius(itemTotal(it).kcal);
    const angle = i * 2.39996; // golden angle
    const dist = Math.min(PLATE.well - r - 2, 17 * Math.sqrt(i + 0.4));
    return {
      id: it.id,
      name: it.name,
      kind: pieceKind(it),
      x: PLATE.cx + dist * Math.cos(angle),
      y: PLATE.cy + dist * Math.sin(angle),
      r,
      seed: hashString(it.id),
    };
  });
}
