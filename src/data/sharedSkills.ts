import type { Effect, RankDef, SharedKind, SharedSkillTemplate, TargetRule } from './types';
import { describe } from '../engine/describe';

// Mahery's shared abilities: one set of numbers reused by all 11 animals. Animals only supply names
// and flavor (see animals.ts). Tune once, applies everywhere. Skill ids in prerequisites use the
// placeholder "{animal}", replaced by engine/skills.ts.
//
// Basic Strike is the root, free from character creation, and pays Spirit back so there is always
// a reason to use it. From there the tree splits into four paths, and each is a way to win:
//   - Hunt:  weaken and mark one enemy, then drop it with a single huge blow.
//   - Wound: open wounds, foul them so nothing heals, then tear every one of them open at once.
//   - Stone: shield, throw blows back, mend, and spend the shield itself as a weapon.
//   - Wind:  move first, break wind-ups, strip what protects them, and fill the Bond.
// There are more ranks here than a whole run has points for, so every character is a choice. Several
// abilities also have two uses: they can go to Mahery or his companion, and Unmake can go to anyone.
// The signature ability (see animals.ts's unique() helper) needs the last ability of any one path.
export const PATH_HUNT: SharedKind[] = ['weaken', 'markPrey', 'instinctSurge', 'powerStrike'];
export const PATH_WOUND: SharedKind[] = ['rendingClaw', 'foulWound', 'bloodFrenzy', 'rupture'];
export const PATH_STONE: SharedKind[] = ['guardStance', 'secondWind', 'slam', 'rally'];
export const PATH_WIND: SharedKind[] = ['quickStrike', 'hamstring', 'secondBreath', 'unmake'];
export const PATHS: { id: 'hunt' | 'wound' | 'stone' | 'wind'; name: string; text: string; kinds: SharedKind[] }[] = [
  { id: 'hunt', name: 'Hunt', text: 'Pick one enemy and drop it.', kinds: PATH_HUNT },
  { id: 'wound', name: 'Wound', text: 'Make them bleed, then tear it open.', kinds: PATH_WOUND },
  { id: 'stone', name: 'Stone', text: 'Outlast them, and hit with your shield.', kinds: PATH_STONE },
  { id: 'wind', name: 'Wind', text: 'Move first and break what they plan.', kinds: PATH_WIND },
];
export const SKILL_COLUMNS: SharedKind[][] = PATHS.map((p) => p.kinds);
/** The last skill of each column - rank 1 of any of them opens the signature skill. */
export const COLUMN_FINISHERS: SharedKind[] = SKILL_COLUMNS.map((col) => col[col.length - 1]);

export const SHARED_KINDS: SharedKind[] = ['basicStrike', ...SKILL_COLUMNS.flat()];

/** Rank 1 of the previous skill in the same column, or Basic Strike for a column's first skill. */
function columnRequires(column: SharedKind[], index: number) {
  const prev = index === 0 ? 'basicStrike' : column[index - 1];
  return [{ skillId: `{animal}.${prev}`, rank: 1 }];
}
const requiresOf = (kind: SharedKind): { skillId: string; rank: number }[] | undefined => {
  if (kind === 'basicStrike') return undefined;
  for (const column of SKILL_COLUMNS) {
    const i = column.indexOf(kind);
    if (i !== -1) return columnRequires(column, i);
  }
  return undefined;
};

type Row = { cost: number; cd: number; effects: Effect[]; free?: boolean };

/** Three ranks from one recipe; the tooltip is written from the same numbers. */
export function ranks3(target: TargetRule, impact: number | undefined, make: (r: 0 | 1 | 2) => Row): [RankDef, RankDef, RankDef] {
  return ([0, 1, 2] as const).map((r) => {
    const { cost, cd, effects, free } = make(r);
    return { spiritCost: cost, cooldown: cd, effects, impact, free, summary: describe(effects, target, { free }) };
  }) as [RankDef, RankDef, RankDef];
}

