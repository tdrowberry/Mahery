import type { ReactElement } from 'react';
import type { StatusId } from '../data/types';

// One small sign for each lasting effect. No two are alike, so a row of them can be read at a glance.

const SIGNS: Record<StatusId, ReactElement> = {
  guard: <path d="M20 5 L33 10 V20 C33 28 27 33 20 36 C13 33 7 28 7 20 V10 Z" />,
  strengthUp: <path d="M20 5 L33 18 H26 V34 H14 V18 H7 Z" />,
  instinctUp: <path d="M4 20 C10 9 30 9 36 20 C30 31 10 31 4 20 Z M20 15 a5 5 0 1 0 .1 0" />,
  speedUp: <path d="M6 9 L18 20 L6 31 M20 9 L32 20 L20 31" />,
  speedDown: <path d="M10 6 H30 M10 34 H30 M12 6 C12 16 28 24 28 34 M28 6 C28 16 12 24 12 34" />,
  poison: <><path d="M20 4 C13 14 9 20 9 26 a11 11 0 0 0 22 0 C31 20 27 14 20 4 Z" /><path d="M16 25 h.1 M24 25 h.1" strokeWidth="5" /></>,
  bleed: <><path d="M14 5 C9 12 6 17 6 21 a8 8 0 0 0 16 0 C22 17 19 12 14 5 Z" fill="currentColor" /><path d="M29 20 C26 25 24 28 24 30 a5 5 0 0 0 10 0 C34 28 32 25 29 20 Z" fill="currentColor" /></>,
  weaken: <path d="M20 35 L7 22 H14 V6 H26 V22 H33 Z" />,
  stun: <path d="M20 20 a3 3 0 1 1 3 3 a7 7 0 1 1 -10 -7 a11 11 0 1 1 1 16" />,
  airborne: <path d="M3 13 C10 8 16 12 20 20 C24 12 30 8 37 13 C30 14 26 19 20 30 C14 19 10 14 3 13 Z" />,
  resolve: <path d="M20 4 L34 20 L20 36 L6 20 Z M13 20 l5 6 9 -11" />,
  standTogether: <path d="M13 6 a4 4 0 1 0 .1 0 M27 6 a4 4 0 1 0 .1 0 M6 35 V25 a7 7 0 0 1 14 0 V35 M20 35 V25 a7 7 0 0 1 14 0 V35" />,
  charging: <path d="M20 4 V23" strokeWidth="6" />,
  staggered: <path d="M20 4 L24 14 L35 11 L28 20 L35 30 L24 27 L20 36 L16 27 L5 30 L12 20 L5 11 L16 14 Z" />,
  marked: <path d="M20 9 a11 11 0 1 0 .1 0 M20 3 V13 M20 27 V37 M3 20 H13 M27 20 H37" />,
  rot: <path d="M20 34 C9 26 5 19 7 13 C9 6 17 6 20 13 C23 6 31 6 33 13 C35 19 31 26 20 34 Z M6 35 L34 6" />,
  regen: <path d="M20 36 V16 M20 22 C10 22 6 16 6 8 C15 8 20 13 20 22 M20 27 C28 27 34 22 34 14 C26 14 20 19 20 27" />,
  blur: <path d="M24 6 a5 5 0 1 0 .1 0 M16 35 V27 a8 8 0 0 1 16 0 V35 M4 14 H13 M7 22 H12 M3 30 H11" />,
  protect: <path d="M23 5 L35 9 V19 C35 27 30 31 23 34 C16 31 11 27 11 19 V9 Z M5 12 V22 C5 28 8 32 12 35" />,
  armor: <path d="M11 6 L20 10 L29 6 L35 14 L30 18 V34 H10 V18 L5 14 Z M10 26 H30" />,
  brace: <path d="M8 35 V14 M8 14 L20 5 L32 14 V35 M4 35 H36 M8 24 L32 24" />,
  thorns: <path d="M20 12 a8 8 0 1 0 .1 0 M20 12 V3 M20 28 V37 M12 20 H3 M28 20 H37 M14 14 L8 8 M26 14 L32 8 M14 26 L8 32 M26 26 L32 32" />,
  frenzy: <path d="M5 10 H35 L31 17 L27 11 L23 21 L20 11 L17 21 L13 11 L9 17 Z M8 31 C14 26 26 26 32 31" />,
  undying: <path d="M20 17 V36 M11 24 H29 M20 17 C12 13 13 4 20 4 C27 4 28 13 20 17 Z" />,
};

export function StatusGlyph({ id }: { id: StatusId }) {
  return (
    <svg viewBox="0 0 40 40" className="glyph" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      {SIGNS[id]}{id === 'charging' && <path d="M20 33 h.1" strokeWidth="7" />}
    </svg>
  );
}
