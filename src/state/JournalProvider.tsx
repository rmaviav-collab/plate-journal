import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { toIsoDate } from '../lib/dates';
import { feedbackFor, type Toast } from '../lib/feedback';
import { JournalContext, type Journal, type ToastState } from './journalContext';
import { calcTargets } from '../lib/targets';
import type { DayLog, Meta, Profile } from '../lib/types';
import { emptyDay, emptyMeta } from '../lib/validate';
import { waterMessage } from '../lib/water';
import type { Repository } from '../store/repository';
import { syncLoggedDays, withItemChanges, withItems, withoutItem, withWater } from './journalLogic';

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
  const [day, setDay] = useState<DayLog>(() => emptyDay(today));
  const [toast, setToast] = useState<ToastState | null>(null);
  const [saveError, setSaveError] = useState('');

  // The latest values, so actions never work on a stale copy.
  const dayRef = useRef(day);
  const metaRef = useRef(meta);
  useLayoutEffect(() => {
    dayRef.current = day;
    metaRef.current = meta;
  }, [day, meta]);

  useEffect(() => {
    let alive = true;
    Promise.all([repository.loadProfile(), repository.loadMeta()]).then(([p, m]) => {
      if (!alive) return;
      setProfile(p);
      setMeta(m);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [repository]);

  useEffect(() => {
    let alive = true;
    repository.loadDay(date).then((d) => alive && setDay(d));
    return () => {
      alive = false;
    };
  }, [repository, date]);

  const fail = useCallback(() => setSaveError('השמירה נכשלה. השינוי נשמר רק עד שהדף ייסגר.'), []);

  const commitDay = useCallback(
    (next: DayLog) => {
      dayRef.current = next;
      setDay(next);
      setSaveError('');
      repository.saveDay(next).catch(fail);
      const nextMeta = syncLoggedDays(metaRef.current, next);
      if (nextMeta !== metaRef.current) {
        metaRef.current = nextMeta;
        setMeta(nextMeta);
        repository.saveMeta(nextMeta).catch(fail);
      }
    },
    [repository, fail],
  );

  const showToast = useCallback((t: Toast) => setToast({ ...t, key: Date.now() }), []);

  const journal = useMemo<Journal>(
    () => ({
      ready,
      today,
      date,
      profile,
      targets: profile ? calcTargets(profile) : null,
      meta,
      day,
      toast,
      saveError,
      setDate: (d) => setDateState(d > today ? today : d),
      addItems(items, aiTip = '') {
        if (!items.length) return;
        commitDay(withItems(dayRef.current, items));
        showToast(feedbackFor(items, aiTip));
      },
      removeItem: (id) => commitDay(withoutItem(dayRef.current, id)),
      changeItem: (id, changes) => commitDay(withItemChanges(dayRef.current, id, changes)),
      changeWater(direction) {
        const next = withWater(dayRef.current, direction);
        if (next.waterLiters === dayRef.current.waterLiters) return;
        commitDay(next);
        if (direction > 0) showToast({ kind: 'good', ...waterMessage(next.waterLiters) });
      },
      async saveProfile(p) {
        setProfile(p);
        await repository.saveProfile(p);
      },
      showToast,
    }),
    [ready, today, date, profile, meta, day, toast, saveError, commitDay, showToast, repository],
  );

  return <JournalContext.Provider value={journal}>{children}</JournalContext.Provider>;
}
