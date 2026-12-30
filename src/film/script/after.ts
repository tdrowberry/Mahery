import { at, cue, face, film, hush, on, thing, type Beat, type Frame, type Kit } from '../kit';
import type { Shot } from '../types';

// What became of them, once the last line has been said. Which list plays depends on what Mahery did
// with his hand. Whoever it is stands on the left of the picture, and the words are on the right.

type Fate = [who: string, what: string, shot: Shot];
const slow: { via: 'black'; viaMs: number; from: Frame; end: Frame; ms: number } = { via: 'black', viaMs: 900, from: [0.5, 0.5, 0.98], end: [0.49, 0.49, 0.9], ms: 7000 };

const mercy = (k: Kit): Fate[] => [
  ['Vethra', 'Never put the webs back. He gave the coat away.', on('sunwood', [face('vethra', 0.3, 'near', { brow: 0.6, smile: 0.5 })], { ...slow })],
  ['Drevik', 'Carries people over the river on his back.', on('river', [face('drevik', 0.3, 'near', { brow: 0.6 })], { ...slow })],
  ['Skarrow', 'Eats with other people now. He goes last, so that he can see there was enough.', on('icefire', [face('skarrow', 0.28, 'near', { head: 8, gaze: [0.3, 0.8] }), thing('food', 0.5, 0.9, 0.2)], { ...slow })],
  ['Rill', 'Came back with a sack of food. He said that he owed me half.', on('ice', [face('rill', 0.29, 'close', { y: 0.35, h: 0.78, look: 1 }), thing('food', 0.52, 0.91, 0.2)], { ...slow })],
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
  hush(6400, { card: { title: 'Mahery', sub: kind === 'kill' ? 'To be continued' : 'It stops here', style: 'end' }, shot: kind === 'kill' ? film('p11', { look: 'filmNight', via: 'black', viaMs: 1200 }) : at('c5q', 'valley', [k.beside(0.6, 0.36, { y: 0.98 }), k.meAt(0.44, 0.4, { view: 'b', y: 1 })], { via: 'black', viaMs: 1600, from: [0.5, 0.6, 0.76], end: [0.5, 0.5, 1], ms: 9000 }), acts: [cue('title', 0, 0.8), { do: 'fade', v: 1, ms: 1100, at: 5250 }] }),
  hush(5600, { card: { title: 'Thank you for playing', style: 'thanks' }, shot: film('p11', { look: 'filmNight', via: 'black' }) }),
];
