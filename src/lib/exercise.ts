import { addDays, weekStart } from './dates';
import type { ActivityLevel, DayLog, Workout, WorkoutType } from './types';

export interface WorkoutInfo {
  label: string;
  /** Metabolic equivalent (2024 Compendium of Physical Activities, typical moderate effort). */
  met: number;
}

export const WORKOUTS: Record<WorkoutType, WorkoutInfo> = {
  walking: { label: 'הליכה', met: 3.5 },
  running: { label: 'ריצה', met: 9 },
  strength: { label: 'אימון כוח', met: 5 },
  swimming: { label: 'שחייה', met: 6 },
  yoga: { label: 'יוגה', met: 2.5 },
  other: { label: 'אחר', met: 4 },
};

export const WEEKLY_MINUTES_GOAL = 150;

/**
 * Estimated extra calories burned. Uses NET METs (MET − 1): the resting part is already counted
 * in the daily maintenance estimate, so it isn't added twice. Shown as a bonus to the deficit;
 * it never raises the eating target.
 */
export function workoutKcal(type: WorkoutType, minutes: number, weightKg: number): number {
  const net = Math.max(0, WORKOUTS[type].met - 1);
  return Math.round(net * weightKg * (Math.max(0, minutes) / 60));
}

export function dayBurn(workouts: readonly Workout[], weightKg: number): number {
  return workouts.reduce((s, w) => s + workoutKcal(w.type, w.minutes, weightKg), 0);
}

export interface DayBalance {
  /** Planned deficit from the target alone. */
  plannedDeficit: number;
  /** Extra deficit from exercise. */
  exerciseBonus: number;
  /** Estimated total deficit today: maintenance − eaten + exercise. */
  totalDeficit: number;
}

export function dayBalance(
  tdee: number,
  target: number,
  eaten: number,
  burned: number,
): DayBalance {
  return {
    plannedDeficit: Math.max(0, Math.round(tdee - target)),
    exerciseBonus: Math.round(burned),
    totalDeficit: Math.round(tdee - eaten + burned),
  };
}

/** Minutes of exercise in the Sunday–Saturday week containing `todayIso`. */
export function weekMinutes(days: ReadonlyMap<string, Pick<DayLog, 'workouts'>>, todayIso: string) {
  const start = weekStart(todayIso);
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const d = days.get(addDays(start, i));
    total += d ? d.workouts.reduce((s, w) => s + w.minutes, 0) : 0;
  }
  return total;
}

interface WeekStats {
  sessions: number;
  minutes: number;
}

/** What it takes, every week, to suggest each higher level. */
const LEVEL_RULES: { level: ActivityLevel; sessions: number; minutes: number }[] = [
  { level: 'active', sessions: 6, minutes: 240 },
  { level: 'moderate', sessions: 3, minutes: 150 },
  { level: 'light', sessions: 2, minutes: 60 },
];
const LEVEL_ORDER: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'veryActive'];
export const SUGGEST_WEEKS = 3;

/**
 * If the last 3 FULL weeks each show more exercise than the chosen level describes,
 * returns the level to suggest; otherwise null. "Very active" (physical work) is never suggested.
 */
export function suggestActivityLevel(
  current: ActivityLevel,
  days: ReadonlyMap<string, Pick<DayLog, 'workouts'>>,
  todayIso: string,
): ActivityLevel | null {
  const thisWeek = weekStart(todayIso);
  const weeks: WeekStats[] = [];
  for (let w = 1; w <= SUGGEST_WEEKS; w++) {
    const start = addDays(thisWeek, -7 * w);
    const stats: WeekStats = { sessions: 0, minutes: 0 };
    for (let i = 0; i < 7; i++) {
      for (const wo of days.get(addDays(start, i))?.workouts ?? []) {
        if (wo.minutes >= 15) stats.sessions++;
        stats.minutes += wo.minutes;
      }
    }
    weeks.push(stats);
  }
  for (const rule of LEVEL_RULES) {
    const allWeeks = weeks.every((s) => s.sessions >= rule.sessions && s.minutes >= rule.minutes);
    if (allWeeks && LEVEL_ORDER.indexOf(rule.level) > LEVEL_ORDER.indexOf(current))
      return rule.level;
  }
  return null;
}
