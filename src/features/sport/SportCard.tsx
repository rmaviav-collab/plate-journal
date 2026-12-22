import { useId, useState } from 'react';
import { weekStart } from '../../lib/dates';
import {
  WEEKLY_MINUTES_GOAL,
  WORKOUTS,
  dayBalance,
  dayBurn,
  suggestActivityLevel,
  weekMinutes,
  workoutKcal,
} from '../../lib/exercise';
import { sumItems } from '../../lib/nutrients';
import { ACTIVITY } from '../../lib/targets';
import { formatNumber, g } from '../../lib/text';
import type { WorkoutType } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import './SportCard.css';

const TYPES = Object.keys(WORKOUTS) as WorkoutType[];
const QUICK = [15, 30, 45, 60];

export function SportCard() {
  const j = useJournal();
  const { day, profile, targets, history, date, today, meta } = j;
  const [type, setType] = useState<WorkoutType>('walking');
  const [minutes, setMinutes] = useState('30');
  const [error, setError] = useState('');
  const id = useId();
  if (!profile || !targets) return null;
  const sex = profile.sex;

  const burned = dayBurn(day.workouts, profile.weightKg);
  const eaten = sumItems(day.items).kcal;
  const balance = dayBalance(targets.tdee, targets.target, eaten, burned);
  const week = weekMinutes(history, date);
  const weekFill = Math.min(1, week / WEEKLY_MINUTES_GOAL);
  const suggestion =
    meta.suggestionDismissedWeek === weekStart(today)
      ? null
      : suggestActivityLevel(profile.activity, history, today);

  function add() {
    const m = Number(minutes);
    if (!(Number.isInteger(m) && m >= 5 && m <= 300)) {
      setError('מספר דקות שלם בין 5 ל־300');
      document.getElementById(`${id}-min`)?.focus();
      return;
    }
    setError('');
    j.addWorkout(type, m);
  }

  const preview = Number(minutes) > 0 ? workoutKcal(type, Number(minutes), profile.weightKg) : 0;

  return (
    <section className="band alt" aria-labelledby="sport-title">
      <div className="wrap sport">
        <h2 id="sport-title">תנועה</h2>
        <div className="sport__grid">
          <div className="card">
            <h3>{g(sex, { f: 'מה עשית היום?', m: 'מה עשית היום?' })}</h3>
            <div className="segmented" role="group" aria-label="סוג פעילות">
              {TYPES.map((t) => (
                <button key={t} type="button" aria-pressed={t === type} onClick={() => setType(t)}>
                  {WORKOUTS[t].label}
                </button>
              ))}
            </div>
            <div className="sport__row">
              <div className="field">
                <label htmlFor={`${id}-min`}>כמה דקות?</label>
                <input
                  id={`${id}-min`}
                  type="number"
                  inputMode="numeric"
                  min="5"
                  max="300"
                  step="5"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && add()}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${id}-err` : undefined}
                />
                {error && (
                  <span className="field__error" id={`${id}-err`}>
                    {error}
                  </span>
                )}
              </div>
              <div className="sport__quick" role="group" aria-label="בחירה מהירה של דקות">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="chip"
                    aria-pressed={minutes === String(q)}
                    onClick={() => setMinutes(String(q))}
                  >
                    {q} דק׳
                  </button>
                ))}
              </div>
            </div>
            <div className="sport__row">
              <button type="button" className="primary" onClick={add}>
                הוספת פעילות
              </button>
              <span className="note" aria-live="polite">
                כ־{formatNumber(preview)} קלוריות
              </span>
            </div>

            {day.workouts.length > 0 && (
              <ul className="sport__list" aria-label="הפעילות של היום">
                {day.workouts.map((w) => {
                  const label = `${WORKOUTS[w.type].label} ${w.minutes} דקות`;
                  return (
                    <li key={w.id}>
                      <span>
                        {WORKOUTS[w.type].label} · {formatNumber(w.minutes)} דק׳
                      </span>
                      <span className="sport__kcal">
                        {formatNumber(workoutKcal(w.type, w.minutes, profile.weightKg))} קל׳
                      </span>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => j.removeWorkout(w.id)}
                        aria-label={`מחיקת ${label}`}
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="card">
            <h3>השבוע</h3>
            <p className="sport__week">
              <b data-testid="week-minutes">{formatNumber(week)}</b> מתוך {WEEKLY_MINUTES_GOAL} דקות
            </p>
            <div
              className="sport__track"
              role="progressbar"
              aria-label="דקות תנועה השבוע"
              aria-valuemin={0}
              aria-valuemax={WEEKLY_MINUTES_GOAL}
              aria-valuenow={Math.min(week, WEEKLY_MINUTES_GOAL)}
            >
              <i style={{ width: `${weekFill * 100}%` }} />
            </div>
            <p className="note">
              {week >= WEEKLY_MINUTES_GOAL
                ? 'הגעת להמלצה של 150 דקות בשבוע. מצוין!'
                : 'ההמלצה: לפחות 150 דקות של תנועה מתונה בשבוע (ראשון עד שבת).'}
            </p>

            <h3>הספורט כבונוס</h3>
            <dl className="sport__balance">
              <div>
                <dt>גירעון מתוכנן</dt>
                <dd>{formatNumber(Math.round(balance.plannedDeficit / 10) * 10)}</dd>
              </div>
              <div>
                <dt>בונוס מהספורט היום</dt>
                <dd data-testid="sport-bonus">+{formatNumber(balance.exerciseBonus)}</dd>
              </div>
            </dl>
            <p className="note">
              יעד האכילה לא עולה בגלל ספורט. הקלוריות מהאימון הן הערכה גסה, ולכן הן מוסיפות לגירעון
              ולא {g(sex, { f: 'מזמינות אותך', m: 'מזמינות אותך', n: 'מזמינות' })} לאכול יותר.
            </p>
          </div>
        </div>

        {suggestion && (
          <div className="card sport__suggest" role="note" aria-label="הצעה לעדכון רמת הפעילות">
            <p>
              בשלושת השבועות האחרונים {g(sex, { f: 'התאמנת', m: 'התאמנת' })} יותר ממה שמתאר ״
              {ACTIVITY[profile.activity].label}״. לעדכן את רמת הפעילות ל״
              {ACTIVITY[suggestion].label}״? היעד היומי יחושב מחדש.
            </p>
            <div className="sport__row">
              <button
                type="button"
                className="primary"
                onClick={() => void j.saveProfile({ ...profile, activity: suggestion })}
              >
                עדכון ל״{ACTIVITY[suggestion].label}״
              </button>
              <button type="button" onClick={j.dismissActivitySuggestion}>
                לא עכשיו
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
