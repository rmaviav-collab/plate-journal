import { useId, useState } from 'react';
import { itemTitle } from '../../lib/format';
import { MEALS } from '../../lib/meals';
import { itemTotal, sumItems } from '../../lib/nutrients';
import { formatNumber } from '../../lib/text';
import type { LoggedItem, MealId, Quality } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import './MealsList.css';

const QUALITY_LABEL: Record<Quality, string> = { good: 'בחירה מזינה', ok: 'רגילה', treat: 'פינוק' };

interface RowProps {
  item: LoggedItem;
  onDelete(): void;
  onChange(changes: { quantity: number; meal: MealId }): void;
}

function ItemRow({ item, onDelete, onChange }: RowProps) {
  const [editing, setEditing] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [meal, setMeal] = useState<MealId>(item.meal);
  const [error, setError] = useState('');
  const id = useId();
  const title = itemTitle(item.name, item.quantity);
  const detail = item.assumption ?? item.unitLabel;

  function save() {
    const q = Number(quantity);
    if (!(q > 0 && q <= 50)) {
      setError('כמות בין 0.25 ל־50');
      document.getElementById(`${id}-q`)?.focus();
      return;
    }
    onChange({ quantity: q, meal });
    setEditing(false);
  }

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
      <button
        type="button"
        className="icon-btn"
        aria-label={`עריכת ${title}`}
        aria-expanded={editing}
        onClick={() => {
          setEditing(!editing);
          setQuantity(String(item.quantity));
          setMeal(item.meal);
          setError('');
        }}
      >
        <span aria-hidden="true">✎</span>
      </button>
      <button type="button" className="icon-btn" onClick={onDelete} aria-label={`מחיקת ${title}`}>
        <span aria-hidden="true">×</span>
      </button>
      {editing && (
        <div className="item-edit" role="group" aria-label={`עריכת ${item.name}`}>
          <div className="field">
            <label htmlFor={`${id}-q`}>כמות{item.unitLabel ? ` (${item.unitLabel})` : ''}</label>
            <input
              id={`${id}-q`}
              type="number"
              inputMode="decimal"
              step="0.25"
              min="0.25"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-err` : undefined}
            />
            {error && (
              <span className="field__error" id={`${id}-err`}>
                {error}
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor={`${id}-m`}>ארוחה</label>
            <select id={`${id}-m`} value={meal} onChange={(e) => setMeal(e.target.value as MealId)}>
              {MEALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="primary" onClick={save}>
            שמירה
          </button>
          <button type="button" onClick={() => setEditing(false)}>
            ביטול
          </button>
        </div>
      )}
    </li>
  );
}

export function MealsList() {
  const { day, removeItem, changeItem, previousDay, copyMealFromPrevious, date, today } =
    useJournal();
  const prevLabel = date === today ? 'מאתמול' : 'מהיום הקודם';
  return (
    <section className="band" aria-labelledby="meals-title">
      <div className="wrap">
        <h2 id="meals-title">הארוחות של היום</h2>
        <div className="meals">
          {MEALS.map((m) => {
            const items = day.items.filter((i) => i.meal === m.id);
            const prev = items.length
              ? []
              : (previousDay?.items ?? []).filter((i) => i.meal === m.id);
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
                      <ItemRow
                        key={it.id}
                        item={it}
                        onDelete={() => removeItem(it.id)}
                        onChange={(c) => changeItem(it.id, c)}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="meal__empty">עוד לא נרשם כלום</p>
                )}
                {prev.length > 0 && (
                  <button
                    type="button"
                    className="meal__copy"
                    onClick={() => copyMealFromPrevious(m.id)}
                  >
                    העתקת {m.label} {prevLabel} (
                    {prev.length === 1 ? 'פריט אחד' : `${prev.length} פריטים`},{' '}
                    {formatNumber(sumItems(prev).kcal)} קל׳)
                  </button>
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
