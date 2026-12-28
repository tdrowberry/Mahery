import type { EnemyMove, StatusId } from '../data/types';
import type { Rng } from './rng';
import {
  aliveEnemies, alivePartyIds, armorOf, effectiveAttributes, getStatus, hasStatus, interceptor, previewHit,
  type BattleState, type Intent, type Unit, type UnitId,
} from './combat';
import { scaledValue } from './formulas';

// How enemies decide. Each picks its next move right after its last one, so the choice sits in
// plain sight for the player to answer. Bosses follow a rhythm; everyone else weighs what is
// useful right now, and never does the same thing three times running.

/** Damage of a move against one target, before luck. */
export function moveDamage(s: BattleState, u: Unit, move: EnemyMove, targetId: UnitId, heavy = false): { each: number; hits: number } {
  const attrs = effectiveAttributes(u);
  const area = move.target === 'allEnemies';
  let each = 0, hits = 1;
  const t = area ? s.units[targetId] : interceptor(s, s.units[targetId]);
  for (const e of move.effects) {
    if (e.kind !== 'damage') continue;
    let mult = e.multiplier;
    const st = e.bonusVsStatus && getStatus(t, e.bonusVsStatus.status);
    if (st) mult *= 1 + e.bonusVsStatus!.multiplier * (st.stacks ?? 1);
    if (e.execute && t.health / t.maxHealth < e.execute.belowPct) mult *= 1 + e.execute.bonus;
    each += previewHit(s, targetId, scaledValue(attrs, e.scaling, mult), { heavy, area });
    hits = e.hits ?? 1;
  }
  return { each, hits };
}

function targetsFor(s: BattleState, move: EnemyMove): UnitId[] {
  return alivePartyIds(s).filter((id) => {
    const u = s.units[id];
    if (move.ai?.targetLacksStatus && hasStatus(u, move.ai.targetLacksStatus)) return false;
    if (move.ai?.targetHasStatus && !hasStatus(u, move.ai.targetHasStatus)) return false;
    return true;
  });
}

function usable(s: BattleState, u: Unit, m: EnemyMove): boolean {
  if ((u.cooldowns[m.id] ?? 0) > 0) return false;
  const ai = m.ai;
  const friends = aliveEnemies(s).filter((e) => e.id !== u.id);
  if (m.target === 'ally' && friends.length === 0) return false;
  if (m.target === 'enemy' && targetsFor(s, m).length === 0) return false;
  if (!ai) return true;
  if (ai.oncePerBattle && u.usedOnce[m.id]) return false;
  if (ai.healthBelowPct !== undefined && u.health / u.maxHealth >= ai.healthBelowPct) return false;
  if (ai.allyHealthBelowPct !== undefined && !friends.some((e) => e.health / e.maxHealth < ai.allyHealthBelowPct!)) return false;
  if (ai.hasAllies && friends.length === 0) return false;
  if (ai.fewerThanAllies !== undefined && friends.length >= ai.fewerThanAllies) return false;
  if (ai.selfLacksStatus && hasStatus(u, ai.selfLacksStatus)) return false;
  return true;
}

const HURTS: StatusId[] = ['poison', 'bleed', 'speedDown', 'marked', 'rot'];

function pickTarget(s: BattleState, u: Unit, m: EnemyMove, rng: Rng): UnitId | undefined {
  if (m.target === 'self') return u.id;
  if (m.target === 'allEnemies' || m.target === 'allAllies') return undefined;
  if (m.target === 'ally') {
    return aliveEnemies(s).filter((e) => e.id !== u.id).sort((a, b) => a.health / a.maxHealth - b.health / b.maxHealth)[0]?.id;
  }
  const ids = targetsFor(s, m);
  if (ids.length < 2) return ids[0];
  // Lean towards whoever this move does most to, and whoever is closest to falling.
  const score = (id: UnitId) => {
    const t = s.units[id];
    const d = moveDamage(s, u, m, id);
    const total = d.each * d.hits;
    let v = 1 + total / Math.max(1, t.health) + (1 - t.health / t.maxHealth) * 0.6;
    if (total >= t.health) v += 4;
    if (HURTS.some((x) => hasStatus(t, x))) v += 0.35;
    if (id === 'mahery') v += 0.25;
    return v * v;
  };
  const a = score(ids[0]), b = score(ids[1]);
  return rng.chance(a / (a + b)) ? ids[0] : ids[1];
}

