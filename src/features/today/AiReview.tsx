import { useId, useState } from 'react';
import type { AiAnswer } from '../../lib/aiAnswer';
import { newId } from '../../lib/id';
import { scaleNutrients } from '../../lib/nutrients';
import { formatNumber } from '../../lib/text';
import type { LoggedItem, MealId } from '../../lib/types';
import './AiReview.css';

const AMOUNTS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const AMOUNT_LABEL: Record<number, string> = {
  0.5: 'חצי מנה',
  0.75: 'שלושה רבעים',
  1: 'כמו שכתוב',
  1.25: 'קצת יותר',
  1.5: 'פי 1.5',
  2: 'פי 2',
};

interface Row {
  key: string;
  name: string;
  amount: number;
  keep: boolean;
}

interface Props {
  answer: AiAnswer;
  meal: MealId;
  onSave(items: LoggedItem[]): void;
  onCancel(): void;
}

/** What the AI found, with its assumptions, to fix before anything is saved. */
export function AiReview({ answer, meal, onSave, onCancel }: Props) {
  const id = useId();
  const [rows, setRows] = useState<Row[]>(() =>
    answer.items.map((it, i) => ({ key: String(i), name: it.name, amount: 1, keep: true })),
  );
  const change = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  const total = rows.reduce(
    (s, r, i) => s + (r.keep ? answer.items[i]!.nutrients.kcal * r.amount : 0),
    0,
  );
  const kept = rows.filter((r) => r.keep && r.name.trim()).length;

  function save() {
    const now = Date.now();
    onSave(
      rows.flatMap((r, i) => {
        const it = answer.items[i]!;
        if (!r.keep || !r.name.trim()) return [];
        return [
          {
            id: newId(),
            meal,
            name: r.name.trim().slice(0, 60),
            perUnit: scaleNutrients(it.nutrients, 1),
            quantity: r.amount,
            unitLabel: 'מנה',
            quality: it.quality,
            produce: it.produce,
            source: 'ai' as const,
            ...(it.assumption ? { assumption: it.assumption } : {}),
            createdAt: now,
          },
        ];
      }),
    );
  }

  return (
    <section className="ai-review" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>מה זיהיתי. כדאי לבדוק לפני השמירה</h3>
      {answer.partial && (
        <p className="ai-review__partial" role="note">
          חלק מהתשובה לא היה ברור ולא נכלל. אם משהו חסר, אפשר להוסיף אותו מהמאגר.
        </p>
      )}
      <ul>
        {rows.map((r, i) => {
          const it = answer.items[i]!;
          return (
            <li key={r.key} className={r.keep ? '' : 'ai-review__off'}>
              <label className="check ai-review__keep">
                <input
                  type="checkbox"
                  checked={r.keep}
                  onChange={(e) => change(i, { keep: e.target.checked })}
                />
                <span className="visually-hidden">לכלול את {r.name}</span>
              </label>
              <div className="ai-review__main">
                <label htmlFor={`${id}-n${i}`} className="visually-hidden">
                  שם הפריט
                </label>
                <input
                  id={`${id}-n${i}`}
                  value={r.name}
                  onChange={(e) => change(i, { name: e.target.value })}
                  maxLength={60}
                />
                {it.assumption && <small>הנחה: {it.assumption}</small>}
              </div>
              <div className="ai-review__amount">
                <label htmlFor={`${id}-a${i}`} className="visually-hidden">
                  כמות של {r.name}
                </label>
                <select
                  id={`${id}-a${i}`}
                  value={r.amount}
                  onChange={(e) => change(i, { amount: Number(e.target.value) })}
                >
                  {AMOUNTS.map((a) => (
                    <option key={a} value={a}>
                      {AMOUNT_LABEL[a]}
                    </option>
                  ))}
                </select>
                <b>{formatNumber(it.nutrients.kcal * r.amount)} קל׳</b>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="ai-review__total">
        סה״כ: <b data-testid="ai-total">{formatNumber(total)}</b> קלוריות
      </p>
      <div className="ai-review__actions">
        <button type="button" className="primary" onClick={save} disabled={!kept}>
          שמירה ביומן ({kept})
        </button>
        <button type="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
      <p className="note">אלה הערכות של AI, לא מדידה. הכמות שכתבת קובעת.</p>
    </section>
  );
}
