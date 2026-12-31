import type {
  ActiveSkill, AnimalDef, ArtId, Attributes, BossPhase, Difficulty, Effect, EnemyDef, EnemyMove, EnemyRole, Stance, StatusId, VoiceLines,
} from '../data/types';
import { COMPANION_RATIOS } from '../data/companion';
import { heroArtId } from '../data/animals';
import { getEnemy } from '../data/enemies';
import { createRng, type Rng } from './rng';
import {
  applyVariance, CRIT_MULTIPLIER, critChance, DAMAGE_VARIANCE, evasionChance, maxHealth, maxSpirit, round, scaledValue,
} from './formulas';
import { resolveActionBar, resolveCompanionSkills } from './skills';
import { chooseIntent } from './ai';
import { planAction } from './planner';
import type { BattleEvent } from './events';

// How a fight works
// -----------------
// Everyone acts once a round, fastest first. The player is ONE of the pair each round, Mahery or
// his companion. The other acts on its own, leaning the way its stance says, and does not always do
// the obvious thing. Changing who you are takes effect at once if neither has moved yet, and
// otherwise from the next round.
//
//  - INTENT. Every enemy decides its next move ahead of time, and the player can see what it is,
//    who it is for and roughly how heavy it is. Not the number.
//  - A RANGE, NOT A NUMBER. A hit lands within 20% of its usual strength either way. Shields,
//    armor, marks, weakness and strength then push it up or down, and nothing on screen adds that
//    up beforehand: the player reads the conditions and judges.
//  - SEEN IT. The same attack twice running from one fighter does a quarter less.
//  - FOOTING. Hits knock an enemy off balance by their Impact. At zero it is STAGGERED: whatever
//    it was preparing is cancelled, it loses its next turn, and it takes 50% more damage until
//    then. Breaking an enemy at the right moment is how hard fights are won.
//  - WIND-UPS. The heaviest attacks take a turn to prepare. Stagger the attacker to stop one, or
//    brace for it, or have the companion take it.
//  - SETUPS. Many moves pay off a status someone else applied, on both sides. Clearing Slow
//    before the spider bites matters as much as stacking Weaken before a Power Strike.
//  - TWO USES. Some moves can go to either of the pair, and Unmake can go to anyone: it strips an
//    enemy bare or washes a friend clean. The same bar plays differently in every fight.
//  - BOND. Fighting fills a shared gauge. Full, it buys one strike from both fighters at once.

export type UnitId = string;
export type Side = 'player' | 'enemy';
export type PartyId = 'mahery' | 'companion';

export interface StatusInstance {
  id: StatusId;
  remainingTurns: number;
  magnitude: number;
  extra?: number;
  sourceId: UnitId;
  /** applied during the owner's own side's turn: skip the first end-of-turn decrement */
  fresh: boolean;
  stacks?: number;
}

/** Eagle's Skyfall Dive: a strike waiting for the caster's next turn. */
export interface PendingStrike { name: string; targetId: UnitId; multiplier: number; ignoreGuardPct: number }

/** What an enemy is going to do on its next turn. */
export interface Intent { moveId: string; targetId?: UnitId; /** the wound-up blow itself, landing next turn */ release?: boolean }

export interface Unit {
  id: UnitId;
  defId?: string;
  name: string;
  side: Side;
  kind: 'mahery' | 'companion' | 'enemy';
  color: string;
  art: ArtId;
  /** where it stands on the field, 0 first; freed when it falls */
  slot: number;
  scale: number;
  attributes: Attributes;
  maxHealth: number;
  health: number;
  maxSpirit: number;
  spirit: number;
  evasionBonus: number;
  armor: number;
  damageReductionPct?: number;
  critChanceBonus?: number;
  spiritRegenBonus?: number;
  /** Bleed and Poison this fighter causes do this much more */
  woundBonusPct?: number;
  /** share of its own Health it gets back when an enemy falls */
  killHealPct?: number;
  statuses: StatusInstance[];
  cooldowns: Record<string, number>;
  usedOnce: Record<string, boolean>;
  /** action bar for party members (null = empty slot) */
  skills: (ActiveSkill | null)[];
  isBoss: boolean;
  corrupted?: boolean;
  pending?: PendingStrike;
  // enemies only
  moves?: EnemyMove[];
  role?: EnemyRole;
  footing: number;
  maxFooting: number;
  intent?: Intent;
  charged?: { moveId: string; targetId?: UnitId };
  pattern?: string[];
  patternAt: number;
  phases?: BossPhase[];
  phaseAt: number;
  lastMoves: string[];
  /** this fighter is repeating the attack it made last turn, and they see it coming */
  stale?: boolean;
}

export type LogKind = 'info' | 'damage' | 'heal' | 'status' | 'system' | 'voice';
export interface LogEntry { seq: number; text: string; kind: LogKind }
export type Phase = 'playerTurn' | 'enemyTurn' | 'victory' | 'defeat';

export interface BattleState {
  encounterId: string;
  units: Record<UnitId, Unit>;
  enemyIds: UnitId[];
  queue: string[];
  round: number;
  phase: Phase;
  /** who the player is this round */
  activeId: PartyId;
  /** who the player will be from the next round on */
  nextId: PartyId;
  /** the player has done something this turn, so it is too late to change places */
  moved: boolean;
  /** how the fighter the player is not playing should lean */
  allyStance: Stance;
  currentActor: string | null;
  /** 0-100: at 100 both fighters can strike as one */
  bond: number;
  difficulty: Difficulty;
  /** what happened in the beat that produced this state, for the stage to play back */
  events: BattleEvent[];
  /** goes up by one for every beat, so the UI can tell one beat from the next */
  beat: number;
  log: LogEntry[];
  seq: number;
  rngState: number;
  voice: VoiceLines | null;
  animalName: string;
  flags: Record<string, boolean>;
  lastError: string | null;
  banner: string | null;
  /** set on the copies the planner thinks with: no log, no events */
  quiet?: boolean;
}

export const SPIRIT_REGEN_PER_TURN = 3;
export const STAGGER_BONUS = 0.5;
export const BOND_FULL = 100;
export const BOND_STRIKE_MULTIPLIER = 2.2;
export const BRACE_IMPACT = 3;
export const BRACE_REDUCTION = 0.3;
export const PROTECT_REDUCTION = 0.25;
export const SEEN_IT = 0.75;
export const MAX_ENEMIES = 4;
export const NEGATIVE_STATUSES: StatusId[] = ['poison', 'bleed', 'weaken', 'speedDown', 'stun', 'marked', 'rot'];
const BUFFS: StatusId[] = ['guard', 'strengthUp', 'instinctUp', 'speedUp', 'regen', 'blur', 'protect', 'armor', 'resolve', 'brace', 'thorns', 'frenzy', 'undying'];
export const INVALID_TARGET_MESSAGE = 'There is no one that move can reach.';
const AIRBORNE_EVASION = 0.6;
const PARTY_IDS: PartyId[] = ['mahery', 'companion'];

export const DIFFICULTY: Record<Difficulty, { label: string; plain: string; health: number; damage: number; footing: number; blurb: string }> = {
  story: { label: 'Wanderer', plain: 'easy', health: 0.76, damage: 0.68, footing: -1, blurb: 'For the story. Enemies are softer and forgive mistakes.' },
  hunter: { label: 'Hunter', plain: 'normal', health: 1.12, damage: 1.18, footing: 0, blurb: 'The intended fight. Read what is coming and answer it.' },
  heroic: { label: 'Heroic', plain: 'hard', health: 1.26, damage: 1.32, footing: 1, blurb: 'Every turn counts. Expect to lose, learn and come back.' },
};

// ---------- Setup ----------

export interface MaherySetup {
  attributes: Attributes;
  skillRanks: Record<string, number>;
  actionBar: (string | null)[];
  damageReductionPct?: number;
  maxHealthPct?: number;
  spiritCostReduction?: number;
  critChanceBonus?: number;
  evasionBonus?: number;
  spiritRegenBonus?: number;
  woundBonusPct?: number;
  killHealPct?: number;
}
/** What the companion knows follows from the level alone. `none` leaves it standing there with no
 * moves at all, for tests that need Mahery's numbers on their own. */
