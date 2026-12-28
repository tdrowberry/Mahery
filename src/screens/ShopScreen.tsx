import { useState } from 'react';
import { useGame } from '../state/gameStore';
import { GEM_KIND_LABEL, shopInventory, shopPrice } from '../data/gems';
import type { GemKind } from '../data/types';
import { GemFace, gemEffect } from '../components/GemChip';
import { MenuStrip } from '../components/MenuStrip';
import { Scenery } from '../components/Scenery';
import { sfx } from '../lib/sfx';

const KINDS: (GemKind | 'all')[] = ['all', 'vitality', 'strength', 'instinct', 'speed', 'guard'];

/** Buy gems outright with Marks instead of waiting on a drop. Stock is capped by chapter, and
 * priced well above sell value, so an outgrown gem only ever pays for part of the next one. */
export function ShopScreen() {
  const save = useGame((s) => s.save);
  const buyGem = useGame((s) => s.buyGem);
  const [kind, setKind] = useState<GemKind | 'all'>('all');
  const [bought, setBought] = useState<string | null>(null);
  if (!save) return null;
  const marks = save.mahery.marks;
  const stock = shopInventory(save.story.chapter).filter((g) => kind === 'all' || g.kind === kind).sort((a, b) => b.level - a.level || a.kind.localeCompare(b.kind));

  return (
    <div className="page camp">
      <Scenery chapter={save.story.chapter} shade={0.72} />
      <div className="leaf store">
        <header className="leaf-head">
          <div><h1>The Trader</h1><p>Better stones arrive as the road goes on. He pays less than he charges.</p></div>
          <div className="purse"><b>{marks}</b> Marks</div>
        </header>
        <div className="chips" role="radiogroup" aria-label="Kind of gem" data-testid="shop-filter-kind">
          {KINDS.map((k) => <button key={k} role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k === 'all' ? 'Everything' : GEM_KIND_LABEL[k]}</button>)}
        </div>
        <div className="gem-grid">
          {stock.map((gem) => {
            const price = shopPrice(gem.level), can = marks >= price;
            return (
              <article key={gem.id} className={`gem-card gem-lv-${gem.level} ${bought === gem.id ? 'just' : ''}`} data-testid={`shop-${gem.id}`}>
                <GemFace gem={gem} size={54} />
                <div className="gem-words"><b>{gem.name}</b><span>{gemEffect(gem)}</span><i>{gem.flavor}</i></div>
                <button className="btn btn-primary" disabled={!can} title={can ? undefined : `${price - marks} more Marks needed`} data-testid={`buy-${gem.id}`}
                  onClick={() => { if (!buyGem(gem.id)) { sfx.coin(); setBought(gem.id); } }}>{price} Marks</button>
              </article>
            );
          })}
        </div>
      </div>
      <MenuStrip current="shop" />
    </div>
  );
}
