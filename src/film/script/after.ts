import { eyesOf, faceCam, foe, hush, PAINT, pin, rill, shot, type Beat, type Kit } from '../kit';
import type { ActorSpec, Shot } from '../types';

// What became of everybody, once the last line has been said. Which list plays depends on what
// Mahery did with his hand; nobody's ending in it is anybody else's fault but his.

type Fate = [who: string, what: string, shot: Shot];

/** a face on the left, and the dark to its right for the words */
const by = (look: Shot['look'], who: ActorSpec, h = 0.62, o: Partial<Omit<Shot, 'look' | 'cam'>> = {}): Shot => {
  const a = { ...faceCam(who, h, 1.05), w: h * 1.6 }, b = { ...faceCam(who, h * 0.9, 1.05), w: h * 1.44 };
  return shot(look, a, { via: 'black', viaMs: 900, to: b, ms: 7000, ease: 'out', cast: { who }, ...o });
};

const mercy = (k: Kit): Fate[] => {
  const m = k.mate(0, { face: 1 }), h = k.mateCam(m).h * 1.25, [x, y] = eyesOf(m);
  return [
    ['Sessik', 'Walks people as far as the white rocks, and shows them where the water is.', by('gulch', foe('snake', 0))],
    ['Vethra', 'Never put the roof back. He gives the coat to whoever is coldest.', by('webLight', foe('spider', 0))],
    ['Drevik', 'Carries travellers over the river on his back. The fare is one boot.', by('farBank', foe('crocodile', 0))],
    ['Skarrow', 'Eats with other people now. He goes last, so that he can see there was enough.', by('ice', foe('vulture', 0), 0.62, { snow: 0.6 })],
    ['Rill', 'Stayed one winter. Then he stayed another one.', by('newMorning', rill(0))],
    ['Corvath', 'Came down off the ridge in the third year, and sat.', by('newFire', foe('raven', 0), 0.62, { fire: [{ x: -0.34, y: 0.5, d: -0.12, s: 0.34, bare: true }] })],
    [`The ${k.low}`, 'Has heard this story nine times, and still stays awake for the end.', k.make('tellingDawn', { x: x + h * 0.52, y: y - h * 0.08, h, w: h * 1.6 }, { via: 'black', viaMs: 900, cast: { mate: m }, to: { x: x + h * 0.48, y: y - h * 0.08, h: h * 0.9, w: h * 1.44 }, ms: 7000, ease: 'out' })],
    ['Yorrun', 'Nine white stones, so far.', shot('roadDawn', { x: 0.35, y: 0.3, h: 1, w: 1.3 }, { via: 'black', viaMs: 900, hz: 0.2, look2: 0.72, wind: 0.6, soft: 0.45, plates: [{ id: 'stones', x: 0, d: 0, h: 0.24 }], to: { x: 0.35, y: 0.3, h: 0.86, w: 1.2 }, ms: 7000 })],
    ['Orren', 'Put the spear down.', shot('roadDawn', { x: 0.55, y: 0.5, h: 1.5, w: 1.8 }, { via: 'black', viaMs: 900, hz: 0.5, look2: 0.72, wind: 0.8, plates: [{ id: 'cairn', x: -0.05, d: 0, h: 0.85 }, pin('grass', 0.2, [-0.05, 0.84], { dim: 0.1 }), pin('grass', 0.2, [0.4, 0.86], { dim: 0.1, flip: true })], to: { x: 0.6, y: 0.75, h: 2, w: 2.2 }, ms: 8000 })],
  ];
};

const blood = (k: Kit): Fate[] => {
  const m = k.mate(0, { face: 1, dim: 0.85 }), h = k.mateCam(m).h * 1.25, [x, y] = eyesOf(m), dark = { dim: 0.75 };
  return [
    ['Sessik', 'Stopped telling people where the water is.', by('gulchNight', foe('snake', 0, dark))],
    ['Vethra', 'Began to weave again that same spring.', by('webNight', foe('spider', 0, { ...dark, glow: 0.4, glowColor: [1, 0.2, 0.16] }), 0.62, { plates: [pin('web', 0.8, [0.52, -0.18], { dim: 0.8, blur: 0.25, alpha: 0.4 })] })],
    ['Drevik', 'Went back to the bottom, where it is quiet.', by('riverDeep', foe('crocodile', 0, dark))],
    ['Skarrow', 'Was seen once, a long way north, eating alone.', by('iceNight', foe('vulture', 0, dark), 0.62, { snow: 0.8 })],
    ['Rill', 'Left the day before he would have been asked to.', by('newFire', rill(0, dark))],
    ['Corvath', 'Waited on the ridge until the fire went out.', by('perch', foe('raven', 0, dark))],
    [`The ${k.low}`, 'Stayed.', k.make('campNight', { x: x + h * 0.52, y: y - h * 0.08, h, w: h * 1.6 }, { via: 'black', viaMs: 900, cast: { mate: m }, to: { x: x + h * 0.48, y: y - h * 0.08, h: h * 0.9, w: h * 1.44 }, ms: 7000, ease: 'out' })],
    ['Mahery', 'Still sits where he sat.', by('campNight', k.me(0, { age: 1, mark: PAINT }), 0.62, { fire: [{ x: -0.34, y: 0.5, d: -0.12, s: 0.34, bare: true }] })],
    ['Yorrun’s son', 'Has not answered yet.', shot('void', { x: 0.36, y: 0.42, h: 0.8, w: 1.05 }, { via: 'black', viaMs: 900, cast: { knife: { art: 'plate-knife', x: 0, y: 0.32, size: 0.2, bow: 72 } }, to: { x: 0.33, y: 0.42, h: 0.7, w: 0.95 }, ms: 7000 })],
  ];
};

export const afterwards = (k: Kit, kind: 'kill' | 'banish'): Beat[] => [
  ...(kind === 'kill' ? blood(k) : mercy(k)).map(([title, sub, s], i) => hush(5600, { ...(i ? {} : { music: 'theme' as const, bed: { wind: 0.3 } }), card: { title, sub, style: 'fate' }, shot: s, acts: [{ do: 'fade', v: 1, ms: 600, at: 4950 }] })),
  hush(5600, { card: { title: 'Thank you for listening', style: 'thanks' }, shot: shot('void', { x: 0, y: 0.5, h: 1.4, w: 1.4 }, { via: 'black', fire: [{ x: 0, y: 0.06, s: 0.13 }] }) }),
];