export interface CompanionSetup { level: number; none?: boolean }
export interface BattleSetup {
  encounterId: string;
  animal: AnimalDef;
  mahery: MaherySetup;
  companion?: CompanionSetup;
  enemies: EnemyDef[];
  seed: number;
  difficulty?: Difficulty;
  stance?: Stance;
  /** who the player starts as */
  play?: PartyId;
}

const blankCombat = {
  statuses: [] as StatusInstance[], cooldowns: {}, usedOnce: {}, armor: 0, footing: 0, maxFooting: 0, patternAt: 0, phaseAt: 0,
};

function makeEnemy(s: BattleState, def: EnemyDef, id: UnitId, name: string, slot: number): Unit {
  const d = DIFFICULTY[s.difficulty];
  const hp = Math.round((def.health ?? maxHealth(def.attributes)) * d.health);
  const footing = Math.max(2, (def.footing ?? 4) + (def.role === 'beast' ? Math.min(0, d.footing) : d.footing));
  return {
    ...blankCombat, statuses: [], cooldowns: {}, usedOnce: {}, lastMoves: [],
    id, defId: def.id, name, side: 'enemy', kind: 'enemy', color: def.color, slot, scale: def.scale ?? (def.isBoss ? 1.18 : 1),
    art: def.art,
    attributes: { ...def.attributes, strength: def.attributes.strength * d.damage, instinct: def.attributes.instinct * d.damage },
    maxHealth: hp, health: hp, maxSpirit: 0, spirit: 0,
    evasionBonus: def.evasionBonus ?? 0, armor: def.armor ?? 0, skills: [], moves: def.moves, isBoss: def.isBoss, corrupted: def.corrupted,
    role: def.role ?? (def.isBoss ? 'boss' : 'striker'), footing, maxFooting: footing, pattern: def.pattern, phases: def.phases,
  };
}

export function createBattle(setup: BattleSetup): BattleState {
  const { animal, mahery, enemies, companion: companionSetup } = setup;
  const mAttrs = mahery.attributes;
  const mHealth = Math.round(maxHealth(mAttrs) * (1 + (mahery.maxHealthPct ?? 0)));
  const mSpirit = maxSpirit(mAttrs);
  const discount = mahery.spiritCostReduction ?? 0;
  const skills = resolveActionBar(animal, mahery.actionBar, mahery.skillRanks)
    .map((sk) => (sk && discount > 0 ? { ...sk, spiritCost: Math.max(0, Math.round(sk.spiritCost * (1 - discount))) } : sk));

  const maheryUnit: Unit = {
    ...blankCombat, statuses: [], cooldowns: {}, usedOnce: {}, lastMoves: [],
    id: 'mahery', name: 'Mahery', side: 'player', kind: 'mahery', color: '#c98a4b', art: heroArtId(animal.id), slot: 0, scale: 1,
    attributes: { ...mAttrs }, maxHealth: mHealth, health: mHealth, maxSpirit: mSpirit, spirit: mSpirit,
    evasionBonus: mahery.evasionBonus ?? 0, damageReductionPct: mahery.damageReductionPct,
    critChanceBonus: mahery.critChanceBonus, spiritRegenBonus: mahery.spiritRegenBonus,
    woundBonusPct: mahery.woundBonusPct, killHealPct: mahery.killHealPct, skills, isBoss: false,
  };
  const cAttrs: Attributes = {
    vitality: Math.round(mAttrs.vitality * COMPANION_RATIOS.vitality),
    strength: Math.round(mAttrs.strength * COMPANION_RATIOS.strength),
    instinct: Math.round(mAttrs.instinct * COMPANION_RATIOS.instinct),
    speed: mAttrs.speed,
  };
  const cHealth = Math.round(mHealth * COMPANION_RATIOS.health);
  const cSpirit = Math.round(mSpirit * COMPANION_RATIOS.spirit);
  const companion: Unit = {
    ...blankCombat, statuses: [], cooldowns: {}, usedOnce: {}, lastMoves: [],
    id: 'companion', name: animal.name, side: 'player', kind: 'companion', color: animal.color, art: animal.art, slot: 1, scale: 1,
    attributes: cAttrs, maxHealth: cHealth, health: cHealth, maxSpirit: cSpirit, spirit: cSpirit, evasionBonus: 0,
    skills: companionSetup?.none ? [] : resolveCompanionSkills(animal, companionSetup?.level ?? 1),
    isBoss: false,
  };

  const s: BattleState = {
    encounterId: setup.encounterId, units: { mahery: maheryUnit, companion }, enemyIds: [], queue: [], round: 0, phase: 'enemyTurn',
    activeId: setup.play ?? 'mahery', nextId: setup.play ?? 'mahery', moved: false, allyStance: setup.stance ?? 'balanced', currentActor: null, bond: 0, difficulty: setup.difficulty ?? 'hunter',
    events: [], beat: 0, log: [], seq: 0, rngState: setup.seed >>> 0, voice: animal.voice, animalName: animal.name,
    flags: {}, lastError: null, banner: null,
  };
  const seen: Record<string, number> = {};
  enemies.forEach((def, i) => {
    seen[def.id] = (seen[def.id] ?? 0) + 1;
    const dupes = enemies.filter((e) => e.id === def.id).length;
    const name = def.title ? `${def.name} ${def.title}` : dupes > 1 ? `${def.name} ${String.fromCharCode(64 + seen[def.id])}` : def.name;
    const id = `${def.id}_${i}`;
    s.units[id] = makeEnemy(s, def, id, name, i);
    s.enemyIds.push(id);
  });
  for (const id of s.enemyIds) planIntent(s, s.units[id]);
  pushLog(s, 'system', enemies.length === 1 ? `${s.units[s.enemyIds[0]].name} blocks the way.` : `${enemies.length} enemies block the way.`);
  return s;
}

// ---------- Helpers ----------

function pushLog(s: BattleState, kind: LogKind, text: string) {
  if (s.quiet) return;
  s.seq += 1;
  s.log.push({ seq: s.seq, text, kind });
  if (s.log.length > 200) s.log.shift();
}
function emit(s: BattleState, e: BattleEvent) { if (!s.quiet) s.events.push(e); }

function withRng<T>(s: BattleState, fn: (rng: Rng) => T): T {
  const rng = createRng(s.rngState);
  const out = fn(rng);
  s.rngState = rng.seed;
  return out;
}

/** A new state to build the next beat on. Skills and moves never change, so they are shared. */
export function cloneBattle(v: BattleState): BattleState {
  const units: Record<UnitId, Unit> = {};
  for (const id in v.units) {
    const u = v.units[id];
    units[id] = {
      ...u, statuses: u.statuses.map((x) => ({ ...x })), cooldowns: { ...u.cooldowns }, usedOnce: { ...u.usedOnce },
      lastMoves: u.lastMoves.slice(), intent: u.intent && { ...u.intent }, charged: u.charged && { ...u.charged },
    };
  }
  return { ...v, units, enemyIds: v.enemyIds.slice(), queue: v.queue.slice(), flags: { ...v.flags }, log: v.quiet ? v.log : v.log.slice(), events: [], beat: v.beat + 1 };
}

export const isAlive = (u: Unit) => u.health > 0;
export const hasStatus = (u: Unit, id: StatusId) => u.statuses.some((st) => st.id === id);
export const getStatus = (u: Unit, id: StatusId) => u.statuses.find((st) => st.id === id);
export const isStaggered = (u: Unit) => hasStatus(u, 'staggered');
export const isNegative = (id: StatusId) => NEGATIVE_STATUSES.includes(id) || id === 'staggered';
export const negativeStatusCount = (u: Unit) => u.statuses.filter((st) => isNegative(st.id)).length;
/** A stacked Weaken or Bleed counts once per stack: rewards piling debuffs up. */
export const negativeStatusWeight = (u: Unit) =>
  u.statuses.filter((st) => isNegative(st.id)).reduce((sum, st) => sum + (st.stacks ?? 1), 0);
export const guardOf = (u: Unit) => Math.round(getStatus(u, 'guard')?.magnitude ?? 0);
export const armorOf = (u: Unit) => (isStaggered(u) ? 0 : Math.max(u.armor, getStatus(u, 'armor')?.magnitude ?? 0));

