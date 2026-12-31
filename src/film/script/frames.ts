import { at, face, film, on, type Clan, type Frame, type Kit } from '../kit';
import type { PlaceId } from '../looks';
import type { Act, Shot } from '../types';

// Shots that stand behind menus: pieces of the film itself, framed to leave room for the words. On a
// wide screen the words go to one side; on a phone held upright the film keeps to the top.

const ANYWHERE = { via: 'dissolve', viaMs: 1900, ms: 14000 } as const;
/** a slow push with the subject right of the middle on a wide screen (`side` -1: left of it) */
const aside = (tall: boolean, side = 1, y = 0.5, h = 0.9): { from: Frame; end: Frame } => (tall ? { from: [0.5, 0.5, 1], end: [0.5, y, 0.9] } : { from: [0.5 - side * 0.14, y, h], end: [0.5 - side * 0.13, y, h * 0.92] });
/** where a menu's one figure stands: in the middle of a phone, and clear of the words on a wide screen */
const spot = (tall: boolean, side = 1) => (tall ? 0.5 : 0.5 + side * 0.2);
const slow = { ...ANYWHERE, end: [0.5, 0.49, 0.93] as Frame };

const LAIR: Record<Clan, [who: string, where: PlaceId]> = { snake: ['sessik', 'gulch'], spider: ['vethra', 'wood'], crocodile: ['drevik', 'river'], vulture: ['skarrow', 'icenight'], raven: ['corvath', 'ridge'] };

export function titleReel(k: Kit, tall: boolean, enemy: Clan): Shot[] {
  const [chief, where] = LAIR[enemy], x = spot(tall);
  return [
    film('p15', { ...ANYWHERE, via: 'black', viaMs: 2600, ...aside(tall, 0.6, 0.5, 0.96) }),
    on('valley', [k.me(x, 'near', { look: -1 })], slow),
    on(where, [face(chief, x, 'near', { look: -1, glow: [0.8, 0.12, 0.06] })], slow),
    on('camp', [k.mate(x, 'near', { look: -1 })], slow),
    at('n-snow', 'ice', [k.beside(x + (tall ? 0.24 : 0.17), 0.4, { look: -1, y: 0.92 }), k.meAt(x, 0.4, { view: 'b', y: 0.92 })], { ...slow, from: [0.5, 0.56, 0.86], end: [0.5, 0.55, 0.78] }),
  ];
}

/** Something is there, and that is all he can see. Which animal it is, the player says; it steps out into the light in the scene after. */
export const bondShot = (k: Kit | null, tall: boolean): Shot[] => (k
  ? [film('n-grass', { via: 'dissolve', viaMs: 420, look: 'film', ms: 16000, hand: 0.3, depth: 1, from: [0.5, 0.5, 1], end: [0.5, 0.49, 0.93],
    cast: [k.mate(tall ? 0.5 : 0.34, 'near', { view: 'f', look: 1, y: 0.47, h: k.mate(0).h * 0.92, dark: 0.62, light: [0.62, 0.74, 1], glow: [0.62, 0.36, 0.06] })] })]
  : [film(tall ? 'n-eyes' : 'p13', { via: 'dissolve', viaMs: 700, look: 'filmNight', lit: 'grass', ms: 16000, hand: 0.3, depth: 1, fore: null, ...(tall ? { full: true, at: [0.3, 0.5] as [number, number], from: [0.5, 0.5, 1], end: [0.5, 0.49, 0.93] } : { from: [0.2, 0.74, 0.42], end: [0.2, 0.735, 0.39] }),
    cast: [{ who: 'eyes', view: 'f', x: tall ? 0.3 : 0.2, y: tall ? 0.42 : 0.73, h: tall ? 0.075 : 0.11, face: true, light: [1.5, 1.35, 1.05], glow: [0.5, 0.28, 0.04] }] })]);
export const BOND_ACTS: Act[] = [{ do: 'cue', cue: 'breath', at: 100, v: 0.8 }];

/** After a fight: the animal, where it happened. */
export const wonShot = (k: Kit, chapter: number, tall: boolean): Shot[] => [
  on(({ 2: 'wood', 3: 'river', 4: 'ice', 5: 'black', 6: 'camp' } as const)[chapter as 2] ?? 'gulch', tall ? [k.mate(0.5, 'near', { view: 'f' })] : [k.me(0.13, 'mid'), k.mate(0.4, 'mid', { look: 1 })], { via: 'black', viaMs: 900, ms: 14000 }),
];

/** The country a chapter crosses, with nobody in it: the map and the camp are laid over it. */
const COUNTRY: [string, PlaceId][] = [['c1a', 'gulch'], ['c2e', 'wood'], ['c3a', 'river'], ['n-snow', 'ice'], ['c5a', 'black'], ['f01', 'camp']];
export const mapShot = (_: Kit, chapter: number): Shot[] => { const [clip, lit] = COUNTRY[chapter - 1] ?? COUNTRY[0]; return [at(clip, lit, [], { via: 'dissolve', viaMs: 900, end: [0.5, 0.5, 0.94], ms: 24000, ease: 'inOut', hand: 0.2 })]; };

/** What each answer would mean, while the player is still thinking about it. */
export const FATES: Record<'kill' | 'banish', Shot[]> = {
  kill: [on('campfire', [face('yorrun', 0.5, 'close', { head: 10, lids: 0.6, look: -1 })], { via: 'dissolve', viaMs: 700, end: [0.5, 0.47, 0.86], ms: 16000 })],
  banish: [film('e04', { via: 'dissolve', viaMs: 700, from: [0.5, 0.52, 0.86], end: [0.5, 0.5, 1], ms: 16000 })],
};
