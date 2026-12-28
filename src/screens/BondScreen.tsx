import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../state/gameStore';
import { ANIMAL_ORDER, getAnimal } from '../data/animals';
import type { AnimalId, Attributes, Difficulty } from '../data/types';
import { DifficultyPick } from '../components/DifficultyPick';
import { Glyph } from '../components/Icon';
import { Portrait } from '../components/Portrait';
import { kit } from '../film/kit';
import { Reel, useTall } from '../film/Reel';
import { BOND_ACTS, bondShot } from '../film/script/frames';
import { playCue, setBeds } from '../lib/score';

const STATS: [keyof Attributes, string][] = [['vitality', 'Vitality'], ['strength', 'Strength'], ['instinct', 'Instinct'], ['speed', 'Speed']];

/** The bond choice: shown once, after Mahery wakes and before the animal speaks. */
export function BondScreen() {
  const chooseBond = useGame((s) => s.chooseBond);
  const setDifficulty = useGame((s) => s.setDifficulty);
  const [picked, setPicked] = useState<AnimalId>('bear');
  const [hard, setHard] = useState<Difficulty>('hunter');
  const tall = useTall();
  const animal = getAnimal(picked), u = animal.uniqueSkill;
  const shots = useMemo(() => bondShot(kit(getAnimal(picked)), tall), [picked, tall]);
  useEffect(() => { setBeds({ night: 0.6, wood: 0.4, wind: 0.25 }); return () => setBeds({}); }, []);

  return (
    <div className="bond-screen">
      <Reel shots={shots} acts={BOND_ACTS} />
      <header className="bond-head">
        <h1>What was following you?</h1>
        <p>Choose your animal. The bond is for life, and from tonight you are half of it.</p>
      </header>
      <div className="bond-detail" key={picked}>
        <h2>{animal.name}</h2>
        <p className="tagline">{animal.tagline}</p>
        <div className="bond-stats">
          {STATS.map(([k, label]) => {
            const n = animal.baseStatMods[k];
            return <div key={k}><span>{label}</span><i className="notches">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n + 3 ? 'on' : ''} />)}</i></div>;
          })}
        </div>
        <div className="bond-skill">
          <span className="disc"><Glyph icon={u.icon} /></span>
          <div><b>{u.name}</b><p>{u.ranks[0].summary}</p></div>
        </div>
        <p className="nature">{animal.personality} {animal.physicalTraits}</p>
        <DifficultyPick value={hard} onPick={setHard} />
        <button className="btn btn-primary btn-big" onClick={() => { playCue('bond', 1); chooseBond(picked); setDifficulty(hard); }} data-testid="bond-confirm">Bond with the {animal.name}</button>
      </div>
      <div className="bond-row" role="radiogroup" aria-label="Animals">
        {ANIMAL_ORDER.map((id) => {
          const a = getAnimal(id);
          return (
            <button key={id} role="radio" aria-checked={picked === id} className={picked === id ? 'on' : ''} onClick={() => setPicked(id)} data-testid={`bond-${id}`}>
              <Portrait art={a.art} side="player" size={56} />
              <b>{a.name}</b><span>{a.playstyle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
