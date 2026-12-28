import type { CompanionSharedKind, CompanionSkillTemplate, RankDef } from './types';
import { describe } from '../engine/describe';
import { ranks3 } from './sharedSkills';

// The companion's own move pool: one set of numbers reused by all 11 animals, same pattern as
// sharedSkills.ts, but a genuinely different kit, not a second copy of Mahery's - it leans
// support and healing, with real ally-targeted tools (a shield, a buff, a spirit share) Mahery's
// own kit doesn't have, and only two attacks instead of three. Animals only supply names and
// flavor (see animals.ts's companionSkillFlavor). Same linear-column shape as Mahery's tree
// (see sharedSkills.ts) - Nudge is the free root, then three independent columns, ending at a
// signature move once all three finish.

export const COMPANION_COLUMN_ATTACKS: CompanionSharedKind[] = ['bite', 'pounce'];
export const COMPANION_COLUMN_SUPPORT: CompanionSharedKind[] = ['nuzzle', 'shieldAlly', 'lick', 'share', 'calm'];
export const COMPANION_COLUMN_BUFFS: CompanionSharedKind[] = ['rallyCry', 'quicken', 'harry'];
export const COMPANION_SKILL_COLUMNS: CompanionSharedKind[][] = [
  COMPANION_COLUMN_ATTACKS, COMPANION_COLUMN_SUPPORT, COMPANION_COLUMN_BUFFS,
];
/** The last skill of each column. Rank 1 of any one of them opens the companion's signature move,
 * as in Mahery's own tree. */
export const COMPANION_FINISHERS: CompanionSharedKind[] = COMPANION_SKILL_COLUMNS.map((col) => col[col.length - 1]);

export const COMPANION_SHARED_KINDS: CompanionSharedKind[] = [
  'nudge', ...COMPANION_COLUMN_ATTACKS, ...COMPANION_COLUMN_SUPPORT, ...COMPANION_COLUMN_BUFFS,
];

/** Rank 1 of the previous skill in the same column, or Nudge for a column's first skill. The
 * '.companion.' infix is baked into the placeholder itself (unlike sharedSkills.ts's plain
 * '{animal}.kind') so engine/skills.ts's fillAnimal can fill it in with one plain substitution,
 * matching companionSkillId's own id shape exactly. */
function columnRequires(column: CompanionSharedKind[], index: number) {
  const prev = index === 0 ? 'nudge' : column[index - 1];
  return [{ skillId: `{animal}.companion.${prev}`, rank: 1 }];
}
const requiresOf = (kind: CompanionSharedKind): { skillId: string; rank: number }[] | undefined => {
  if (kind === 'nudge') return undefined;
  for (const column of COMPANION_SKILL_COLUMNS) {
    const i = column.indexOf(kind);
    if (i !== -1) return columnRequires(column, i);
  }
  return undefined;
};

