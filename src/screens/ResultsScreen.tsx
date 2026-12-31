import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../state/gameStore';
import { getAnimal } from '../data/animals';
import { getEncounter } from '../data/encounters';
import { getGem } from '../data/gems';
import { xpToNextLevel } from '../data/progression';
import { AbilityIcon } from '../components/AbilityIcon';
import { GemFace, gemEffect } from '../components/GemChip';
import { kit } from '../film/kit';
import { Reel, useTall } from '../film/Reel';
import { wonShot } from '../film/script/frames';
import { sfx } from '../lib/sfx';

const points = (n: number, kind: string) => `${n} ${kind} Point${n === 1 ? '' : 's'}`;

export function ResultsScreen() {
  const results = useGame((s) => s.results);
  const save = useGame((s) => s.save);
  const roaming = useGame((s) => s.roamingEncounter);
  const closeResults = useGame((s) => s.closeResults);
  const [filled, setFilled] = useState(false);
  const leveled = (results?.levelsGained ?? 0) > 0;
  useEffect(() => {
    const t = setTimeout(() => { setFilled(true); if (leveled) sfx.level(); else sfx.coin(); }, 350);
    return () => clearTimeout(t);
  }, [leveled]);
  const tall = useTall(), animalId = save?.animalId;
  const chapter = roaming?.chapter ?? (results ? getEncounter(results.encounterId).chapter : 1);
  const shots = useMemo(() => (animalId ? wonShot(kit(getAnimal(animalId)), chapter, tall) : null), [animalId, chapter, tall]);
  if (!results || !save || !shots) return null;
  const m = save.mahery, need = xpToNextLevel(m.level);
  return (
    <div className="page results">
      <Reel shots={shots} />
      <div className="leaf results-card">
        <small>Victory</small>
        <h1>{results.encounterName}</h1>
        <div className="xp">
          <div className="xp-line"><span>Level {m.level}</span><b>+{results.xp} XP</b></div>
          <div className="meter tall"><span style={{ width: filled ? `${(m.xp / need) * 100}%` : '0%' }} /></div>
          <span className="faint">{m.xp} of {need} to level {m.level + 1}</span>
        </div>
        {leveled && (
          <div className="level-up">
            <b>Level {results.newLevel}</b>
            <span>{points(results.abilityPointsGained, 'Ability')} and {points(results.attributePointsGained, 'Attribute')} to spend under Abilities.</span>
          </div>
        )}
        {(results.companion.learned.length > 0 || results.companion.stronger) && (
          <div className="companion-news">
            {results.companion.learned.map((k) => <div className="spoil" key={k.id}><AbilityIcon id={k.id} size={48} /><div><b>Your {getAnimal(save.animalId).name.toLowerCase()} learned {k.name}</b><i>{k.ranks[0].summary}</i></div></div>)}
            {results.companion.stronger && <p>Your {getAnimal(save.animalId).name.toLowerCase()}'s attacks, healing, buffs and debuffs grew stronger.</p>}
          </div>
        )}
        <div className="spoils">
          {results.marksGained > 0 && <div className="spoil"><span className="mark-coin" aria-hidden="true">M</span><div><b>{results.marksGained} Marks</b><i>To trade for gems</i></div></div>}
          {results.droppedItems.map((id, i) => {
            const gem = getGem(id);
            return <div className="spoil" key={i}><GemFace gem={gem} size={40} /><div><b className={`gem-lv-${gem.level}`}>{gem.name}</b><i>{gemEffect(gem)}</i></div></div>;
          })}
        </div>
        {results.chapterAdvanced && <p className="new-road">The chapter is won. A new road opens.</p>}
        <button className="btn btn-primary btn-big" onClick={closeResults} data-testid="results-continue" autoFocus>Continue</button>
      </div>
    </div>
  );
}
