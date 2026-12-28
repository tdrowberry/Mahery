import { eyesOf, faceCam, foe, grass, KIN, shot, yorrun, type Clan, type Kit } from '../kit';
import type { LookId } from '../looks';
import type { Act, Cam, Shot } from '../types';

// Shots that stand behind menus. Each leaves room for the words: to one side on a wide screen,
// underneath on a phone held upright.

type Extra = Partial<Omit<Shot, 'look' | 'cam'>>;
/** Point the camera at a spot, `h` people tall, with the subject `side` of the middle (-1 left, 1 right). */
const place = ([x, y]: [number, number], h: number, side: number, tall: boolean): Cam => (tall ? { x, y: y - h * 0.24, h: h * 0.4, w: h * 0.56 } : { x: x - side * h * 0.42, y, h, w: h * 1.5 });

const LAIR: Record<Clan, [LookId, Extra]> = {
  snake: ['hollow', { look2: 0.7 }], spider: ['webHollow', { look2: 0.4 }], crocodile: ['riverDeep', { look2: 0.4 }], vulture: ['iceStorm', { snow: 1.2, wind: 1.6 }], raven: ['perch', { look2: 0.55 }],
};

export function titleReel(k: Kit, tall: boolean, enemy: Clan): Shot[] {
  const via = { via: 'dissolve', viaMs: 1900, ms: 14000, ease: 'out' } as const;
  const at = (p: [number, number], a: number, b: number, side = 1) => ({ cam: place(p, a, side, tall), to: place(p, b, side * 0.92, tall) });
  const two = at([0.34, 1.3], 4.6, 3.7), m = k.mate(0, { face: -1, glow: 0.35 }), eye = eyesOf(m), size = (k.mateCam(m).h) * 1.35, me = k.me(0), f = foe(enemy, 0, { dim: 0.62, glow: 0.8 }), [lair, how] = LAIR[enemy];
  const near = at(eye, size, size * 0.8), mine = at(eyesOf(me), 0.72, 0.52), its = at(eyesOf(f), 0.78, 0.56), far = at([0.3, 1.15], 6.4, 5.2);
  return [
    k.make('title', two.cam, { ...via, via: 'black', viaMs: 2600, to: two.to, hz: 0.8, wind: 1, cast: { me: k.back(0, { face: 1, dim: 0.07 }), mate: k.mate(0.95, { face: -1, dim: 0.07, d: 0.15 }) }, plates: grass(0.02, tall ? 0.12 : 0.22) }),
    k.make('roadNight', near.cam, { ...via, to: near.to, look2: 0.35, cast: { mate: m } }),
    shot(lair, its.cam, { ...via, to: its.to, ...how, cast: { foe: f } }),
    shot('tellingFire', mine.cam, { ...via, to: mine.to, look2: 0.6, wind: 0.7, fire: [{ x: -0.62, y: 0.5, d: -0.2, s: 0.4, bare: true }], cast: { me } }),
    k.make('ice', far.cam, { ...via, to: far.to, snow: 0.8, wind: 1.5, hz: 0.42, cast: { me: k.back(0, { face: 1, dim: 0.5 }), mate: k.mate(0.9, { face: 1, dim: 0.5, d: 0.3 }) } }),
  ];
}

