import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../state/gameStore';
import { ANIMAL_ORDER, getAnimal } from '../data/animals';
import type { AnimalId, Attributes, Difficulty } from '../data/types';
import { DifficultyPick } from '../components/DifficultyPick';
import { AbilityIcon } from '../components/AbilityIcon';
import { CompanionStrip, roleOf, TalentBars } from '../components/Talents';
import { Portrait } from '../components/Portrait';
import { Reel, useTall } from '../film/Reel';
import { kit } from '../film/kit';
import { BOND_ACTS, bondShot } from '../film/script/frames';
import { playCue, setBeds } from '../lib/score';

const STATS: [keyof Attributes, string][] = [['vitality', 'Vitality'], ['strength', 'Strength'], ['instinct', 'Instinct'], ['speed', 'Speed']];

/** The bond choice: something has followed Mahery into the grass, and the player says what. Until an animal is looked at there are only eyes; then its head, still in the dark. */
export function BondScreen() {
  const chooseBond = useGame((s) => s.chooseBond);
  const setDifficulty = useGame((s) => s.setDifficulty);
  const [picked, setPicked] = useState<AnimalId | null>(null), [seen, setSeen] = useState<AnimalId | null>(null);
  const [hard, setHard] = useState<Difficulty>('hunter');
  const tall = useTall();
  const animal = picked && getAnimal(picked), shown = seen ?? picked;
  const shots = useMemo(() => bondShot(shown && kit(getAnimal(shown)), tall), [shown, tall]);
  useEffect(() => { setBeds({ night: 0.6, wood: 0.4, wind: 0.25 }); return () => setBeds({}); }, []);

  return (
    <div className="bond-screen">
      <Reel shots={shots} acts={BOND_ACTS} />
      <header className="bond-head">
        <h1>What was following you?</h1>
        <p>Choose your animal. The bond is for life, and from tonight you are half of it.</p>
      </header>
      {animal && <div className="bond-detail" key={animal.id}>
        <h2>{animal.name}</h2>
        <p className="tagline">{animal.tagline}</p>
        <div className="bond-two">
        <div className="bond-stats"><h3>Mahery: <b>{animal.playstyle}</b></h3>
          {STATS.map(([k, label]) => {
            const n = animal.baseStatMods[k];
            return <div key={k}><span>{label}</span><i className="notches">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n + 3 ? 'on' : ''} />)}</i></div>;
          })}
        </div>
        <div className="bond-stats"><h3>Companion: <b>{roleOf(animal).name}</b></h3><TalentBars animal={animal} /></div>
        </div>
        <p className="role-text">{roleOf(animal).text}</p>
        <CompanionStrip animal={animal} />
        <div className="bond-skill">
          <AbilityIcon id={animal.uniqueSkill.id} size={54} />
          <div><small>Mahery's signature</small><b>{animal.uniqueSkill.name}</b><p>{animal.uniqueSkill.ranks[0].summary}</p></div>
        </div>
        <p className="nature">{animal.personality} {animal.physicalTraits}</p>
        <DifficultyPick value={hard} onPick={setHard} />
        <button className="btn btn-primary btn-big" onClick={() => { playCue('bond', 1); chooseBond(animal.id); setDifficulty(hard); }} data-testid="bond-confirm">Bond with the {animal.name}</button>
      </div>}
      <div className="bond-row" role="radiogroup" aria-label="Animals">
        {ANIMAL_ORDER.map((id) => {
          const a = getAnimal(id);
          return (
            <button key={id} role="radio" aria-checked={picked === id} className={picked === id ? 'on' : ''} onClick={() => { if (id !== picked) playCue(`call:${id}`, 0.6); setPicked(id); }}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSeen(id); }} onPointerLeave={() => setSeen(null)} data-testid={`bond-${id}`}>
              <Portrait art={a.art} side="player" size={56} />
              <b>{a.name}</b><span>{roleOf(a).name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
