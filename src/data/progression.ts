import type { Attributes } from './types';

// Leveling and points. All first-draft numbers.

export const BASE_ATTRIBUTES: Attributes = { vitality: 10, strength: 12, instinct: 10, speed: 8 };

export const STARTING_ABILITY_POINTS = 3;
export const STARTING_ATTRIBUTE_POINTS = 0;
export const ATTRIBUTE_POINTS_PER_LEVEL = 2;
export const RANK_COST = 1;      // ability points per rank
export const MAX_RANK = 3;
export const MAX_LEVEL = 20;
// 6 slots against 18 abilities (17 shared + 1 signature): what goes on the bar is a choice.
export const ACTION_BAR_SLOTS = 6;
export const TOTAL_LEARNABLE_SKILLS = 18;
// The signature skill alone goes to 5 ranks, not MAX_RANK's 3 (see animals.ts's unique()
// helper) - it's the one thing still worth growing into after the rest of a path is maxed.
export const SIGNATURE_MAX_RANK = 5;
/** What it would cost to rank up everything. Far more than anyone ever earns: a character is two
 * paths and a bit, never all four. */
export const COST_OF_EVERYTHING = (TOTAL_LEARNABLE_SKILLS - 1) * MAX_RANK + SIGNATURE_MAX_RANK; // 17*3 + 5 = 56

/**
 * Ability Points granted for reaching `newLevel`. Levels 2-4 grant 1 (keeps the early game
 * tight - see the balance tests), levels 5-20 grant 2: 38 in all by the last level.
 */
export function abilityPointsForLevelUp(newLevel: number): number {
  return newLevel <= 4 ? 1 : 2;
}

/** Every Ability Point a character has had by `level`: the starting ones plus every level-up's. */
export function totalAbilityPointsAtLevel(level: number): number {
  let total = STARTING_ABILITY_POINTS;
  for (let l = 2; l <= level; l++) total += abilityPointsForLevelUp(l);
  return total;
}

/** Marks cost to reset the ability tree and attributes back to zero and reassign from scratch.
 * Scales with level - the more you've built up, the more it costs to tear down. */
export const respecCost = (level: number) => 40 + level * 15;

export const xpToNextLevel = (level: number) => 100 + 50 * (level - 1);

export interface LevelState {
  level: number;
  xp: number;
  abilityPoints: number;
  attributePoints: number;
}

/** Apply XP, leveling up as many times as earned. Pure. */
export function gainXp(state: LevelState, amount: number): { state: LevelState; levelsGained: number } {
  let { level, xp, abilityPoints, attributePoints } = state;
  xp += amount;
  let levelsGained = 0;
  while (level < MAX_LEVEL && xp >= xpToNextLevel(level)) {
    xp -= xpToNextLevel(level);
    level += 1;
    levelsGained += 1;
    abilityPoints += abilityPointsForLevelUp(level);
    attributePoints += ATTRIBUTE_POINTS_PER_LEVEL;
  }
  if (level >= MAX_LEVEL) xp = 0;
  return { state: { level, xp, abilityPoints, attributePoints }, levelsGained };
}
