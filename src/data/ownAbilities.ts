import type { AnimalId, AnimStyle, Effect, SharedKind, StatusId, TargetRule } from './types';

// What each animal does in its own way. The shared abilities have one set of numbers (sharedSkills.ts),
// and every animal changes four of them, one in each path, so whichever way a player goes the animal
// they bonded with plays unlike the others. No two animals change the same ability the same way.
//
// `make` gets the shared effects of one rank (r is 0 to 2) and returns this animal's. The tooltip is
// written from the result.

export interface OwnAbility {
  kind: SharedKind;
  /** one line on what is different, shown on the ability screen */
  text: string;
  make: (shared: Effect[], r: 0 | 1 | 2) => Effect[];
  target?: TargetRule;
  anim?: AnimStyle;
  impact?: number;
  cost?: number;
  cooldown?: number;
  free?: boolean;
}

const strike = (multiplier: number, more: Partial<Extract<Effect, { kind: 'damage' }>> = {}): Effect => ({ kind: 'damage', scaling: 'strength', multiplier, ...more });
const gives = (status: StatusId, duration: number, magnitude: number, target: 'self' | 'target' = 'target'): Effect => ({ kind: 'status', status, duration, magnitude, target });
const wound = (status: 'bleed' | 'poison', duration: number, magnitude: number): Effect => ({ kind: 'status', status, duration, magnitude, target: 'target', scaling: status === 'bleed' ? 'strength' : 'instinct' });
const mends = (duration: number, magnitude: number, target: 'self' | 'target' = 'target'): Effect => ({ kind: 'status', status: 'regen', duration, magnitude, target, scaling: 'instinct' });
const plus = (...more: Effect[]) => (shared: Effect[]) => [...shared, ...more];
/** the shared effects with this animal's own blow in place of the shared one */
const blow = (own: Effect, shared: Effect[]) => shared.map((e) => (e.kind === 'damage' ? own : e));
/** the shared blow with something changed about it */
const tuned = (shared: Effect[], change: Partial<Extract<Effect, { kind: 'damage' }>>) => shared.map((e) => (e.kind === 'damage' ? { ...e, ...change } : e));
const without = (shared: Effect[], status: StatusId) => shared.filter((e) => e.kind !== 'status' || e.status !== status);