export function effectiveAttributes(u: Unit): Attributes {
  const a = { ...u.attributes };
  let str = 1, ins = 1, spd = 1;
  for (const st of u.statuses) {
    if (st.id === 'strengthUp') str *= 1 + st.magnitude;
    if (st.id === 'weaken') str *= 1 - st.magnitude;
    if (st.id === 'instinctUp') ins *= 1 + st.magnitude;
    if (st.id === 'speedUp') spd *= 1 + st.magnitude;
    if (st.id === 'speedDown') spd *= 1 - st.magnitude;
  }
  a.strength *= str; a.instinct *= ins; a.speed *= spd;
  return a;
}

export const activeUnit = (s: BattleState) => s.units[s.activeId];
export const otherPartyUnit = (s: BattleState) => s.units[s.activeId === 'mahery' ? 'companion' : 'mahery'];
export const aliveEnemies = (s: BattleState) => s.enemyIds.map((id) => s.units[id]).filter(isAlive);
export const alivePartyIds = (s: BattleState) => PARTY_IDS.filter((id) => isAlive(s.units[id]));
export const isBattleOver = (s: BattleState) => s.phase === 'victory' || s.phase === 'defeat';
export function isPartyId(id: string): id is PartyId { return id === 'mahery' || id === 'companion'; }

function sayVoice(s: BattleState, key: keyof VoiceLines) {
  const lines = s.voice?.[key];
  if (s.quiet || !lines || lines.length === 0) return;
  const line = withRng(s, (rng) => lines[rng.int(0, lines.length - 1)]);
  pushLog(s, 'voice', `${s.animalName}: "${line}"`);
}

function gainBond(s: BattleState, n: number) {
  if (s.bond >= BOND_FULL) return;
  s.bond = Math.min(BOND_FULL, s.bond + n);
  emit(s, { t: 'bond', value: s.bond });
}

// ---------- Targeting ----------

const canRevive = (skill?: ActiveSkill) => !!skill?.effects.some((e) => e.kind === 'revive');

export function validTargets(s: BattleState, casterId: UnitId, rule: ActiveSkill['target'], skill?: ActiveSkill): UnitId[] {
  const caster = s.units[casterId];
  switch (rule) {
    case 'self': return [casterId];
    case 'allAllies': return caster.side === 'player' ? alivePartyIds(s) : aliveEnemies(s).map((u) => u.id);
    case 'ally':
      if (caster.side === 'player') {
        const other = casterId === 'mahery' ? 'companion' : 'mahery';
        return isAlive(s.units[other]) || canRevive(skill) ? [other] : [];
      }
      return aliveEnemies(s).filter((u) => u.id !== casterId).map((u) => u.id);
    case 'friend':
      if (caster.side === 'player') return [casterId, ...alivePartyIds(s).filter((id) => id !== casterId)];
      return [casterId, ...aliveEnemies(s).filter((u) => u.id !== casterId).map((u) => u.id)];
    case 'anyone': return [...validTargets(s, casterId, 'enemy'), ...validTargets(s, casterId, 'friend')];
    case 'enemy':
    case 'allEnemies':
      return caster.side === 'player' ? aliveEnemies(s).map((u) => u.id) : alivePartyIds(s);
  }
}

/** true when the player must pick a target for this skill */
export const needsTargetPick = (skill: ActiveSkill) => skill.target === 'enemy' || skill.target === 'friend' || skill.target === 'anyone';
/** Moves that go to one chosen friend rather than to the caster. */
const helpsTarget = (rule: ActiveSkill['target']) => rule === 'ally' || rule === 'allAllies' || rule === 'friend' || rule === 'anyone';

export function checkSkillUsable(s: BattleState, casterId: UnitId, skill: ActiveSkill): string | null {
  const caster = s.units[casterId];
  if ((caster.cooldowns[skill.id] ?? 0) > 0) return `${skill.name} is ready in ${caster.cooldowns[skill.id]} turn${caster.cooldowns[skill.id] === 1 ? '' : 's'}.`;
  if (caster.spirit < skill.spiritCost) return `Not enough Spirit for ${skill.name}.`;
  if (validTargets(s, casterId, skill.target, skill).length === 0) return INVALID_TARGET_MESSAGE;
  return null;
}

// ---------- Damage ----------

/** Take Health away, honoring anything that will not let this fighter fall. */
function loseHealth(u: Unit, amount: number, floor = 0) {
  u.health = Math.max(Math.min(u.health, hasStatus(u, 'undying') ? 1 : floor), u.health - amount);
}

interface DamageOpts {
  canMiss?: boolean; canCrit?: boolean; forceCrit?: boolean; ignoreGuardPct?: number;
  /** a wound-up blow: Brace answers it */
  heavy?: boolean;
  /** hits everyone at once, so nobody can step in front and Blur does not help */
  area?: boolean;
}
interface HitResult { landedId: UnitId; dealt: number; hit: boolean; crit: boolean }

/** Everything about a hit except luck: shared by the real thing and by the numbers shown on intents. */
function mitigation(target: Unit, heavy: boolean): number {
  let m = 1;
  if (isStaggered(target)) m *= 1 + STAGGER_BONUS;
  const mark = getStatus(target, 'marked');
  if (mark) m *= 1 + mark.magnitude;
  const frenzy = getStatus(target, 'frenzy');
  if (frenzy?.extra) m *= 1 + frenzy.extra;
  m *= 1 - armorOf(target);
  if (target.damageReductionPct) m *= 1 - target.damageReductionPct;
  const resolve = getStatus(target, 'resolve');
  if (resolve) m *= 1 - resolve.magnitude;
  if (heavy && hasStatus(target, 'brace')) m *= 1 - BRACE_REDUCTION;
  return m;
}

/** Who a single-target hit really lands on once someone has stepped in front. */
export function interceptor(s: BattleState, target: Unit): Unit {
  if (target.id === 'mahery' && hasStatus(target, 'standTogether') && isAlive(s.units.companion)) return s.units.companion;
  if (target.side === 'enemy' && !hasStatus(target, 'protect')) {
    const g = aliveEnemies(s).find((u) => u.id !== target.id && hasStatus(u, 'protect') && !isStaggered(u));
    if (g) return g;
  }
  return target;
}

