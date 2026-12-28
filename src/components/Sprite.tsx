import type { CSSProperties } from 'react';
import type { ArtId } from '../data/types';
import { sheetId, sheetOf } from '../stage/fighter';
import { asset } from '../lib/asset';
import { paintStyle, type PaintId } from './Paint';

// Characters outside of battle. In a fight the stage draws them (src/stage); everywhere else they
// are a single picture that breathes.

/** `mahery` before the bond is an ordinary man, with a picture of his own. */
const PLAIN: Partial<Record<ArtId, string>> = { mahery: '/art/stills/man.webp' };

export function Still({ art, side = 'player', style, className = '', paint }: { art: ArtId; paint?: PaintId; side?: 'player' | 'enemy'; style?: CSSProperties; className?: string }) {
  const plain = PLAIN[art];
  const faces = plain ? 1 : sheetOf(art).facing;
  const flip = faces !== (side === 'player' ? 1 : -1);
  return <img className={`still ${className}`} src={asset(plain ?? `/art/stills/${sheetId(art)}.webp`)} alt="" draggable={false} style={{ ...style, ...paintStyle(paint), ...(flip ? { scale: '-1 1' } : {}) }} />;
}

export function Sprite({ art, color, size = 140, title, delay = 0, side = 'player' }: { art: ArtId; color?: string; size?: number; title?: string; delay?: number; side?: 'player' | 'enemy' }) {
  return (
    <div className="figure" role={title ? 'img' : undefined} aria-label={title} style={{ width: size, height: size, '--tone': color, '--delay': `${-delay * 1.7}s` } as CSSProperties}>
      <Still art={art} side={side} />
    </div>
  );
}
