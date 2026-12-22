import { useId, useState, type FormEvent } from 'react';
import { newId } from '../../lib/id';
import { DEFAULT_UNIT, type MyFood } from '../../lib/myFoods';
import { NUTRIENT_INFO, zeroNutrients } from '../../lib/nutrients';
import {
  NUTRIENT_KEYS,
  type LoggedItem,
  type MealId,
  type NutrientKey,
  type Quality,
} from '../../lib/types';
import './ManualEntry.css';

const UNIT_HE = { kcal: 'קל׳', g: 'גרם', mg: 'מ״ג', µg: 'מק״ג' } as const;
const OPTIONAL = NUTRIENT_KEYS.filter((k) => k !== 'kcal');
const MAX: Record<NutrientKey, number> = {
  kcal: 3000,
  protein: 200,
  carbs: 400,
  fat: 200,
  sugar: 300,
  fiber: 100,
  sodium: 10000,
  calcium: 3000,
  iron: 100,
  potassium: 10000,
  vitaminC: 2000,
  b12: 1000,
};

interface Props {
  meal: MealId;
  /** Prefilled name (e.g. what is left in the text box). */
  initialName: string;
  onAdd(item: LoggedItem, keep: MyFood | null): void;
  onCancel(): void;
}

/** A food that isn't in the database: name and calories, other values optional. */
export function ManualEntry({ meal, initialName, onAdd, onCancel }: Props) {
  const id = useId();
  const f = (name: string) => `${id}-${name}`;
  const [name, setName] = useState(initialName);
  const [unit, setUnit] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [quality, setQuality] = useState<Quality>('ok');
  const [produce, setProduce] = useState(false);
  const [values, setValues] = useState<Partial<Record<NutrientKey, string>>>({});
  const [keep, setKeep] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const trimmed = name.trim();
    if (!trimmed) errs.name = 'נא לכתוב שם';
    else if (trimmed.length > 60) errs.name = 'עד 60 תווים';
    const perUnit = zeroNutrients();
    for (const k of NUTRIENT_KEYS) {
      const raw = (values[k] ?? '').trim();
      if (!raw) {
        if (k === 'kcal') errs.kcal = 'נא לכתוב כמה קלוריות';
        continue;
      }
      const n = Number(raw);
      if (!(n >= 0 && n <= MAX[k])) errs[k] = `מספר בין 0 ל־${MAX[k].toLocaleString('he-IL')}`;
      else perUnit[k] = n;
    }
    const qty = Number(quantity);
    if (!(qty > 0 && qty <= 50)) errs.quantity = 'כמות בין 0.25 ל־50';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(f(first))?.focus();
      return;
    }
    const now = Date.now();
    const food: MyFood = {
      id: newId(),
      name: trimmed,
      perUnit,
      unit: unit.trim(),
      quality,
      produce,
      createdAt: now,
    };
    onAdd(
      {
        id: newId(),
        meal,
        name: food.name,
        perUnit: { ...perUnit },
        quantity: qty,
        unitLabel: food.unit || DEFAULT_UNIT,
        quality,
        produce,
        source: 'manual',
        ...(keep ? { foodId: food.id } : {}),
        createdAt: now,
      },
      keep ? food : null,
    );
  }

  const err = (k: string) =>
    errors[k] ? (
      <span className="field__error" id={f(k) + '-err'}>
        {errors[k]}
      </span>
    ) : null;
  const described = (k: string) =>
    errors[k] ? { 'aria-invalid': true, 'aria-describedby': f(k) + '-err' } : {};

  return (
    <form className="manual" onSubmit={submit} noValidate aria-labelledby={f('title')}>
      <h3 id={f('title')}>הזנה ידנית</h3>
      <div className="manual__grid">
        <div className="field manual__wide">
          <label htmlFor={f('name')}>שם המזון</label>
          <input
            id={f('name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            {...described('name')}
          />
          {err('name')}
        </div>
        <div className="field">
          <label htmlFor={f('kcal')}>קלוריות ליחידה</label>
          <input
            id={f('kcal')}
            type="number"
            inputMode="numeric"
            min="0"
            value={values.kcal ?? ''}
            onChange={(e) => setValues((v) => ({ ...v, kcal: e.target.value }))}
            {...described('kcal')}
          />
          {err('kcal')}
        </div>
        <div className="field">
          <label htmlFor={f('unit')}>יחידה (לא חובה)</label>
          <input
            id={f('unit')}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="מנה, כוס, פרוסה…"
            maxLength={40}
          />
        </div>
        <div className="field">
          <label htmlFor={f('quantity')}>כמה יחידות?</label>
          <input
            id={f('quantity')}
            type="number"
            inputMode="decimal"
            step="0.25"
            min="0.25"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            {...described('quantity')}
          />
          {err('quantity')}
        </div>
        <div className="field">
          <label htmlFor={f('quality')}>סוג</label>
          <select
            id={f('quality')}
            value={quality}
            onChange={(e) => setQuality(e.target.value as Quality)}
          >
            <option value="good">בחירה מזינה</option>
            <option value="ok">רגילה</option>
            <option value="treat">פינוק</option>
          </select>
        </div>
      </div>
      <label className="check">
        <input type="checkbox" checked={produce} onChange={(e) => setProduce(e.target.checked)} />
        זו מנה של ירק או פרי
      </label>

      <details className="manual__more">
        <summary>ערכים נוספים (לא חובה)</summary>
        <div className="manual__grid">
          {OPTIONAL.map((k) => (
            <div className="field" key={k}>
              <label htmlFor={f(k)}>
                {NUTRIENT_INFO[k].label} ({UNIT_HE[NUTRIENT_INFO[k].unit]})
              </label>
              <input
                id={f(k)}
                type="number"
                inputMode="decimal"
                min="0"
                value={values[k] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                {...described(k)}
              />
              {err(k)}
            </div>
          ))}
        </div>
      </details>

      <label className="check">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
        לשמור ב״המזונות שלי״ לפעם הבאה
      </label>
      <div className="manual__actions">
        <button type="submit" className="primary">
          הוספה ליומן
        </button>
        <button type="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </form>
  );
}
