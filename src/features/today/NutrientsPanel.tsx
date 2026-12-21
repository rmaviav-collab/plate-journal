import { NUTRIENT_INFO, sumItems } from '../../lib/nutrients';
import { UNIT_HE } from '../../lib/format';
import { formatNumber } from '../../lib/text';
import type { NutrientKey } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import './NutrientsPanel.css';

type Key = Exclude<NutrientKey, 'kcal'>;
const MACROS: Key[] = ['protein', 'carbs', 'fat', 'sugar', 'fiber'];
const MICROS: Key[] = ['calcium', 'iron', 'potassium', 'vitaminC', 'b12', 'sodium'];

export function NutrientsPanel() {
  const { day, targets } = useJournal();
  const totals = sumItems(day.items);

  function row(key: Key) {
    const info = NUTRIENT_INFO[key];
    const goal = targets?.goals[key];
    const value = totals[key];
    const share = goal ? value / goal.value : 0;
    const isMax = goal?.kind === 'max';
    const barClass = isMax ? (share > 1 ? 'over' : 'limit') : '';
    const unit = UNIT_HE[info.unit];
    return (
      <div className="nutrient" key={key}>
        <span>{info.label}</span>
        <span className="nutrient__value">
          {formatNumber(value, info.digits)}
          {goal && !isMax && ` מתוך ${formatNumber(goal.value, info.digits)}`} {unit}
          {goal && isMax && `, עד ${formatNumber(goal.value, info.digits)}`}
        </span>
        <div className="nutrient__bar" aria-hidden="true">
          <b className={barClass} style={{ width: `${Math.min(100, share * 100)}%` }} />
        </div>
      </div>
    );
  }

  return (
    <section className="band alt" aria-labelledby="nutrients-title">
      <div className="wrap">
        <h2 id="nutrients-title">התזונה שלך היום</h2>
        <div className="nutrients">
          <div>
            <h3>אבות מזון</h3>
            <div className="nutrient-grid">{MACROS.map(row)}</div>
          </div>
          <div>
            <h3>
              ויטמינים ומינרלים <small>מתוך הכמות היומית המומלצת</small>
            </h3>
            <div className="nutrient-grid">{MICROS.map(row)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
