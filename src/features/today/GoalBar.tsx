import { goalStatus } from '../../lib/goalStatus';
import { sumItems } from '../../lib/nutrients';
import { formatNumber, g } from '../../lib/text';
import { useJournal } from '../../state/useJournal';
import './GoalBar.css';

/** Sticky bar at the top: today's target, what was eaten, and what's left. */
export function GoalBar() {
  const { targets, day, profile } = useJournal();
  const eaten = sumItems(day.items).kcal;

  if (!targets)
    return (
      <div className="goalbar" role="region" aria-label="יעד היום">
        <div className="goalbar__in">
          <span>
            <a href="#profile">
              {g(profile?.sex, {
                f: 'מלאי את הפרטים שלך',
                m: 'מלא את הפרטים שלך',
                n: 'מילוי פרטים אישיים',
              })}
            </a>{' '}
            כדי לקבל יעד קלוריות יומי
          </span>
        </div>
      </div>
    );

  const status = goalStatus(eaten, targets.target);
  return (
    <div className={`goalbar goalbar--${status.state}`} role="region" aria-label="יעד היום">
      <div className="goalbar__in">
        <span>
          יעד: <b>{formatNumber(targets.target)}</b>
        </span>
        <span>
          נאכל: <b data-testid="eaten">{formatNumber(eaten)}</b>
        </span>
        <div
          className="goalbar__track"
          role="progressbar"
          aria-label="התקדמות ליעד"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(status.fill * 100)}
        >
          <i style={{ width: `${status.fill * 100}%` }} />
        </div>
        <span className="goalbar__msg" data-testid="goal-message">
          {status.message}
        </span>
      </div>
    </div>
  );
}
