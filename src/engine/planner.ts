import type { ActiveSkill, Stance } from '../data/types';
import type { Rng } from './rng';
import {
  advance, aliveEnemies, canBondStrike, checkSkillUsable, cloneBattle, getStatus, hasStatus, isAlive, isStaggered, needsTargetPick,
  negativeStatusWeight, playerBondStrike, playerUseSkill, playerWait, validTargets, type BattleState, type PartyId, type Unit, type UnitId,
} from './combat';

// Looks one exchange ahead: try each thing this fighter could do, let the enemies answer with the
// moves they have already announced, and keep whichever leaves the fight in the best shape.
// The companion uses this when it is left to its own judgement, and the balance tests use it to
// stand in for a player who is paying attention.

export interface PlannedAction { skill: ActiveSkill; targetId: UnitId }
export type Choice = { kind: 'skill'; skillId: string; targetId: UnitId } | { kind: 'bond'; targetId: UnitId } | { kind: 'wait' };

const LEAN: Record<Stance, { hurt: number; protect: number }> = {
  balanced: { hurt: 1, protect: 1 }, aggressive: { hurt: 1.7, protect: 0.45 }, support: { hurt: 0.5, protect: 1.9 },
};
/** How far a fighter left to itself strays from the best thing it could do. It is a partner, not a machine. */
const WHIM: Record<Stance, number> = { balanced: 28, aggressive: 40, support: 54 };

/** How strongly an animal is drawn to what it is good at. */
const NATURE = 4;

export function scoreState(s: BattleState, stance: Stance = 'balanced'): number {
  const w = LEAN[stance];
  if (s.phase === 'victory') return 10000 + s.units.mahery.health;
  if (s.phase === 'defeat') return -10000;
  const party = (u: Unit, worth: number) => {
    if (!isAlive(u)) return -worth * 1.1;
    const hp = Math.min(1.15, (u.health + (getStatus(u, 'guard')?.magnitude ?? 0) * 0.6) / u.maxHealth);
    // The last third of a health bar is worth far more than the first.
    let v = worth * (hp - 0.55 * Math.max(0, 0.45 - hp) * 2);
    v += (u.spirit / Math.max(1, u.maxSpirit)) * 9;
    v -= negativeStatusWeight(u) * 4 + (hasStatus(u, 'stun') ? 16 : 0);
    v += (getStatus(u, 'strengthUp') ? 9 : 0) + (getStatus(u, 'speedUp') ? 3 : 0) + (u.pending ? 14 : 0) + (getStatus(u, 'resolve') ? 8 : 0)
      + (getStatus(u, 'instinctUp') ? 3 : 0) + (getStatus(u, 'thorns')?.magnitude ?? 0) * 26 + (getStatus(u, 'frenzy')?.magnitude ?? 0) * 60 * (u.health < u.maxHealth ? 1 : 0.4);
    return v;
  };
  let v = w.protect * (party(s.units.mahery, 130) + party(s.units.companion, 80));
  for (const id of s.enemyIds) {
    const u = s.units[id];
    if (!isAlive(u)) { v += u.role === 'beast' ? 8 : 26; continue; }
    const worth = u.isBoss ? 320 : u.role === 'mender' || u.role === 'guardian' ? 95 : u.role === 'beast' ? 40 : 80;
    let t = worth * ((u.health + (getStatus(u, 'guard')?.magnitude ?? 0) * 0.8) / u.maxHealth) + 24;
    if (isStaggered(u)) t -= 24;
    else t -= (1 - u.footing / Math.max(1, u.maxFooting)) * 12;
    t -= (getStatus(u, 'weaken')?.magnitude ?? 0) * 34 + negativeStatusWeight(u) * 2;
    for (const d of ['poison', 'bleed'] as const) { const st = getStatus(u, d); if (st) t -= (st.magnitude * st.remainingTurns / u.maxHealth) * worth * 0.85; }
    if (u.charged) t += 16;
    t -= (getStatus(u, 'marked')?.magnitude ?? 0) * 60;
    // Anything it has wrapped itself in is worth tearing off.
    for (const [id, n] of [['strengthUp', 8], ['frenzy', 12], ['thorns', 9], ['undying', 6], ['regen', 8], ['speedUp', 3]] as const) if (hasStatus(u, id)) t += n;
    t += (getStatus(u, 'blur')?.magnitude ?? 0) * 11;
    // Pushing a boss into its next phase is progress, even though it hits back harder there.
    t -= u.phaseAt * 300;
    v -= w.hurt * t;
  }
  return v + s.bond * 0.14;
}

