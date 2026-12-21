import { formatNumber } from '../../lib/text';
import { WATER_GOAL_L, WATER_MAX_L } from '../../lib/water';
import { useJournal } from '../../state/useJournal';
import './WaterBottle.css';

const BOTTLE = 'M20 4h16v12c0 4 12 8 12 20v82a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8V36c0-12 12-16 12-20z';

/** 2-liter bottle at the side of the screen; each press adds half a liter. */
export function WaterBottle() {
  const { day, changeWater } = useJournal();
  const liters = day.waterLiters;
  const top = 20;
  const bottom = 126;
  const h = (bottom - top) * (Math.min(liters, WATER_GOAL_L) / WATER_GOAL_L);
  const left = WATER_GOAL_L - liters;

  return (
    <aside className="water" aria-label="מעקב שתיית מים">
      <button
        type="button"
        className="water__bottle"
        onClick={() => changeWater(1)}
        disabled={liters >= WATER_MAX_L}
        aria-label={`הוספת חצי ליטר מים. עד עכשיו ${formatNumber(liters, 1)} ליטר`}
      >
        <svg viewBox="0 0 56 130" aria-hidden="true">
          <defs>
            <clipPath id="bottleClip">
              <path d={BOTTLE} />
            </clipPath>
          </defs>
          <path d={BOTTLE} fill="var(--plate)" />
          <g clipPath="url(#bottleClip)">
            <rect
              className="water__fill"
              x="0"
              y={bottom - h}
              width="56"
              height={h}
              fill="var(--blue)"
            />
            <rect x="12" y="40" width="5" height="76" rx="2.5" fill="#fff" opacity=".35" />
          </g>
          <g stroke="var(--line)" strokeWidth="1.5" strokeDasharray="3 3">
            <line x1="8" y1="104" x2="48" y2="104" />
            <line x1="8" y1="81" x2="48" y2="81" />
            <line x1="8" y1="58" x2="48" y2="58" />
          </g>
          <path d={BOTTLE} fill="none" stroke="var(--blue)" strokeWidth="2.5" />
          <rect x="18" y="0" width="20" height="8" rx="2" fill="var(--blue)" />
        </svg>
      </button>
      <div className="water__liters" data-testid="water">
        {formatNumber(liters, 1)} ל׳
      </div>
      <div className="water__hint">{left > 0 ? `עוד ${formatNumber(left, 1)}` : 'הגעת ליעד!'}</div>
      <button
        type="button"
        className="water__minus"
        onClick={() => changeWater(-1)}
        disabled={liters <= 0}
        aria-label="ביטול חצי ליטר"
      >
        <span aria-hidden="true">−</span>
      </button>
    </aside>
  );
}