function dealDamage(s: BattleState, attackerId: UnitId, targetId: UnitId, base: number, opts: DamageOpts = {}): HitResult {
  const attacker = s.units[attackerId];
  let target = s.units[targetId];
  if (!isAlive(target)) return { landedId: targetId, dealt: 0, hit: false, crit: false };
  const { canMiss = true, canCrit = true, forceCrit = false, ignoreGuardPct = 0, heavy = false, area = false } = opts;
  if (attacker.stale) base *= SEEN_IT;

  let shielded = 1;
  if (!area) {
    const stepIn = interceptor(s, target);
    if (stepIn !== target) {
      emit(s, { t: 'redirect', from: target.id, to: stepIn.id });
      pushLog(s, 'status', `${stepIn.name} steps in front of ${target.name}.`);
      if (stepIn.side === 'enemy') shielded = 1 - PROTECT_REDUCTION;
      target = stepIn;
    }
  }

  const blur = !area && !isStaggered(target) ? getStatus(target, 'blur') : undefined;
  if (blur) {
    blur.magnitude -= 1;
    if (blur.magnitude <= 0) removeStatus(s, target, 'blur');
    emit(s, { t: 'miss', unit: target.id, from: attackerId, blur: true });
    applyImpact(s, target.id, 1);
    pushLog(s, 'info', `${attacker.name} strikes only shadow.`);
    return { landedId: target.id, dealt: 0, hit: false, crit: false };
  }
  if (canMiss && !forceCrit && !heavy && !isStaggered(target)) {
    const speed = effectiveAttributes(target).speed;
    const chance = hasStatus(target, 'speedDown') ? 0 : evasionChance(speed, target.evasionBonus) + (hasStatus(target, 'airborne') ? AIRBORNE_EVASION : 0);
    if (withRng(s, (rng) => rng.chance(chance))) {
      emit(s, { t: 'miss', unit: target.id, from: attackerId });
      pushLog(s, 'info', `${target.name} evades ${attacker.name}'s attack.`);
      return { landedId: target.id, dealt: 0, hit: false, crit: false };
    }
  }

  let crit = forceCrit;
  if (canCrit && !forceCrit) crit = withRng(s, (rng) => rng.chance(critChance(effectiveAttributes(attacker).speed, attacker.critChanceBonus ?? 0)));
  let amount = withRng(s, (rng) => applyVariance(base * (crit ? CRIT_MULTIPLIER : 1), rng.next()));

  const resolve = getStatus(target, 'resolve');
  const thorns = isStaggered(target) ? undefined : getStatus(target, 'thorns');
  const thrown = (resolve?.extra ?? 0) + (thorns?.magnitude ?? 0);
  if (thrown > 0) {
    const back = round(amount * thrown);
    if (back > 0 && isAlive(attacker)) {
      // Thorns hurt, but nobody the player cares for dies by their own blow.
      loseHealth(attacker, back, attacker.side === 'player' ? 1 : 0);
      emit(s, { t: 'tick', unit: attackerId, amount: back, status: thorns ? 'thorns' : 'resolve', health: attacker.health });
      pushLog(s, 'damage', `${target.name} throws ${back} back at ${attacker.name}.`);
    }
  }
  amount = round(amount * mitigation(target, heavy) * shielded);

  let absorbed = 0;
  const guard = getStatus(target, 'guard');
  if (guard && guard.magnitude > 0) {
    absorbed = Math.min(Math.round(guard.magnitude), round(amount * (1 - ignoreGuardPct)));
    guard.magnitude -= absorbed;
    amount -= absorbed;
    if (guard.magnitude <= 0.5) removeStatus(s, target, 'guard');
  }
  loseHealth(target, amount);
  emit(s, { t: 'hit', unit: target.id, from: attackerId, amount, absorbed, crit, heavy, seen: attacker.stale || undefined, health: target.health, guard: guardOf(target) });
  pushLog(s, 'damage', `${attacker.name} hits ${target.name} for ${amount}${absorbed ? ` (${absorbed} blocked)` : ''}${crit ? ' - critical!' : ''}${attacker.stale ? ' They saw it coming' : ''}.`);

  if (heavy && hasStatus(target, 'brace')) {
    removeStatus(s, target, 'brace');
    pushLog(s, 'status', `${target.name} was braced for it. ${attacker.name} reels.`);
    applyImpact(s, attackerId, BRACE_IMPACT);
  }
  gainBond(s, target.side === 'player' ? 5 : 4);
  if (!isAlive(target)) onUnitDown(s, target); else checkPhase(s, target);
  if (!isAlive(attacker)) onUnitDown(s, attacker);
  const hunger = getStatus(attacker, 'frenzy');
  if (hunger && amount > 0) healUnit(s, attacker, amount * hunger.magnitude);
  return { landedId: target.id, dealt: amount, hit: true, crit };
}

/** What one hit of `multiplier` would do right now, without luck: the number shown to the player. */
export function previewHit(s: BattleState, targetId: UnitId, base: number, opts: { heavy?: boolean; area?: boolean } = {}): number {
  const t0 = s.units[targetId];
  const t = opts.area ? t0 : interceptor(s, t0);
  const share = t !== t0 && t.side === 'enemy' ? 1 - PROTECT_REDUCTION : 1;
  return round(base * mitigation(t, !!opts.heavy) * share);
}

export interface Usual { low: number; high: number; hits: number; heal: number; shield: number }

/**
 * What a move usually does in this fighter's hands: the band every hit falls in before anything is
 * counted against it or for it. Strength Up, Weaken, shields, armor, marks, staggers and the bonuses
 * a move gets from them are left out on purpose. Working those out is the player's job.
 */
export function usual(u: Unit, skill: ActiveSkill | 'bond', lastOne = false): Usual {
  const a = u.attributes;
  let each = 0, hits = 0, heal = 0, shield = 0;
  if (skill === 'bond') { each = a.strength * BOND_STRIKE_MULTIPLIER; hits = 1; } else {
    for (const e of skill.effects) {
      if (e.kind === 'damage') { each += scaledValue(a, e.scaling, lastOne ? e.alone ?? e.multiplier : e.multiplier); hits = Math.max(hits, e.hits ?? 1); }
      else if (e.kind === 'special') {
        const p = e.params ?? {};
        const m = e.key === 'rampage' || e.key === 'packInstinct' ? p.base ?? 1 : e.key === 'ambush' ? p.multiplier ?? 1.5
          : e.key === 'guaranteedCrit' ? (p.multiplier ?? 1.2) * CRIT_MULTIPLIER : e.key === 'skyfall' ? p.multiplier ?? 2 : e.key === 'lifesteal' ? p.multiplier ?? 0.8 : 0;
        if (m > 0) { each += a.strength * m; hits = Math.max(hits, 1); }
      } else if (e.kind === 'heal') heal += scaledValue(a, e.scaling, e.multiplier);
      else if (e.kind === 'shield') shield += scaledValue(a, e.scaling, e.multiplier);
    }
  }
  return { low: round(each * (1 - DAMAGE_VARIANCE)), high: round(each * (1 + DAMAGE_VARIANCE)), hits, heal: round(heal), shield: round(shield) };
}

// ---------- Footing ----------

function applyImpact(s: BattleState, targetId: UnitId, n: number) {
  const u = s.units[targetId];
  if (u.side !== 'enemy' || n <= 0 || !isAlive(u) || isStaggered(u) || u.maxFooting <= 0) return;
  u.footing = Math.max(0, u.footing - n);
  emit(s, { t: 'footing', unit: u.id, left: u.footing, max: u.maxFooting });
  if (u.footing > 0) return;
  const winding = u.charged && u.moves?.find((m) => m.id === u.charged!.moveId)?.name;
  u.charged = undefined;
  u.intent = undefined;
  u.statuses = u.statuses.filter((st) => !['charging', 'protect', 'blur', 'brace'].includes(st.id));
  u.statuses.push({ id: 'staggered', remainingTurns: 99, magnitude: STAGGER_BONUS, sourceId: u.id, fresh: false });
  emit(s, { t: 'stagger', unit: u.id, cancelled: winding });
  pushLog(s, 'status', winding ? `${u.name} is staggered! ${winding} is broken.` : `${u.name} is staggered!`);
  gainBond(s, 12);
}

// ---------- Falling, rising, changing ----------

function onUnitDown(s: BattleState, u: Unit) {
  if (s.flags[`down:${u.id}`]) return;
  s.flags[`down:${u.id}`] = true;
  u.statuses = [];
  u.pending = undefined;
  u.charged = undefined;
  u.intent = undefined;
  emit(s, { t: 'down', unit: u.id });
  pushLog(s, 'system', `${u.name} is down.`);
  if (u.side !== 'enemy') return;
  gainBond(s, 10);
  for (const id of alivePartyIds(s)) { const p = s.units[id]; if (p.killHealPct) healUnit(s, p, p.maxHealth * p.killHealPct); }
}

function checkPhase(s: BattleState, u: Unit) {
  const next = u.phases?.[u.phaseAt];
  if (!next || u.health / u.maxHealth > next.atPct) return;
  u.phaseAt += 1;
  u.pattern = next.pattern;
  u.patternAt = 0;
  u.charged = undefined;
  u.statuses = u.statuses.filter((st) => !isNegative(st.id) && st.id !== 'charging');
  u.footing = u.maxFooting;
  emit(s, { t: 'phase', unit: u.id, name: next.name, line: next.line });
  pushLog(s, 'system', `${u.name}: ${next.name}.`);
  applyEffects(s, u.id, u.id, { id: `${u.defId}.phase${u.phaseAt}`, name: next.name, icon: 'roar', anim: 'cast', target: 'self', spiritCost: 0, cooldown: 0, effects: next.effects, summary: '', rank: 1 });
  planIntent(s, u);
}

const STACK_CAP: Partial<Record<StatusId, number>> = { weaken: 3, bleed: 3, poison: 3 };

function removeStatus(s: BattleState, u: Unit, id: StatusId) {
  if (!hasStatus(u, id)) return;
  u.statuses = u.statuses.filter((st) => st.id !== id);
  emit(s, { t: 'status', unit: u.id, id, on: false });
}

/** Boosts from different abilities add together on Mahery and his companion, up to this much. */
const ADDS_UP: StatusId[] = ['strengthUp', 'instinctUp', 'speedUp'];
const ADDS_UP_TO = 0.6;

