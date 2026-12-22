import { useId, useState } from 'react';
import { PROFILE_LIMITS, UNDERWEIGHT_BMI, bmiOf } from '../../lib/targets';
import { formatNumber } from '../../lib/text';
import { useJournal } from '../../state/useJournal';
import './WeightCard.css';

export function WeightCard() {
  const { profile, updateWeight } = useJournal();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState('');
  const inputId = useId();
  const { min, max } = PROFILE_LIMITS.weightKg;

  function save() {
    const kg = Number(value);
    if (!profile) return;
    if (!(kg >= min && kg <= max)) {
      setMessage(`נא להזין משקל בין ${min} ל־${max}`);
      return;
    }
    const old = profile.weightKg;
    const newBmi = bmiOf({ heightCm: profile.heightCm, weightKg: kg });
    void updateWeight(kg);
    setEditing(false);
    // Celebrate a drop, but never a drop into underweight.
    setMessage(
      kg < old && newBmi >= UNDERWEIGHT_BMI
        ? `ירידה של ${formatNumber(old - kg, 1)} ק״ג! ההתמדה שלך עובדת. היעד עודכן.`
        : 'המשקל עודכן, וגם יעד הקלוריות.',
    );
  }

  return (
    <div className="card">
      <h3>המשקל שלי</h3>
      <div className="weight-now">
        <b data-testid="weight-now">{profile ? formatNumber(profile.weightKg, 1) : '—'}</b>
        <span>ק״ג</span>
        {profile && !editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setValue(String(profile.weightKg));
              setMessage('');
            }}
          >
            שינוי משקל
          </button>
        )}
      </div>
      {editing && (
        <div className="weight-form">
          <label htmlFor={inputId} className="visually-hidden">
            משקל חדש בק״ג
          </label>
          <input
            id={inputId}
            type="number"
            step="0.1"
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the user just asked to edit
            autoFocus
          />
          <button type="button" className="primary" onClick={save}>
            שמירה
          </button>
          <button type="button" onClick={() => setEditing(false)}>
            ביטול
          </button>
        </div>
      )}
      <p className="weight-msg" role="status">
        {message}
      </p>
      <p className="note">
        שינוי המשקל מעדכן גם את יעד הקלוריות. מספיק להישקל פעם בשבוע, באותה שעה; המשקל משתנה מיום
        ליום וזה טבעי.
      </p>
    </div>
  );
}
