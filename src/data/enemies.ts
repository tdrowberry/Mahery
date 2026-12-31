import type {
  AiRule, AnimStyle, BossPhase, Effect, EnemyDef, EnemyMove, EnemyRole, IconId, LootDrop, StatusId, TargetRule,
} from './types';
import { describe } from '../engine/describe';

// Every fighter that stands in Mahery's way.
//
// The Broken Pack carry five of the bonds the gods forbid, which do not stop at half: there is more animal in
// them than human. Each chapter's fighters work around one idea, and each stage mixes roles so the player
// has to decide who falls first and what has to be answered right now:
//   1 Snake      poison that stacks, strikers who feed on it, and a bite that sets it all off at once
//   2 Spider     webs that slow you, then moves that catch anyone who is slowed; shells to tear open
//   3 Crocodile  armor only a stagger strips, ridged hides that throw blows back, one guarding the rest
//   4 Vulture    healing cut, Spirit stolen, frenzies that feed on every hit they land
//   5 Raven      marks, blurs and flurries; anything you put up, they tear down
//   6 The clan   all of it, from people who know how Mahery fights, and a chief who will not fall
//
// No enemy here has only one answer. Ridges can be stripped, staggered or bled around; a frenzy can be
// rotted, stripped or braced; whoever will not fall can be stripped, or simply waited out.
//
// Damage scales from Strength; the numbers in CHAPTER set how hard each chapter hits and how long
// its fighters last. Bosses follow a fixed pattern, so losing to one teaches you something.

const CHAPTER = {
  1: { hp: 74, str: 11, marks: 7 },
  2: { hp: 114, str: 16, marks: 11 },
  3: { hp: 160, str: 20.5, marks: 17 },
  4: { hp: 210, str: 26, marks: 21 },
  5: { hp: 262, str: 31, marks: 25 },
  6: { hp: 305, str: 31, marks: 30 },
} as const;
type Chapter = keyof typeof CHAPTER;

// ---------- Writing moves ----------

const hit = (multiplier: number, more: Partial<Extract<Effect, { kind: 'damage' }>> = {}): Effect => ({ kind: 'damage', scaling: 'strength', multiplier, ...more });
const put = (status: StatusId, duration: number, magnitude: number): Effect => ({ kind: 'status', status, duration, magnitude, target: 'target' });
const self = (status: StatusId, duration: number, magnitude: number, more: Partial<Extract<Effect, { kind: 'status' }>> = {}): Effect => ({ kind: 'status', status, duration, magnitude, target: 'self', ...more });
const poison = (m = 0.24): Effect => ({ kind: 'status', status: 'poison', duration: 3, magnitude: m, scaling: 'strength', target: 'target' });
const bleed = (m = 0.24): Effect => ({ kind: 'status', status: 'bleed', duration: 3, magnitude: m, scaling: 'strength', target: 'target' });
const vs = (status: StatusId, multiplier: number) => ({ bonusVsStatus: { status, multiplier } });
const mend = (m: number): Effect => ({ kind: 'heal', scaling: 'strength', multiplier: m });
const wall = (m: number, duration = 2): Effect => ({ kind: 'shield', scaling: 'strength', multiplier: m, duration });
const thorns = (m: number, duration = 2): Effect => self('thorns', duration, m);
const frenzy = (drain: number, duration = 3): Effect => self('frenzy', duration, drain, { extra: 0.15 });
const burst = (multiplier: number): Effect => ({ kind: 'rupture', multiplier });
const call = (enemyId: string, count: number): Effect => ({ kind: 'summon', enemyId, count });

interface MoveOpts { w?: number; cd?: number; on?: TargetRule; ai?: AiRule; windup?: boolean }
type Look = [IconId, AnimStyle];
const BITE: Look = ['slash', 'strike'];
const VENOM: Look = ['venom', 'venom'];
const CAST: Look = ['roar', 'cast'];
const HEAVY: Look = ['power', 'charge'];

function m(name: string, [icon, anim]: Look, effects: Effect[], o: MoveOpts = {}): Omit<EnemyMove, 'id'> {
  const target = o.on ?? 'enemy';
  return {
    name, icon, anim, target, spiritCost: 0, cooldown: o.cd ?? 0, rank: 1, effects, weight: o.w ?? 2, ai: o.ai, windup: o.windup,
    summary: describe(effects, target, { windup: o.windup, enemySide: true }),
  };
}

