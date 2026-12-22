import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { badgeInfo } from '../lib/badges';
import { addDays, lastDays, toIsoDate, weekStart } from '../lib/dates';
import { WEEKLY_MINUTES_GOAL, WORKOUTS, weekMinutes, workoutKcal } from '../lib/exercise';
import { newId } from '../lib/id';
import { formatNumber } from '../lib/text';
import { upsertMyFood } from '../lib/myFoods';
import { MEAL_LABEL } from '../lib/meals';
import { feedbackFor, type Toast } from '../lib/feedback';
import { calcTargets } from '../lib/targets';
import type { DayLog, Meta, Profile } from '../lib/types';
import { emptyDay, emptyMeta } from '../lib/validate';
import { waterMessage } from '../lib/water';
import type { Repository } from '../store/repository';
import { awardBadges } from './badgeContext';
import { JournalContext, type Journal, type ToastState } from './journalContext';
import {
  copiedMeal,
  syncLoggedDays,
  withItemChanges,
  withItems,
  withoutItem,
  withoutWorkout,
  withWater,
  withWorkout,
} from './journalLogic';

/** Days loaded at start: enough for the week chart, badges and activity suggestions. */
export const HISTORY_DAYS = 35;

interface Props {
  repository: Repository;
  children: ReactNode;
  /** For tests: a fixed "now". */
  now?: () => Date;
}

