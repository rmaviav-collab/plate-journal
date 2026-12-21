import { MEALS } from '../../lib/meals';
import { sumItems } from '../../lib/nutrients';
import { layoutPlate, PLATE, type Piece, type PieceKind } from '../../lib/plate';
import { formatNumber } from '../../lib/text';
import type { LoggedItem } from '../../lib/types';
import './Plate.css';

const PALETTE: Record<PieceKind, [string, string][]> = {
  produce: [
    ['#4f9a3f', '#7cc45f'],
    ['#d8402f', '#f07a5f'],
    ['#ef8a1c', '#f8b25a'],
    ['#6aa84f', '#a5d67e'],
  ],
  good: [
    ['#d9a45b', '#f0c98a'],
    ['#efe2bd', '#fbf4dc'],
    ['#c98b4f', '#e5b27c'],
  ],
  ok: [
    ['#c98b4f', '#e5b27c'],
    ['#e3c27a', '#f3dca5'],
    ['#b07a45', '#d6a36d'],
  ],
  treat: [
    ['#7a4326', '#a8653f'],
    ['#e0a030', '#f5c662'],
    ['#c2342f', '#e0675d'],
  ],
};

function PieceShape({ piece }: { piece: Piece }) {
  const { r, seed, kind } = piece;
  const colors = PALETTE[kind];
  const [dark, light] = colors[seed % colors.length] ?? colors[0]!;
  let body;
  if (kind === 'produce' && seed % 2 === 0)
    body = (
      <>
        <path
          d={`M${-r} 0C${-r * 0.6} ${-r * 1.05} ${r * 0.6} ${-r * 1.05} ${r} 0C${r * 0.6} ${r * 1.05} ${-r * 0.6} ${r * 1.05} ${-r} 0z`}
          fill={dark}
        />
        <path d={`M${-r * 0.8} 0H${r * 0.8}`} stroke={light} strokeWidth="1.5" />
      </>
    );
  else if (kind === 'treat' || kind === 'produce')
    body = (
      <>
        <circle r={r} fill={dark} />
        <circle r={r * 0.72} fill={light} opacity=".55" />
      </>
    );
  else
    body = (
      <>
        <ellipse rx={r * 1.15} ry={r * 0.8} fill={dark} />
        <ellipse rx={r * 0.85} ry={r * 0.55} fill={light} />
      </>
    );
  return (
    <g transform={`translate(${piece.x.toFixed(1)} ${piece.y.toFixed(1)})`}>
      <g className="piece" transform={`rotate(${seed % 180})`}>
        <ellipse cx="2" cy={r * 0.35 + 2} rx={r * 1.05} ry={r * 0.75} fill="#000" opacity=".12" />
        {body}
        <ellipse
          cx={-r * 0.35}
          cy={-r * 0.35}
          rx={r * 0.28}
          ry={r * 0.16}
          fill="#fff"
          opacity=".45"
        />
      </g>
      <title>{piece.name}</title>
    </g>
  );
}

/** A dinner plate that fills with food through the day. */
export function Plate({ items, target }: { items: readonly LoggedItem[]; target: number | null }) {
  const pieces = layoutPlate(items);
  // Each piece animates when it first appears (React keeps existing pieces mounted).
  const total = sumItems(items).kcal;
  const label = items.length
    ? `הצלחת של היום: ${items.length} פריטים, ${formatNumber(total)} קלוריות`
    : 'הצלחת עוד ריקה';

  return (
    <div className="plate-block">
      <div className="plate">
        <svg viewBox="0 0 300 230" role="img" aria-label={label}>
          <defs>
            <radialGradient id="rimG" cx="45%" cy="40%" r="65%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset=".8" stopColor="#eef0f2" />
              <stop offset="1" stopColor="#d9dde2" />
            </radialGradient>
            <radialGradient id="wellG" cx="50%" cy="45%" r="60%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#e9ecef" />
            </radialGradient>
            <filter id="plateShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity=".22" />
            </filter>
          </defs>
          <g fill="#b8bec6" aria-hidden="true">
            <rect x="24" y="30" width="7" height="160" rx="3.5" />
            <path d="M18 30h4v38h3V30h4v38h3V30h4v44a9 9 0 0 1-18 0z" />
            <rect x="270" y="96" width="7" height="104" rx="3.5" />
            <path d="M270 30c10 6 12 40 7 70h-7z" />
          </g>
          <circle
            cx={PLATE.cx}
            cy={PLATE.cy}
            r="104"
            fill="url(#rimG)"
            filter="url(#plateShadow)"
          />
          <circle
            cx={PLATE.cx}
            cy={PLATE.cy}
            r="78"
            fill="url(#wellG)"
            stroke="#d3d8de"
            strokeWidth="2"
          />
          <circle
            cx={PLATE.cx}
            cy={PLATE.cy}
            r="98"
            fill="none"
            stroke="#e4e7eb"
            strokeWidth="1.5"
          />
          <g>
            {pieces.map((p) => (
              <PieceShape key={p.id} piece={p} />
            ))}
          </g>
          {!items.length && (
            <text
              x="150"
              y="120"
              textAnchor="middle"
              fontSize="13"
              fill="#7d858e"
              fontFamily="Heebo"
            >
              הצלחת עוד ריקה
            </text>
          )}
        </svg>
      </div>
      <div className="plate-total">
        <span className="plate-total__big">{formatNumber(total)}</span>{' '}
        <span className="plate-total__sub">
          {target ? `מתוך ${formatNumber(target)} קלוריות` : 'קלוריות'}
        </span>
      </div>
      <ul className="plate-legend" aria-label="קלוריות לפי ארוחה">
        {MEALS.map((m) => (
          <li key={m.id}>
            <i style={{ background: m.color }} aria-hidden="true" />
            {m.label} {formatNumber(sumItems(items.filter((i) => i.meal === m.id)).kcal)}
          </li>
        ))}
      </ul>
    </div>
  );
}
