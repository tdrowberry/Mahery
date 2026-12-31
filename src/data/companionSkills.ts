import type { AnimalDef, CompanionKind, CompanionRole, CompanionTalent, Effect, RankDef, SkillDef } from './types';
import { ranks3 } from './sharedSkills';

// What the companion can do. The player never picks these: every companion has the same seven moves
// under its own names, learns them as Mahery levels, and chooses between them by itself. When the
// player plays as the animal, these are the moves on the bar.
//
// Animals differ in how good they are at each kind of thing. A talent runs from 1 to 5, and the four
// always add up to 12, so no companion is simply better. The last move depends on the animal's role.

export const TALENTS: { id: CompanionTalent; name: string }[] = [
  { id: 'attack', name: 'Attack' }, { id: 'heal', name: 'Healing' }, { id: 'boost', name: 'Buffs' }, { id: 'hinder', name: 'Debuffs' },
];
export const TALENT_TOTAL = 12;
export const ROLES: Record<CompanionRole, { name: string; text: string }> = {
  striker: { name: 'Attacker', text: 'Goes for the throat, and finishes off wounded enemies.' },
  mender: { name: 'Healer', text: 'Keeps you both standing through long fights.' },
  guardian: { name: 'Protector', text: 'Shields you, and makes your own blows heavier.' },
  tracker: { name: 'Tracker', text: 'Slows, weakens and marks them so you can finish it.' },
};

/** Which talent a move leans on. */
export const TALENT_OF: Record<CompanionKind, CompanionTalent> = {
  nudge: 'attack', bite: 'attack', harry: 'hinder', nuzzle: 'heal', rallyCry: 'boost', stand: 'boost', signature: 'attack',
};
const SIGNATURE_TALENT: Record<CompanionRole, CompanionTalent> = { striker: 'attack', mender: 'heal', guardian: 'boost', tracker: 'hinder' };
export const talentOf = (animal: AnimalDef, kind: CompanionKind) => (kind === 'signature' ? SIGNATURE_TALENT[animal.companionRole] : TALENT_OF[kind]);

/** Mahery's level when each move is learned, and when they grow stronger (all but `stand`). */
export const COMPANION_LEARNS: Record<CompanionKind, number> = { nudge: 1, stand: 1, nuzzle: 1, harry: 2, bite: 3, rallyCry: 5, signature: 7 };
export const COMPANION_RANK_LEVELS = [1, 8, 14];
export const companionRankAt = (level: number) => COMPANION_RANK_LEVELS.filter((l) => level >= l).length;

export const COMPANION_KINDS: CompanionKind[] = ['nudge', 'bite', 'harry', 'nuzzle', 'rallyCry', 'signature', 'stand'];

/** 1 to 5 becomes 80% to 120% of the usual strength. */
const lean = (n: number) => 0.7 + n * 0.1;
const two = (n: number) => Math.round(n * 100) / 100;

type Look = Pick<SkillDef, 'icon' | 'anim' | 'target'>;
type Ranks = [RankDef, RankDef, RankDef];