function addStatus(s: BattleState, ownerId: UnitId, sourceId: UnitId, id: StatusId, duration: number, magnitude: number, extra?: number) {
  const owner = s.units[ownerId];
  if (!isAlive(owner)) return;
  if (id === 'stun' && owner.side === 'enemy') { applyImpact(s, ownerId, 3); return; }
  const fresh = s.units[sourceId].side === owner.side;
  const existing = getStatus(owner, id);
  const cap = STACK_CAP[id];
  if (existing) {
    existing.remainingTurns = Math.max(existing.remainingTurns, duration);
    if (id === 'guard') existing.magnitude = Math.max(existing.magnitude, magnitude);
    else if (cap) {
      // every stack counts for what it is; at the cap a stronger one takes the place of an average one
      const had = existing.stacks ?? 1;
      if (had < cap) { existing.stacks = had + 1; existing.magnitude += magnitude; }
      else existing.magnitude = Math.max(existing.magnitude, existing.magnitude * (cap - 1) / cap + magnitude);
      if (id === 'weaken') existing.magnitude = Math.min(0.6, existing.magnitude);
    } else if (ADDS_UP.includes(id) && owner.side === 'player') existing.magnitude = Math.max(existing.magnitude, Math.min(ADDS_UP_TO, existing.magnitude + magnitude));
    else existing.magnitude = Math.max(existing.magnitude, magnitude);
    existing.extra = extra;
    existing.fresh = fresh;
    existing.sourceId = sourceId;
  } else {
    owner.statuses.push({ id, remainingTurns: duration, magnitude, extra, sourceId, fresh, stacks: cap ? 1 : undefined });
  }
  emit(s, { t: 'status', unit: ownerId, id, on: true, stacks: getStatus(owner, id)?.stacks });
}

const STATUS_LABEL: Record<StatusId, string> = {
  guard: 'Shield', strengthUp: 'Strength Up', instinctUp: 'Instinct Up', speedUp: 'Speed Up', speedDown: 'Slowed',
  poison: 'Poisoned', bleed: 'Bleeding', weaken: 'Weakened', stun: 'Stunned', airborne: 'Airborne',
  resolve: 'Resolve', standTogether: 'Protected', charging: 'Winding Up', staggered: 'Staggered', marked: 'Marked', rot: 'Rotting',
  regen: 'Mending', blur: 'Blur', protect: 'Guarding', armor: 'Hardened', brace: 'Braced', thorns: 'Thorns', frenzy: 'Blood Frenzy', undying: 'Will Not Fall',
};
export const statusLabel = (id: StatusId) => STATUS_LABEL[id];

function healUnit(s: BattleState, u: Unit, raw: number): number {
  if (!isAlive(u)) return 0;
  const rot = getStatus(u, 'rot');
  const healed = Math.min(round(raw * (1 - (rot?.magnitude ?? 0))), u.maxHealth - u.health);
  u.health += healed;
  emit(s, { t: 'heal', unit: u.id, amount: healed, health: u.health });
  if (healed > 0) pushLog(s, 'heal', `${u.name} recovers ${healed} Health.`);
  return healed;
}