function options(s: BattleState, id: PartyId): { skill: ActiveSkill; targetId: UnitId }[] {
  const out: { skill: ActiveSkill; targetId: UnitId }[] = [];
  for (const skill of s.units[id].skills) {
    if (!skill || checkSkillUsable(s, id, skill)) continue;
    const targets = validTargets(s, id, skill.target, skill);
    for (const targetId of needsTargetPick(skill) ? targets : targets.slice(0, 1)) out.push({ skill, targetId });
  }
  return out;
}

/** Let the round play on, as announced, until it is someone's turn to decide again. */
function rollForward(s: BattleState): BattleState {
  let n = s;
  for (let i = 0; i < 8 && n.phase === 'enemyTurn'; i++) n = advance(n);
  return n;
}

function thinkingCopy(s: BattleState, id: PartyId, salt: number): BattleState {
  const c = cloneBattle(s);
  c.quiet = true;
  c.log = [];
  c.phase = 'playerTurn';
  c.currentActor = id;
  c.moved = false;
  // Different luck from the real fight: it may weigh the odds, not peek at the dice.
  c.rngState = (s.rngState * 31 + 977 * (salt + 1)) >>> 0;
  return c;
}

export function planTurn(s: BattleState, id: PartyId, stance: Stance = 'balanced', samples = 1, whim: (skill?: ActiveSkill) => number = () => 0): Choice {
  let best: Choice = { kind: 'wait' };
  let bestV = -Infinity;
  const consider = (c: Choice, run: (base: BattleState) => BattleState, skill?: ActiveSkill) => {
    let v = 0;
    for (let k = 0; k < samples; k++) {
      let n = run(thinkingCopy(s, id, k));
      // A free move still leaves the turn in hand; count that as worth something.
      const free = n.phase === 'playerTurn' && n.currentActor === id;
      if (free) n = playerWait(n);
      v += scoreState(rollForward(n), stance) + (free ? 9 : 0);
    }
    v = v / samples + whim(skill);
    if (v > bestV) { bestV = v; best = c; }
  };
  consider({ kind: 'wait' }, (b) => playerWait(b));
  for (const o of options(s, id)) consider({ kind: 'skill', skillId: o.skill.id, targetId: o.targetId }, (b) => playerUseSkill(b, o.skill.id, o.targetId), o.skill);
  if (!canBondStrike(s)) for (const e of aliveEnemies(s)) consider({ kind: 'bond', targetId: e.id }, (b) => playerBondStrike(b, e.id));
  return best;
}

const isAttack = (k?: ActiveSkill) => k?.target === 'enemy' || k?.target === 'allEnemies';

/** What a fighter does when the player has only told it how to lean. */
export function planAction(s: BattleState, id: PartyId, stance: Stance, rng: Rng): PlannedAction | null {
  const hurt = [s.units.mahery, s.units.companion].some((u) => isAlive(u) && u.health < u.maxHealth * 0.85);
  // It leans on its talents, but nobody licks a wound that is not there.
  const drawn = (k?: ActiveSkill) => (!hurt && k?.effects.some((e) => e.kind === 'heal') ? -16 : ((k?.talent ?? 3) - 3) * NATURE);
  const c = planTurn({ ...s, bond: 0 }, id, stance, 1, (k) => rng.next() * WHIM[stance] + (stance === 'aggressive' && isAttack(k) ? 32 : 0) + drawn(k));
  if (c.kind !== 'skill') return null;
  const skill = s.units[id].skills.find((k) => k?.id === c.skillId);
  return skill ? { skill, targetId: c.targetId } : null;
}
