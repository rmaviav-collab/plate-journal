/** Builds what the badge rules need from the journal, and awards new badges. */
import { newBadges, type BadgeContext, type BadgeId } from '../lib/badges';
import { lastDays } from '../lib/dates';
import { weekMinutes } from '../lib/exercise';
import { produceServings, sumItems } from '../lib/nutrients';
import { streakLength } from '../lib/streak';
import { bmiOf, calcTargets } from '../lib/targets';
import type { DayLog, Meta, Profile } from '../lib/types';

interface Input {
  today: string;
  /** The day being changed (may be a past day). */
  day: DayLog;
  meta: Meta;
  history: ReadonlyMap<string, DayLog>;
  profile: Profile | null;
}

export function buildBadgeContext({ today, day, meta, history, profile }: Input): BadgeContext {
  const days = new Map(history);
  days.set(day.date, day);
  const totals = sumItems(day.items);
  const targets = profile ? calcTargets(profile) : null;
  const weights = Object.entries(meta.weights)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, kg]) => kg);
  return {
    everLogged: meta.loggedDays.length > 0,
    streak: streakLength(meta.loggedDays, today),
    produceServings: produceServings(day.items),
    fiber: totals.fiber,
    fiberGoal: targets?.goals.fiber.value ?? 0,
    waterLiters: day.waterLiters,
    last7Kcal: lastDays(today, 7).map((d) => sumItems(days.get(d)?.items ?? []).kcal),
    target: targets?.target ?? null,
    weights,
    currentBmi: profile ? bmiOf(profile) : null,
    everWorkedOut: [...days.values()].some((d) => d.workouts.length > 0),
    weekMinutes: weekMinutes(days, today),
  };
}

/** Returns the meta with any newly earned badges, and which ones are new. */
export function awardBadges(input: Input): { meta: Meta; earned: BadgeId[] } {
  const earned = newBadges(buildBadgeContext(input), input.meta.badges);
  if (!earned.length) return { meta: input.meta, earned };
  return { meta: { ...input.meta, badges: [...input.meta.badges, ...earned] }, earned };
}
