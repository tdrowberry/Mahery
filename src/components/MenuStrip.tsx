import { useState } from 'react';
import { useGame, type Screen } from '../state/gameStore';
import { useUiStore } from '../state/uiStore';
import { getAnimal, heroArtId } from '../data/animals';
import { xpToNextLevel } from '../data/progression';
import { Portrait } from './Portrait';

/** The bar along the bottom of camp: where to go on the left, how Mahery is doing on the right. */
export function MenuStrip({ current }: { current: Screen }) {
  const save = useGame((s) => s.save);
  const goTo = useGame((s) => s.goTo);
  const quitToTitle = useGame((s) => s.quitToTitle);
  const openSettings = useUiStore((s) => s.openSettings);
  const [confirmingQuit, setConfirmingQuit] = useState(false);
  if (!save) return null;
  const m = save.mahery, need = xpToNextLevel(m.level);
  const unspent = m.abilityPoints + m.attributePoints + save.companion.abilityPoints;
  const bag = save.inventory.items.length;
  const tab = (screen: Screen, label: string, testid: string, pip = 0) => (
    <button className={`nav-btn ${current === screen ? 'on' : ''}`} aria-current={current === screen ? 'page' : undefined} onClick={() => goTo(screen)} data-testid={testid}>
      {label}{pip > 0 && <i className="pip">{pip}</i>}
    </button>
  );
  return (
    <nav className="nav">
      <div className="nav-tabs">
        {tab('hub', 'The Road', 'ms-world')}
        {tab('skills', 'Abilities', 'ms-skills', unspent)}
        {tab('inventory', 'Necklace', 'ms-items', bag)}
        {tab('shop', 'Trader', 'ms-shop')}
        <button className="nav-btn minor" onClick={openSettings} data-testid="ms-settings">Settings</button>
        <button className="nav-btn minor" onClick={() => setConfirmingQuit(true)} data-testid="ms-quit">Quit</button>
      </div>
      <div className="nav-who">
        <span className="marks" title="Trade Marks"><b>{m.marks}</b> Marks</span>
        <div className="nav-level">
          <span>Level {m.level}</span>
          <div className="meter"><span style={{ width: `${(m.xp / need) * 100}%` }} /></div>
        </div>
        <Portrait art={heroArtId(save.animalId)} side="player" size={40} />
        <Portrait art={getAnimal(save.animalId).art} side="player" size={32} />
      </div>
      {confirmingQuit && (
        <div className="overlay" onClick={() => setConfirmingQuit(false)}>
          <div className="leaf dialog" role="dialog" aria-modal="true" aria-label="Save and quit" onClick={(e) => e.stopPropagation()}>
            <h2>Leave the road?</h2>
            <p>Your progress is saved.</p>
            <div className="row center">
              <button className="btn btn-primary" onClick={quitToTitle} data-testid="confirm-quit-btn">Quit to title</button>
              <button className="btn" onClick={() => setConfirmingQuit(false)}>Stay</button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
