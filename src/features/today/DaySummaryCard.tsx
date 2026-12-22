import { weekMinutes } from '../../lib/exercise';
import { sumItems } from '../../lib/nutrients';
import { daySummary, shouldShowSummary } from '../../lib/summary';
import { g } from '../../lib/text';
import { useJournal } from '../../state/useJournal';
import './DaySummaryCard.css';

/** "What went well" and "ideas for tomorrow", shown once dinner is logged. No score. */
export function DaySummaryCard() {
  const { day, targets, profile, history, date } = useJournal();
  const sex = profile?.sex;

  if (!targets)
    return (
      <div className="summary">
        <p>
          {g(sex, {
            f: 'מלאי את הפרטים האישיים',
            m: 'מלא את הפרטים האישיים',
            n: 'אחרי מילוי הפרטים האישיים',
          })}{' '}
          כדי לקבל יעד יומי וסיכום יום.
        </p>
      </div>
    );

  if (!shouldShowSummary(day.items))
    return (
      <div className="summary">
        <h3>סיכום היום</h3>
        <p>
          הסיכום והרעיונות יופיעו כאן אחרי {g(sex, { f: 'שתרשמי', m: 'שתרשום', n: 'רישום' })} ארוחת
          ערב.
        </p>
      </div>
    );

  const minutes = day.workouts.reduce((s, w) => s + w.minutes, 0);
  const s = daySummary({
    totals: sumItems(day.items),
    items: day.items,
    targets,
    waterLiters: day.waterLiters,
    workoutMinutesToday: minutes,
    weekMinutes: weekMinutes(history, date),
  });

  return (
    <section className="summary" aria-labelledby="summary-title">
      <h3 id="summary-title">סיכום היום: {s.headline}</h3>
      {s.wentWell.length > 0 && (
        <>
          <h4>מה הלך טוב</h4>
          <ul>
            {s.wentWell.map((t) => (
              <li key={t} className="summary__good">
                {t}
              </li>
            ))}
          </ul>
        </>
      )}
      {s.ideas.length > 0 && (
        <>
          <h4>רעיונות למחר</h4>
          <ul>
            {s.ideas.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
