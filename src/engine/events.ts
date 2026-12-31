import type { ActiveSkill, StatusId } from '../data/types';

/**
 * Everything that happened in one beat of combat, in order. The rules engine writes this list
 * and the battle stage plays it back: the engine never waits for an animation, and the stage
 * never has to work out what happened by comparing two states.
 */
export type BattleEvent =
  | { t: 'act'; unit: string; skill: Pick<ActiveSkill, 'id' | 'name' | 'icon' | 'anim' | 'target'>; targets: string[]; heavy?: boolean; windup?: boolean; bond?: boolean }
  | { t: 'hit'; unit: string; from: string; amount: number; absorbed: number; crit: boolean; heavy: boolean; /** the same attack again: it did less */ seen?: boolean; health: number; guard: number }
  | { t: 'miss'; unit: string; from: string; blur?: boolean }
  | { t: 'tick'; unit: string; amount: number; status: StatusId; health: number; /** every wound opened at once */ burst?: boolean }
  | { t: 'heal'; unit: string; amount: number; health: number }
  | { t: 'spirit'; unit: string; amount: number; spirit: number }
  | { t: 'shield'; unit: string; amount: number; guard: number }
  | { t: 'status'; unit: string; id: StatusId; on: boolean; stacks?: number }
  | { t: 'footing'; unit: string; left: number; max: number }
  | { t: 'stagger'; unit: string; cancelled?: string }
  | { t: 'redirect'; from: string; to: string }
  | { t: 'skip'; unit: string; reason: 'stagger' | 'stun' | 'wait' }
  | { t: 'phase'; unit: string; name: string; line: string }
  | { t: 'summon'; unit: string }
  | { t: 'down'; unit: string }
  | { t: 'revive'; unit: string; health: number }
  | { t: 'bond'; value: number }
  | { t: 'end'; victory: boolean };