export function JournalProvider({ repository, children, now = () => new Date() }: Props) {
  const today = toIsoDate(now());
  const [ready, setReady] = useState(false);
  const [date, setDateState] = useState(today);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [meta, setMeta] = useState<Meta>(emptyMeta);
  const [history, setHistory] = useState<ReadonlyMap<string, DayLog>>(() => new Map());
  const [toasts, setToasts] = useState<ToastState[]>([]);
  const [freshBadges, setFreshBadges] = useState<string[]>([]);
  const [saveError, setSaveError] = useState('');

  // The latest values, so actions never work on a stale copy.
  const state = useRef({ meta, history, profile, date });
  useLayoutEffect(() => {
    state.current = { meta, history, profile, date };
  }, [meta, history, profile, date]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      repository.loadProfile(),
      repository.loadMeta(),
      repository.loadDays(lastDays(today, HISTORY_DAYS)),
    ]).then(([p, m, days]) => {
      if (!alive) return;
      setProfile(p);
      setMeta(m);
      setHistory(days);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [repository, today]);

  // A day further back than the loaded history is fetched when opened (with the day before,
  // for "copy from yesterday").
  useEffect(() => {
    const missing = [date, addDays(date, -1)].filter((d) => !history.has(d));
    if (!ready || !missing.length) return;
    let alive = true;
    repository.loadDays(missing).then((days) => {
      if (!alive) return;
      setHistory((h) => {
        const next = new Map(h);
        // Never overwrite a day changed in the meantime.
        for (const [d, log] of days) if (!next.has(d)) next.set(d, log);
        return next;
      });
    });
    return () => {
      alive = false;
    };
  }, [repository, date, ready, history]);

  const fail = useCallback(() => setSaveError('השמירה נכשלה. השינוי נשמר רק עד שהדף ייסגר.'), []);

  const pushToast = useCallback((t: Toast) => {
    setToasts((list) => [...list, { ...t, key: Date.now() + Math.random() }].slice(-2));
  }, []);

  /** Saves meta if it changed, awarding any newly earned badges first. */
  const commitMeta = useCallback(
    (base: Meta, day: DayLog, nextProfile: Profile | null) => {
      const { meta: next, earned } = awardBadges({
        today,
        day,
        meta: base,
        history: state.current.history,
        profile: nextProfile,
      });
      if (next !== state.current.meta) {
        state.current.meta = next;
        setMeta(next);
        repository.saveMeta(next).catch(fail);
      }
      if (earned.length) {
        setFreshBadges((f) => [...f, ...earned]);
        const first = badgeInfo(earned[0]!);
        if (first)
          pushToast({
            kind: 'good',
            title: `הפתעה! קיבלת תג: ${first.title}`,
            body: 'התג נוסף לאוסף שלך באזור ההתקדמות.',
          });
      }
    },
    [today, repository, fail, pushToast],
  );

  const currentDay = useCallback(
    () => state.current.history.get(state.current.date) ?? emptyDay(state.current.date),
    [],
  );

  const commitDay = useCallback(
    (next: DayLog) => {
      const h = new Map(state.current.history).set(next.date, next);
      state.current.history = h;
      setHistory(h);
      setSaveError('');
      repository.saveDay(next).catch(fail);
      commitMeta(syncLoggedDays(state.current.meta, next), next, state.current.profile);
    },
    [repository, fail, commitMeta],
  );

  const journal = useMemo<Journal>(() => {
    const day = history.get(date) ?? emptyDay(date);
    return {
      ready,
      today,
      date,
      profile,
      targets: profile ? calcTargets(profile) : null,
      meta,
      day,
      history,
      toasts,
      freshBadges,
      saveError,
      setDate: (d) => setDateState(d > today ? today : d),
      addItems(items, aiTip = '') {
        if (!items.length) return;
        pushToast(feedbackFor(items, aiTip));
        commitDay(withItems(currentDay(), items));
      },
      removeItem: (id) => commitDay(withoutItem(currentDay(), id)),
      changeItem: (id, changes) => commitDay(withItemChanges(currentDay(), id, changes)),
      changeWater(direction) {
        const before = currentDay();
        const next = withWater(before, direction);
        if (next.waterLiters === before.waterLiters) return;
        if (direction > 0) pushToast({ kind: 'good', ...waterMessage(next.waterLiters) });
        commitDay(next);
      },
      previousDay: history.get(addDays(date, -1)),
      copyMealFromPrevious(meal) {
        const items = copiedMeal(state.current.history.get(addDays(state.current.date, -1)), meal);
        if (!items.length) return;
        pushToast({
          kind: 'good',
          title: `${MEAL_LABEL[meal]} הועתקה מאתמול`,
          body: 'אפשר לערוך או למחוק כל פריט אם משהו השתנה.',
        });
        commitDay(withItems(currentDay(), items));
      },
      addWorkout(type, minutes) {
        const p = state.current.profile;
        const next = withWorkout(currentDay(), {
          id: newId(),
          type,
          minutes,
          createdAt: Date.now(),
        });
        const h = new Map(state.current.history).set(next.date, next);
        const week = weekMinutes(h, next.date);
        const kcal = p ? workoutKcal(type, minutes, p.weightKg) : 0;
        pushToast({
          kind: 'good',
          title: `כל הכבוד! ${formatNumber(minutes)} דקות ${WORKOUTS[type].label}`,
          body:
            `בערך ${formatNumber(kcal)} קלוריות נוספות, בונוס לגירעון. ` +
            (week >= WEEKLY_MINUTES_GOAL
              ? 'הגעת ליעד של 150 דקות השבוע!'
              : `השבוע: ${formatNumber(week)} מתוך 150 דקות.`),
        });
        commitDay(next);
      },
      removeWorkout: (id) => commitDay(withoutWorkout(currentDay(), id)),
      dismissActivitySuggestion() {
        const m = state.current.meta;
        commitMeta(
          { ...m, suggestionDismissedWeek: weekStart(today) },
          currentDay(),
          state.current.profile,
        );
      },
      saveMyFood(food) {
        const m = state.current.meta;
        commitMeta(
          { ...m, myFoods: upsertMyFood(m.myFoods, food) },
          currentDay(),
          state.current.profile,
        );
      },
      removeMyFood(id) {
        const m = state.current.meta;
        commitMeta(
          { ...m, myFoods: m.myFoods.filter((f) => f.id !== id) },
          currentDay(),
          state.current.profile,
        );
      },
      saveProfile(p) {
        state.current.profile = p;
        setProfile(p);
        repository.saveProfile(p).catch(fail);
        // The first saved weight is the starting point for weight badges.
        const m = state.current.meta;
        const base = Object.keys(m.weights).length ? m : { ...m, weights: { [today]: p.weightKg } };
        commitMeta(base, currentDay(), p);
      },
      updateWeight(kg) {
        const p = state.current.profile;
        if (!p) return;
        const next = { ...p, weightKg: kg };
        state.current.profile = next;
        setProfile(next);
        const m = state.current.meta;
        const base = { ...m, weights: { ...m.weights, [today]: kg } };
        repository.saveProfile(next).catch(fail);
        commitMeta(base, currentDay(), next);
      },
      showToast: pushToast,
      loadAllDays: () => repository.loadAllDays(),
    };
  }, [
    ready,
    today,
    date,
    profile,
    meta,
    history,
    toasts,
    freshBadges,
    saveError,
    commitDay,
    commitMeta,
    currentDay,
    pushToast,
    repository,
    fail,
  ]);

  return <JournalContext.Provider value={journal}>{children}</JournalContext.Provider>;
}
