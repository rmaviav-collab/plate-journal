import { itemTitle } from '../../lib/format';
import { MEALS } from '../../lib/meals';
import { itemTotal, sumItems } from '../../lib/nutrients';
import { formatNumber } from '../../lib/text';
import type { LoggedItem, Quality } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import './MealsList.css';

const QUALITY_LABEL: Record<Quality, string> = { good: 'בחירה מזינה', ok: 'רגילה', treat: 'פינוק' };

function ItemRow({ item, onDelete }: { item: LoggedItem; onDelete: () => void }) {
  const title = itemTitle(item.name, item.quantity);
  const detail = item.assumption ?? item.unitLabel;
  return (
    <li className="meal-item">
      <span
        className={`dot dot--${item.quality}`}
        role="img"
        aria-label={QUALITY_LABEL[item.quality]}
      />
      <span className="meal-item__name">
        {title}
        {detail && <small>{detail}</small>}
      </span>
      <span className="meal-item__kcal">{formatNumber(itemTotal(item).kcal)}</span>
      <button type="button" className="icon-btn" onClick={onDelete} aria-label={`מחיקת ${title}`}>
        <span aria-hidden="true">×</span>
      </button>
    </li>
  );
}

export function MealsList() {
  const { day, removeItem } = useJournal();
  return (
    <section className="band" aria-labelledby="meals-title">
      <div className="wrap">
        <h2 id="meals-title">הארוחות של היום</h2>
        <div className="meals">
          {MEALS.map((m) => {
            const items = day.items.filter((i) => i.meal === m.id);
            return (
              <section key={m.id} className="card meal" aria-label={m.label}>
                <h3>
                  <span className="meal__name">
                    <i style={{ background: m.color }} aria-hidden="true" />
                    {m.label}
                  </span>
                  <small>{formatNumber(sumItems(items).kcal)} קל׳</small>
                </h3>
                {items.length ? (
                  <ul>
                    {items.map((it) => (
                      <ItemRow key={it.id} item={it} onDelete={() => removeItem(it.id)} />
                    ))}
                  </ul>
                ) : (
                  <p className="meal__empty">עוד לא נרשם כלום</p>
                )}
              </section>
            );
          })}
        </div>
        <p className="note meals-legend">
          <span className="dot dot--good" aria-hidden="true" />
          בחירה מזינה
          <span className="dot dot--ok" aria-hidden="true" />
          רגילה
          <span className="dot dot--treat" aria-hidden="true" />
          פינוק
        </p>
      </div>
    </section>
  );
}
