import type { Key } from './puppets';

// How they act. An animal is filmed from head to foot in drawings of its own: each of them rears, buckles,
// kneels and hangs its head the way that animal does. A face acts in keys, and always in the same order as
// a real one: the eyes go first, then the brow, and the head comes after them.

export type Does = 'stand' | 'up' | 'down' | 'bow' | 'call' | 'buckle' | 'kneel' | 'lie' | 'rest' | 'step' | 'ready';
/** which of its 24 drawings shows each thing. `up` and `down` are one breath apart, on the same feet; a bird settles where the others kneel */
export const POSES: Record<string, Record<Does, number>> = {
  bear: { stand: 0, up: 1, down: 2, bow: 9, call: 7, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 13, ready: 16 },
  moose: { stand: 0, up: 0, down: 2, bow: 22, call: 7, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 14, ready: 19 },
  boar: { stand: 0, up: 1, down: 2, bow: 19, call: 16, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 20, ready: 15 },
  elk: { stand: 0, up: 1, down: 2, bow: 22, call: 12, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 13, ready: 19 },
  platypus: { stand: 0, up: 1, down: 3, bow: 16, call: 7, buckle: 9, kneel: 10, lie: 10, rest: 11, step: 14, ready: 13 },
  mountainLion: { stand: 0, up: 2, down: 1, bow: 18, call: 6, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 13, ready: 18 },
  bobcat: { stand: 0, up: 1, down: 3, bow: 8, call: 7, buckle: 8, kneel: 9, lie: 9, rest: 11, step: 13, ready: 18 },
  buffalo: { stand: 6, up: 13, down: 14, bow: 14, call: 7, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 20, ready: 14 },
  wolf: { stand: 0, up: 1, down: 4, bow: 18, call: 7, buckle: 8, kneel: 9, lie: 10, rest: 11, step: 23, ready: 13 },
  eagle: { stand: 0, up: 1, down: 3, bow: 13, call: 16, buckle: 7, kneel: 13, lie: 11, rest: 11, step: 15, ready: 14 },
  falcon: { stand: 0, up: 1, down: 3, bow: 15, call: 13, buckle: 7, kneel: 10, lie: 11, rest: 11, step: 14, ready: 14 },
};

/** out of breath: the head comes up with the air and sinks as it goes */
export const breaths = (n: number, every = 1150, a: Does = 'up', b: Does = 'down'): [Does, number][] => Array.from({ length: n }, () => [[a, every * 0.42], [b, every * 0.58]] as [Does, number][]).flat();
/** hold this drawing for so long */
export const hold = (d: Does, ms: number): [Does, number] => [d, ms];

// ---- faces: each gives keys that begin at `at`, in ms

/** he looks that way (-1 is behind him, 1 where he faces), and back again after `back` ms */
export const glance = (at: number, x: number, y = 0, back = 0): Key[] => [
  { gaze: [x, y], at, ms: 130 }, { head: x * 2.5 + y * 6, at: at + 140, ms: 420 },
  ...(back ? [{ gaze: [0, 0] as [number, number], at: at + back, ms: 130 }, { head: 0, at: at + back + 120, ms: 420 }] : []),
];
/** something gets through to him: the scowl goes, and the eyes are less wide */
export const soften = (at: number, by = 0.8): Key[] => [{ brow: by, at, ms: 800 }, { lids: 0.28, at: at + 180, ms: 600 }, { head: 5, at: at + 300, ms: 900 }];
/** and it is put away again */
export const harden = (at: number, by = -0.9): Key[] => [{ lids: 0.55, at, ms: 110 }, { brow: by, lids: 0.1, at: at + 130, ms: 260 }, { head: -2, gaze: [0, 0], at: at + 160, ms: 380 }];
/** a blink that means something */
export const slowBlink = (at: number, long = 260): Key[] => [{ lids: 1, at, ms: 200 }, { lids: 0.14, at: at + 200 + long, ms: 320 }];
/** the eyes shut, and stay shut */
export const shut = (at: number): Key[] => [{ lids: 0.55, at, ms: 350 }, { lids: 1, head: 9, at: at + 450, ms: 600 }];
/** the whole body lets go of a breath */
export const sigh = (at: number): Key[] => [{ lean: -2, head: -4, at, ms: 620 }, { lean: 3.5, head: 9, lids: 0.45, jaw: 0.12, at: at + 680, ms: 1050 }, { jaw: 0, at: at + 1700, ms: 400 }];
/** a start: everything back at once, and then held */
export const flinch = (at: number): Key[] => [{ lids: 0, brow: 0.9, head: -7, lean: -3, ears: -1, at, ms: 110 }, { head: -3, lean: -1, at: at + 300, ms: 700 }];
/** an animal hears it before it looks */
export const pricks = (at: number, x = 0.6, y = 0): Key[] => [{ ears: 1, lids: 0, at, ms: 120 }, { gaze: [x, y], at: at + 200, ms: 120 }, { head: -9, at: at + 300, ms: 360 }];
/** the lips come back and the ears go down */
export const snarl = (at: number): Key[] => [{ ears: -1, brow: -1, at, ms: 180 }, { jaw: 1, head: 7, gaze: [0.5, 0], lids: 0.2, at: at + 120, ms: 220 }, { jaw: 0.75, at: at + 420, ms: 500 }];
/** it lets its head down, and the ears with it */
export const sinks = (at: number): Key[] => [{ ears: -0.8, at, ms: 500 }, { head: 15, lids: 0.55, gaze: [0, 0.8], at: at + 200, ms: 1100 }];

/** What somebody does who has not been told to do anything: small, and never the same from one face to the next. It always comes back to how he was set. */
export function atRest(a: { who: string; x: number; brow?: number; lids?: number; head?: number; gaze?: [number, number] }): Key[] {
  const g = a.gaze ?? [0, 0], lids = a.lids ?? 0, head = a.head ?? 0, brow = a.brow ?? 0, back = (at: number): Key => ({ gaze: g, at, ms: 130 });
  const blinks = (at: number, long: number): Key[] => [{ lids: 1, at, ms: 170 }, { lids, at: at + 170 + long, ms: 280 }];
  const n = ([...a.who].reduce((s, c) => s + c.charCodeAt(0), 0) + Math.round(a.x * 50)) % 4;
  if (n === 0) return [...blinks(1300, 120), { gaze: [g[0] * 0.4, 0.55], at: 2500, ms: 140 }, { head: head + 4, at: 2600, ms: 600 }, back(3900), { head, at: 4000, ms: 500 }];
  if (n === 1) return [{ gaze: [-0.55, g[1]], at: 1000, ms: 130 }, { head: head - 2, at: 1120, ms: 420 }, back(2200), { head: head + 2, brow: brow * 1.25, at: 2300, ms: 400 }, ...blinks(3600, 60)];
  if (n === 2) return [{ head: head + 5, at: 700, ms: 700 }, ...blinks(2100, 180), { head: head - 2, brow: brow + 0.15, at: 2700, ms: 600 }];
  return [{ lids: Math.min(0.6, lids + 0.3), head: head + 6, at: 1100, ms: 800 }, { lids, head, gaze: [g[0], g[1] - 0.15], at: 2900, ms: 420 }, back(4300)];
}