/** The seven moves in this animal's hands. */
export function companionMove(animal: AnimalDef, kind: CompanionKind): Look & { ranks: Ranks } {
  const t = animal.companionTalents;
  const atk = lean(t.attack), heal = lean(t.heal), up = lean(t.boost), down = lean(t.hinder);
  const make = (look: Look, impact: number | undefined, row: (r: 0 | 1 | 2) => { cost: number; cd: number; effects: Effect[]; free?: boolean }) => ({ ...look, ranks: ranks3(look.target, impact, row) });
  switch (kind) {
    case 'nudge': return make({ icon: 'slash', anim: 'strike', target: 'enemy' }, 1, (r) => ({ cost: 0, cd: 0, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: two([0.85, 0.95, 1.05][r] * atk) }, { kind: 'restoreSpirit', amount: [3, 4, 5][r] },
    ] }));
    case 'bite': return make({ icon: 'power', anim: 'strike', target: 'enemy' }, 2, (r) => ({ cost: 6, cd: 2, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: two([1.2, 1.32, 1.45][r] * atk), bonusVsStatus: { status: 'bleed', multiplier: [0.25, 0.28, 0.32][r] } },
    ] }));
    case 'harry': return make({ icon: 'weaken', anim: 'strike', target: 'enemy' }, 1, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'damage', scaling: 'strength', multiplier: two([0.8, 0.9, 1][r] * atk) },
      { kind: 'interrupt', impact: t.hinder >= 4 ? 3 : 2 },
      { kind: 'status', status: 'weaken', duration: 3, magnitude: two([0.16, 0.19, 0.22][r] * down), target: 'target' },
      { kind: 'status', status: 'speedDown', duration: 2, magnitude: two([0.25, 0.3, 0.35][r] * down), target: 'target' },
    ] }));
    case 'nuzzle': return make({ icon: 'heal', anim: 'cast', target: 'friend' }, undefined, (r) => ({ cost: 6, cd: 3, effects: [
      { kind: 'cleanse', only: ['poison', 'bleed'] }, { kind: 'heal', scaling: 'instinct', multiplier: two([1.7, 2.1, 2.5][r] * heal) },
    ] }));
    case 'rallyCry': return make({ icon: 'roar', anim: 'cast', target: 'ally' }, undefined, (r) => ({ cost: 7, cd: 4, effects: [
      { kind: 'status', status: 'strengthUp', duration: 3, magnitude: two([0.25, 0.32, 0.38][r] * up), target: 'target' },
      { kind: 'status', status: 'instinctUp', duration: 3, magnitude: two([0.25, 0.32, 0.38][r] * up), target: 'target' },
      { kind: 'shield', scaling: 'vitality', multiplier: two([1, 1.2, 1.4][r] * up), duration: 2 },
    ] }));
    case 'stand': return make({ icon: 'guardAlly', anim: 'cast', target: 'ally' }, undefined, () => ({ cost: 0, cd: 3, free: true, effects: [
      { kind: 'status', status: 'standTogether', duration: 1, magnitude: 1, target: 'target' },
    ] }));
    case 'signature': switch (animal.companionRole) {
      case 'striker': return make({ icon: 'pounce', anim: 'charge', target: 'enemy' }, 3, (r) => ({ cost: 11, cd: 4, effects: [
        { kind: 'damage', scaling: 'strength', multiplier: two([1.75, 2.2, 2.65][r] * atk), ignoreGuardPct: 0.5, execute: { belowPct: 0.35, bonus: 0.4 } },
      ] }));
      case 'mender': return make({ icon: 'blessing', anim: 'cast', target: 'allAllies' }, undefined, (r) => ({ cost: 11, cd: 5, effects: [
        { kind: 'cleanse' }, { kind: 'heal', scaling: 'instinct', multiplier: two([1.5, 1.85, 2.2][r] * heal) },
        { kind: 'status', status: 'regen', duration: 3, magnitude: two([0.45, 0.55, 0.65][r] * heal), scaling: 'instinct', target: 'target' },
      ] }));
      case 'guardian': return make({ icon: 'resolve', anim: 'cast', target: 'allAllies' }, undefined, (r) => ({ cost: 11, cd: 5, effects: [
        { kind: 'shield', scaling: 'vitality', multiplier: two([1.4, 1.55, 1.7][r] * up), duration: 2 },
        { kind: 'status', status: 'thorns', duration: 2, magnitude: two([0.2, 0.25, 0.3][r] * up), target: 'target' },
        { kind: 'status', status: 'brace', duration: 1, magnitude: 1, target: 'target' },
      ] }));
      case 'tracker': return make({ icon: 'pack', anim: 'charge', target: 'enemy' }, 2, (r) => ({ cost: 10, cd: 4, effects: [
        { kind: 'damage', scaling: 'strength', multiplier: two([1.2, 1.5, 1.8][r] * atk) },
        { kind: 'status', status: 'marked', duration: 2, magnitude: two([0.2, 0.25, 0.3][r] * down), target: 'target' },
        { kind: 'status', status: 'bleed', duration: 3, magnitude: two([0.24, 0.28, 0.32][r] * down), scaling: 'strength', target: 'target' },
      ] }));
    }
  }
}
