import type { Effect, RankDef, SharedKind, SharedSkillTemplate, TargetRule } from './types';
import { describe } from '../engine/describe';

// The shared skills: one set of numbers reused by all 11 animals. Animals only supply names and
// flavor (see animals.ts). Tune once, applies everywhere. Skill ids in prerequisites use the
// placeholder "{animal}", replaced by engine/skills.ts.
//
// Basic Strike is the root, free from character creation, and pays Spirit back so there is always
// a reason to use it. From there the tree splits into three independent columns:
//   - Attacks:       stack Weaken, open wounds, then cash it all in with Power Strike.
//   - Healing/Block: brace for the big hit, mend, breathe, and get the companion back on its feet.
//   - Buffs/Debuffs: choose your moment - hit harder, move first, or break up a wind-up.
// Each column ends on its most valuable skill. The signature skill (see animals.ts's unique()
// helper) needs rank 1 of any one column's last skill.
export const COLUMN_ATTACKS: SharedKind[] = ['weaken', 'rendingClaw', 'powerStrike'];
export const COLUMN_SUPPORT: SharedKind[] = ['guardStance', 'secondWind', 'secondBreath', 'rally'];
export const COLUMN_BUFFS: SharedKind[] = ['instinctSurge', 'quickStrike', 'hamstring'];
export const SKILL_COLUMNS: SharedKind[][] = [COLUMN_ATTACKS, COLUMN_SUPPORT, COLUMN_BUFFS];
/** The last skill of each column - rank 1 of any of them opens the signature skill. */
export const COLUMN_FINISHERS: SharedKind[] = SKILL_COLUMNS.map((col) => col[col.length - 1]);

export const SHARED_KINDS: SharedKind[] = ['basicStrike', ...COLUMN_ATTACKS, ...COLUMN_SUPPORT, ...COLUMN_BUFFS];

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
    sharedKind: 'guardStance', icon: 'shield', anim: 'cast', target: 'self', requires: requiresOf('guardStance'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 5, cd: 3, effects: [
      { kind: 'shield', scaling: 'vitality', multiplier: [1.6, 2, 2.4][r], duration: 2 },
      { kind: 'status', status: 'brace', duration: 1, magnitude: 1, target: 'self' },
    ] })),
  },
  secondWind: {
    sharedKind: 'secondWind', icon: 'heal', anim: 'cast', target: 'self', requires: requiresOf('secondWind'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'cleanse', only: ['poison', 'bleed'] }, { kind: 'heal', scaling: 'instinct', multiplier: [2.2, 2.8, 3.4][r] },
    ] })),
  },
  instinctSurge: {
    sharedKind: 'instinctSurge', icon: 'roar', anim: 'cast', target: 'self', requires: requiresOf('instinctSurge'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 7, cd: 5, free: r === 2, effects: [
      { kind: 'status', status: 'strengthUp', duration: 3, magnitude: [0.3, 0.4, 0.4][r], target: 'self' },
      { kind: 'status', status: 'instinctUp', duration: 3, magnitude: [0.3, 0.4, 0.4][r], target: 'self' },
    ] })),
  },
  weaken: {
    sharedKind: 'weaken', icon: 'weaken', anim: 'venom', target: 'enemy', requires: requiresOf('weaken'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 5, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.9, 1, 1.1][r] },
      { kind: 'status', status: 'weaken', duration: 3, magnitude: [0.18, 0.2, 0.22][r], target: 'target' },
    ] })),
  },
  powerStrike: {
    sharedKind: 'powerStrike', icon: 'power', anim: 'charge', target: 'enemy', requires: requiresOf('powerStrike'),
    ranks: ranks3('enemy', 2, (r) => ({ cost: 8, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [1.3, 1.45, 1.6][r], bonusVsStatus: { status: 'weaken', multiplier: [0.28, 0.32, 0.36][r] } },
    ] })),
  },
  secondBreath: {
    sharedKind: 'secondBreath', icon: 'heal', anim: 'cast', target: 'self', requires: requiresOf('secondBreath'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 0, cd: 5, free: true, effects: [{ kind: 'restoreSpirit', amount: [10, 14, 18][r] }] })),
  },
  rendingClaw: {
    sharedKind: 'rendingClaw', icon: 'shadow', anim: 'strike', target: 'enemy', requires: requiresOf('rendingClaw'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 6, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.8, 0.9, 1][r] },
      { kind: 'status', status: 'bleed', duration: 3, magnitude: [0.25, 0.29, 0.33][r], scaling: 'strength', target: 'target' },
    ] })),
  },
  quickStrike: {
    sharedKind: 'quickStrike', icon: 'wind', anim: 'cast', target: 'self', requires: requiresOf('quickStrike'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 4, cd: 4, free: true, effects: [
      { kind: 'status', status: 'speedUp', duration: 3, magnitude: [0.4, 0.5, 0.6][r], target: 'self' }, { kind: 'bond', amount: [6, 9, 12][r] },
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
    ] })),
  },
};
