import type { AnimalId, Attributes, Difficulty, SharedKind, Stance } from '../data/types';
import { getAnimal } from '../data/animals';
import { PATH_HUNT, PATH_STONE, PATH_WIND, PATH_WOUND } from '../data/sharedSkills';
import { getEncounter } from '../data/encounters';
import { getEnemy } from '../data/enemies';
import { necklaceBonuses } from '../data/gems';
import { ACTION_BAR_SLOTS, BASE_ATTRIBUTES, ATTRIBUTE_POINTS_PER_LEVEL, totalAbilityPointsAtLevel } from '../data/progression';
import { checkUnlock, getAnimalSkills } from './skills';
import {
  advance, aliveEnemies, canBondStrike, checkSkillUsable, createBattle, isBattleOver, playerBondStrike, isStaggered, playerUseSkill, playerWait, setAllyStance, validTargets,
  type BattleState, type PartyId,
} from './combat';
import { createRng } from './rng';
import { planTurn } from './planner';

// Plays whole fights without a screen, to check how hard the game really is. Used by the balance
// tests. Three kinds of player:
//   masher    - only ever uses the basic attack, on the first enemy in line
//   careless  - uses its whole kit, but at random
//   thoughtful - reads the enemies' intents, thinks one exchange ahead, and changes the companion's
//                stance as the fight turns
// All three play Mahery throughout; the companion acts for itself.
export type Player = 'masher' | 'careless' | 'thoughtful';

/** How a player spends their points: a bit of everything, or one path first and all the way. */
export type Build = 'mixed' | 'hunt' | 'wound' | 'stone' | 'wind';
export const BUILDS: Build[] = ['mixed', 'hunt', 'wound', 'stone', 'wind'];

type Kinds = (SharedKind | 'unique')[];
const PLAN: Record<Build, { first: Kinds; then: Kinds; bar: Kinds }> = {
  mixed: {
    first: [], then: ['weaken', 'guardStance', 'secondWind', 'markPrey', 'instinctSurge', 'powerStrike', 'unique', 'rendingClaw', 'foulWound', 'quickStrike', 'hamstring'],
    bar: ['basicStrike', 'unique', 'powerStrike', 'weaken', 'guardStance', 'secondWind', 'markPrey', 'instinctSurge'],
  },
  hunt: { first: [...PATH_HUNT, 'unique'], then: ['guardStance', 'secondWind', 'quickStrike', 'hamstring'], bar: ['basicStrike', 'weaken', 'markPrey', 'powerStrike', 'unique', 'guardStance', 'instinctSurge', 'secondWind'] },
  wound: { first: [...PATH_WOUND, 'unique'], then: ['guardStance', 'secondWind', 'weaken', 'markPrey'], bar: ['basicStrike', ...PATH_WOUND, 'unique', 'guardStance', 'secondWind'] },
  stone: { first: [...PATH_STONE, 'unique'], then: ['weaken', 'markPrey', 'rendingClaw', 'foulWound'], bar: ['basicStrike', 'guardStance', 'secondWind', 'slam', 'unique', 'weaken', 'rally'] },
  wind: { first: [...PATH_WIND, 'unique'], then: ['guardStance', 'secondWind', 'weaken', 'markPrey'], bar: ['basicStrike', 'hamstring', 'unmake', 'unique', 'quickStrike', 'secondBreath', 'guardStance'] },
};

function learn(defs: ReturnType<typeof getAnimalSkills>, build: Build, level: number): Record<string, number> {
  const kindOf = (d: (typeof defs)[number]) => d.sharedKind ?? 'unique';
  const root = defs.find((d) => d.sharedKind === 'basicStrike')!;
  const ranks: Record<string, number> = { [root.id]: 1 };
  let points = totalAbilityPointsAtLevel(level);
  for (const order of [PLAN[build].first, PLAN[build].then]) for (const target of [1, 2, 3, 5]) {
    for (let pass = 0; pass < 3; pass++) for (const k of [...order, 'basicStrike']) {
      const d = defs.find((x) => kindOf(x) === k)!;
      while (points > 0 && (ranks[d.id] ?? 0) < Math.min(target, d.maxRank ?? 3) && checkUnlock(d, ranks, level, points, 1, defs).ok) {
        ranks[d.id] = (ranks[d.id] ?? 0) + 1; points -= 1;
      }
    }
  }
  return ranks;
}

/** What each chapter's boss guarantees, plus one stone a player could have bought by then. */
const BOSS_GEMS = ['guard3', 'speed4', 'vitality5', 'instinct5', 'strength5'];

