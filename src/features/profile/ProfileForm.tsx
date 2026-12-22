import { useId, useState, type FormEvent } from 'react';
import { ACTIVITY, calcTargets, validateProfile } from '../../lib/targets';
import { formatNumber, g } from '../../lib/text';
import type { ActivityLevel, Goal, Profile, Sex } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import './ProfileForm.css';

interface Draft {
  sex: Sex;
  age: string;
  heightCm: string;
  weightKg: string;
  activity: ActivityLevel;
  goal: Goal;
}

const toDraft = (p: Profile | null): Draft => ({
  sex: p?.sex ?? 'female',
  age: p ? String(p.age) : '',
  heightCm: p ? String(p.heightCm) : '',
  weightKg: p ? String(p.weightKg) : '',
  activity: p?.activity ?? 'sedentary',
  goal: p?.goal ?? 'lose',
});

export function ProfileForm() {
  const { profile, saveProfile } = useJournal();
  const [draft, setDraft] = useState<Draft>(() => toDraft(profile));
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saved, setSaved] = useState('');
  const id = useId();
  const f = (name: keyof Draft) => `${id}-${name}`;

  // Keep the form in step when the profile changes elsewhere (e.g. the weight card).
  const [shown, setShown] = useState(profile);
  if (profile !== shown) {
    setShown(profile);
    setDraft(toDraft(profile));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const values = {
      age: Number(draft.age),
      heightCm: Number(draft.heightCm),
      weightKg: Number(draft.weightKg),
    };
    const errs = validateProfile(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setSaved('');
      document.getElementById(f(Object.keys(errs)[0] as keyof Draft))?.focus();
      return;
    }
    const p: Profile = { ...values, sex: draft.sex, activity: draft.activity, goal: draft.goal };
    void saveProfile(p);
    setSaved('נשמר. היעד היומי עודכן.');
  }

  const set = (k: keyof Draft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const targets = profile ? calcTargets(profile) : null;
  const sex = profile?.sex ?? draft.sex;

  function numberField(name: 'age' | 'heightCm' | 'weightKg', label: string, step = '1') {
    const err = errors[name];
    return (
      <div className="field">
        <label htmlFor={f(name)}>{label}</label>
        <input
          id={f(name)}
          type="number"
          inputMode={step === '1' ? 'numeric' : 'decimal'}
          step={step}
          value={draft[name]}
          onChange={set(name)}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${f(name)}-err` : undefined}
          required
        />
        {err && (
          <span className="field__error" id={`${f(name)}-err`}>
            {err}
          </span>
        )}
      </div>
    );
  }

  return (
    <form className="card profile-form" onSubmit={submit} noValidate>
      <div className="profile-grid">
        <div className="field">
          <label htmlFor={f('sex')}>מין</label>
          <select id={f('sex')} value={draft.sex} onChange={set('sex')}>
            <option value="female">אישה</option>
            <option value="male">גבר</option>
          </select>
        </div>
        {numberField('age', 'גיל')}
        {numberField('heightCm', 'גובה (ס״מ)')}
        {numberField('weightKg', 'משקל (ק״ג)', '0.1')}
        <div className="field">
          <label htmlFor={f('activity')}>פעילות גופנית</label>
          <select id={f('activity')} value={draft.activity} onChange={set('activity')}>
            {(Object.keys(ACTIVITY) as ActivityLevel[]).map((k) => (
              <option key={k} value={k}>
                {ACTIVITY[k].label} ({ACTIVITY[k].sessions})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={f('goal')}>מטרה</label>
          <select id={f('goal')} value={draft.goal} onChange={set('goal')}>
            <option value="lose">ירידה מתונה במשקל</option>
            <option value="maintain">שמירה על המשקל</option>
          </select>
        </div>
      </div>
      <div className="profile-form__actions">
        <button type="submit" className="primary">
          שמירה וחישוב
        </button>
        <span role="status" className="profile-form__saved">
          {saved}
        </span>
      </div>

      {targets && (
        <>
          {targets.weightLossBlocked && (
            <p className="profile-form__alert" role="note">
              לפי הגובה והמשקל, ירידה במשקל אינה מומלצת. היעד נקבע לשמירה על המשקל; כדאי להתייעץ עם
              רופא או דיאטנית.
            </p>
          )}
          {targets.floorApplied && (
            <p className="note">
              היעד הועלה כדי שלא יירד מתחת לקצב המנוחה של הגוף או למינימום הבטוח, גם אם המשמעות היא
              ירידה איטית יותר.
            </p>
          )}
          <dl className="profile-results">
            <div>
              <dt>קצב מנוחה</dt>
              <dd>{formatNumber(targets.bmr)}</dd>
            </div>
            <div>
              <dt>צריכה לשמירה</dt>
              <dd>{formatNumber(targets.tdee)}</dd>
            </div>
            <div>
              <dt>{g(sex, { f: 'היעד היומי שלך', m: 'היעד היומי שלך' })}</dt>
              <dd className="profile-results__target" data-testid="profile-target">
                {formatNumber(targets.target)}
              </dd>
            </div>
            <div>
              <dt>BMI</dt>
              <dd>{targets.bmi.toFixed(1)}</dd>
            </div>
          </dl>
        </>
      )}
      <p className="note">
        החישוב לפי נוסחת Mifflin–St Jeor. ירידה מתונה מורידה עד 500 קלוריות ביום, ולעולם לא מתחת
        לקצב המנוחה של הגוף או ל־1,200 (נשים) / 1,500 (גברים). קצב בריא הוא עד כחצי ק״ג בשבוע. זו
        הערכה כללית ולא ייעוץ רפואי; לתוכנית אישית כדאי להתייעץ עם דיאטנית.
      </p>
    </form>
  );
}
