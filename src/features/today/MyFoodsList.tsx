import { newId } from '../../lib/id';
import { DEFAULT_UNIT, myFoodToItem } from '../../lib/myFoods';
import { formatNumber } from '../../lib/text';
import type { MealId } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import './MyFoodsList.css';

/** Foods the user saved, to add again with one tap. Hidden until there is one. */
export function MyFoodsList({ meal }: { meal: MealId }) {
  const { meta, addItems, removeMyFood } = useJournal();
  if (!meta.myFoods.length) return null;
  return (
    <details className="my-foods">
      <summary>המזונות שלי ({meta.myFoods.length})</summary>
      <ul>
        {meta.myFoods.map((f) => (
          <li key={f.id}>
            <span className="my-foods__name">
              {f.name}
              <small>
                {formatNumber(f.perUnit.kcal)} קל׳ ל{f.unit || DEFAULT_UNIT}
              </small>
            </span>
            <button
              type="button"
              onClick={() => addItems([myFoodToItem(f, 1, meal, newId())])}
              aria-label={`הוספת ${f.name}`}
            >
              הוספה
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => removeMyFood(f.id)}
              aria-label={`הסרת ${f.name} מהמזונות שלי`}
            >
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="note">ההסרה מכאן לא מוחקת פריטים שכבר נרשמו ביומן.</p>
    </details>
  );
}
