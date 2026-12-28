import type { ActiveSkill, AnimalId, Attributes, Difficulty, EnemyDef, EnemyMove, Stance } from '../../data/types';
import { getAnimal } from '../../data/animals';
import { advance, createBattle, isBattleOver, playerUseSkill, type BattleState, type PartyId } from '../combat';
import { getAnimalSkills, getCompanionSkills } from '../skills';

export const strike = (over: Partial<EnemyMove> = {}): EnemyMove => ({
  id: 'fang', name: 'Fang', target: 'enemy', spiritCost: 0, cooldown: 0, rank: 1, weight: 1, icon: 'slash', anim: 'strike', summary: '',
  effects: [{ kind: 'damage', scaling: 'strength', multiplier: 1 }], ...over,
});

/** A slow, sturdy target that never dodges. */
export const dummy = (over: Partial<EnemyDef> = {}): EnemyDef => ({
  id: 'dummy', name: 'Dummy', description: '', color: '#000', art: 'skulker', isBoss: false, health: 1000, footing: 10,
  attributes: { vitality: 10, strength: 10, instinct: 10, speed: 0 }, moves: [strike()], ...over,
});

interface Opts { animal?: AnimalId; enemies?: EnemyDef[]; attrs?: Partial<Attributes>; rank?: number; seed?: number; stance?: Stance; play?: PartyId; /** the companion only stands there */ solo?: boolean; difficulty?: Difficulty }

/** A fight with every skill known. Speed is kept at zero so nobody dodges and crits are rare. */
export function fight(o: Opts = {}): BattleState {
  const animal = getAnimal(o.animal ?? 'bear'), mine = getAnimalSkills(animal), theirs = getCompanionSkills(animal);
  const ranks = (list: { id: string; maxRank?: number }[]) => Object.fromEntries(list.map((k) => [k.id, Math.min(o.rank ?? 1, k.maxRank ?? 3)]));
  return createBattle({
    encounterId: 't', animal, seed: o.seed ?? 5, stance: o.stance, play: o.play, difficulty: o.difficulty, enemies: o.enemies ?? [dummy()],
    mahery: { attributes: { vitality: 20, strength: 20, instinct: 10, speed: 0, ...o.attrs }, skillRanks: ranks(mine), actionBar: mine.map((k) => k.id) },
    companion: { skillRanks: ranks(theirs), actionBar: o.solo ? [] : theirs.map((k) => k.id) },
  });
}

/** Let the fight run until it is this fighter's turn (or anyone's), or it ends. */
export function until(s: BattleState, who?: PartyId, onBeat?: (before: BattleState, after: BattleState) => void): BattleState {
  for (let i = 0; i < 200 && !isBattleOver(s); i++) {
    if (s.phase === 'playerTurn') {
      if (!who || s.currentActor === who) return s;
      s = { ...s, phase: 'enemyTurn' };
    }
    const next = advance(s);
    onBeat?.(s, next);
    s = next;
  }
  return s;
}

/** What a move of Mahery's does to someone on average, over many throws of the dice. */
export function typically(s: BattleState, skillId: string, target: string, runs = 160): number {
  let sum = 0;
  for (let i = 0; i < runs; i++) { const c: BattleState = { ...s, phase: 'playerTurn', currentActor: 'mahery', rngState: (i * 7919 + 13) >>> 0 }, after = playerUseSkill(c, skillId, target); sum += after.events.reduce((n, e) => n + (e.t === 'hit' && e.unit === target ? e.amount + e.absorbed : 0), 0); }
  return sum / runs;
}

/** The skill as this fighter has it equipped. */
export const skillOf = (s: BattleState, who: PartyId, id: string): ActiveSkill => s.units[who].skills.find((k) => k?.id === id)!;
/** No misses and no criticals, so numbers can be compared. */
export const flat = (s: BattleState) => { for (const u of Object.values(s.units)) { u.critChanceBonus = -1; u.evasionBonus = -1; } return s; };
export const lost = (a: BattleState, b: BattleState, id: string) => a.units[id].health - b.units[id].health;
