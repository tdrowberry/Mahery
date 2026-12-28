import type { ArtId } from '../data/types';
import { sheetId } from '../stage/fighter';
import { asset } from '../lib/asset';
import { paintStyle, type PaintId } from './Paint';

/** A fighter's face in a round frame. */
export function Portrait({ art, side, size = 44, className = '', paint }: { art: ArtId; side: 'player' | 'enemy'; size?: number; className?: string; paint?: PaintId }) {
  const id = sheetId(art);
  const natural = id.startsWith('enemy-') || id.startsWith('beast-') ? 'enemy' : 'player';
  return (
    <span className={`portrait ${side} ${className}`} style={{ width: size, height: size, ...paintStyle(paint) }}>
      <img src={asset(`/art/portraits/${id}.webp`)} alt="" draggable={false} style={natural !== side ? { transform: 'scaleX(-1)' } : undefined} />
    </span>
  );
}