interface Spec {
  id: string; ch: Chapter; name: string; title?: string; description: string; color: string; art: EnemyDef['art'];
  role: EnemyRole; hp: number; str?: number; footing: number; speed: number; armor?: number; evasion?: number; scale?: number;
  corrupted?: boolean; loot?: LootDrop[]; guaranteedLoot?: string; marks?: number;
  moves: Record<string, Omit<EnemyMove, 'id'>>; pattern?: string[]; phases?: BossPhase[];
}
function enemy(sp: Spec): EnemyDef {
  const c = CHAPTER[sp.ch];
  const isBoss = sp.role === 'boss';
  const full = (k: string) => `${sp.id}.${k}`;
  return {
    id: sp.id, name: sp.name, title: sp.title, description: sp.description, color: sp.color, art: sp.art, role: sp.role, isBoss,
    attributes: { vitality: 10, strength: c.str * (sp.str ?? 1), instinct: 10, speed: sp.speed },
    health: Math.round(c.hp * sp.hp), footing: sp.footing, armor: sp.armor, evasionBonus: sp.evasion, scale: sp.scale, corrupted: sp.corrupted,
    marksReward: sp.marks ?? (sp.role === 'beast' ? Math.round(c.marks * 0.4) : c.marks), loot: sp.loot, guaranteedLoot: sp.guaranteedLoot,
    moves: Object.entries(sp.moves).map(([k, v]) => ({ id: full(k), ...v })),
    pattern: sp.pattern?.map(full),
    phases: sp.phases?.map((p) => ({ ...p, pattern: p.pattern.map(full) })),
  };
}
const drops = (a: string, b: string, chance = 0.03): LootDrop[] => [{ itemId: a, chance }, { itemId: b, chance }];

