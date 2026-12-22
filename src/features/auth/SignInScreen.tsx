import { useId, useState, type FormEvent } from 'react';
import { authErrorMessage } from './authErrors';
import './SignInScreen.css';

export interface AuthActions {
  signInWithGoogle(): Promise<void>;
  signInWithEmail(email: string, password: string): Promise<void>;
  signUpWithEmail(email: string, password: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
}

interface Props {
  actions: AuthActions;
  onGuest(): void;
}

type Mode = 'signIn' | 'signUp';

export function SignInScreen({ actions, onGuest }: Props) {
  const id = useId();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (mode === 'signUp' && password.length < 8) {
      setError('הסיסמה צריכה להיות באורך 8 תווים לפחות.');
      return;
    }
    void run(() =>
      mode === 'signIn'
        ? actions.signInWithEmail(email.trim(), password)
        : actions.signUpWithEmail(email.trim(), password),
    );
  }

  function forgot() {
    if (!email.trim()) {
      setError('כדי לאפס סיסמה, נא לכתוב קודם את כתובת המייל.');
      document.getElementById(`${id}-email`)?.focus();
      return;
    }
    void run(async () => {
      await actions.resetPassword(email.trim());
      setInfo('אם יש חשבון עם המייל הזה, נשלח אליו קישור לאיפוס הסיסמה.');
    });
  }

  return (
    <section className="band" aria-labelledby={`${id}-title`}>
      <div className="wrap signin">
        <div className="card signin__card">
          <h2 id={`${id}-title`}>כניסה ליומן הצלחת</h2>
          <p>
            יומן אוכל לירידה מתונה ובריאה במשקל. עם חשבון, היומן נשמר בענן ופתוח מכל מכשיר, וגם עובד
            בלי אינטרנט.
          </p>

          <button
            type="button"
            className="signin__google"
            onClick={() => void run(actions.signInWithGoogle)}
            disabled={busy}
          >
            <svg viewBox="0 0 48 48" aria-hidden="true" width="22" height="22">
              <path
                fill="#FFC107"
                d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
              />
              <path
                fill="#FF3D00"
                d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
              />
              <path
                fill="#4CAF50"
                d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
              />
              <path
                fill="#1976D2"
                d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"
              />
            </svg>
            המשך עם Google
          </button>

          <div className="signin__or" aria-hidden="true">
            או עם מייל
          </div>

          <form onSubmit={submit} noValidate>
            <div className="segmented" role="group" aria-label="סוג פעולה">
              <button
                type="button"
                aria-pressed={mode === 'signIn'}
                onClick={() => setMode('signIn')}
              >
                התחברות
              </button>
              <button
                type="button"
                aria-pressed={mode === 'signUp'}
                onClick={() => setMode('signUp')}
              >
                חשבון חדש
              </button>
            </div>
            <div className="field">
              <label htmlFor={`${id}-email`}>מייל</label>
              <input
                id={`${id}-email`}
                type="email"
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={`${id}-pass`}>
                סיסמה{mode === 'signUp' ? ' (8 תווים לפחות)' : ''}
              </label>
              <input
                id={`${id}-pass`}
                type="password"
                autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <p className="signin__error" role="alert">
              {error}
            </p>
            {info && (
              <p className="signin__info" role="status">
                {info}
              </p>
            )}
            <div className="signin__actions">
              <button type="submit" className="primary" disabled={busy}>
                {mode === 'signIn' ? 'התחברות' : 'יצירת חשבון'}
              </button>
              {mode === 'signIn' && (
                <button type="button" className="link-btn" onClick={forgot} disabled={busy}>
                  שכחתי סיסמה
                </button>
              )}
            </div>
          </form>

          <hr />
          <button type="button" className="link-btn" onClick={onGuest}>
            להמשיך בלי חשבון (שמירה במכשיר הזה בלבד)
          </button>
          <p className="note">
            בלי חשבון אין ניתוח AI, והנתונים לא עוברים למכשיר אחר. אפשר להתחבר בכל רגע, והיומן יעבור
            לחשבון.
          </p>
        </div>
      </div>
    </section>
  );
}