function summon(s: BattleState, enemyId: string, count: number) {
  for (let i = 0; i < count; i++) {
    const alive = aliveEnemies(s);
    if (alive.length >= MAX_ENEMIES) return;
    const def = getEnemy(enemyId);
    const used = new Set(alive.map((u) => u.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    const id = `${enemyId}_s${s.enemyIds.length}`;
    s.units[id] = makeEnemy(s, def, id, def.name, slot);
    s.enemyIds.push(id);
    planIntent(s, s.units[id]);
    emit(s, { t: 'summon', unit: id });
    pushLog(s, 'system', `${def.name} joins the fight.`);
  }
}

// ---------- Effects ----------

function applySpecial(s: BattleState, casterId: UnitId, targetId: UnitId, e: Extract<Effect, { kind: 'special' }>, skill: ActiveSkill): HitResult | null {
  const caster = s.units[casterId];
  const str = effectiveAttributes(caster).strength;
  const target = s.units[targetId];
  const p = e.params ?? {};
  switch (e.key) {
    case 'splashBehind': {
      const behind = aliveEnemies(s).find((u) => u.id !== targetId);
      if (behind) {
        dealDamage(s, casterId, behind.id, str * (p.multiplier ?? 0.5), { area: true });
        applyImpact(s, behind.id, 1);
      } else if (p.alone && isAlive(target)) dealDamage(s, casterId, targetId, str * p.alone);
      return null;
    }
    case 'stunChance':
      if (isAlive(target) && withRng(s, (rng) => rng.chance(p.chance ?? 0.25))) addStatus(s, targetId, casterId, 'stun', p.duration ?? 1, 1);
      return null;
    case 'rampage': {
      const missing = 1 - caster.health / caster.maxHealth;
      return dealDamage(s, casterId, targetId, str * ((p.base ?? 1) + (p.bonus ?? 1.5) * missing));
    }
    case 'packInstinct': {
      const weight = Math.min(p.cap ?? 5, negativeStatusWeight(interceptor(s, target)));
      return dealDamage(s, casterId, targetId, str * ((p.base ?? 1) + (p.perDebuff ?? 0.35) * weight));
    }
    case 'herdBlessing': {
      const magnitude = p.magnitude ?? 0.2, duration = p.duration ?? 3;
      const alive = alivePartyIds(s);
      if (alive.length > 1) {
        for (const id of alive) { addStatus(s, id, casterId, 'strengthUp', duration, magnitude); addStatus(s, id, casterId, 'speedUp', duration, magnitude); }
        gainBond(s, p.bond ?? 0);
      } else {
        addStatus(s, casterId, casterId, 'instinctUp', duration, magnitude);
        const shield = round(effectiveAttributes(caster).vitality * (p.shieldMult ?? 2));
        addStatus(s, casterId, casterId, 'guard', 2, shield);
        emit(s, { t: 'shield', unit: casterId, amount: shield, guard: guardOf(caster) });
      }
      return null;
    }
    case 'ambush': {
      let mult = p.multiplier ?? 1.5;
      if (s.round <= 1) mult *= 1 + (p.openingBonus ?? 0.5);
      if (isAlive(target) && target.health / target.maxHealth < (p.executeThreshold ?? 0.3)) mult *= 1 + (p.executeBonus ?? 1);
      return dealDamage(s, casterId, targetId, str * mult);
    }
    case 'guaranteedCrit':
      return dealDamage(s, casterId, targetId, str * (p.multiplier ?? 1.2), { forceCrit: true });
    case 'skyfall':
      caster.pending = { name: skill.name, targetId, multiplier: p.multiplier ?? 2, ignoreGuardPct: p.ignoreGuardPct ?? 0.5 };
      addStatus(s, casterId, casterId, 'airborne', 1, AIRBORNE_EVASION);
      return null;
    case 'lifesteal': {
      const r = dealDamage(s, casterId, targetId, str * (p.multiplier ?? 0.8));
      if (r.dealt > 0) healUnit(s, caster, r.dealt * (p.drainPct ?? 0.5));
      return r;
    }
    case 'allyStrikes': {
      const ally = s.units[casterId === 'mahery' ? 'companion' : 'mahery'], foes = aliveEnemies(s);
      if (!isAlive(ally) || !foes.length) return null;
      const prey = foes.find((u) => hasStatus(u, 'marked')) ?? [...foes].sort((a, b) => a.health / a.maxHealth - b.health / b.maxHealth)[0];
      ally.stale = false;
      const r = dealDamage(s, ally.id, prey.id, effectiveAttributes(ally).strength * (p.multiplier ?? 1));
      if (r.hit) applyImpact(s, r.landedId, 1);
      return null;
    }
    case 'hasten':
      for (const id of Object.keys(caster.cooldowns)) if (id !== skill.id) caster.cooldowns[id] = Math.max(0, caster.cooldowns[id] - (p.turns ?? 1));
      return null;
    case 'telegraph': // superseded by EnemyMove.windup
    case 'extraAction': // everything else is ready again
      for (const id of Object.keys(caster.cooldowns)) if (id !== skill.id) delete caster.cooldowns[id];
      return null;
  }
}

/** Everything the Bleed and Poison on a fighter would still do if left to run. */
export const woundsLeft = (u: Unit) =>
  u.statuses.reduce((n, st) => n + (st.id === 'bleed' || st.id === 'poison' ? st.magnitude * st.remainingTurns : 0), 0);

function applyEffects(s: BattleState, casterId: UnitId, primaryId: UnitId, skill: ActiveSkill, heavy = false) {
  const caster = s.units[casterId];
  const area = skill.target === 'allEnemies';
  const targets = area || skill.target === 'allAllies' ? validTargets(s, casterId, skill.target) : [primaryId];
  // If someone steps in front, everything after the hit follows it.
  const landed: Record<UnitId, UnitId> = {};
  const missed = new Set<UnitId>(), hit = new Map<UnitId, number>();
  const actual = (id: UnitId) => landed[id] ?? id;
  let anyCrit = false;
  let struck = false;
  const note = (id: UnitId, r: HitResult) => {
    landed[id] = r.landedId; struck = true;
    // One pass that lands is enough for everything that comes with it.
    if (r.hit) { hit.set(id, (hit.get(id) ?? 0) + 1); missed.delete(id); } else if (!hit.has(id)) missed.add(id);
    if (r.crit) anyCrit = true;
  };

  const onFoe = s.units[primaryId].side !== caster.side;
  for (const e of skill.effects) {
    if (!isAlive(caster)) return;
    if (e.on && (e.on === 'foe') !== onFoe) continue;
    const attrs = effectiveAttributes(caster);
    switch (e.kind) {
      case 'damage': {
        let spent = 0;
        const own = e.spendGuardPct ? getStatus(caster, 'guard') : undefined;
        if (own) { spent = own.magnitude * e.spendGuardPct!; removeStatus(s, caster, 'guard'); }
        for (const id of targets) {
          for (let h = 0; h < (e.hits ?? 1); h++) {
            if (!isAlive(s.units[id]) || !isAlive(caster)) break;
            const seen = area ? s.units[id] : interceptor(s, s.units[id]);
            let mult = targets.length === 1 ? e.alone ?? e.multiplier : e.multiplier;
            const b = e.bonusVsStatus && getStatus(seen, e.bonusVsStatus.status);
            if (b) mult *= 1 + e.bonusVsStatus!.multiplier * (b.stacks ?? 1);
            if (e.execute && seen.health / seen.maxHealth < e.execute.belowPct) mult *= 1 + e.execute.bonus;
            const r = dealDamage(s, casterId, id, scaledValue(attrs, e.scaling, mult) + spent, { ignoreGuardPct: e.ignoreGuardPct, heavy, area });
            note(id, r);
            if (e.drainPct && r.dealt > 0) healUnit(s, caster, r.dealt * e.drainPct);
          }
        }
        break;
      }
      case 'heal':
        for (const id of area || s.units[primaryId].side !== caster.side ? [casterId] : targets) {
          const u = s.units[id], raw = scaledValue(attrs, e.scaling, e.multiplier), healed = healUnit(s, u, raw);
          const over = e.overflow && isAlive(u) ? round(raw * (1 - (getStatus(u, 'rot')?.magnitude ?? 0))) - healed : 0;
          if (over > 0) {
            addStatus(s, id, casterId, 'guard', 2, guardOf(u) + over);
            emit(s, { t: 'shield', unit: id, amount: over, guard: guardOf(u) });
          }
        }
        break;
      case 'restoreSpirit': {
        const u = skill.target === 'ally' || skill.target === 'friend' ? s.units[primaryId] : caster;
        const got = Math.min(e.amount, u.maxSpirit - u.spirit);
        u.spirit += got;
        if (got > 0) emit(s, { t: 'spirit', unit: u.id, amount: got, spirit: u.spirit });
        break;
      }
      case 'stealSpirit': {
        const u = s.units[actual(primaryId)];
        if (missed.has(primaryId)) break;
        const got = Math.min(e.amount, u.spirit);
        u.spirit -= got;
        emit(s, { t: 'spirit', unit: u.id, amount: -got, spirit: u.spirit });
        pushLog(s, 'status', `${caster.name} takes ${got} Spirit from ${u.name}.`);
        break;
      }
      case 'shield':
        for (const id of area ? [casterId] : targets) {
          const amount = round(scaledValue(attrs, e.scaling, e.multiplier)) + (e.adds ? guardOf(s.units[id]) : 0);
          addStatus(s, id, casterId, 'guard', e.duration, amount, e.feeds);
          emit(s, { t: 'shield', unit: id, amount, guard: guardOf(s.units[id]) });
          pushLog(s, 'status', `${s.units[id].name} gains a ${amount} point shield.`);
        }
        break;
      case 'status': {
        const toSelf = e.target === 'self' || (!e.target && !isNegative(e.status) && !helpsTarget(skill.target));
        const wound = e.status === 'bleed' || e.status === 'poison' ? 1 + (caster.woundBonusPct ?? 0) : 1;
        const magnitude = e.scaling ? round(scaledValue(attrs, e.scaling, e.magnitude) * wound) : targets.length === 1 ? e.alone ?? e.magnitude : e.magnitude;
        for (const id of toSelf ? [casterId] : targets) {
          if (!toSelf && missed.has(id)) continue;
          const to = toSelf ? casterId : actual(id);
          if (!isAlive(s.units[to])) continue;
          for (let n = e.perHit ? hit.get(id) ?? 0 : 1; n > 0; n--) addStatus(s, to, casterId, e.status, e.duration, magnitude, e.extra);
          pushLog(s, 'status', `${s.units[to].name}: ${statusLabel(e.status)}.`);
          if (e.status === 'resolve' && caster.side === 'player') draw(s, casterId);
        }
        break;
      }
      case 'cleanse':
        for (const id of helpsTarget(skill.target) ? targets : [casterId]) {
          const u = s.units[id];
          for (const st of [...u.statuses]) if (NEGATIVE_STATUSES.includes(st.id) && (!e.only || e.only.includes(st.id))) {
            removeStatus(s, u, st.id);
            const foe = e.pass && st.id !== 'stun' ? aliveEnemies(s)[0] : undefined;
            if (foe) for (let n = 0; n < (st.stacks ?? 1); n++) addStatus(s, foe.id, casterId, st.id, st.remainingTurns, st.magnitude / (st.stacks ?? 1), st.extra);
          }
        }
        break;
      case 'rupture': {
        const u = s.units[actual(primaryId)];
        if (missed.has(primaryId) || !isAlive(u)) break;
        const total = round(woundsLeft(u) * e.multiplier);
        if (total <= 0) break;
        removeStatus(s, u, 'bleed');
        removeStatus(s, u, 'poison');
        loseHealth(u, total);
        emit(s, { t: 'tick', unit: u.id, amount: total, status: 'bleed', health: u.health, burst: true });
        pushLog(s, 'damage', `Every wound on ${u.name} opens at once for ${total}.`);
        if (!isAlive(u)) onUnitDown(s, u); else checkPhase(s, u);
        break;
      }
      case 'purge': {
        const u = s.units[actual(primaryId)];
        if (!missed.has(primaryId)) for (const st of [...u.statuses]) if (BUFFS.includes(st.id)) removeStatus(s, u, st.id);
        break;
      }
      case 'stunIf': {
        const u = s.units[actual(primaryId)];
        if (!missed.has(primaryId) && isAlive(u) && hasStatus(u, e.status)) {
          addStatus(s, u.id, casterId, 'stun', 1, 1);
          pushLog(s, 'status', `${u.name} is caught fast and cannot move.`);
        }
        break;
      }
      case 'interrupt': {
        for (const id of targets) {
          const u = s.units[actual(id)];
          if (!missed.has(id) && isAlive(u) && u.charged) applyImpact(s, u.id, e.impact);
        }
        break;
      }
      case 'summon': summon(s, e.enemyId, e.count); break;
      case 'revive': {
        const u = s.units[primaryId];
        if (isAlive(u)) break;
        u.health = Math.round(u.maxHealth * e.pct);
        u.statuses = [];
        delete s.flags[`down:${u.id}`];
        emit(s, { t: 'revive', unit: u.id, health: u.health });
        pushLog(s, 'heal', `${u.name} gets back up.`);
        break;
      }
      case 'bond': gainBond(s, e.amount); break;
      case 'special': {
        const r = applySpecial(s, casterId, actual(primaryId), e, skill);
        if (r) note(primaryId, r);
        break;
      }
    }
  }
  if (struck && caster.side === 'player') {
    const impact = (skill.impact ?? 1) + (anyCrit ? 1 : 0);
    for (const id of targets) if (!missed.has(id)) applyImpact(s, actual(id), impact);
  }
}

/** Every enemy aiming at one of the party turns on this one instead. */
function draw(s: BattleState, id: UnitId) {
  for (const u of aliveEnemies(s)) {
    if (u.intent?.targetId && isPartyId(u.intent.targetId)) u.intent.targetId = id;
    if (u.charged?.targetId) u.charged.targetId = id;
  }
}

const isFree = (skill: ActiveSkill) => !!skill.free || skill.effects.some((e) => e.kind === 'special' && e.key === 'extraAction');

function useSkill(s: BattleState, casterId: UnitId, skill: ActiveSkill, targetId: UnitId) {
  const caster = s.units[casterId];
  caster.spirit = Math.max(0, caster.spirit - (caster.side === 'player' ? skill.spiritCost : 0));
  if (skill.cooldown > 0) caster.cooldowns[skill.id] = skill.cooldown + 1;
  caster.usedOnce[skill.id] = true;
  // A free move is never the same blow again, whatever came before it.
  if (caster.side === 'player' && isFree(skill)) caster.stale = false;
  if (caster.side === 'player' && !isFree(skill)) { caster.stale = caster.lastMoves[0] === skill.id; caster.lastMoves = [skill.id]; }
  const many = skill.target === 'allEnemies' || skill.target === 'allAllies';
  // A move that can go either way is played back as whichever it turned out to be.
  const shown = skill.target !== 'friend' && skill.target !== 'anyone' ? skill.target
    : targetId === casterId ? 'self' : s.units[targetId].side === caster.side ? 'ally' : 'enemy';
  emit(s, { t: 'act', unit: casterId, skill: { id: skill.id, name: skill.name, icon: skill.icon, anim: shown === 'self' || shown === 'ally' ? 'cast' : skill.anim, target: shown }, targets: many ? validTargets(s, casterId, skill.target) : [targetId] });
  pushLog(s, 'info', `${caster.name} uses ${skill.name}${shown === 'enemy' || shown === 'ally' ? ` on ${s.units[targetId].name}` : ''}.`);
  applyEffects(s, casterId, targetId, skill);
}

// ---------- Enemy intent ----------

function planIntent(s: BattleState, u: Unit) {
  if (!isAlive(u)) return;
  if (u.charged) { u.intent = { moveId: u.charged.moveId, targetId: u.charged.targetId, release: true }; return; }
  u.intent = withRng(s, (rng) => chooseIntent(s, u, rng)) ?? undefined;
}

/** The target an intent will really go for: whoever it was aimed at, or the survivor. */
export function intentTarget(s: BattleState, u: Unit): UnitId | undefined {
  const id = u.intent?.targetId;
  if (!id) return undefined;
  if (isAlive(s.units[id])) return id;
  return isPartyId(id) ? alivePartyIds(s)[0] : aliveEnemies(s).find((e) => e.id !== u.id)?.id;
}

function enemyActs(s: BattleState, u: Unit) {
  if (isStaggered(u)) {
    u.statuses = u.statuses.filter((st) => st.id !== 'staggered');
    // A boss that has been broken once is harder to break again.
    if (u.isBoss) u.maxFooting += 1;
    u.footing = u.maxFooting;
    emit(s, { t: 'skip', unit: u.id, reason: 'stagger' });
    emit(s, { t: 'status', unit: u.id, id: 'staggered', on: false });
    pushLog(s, 'status', `${u.name} finds its footing again.`);
    return;
  }
  removeStatus(s, u, 'protect');
  if (!u.intent) planIntent(s, u);
  const intent = u.intent;
  const move = intent && u.moves?.find((m) => m.id === intent.moveId);
  if (!intent || !move) { pushLog(s, 'info', `${u.name} hesitates.`); return; }
  const targetId = intentTarget(s, u) ?? u.id;
  u.lastMoves = [move.id, ...u.lastMoves].slice(0, 3);
  if (move.windup && !intent.release) {
    u.charged = { moveId: move.id, targetId: move.target === 'enemy' ? targetId : undefined };
    u.statuses.push({ id: 'charging', remainingTurns: 99, magnitude: 1, sourceId: u.id, fresh: false });
    emit(s, { t: 'act', unit: u.id, skill: { id: move.id, name: move.name, icon: move.icon, anim: 'cast', target: 'self' }, targets: [u.id], windup: true });
    pushLog(s, 'status', `${u.name} winds up for ${move.name}!`);
    return;
  }
  if (intent.release) {
    u.charged = undefined;
    u.statuses = u.statuses.filter((st) => st.id !== 'charging');
    if (move.cooldown > 0) u.cooldowns[move.id] = move.cooldown + 1;
    emit(s, { t: 'act', unit: u.id, skill: { id: move.id, name: move.name, icon: move.icon, anim: move.anim, target: move.target }, targets: move.target === 'allEnemies' ? alivePartyIds(s) : [targetId], heavy: true });
    pushLog(s, 'info', `${u.name} unleashes ${move.name}!`);
    applyEffects(s, u.id, targetId, move, true);
    return;
  }
  useSkill(s, u.id, move, targetId);
}

// ---------- Turn flow ----------

function endTurnFor(s: BattleState, unitId: UnitId) {
  const u = s.units[unitId];
  if (!isAlive(u)) return;
  for (const k of Object.keys(u.cooldowns)) {
    u.cooldowns[k] -= 1;
    if (u.cooldowns[k] <= 0) delete u.cooldowns[k];
  }
  if (u.maxSpirit > 0) u.spirit = Math.min(u.maxSpirit, u.spirit + SPIRIT_REGEN_PER_TURN + (u.spiritRegenBonus ?? 0));
  for (const st of [...u.statuses]) {
    if (st.id === 'poison' || st.id === 'bleed') {
      const dmg = round(st.magnitude);
      loseHealth(u, dmg);
      emit(s, { t: 'tick', unit: u.id, amount: dmg, status: st.id, health: u.health });
      pushLog(s, 'damage', `${u.name} takes ${dmg} ${st.id} damage.`);
      if (!isAlive(u)) { onUnitDown(s, u); return; }
      checkPhase(s, u);
    }
    if (st.id === 'regen' && !st.fresh) healUnit(s, u, st.magnitude);
    if (st.id === 'staggered' || st.id === 'charging' || st.id === 'blur' || st.id === 'standTogether' || st.id === 'protect') continue;
    if (st.fresh) { st.fresh = false; continue; }
    st.remainingTurns -= 1;
    if (st.remainingTurns <= 0 && u.statuses.includes(st)) {
      // A shield left standing feeds whoever was hiding in it.
      if (st.id === 'guard' && st.extra && st.magnitude > 0) healUnit(s, u, st.magnitude * st.extra);
      removeStatus(s, u, st.id);
    }
  }
}

function checkOutcome(s: BattleState): boolean {
  if (isBattleOver(s)) return true;
  if (!isAlive(s.units.mahery)) {
    s.phase = 'defeat';
    s.currentActor = null;
    emit(s, { t: 'end', victory: false });
    pushLog(s, 'system', 'Mahery falls. The road wins this time.');
    sayVoice(s, 'onDefeat');
    return true;
  }
  if (aliveEnemies(s).length === 0) {
    s.phase = 'victory';
    s.currentActor = null;
    emit(s, { t: 'end', victory: true });
    pushLog(s, 'system', 'Victory.');
    sayVoice(s, 'onVictory');
    return true;
  }
  return false;
}

/** Everyone still standing, fastest first. Also used to show the order of the round to come. */
export function turnOrder(s: BattleState): UnitId[] {
  return [...PARTY_IDS, ...s.enemyIds]
    .map((id, i) => ({ id: id as UnitId, i, u: s.units[id] }))
    .filter((e) => isAlive(e.u))
    .sort((a, b) => effectiveAttributes(b.u).speed - effectiveAttributes(a.u).speed || a.i - b.i)
    .map((e) => e.id);
}

function resolvePendingStrike(s: BattleState, id: PartyId) {
  const u = s.units[id];
  const p = u.pending!;
  u.pending = undefined;
  u.statuses = u.statuses.filter((st) => st.id !== 'airborne');
  const targetId = isAlive(s.units[p.targetId]) ? p.targetId : aliveEnemies(s)[0]?.id;
  if (!targetId) return;
  u.stale = false;
  emit(s, { t: 'act', unit: id, skill: { id: 'skyfall', name: p.name, icon: 'dive', anim: 'diveStrike', target: 'enemy' }, targets: [targetId] });
  pushLog(s, 'info', `${u.name} comes down on ${s.units[targetId].name}: ${p.name}!`);
  const r = dealDamage(s, id, targetId, effectiveAttributes(u).strength * p.multiplier, { canMiss: false, ignoreGuardPct: p.ignoreGuardPct });
  if (r.hit) applyImpact(s, r.landedId, 4 + (r.crit ? 1 : 0));
}

/**
 * Move the battle forward by one beat. Either it becomes the player's turn, or exactly one other
 * actor takes its turn; what it did is in the new state's `events`.
 */
export function advance(state: BattleState): BattleState {
  if (isBattleOver(state) || state.phase === 'playerTurn') return state;
  const s = cloneBattle(state);
  s.lastError = null;
  for (;;) {
    if (s.queue.length === 0) {
      s.round += 1;
      s.activeId = s.nextId;
      s.queue = turnOrder(s);
      pushLog(s, 'system', `Round ${s.round}.`);
    }
    // Whoever is left standing is who you are.
    if (!isAlive(s.units[s.activeId])) s.activeId = s.nextId = 'mahery';
    const actor = s.queue[0];
    const u = s.units[actor];
    if (!u || !isAlive(u)) { s.queue.shift(); continue; }
    s.currentActor = actor;

    if (isPartyId(actor) && u.pending) {
      // Skyfall Dive lands as its own beat; the turn itself still follows.
      resolvePendingStrike(s, actor);
      checkOutcome(s);
      return s;
    }
    s.queue.shift();
    s.phase = 'enemyTurn';

    if (hasStatus(u, 'stun')) {
      u.statuses = u.statuses.filter((st) => st.id !== 'stun');
      emit(s, { t: 'skip', unit: actor, reason: 'stun' });
      emit(s, { t: 'status', unit: actor, id: 'stun', on: false });
      pushLog(s, 'status', `${u.name} is stunned and cannot act.`);
      endTurnFor(s, actor);
      checkOutcome(s);
      return s;
    }

    if (isPartyId(actor)) {
      if (actor === 'companion') removeStatus(s, s.units.mahery, 'standTogether');
      if (actor === 'mahery' && u.health / u.maxHealth < 0.3 && !s.flags.lowHealthSaid) { s.flags.lowHealthSaid = true; sayVoice(s, 'onLowHealth'); }
      // The planner thinks for whoever's turn it is; it plays no one's part by stance.
      if (s.quiet || actor === s.activeId) {
        s.moved = false;
        s.phase = 'playerTurn';
        return s;
      }
      autoAct(s, actor);
      return s;
    }

    enemyActs(s, u);
    endTurnFor(s, actor);
    if (!checkOutcome(s)) planIntent(s, u);
    return s;
  }
}

/** Whoever the player is not playing decides for itself. */
function autoAct(s: BattleState, actor: PartyId) {
  for (let i = 0; i < 3; i++) {
    const a = withRng(s, (rng) => planAction(s, actor, s.allyStance, rng));
    if (!a) { s.units[actor].lastMoves = []; emit(s, { t: 'skip', unit: actor, reason: 'wait' }); break; }
    useSkill(s, actor, a.skill, a.targetId);
    if (checkOutcome(s)) return;
    if (!isFree(a.skill)) break;
  }
  endTurnFor(s, actor);
  checkOutcome(s);
}

function endPlayerTurn(s: BattleState, casterId: UnitId) {
  endTurnFor(s, casterId);
  if (!checkOutcome(s)) { s.phase = 'enemyTurn'; s.currentActor = null; }
}

function begin(state: BattleState): BattleState {
  const s = cloneBattle(state);
  s.lastError = null;
  s.banner = null;
  if (s.phase !== 'playerTurn' || !s.currentActor) s.lastError = 'Not your turn.';
  return s;
}
const refuse = (s: BattleState, why: string) => { s.lastError = why; s.banner = why; return s; };

export function playerUseSkill(state: BattleState, skillId: string, targetId?: UnitId): BattleState {
  const s = begin(state);
  if (s.lastError) return s;
  const casterId = s.currentActor!;
  const skill = s.units[casterId].skills.find((k) => k && k.id === skillId) ?? null;
  if (!skill) return refuse(s, 'That skill is not equipped.');
  const why = checkSkillUsable(s, casterId, skill);
  if (why) return refuse(s, why);
  const targets = validTargets(s, casterId, skill.target, skill);
  const chosen = needsTargetPick(skill) ? targetId ?? targets[0] : targets[0];
  if (!targets.includes(chosen)) return refuse(s, INVALID_TARGET_MESSAGE);
  useSkill(s, casterId, skill, chosen);
  s.moved = true;
  if (checkOutcome(s)) return s;
  if (isFree(skill)) return s;
  endPlayerTurn(s, casterId);
  return s;
}

export function canBondStrike(s: BattleState): string | null {
  if (s.bond < BOND_FULL) return 'The Bond is not full yet.';
  if (!isAlive(s.units.companion)) return `${s.units.companion.name} is down.`;
  return null;
}

/** Both fighters at once, for everything they have. Costs the acting fighter's turn. */
export function playerBondStrike(state: BattleState, targetId: UnitId): BattleState {
  const s = begin(state);
  if (s.lastError) return s;
  const why = canBondStrike(s);
  if (why) return refuse(s, why);
  if (!aliveEnemies(s).some((u) => u.id === targetId)) return refuse(s, INVALID_TARGET_MESSAGE);
  const casterId = s.currentActor!;
  s.bond = 0;
  emit(s, { t: 'bond', value: 0 });
  pushLog(s, 'info', `Mahery and ${s.units.companion.name} strike as one!`);
  let on = targetId;
  for (const id of [casterId, casterId === 'mahery' ? 'companion' : 'mahery'] as PartyId[]) {
    if (!isAlive(s.units[on])) { const next = aliveEnemies(s)[0]; if (!next) break; on = next.id; }
    s.units[id].stale = false;
    s.units[id].lastMoves = [];
    emit(s, { t: 'act', unit: id, skill: { id: 'bondStrike', name: 'Bond Strike', icon: 'bond', anim: 'charge', target: 'enemy' }, targets: [on], bond: true });
    const r = dealDamage(s, id, on, effectiveAttributes(s.units[id]).strength * BOND_STRIKE_MULTIPLIER, { canMiss: false, area: true, ignoreGuardPct: 0.5 });
    applyImpact(s, r.landedId, 3);
  }
  s.bond = 0;
  if (!checkOutcome(s)) endPlayerTurn(s, casterId);
  return s;
}

/** Wait out the turn: catch your breath and get a little Spirit back. */
export function playerWait(state: BattleState): BattleState {
  const s = begin(state);
  if (s.lastError) return s;
  const id = s.currentActor!;
  const u = s.units[id];
  u.spirit = Math.min(u.maxSpirit, u.spirit + 4);
  u.lastMoves = [];
  emit(s, { t: 'skip', unit: id, reason: 'wait' });
  pushLog(s, 'info', `${u.name} waits and gathers breath.`);
  endPlayerTurn(s, id);
  return s;
}

export function canSelect(s: BattleState, unitId: PartyId): string | null {
  return isAlive(s.units[unitId]) ? null : `${s.units[unitId].name} is down.`;
}

/** true when asking to play the other fighter would hand over this very round */
export const canSwapNow = (s: BattleState) => s.phase === 'playerTurn' && !s.moved && s.queue.includes(s.activeId === 'mahery' ? 'companion' : 'mahery');

/**
 * Choose which of the two to be. Only one of them is ever the player's in the same round: if neither
 * has moved yet the change is made on the spot, and the other takes this turn by its stance.
 * Otherwise it waits for the next round.
 */
export function playerSelectUnit(state: BattleState, unitId: PartyId): BattleState {
  const s = cloneBattle(state);
  s.lastError = canSelect(s, unitId);
  s.banner = null;
  if (s.lastError) return s;
  s.nextId = unitId;
  if (unitId !== s.activeId && canSwapNow(s)) {
    s.queue.unshift(s.activeId);
    s.activeId = unitId;
    s.phase = 'enemyTurn';
    s.currentActor = null;
  }
  return s;
}

export function setAllyStance(state: BattleState, stance: Stance): BattleState {
  const s = cloneBattle(state);
  s.allyStance = stance;
  return s;
}
