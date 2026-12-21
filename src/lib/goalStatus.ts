export type GoalState = 'ok' | 'near' | 'over';

export interface GoalStatus {
  state: GoalState;
  /** 0–1 share of the target eaten, capped at 1 for the bar width. */
  fill: number;
  message: string;
}

const fmt = (n: number) => Math.round(n).toLocaleString('he-IL');

/** Sticky goal bar: green, saffron from 90%, red above the target. Never scolding. */
export function goalStatus(eaten: number, target: number): GoalStatus {
  const share = target > 0 ? eaten / target : 0;
  const left = target - eaten;
  if (share > 1)
    return {
      state: 'over',
      fill: 1,
      message: `עברת את היעד ב־${fmt(-left)}. זה בסדר, יום אחד לא משנה את המגמה`,
    };
  if (share >= 0.9) return { state: 'near', fill: share, message: `כמעט ביעד, נשארו ${fmt(left)}` };
  return { state: 'ok', fill: share, message: `נשארו ${fmt(left)}` };
}
