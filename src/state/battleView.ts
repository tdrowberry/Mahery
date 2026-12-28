import { create } from 'zustand';
import type { StatusId } from '../data/types';
import { guardOf, type BattleState, type StatusInstance } from '../engine/combat';

// What the battle HUD shows. The rules engine settles a whole beat at once; the stage then plays
// it back, and the bars, badges and gauges follow the playback through this store, so a health bar
// drops when the claw lands and not a second before.

export interface ShownUnit {
  health: number; guard: number; spirit: number; footing: number; maxFooting: number;
  statuses: Pick<StatusInstance, 'id' | 'magnitude' | 'remainingTurns' | 'stacks' | 'extra'>[];
  down: boolean;
}
export interface Callout { key: number; title: string; line?: string; tone: 'party' | 'enemy' | 'boss' | 'bond' }

interface BattleView {
  /** true while the stage is playing something */
  busy: boolean;
  units: Record<string, ShownUnit>;
  bond: number;
  callout: Callout | null;
  sync: (b: BattleState) => void;
  patch: (id: string, p: Partial<ShownUnit>) => void;
  setStatus: (id: string, status: StatusId, on: boolean, from: BattleState) => void;
  set: (p: Partial<Pick<BattleView, 'busy' | 'bond' | 'callout'>>) => void;
}

const shown = (b: BattleState, id: string): ShownUnit => {
  const u = b.units[id];
  return {
    health: u.health, guard: guardOf(u), spirit: u.spirit, footing: u.footing, maxFooting: u.maxFooting,
    statuses: u.statuses.map(({ id: s, magnitude, remainingTurns, stacks, extra }) => ({ id: s, magnitude, remainingTurns, stacks, extra })), down: u.health <= 0,
  };
};

export const useBattleView = create<BattleView>((set) => ({
  busy: true,
  units: {},
  bond: 0,
  callout: null,
  sync: (b) => set({ units: Object.fromEntries(Object.keys(b.units).map((id) => [id, shown(b, id)])), bond: b.bond }),
  patch: (id, p) => set((v) => (v.units[id] ? { units: { ...v.units, [id]: { ...v.units[id], ...p } } } : v)),
  setStatus: (id, status, on, from) => set((v) => {
    const u = v.units[id];
    if (!u) return v;
    const rest = u.statuses.filter((s) => s.id !== status);
    const now = from.units[id]?.statuses.find((s) => s.id === status);
    return { units: { ...v.units, [id]: { ...u, statuses: on && now ? [...rest, { ...now }] : on ? u.statuses : rest } } };
  }),
  set: (p) => set(p),
}));
