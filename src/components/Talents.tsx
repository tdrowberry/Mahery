import { useState } from 'react';
import { COMPANION_KINDS, ROLES, TALENTS, talentOf } from '../data/companionSkills';
import type { AnimalDef } from '../data/types';
import { getCompanionSkills } from '../engine/skills';
import { AbilityIcon } from './AbilityIcon';

/** What this animal is good at when it fights beside Mahery, 1 to 5 each. */
export function TalentBars({ animal }: { animal: AnimalDef }) {
  return (
    <div className="talents" aria-label={`${animal.name} as a companion`}>
      {TALENTS.map(({ id, name }) => {
        const n = animal.companionTalents[id];
        return <div key={id} className={`talent t-${id} ${n >= 4 ? 'best' : ''}`}><span>{name}</span><i className="notches" role="img" aria-label={`${n} of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</i></div>;
      })}
    </div>
  );
}

/** Its seven abilities in a row of pictures; press or point at one to read it. */
export function CompanionStrip({ animal }: { animal: AnimalDef }) {
  const moves = getCompanionSkills(animal);
  const [at, setAt] = useState(COMPANION_KINDS.indexOf('signature'));
  const k = moves[at], talent = talentOf(animal, COMPANION_KINDS[at]);
  return (
    <div className="companion-strip">
      <div className="strip-row">
        {moves.map((m, i) => <button key={m.id} className={i === at ? 'on' : ''} aria-label={m.name} aria-pressed={i === at} onClick={() => setAt(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAt(i); }}><AbilityIcon id={m.id} /></button>)}
      </div>
      <p><b>{k.name}</b> <em className={`move-kind t-${talent}`}>{TALENTS.find((t) => t.id === talent)!.name}</em> {k.ranks[0].summary}</p>
    </div>
  );
}

export const roleOf = (animal: AnimalDef) => ROLES[animal.companionRole];
