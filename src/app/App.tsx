import { useMemo } from 'react';
import { AppHeader } from '../components/AppHeader';
import { HealthDisclaimer } from '../components/HealthDisclaimer';
import { ProfileSection } from '../features/profile/ProfileSection';
import { ProgressSection } from '../features/progress/ProgressSection';
import { GoalBar } from '../features/today/GoalBar';
import { TodayPage } from '../features/today/TodayPage';
import { WaterBottle } from '../features/today/WaterBottle';
import { JournalProvider } from '../state/JournalProvider';
import { useJournal } from '../state/useJournal';
import { LocalRepository } from '../store/localRepository';
import type { Repository } from '../store/repository';

function Screens() {
  const { ready, profile } = useJournal();
  if (!ready)
    return (
      <p className="band" aria-busy="true">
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
    </>
  );
}

export function App({ repository }: { repository?: Repository }) {
  const repo = useMemo(() => repository ?? new LocalRepository(), [repository]);
  return (
    <JournalProvider repository={repo}>
      <a className="skip-link" href="#main">
        דילוג לתוכן
      </a>
      <AppHeader />
      <GoalBar />
      <main id="main" tabIndex={-1}>
        <Screens />
      </main>
      <WaterBottle />
      <HealthDisclaimer />
    </JournalProvider>
  );
}
