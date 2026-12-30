import { film, hush, type Beat, type Kit } from '../kit';
import type { Shot } from '../types';

// What became of everybody, once the last line has been said. Which list plays depends on what
// Mahery did with his hand; nobody's ending in it is anybody else's fault but his.
// Each picture is drawn with the face on the left and room for the words on the right.

type Fate = [who: string, what: string, shot: Shot];
const by = (clip: string, o: Parameters<typeof film>[1] = {}): Shot => film(clip, { via: 'black', viaMs: 900, end: [0.48, 0.48, 0.93], ms: 7000, ...o });
/** a picture drawn with the face in the middle, moved over to make the same room */
const beside = (shot: Shot, y = 0.45): Shot => ({ ...shot, via: 'black', viaMs: 900, cam: { x: 0.66, y, h: 0.72 }, to: { x: 0.65, y, h: 0.67 }, ms: 7000 });

const mercy = (k: Kit): Fate[] => [
  ['Sessik', 'Went back to his road. He lets people walk it now.', by('g01')],
  ['Vethra', 'Never put the webs back. He gave the coat away.', by('g02')],
  ['Drevik', 'Carries people over the river on his back.', by('g03')],
  ['Skarrow', 'Eats with other people now. He goes last, so that he can see there was enough.', by('g04')],
  ['Rill', 'Came back with a sack of food. He said that he owed me half.', by('g05')],
  ['Corvath', 'Came down off the ridge, and sat at Orren’s fire.', by('g06', { look: 'filmFire' })],
  [`The ${k.low}`, 'Has the warmest place at the fire.', beside(k.beastAt('campfire'))],
  ['Yorrun', 'Lived past the white rocks. His son went to see him every spring.', film('g13', { via: 'black', viaMs: 900, from: [0.65, 0.6, 0.74], end: [0.65, 0.6, 0.69], ms: 7000 })],
  ['Mahery', 'Leads the tribe now. Nobody kneels.', beside(k.heroAt('campfire'))],
  ['Orren', 'Was right.', by('g12')],
];

const blood = (k: Kit): Fate[] => [
  ['Sessik', 'Went back to robbing the road.', by('g07', { look: 'filmNight' })],
  ['Vethra', 'Began to weave again that same spring.', by('g08', { look: 'filmNight' })],
  ['Drevik', 'Went back to the bottom, where it is quiet.', by('g09', { look: 'filmNight' })],
  ['Skarrow', 'Was seen once, a long way north, eating alone.', by('g10', { look: 'filmNight' })],
  ['Rill', 'Never came back.', beside(film('c4l', { look: 'filmNight' }), 0.5)],
  ['Corvath', 'Wished that he had kept it to himself.', by('g11', { look: 'filmNight' })],
  [`The ${k.low}`, 'Stayed.', beside(k.beast('night', { look: 'filmNight' }))],
  ['Mahery', 'Was chief after Yorrun. They were afraid of him too.', beside(k.heroAt('campfire', { desat: 0.35 }))],
  ['Yorrun’s son', 'Has a son of his own now.', by('k06', { look: 'filmNight' })],
];

export const afterwards = (k: Kit, kind: 'kill' | 'banish'): Beat[] => [
  ...(kind === 'kill' ? blood(k) : mercy(k)).map(([title, sub, s], i) => hush(5600, { ...(i ? {} : { music: 'theme' as const, bed: { wind: 0.3 } }), card: { title, sub, style: 'fate', half: /^g(0\d|1[01])$/.test(s.clip) }, shot: s, acts: [{ do: 'fade', v: 1, ms: 600, at: 4950 }] })),
  hush(5600, { card: { title: 'Thank you for playing', style: 'thanks' }, shot: film('p11', { look: 'filmNight', via: 'black' }) }),
];
