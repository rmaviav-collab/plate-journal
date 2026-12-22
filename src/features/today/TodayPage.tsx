import { useJournal } from '../../state/useJournal';
import { SportCard } from '../sport/SportCard';
import { AddFoodPanel } from './AddFoodPanel';
import { DaySummaryCard } from './DaySummaryCard';
import { MealsList } from './MealsList';
import { NutrientsPanel } from './NutrientsPanel';
import { Plate } from './Plate';
import './TodayPage.css';

export function TodayPage() {
  const { day, targets } = useJournal();
  return (
    <>
      <section className="band" aria-label="הצלחת והרישום">
        <div className="wrap today-hero">
          <div className="today-hero__plate">
            <Plate items={day.items} target={targets?.target ?? null} />
          </div>
          <div className="today-hero__add">
            <AddFoodPanel />
          </div>
          <div className="today-hero__summary">
            <DaySummaryCard />
          </div>
        </div>
      </section>
      <NutrientsPanel />
      <MealsList />
      <SportCard />
    </>
  );
}
