import { addDays } from '../lib/dates';
import { dayLabel } from '../lib/format';
import { streakLength } from '../lib/streak';
import { useJournal } from '../state/useJournal';
import { useSession } from '../app/session';
import { ThemeToggle } from './ThemeToggle';
import './AppHeader.css';

export function AppHeader() {
  const { today, date, setDate, meta } = useJournal();
  const streak = streakLength(meta.loggedDays, today);
  const isToday = date === today;
  const session = useSession();

  return (
    <header className="app-header band">
      <div className="wrap app-header__row">
        <h1>יומן הצלחת</h1>
        <span className="streak" title="ימים רצופים עם רישום">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z"
              fill="#ffd27a"
            />
          </svg>
          <span data-testid="streak">{streak}</span>&nbsp;{streak === 1 ? 'יום' : 'ימים'} ברצף
        </span>
        <nav className="date-nav" aria-label="מעבר בין ימים">
          <button type="button" onClick={() => setDate(addDays(date, -1))} aria-label="יום קודם">
            <span aria-hidden="true">→</span>
          </button>
          <span className="date-nav__label" aria-live="polite">
            {dayLabel(date, today)}
          </span>
          <button
            type="button"
            onClick={() => setDate(addDays(date, 1))}
            disabled={isToday}
            aria-label="יום הבא"
          >
            <span aria-hidden="true">←</span>
          </button>
          {!isToday && (
            <button type="button" onClick={() => setDate(today)}>
              להיום
            </button>
          )}
        </nav>
        <ThemeToggle />
        {session?.kind === 'guest' && (
          <button type="button" className="account-btn" onClick={session.signIn}>
            התחברות
          </button>
        )}
        {session?.kind === 'account' && (
          <button
            type="button"
            className="account-btn"
            onClick={session.signOut}
            aria-label={`יציאה מהחשבון ${session.label}`}
            title={session.label}
          >
            יציאה
          </button>
        )}
      </div>
    </header>
  );
}
