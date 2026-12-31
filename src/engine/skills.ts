import type { ActiveSkill, AnimalDef, CompanionKind, RankDef, SharedKind, SkillDef } from '../data/types';
import { SHARED_KINDS, SHARED_SKILLS } from '../data/sharedSkills';
import { COMPANION_KINDS, COMPANION_LEARNS, companionMove, companionRankAt, talentOf } from '../data/companionSkills';
import { OWN_ABILITIES } from '../data/ownAbilities';
import { describe } from './describe';
import { MAX_RANK } from '../data/progression';

export const sharedSkillId = (animalId: string, kind: SharedKind) => `${animalId}.${kind}`;
export const companionSkillId = (animalId: string, kind: CompanionKind) => `${animalId}.companion.${kind}`;

const fillAnimal = (skillId: string, animalId: string) => skillId.replace('{animal}', animalId);

/** The shared ability, or this animal's own version of it. */
function inItsHands(animal: AnimalDef, kind: SharedKind): Pick<SkillDef, 'ranks' | 'ownTouch' | 'target' | 'anim'> {
  const { ranks, target: usual, anim } = SHARED_SKILLS[kind];
  const own = OWN_ABILITIES[animal.id].find((o) => o.kind === kind);
  if (!own) return { ranks, target: usual, anim };
  const target = own.target ?? usual;
  return {
    ownTouch: own.text, target, anim: own.anim ?? anim,
    ranks: ranks.map((shared, r) => {
      const effects = own.make(shared.effects, r as 0 | 1 | 2), free = own.free ?? shared.free;
      return { effects, free, impact: own.impact ?? shared.impact, spiritCost: own.cost ?? shared.spiritCost, cooldown: own.cooldown ?? shared.cooldown, summary: describe(effects, target, { free }) };
    }),
  };
}

/** Build the animal's 18 abilities: 17 shared (template + flavor) and 1 unique. */
export function getAnimalSkills(animal: AnimalDef): SkillDef[] {
  const shared = SHARED_KINDS.map<SkillDef>((kind) => {
    const t = SHARED_SKILLS[kind];
    const flavor = animal.sharedSkillFlavor[kind];
    return {
      id: sharedSkillId(animal.id, kind),
      name: flavor.name,
      flavor: flavor.flavor,
      icon: t.icon,
      kind: 'shared',
      sharedKind: kind,
      ...inItsHands(animal, kind),
      requires: t.requires?.map((r) => ({ ...r, skillId: fillAnimal(r.skillId, animal.id) })),
      minLevel: t.minLevel,
    };
  });
  return [...shared, animal.uniqueSkill];
}

export function findSkill(animal: AnimalDef, skillId: string): SkillDef | undefined {
  return getAnimalSkills(animal).find((s) => s.id === skillId);
}

/** The companion's seven moves, named for this animal and as strong as its talents make them. */
export function getCompanionSkills(animal: AnimalDef): SkillDef[] {
  return COMPANION_KINDS.map<SkillDef>((kind) => ({
    id: companionSkillId(animal.id, kind), ...animal.companionSkillFlavor[kind], ...companionMove(animal, kind),
    kind: 'companion', companionKind: kind, minLevel: COMPANION_LEARNS[kind],
  }));
}

export function resolveSkill(def: SkillDef, rank: number): ActiveSkill {
  const r = Math.min(def.maxRank ?? MAX_RANK, Math.max(1, rank));
  const rd: RankDef = def.ranks[r - 1];
  return {
    id: def.id,
    name: def.name,
    icon: def.icon,
    anim: def.anim,
    target: def.target,
    spiritCost: rd.spiritCost,
    cooldown: rd.cooldown,
    effects: rd.effects,
    summary: rd.summary,
    rank: r,
    impact: rd.impact,
    free: rd.free,
  };
}

export interface UnlockCheck {
  ok: boolean;
  reason?: string;
  nextRank: number;
}

/** Can the next rank of this skill be bought right now? */
export function checkUnlock(
  def: SkillDef,
  skillRanks: Record<string, number>,
  level: number,
  abilityPoints: number,
  rankCost: number,
  allSkills: SkillDef[],
): UnlockCheck {
  const current = skillRanks[def.id] ?? 0;
  const nextRank = current + 1;
  const maxRank = def.maxRank ?? MAX_RANK;
  if (current >= maxRank) return { ok: false, reason: 'Already at max rank.', nextRank: current };
  if (abilityPoints < rankCost) return { ok: false, reason: 'Not enough Ability Points.', nextRank };
  if (def.minLevel && level < def.minLevel) return { ok: false, reason: `Requires level ${def.minLevel}.`, nextRank };
  const nameOf = (id: string) => allSkills.find((s) => s.id === id)?.name ?? id;
  const satisfied = (req: { skillId: string; rank: number }) => (skillRanks[req.skillId] ?? 0) >= req.rank;
  if (def.requires) {
    const missing = def.requires.find((r) => !satisfied(r));
    if (def.requiresAny) {
      if (!def.requires.some(satisfied)) {
        const names = def.requires.map((r) => nameOf(r.skillId));
        return { ok: false, reason: `Finish any one path first: ${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}.`, nextRank };
      }
    } else if (missing) return { ok: false, reason: `Requires ${nameOf(missing.skillId)} rank ${missing.rank}.`, nextRank };
  }
  return { ok: true, nextRank };
}

/** Mahery's equipped skills, resolved at current rank. Null slots stay null. */
export function resolveActionBar(
  animal: AnimalDef,
  actionBar: (string | null)[],
  skillRanks: Record<string, number>,
): (ActiveSkill | null)[] {
  return actionBar.map((id) => {
    if (!id) return null;
    const def = findSkill(animal, id);
    const rank = skillRanks[id] ?? 0;
    if (!def || rank < 1) return null;
    return resolveSkill(def, rank);
  });
}

/** Everything the companion knows by this level, at the strength it has by then. */
export function resolveCompanionSkills(animal: AnimalDef, level: number): ActiveSkill[] {
  return getCompanionSkills(animal).filter((def) => level >= (def.minLevel ?? 1)).map((def) => ({ ...resolveSkill(def, companionRankAt(level)), talent: animal.companionTalents[talentOf(animal, def.companionKind!)] }));
}

export interface CompanionGrowth { learned: SkillDef[]; stronger: boolean }
/** What a companion gains between two of Mahery's levels. */
export function companionGrowth(animal: AnimalDef, from: number, to: number): CompanionGrowth {
  return {
    learned: getCompanionSkills(animal).filter((d) => (d.minLevel ?? 1) > from && (d.minLevel ?? 1) <= to),
    stronger: companionRankAt(to) > companionRankAt(from),
  };
}
