import { useMemo } from 'react';
import { AppHeader } from '../components/AppHeader';
import { HealthDisclaimer } from '../components/HealthDisclaimer';
import { GoalBar } from '../features/today/GoalBar';
import { TodayPage } from '../features/today/TodayPage';
import { WaterBottle } from '../features/today/WaterBottle';
import { JournalProvider } from '../state/JournalProvider';
import { LocalRepository } from '../store/localRepository';
import type { Repository } from '../store/repository';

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
        <TodayPage />
      </main>
      <WaterBottle />
      <HealthDisclaimer />
    </JournalProvider>
  );
}
