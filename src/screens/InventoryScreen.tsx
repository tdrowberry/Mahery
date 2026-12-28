import { useGame } from '../state/gameStore';
import { GEM_KIND_COLOR, GEM_KIND_ICON, getGem } from '../data/gems';
import { GemFace, gemEffect } from '../components/GemChip';
import { MenuStrip } from '../components/MenuStrip';
import { Scenery } from '../components/Scenery';
import { asset } from '../lib/asset';

/** Where each of the 5 necklace slots actually sits on necklace-band.png (measured against the
 * reference photo showing the band with all 5 stones already set) and how far it's rotated off
 * upright - the band is drawn at a 3/4 angle, so each socket tilts a little more the further it
 * sits from the dead-center one, mirrored left/right. Left-to-right in this array matches slot
 * order left-to-right on the rendered band. */
const NECKLACE_SOCKETS: { xPct: number; yPct: number; rotateDeg: number }[] = [
  { xPct: 13.0, yPct: 59.2, rotateDeg: -18 },
  { xPct: 28.2, yPct: 72.8, rotateDeg: -8 },
  { xPct: 48.5, yPct: 77.9, rotateDeg: 0 },
  { xPct: 65.9, yPct: 73.8, rotateDeg: 8 },
  { xPct: 83.8, yPct: 61.4, rotateDeg: 18 },
];

export function InventoryScreen() {
  const save = useGame((s) => s.save);
  const equipGem = useGame((s) => s.equipGem);
  const unequipGem = useGame((s) => s.unequipGem);
  const sellItem = useGame((s) => s.sellItem);
  const goTo = useGame((s) => s.goTo);
  if (!save) return null;
  const necklace = save.inventory.necklace, full = necklace.every((id) => id);

  // the same gem twice shows once, with a count
  const counts = new Map<string, number>();
  for (const id of save.inventory.items) counts.set(id, (counts.get(id) ?? 0) + 1);
  const stacks = [...counts.entries()].sort(([a], [b]) => getGem(b).level - getGem(a).level);

  return (
    <div className="page camp">
      <Scenery chapter={save.story.chapter} shade={0.72} />
      <div className="gear">
        <section className="leaf">
          <header className="leaf-head"><div><h1>Necklace</h1><p>Five stones, always worn into a fight.</p></div></header>
          <div className="necklace-display">
            <img className="necklace-band" src={asset('/art/necklace-band.png')} alt="" />
            {necklace.map((id, i) => {
              const at = NECKLACE_SOCKETS[i], style = { left: `${at.xPct}%`, top: `${at.yPct}%` };
              if (!id) return <div key={i} className="gem-dot gem-dot-empty" style={style} />;
              const gem = getGem(id), glow = GEM_KIND_COLOR[gem.kind];
              return <img key={i} src={GEM_KIND_ICON[gem.kind]} alt="" className="gem-dot" title={gem.name}
                style={{ ...style, transform: `translate(-50%, -50%) rotate(${at.rotateDeg}deg)`, filter: `drop-shadow(0 0 3px ${glow}) drop-shadow(0 1px 1px rgba(0,0,0,0.6))` }} />;
            })}
          </div>
          <ul className="worn">
            {necklace.map((id, i) => {
              const gem = id ? getGem(id) : null;
              return (
                <li key={i} className={gem ? `gem-lv-${gem.level}` : 'bare'} data-testid={`necklace-slot-${i}`}>
                  {gem ? (
                    <><GemFace gem={gem} size={38} /><div className="gem-words"><b>{gem.name}</b><span>{gemEffect(gem)}</span></div><button className="btn btn-quiet" onClick={() => unequipGem(i)}>Take off</button></>
                  ) : <span className="faint">Empty socket</span>}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="leaf">
          <header className="leaf-head">
            <div><h1>Bag</h1><p>{full && stacks.length > 0 ? 'The necklace is full. Take a stone off to make room.' : 'Stones won on the road.'}</p></div>
            <div className="purse"><b>{save.mahery.marks}</b> Marks</div>
          </header>
          {stacks.length === 0 && <div className="nothing"><p>Nothing in the bag. Enemies sometimes drop gems, and the Trader sells them.</p><button className="btn" onClick={() => goTo('shop')}>See the Trader</button></div>}
          <div className="gem-grid">
            {stacks.map(([id, n]) => {
              const gem = getGem(id);
              return (
                <article key={id} className={`gem-card gem-lv-${gem.level}`} data-testid={`bag-${id}`}>
                  <GemFace gem={gem} size={54} />
                  <div className="gem-words"><b>{gem.name}{n > 1 && ` ×${n}`}</b><span>{gemEffect(gem)}</span><i>{gem.flavor}</i></div>
                  <div className="gem-do">
                    <button className="btn btn-primary" disabled={full} onClick={() => equipGem(id)} data-testid={`equip-${id}`}>Wear</button>
                    <button className="btn btn-quiet" onClick={() => sellItem(id)} data-testid={`sell-${id}`}>Sell for {gem.sellValue}</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
      <MenuStrip current="inventory" />
    </div>
  );
}