export const SHARED_SKILLS: Record<SharedKind, SharedSkillTemplate> = {
  basicStrike: {
    sharedKind: 'basicStrike', icon: 'slash', anim: 'strike', target: 'enemy',
    ranks: ranks3('enemy', 1, (r) => ({ cost: 0, cd: 0, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [1, 1.15, 1.3][r] }, { kind: 'restoreSpirit', amount: [3, 4, 5][r] },
    ] })),
  },
  guardStance: {
    sharedKind: 'guardStance', icon: 'shield', anim: 'cast', target: 'friend', requires: requiresOf('guardStance'),
    ranks: ranks3('friend', undefined, (r) => ({ cost: 5, cd: 3, effects: [
      { kind: 'shield', scaling: 'vitality', multiplier: [1.3, 1.6, 1.9][r], duration: 2 },
      { kind: 'status', status: 'thorns', duration: 2, magnitude: [0.15, 0.2, 0.25][r], target: 'target' },
      { kind: 'status', status: 'brace', duration: 1, magnitude: 1, target: 'target' },
    ] })),
  },
  secondWind: {
    sharedKind: 'secondWind', icon: 'heal', anim: 'cast', target: 'friend', requires: requiresOf('secondWind'),
    ranks: ranks3('friend', undefined, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'cleanse', only: ['poison', 'bleed'] }, { kind: 'heal', scaling: 'instinct', multiplier: [2, 2.5, 3][r] },
    ] })),
  },
  instinctSurge: {
    sharedKind: 'instinctSurge', icon: 'roar', anim: 'cast', target: 'friend', requires: requiresOf('instinctSurge'),
    ranks: ranks3('friend', undefined, (r) => ({ cost: 7, cd: 5, free: true, effects: [
      { kind: 'status', status: 'strengthUp', duration: 3, magnitude: [0.2, 0.28, 0.36][r], target: 'target' },
      { kind: 'status', status: 'instinctUp', duration: 3, magnitude: [0.2, 0.28, 0.36][r], target: 'target' },
    ] })),
  },
  weaken: {
    sharedKind: 'weaken', icon: 'weaken', anim: 'venom', target: 'enemy', requires: requiresOf('weaken'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 5, cd: 1, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.9, 1, 1.1][r] },
      { kind: 'status', status: 'weaken', duration: 3, magnitude: [0.18, 0.2, 0.22][r], target: 'target' },
    ] })),
  },
  powerStrike: {
    sharedKind: 'powerStrike', icon: 'power', anim: 'charge', target: 'enemy', requires: requiresOf('powerStrike'),
    ranks: ranks3('enemy', 2, (r) => ({ cost: 8, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [1.3, 1.45, 1.6][r], bonusVsStatus: { status: 'weaken', multiplier: [0.34, 0.4, 0.46][r] } },
    ] })),
  },
  secondBreath: {
    sharedKind: 'secondBreath', icon: 'heal', anim: 'cast', target: 'self', requires: requiresOf('secondBreath'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 0, cd: 5, free: true, effects: [{ kind: 'restoreSpirit', amount: [10, 14, 18][r] }] })),
  },
  rendingClaw: {
    sharedKind: 'rendingClaw', icon: 'shadow', anim: 'strike', target: 'enemy', requires: requiresOf('rendingClaw'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 5, cd: 1, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.8, 0.9, 1][r] },
      { kind: 'status', status: 'bleed', duration: 3, magnitude: [0.25, 0.29, 0.33][r], scaling: 'strength', target: 'target' },
    ] })),
  },
  quickStrike: {
    sharedKind: 'quickStrike', icon: 'wind', anim: 'cast', target: 'self', requires: requiresOf('quickStrike'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 4, cd: 4, free: true, effects: [
      { kind: 'status', status: 'speedUp', duration: 3, magnitude: [0.4, 0.5, 0.6][r], target: 'self' },
      { kind: 'status', status: 'blur', duration: 9, magnitude: 1, target: 'self' }, { kind: 'bond', amount: [6, 9, 12][r] },
    ] })),
  },
  hamstring: {
    sharedKind: 'hamstring', icon: 'pounce', anim: 'strike', target: 'enemy', requires: requiresOf('hamstring'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.8, 0.9, 1][r] },
      { kind: 'interrupt', impact: 3 },
      { kind: 'status', status: 'speedDown', duration: 2, magnitude: [0.3, 0.35, 0.4][r], target: 'target' },
    ] })),
  },
  rally: {
    sharedKind: 'rally', icon: 'rally', anim: 'cast', target: 'ally', requires: requiresOf('rally'),
    ranks: ranks3('ally', undefined, (r) => ({ cost: 8, cd: 3, effects: [
      { kind: 'revive', pct: [0.25, 0.35, 0.45][r] }, { kind: 'cleanse' }, { kind: 'heal', scaling: 'instinct', multiplier: [1.8, 2.3, 2.8][r] },
      { kind: 'shield', scaling: 'vitality', multiplier: [0.8, 1, 1.2][r], duration: 2 },
    ] })),
  },
  markPrey: {
    sharedKind: 'markPrey', icon: 'skull', anim: 'cast', target: 'enemy', requires: requiresOf('markPrey'),
    ranks: ranks3('enemy', undefined, (r) => ({ cost: 4, cd: 4, free: true, effects: [
      { kind: 'status', status: 'marked', duration: 2, magnitude: [0.2, 0.26, 0.32][r], target: 'target' },
    ] })),
  },
  foulWound: {
    sharedKind: 'foulWound', icon: 'venom', anim: 'venom', target: 'enemy', requires: requiresOf('foulWound'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 6, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.8, 0.9, 1][r] },
      { kind: 'status', status: 'poison', duration: 4, magnitude: [0.4, 0.46, 0.52][r], scaling: 'instinct', target: 'target' },
      { kind: 'status', status: 'rot', duration: 3, magnitude: [0.5, 0.65, 0.8][r], target: 'target' },
    ] })),
  },
  bloodFrenzy: {
    sharedKind: 'bloodFrenzy', icon: 'rampage', anim: 'cast', target: 'self', requires: requiresOf('bloodFrenzy'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 6, cd: 6, free: true, effects: [
      { kind: 'status', status: 'frenzy', duration: 3, magnitude: [0.32, 0.4, 0.48][r], extra: 0.1, target: 'self' },
    ] })),
  },
  rupture: {
    sharedKind: 'rupture', icon: 'pounce', anim: 'strike', target: 'enemy', requires: requiresOf('rupture'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 8, cd: 3, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.8, 0.9, 1][r] }, { kind: 'rupture', multiplier: [1.5, 1.75, 2][r] },
    ] })),
  },
  slam: {
    sharedKind: 'slam', icon: 'power', anim: 'charge', target: 'enemy', requires: requiresOf('slam'),
    ranks: ranks3('enemy', 2, (r) => ({ cost: 5, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [1.1, 1.2, 1.3][r], spendGuardPct: [0.7, 0.85, 1][r] },
    ] })),
  },
  unmake: {
    sharedKind: 'unmake', icon: 'wind', anim: 'strike', target: 'anyone', requires: requiresOf('unmake'),
    ranks: ranks3('anyone', 2, (r) => ({ cost: 5, cd: 2, effects: [
      { kind: 'purge', on: 'foe' }, { kind: 'damage', scaling: 'strength', multiplier: [1, 1.1, 1.2][r], on: 'foe' },
      { kind: 'cleanse', on: 'friend' }, { kind: 'heal', scaling: 'instinct', multiplier: [1.2, 1.5, 1.8][r], on: 'friend' },
    ] })),
  },
};
