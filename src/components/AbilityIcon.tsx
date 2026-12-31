import type { CSSProperties } from 'react';
import art from '../data/abilityArt.json';
import { asset } from '../lib/asset';

// Every ability has its own small painting. They are packed one sheet per animal or tribe
// (public/art/abilities, made by tools/art/ability-icons.mjs) and found here by ability id.

const COLS = art.cols;
const PLACE = new Map<string, { sheet: string; at: number; rows: number }>();
for (const [sheet, ids] of Object.entries(art.sheets)) ids.forEach((id, at) => PLACE.set(id, { sheet, at, rows: Math.ceil(ids.length / COLS) }));

export const BOND_ART = 'bondStrike';
export const hasAbilityArt = (id: string) => PLACE.has(id);

/** Fills the box it is given; pass `size` to fix it in pixels. */
export function AbilityIcon({ id, size, dim, className = '' }: { id: string; size?: number; dim?: boolean; className?: string }) {
  const p = PLACE.get(id);
  if (!p) return null;
  const col = p.at % COLS, row = Math.floor(p.at / COLS);
  const style: CSSProperties = {
    backgroundImage: `url("${asset(`/art/abilities/${p.sheet}.webp`)}")`,
    backgroundSize: `${COLS * 100}% ${p.rows * 100}%`,
    backgroundPosition: `${(col / (COLS - 1)) * 100}% ${p.rows > 1 ? (row / (p.rows - 1)) * 100 : 0}%`,
    ...(size ? { width: size, height: size } : null),
  };
  return <span className={`ability-art ${dim ? 'dim' : ''} ${className}`} style={style} aria-hidden="true" />;
}
