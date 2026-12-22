import { useId, useMemo, useState } from 'react';
import { foodPerUnit, foodToItem, type Food } from '../../lib/foodItem';
import { isMyFoodId, MY_FOOD_PREFIX, myFoodToFood, myFoodToItem } from '../../lib/myFoods';
import { newId } from '../../lib/id';
import { MEALS, mealForHour } from '../../lib/meals';
import { formatNumber, g } from '../../lib/text';
import type { MealId } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import { AiAnalyze } from './AiAnalyze';
import { ManualEntry } from './ManualEntry';
import { MyFoodsList } from './MyFoodsList';
import { useFoodSearch } from './useFoodSearch';
import './AddFoodPanel.css';

interface Picked {
  food: Food;
  quantity: string;
}

export function AddFoodPanel() {
  const { addItems, profile, toasts, meta, saveMyFood } = useJournal();
  const search = useFoodSearch();
  const sex = profile?.sex;
  const [meal, setMeal] = useState<MealId>(() => mealForHour(new Date().getHours()));
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<Picked | null>(null);
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState(false);
  const ids = { text: useId(), qty: useId(), sugg: useId() };

  const myIndex = useMemo(
    () => (search ? search.buildIndex(meta.myFoods.map(myFoodToFood)) : []),
    [search, meta.myFoods],
  );
  /** Personal foods first, then the database; one suggestion per name. */
  function findAll(limit: number) {
    if (!search || !text.trim()) return [];
    const seen = new Set<string>();
    return [...search.findFoods(text, limit, myIndex), ...search.findFoods(text, limit)]
      .filter((m) => !seen.has(m.food.name) && !!seen.add(m.food.name))
      .slice(0, limit);
  }
  const matches = findAll(6);

  function choose(food: Food) {
    const match = matches.find((m) => m.food.id === food.id);
    const q = match && search ? search.quantityBefore(text, match.start, food).quantity : 1;
    setPicked({ food, quantity: String(q) });
    setMessage('');
  }

  function add() {
    if (!picked || !search) return;
    const quantity = Number(picked.quantity);
    if (!(quantity > 0 && quantity <= 50)) {
      setMessage('נא לבחור כמות בין 0.25 ל־50');
      return;
    }
    const mine = isMyFoodId(picked.food.id)
      ? meta.myFoods.find((f) => MY_FOOD_PREFIX + f.id === picked.food.id)
      : undefined;
    addItems([
      mine
        ? myFoodToItem(mine, quantity, meal, newId())
        : foodToItem(picked.food, quantity, meal, newId()),
    ]);
    // Remove the chosen food (and its quantity) from the text, keep the rest.
    const match = findAll(20).find((m) => m.food.id === picked.food.id);
    let rest = text;
    if (match) {
      const { start } = search.quantityBefore(text, match.start, picked.food);
      rest = search.removeSpan(text, start, match.end);
    }
    setText(rest);
    setPicked(null);
    setMessage(
      rest
        ? `נוסף: ${picked.food.name}. שאר הטקסט נשאר בתיבה, ואפשר לבחור עוד הצעה.`
        : `נוסף: ${picked.food.name}`,
    );
    document.getElementById(ids.text)?.focus();
  }

  const qty = Number(picked?.quantity);
  const pickedKcal = picked && qty > 0 ? foodPerUnit(picked.food).kcal * qty : 0;

  return (
    <section className="card add-food" aria-labelledby="add-food-title">
      <h2 id="add-food-title">{g(sex, { f: 'מה אכלת?', m: 'מה אכלת?' })}</h2>

      <div className="segmented" role="group" aria-label="ארוחה">
        {MEALS.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={m.id === meal}
            onClick={() => setMeal(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <label htmlFor={ids.text}>
        {g(sex, {
          f: 'כתבי בחופשיות, עם כמויות אם אפשר',
          m: 'כתוב בחופשיות, עם כמויות אם אפשר',
          n: 'אפשר לכתוב בחופשיות, עם כמויות',
        })}
      </label>
      <textarea
        id={ids.text}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setPicked(null);
          setMessage('');
        }}
        placeholder="למשל: 2 פרוסות לחם מלא עם גבינה לבנה וחצי אבוקדו, קפה הפוך"
        aria-describedby={ids.sugg}
      />

      <div id={ids.sugg} className="suggestions" aria-live="polite">
        {matches.length > 0 && <span className="visually-hidden">הצעות מהמאגר:</span>}
        {matches.map(({ food }) => (
          <button
            key={food.id}
            type="button"
            className="chip"
            aria-pressed={picked?.food.id === food.id}
            onClick={() => choose(food)}
          >
            {isMyFoodId(food.id) && <span className="chip__mine">שלי · </span>}
            {food.name} · {formatNumber(foodPerUnit(food).kcal)} קל׳ ל{food.unit}
          </button>
        ))}
      </div>

      {picked && (
        <div className="picker">
          <div className="picker__name">
            {picked.food.name} <span className="note">· {picked.food.unit}</span>
          </div>
          <div className="picker__row">
            <label htmlFor={ids.qty} className="picker__label">
              כמה יחידות?
            </label>
            <input
              id={ids.qty}
              type="number"
              inputMode="decimal"
              min="0.25"
              max="50"
              step="0.25"
              value={picked.quantity}
              onChange={(e) => setPicked({ ...picked, quantity: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && add()}
            />
            <span className="picker__kcal" aria-live="polite">
              {formatNumber(pickedKcal)} קל׳
            </span>
          </div>
          <div className="picker__row">
            <button type="button" className="primary" onClick={add}>
              הוספה
            </button>
            <button type="button" onClick={() => setPicked(null)}>
              ביטול
            </button>
          </div>
        </div>
      )}

      <AiAnalyze
        text={text}
        meal={meal}
        onLogged={() => {
          setText('');
          setPicked(null);
          setMessage('');
        }}
      />

      <p className="add-food__msg" role="status">
        {message}
      </p>

      {manual ? (
        <ManualEntry
          meal={meal}
          initialName={text.trim().length <= 40 ? text.trim() : ''}
          onCancel={() => setManual(false)}
          onAdd={(item, keep) => {
            if (keep) saveMyFood(keep);
            addItems([item]);
            setManual(false);
            setText('');
            setPicked(null);
            setMessage(keep ? `נוסף: ${item.name}. נשמר גם ב״המזונות שלי״.` : `נוסף: ${item.name}`);
          }}
        />
      ) : (
        <button type="button" className="add-food__manual" onClick={() => setManual(true)}>
          {g(sex, {
            f: 'לא מצאת? הזנה ידנית',
            m: 'לא מצאת? הזנה ידנית',
            n: 'לא נמצא? הזנה ידנית',
          })}
        </button>
      )}

      <div className="toasts" role="status">
        {toasts.map((t) => (
          <div key={t.key} className={`toast toast--${t.kind}`}>
            <b>{t.title}</b>
            {t.body}
          </div>
        ))}
      </div>

      <MyFoodsList meal={meal} />

      <p className="note">
        המזונות מוצעים מתוך מאגר של כ־300 מזונות נפוצים, עם ערכים משוערים. אלו הערכות, לא מדידה.
      </p>
    </section>
  );
}