export const COMPANION_SHARED_SKILLS: Record<CompanionSharedKind, CompanionSkillTemplate> = {
  nudge: {
    sharedKind: 'nudge', icon: 'slash', anim: 'strike', target: 'enemy',
    ranks: ranks3('enemy', 1, (r) => ({ cost: 0, cd: 0, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [1, 1.15, 1.3][r] }, { kind: 'restoreSpirit', amount: [3, 4, 5][r] },
    ] })),
  },
  bite: {
    sharedKind: 'bite', icon: 'power', anim: 'strike', target: 'enemy', requires: requiresOf('bite'),
    ranks: ranks3('enemy', 2, (r) => ({ cost: 6, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [1.25, 1.4, 1.55][r], bonusVsStatus: { status: 'bleed', multiplier: [0.25, 0.28, 0.32][r] } },
    ] })),
  },
  pounce: {
    sharedKind: 'pounce', icon: 'shadow', anim: 'charge', target: 'enemy', requires: requiresOf('pounce'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.9, 1, 1.1][r] },
      { kind: 'status', status: 'weaken', duration: 3, magnitude: [0.18, 0.2, 0.22][r], target: 'target' },
    ] })),
  },
  nuzzle: {
    sharedKind: 'nuzzle', icon: 'heal', anim: 'cast', target: 'ally', requires: requiresOf('nuzzle'),
    ranks: ranks3('ally', undefined, (r) => ({ cost: 5, cd: 2, effects: [{ kind: 'heal', scaling: 'instinct', multiplier: [2, 2.6, 3.2][r] }] })),
  },
  shieldAlly: {
    sharedKind: 'shieldAlly', icon: 'guardAlly', anim: 'cast', target: 'ally', requires: requiresOf('shieldAlly'),
    ranks: ranks3('ally', undefined, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'shield', scaling: 'vitality', multiplier: [1.6, 2, 2.4][r], duration: 2 },
      { kind: 'status', status: 'brace', duration: 1, magnitude: 1, target: 'target' },
    ] })),
  },
  lick: {
    sharedKind: 'lick', icon: 'heal', anim: 'cast', target: 'self', requires: requiresOf('lick'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 4, cd: 3, effects: [
      { kind: 'cleanse', only: ['poison', 'bleed'] }, { kind: 'heal', scaling: 'instinct', multiplier: [2.4, 3, 3.6][r] },
    ] })),
  },
  share: {
    sharedKind: 'share', icon: 'wind', anim: 'cast', target: 'ally', requires: requiresOf('share'),
    ranks: ranks3('ally', undefined, (r) => ({ cost: 0, cd: 5, free: true, effects: [{ kind: 'restoreSpirit', amount: [8, 12, 16][r] }] })),
  },
  calm: {
    sharedKind: 'calm', icon: 'blessing', anim: 'cast', target: 'ally', requires: requiresOf('calm'),
    ranks: ranks3('ally', undefined, (r) => ({ cost: 5, cd: [4, 3, 3][r], free: r === 2, effects: [
      { kind: 'cleanse' }, { kind: 'heal', scaling: 'instinct', multiplier: [1, 1.4, 1.4][r] },
    ] })),
  },
  rallyCry: {
    sharedKind: 'rallyCry', icon: 'roar', anim: 'cast', target: 'ally', requires: requiresOf('rallyCry'),
    ranks: ranks3('ally', undefined, (r) => ({ cost: 7, cd: 5, free: r === 2, effects: [
      { kind: 'status', status: 'strengthUp', duration: 3, magnitude: [0.25, 0.35, 0.35][r], target: 'target' },
      { kind: 'status', status: 'instinctUp', duration: 3, magnitude: [0.25, 0.35, 0.35][r], target: 'target' },
    ] })),
  },
  quicken: {
    sharedKind: 'quicken', icon: 'wind', anim: 'cast', target: 'self', requires: requiresOf('quicken'),
    ranks: ranks3('self', undefined, (r) => ({ cost: 4, cd: 4, free: true, effects: [
      { kind: 'status', status: 'speedUp', duration: 3, magnitude: [0.4, 0.5, 0.6][r], target: 'self' }, { kind: 'bond', amount: [6, 9, 12][r] },
    ] })),
  },
  harry: {
    sharedKind: 'harry', icon: 'weaken', anim: 'strike', target: 'enemy', requires: requiresOf('harry'),
    ranks: ranks3('enemy', 1, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: [0.8, 0.9, 1][r] },
      { kind: 'interrupt', impact: 3 },
      { kind: 'status', status: 'speedDown', duration: 2, magnitude: [0.3, 0.35, 0.4][r], target: 'target' },
    ] })),
  },
};

/** The companion's signature move - templated (same numbers for every animal, only name/flavor
 * differ, see animals.ts's companionSignatureFlavor). A clutch save for Mahery: heal, cleanse
 * and shield in one, capping off the support identity the rest of the kit builds toward. */
export const COMPANION_SIGNATURE_RANKS = [0, 1, 2, 3, 4].map<RankDef>((r) => {
  const effects: RankDef['effects'] = [
    { kind: 'cleanse' },
    { kind: 'heal', scaling: 'instinct', multiplier: 2.4 + r * 0.5 },
    { kind: 'shield', scaling: 'vitality', multiplier: 1.4 + r * 0.25, duration: 2 },
    { kind: 'status', status: 'brace', duration: 1, magnitude: 1, target: 'target' },
  ];
  return { spiritCost: 11, cooldown: 5, effects, summary: describe(effects, 'ally') };
}) as [RankDef, RankDef, RankDef, RankDef, RankDef];
