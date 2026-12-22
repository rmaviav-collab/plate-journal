import { useMemo, useState, type ReactNode } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { HealthDisclaimer } from '../components/HealthDisclaimer';
import { ThemeToggle } from '../components/ThemeToggle';
import { ProfileSection } from '../features/profile/ProfileSection';
import { ProgressSection } from '../features/progress/ProgressSection';
import { SettingsSection } from '../features/settings/SettingsSection';
import { GoalBar } from '../features/today/GoalBar';
import { TodayPage } from '../features/today/TodayPage';
import { WaterBottle } from '../features/today/WaterBottle';
import { JournalProvider } from '../state/JournalProvider';
import { useJournal } from '../state/useJournal';
import { LocalRepository } from '../store/localRepository';
import type { Repository } from '../store/repository';
import { SessionContext, type Session } from './session';

function Screens() {
  const { ready, profile } = useJournal();
  if (!ready)
    return (
      <p className="band wrap" aria-busy="true">
        טוען…
      </p>
    );
  // Until there is a profile, the details form comes first.
  if (!profile) return <ProfileSection welcome />;
  return (
    <>
      <TodayPage />
      <ProgressSection />
      <ProfileSection />
      <SettingsSection />
    </>
  );
}

function Notice({ text }: { text: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="wrap app-notice" role="status">
      <span>{text}</span>
      <button type="button" onClick={() => setOpen(false)} aria-label="סגירת ההודעה">
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/** The page frame without a journal (loading and sign-in screens). */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        דילוג לתוכן
      </a>
      <header className="app-header band">
        <div className="wrap app-header__row">
          <h1>יומן הצלחת</h1>
          <ThemeToggle />
        </div>
      </header>
      <ConnectionBanner />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <HealthDisclaimer />
    </>
  );
}

interface Props {
  repository?: Repository;
  session?: Session;
  /** A one-time message shown at the top (e.g. the journal moved into the account). */
  notice?: string;
}

export function App({ repository, session, notice }: Props) {
  const repo = useMemo(() => repository ?? new LocalRepository(), [repository]);
  return (
    <SessionContext.Provider value={session ?? null}>
      <JournalProvider repository={repo}>
        <a className="skip-link" href="#main">
          דילוג לתוכן
        </a>
        <AppHeader />
        <ConnectionBanner />
        <GoalBar />
        <main id="main" tabIndex={-1}>
          {notice && <Notice text={notice} />}
          <Screens />
        </main>
        <WaterBottle />
        <HealthDisclaimer />
      </JournalProvider>
    </SessionContext.Provider>
  );
}
