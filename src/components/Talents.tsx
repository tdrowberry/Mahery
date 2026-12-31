import { useState } from 'react';
import { COMPANION_KINDS, ROLES, TALENTS, talentOf } from '../data/companionSkills';
import type { AnimalDef } from '../data/types';
import { getAnimalSkills, getCompanionSkills } from '../engine/skills';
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

/** What Mahery can do with this animal that he cannot with any other: the signature and the four he does its way. */
export function OwnStrip({ animal }: { animal: AnimalDef }) {
  const mine = getAnimalSkills(animal).filter((k) => k.kind === 'unique' || k.ownTouch).sort((a, b) => Number(b.kind === 'unique') - Number(a.kind === 'unique'));
  const [at, setAt] = useState(0);
  const k = mine[at];
  return (
    <div className="companion-strip own-strip" data-testid="own-strip">
      <h3>Mahery, only with the {animal.name.toLowerCase()}</h3>
      <div className="strip-row">
        {mine.map((m, i) => <button key={m.id} className={i === at ? 'on' : ''} aria-label={m.name} aria-pressed={i === at} onClick={() => setAt(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAt(i); }}><AbilityIcon id={m.id} /></button>)}
      </div>
      <p><b>{k.name}</b> {k.ownTouch && <i>{k.ownTouch} </i>}{k.ranks[0].summary}</p>
      {/* a phone has no room to spare for tapping about: there all of it is simply written out */}
      <ul className="own-list">
        {mine.map((m) => <li key={m.id}><AbilityIcon id={m.id} /><span><b>{m.name}</b> {m.ownTouch ?? m.ranks[0].summary}</span></li>)}
      </ul>
    </div>
  );
}

export const roleOf = (animal: AnimalDef) => ROLES[animal.companionRole];