export const OWN_ABILITIES: Record<AnimalId, [hunt: OwnAbility, wound: OwnAbility, stone: OwnAbility, wind: OwnAbility]> = {
  bear: [
    { kind: 'weaken', text: 'So heavy that it knocks three times as much Footing loose.', impact: 3, cost: 6, make: (s) => s },
    { kind: 'bloodFrenzy', text: 'He eats before the winter: more of every blow comes back, and he leaves no opening.', make: (s, r) => s.map((e) => (e.kind === 'status' && e.status === 'frenzy' ? { ...e, magnitude: [0.36, 0.44, 0.52][r], extra: 0 } : e)) },
    { kind: 'guardStance', text: 'What nobody manages to break, he sleeps on: the shield that is left heals you.', make: (s) => s.map((e) => (e.kind === 'shield' ? { ...e, feeds: 0.5 } : e)) },
    { kind: 'hamstring', text: 'Hit a leg that is already slow, and it breaks.', cooldown: 2, make: (s) => [s[0], { kind: 'stunIf', status: 'speedDown' }, ...s.slice(1).map((e) => (e.kind === 'status' ? { ...e, duration: 3 } : e))] },
  ],
  moose: [
    { kind: 'powerStrike', text: 'Every pound of him: twice the Impact, and shields do not slow it.', impact: 4, make: (s) => tuned(s, { ignoreGuardPct: 1 }) },
    { kind: 'rendingClaw', text: 'One wide sweep opens every enemy.', target: 'allEnemies', anim: 'aoe', cost: 7, cooldown: 2, make: (s, r) => blow(strike([0.55, 0.62, 0.7][r], { alone: [0.85, 0.95, 1.05][r] }), s) },
    { kind: 'slam', text: 'A shoulder like a falling tree: it breaks a wind-up.', make: plus({ kind: 'interrupt', impact: 3 }) },
    { kind: 'secondBreath', text: 'Nothing moves him while he breathes: it brings a shield.', make: (s, r) => [...s, { kind: 'shield', scaling: 'vitality', multiplier: [0.6, 0.8, 1][r], duration: 2, adds: true }] },
  ],
  boar: [
    { kind: 'instinctSurge', text: 'All Strength and no Instinct: more fury than anyone, and only for himself.', target: 'self', make: (_, r) => [gives('strengthUp', 3, [0.36, 0.44, 0.52][r], 'self')] },
    { kind: 'bloodFrenzy', text: 'Too angry to fall: for a moment nothing can bring him down.', make: plus(gives('undying', 1, 1, 'self')) },
    { kind: 'guardStance', text: 'Less shield, more bristle. Hitting him is a mistake.', make: (s, r) => s.map((e) => (e.kind === 'shield' ? { ...e, multiplier: [1.2, 1.45, 1.7][r] } : e.kind === 'status' && e.status === 'thorns' ? { ...e, magnitude: [0.45, 0.55, 0.65][r] } : e)) },
    { kind: 'hamstring', text: 'The worse he is hurt, the harder he goes in low.', make: (s, r) => blow({ kind: 'special', key: 'rampage', params: { base: [0.95, 1.05, 1.15][r], bonus: [0.9, 1.05, 1.2][r] } }, s) },
  ],
  wolf: [
    { kind: 'markPrey', text: 'The pack closes in: what he singles out cannot run, and stays marked a turn longer.', make: (s) => [...s.map((e) => (e.kind === 'status' ? { ...e, duration: 3 } : e)), gives('speedDown', 3, 0.25)] },
    { kind: 'rupture', text: 'The pack pulls together on whatever has been singled out.', make: (s) => tuned(s, { bonusVsStatus: { status: 'marked', multiplier: 1 } }) },
    { kind: 'rally', text: 'Nobody in a pack is called for nothing: your companion strikes at once.', make: (s, r) => [...s, { kind: 'special', key: 'allyStrikes', params: { multiplier: [1.3, 1.5, 1.7][r] } }] },
    { kind: 'quickStrike', text: 'Running with the pack fills the Bond far faster.', make: (s, r) => s.map((e) => (e.kind === 'bond' ? { ...e, amount: [15, 19, 23][r] } : e)) },
  ],
  elk: [
    { kind: 'instinctSurge', text: 'The whole herd hears it: both of you grow stronger.', target: 'allAllies', make: (_, r) => [gives('strengthUp', 3, [0.16, 0.22, 0.28][r]), gives('instinctUp', 3, [0.16, 0.22, 0.28][r])] },
    { kind: 'rendingClaw', text: 'What the antlers take, he keeps: half the damage heals you.', make: (s) => tuned(s, { drainPct: 0.5 }) },
    { kind: 'rally', text: 'A leader is heard the first time: the call does not end your turn.', free: true, cooldown: 4, make: (s) => s },
    { kind: 'unmake', text: 'His breath stays with a friend and goes on healing.', make: plus({ ...mends(3, 0.6), on: 'friend' } as Effect) },
  ],
  platypus: [
    { kind: 'weaken', text: 'There is venom on everything he has: it poisons as well.', make: (s, r) => [...s, wound('poison', 3, [0.22, 0.26, 0.3][r])] },
    { kind: 'foulWound', text: 'Venom numbs the arm as well.', make: plus(gives('weaken', 3, 0.14)) },
    { kind: 'secondWind', text: 'He takes the harm out of you and puts it into the first enemy.', make: (s) => s.map((e): Effect => (e.kind === 'cleanse' ? { kind: 'cleanse', pass: true } : e)) },
    { kind: 'hamstring', text: 'The more venom is in the leg, the harder the blow lands.', make: (s) => tuned(s, { bonusVsStatus: { status: 'poison', multiplier: 0.35 } }) },
  ],
  mountainLion: [
    { kind: 'powerStrike', text: 'He saves it for the end of the hunt: far harder on the badly hurt.', make: (s) => tuned(s, { execute: { belowPct: 0.4, bonus: 0.4 } }) },
    { kind: 'rupture', text: 'He knows exactly where to bite: the blow is always critical.', make: (s, r) => blow({ kind: 'special', key: 'guaranteedCrit', params: { multiplier: [0.95, 1.05, 1.15][r] } }, s) },
    { kind: 'guardStance', text: 'He is not there for the hit: the next one misses.', make: (s) => [...without(s, 'thorns'), gives('blur', 2, 1)] },
    { kind: 'unmake', text: 'He pounces hardest on what cannot run from him.', make: (s) => tuned(s, { bonusVsStatus: { status: 'speedDown', multiplier: 0.5 } }) },
  ],
  bobcat: [
    { kind: 'markPrey', text: 'She chooses, and then nobody can find her: the next hit on you misses.', make: plus(gives('blur', 2, 1, 'self')) },
    { kind: 'rendingClaw', text: 'She never leaves a cut without marking where the next one goes.', make: plus(gives('marked', 2, 0.12)) },
    { kind: 'secondWind', text: 'A quick lick between blows: it heals less, but the turn goes on.', free: true, cooldown: 4, make: (s, r) => s.map((e) => (e.kind === 'heal' ? { ...e, multiplier: [1.2, 1.5, 1.8][r] } : e)) },
    { kind: 'hamstring', text: 'Two cuts before it feels the first, and both keep bleeding.', make: (s, r) => [...blow(strike([0.42, 0.47, 0.52][r], { hits: 2 }), s), wound('bleed', 3, [0.16, 0.19, 0.22][r])] },
  ],
  buffalo: [
    { kind: 'powerStrike', text: 'The whole shield goes in behind the horns.', make: (s, r) => tuned(s, { spendGuardPct: [0.35, 0.45, 0.55][r] }) },
    { kind: 'bloodFrenzy', text: 'The herd grows thicker hide with every winter: the hunger brings a shield.', make: (s, r) => [...s, { kind: 'shield', scaling: 'vitality', multiplier: [0.7, 0.85, 1][r], duration: 2 }] },
    { kind: 'secondWind', text: 'He eats past full: healing he has no room for becomes a shield.', make: (s) => s.map((e) => (e.kind === 'heal' ? { ...e, overflow: true } : e)) },
    { kind: 'hamstring', text: 'The ground shakes under all of them, and every wind-up with it.', target: 'allEnemies', anim: 'aoe', cost: 8, make: (s, r) => blow(strike([0.5, 0.57, 0.64][r], { alone: [0.9, 1, 1.1][r] }), s) },
  ],
  eagle: [
    { kind: 'markPrey', text: 'From up there he can see them all: it marks every enemy.', target: 'allEnemies', make: (_, r) => [{ ...gives('marked', 2, [0.14, 0.18, 0.22][r]), alone: [0.22, 0.28, 0.34][r] } as Effect] },
    { kind: 'rupture', text: 'He comes down so hard that the next one is hit as well.', make: (s, r) => [...s, { kind: 'special', key: 'splashBehind', params: { multiplier: [0.7, 0.8, 0.9][r], alone: [0.3, 0.35, 0.4][r] } }] },
    { kind: 'guardStance', text: 'His wings are wide enough for both of you.', target: 'allAllies', cost: 7, make: (s, r) => without(s, 'thorns').map((e) => (e.kind === 'shield' ? { ...e, multiplier: [0.9, 1.1, 1.3][r] } : e)) },
    { kind: 'unmake', text: 'What the wind strips bare, he can see: it marks the enemy.', make: plus({ ...gives('marked', 2, 0.2), on: 'foe' } as Effect) },
  ],
  falcon: [
    { kind: 'weaken', text: 'A touch in passing: lighter, but he is still moving, and it lasts longer.', free: true, cooldown: 3, make: (s, r) => blow(strike([0.4, 0.46, 0.52][r]), s).map((e) => (e.kind === 'status' ? { ...e, duration: 5 } : e)) },
    { kind: 'rendingClaw', text: 'Three passes in one breath, and each one that lands leaves its own cut.', make: (s, r) => blow(strike([0.28, 0.32, 0.36][r], { hits: 3 }), s).map((e) => (e.kind === 'status' ? { ...e, magnitude: [0.13, 0.15, 0.17][r], perHit: true } : e)) },
    { kind: 'secondWind', text: 'He never really lands. The rest gives breath back as well.', make: (s, r) => [...s, { kind: 'restoreSpirit', amount: [8, 10, 12][r] }] },
    { kind: 'quickStrike', text: 'The wind does the waiting for him: everything else is ready sooner.', make: plus({ kind: 'special', key: 'hasten', params: { turns: 1 } }) },
  ],
};