/** A character as a player would normally have it on reaching this stage, with no grinding. */
export function typicalSetup(animalId: AnimalId, level: number, chapter: number, build: Build = 'mixed') {
  const animal = getAnimal(animalId);
  const raw = { ...BASE_ATTRIBUTES };
  (Object.keys(raw) as (keyof Attributes)[]).forEach((k) => { raw[k] += animal.baseStatMods[k]; });
  const spend: (keyof Attributes)[] = ['strength', 'vitality', 'strength', 'vitality', 'instinct'];
  for (let i = 0; i < (level - 1) * ATTRIBUTE_POINTS_PER_LEVEL; i++) raw[spend[i % spend.length]] += 1;
  const stones: (string | null)[] = BOSS_GEMS.slice(0, chapter - 1);
  if (chapter > 1) stones.push(`strength${Math.min(4, chapter - 1)}`);
  const gems = necklaceBonuses([...stones, ...Array(5).fill(null)].slice(0, 5));
  const attributes = {
    vitality: raw.vitality + gems.attrs.vitality, strength: raw.strength + gems.attrs.strength,
    instinct: raw.instinct + gems.attrs.instinct, speed: raw.speed + gems.attrs.speed,
  };
  const skillRanks = learn(getAnimalSkills(animal), build, level);
  const have = PLAN[build].bar.map((k) => `${animal.id}.${k}`).filter((k) => skillRanks[k]).slice(0, ACTION_BAR_SLOTS);
  return {
    animal,
    mahery: {
      attributes, skillRanks, damageReductionPct: gems.guardPct,
      actionBar: [...have, ...Array(ACTION_BAR_SLOTS - have.length).fill(null)],
    },
    companion: { level },
  };
}

/** Level on arriving at each stage from first clears alone. */
export const STAGE_LEVEL: Record<string, number> = {
  'ch1-s1': 1, 'ch1-s2': 2, 'ch1-s3': 2, 'ch1-s4': 3, 'ch1-s5': 4,
  'ch2-s1': 5, 'ch2-s2': 5, 'ch2-s3': 6, 'ch2-s4': 7, 'ch2-s5': 7,
  'ch3-s1': 8, 'ch3-s2': 9, 'ch3-s3': 9, 'ch3-s4': 10, 'ch3-s5': 11,
  'ch4-s1': 12, 'ch4-s2': 12, 'ch4-s3': 13, 'ch4-s4': 13, 'ch4-s5': 14,
  'ch5-s1': 15, 'ch5-s2': 15, 'ch5-s3': 16, 'ch5-s4': 16, 'ch5-s5': 17,
  'final-s1': 18, 'final-s2': 18,
};

/** The stance a player who is paying attention would ask for. */
function wisely(s: BattleState): Stance {
  const low = (id: PartyId) => s.units[id].health / s.units[id].maxHealth;
  if (low('mahery') < 0.5 || low('companion') < 0.3) return 'support';
  return low('mahery') > 0.75 || aliveEnemies(s).some(isStaggered) ? 'aggressive' : 'balanced';
}

export function takeTurn(s: BattleState, player: Player, rng: ReturnType<typeof createRng>): BattleState {
  const id = s.currentActor as PartyId;
  const u = s.units[id];
  if (player === 'masher') return playerUseSkill(s, u.skills[0]!.id, aliveEnemies(s)[0].id);
  if (player === 'careless') {
    const pick = <T,>(a: T[]) => a[Math.floor(rng.next() * a.length)];
    if (!canBondStrike(s)) return playerBondStrike(s, pick(aliveEnemies(s)).id);
    const open = u.skills.filter((k) => k && !checkSkillUsable(s, id, k));
    if (open.length === 0) return playerWait(s);
    const k = pick(open)!;
    return playerUseSkill(s, k.id, pick(validTargets(s, id, k.target, k)));
  }
  const c = planTurn(s = setAllyStance(s, wisely(s)), id);
  if (c.kind === 'bond') return playerBondStrike(s, c.targetId);
  if (c.kind === 'wait') return playerWait(s);
  return playerUseSkill(s, c.skillId, c.targetId);
}

export interface FightResult { won: boolean; rounds: number; health: number }

export function simulateFight(encounterId: string, animalId: AnimalId, player: Player, seed: number, opts: { level?: number; difficulty?: Difficulty; build?: Build } = {}): FightResult {
  const enc = getEncounter(encounterId);
  const level = opts.level ?? STAGE_LEVEL[encounterId];
  let s = createBattle({
    encounterId, ...typicalSetup(animalId, level, enc.chapter, opts.build), enemies: enc.enemyIds.map(getEnemy), seed, difficulty: opts.difficulty ?? 'hunter',
  });
  const rng = createRng(seed ^ 0x5bd1e995);
  for (let i = 0; i < 900 && !isBattleOver(s) && s.round <= 60; i++) {
    s = s.phase === 'playerTurn' ? takeTurn(s, player, rng) : advance(s);
    s.log.length = 0;
  }
  return { won: s.phase === 'victory', rounds: s.round, health: Math.max(0, s.units.mahery.health / s.units.mahery.maxHealth) };
}

/** Every fight gets luck of its own, or results for different animals would rise and fall together. */
export const seedFor = (animalId: AnimalId, run: number) => Math.imul((run + 1) * 97 + [...animalId].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 7), 0x9e3779b1) >>> 0;

export function winRate(encounterId: string, animalId: AnimalId, player: Player, runs: number, opts: { level?: number; difficulty?: Difficulty; build?: Build } = {}) {
  let wins = 0, rounds = 0, health = 0;
  for (let i = 0; i < runs; i++) {
    const r = simulateFight(encounterId, animalId, player, seedFor(animalId, i), opts);
    if (r.won) { wins++; health += r.health; }
    rounds += r.rounds;
  }
  return { win: wins / runs, rounds: rounds / runs, health: wins ? health / wins : 0 };
}
