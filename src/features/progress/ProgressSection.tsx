import { Badges } from './Badges';
import { WeekChart } from './WeekChart';
import { WeightCard } from './WeightCard';
import './ProgressSection.css';

export function ProgressSection() {
  return (
    <section className="band alt" aria-labelledby="progress-title">
      <div className="wrap">
        <h2 id="progress-title">ההתקדמות שלך</h2>
        <div className="progress-grid">
          <WeekChart />
          <WeightCard />
        </div>
        <Badges />
      </div>
    </section>
  );
}