const ROSTER: EnemyDef[] = [
  // ---------- Chapter 1: Snake ----------
  enemy({
    id: 'adder', ch: 1, role: 'beast', name: 'Road Adder', color: '#6f6a45', art: 'beast-snake', scale: 0.62,
    description: 'Just a snake. The bonded ones call it, and it comes.',
    hp: 0.44, str: 0.75, footing: 2, speed: 11, loot: drops('vitality1', 'speed1', 0.01),
    moves: {
      bite: m('Quick Bite', VENOM, [hit(0.7), poison(0.22)], { w: 3 }),
      lash: m('Tail Lash', ['slash', 'charge'], [hit(1)], { w: 2 }),
      hiss: m('Warning Rattle', ['roar', 'cast'], [self('speedUp', 2, 0.4), self('blur', 9, 1)], { w: 1, cd: 4, on: 'self' }),
    },
  }),
  enemy({
    id: 'skulker', ch: 1, role: 'poisoner', name: 'Broken Pack Skulker', color: '#4f8a3a', art: 'enemy-snake',
    description: 'A person once. The snake did not stop at half, and now the venom does the thinking.',
    hp: 1, footing: 4, speed: 9, loot: drops('strength1', 'speed1'),
    moves: {
      fang: m('Fang Strike', BITE, [hit(1)], { w: 3 }),
      venom: m('Venom Bite', VENOM, [hit(0.5), poison(0.3)], { w: 3, cd: 1 }),
      coil: m('Coil Up', ['shield', 'cast'], [wall(1.6)], { w: 1, cd: 3, on: 'self', ai: { healthBelowPct: 0.6 } }),
      spoil: m('Spoil the Blood', ['venom', 'strike'], [hit(0.5), burst(1.2)], { w: 4, cd: 3, ai: { targetHasStatus: 'poison' } }),
    },
  }),
  enemy({
    id: 'viperAmbusher', ch: 1, role: 'striker', name: 'Viper Ambusher', color: '#6a8f3e', art: 'enemy-snake',
    description: 'Leaner and faster. It waits until the poison is in, then it only needs one clean strike.',
    hp: 0.86, str: 0.95, footing: 3, speed: 14, evasion: 0.05, loot: drops('instinct1', 'vitality1'),
    moves: {
      fang: m('Seeking Fang', BITE, [hit(0.95, vs('poison', 0.25))], { w: 3 }),
      coiled: m('Coiled Strike', HEAVY, [hit(2.6)], { w: 3, cd: 3, windup: true }),
      shed: m('Slip the Skin', ['wind', 'cast'], [{ kind: 'cleanse' }, self('blur', 9, 1)], { w: 1, cd: 4, on: 'self', ai: { healthBelowPct: 0.7 } }),
    },
  }),
  enemy({
    id: 'hollowSinger', ch: 1, role: 'mender', name: 'Hollow Singer', color: '#8a9a5a', art: 'enemy-snake',
    description: 'It hums, and the others get back up. Quiet it first.',
    hp: 0.86, str: 0.85, footing: 3, speed: 7, loot: drops('instinct1', 'guard1'),
    moves: {
      mend: m('Hollow Hymn', ['heal', 'cast'], [mend(2.6)], { w: 6, cd: 2, on: 'ally', ai: { allyHealthBelowPct: 0.7, priority: true } }),
      rouse: m('Rising Hiss', CAST, [put('strengthUp', 3, 0.25)], { w: 2, cd: 4, on: 'allAllies', ai: { hasAllies: true } }),
      soothe: m('Drawing Note', ['wind', 'cast'], [{ kind: 'cleanse' }, wall(1.2)], { w: 2, cd: 3, on: 'ally' }),
      spit: m('Venom Spit', VENOM, [hit(0.6), poison(0.25)], { w: 3 }),
    },
  }),
  enemy({
    id: 'sessik', ch: 1, role: 'boss', name: 'Sessik', title: 'the Coiled', color: '#2f6b4f', art: 'enemy-snake',
    description: 'Leader of the snake tribe. He robs everyone who walks this road, and he enjoys it.',
    hp: 4.1, str: 1.28, footing: 7, speed: 9, marks: 30, guaranteedLoot: 'guard3', loot: [{ itemId: 'guard2', chance: 0.16 }, { itemId: 'speed2', chance: 0.12 }],
    moves: {
      spit: m('Venom Spit', VENOM, [hit(0.5), poison(0.3)]),
      fang: m('Fang Strike', BITE, [hit(1, vs('poison', 0.15))]),
      constrict: m('Constrict', ['charge', 'charge'], [hit(1.1), put('speedDown', 2, 0.3)]),
      coil: m('Coiling Strike', HEAVY, [hit(2.7)], { windup: true }),
      flood: m('Venom Flood', ['venom', 'aoe'], [hit(0.55), poison(0.24)], { on: 'allEnemies' }),
      burst: m('Boil the Blood', ['venom', 'charge'], [hit(0.7), burst(1.25)]),
    },
    pattern: ['spit', 'fang', 'coil', 'constrict'],
    phases: [{
      atPct: 0.5, name: 'Shed Skin', line: 'You only cut the old skin, boy.',
      effects: [wall(4, 3), self('strengthUp', 99, 0.15), call('adder', 2)],
      pattern: ['flood', 'burst', 'coil', 'constrict'],
    }],
  }),

  // ---------- Chapter 2: Spider ----------
  enemy({
    id: 'broodling', ch: 2, role: 'beast', name: 'Broodling', color: '#4a4058', art: 'beast-spider', scale: 0.55,
    description: 'Small, quick, and never alone.',
    hp: 0.4, str: 0.7, footing: 2, speed: 13, loot: drops('speed1', 'instinct1', 0.01),
    moves: {
      nip: m('Nip', BITE, [hit(0.9, vs('speedDown', 0.4))], { w: 3 }),
      thread: m('Sticky Thread', ['web', 'venom'], [hit(0.4), put('speedDown', 2, 0.25)], { w: 2, cd: 2, ai: { targetLacksStatus: 'speedDown' } }),
      swarm: m('Swarm Over', ['pack', 'charge'], [hit(0.4, { hits: 2 })], { w: 2, cd: 2 }),
    },
  }),
  enemy({
    id: 'webSkulker', ch: 2, role: 'trapper', name: 'Broken Pack Weaver', color: '#5a4a78', art: 'enemy-spider',
    description: 'It does not chase. It slows you, and then it closes the web.',
    hp: 1, footing: 4, speed: 10, loot: drops('instinct2', 'guard2'),
    moves: {
      bite: m('Bite', BITE, [hit(0.95)], { w: 2 }),
      snare: m('Web Snare', ['web', 'venom'], [hit(0.5), put('speedDown', 3, 0.3)], { w: 4, cd: 1, ai: { targetLacksStatus: 'speedDown' } }),
      bind: m('Closing Web', ['web', 'cast'], [hit(0.6), { kind: 'stunIf', status: 'speedDown' }], { w: 6, cd: 3, ai: { targetHasStatus: 'speedDown' } }),
      silk: m('Silk Shield', ['shield', 'cast'], [wall(1.8)], { w: 2, cd: 3, on: 'ally' }),
      needles: m('Barbed Web', ['web', 'cast'], [thorns(0.3), wall(1)], { w: 2, cd: 4, on: 'self', ai: { selfLacksStatus: 'thorns' } }),
    },
  }),
  enemy({
    id: 'widowStalker', ch: 2, role: 'striker', name: 'Widow Stalker', color: '#3f3358', art: 'enemy-spider',
    description: 'Bigger and patient. It eats whatever the web has already caught.',
    hp: 1.12, footing: 5, speed: 9, loot: drops('strength2', 'vitality2'),
    moves: {
      bite: m('Widow Bite', BITE, [hit(1, vs('speedDown', 0.5))], { w: 3 }),
      drain: m('Draining Bite', ['drain', 'venom'], [hit(0.85, { drainPct: 0.8 })], { w: 3, cd: 2, ai: { healthBelowPct: 0.85 } }),
      pounce: m('Web Pounce', HEAVY, [hit(2.3)], { w: 3, cd: 3, windup: true }),
      dance: m('Hunger Dance', ['rampage', 'cast'], [frenzy(0.35), self('speedUp', 3, 0.2)], { w: 2, cd: 5, on: 'self', ai: { healthBelowPct: 0.6 } }),
    },
  }),
  enemy({
    id: 'silkMother', ch: 2, role: 'mender', name: 'Silk Tender', color: '#7a6a92', art: 'enemy-spider',
    description: 'It wraps the wounded, and the wounded come back whole.',
    hp: 0.92, str: 0.85, footing: 4, speed: 8, loot: drops('vitality2', 'instinct2'),
    moves: {
      wrap: m('Mending Silk', ['heal', 'cast'], [mend(2.4), { kind: 'status', status: 'regen', duration: 2, magnitude: 0.5, scaling: 'strength', target: 'target' }], { w: 6, cd: 2, on: 'ally', ai: { allyHealthBelowPct: 0.7, priority: true } }),
      hatch: m('Call the Brood', ['summon', 'cast'], [call('broodling', 1)], { w: 4, cd: 4, on: 'self', ai: { fewerThanAllies: 2 } }),
      unpick: m('Unpick the Thread', ['wind', 'cast'], [{ kind: 'cleanse' }, put('speedUp', 2, 0.3)], { w: 1, cd: 4, on: 'ally' }),
      snare: m('Web Snare', ['web', 'venom'], [hit(0.6), put('speedDown', 2, 0.3)], { w: 3 }),
    },
  }),
  enemy({
    id: 'vethra', ch: 2, role: 'boss', name: 'Vethra', title: 'the Weaver', color: '#2e2440', art: 'enemy-spider',
    description: 'Leader of the spider tribe in the webbed forest. Nobody who comes to him is allowed to leave.',
    hp: 3.7, str: 1.14, footing: 6, speed: 10, marks: 50, guaranteedLoot: 'speed4', loot: [{ itemId: 'speed3', chance: 0.14 }, { itemId: 'instinct3', chance: 0.1 }],
    moves: {
      cast: m('Cast the Net', ['web', 'aoe'], [hit(0.45), put('speedDown', 2, 0.3)], { on: 'allEnemies' }),
      bind: m('Closing Web', ['web', 'cast'], [hit(0.7), { kind: 'stunIf', status: 'speedDown' }]),
      drain: m('Draining Embrace', ['drain', 'venom'], [hit(1, { drainPct: 0.8, ...vs('speedDown', 0.3) })]),
      strike: m("Widowmaker's Strike", HEAVY, [hit(3.1)], { windup: true }),
      fang: m('Fang Strike', BITE, [hit(1.05), poison(0.24)]),
      unspool: m('Unspool', ['skull', 'charge'], [{ kind: 'purge' }, hit(0.8), put('rot', 2, 0.4)]),
    },
    pattern: ['cast', 'bind', 'fang', 'strike'],
    phases: [
      { atPct: 0.65, name: 'The Nursery', line: 'Hush. You will wake the children.', effects: [call('broodling', 2)], pattern: ['cast', 'drain', 'strike', 'bind'] },
      { atPct: 0.32, name: 'Silk Cocoon', line: 'Let me rest a moment. Then I will finish you.', effects: [{ kind: 'status', status: 'guard', duration: 2, magnitude: 7, extra: 1, scaling: 'strength', target: 'self' }], pattern: ['fang', 'cast', 'strike', 'unspool', 'drain'] },
    ],
  }),

  // ---------- Chapter 3: Crocodile ----------
  enemy({
    id: 'mudjaw', ch: 3, role: 'beast', name: 'Mudjaw', color: '#6d6440', art: 'beast-crocodile', scale: 0.72,
    description: 'You see the eyes first. That is already too late.',
    hp: 0.66, str: 0.98, footing: 3, speed: 5, loot: drops('vitality2', 'guard1', 0.012),
    moves: {
      snap: m('Snap', BITE, [hit(1)], { w: 3 }),
      lunge: m('River Lunge', HEAVY, [hit(2.1)], { w: 3, cd: 3, windup: true }),
      wallow: m('Wallow', ['shield', 'cast'], [self('armor', 2, 0.3)], { w: 1, cd: 4, on: 'self', ai: { selfLacksStatus: 'armor' } }),
    },
  }),
  enemy({
    id: 'snapper', ch: 3, role: 'guardian', name: 'Broken Pack Snapper', color: '#6b7a5e', art: 'enemy-crocodile',
    description: 'Hide like river stone. It plants itself in front of the others and dares you to move it.',
    hp: 0.96, str: 0.96, footing: 5, speed: 7, armor: 0.3, loot: drops('vitality2', 'guard2'),
    moves: {
      bulwark: m('Bulwark', ['shield', 'cast'], [self('protect', 1, 1), wall(1.3)], { w: 6, cd: 2, on: 'self', ai: { hasAllies: true, selfLacksStatus: 'protect' } }),
      bite: m('Crushing Bite', BITE, [hit(1.05)], { w: 3 }),
      sweep: m('Tail Sweep', ['charge', 'aoe'], [hit(0.7)], { w: 2, cd: 2, on: 'allEnemies' }),
      ridge: m('Raise the Ridge', ['resolve', 'cast'], [thorns(0.35)], { w: 3, cd: 4, on: 'self', ai: { selfLacksStatus: 'thorns' } }),
    },
  }),
  enemy({
    id: 'strangler', ch: 3, role: 'striker', name: 'River Strangler', color: '#556b4f', art: 'enemy-crocodile',
    description: 'It does not need to be fast when the grip does not let go.',
    hp: 1.05, str: 1.02, footing: 5, speed: 6, armor: 0.1, loot: drops('strength2', 'speed2'),
    moves: {
      grip: m('Vice Grip', ['shadow', 'venom'], [hit(0.7), put('speedDown', 2, 0.35), put('weaken', 2, 0.15)], { w: 3, cd: 1, ai: { targetLacksStatus: 'speedDown' } }),
      roll: m('Death Roll', ['charge', 'charge'], [hit(0.5, { hits: 3, ...vs('speedDown', 0.35) })], { w: 3 }),
      drag: m('Drag Under', HEAVY, [hit(2.3, { drainPct: 0.6 })], { w: 3, cd: 4, windup: true }),
      wring: m('Wring Out', ['weaken', 'strike'], [hit(0.8), { kind: 'stealSpirit', amount: 7 }], { w: 2, cd: 2, ai: { targetHasStatus: 'weaken' } }),
    },
  }),
  enemy({
    id: 'siltCaller', ch: 3, role: 'mender', name: 'Silt Caller', color: '#7d8a66', art: 'enemy-crocodile',
    description: 'It speaks to the river, and the river closes wounds.',
    hp: 0.68, str: 0.85, footing: 4, speed: 8, armor: 0.1, loot: drops('instinct2', 'guard2'),
    moves: {
      tide: m('Healing Silt', ['heal', 'cast'], [mend(1.45)], { w: 5, cd: 2, on: 'allAllies', ai: { allyHealthBelowPct: 0.75, priority: true } }),
      harden: m('Mud Armor', ['shield', 'cast'], [put('armor', 2, 0.4)], { w: 3, cd: 3, on: 'ally' }),
      mire: m('Mire', ['web', 'venom'], [hit(0.7), put('speedDown', 2, 0.3)], { w: 3 }),
      wash: m('Wash the Wound', ['wind', 'cast'], [{ kind: 'cleanse' }, { kind: 'status', status: 'regen', duration: 2, magnitude: 0.4, scaling: 'strength', target: 'target' }], { w: 2, cd: 4, on: 'ally' }),
    },
  }),
  enemy({
    id: 'drevik', ch: 3, role: 'boss', name: 'Drevik', title: 'the Drowned', color: '#425440', art: 'enemy-crocodile',
    description: 'Leader of the crocodile tribe on the river road. He drowned his own brothers for it, and it was not enough.',
    hp: 3.35, str: 1.2, footing: 7, speed: 8, armor: 0.25, marks: 65, guaranteedLoot: 'vitality5', loot: [{ itemId: 'guard3', chance: 0.14 }, { itemId: 'vitality3', chance: 0.1 }],
    moves: {
      clamp: m('Clamp Down', ['shadow', 'charge'], [hit(0.9), put('speedDown', 2, 0.35)]),
      sweep: m('Undertow', ['charge', 'aoe'], [hit(0.75)], { on: 'allEnemies' }),
      roll: m('Death Roll', ['charge', 'charge'], [hit(0.45, { hits: 3, ...vs('speedDown', 0.4) })]),
      drag: m('Drag Under', HEAVY, [hit(3, { drainPct: 0.5 })], { windup: true }),
      ridge: m('Drowned Ridge', ['resolve', 'cast'], [thorns(0.35), wall(1.4)], { on: 'self' }),
    },
    pattern: ['clamp', 'roll', 'sweep', 'drag'],
    phases: [
      { atPct: 0.6, name: 'The River Rises', line: 'You are standing in my river.', effects: [self('armor', 3, 0.5), call('mudjaw', 1)], pattern: ['ridge', 'sweep', 'drag', 'clamp', 'roll'] },
      { atPct: 0.28, name: 'Drowning Hunger', line: 'Come down here with me.', effects: [self('strengthUp', 99, 0.25)], pattern: ['clamp', 'roll', 'drag'] },
    ],
  }),

  // ---------- Chapter 4: Vulture ----------
  enemy({
    id: 'carrionBird', ch: 4, role: 'beast', name: 'Carrion Bird', color: '#8a6d4a', art: 'beast-vulture', scale: 0.62,
    description: 'It only lands when it thinks you are finished.',
    hp: 0.42, str: 0.7, footing: 2, speed: 14, loot: drops('speed2', 'instinct2', 0.012),
    moves: {
      peck: m('Peck', BITE, [hit(0.95, { execute: { belowPct: 0.4, bonus: 0.6 } })], { w: 3 }),
      tear: m('Tear Open', ['slash', 'charge'], [hit(0.6), bleed(0.26)], { w: 2, cd: 1 }),
      circle: m('Circle Lower', ['wind', 'cast'], [self('blur', 9, 1)], { w: 1, cd: 4, on: 'self' }),
    },
  }),
  enemy({
    id: 'picker', ch: 4, role: 'thief', name: 'Broken Pack Picker', color: '#9c6b52', art: 'enemy-vulture',
    description: 'It does not start fights. It takes what you need to finish them.',
    hp: 1, footing: 4, speed: 11, loot: drops('speed3', 'instinct3'),
    moves: {
      peck: m('Peck', BITE, [hit(1)], { w: 2 }),
      pilfer: m('Pick Clean', ['drain', 'strike'], [hit(0.7), { kind: 'stealSpirit', amount: 11 }], { w: 4, cd: 2 }),
      curse: m('Carrion Curse', ['skull', 'cast'], [put('rot', 3, 0.6), put('weaken', 3, 0.18)], { w: 3, cd: 2, ai: { targetLacksStatus: 'rot' } }),
      scatter: m('Scatter the Bones', ['feather', 'aoe'], [hit(0.45), put('speedDown', 2, 0.2)], { w: 2, cd: 3, on: 'allEnemies' }),
    },
  }),
  enemy({
    id: 'carrionStalker', ch: 4, role: 'striker', name: 'Carrion Stalker', color: '#7a4a3c', art: 'enemy-vulture',
    description: 'It opens a wound, then circles until the wound has done its part.',
    hp: 1.1, footing: 5, speed: 10, loot: drops('strength3', 'guard3'),
    moves: {
      rake: m('Talon Rake', ['pounce', 'strike'], [hit(0.8), bleed(0.28)], { w: 4 }),
      feast: m('Feast', ['drain', 'venom'], [hit(0.9, { drainPct: 0.8, ...vs('bleed', 0.25) })], { w: 5, cd: 2, ai: { targetHasStatus: 'bleed' } }),
      drop: m('The Drop', HEAVY, [hit(2.3, { execute: { belowPct: 0.35, bonus: 0.4 } })], { w: 3, cd: 4, windup: true }),
      frenzy: m('Smell of Blood', ['rampage', 'cast'], [frenzy(0.4)], { w: 3, cd: 5, on: 'self', ai: { selfLacksStatus: 'frenzy' } }),
    },
  }),
  enemy({
    id: 'boneCaller', ch: 4, role: 'mender', name: 'Bone Caller', color: '#b09070', art: 'enemy-vulture',
    description: 'It rattles, and the sky fills. Silence it before the flock settles in.',
    hp: 0.8, str: 0.85, footing: 4, speed: 9, loot: drops('instinct3', 'vitality3'),
    moves: {
      flock: m('Call the Flock', ['summon', 'cast'], [call('carrionBird', 1)], { w: 6, cd: 3, on: 'self', ai: { fewerThanAllies: 3 } }),
      feed: m('Share the Kill', ['heal', 'cast'], [mend(1.8)], { w: 4, cd: 2, on: 'allAllies', ai: { allyHealthBelowPct: 0.65 } }),
      wind: m('Carrion Wind', ['skull', 'aoe'], [hit(0.55), put('rot', 2, 0.5)], { w: 3, on: 'allEnemies' }),
      rattle: m('Death Rattle', ['skull', 'cast'], [put('undying', 1, 1)], { w: 5, cd: 6, on: 'ally', ai: { allyHealthBelowPct: 0.35 } }),
    },
  }),
  enemy({
    id: 'skarrow', ch: 4, role: 'boss', name: 'Skarrow', title: 'the Unburied', color: '#5e3a34', art: 'enemy-vulture',
    description: 'Leader of the vulture tribe. To him everyone is prey that has not fallen yet, and he does not like to remember that he was ever anything else.',
    hp: 3.75, str: 1.42, footing: 5, speed: 12, marks: 80, guaranteedLoot: 'instinct5', loot: [{ itemId: 'instinct4', chance: 0.14 }, { itemId: 'strength4', chance: 0.1 }],
    moves: {
      curse: m('Carrion Curse', ['skull', 'aoe'], [hit(0.4), put('rot', 3, 0.6)], { on: 'allEnemies' }),
      rake: m('Talon Rake', ['pounce', 'strike'], [hit(0.9), bleed(0.26)]),
      pick: m('Pick Clean', ['drain', 'strike'], [hit(0.8), { kind: 'stealSpirit', amount: 14 }]),
      feast: m('Feast', ['drain', 'venom'], [hit(1, { drainPct: 0.7, ...vs('bleed', 0.25) })]),
      drop: m('The Long Drop', HEAVY, [hit(4.7, { execute: { belowPct: 0.4, bonus: 0.5 } })], { windup: true }),
      frenzy: m('Feeding Frenzy', ['rampage', 'cast'], [frenzy(0.45, 3)], { on: 'self' }),
      open: m('Open the Carcass', ['slash', 'charge'], [hit(0.7), burst(1.3)]),
    },
    pattern: ['curse', 'rake', 'feast', 'drop'],
    phases: [
      { atPct: 0.62, name: 'The Flock Gathers', line: 'They can smell how close you are.', effects: [call('carrionBird', 2)], pattern: ['frenzy', 'rake', 'drop', 'pick', 'curse'] },
      { atPct: 0.3, name: 'Unburied', line: 'I have already died once. It did not take.', effects: [self('regen', 5, 1.0, { scaling: 'strength' }), self('strengthUp', 99, 0.15)], pattern: ['rake', 'feast', 'open', 'drop', 'pick'] },
    ],
  }),

  // ---------- Chapter 5: Raven ----------
  enemy({
    id: 'omenRaven', ch: 5, role: 'beast', name: 'Omen Raven', color: '#3c3a4a', art: 'beast-raven', scale: 0.55,
    description: 'Where it looks, the others strike.',
    hp: 0.42, str: 0.7, footing: 2, speed: 19, loot: drops('speed3', 'strength2', 0.012),
    moves: {
      peck: m('Peck', BITE, [hit(0.9)], { w: 2 }),
      omen: m('Ill Omen', ['skull', 'cast'], [put('marked', 2, 0.3)], { w: 4, cd: 2, ai: { targetLacksStatus: 'marked' } }),
      mock: m('Mocking Call', ['weaken', 'cast'], [put('weaken', 2, 0.15)], { w: 1, cd: 3 }),
    },
  }),
  enemy({
    id: 'talon', ch: 5, role: 'striker', name: 'Broken Pack Talon', color: '#2f2f45', art: 'enemy-raven',
    description: 'Gone before you finish deciding it was really there.',
    hp: 0.95, str: 1.06, footing: 4, speed: 17, loot: drops('speed3', 'vitality3'),
    moves: {
      flurry: m('Talon Flurry', ['feather', 'strike'], [hit(0.38, { hits: 3, ...vs('marked', 0.15) })], { w: 4 }),
      smoke: m('Feather Smoke', ['feather', 'cast'], [self('blur', 9, 1)], { w: 3, cd: 4, on: 'self', ai: { selfLacksStatus: 'blur' } }),
      first: m('First Strike', ['shadow', 'charge'], [hit(1.25, vs('marked', 0.5))], { w: 3, cd: 2 }),
      pluck: m('Pluck', ['drain', 'strike'], [hit(0.7), { kind: 'stealSpirit', amount: 9 }], { w: 2, cd: 3 }),
    },
  }),
  enemy({
    id: 'shadowwing', ch: 5, role: 'striker', name: 'Shadowwing Raider', color: '#26243a', art: 'enemy-raven',
    description: 'Bigger, bolder. By the time its shadow reaches you, so has it.',
    hp: 1.05, str: 1.05, footing: 5, speed: 15, loot: drops('guard3', 'instinct3'),
    moves: {
      slash: m('Talon Strike', BITE, [hit(1.1)], { w: 3 }),
      dive: m('Feeding Dive', ['drain', 'venom'], [hit(0.95, { drainPct: 0.7 })], { w: 3, cd: 2, ai: { healthBelowPct: 0.85 } }),
      night: m('Nightfall', HEAVY, [hit(2.8)], { w: 4, cd: 3, windup: true }),
      mantle: m('Mantle of Knives', ['resolve', 'cast'], [thorns(0.3), self('speedUp', 2, 0.2)], { w: 2, cd: 4, on: 'self', ai: { selfLacksStatus: 'thorns' } }),
    },
  }),
  enemy({
    id: 'whisperer', ch: 5, role: 'thief', name: 'Pack Whisperer', color: '#4a4468', art: 'enemy-raven',
    description: 'It names the thing protecting you, and then that thing is gone.',
    hp: 0.8, str: 0.9, footing: 4, speed: 13, loot: drops('instinct3', 'speed3'),
    moves: {
      strip: m('Unmake', ['skull', 'cast'], [{ kind: 'purge' }, hit(0.9)], { w: 3, cd: 1 }),
      peck: m('Black Beak', BITE, [hit(1)], { w: 2 }),
      hush: m('Hush', ['drain', 'aoe'], [hit(0.5), put('marked', 2, 0.25)], { w: 3, cd: 2, on: 'allEnemies' }),
      murmur: m('Murmur', CAST, [put('strengthUp', 3, 0.25)], { w: 3, cd: 4, on: 'allAllies', ai: { hasAllies: true } }),
      forget: m('Forget the Pain', ['wind', 'cast'], [{ kind: 'cleanse' }, put('blur', 9, 1)], { w: 2, cd: 4, on: 'ally' }),
    },
  }),
  enemy({
    id: 'corvath', ch: 5, role: 'boss', name: 'Corvath', title: 'the Unbound', color: '#1c1a2e', art: 'enemy-raven',
    description: 'Leader of the raven tribe and of the whole Broken Pack, and more raven than man. He feeds his people on other people’s wars, and Mahery’s father cost him one.',
    hp: 3.15, str: 1.22, footing: 8, speed: 18, marks: 100, guaranteedLoot: 'strength5', loot: [{ itemId: 'strength4', chance: 0.16 }, { itemId: 'speed4', chance: 0.12 }],
    moves: {
      storm: m('Feather Storm', ['feather', 'aoe'], [hit(0.6), put('marked', 2, 0.25)], { on: 'allEnemies' }),
      flurry: m('Talon Flurry', ['feather', 'strike'], [hit(0.4, { hits: 3, ...vs('marked', 0.1) })]),
      strip: m('Unmake', ['skull', 'cast'], [{ kind: 'purge' }, hit(0.9)]),
      dive: m('The Unbound Dive', HEAVY, [hit(3.1)], { windup: true }),
      swap: m('Not There', ['shadow', 'cast'], [{ kind: 'cleanse' }, self('blur', 9, 2)], { on: 'self' }),
      verdict: m('Raven\'s Verdict', ['skull', 'charge'], [hit(1, vs('marked', 0.6)), { kind: 'stealSpirit', amount: 10 }]),
    },
    pattern: ['storm', 'flurry', 'dive', 'strip'],
    phases: [
      { atPct: 0.65, name: 'Into the Dark', line: 'Swing at the shadows, then.', effects: [self('blur', 9, 2), call('omenRaven', 2)], pattern: ['flurry', 'storm', 'verdict', 'dive', 'strip'] },
      { atPct: 0.3, name: 'Unbound', line: 'No clan. No leash. No mercy.', effects: [self('blur', 9, 2), self('strengthUp', 99, 0.2), self('speedUp', 99, 0.2)], pattern: ['strip', 'dive', 'swap', 'storm', 'verdict', 'flurry'] },
    ],
  }),

  // ---------- Final chapter: the clan ----------
  enemy({
    id: 'clanSpirit', ch: 6, role: 'beast', name: 'Clan Spirit', color: '#8a2f2a', art: 'wolf', corrupted: true, scale: 0.8,
    description: 'A wolf of the clan. The gods never forbade this bond. It only does as the chief says.',
    hp: 0.5, str: 0.75, footing: 3, speed: 14,
    moves: {
      maul: m('Maul', ['pounce', 'charge'], [hit(1), bleed(0.22)], { w: 3 }),
      harry: m('Harry', BITE, [hit(0.8), put('speedDown', 2, 0.25)], { w: 2, cd: 1 }),
      howl: m('Answer the Howl', ['pack', 'cast'], [put('strengthUp', 2, 0.15)], { w: 1, cd: 4, on: 'allAllies', ai: { hasAllies: true } }),
    },
  }),
  enemy({
    id: 'clanWarrior', ch: 6, role: 'guardian', name: 'Clan Warrior', color: '#8b3a2f', art: 'clanWarrior', corrupted: true, scale: 1.05,
    description: "One of the old chief's own. He does not hate Mahery. He is only more afraid of Yorrun.",
    hp: 1, footing: 6, speed: 11, armor: 0.12, loot: drops('vitality4', 'guard4'),
    moves: {
      spear: m('Spear Thrust', BITE, [hit(1.1)], { w: 3 }),
      wall: m('Shield Wall', ['shield', 'cast'], [self('protect', 1, 1), wall(1.6)], { w: 4, cd: 3, on: 'self', ai: { hasAllies: true, selfLacksStatus: 'protect' } }),
      oath: m('Oathstrike', HEAVY, [hit(2.4)], { w: 3, cd: 3, windup: true }),
      brace: m('Set the Spear', ['resolve', 'cast'], [thorns(0.3), self('armor', 2, 0.25)], { w: 2, cd: 4, on: 'self', ai: { selfLacksStatus: 'thorns' } }),
    },
  }),
  enemy({
    id: 'clanElder', ch: 6, role: 'mender', name: 'Clan Elder', color: '#a35a3c', art: 'clanWarrior', corrupted: true,
    description: 'He taught Mahery the war songs. Now he sings them at him.',
    hp: 0.88, str: 0.85, footing: 5, speed: 9, loot: drops('instinct4', 'guard4'),
    moves: {
      song: m('War Song', CAST, [put('strengthUp', 3, 0.3)], { w: 4, cd: 4, on: 'allAllies', ai: { hasAllies: true } }),
      smoke: m('Healing Smoke', ['heal', 'cast'], [mend(1.7)], { w: 6, cd: 2, on: 'allAllies', ai: { allyHealthBelowPct: 0.7, priority: true } }),
      shame: m('Old Shame', ['weaken', 'venom'], [hit(0.7), put('weaken', 3, 0.2), put('rot', 2, 0.4)], { w: 3 }),
      oath: m('Oath of the Clan', ['blessing', 'cast'], [{ kind: 'cleanse' }, put('undying', 1, 1)], { w: 5, cd: 6, on: 'ally', ai: { allyHealthBelowPct: 0.35 } }),
    },
  }),
  enemy({
    id: 'yorrun', ch: 6, role: 'boss', name: 'Yorrun', title: 'the Old Chief', color: '#6e2620', art: 'oldChief', scale: 1.25,
    description: 'Chief for longer than Mahery has been alive. The gods never forbade his bond, but his wolf was killed when he was young, and he has been alone since. He killed Mahery’s father for sparing an enemy.',
    hp: 3.3, str: 1.13, footing: 11, speed: 15, armor: 0.1, marks: 150, guaranteedLoot: 'guard5', loot: [{ itemId: 'strength5', chance: 0.22 }, { itemId: 'guard5', chance: 0.17 }],
    moves: {
      bite: m('Direwolf Bite', BITE, [hit(0.9), bleed(0.22)]),
      mercy: m('No Mercy', ['skull', 'aoe'], [hit(0.45), put('weaken', 3, 0.18), put('rot', 3, 0.5)], { on: 'allEnemies' }),
      pack: m('Old Pack Instinct', ['pack', 'charge'], [hit(1.1, vs('bleed', 0.25))]),
      judge: m("The Chief's Judgment", HEAVY, [hit(3.1)], { windup: true }),
      roar: m("Chief's Roar", CAST, [self('strengthUp', 3, 0.2), wall(2)], { on: 'self' }),
      old: m('Reopen Old Wounds', ['slash', 'charge'], [hit(0.7), burst(1.3)]),
      grief: m("The Lone Wolf's Grief", ['rampage', 'cast'], [frenzy(0.3, 3)], { on: 'self' }),
    },
    pattern: ['mercy', 'bite', 'pack', 'judge'],
    phases: [
      { atPct: 0.68, name: 'The Clan Answers', line: 'You are not my blood. They are.', effects: [call('clanSpirit', 2)], pattern: ['roar', 'judge', 'bite', 'old', 'pack'] },
      { atPct: 0.32, name: 'The Old Wolf', line: 'I buried your father standing. I will do you the same.', effects: [self('undying', 2, 1), self('strengthUp', 99, 0.2), self('regen', 3, 0.7, { scaling: 'strength' })], pattern: ['judge', 'grief', 'bite', 'mercy', 'old', 'pack'] },
    ],
  }),
];

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(ROSTER.map((e) => [e.id, e]));

export function getEnemy(id: string): EnemyDef {
  const e = ENEMIES[id];
  if (!e) throw new Error(`Unknown enemy: ${id}`);
  return e;
}
