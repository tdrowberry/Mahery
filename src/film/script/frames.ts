import { film, type Clan, type Kit } from '../kit';
import type { Act, Shot } from '../types';

// Shots that stand behind menus: pieces of the film itself, framed to leave room for the words. On a
// wide screen the words go to one side; on a phone held upright the film keeps to the top.

type Frame = [number, number, number];
const ANYWHERE = { via: 'dissolve', viaMs: 1900, ms: 14000 } as const;
/** a slow push with the subject right of the middle on a wide screen (`side` -1: left of it) */
const aside = (tall: boolean, side = 1, y = 0.5, h = 0.9): { from: Frame; end: Frame } => (tall ? { from: [0.5, 0.5, 1], end: [0.5, y, 0.9] } : { from: [0.5 - side * 0.14, y, h], end: [0.5 - side * 0.13, y, h * 0.92] });

const LAIR: Record<Clan, [string, Partial<Shot>]> = {
  snake: ['c1h', {}], spider: ['c2i', {}], crocodile: ['c3j', { look: 'filmRiver' }], vulture: ['c4m', { look: 'filmRiver', snow: 0.5 }], raven: ['c5i', {}],
};

export function titleReel(k: Kit, tall: boolean, enemy: Clan): Shot[] {
  const [lair, how] = LAIR[enemy];
  return [
    film('p15', { ...ANYWHERE, via: 'black', viaMs: 2600, ...aside(tall, 0.6, 0.5, 0.96) }),
    k.beast('day', { ...ANYWHERE, ...aside(tall, 1, 0.47) }),
    film(lair, { ...ANYWHERE, ...how, ...aside(tall, 1, 0.47) }),
    film('c1b', { ...ANYWHERE, ...aside(tall, 1, 0.46) }),
    film('c4a', { ...ANYWHERE, snow: 0.3, ...aside(tall, 0.8, 0.52, 0.94) }),
  ];
}

/** The animal comes out of the dark, eyes first. */
export const bondShot = (k: Kit, tall: boolean): Shot[] => [k.beast('dark', { via: 'dissolve', viaMs: 650, look: 'filmNight', ...(tall ? {} : { from: [0.62, 0.5, 0.96] as Frame, end: [0.61, 0.49, 0.86] as Frame }) })];
export const BOND_ACTS: Act[] = [{ do: 'cue', cue: 'breath', at: 100, v: 0.8 }, { do: 'fx', fx: 'light', x: 0.45, y: 0.7, n: 10, at: 700, color: [0.6, 0.8, 1] }];

/** After a fight: the animal, where it happened. */
export const wonShot = (k: Kit, chapter: number, tall: boolean): Shot[] => [
  k.beast(chapter === 4 ? 'snow' : chapter === 6 ? 'night' : 'day', { via: 'black', viaMs: 900, ms: 14000, snow: chapter === 4 ? 0.3 : 0, look: chapter === 2 ? 'filmWood' : chapter === 3 ? 'filmRiver' : chapter === 5 ? 'filmBlack' : chapter === 6 ? 'filmFire' : 'film', ...aside(tall, -1, 0.47) }),
];

/** The country a chapter crosses. */
const COUNTRY = ['c1a', 'c2e', 'c3a', 'c4a', 'c5a', 'f01'];
export const mapShot = (chapter: number): Shot[] => [film(COUNTRY[chapter - 1] ?? 'c1a', { via: 'dissolve', viaMs: 900, end: [0.5, 0.5, 0.94], ms: 24000, ease: 'inOut', snow: chapter === 4 ? 0.3 : 0, hand: 0.2 })];

/** What each answer would mean, while the player is still thinking about it. */
export const FATES: Record<'kill' | 'banish', Shot[]> = {
  kill: [film('f14', { look: 'filmFire', via: 'dissolve', viaMs: 700, end: [0.5, 0.45, 0.8], ms: 16000 })],
  banish: [film('e04', { via: 'dissolve', viaMs: 700, from: [0.5, 0.52, 0.86], end: [0.5, 0.5, 1], ms: 16000 })],
};
