import { fromIsoDate, lastDays } from '../../lib/dates';
import { sumItems } from '../../lib/nutrients';
import { formatNumber } from '../../lib/text';
import { useJournal } from '../../state/useJournal';
import './WeekChart.css';

/** Calories for the last 7 days against the target. */
export function WeekChart() {
  const { today, history, targets } = useJournal();
  const rows = lastDays(today, 7).map((d) => ({
    date: d,
    kcal: sumItems(history.get(d)?.items ?? []).kcal,
  }));
  const target = targets?.target ?? 0;
  const max = Math.max(target * 1.15, ...rows.map((r) => r.kcal), 1);

  return (
    <div className="card">
      <h3>שבעת הימים האחרונים</h3>
      <ul className="week">
        {rows.map(({ date, kcal }) => {
          const d = fromIsoDate(date);
          const label = `${d.toLocaleDateString('he-IL', { weekday: 'short' })} ${d.getDate()}/${d.getMonth() + 1}`;
          const over = target > 0 && kcal > target;
          return (
            <li key={date} className="week__row">
              <span>{label}</span>
              <span className="week__bar" aria-hidden="true">
                <b className={over ? 'over' : ''} style={{ width: `${(kcal / max) * 100}%` }} />
                {target > 0 && <i style={{ insetInlineStart: `${(target / max) * 100}%` }} />}
              </span>
              <span className="week__value">
                {kcal ? formatNumber(kcal) : '—'}
                {kcal > 0 && <span className="visually-hidden"> קלוריות</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="note">
        {target
          ? `הקו הוא היעד (${formatNumber(target)}). ירוק: עד היעד, צהוב: מעליו.`
          : 'אחרי מילוי הפרטים יופיע כאן גם היעד.'}
      </p>
    </div>
  );
}