export function chooseIntent(s: BattleState, u: Unit, rng: Rng): Intent | null {
  const moves = u.moves ?? [];
  const open = moves.filter((m) => usable(s, u, m));
  if (open.length === 0) return null;
  const go = (m: EnemyMove): Intent => ({ moveId: m.id, targetId: pickTarget(s, u, m, rng) });

  const urgent = open.find((m) => m.ai?.priority);
  if (urgent) return go(urgent);

  if (u.pattern?.length) {
    for (let i = 0; i < u.pattern.length; i++) {
      const id = u.pattern[(u.patternAt + i) % u.pattern.length];
      const m = open.find((x) => x.id === id);
      if (m) { u.patternAt = (u.patternAt + i + 1) % u.pattern.length; return go(m); }
    }
  }

  const weigh = (m: EnemyMove) => {
    let w = m.weight;
    if (u.lastMoves[0] === m.id) w *= u.lastMoves[1] === m.id ? 0 : 0.45;
    if (m.target === 'enemy') {
      const best = Math.max(...targetsFor(s, m).map((id) => { const d = moveDamage(s, u, m, id); return (d.each * d.hits) / Math.max(1, s.units[id].health); }));
      if (best >= 1) w *= 5;
    }
    // No point raising a wall that is already up.
    if (m.effects.some((e) => e.kind === 'status' && e.target === 'self' && hasStatus(u, e.status))) w *= 0.2;
    return w;
  };
  const weights = open.map(weigh);
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return go(open[0]);
  let roll = rng.next() * total;
  for (let i = 0; i < open.length; i++) { roll -= weights[i]; if (roll < 0) return go(open[i]); }
  return go(open[open.length - 1]);
}

export type IntentKind = 'attack' | 'heavy' | 'windup' | 'curse' | 'heal' | 'guard' | 'buff' | 'summon' | 'staggered' | 'unsure';

export interface IntentView {
  kind: IntentKind;
  name: string;
  summary: string;
  targetId?: UnitId;
  all?: boolean;
  /** damage of each hit, after the target's current defences */
  damage?: number;
  hits?: number;
  /** the blow being prepared this turn, so the player can plan a turn ahead */
  lethal?: boolean;
}

/** What to show over an enemy's head. Recomputed from the live state, so weakening it, bracing or
 * stepping in front changes the number straight away. */
export function viewIntent(s: BattleState, u: Unit, targetId: UnitId | undefined): IntentView {
  if (hasStatus(u, 'staggered')) return { kind: 'staggered', name: 'Staggered', summary: 'Loses its next turn and takes 50% more damage until then.' };
  const m = u.intent && u.moves?.find((x) => x.id === u.intent!.moveId);
  if (!m) return { kind: 'unsure', name: 'Hesitating', summary: 'Has not decided what to do.' };
  const all = m.target === 'allEnemies';
  const base = { name: m.name, summary: m.summary, targetId: m.target === 'enemy' || m.target === 'ally' ? targetId : undefined, all };
  const has = (k: string) => m.effects.some((e) => e.kind === k);
  if (has('damage')) {
    const heavy = !!m.windup;
    const on = all ? alivePartyIds(s)[0] : targetId;
    const d = on ? moveDamage(s, u, m, on, heavy) : { each: 0, hits: 1 };
    const hurt = on && (all ? s.units[on] : interceptor(s, s.units[on]));
    const lethal = !!hurt && d.each * d.hits >= hurt.health + (getStatus(hurt, 'guard')?.magnitude ?? 0);
    return { ...base, kind: m.windup ? (u.intent!.release ? 'heavy' : 'windup') : 'attack', damage: d.each, hits: d.hits, lethal };
  }
  if (has('summon')) return { ...base, kind: 'summon' };
  if (has('heal') || m.effects.some((e) => e.kind === 'status' && e.status === 'regen')) return { ...base, kind: 'heal' };
  if (has('shield') || m.effects.some((e) => e.kind === 'status' && (e.status === 'protect' || e.status === 'armor' || e.status === 'blur'))) return { ...base, kind: 'guard' };
  if (m.target === 'self' || m.target === 'ally' || m.target === 'allAllies') return { ...base, kind: 'buff' };
  return { ...base, kind: 'curse' };
}

export { armorOf };
