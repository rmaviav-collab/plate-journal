import { badgeInfo, type BadgeInfo } from '../../lib/badges';
import { useJournal } from '../../state/useJournal';
import './Badges.css';

function Glyph({ glyph }: { glyph: string }) {
  const stroke = { stroke: '#fff', strokeWidth: 3, fill: 'none', strokeLinecap: 'round' as const };
  switch (glyph) {
    case 'check':
      return <path d="M16 25l6 6 11-13" {...stroke} strokeWidth={4} />;
    case 'leaf':
      return (
        <path d="M24 34c-7-4-9-12-4-17 3 3 4 7 4 17zm0 0c7-4 9-12 4-17-3 3-4 7-4 17z" fill="#fff" />
      );
    case 'wheat':
      return <path d="M24 12v24M18 18l6 4 6-4M18 26l6 4 6-4" {...stroke} />;
    case 'calendar':
      return (
        <>
          <rect x="14" y="15" width="20" height="18" rx="3" {...stroke} />
          <path d="M19 24l4 4 7-8" {...stroke} />
        </>
      );
    case 'drop':
      return <path d="M24 12c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16z" fill="#fff" />;
    case 'shoe':
      return (
        <path d="M13 30c0-6 2-12 5-14l4 6c4 2 9 3 12 5 2 1 2 4 0 4H15c-1 0-2-1-2-1z" fill="#fff" />
      );
    default:
      return (
        <text
          x="24"
          y="31"
          textAnchor="middle"
          fontSize={glyph.length > 2 ? 14 : 18}
          fill="#fff"
          fontFamily="Secular One"
          direction="ltr"
        >
          {glyph}
        </text>
      );
  }
}

function Badge({ badge, fresh }: { badge: BadgeInfo; fresh: boolean }) {
  return (
    <li className={`badge${fresh ? ' badge--fresh' : ''}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill={badge.color} />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke="#fff"
          strokeOpacity=".5"
          strokeWidth="2"
        />
        <Glyph glyph={badge.glyph} />
      </svg>
      {badge.title}
    </li>
  );
}

/** Only earned badges are shown, and the area appears only after the first one. */
export function Badges() {
  const { meta, freshBadges } = useJournal();
  const earned = meta.badges.map(badgeInfo).filter((b): b is BadgeInfo => !!b);
  if (!earned.length) return null;
  return (
    <section className="badges-block" aria-labelledby="badges-title">
      <h3 id="badges-title">התגים שלך</h3>
      <ul className="badges">
        {earned.map((b) => (
          <Badge key={b.id} badge={b} fresh={freshBadges.includes(b.id)} />
        ))}
      </ul>
    </section>
  );
}
