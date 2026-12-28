import { GEM_KIND_COLOR, GEM_KIND_ICON, GEM_KIND_LABEL } from '../data/gems';
import type { GemDef } from '../data/types';

export const gemEffect = (gem: GemDef) => (gem.kind === 'guard' ? `${Math.round(gem.bonus * 100)}% less damage taken` : `+${gem.bonus} ${GEM_KIND_LABEL[gem.kind]}`);

/** A gem as it looks in the hand, with what it does. */
export function GemFace({ gem, size = 44 }: { gem: GemDef; size?: number }) {
  return (
    <span className={`gem-face lv-${gem.level}`} style={{ width: size, height: size, ['--gem' as string]: GEM_KIND_COLOR[gem.kind] }}>
      <img src={GEM_KIND_ICON[gem.kind]} alt="" draggable={false} />
      <i>{gem.level}</i>
    </span>
  );
}
