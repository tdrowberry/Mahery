import { at, cue, face, film, hush, on, stand, thing, type Beat, type Frame, type Kit } from '../kit';
import type { Actor } from '../puppets';
import type { Shot } from '../types';

// What became of them, once the last line has been said. Which list plays depends on what Mahery did
// with his hand. Whoever it is stands on the left of the picture, and the words are on the right.

type Fate = [who: string, what: string, shot: Shot];
const slow: { via: 'black'; viaMs: number; from: Frame; end: Frame; ms: number } = { via: 'black', viaMs: 900, from: [0.5, 0.5, 0.98], end: [0.49, 0.49, 0.9], ms: 7000 };

/** a man of the clan, up on Drevik's back with an arm round his neck; the arm is painted again in front of it */
const rider = (o: Partial<Actor>): Actor => stand('warrior', 0.185, 0.6, { look: 1, y: 1.0, shadow: 0, tip: 8, dark: 0.12, near: [54, 26, 0], far: [70, 10, 0], keys: [{ x: 0.305, at: 0, ms: 5600 }], ...o });

const mercy = (k: Kit): Fate[] => [
  ['Sessik', 'Asks people their names. Then he lets them pass.', on('gulch', [face('sessik', 0.3, 'near', { mild: 1, brow: 0.5, smile: 0.4, gaze: [0.4, 0] })], { ...slow })],
  ['Vethra', 'Never put the webs back. He gave the coat away.', on('sunwood', [face('vethra', 0.3, 'near', { brow: 0.6, smile: 0.5, mild: 1, gaze: [0.3, -0.5] })], { ...slow })],
  ['Drevik', 'Carries people over the river on his back.', at('c3a', 'river', [rider({ only: [0] }), stand('drevik', 0.25, 0.78, { look: 1, y: 1.3, mild: 1, lids: 0.2, head: 6, keys: [{ x: 0.37, walk: 0.5, at: 0, ms: 5600 }] }), rider({ only: [1], shadow: 0 })], { ...slow, from: [0.44, 0.52, 0.94], end: [0.46, 0.52, 0.84] })],
  ['Skarrow', 'Eats with other people now. He goes last, so that he can see there was enough.', on('icefire', [face('warrior', 0.66, 'loose', { look: -1, y: 0.56, soft: 0.45, dark: 0.18, brow: 0.9, smile: 0.8, lids: 0.15 }), face('warrior', 0.88, 'loose', { look: -1, y: 0.53, brow: 0.9, smile: 0.8, lids: 0.15, soft: 0.5, dark: 0.25, tint: [0.78, 0.84, 1.0, 0.5] }), face('skarrow', 0.2, 'near', { head: 10, brow: 1, lids: 0.7, gaze: [0.3, 0.8], mild: 1 }), thing('food', 0.42, 0.85, 0.2)], { ...slow })],
  ['Corvath', 'Told four camps who burned them, and stayed to hear the answer.', at('f01', 'camp', [stand('corvath', 0.2, 0.62, { mild: 1, head: 14, look: 1, y: 0.95 }), stand('warrior', 0.65, 0.52, { look: -1, y: 0.9, tint: [0.78, 0.84, 1.0, 0.5] }), stand('warrior', 0.52, 0.56, { look: -1, y: 0.93 }), stand('warrior', 0.79, 0.54, { look: -1, y: 0.92, tint: [1.2, 0.9, 0.7, 0.35] })], { ...slow, from: [0.44, 0.54, 0.94], end: [0.44, 0.56, 0.84] })],
  ['Rill', 'Came back with a sack of food. He said that he owed me half.', on('ice', [face('rillwarm', 0.29, 'near', { look: 1, smile: -0.3, brow: 0.3, lids: 0.18, gaze: [0.1, 0.1] }), thing('food', 0.52, 0.91, 0.2)], { ...slow })],
  [`The ${k.low}`, 'Has the warmest place at the fire. It still says “enough”. I still listen.', on('campfire', [k.mate(0.3, 'near', { lids: 0.4 })], { ...slow })],
  ['Orren', 'Was right.', film('g12', { ...slow, from: [0.52, 0.5, 1], end: [0.52, 0.5, 0.94] })],
];

const blood = (k: Kit): Fate[] => [
  ['The Broken Pack', 'Saw what I did, and went back to their roads.', at('n-ridge', 'ridge', [], { ...slow, from: [0.5, 0.5, 1], end: [0.46, 0.54, 0.84] })],
  [`The ${k.low}`, 'Stayed.', on('tree', [k.mate(0.3, 'near', { lids: 0.35 })], { ...slow })],
  ['Yorrun’s son', 'Has a son of his own now.', at('n-tree', 'tree', [], { ...slow, from: [0.5, 0.5, 1], end: [0.48, 0.54, 0.86] })],
];

export const afterwards = (k: Kit, kind: 'kill' | 'banish'): Beat[] => [
  ...(kind === 'kill' ? blood(k) : mercy(k)).map(([title, sub, s], i) => hush(5600, { ...(i ? {} : { music: 'theme' as const, bed: { wind: 0.3 } }), card: { title, sub, style: 'fate' }, shot: s, acts: [{ do: 'fade', v: 1, ms: 600, at: 4950 }] })),
  hush(10300, { card: { title: 'Mahery', sub: kind === 'kill' ? 'To be continued' : 'It stops here', style: 'end' }, shot: kind === 'kill' ? film('p11', { look: 'filmNight', via: 'black', viaMs: 1200 }) : at('c5q', 'valley', [k.beside(0.2, 0.44, { look: 1, y: k.tall < 0.5 ? 0.905 : 0.99, dark: 0.2, rim: [1, 0.74, 0.36] }), k.meAt(0.34, 0.46, { view: 'b', y: 1.01, age: 1, dark: 0.2, rim: [1, 0.74, 0.36] }), { who: 'fore-ledge', view: 'f', x: 0.5, y: 0.964, h: 0.28, face: true, look: 1, rim: [0.2, 0.13, 0.07] }], { fore: null, at: [0.42, 0.5], via: 'black', viaMs: 1600, from: [0.4, 0.6, 0.76], end: [0.5, 0.5, 1], ms: 8000 }), acts: [cue('title', 0, 0.8), { do: 'fade', v: 1, ms: 1300, at: 8900 }] }),
  hush(5600, { card: { title: 'Thank you for playing', style: 'thanks' }, shot: film('p11', { look: 'filmNight', via: 'black' }) }),
];