/** The animal comes out of the dark: first the eyes, then the rest. */
export const bondShot = (k: Kit, tall: boolean): Shot[] => {
  const h = Math.min(2.05, Math.max(1.32, k.tall * 1.34)), wide = Math.max(0.4, k.tall * 0.5), cam = place([tall ? 0.02 : -0.14 * h, h * (tall ? 0.42 : 0.33)], tall ? h * 1.25 : h, -0.6, tall);
  return [k.make('bonding', cam, {
    via: 'dissolve', viaMs: 650, hz: 0.56, look2: 0.4, wind: 0.6, soft: 0.3, plates: tall ? [] : grass(0.06, 0.2, 0.6),
    cast: { me: k.me(wide * 0.95, { d: 0.3, dim: 0 }), mate: k.mate(-wide * 0.72, { face: 1, glow: 1, dim: 0, d: -0.12 }) },
    to: { ...cam, h: cam.h * 0.93, w: cam.w! * 0.93 }, ms: 9000, ease: 'out',
  })];
};
export const BOND_ACTS: Act[] = [
  { do: 'cue', cue: 'breath', at: 100, v: 0.8 }, { do: 'dim', who: 'mate', v: 1.12, ms: 1300, at: 500 }, { do: 'glow', who: 'mate', v: 0.25, ms: 1600, at: 900 },
  { do: 'dim', who: 'me', v: 0.8, ms: 1500, at: 1300 }, { do: 'fx', fx: 'light', x: 0.1, n: 10, at: 700, color: [0.6, 0.8, 1] },
];

/** After a fight: the two of them, where it happened. */
const WON: LookId[] = ['gulchLow', 'webLight', 'farBank', 'ice', 'blackWood', 'camp'];
export const wonShot = (k: Kit, chapter: number, tall: boolean): Shot[] => {
  const cam = place([tall ? -0.2 : -0.36, tall ? 0.8 : 0.76], tall ? 2.6 : 2.1, -0.98, tall);
  return [k.make(WON[chapter - 1] ?? 'gulchLow', cam, {
    via: 'black', viaMs: 900, wind: 0.9, look2: 0.4, snow: chapter === 4 ? 0.6 : 0, cast: { me: k.me(0.28), mate: k.mate(-0.72, { face: 1, d: 0.2 }) }, plates: chapter === 4 || tall ? [] : grass(0.12, 0.24),
    to: { ...cam, h: cam.h * 0.86, w: cam.w! * 0.86, y: cam.y + 0.05 }, ms: 14000, ease: 'out',
  })];
};

/** The country a chapter crosses, with the two of them looking at how far there is to go. */
const COUNTRY: LookId[] = ['gulch', 'webWood', 'river', 'ice', 'blackWood', 'camp'];
export const mapShot = (k: Kit, chapter: number, figures: boolean): Shot[] => {
  const cam: Cam = { x: 0, y: 1.75, h: 4.6, w: 4.6 };
  return [k.make(COUNTRY[chapter - 1] ?? 'gulch', cam, {
    via: 'dissolve', viaMs: 900, hz: 0.42, soft: 0, hand: 0.35, wind: 0.8, snow: chapter === 4 ? 0.7 : 0,
    cast: figures ? { me: k.back(2.0, { face: -1, d: -1.1, dim: 0.16, blur: 0.12 }), mate: k.mate(2.85, { face: -1, d: -0.7, dim: 0.16, blur: 0.12 }) } : {},
    to: { ...cam, x: 0.12, h: 4.35 }, ms: 24000, ease: 'inOut',
  })];
};

const beaten = yorrun(0, { y: -0.42, bow: 8 });
/** What each answer would mean, while the player is still thinking about it. */
export const FATES: Record<'kill' | 'banish', Shot[]> = {
  kill: [shot('campNight', faceCam(beaten, 0.5, 0.3), { via: 'dissolve', viaMs: 700, look2: 0.6, fire: [{ x: -0.7, y: -0.3, d: 0.2, s: 0.5 }], cast: { foe: beaten },  to: faceCam(beaten, 0.38, 0.24), ms: 16000, ease: 'out' })],
  banish: [shot('roadDawn', { x: 0.1, y: 1.3, h: 3.4, w: 2.2 }, { via: 'dissolve', viaMs: 700, wind: 0.7, cast: { foe: { art: 'mahery-wolf-back', x: -0.35, size: 1.02, dim: 0.35, tint: KIN } }, plates: grass(0.1, 0.24), to: { x: 0.1, y: 1.4, h: 4, w: 2.6 }, ms: 16000, ease: 'out' })],
};
