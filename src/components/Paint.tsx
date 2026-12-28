import type { CSSProperties } from 'react';
import type { EnemyRole } from '../data/types';

// Fighters of one clan share a drawing, and what they are painted with says what they are for.
// The stage paints them in its shader; everywhere else the same colors go on through an SVG filter.

export type PaintId = EnemyRole | 'kin';
/** r, g, b, and how much of the paint shows */
const PAINT: Partial<Record<PaintId, [number, number, number, number]>> = {
  striker: [1.5, 0.86, 0.64, 0.4], poisoner: [0.82, 1.32, 0.66, 0.42], trapper: [1.08, 0.86, 1.5, 0.42], guardian: [1.28, 1.1, 0.74, 0.4],
  mender: [1.4, 1.38, 1.16, 0.55], thief: [0.7, 1.14, 1.42, 0.4], kin: [1.45, 0.72, 0.66, 0.42],
};

type Painted = { role?: EnemyRole; corrupted?: boolean };
export const paintId = (u: Painted): PaintId | undefined => (u.corrupted ? 'kin' : u.role);
export const paintOf = (u: Painted): [number, number, number, number] => PAINT[paintId(u) ?? 'boss'] ?? [1, 1, 1, 0];

export const paintStyle = (paint?: PaintId) => (paint && PAINT[paint] ? { '--paint': `url(#paint-${paint})` } : {}) as CSSProperties;

export function PaintDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      {(Object.keys(PAINT) as PaintId[]).map((id) => {
        const [r, g, b, a] = PAINT[id]!;
        // the shader's paint follows the light on the drawing; 1.35 is its average brightening
        const row = (tint: number, own: number) => [0.3, 0.59, 0.11].map((w, i) => w * tint * a * 1.35 + (i === own ? 1 - a : 0)).join(' ');
        return (
          <filter key={id} id={`paint-${id}`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
            <feColorMatrix values={`${row(r, 0)} 0 0  ${row(g, 1)} 0 0  ${row(b, 2)} 0 0  0 0 0 1 0`} />
          </filter>
        );
      })}
    </svg>
  );
}
