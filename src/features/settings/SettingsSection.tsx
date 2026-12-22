import { useId, useState } from 'react';
import { useSession } from '../../app/session';
import { buildExport, exportFileName, toCsv } from '../../lib/exportData';
import { useJournal } from '../../state/useJournal';
import { authErrorMessage } from '../auth/authErrors';
import './SettingsSection.css';

const CONFIRM_WORD = 'מחיקה';

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export, delete, and the privacy page. */
export function SettingsSection() {
  const { profile, meta, loadAllDays } = useJournal();
  const session = useSession();
  const id = useId();
  const [exportMsg, setExportMsg] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [word, setWord] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function exportAs(kind: 'json' | 'csv') {
    setExportMsg('');
    try {
      const days = await loadAllDays();
      if (kind === 'json')
        download(
          exportFileName('json'),
          JSON.stringify(buildExport(profile, meta, days), null, 2),
          'application/json',
        );
      else download(exportFileName('csv'), toCsv(days), 'text/csv;charset=utf-8');
      setExportMsg('הקובץ ירד למכשיר.');
    } catch {
      setExportMsg('הייצוא לא הצליח. ייתכן שאין חיבור לאינטרנט; אפשר לנסות שוב.');
    }
  }

  const isAccount = session?.kind === 'account';
  const needsPassword = session?.kind === 'account' && session.provider === 'password';
  const canDelete = word.trim() === CONFIRM_WORD && (!needsPassword || password) && !busy;

  async function confirmDelete() {
    if (!session || !canDelete) return;
    setError('');
    if (session.kind === 'guest') return session.deleteData();
    if (!navigator.onLine) {
      setError('מחיקת חשבון דורשת חיבור לאינטרנט.');
      return;
    }
    setBusy(true);
    try {
      await session.deleteAccount(needsPassword ? password : undefined);
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  }

  return (
    <section className="band" id="settings" aria-labelledby={`${id}-title`}>
      <div className="wrap">
        <h2 id={`${id}-title`}>הגדרות ונתונים</h2>
        <div className="settings-grid">
          <div className="card">
            <h3>ייצוא היומן</h3>
            <p>כל הנתונים שלך, להורדה ולשמירה.</p>
            <div className="settings__row">
              <button type="button" onClick={() => void exportAs('json')}>
                הורדה כ־JSON (מלא)
              </button>
              <button type="button" onClick={() => void exportAs('csv')}>
                הורדה כ־CSV (לגיליון)
              </button>
            </div>
            <p className="note" role="status">
              {exportMsg}
            </p>
            <p className="note">
              <a href="/privacy">מה נשמר ואיפה: פרטיות ושימוש בנתונים</a>
            </p>
          </div>

          <div className="card settings__danger">
            <h3>{isAccount ? 'מחיקת החשבון' : 'מחיקת הנתונים מהמכשיר'}</h3>
            <p>
              {isAccount
                ? 'מוחקת את כל היומן מהשרת ואת החשבון עצמו, מיד ולתמיד. אי אפשר לשחזר.'
                : 'מוחקת את כל היומן מהמכשיר הזה. אי אפשר לשחזר.'}{' '}
              כדאי לייצא קודם.
            </p>
            {!deleting ? (
              <button type="button" className="settings__delete" onClick={() => setDeleting(true)}>
                {isAccount ? 'מחיקת החשבון…' : 'מחיקת הנתונים…'}
              </button>
            ) : (
              <div className="settings__confirm" role="group" aria-label="אישור מחיקה">
                <div className="field">
                  <label htmlFor={`${id}-word`}>לאישור, כתבו: {CONFIRM_WORD}</label>
                  <input
                    id={`${id}-word`}
                    value={word}
                    onChange={(e) => setWord(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                {needsPassword && (
                  <div className="field">
                    <label htmlFor={`${id}-pass`}>הסיסמה של החשבון</label>
                    <input
                      id={`${id}-pass`}
                      type="password"
                      dir="ltr"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                )}
                {isAccount && !needsPassword && (
                  <p className="note">ייפתח חלון של Google כדי לאשר שזה החשבון שלך.</p>
                )}
                <p role="alert" className="settings__error">
                  {error}
                </p>
                <div className="settings__row">
                  <button
                    type="button"
                    className="settings__delete"
                    disabled={!canDelete}
                    onClick={() => void confirmDelete()}
                  >
                    {busy ? 'מוחק…' : 'למחוק לתמיד'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleting(false);
                      setWord('');
                      setPassword('');
                      setError('');
                    }}
                  >
                    ביטול
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
