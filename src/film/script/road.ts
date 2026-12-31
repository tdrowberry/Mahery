import { FIRE_VOICES } from '../../data/fireVoices';
import type { RoadChapter, RoadSlot } from '../../data/roadVoices';
import { BACK_VOICES, ROAD_VOICES } from '../../data/roadVoices';
import { WHY_VOICES } from '../../data/whyVoices';
import { at, cue, double, face, film, gripped, hand, hush, on, say, stand, tell, thing, TINT, lesser, type Beat, type Frame, type Kit } from '../kit';
import type { Direction, Shot } from '../types';
import { WET } from './opening';

// The road back: five chapters, five leaders of the Broken Pack between Mahery and the man he means
// to kill. Every chapter opens with one big scene that moves that forward. Between fights there are
// only a line or two, because by then the player wants to play:
//   beforeStage1  the big scene
//   afterStage1   a moment, two or three lines
//   beforeBoss    who this is, and what they say to him
//   afterBoss     what he does about them
//
// What the bond is decides what happens. The animal lends, and goes without what it lends; it can say
// enough. A forbidden hunger never does. So: one, he uses the animal like a tool; two, he learns that it
// could leave any morning; three, they go back in together; four, he takes what it will not give, and it
// goes silent; five, it tells him why it chose him. Where people stand is always the same: Mahery on
// the left of the picture, and whoever is against him on the right.

/** what the animal says in this slot, each line on its own picture if there are enough of them */
function lines(k: Kit, ch: RoadChapter | 'ch1', slot: RoadSlot, d: Direction = {}, ...more: Shot[]): Beat[] {
  const v = k.a.voice, words = ch === 'ch1' ? { in: v.beforeStage1, won: v.afterStage1, boss: v.beforeBoss, after: v.afterBoss }[slot] : ROAD_VOICES[k.a.id][ch][slot];
  return words.map((t, i) => k.mind(t, i ? { shot: more[i - 1] } : d));
}
/** whose mouth moves when a name speaks */
const CAST: Record<string, string> = { 'Sessik the Coiled': 'sessik', 'Vethra the Weaver': 'vethra', 'Drevik the Drowned': 'drevik', 'Skarrow the Unburied': 'skarrow', 'Corvath the Unbound': 'corvath', Rill: 'rill', 'Broken Pack Skulker': 'sessik', 'Broken Pack Weaver': 'vethra', 'Broken Pack Snapper': 'drevik', 'Broken Pack Talon': 'corvath' };
const who = (name: string, text: string, d: Direction = {}): Beat => say(name, text, { who: CAST[name], ...d });
/** closer on a face than the shot was drawn, for when the same picture comes back */
const NEAR: Frame = [0.5, 0.44, 0.8], NEARER: Frame = [0.5, 0.42, 0.64];
const push = (from: Frame, end: Frame, ms = 5000): Partial<Shot> & { from: Frame; end: Frame } => ({ from, end, ms });
/** remembered, not seen */
const PAST = { look: 'filmFire', memory: 0.5 } as const;
/** a forbidden bond burns from the inside */
const RED: [number, number, number] = [0.9, 0.12, 0.05];

// ------------------------------------------------------------------ one: the gulch

const SESSIK = 'Sessik the Coiled', SKULKER = 'Broken Pack Skulker';
export const ch1 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5600, { music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter One', title: 'The Shed Skin' }, shot: k.travel('c1a', 'gulch', { h: 0.34, via: 'black', viaMs: 1300, from: [0.44, 0.62, 0.76], end: [0.54, 0.54, 0.92] }) }),
    tell(`For seven years the ${k.low} and I lived wild, and I got strong. They say that time heals you. I was careful not to let it.`, { shot: on('gulch', [k.beside(0.15, 0.92, { y: 1.12, soft: 0.25 }), k.me(0.66, 'near', { look: 1, brow: -0.4 })], { end: [0.52, 0.46, 0.88] }) }),
    tell('There is only one road into Yorrun’s valley. Five tribes hold it, and all five of them carry forbidden bonds. They call themselves the Broken Pack.', { shot: film('c1d', { via: 'dissolve', viaMs: 1000, end: [0.5, 0.48, 0.8], ms: 10000 }), acts: [cue('drum', 600, 0.7)] }),
    ...lines(k, 'ch1', 'in', { shot: on('gulch', [k.me(0.3, 'near', { soft: 0.35, lids: 0.2 }), k.mate(0.68, 'near', { look: 1 })], { via: 'dissolve', end: [0.54, 0.48, 0.88] }) }, k.heard('gulch')),
    who(SKULKER, 'I used to ask people their names. Now I only smell them. This is our road. Turn round.', { music: 'none', bed: { wind: 0.5, drone: 0.8 }, shot: on('gulch', [lesser('sessik', 0.6, { tint: TINT.skulker, head: -6, keys: [{ head: 4, at: 900, ms: 900 }] })], { end: [0.55, 0.46, 0.86], hand: 0.8 }), acts: [cue('sting', 100, 0.8)] }),
    k.mah('A man up this road killed my father. I am going to him. Move.', { shot: k.past('gulch', lesser('sessik', 0.66, { tint: TINT.skulker }), { flip: false }) }),
    who(SKULKER, 'Then you will die on it.', { hold: 3200, shot: at('c1a', 'gulch', [stand('sessik', 0.74, 0.66, { tint: TINT.skulker, dark: 0.45, glow: RED, near: [50, 40, 0], far: [35, 40, 0], jaw: 0.4 }), k.beside(0.15, 0.6), k.meDoes(0.36, 0.62, [['idle', 0, 1]])], { from: [0.5, 0.56, 0.92], end: [0.5, 0.6, 0.78], ms: 3400, roll: 0, rollTo: -4 }), acts: [cue('riser', 500, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('For a moment, when he fell, there was a man looking out of those eyes. Then the snake shut them again.', { music: 'camp', bed: { wind: 0.6 }, hold: 5600, shot: on('gulch', [face('sessik', 0.62, 'near', { y: 0.76, h: 0.5, tint: TINT.skulker, brow: 1, roll: -62, dark: 0.3, gaze: [-0.3, -0.5], keys: [{ brow: -1, lids: 0.6, gaze: [0, 0], at: 3000, ms: 500 }] }), k.meAt(0.13, 1.5, { view: 'b', y: 1.75, soft: 0.6, dark: 0.6 })], { via: 'black', end: [0.56, 0.52, 0.82] }), acts: [cue('breath', 900, 0.8)] }),
    ...lines(k, 'ch1', 'won', { shot: k.alone('gulch', { head: 14, lids: 0.45 }) }, k.loom('gulch', { brow: -0.4 })),
    tell(`The ${k.low} was breathing hard. I had taken a great deal, and I did not ask how much was left.`, { hold: 5400, shot: at('c1a', 'gulch', [k.beside(0.32, 0.72, { head: 24, lids: 0.7, look: 1, keys: [{ head: 15, at: 300, ms: 900 }, { head: 25, at: 1300, ms: 900 }, { head: 15, at: 2400, ms: 900 }, { head: 26, at: 3500, ms: 1000 }] }), k.meAt(0.6, 0.6, { look: 1, walk: 0, keys: [{ x: 0.82, walk: 1, at: 900, ms: 3800 }] })], { from: [0.5, 0.6, 0.84], end: [0.46, 0.6, 0.8], ms: 6000 }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('Sessik was the first of the five leaders. He was waiting for us, because he had nothing better to do.', { music: 'none', bed: { wind: 0.4, drone: 0.7 }, hold: 5400, shot: on('cave', [double('enemy-snake', 0.62, 0.86, [['idle', 0, 1]], { y: 1.02, look: -1 }), ...k.nape(0.07, { soft: 0.7, dark: 0.6 })], { via: 'black', viaMs: 1000, end: [0.54, 0.48, 0.84] }) }),
    who(SESSIK, 'Eleven winters on this road, and I have loved every one of them. That is a good knife. Give me that, and your name, and I will only bite you once.', { shot: on('cave', [face('sessik', 0.58, 'near', { glow: RED, smile: 0.8, keys: [{ head: 8, at: 1500, ms: 1500 }] })], { end: [0.55, 0.45, 0.8], ms: 8000 }) }),
    ...lines(k, 'ch1', 'boss', { shot: k.loom('cave', { brow: -0.5 }) }, on('cave', [k.mate(0.44, 'close', { look: 1 })])),
    k.mah('My name is Mahery. You are in my way.', { hold: 3600, shot: k.facing('cave', 'sessik', { brow: -0.8 }, push([0.44, 0.46, 0.94], [0.4, 0.44, 0.72], 3600)), acts: [cue('drum', 300, 0.9), cue('riser', 500, 0.6)] }),
  ],
  // He is not merciful yet. He lets Sessik live as a man sends a letter, and it is delivered: see Rill, and what Corvath says.
  afterBoss: (k: Kit): Beat[] => [
    who(SESSIK, 'Well? What are you waiting for?', { hold: 4600, music: 'none', bed: { wind: 0.7 }, shot: on('cave', [double('enemy-snake', 0.7, 0.72, [['death', 2, 1], ['death', 3, 500]], { y: 1.0 }), k.meAt(0.3, 1.0, { y: 1.12 })], { via: 'white', viaMs: 700, end: [0.52, 0.52, 0.9] }), acts: [cue('fall', 250, 0.9)] }),
    k.mah('You are not worth the time. Run ahead of me. Tell all of them that Orren’s son is coming.', { hold: 5000, shot: on('cave', [k.me(0.4, 'near', { head: 8, gaze: [0.3, 0.6], brow: -0.7 })], { from: [0.45, 0.48, 1], end: [0.43, 0.46, 0.86] }) }),
    who(SESSIK, 'Orren? He let a man go once, and it killed him. And Yorrun has never spared anybody.', { shot: on('cave', [face('sessik', 0.6, 'near', { head: -10, gaze: [-0.4, -0.7], brow: 0.8 })], { end: [0.56, 0.45, 0.84] }), acts: [cue('breath', 400, 0.9)] }),
    who(SESSIK, 'So tell me, boy. Why are you still breathing?', { hold: 5000, shot: on('cave', [face('sessik', 0.6, 'near', { head: -10, gaze: [-0.4, -0.7], keys: [{ smile: 1, brow: 0, at: 1400, ms: 700 }] })], { via: 'glide', from: [0.56, 0.45, 0.84], end: [0.57, 0.44, 0.62], ms: 5000 }) }),
    tell('Seven years, and I had never thought to ask.', { hold: 5000, shot: at('c1a', 'gulch', [k.beside(0.2, 0.6, {}), k.meAt(0.4, 0.62, { look: 1, keys: [{ x: 0.52, walk: 1, at: 0, ms: 1700 }] })], { via: 'dissolve', viaMs: 900, from: [0.44, 0.58, 0.86], end: [0.5, 0.54, 0.7], ms: 6000 }), acts: [cue('steps', 0, 0.6), cue('beat', 2100, 0.6), cue('beat', 3300, 0.6)] }),
    ...lines(k, 'ch1', 'after', { shot: k.heard('gulch', { gaze: [-0.2, 0.7], head: 6 }), music: 'camp' }, k.loom('gulch', { look: -1, x: 0.62, gaze: [0.5, 0], brow: 0.5 })),
  ],
};

// ------------------------------------------------------------------ two: the wood

const VETHRA = 'Vethra the Weaver', WEAVER = 'Broken Pack Weaver';
export const ch2 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'camp', bed: { fire: 0.6, night: 0.6 }, card: { over: 'Chapter Two', title: 'What the Spider Keeps' }, shot: at('c2a', 'gulchfire', [k.kneels(0.32, 0.4, { y: 0.96 }), k.lying(0.68, 0.42, { look: -1, y: 0.95 })], { look: 'filmNight', via: 'black', viaMs: 1600, from: [0.5, 0.5, 1], end: [0.5, 0.62, 0.74], ms: 7000 }) }),
    k.mah('I keep trying to remember my father’s voice. It is getting harder.', { music: 'none', shot: on('gulchfire', [k.me(0.42, 'near', { head: 10, gaze: [0, 0.8], lids: 0.4, brow: 0.7 })], { end: [0.44, 0.46, 0.86] }) }),
    k.mind(FIRE_VOICES[k.a.id].voice, { shot: k.heard('gulchfire') }),
    tell('I do remember the last thing he said to me. He turned round, and he found me in the crowd, and he smiled.', { bed: { fire: 0.7, drone: 0.6 }, shot: film('c2c', { ...PAST, via: 'dissolve', viaMs: 1300 }) }),
    say('Orren', 'Do not hate him for this, Mahery. He is...', { who: 'father', hold: 4600, shot: film('p08', { ...PAST, ...push(NEAR, NEARER) }), acts: [cue('grief', 300, 0.8)] }),
    tell('The fire cracked, and I lost the end of it. I have been trying to hear it ever since. I hated Yorrun anyway.', { hold: 4400, bed: { fire: 0.5, night: 0.5, heart: 0.7 }, shot: on('gulchfire', [k.me(0.5, 'close', { view: 'f', lids: 0.9, keys: [{ lids: 0.1, brow: -1, at: 2200, ms: 700 }] })], { via: 'dissolve', viaMs: 700, end: [0.5, 0.46, 0.74], ms: 6000 }), acts: [cue('drum', 2300, 0.8)] }),
    tell('In the morning we came to a wood with a web in every tree.', { bed: { wood: 0.9 }, acts: [cue('silk', 700, 1)], shot: k.travel('c2e', 'wood', { h: 0.36, x: 0.24, via: 'dissolve', viaMs: 1500, from: [0.44, 0.6, 0.8], end: [0.52, 0.56, 0.9] }) }),
    ...lines(k, 'ch2', 'in', { shot: k.loom('wood', { gaze: [0.3, -0.5], brow: 0.2 }) }, on('wood', [k.mate(0.56, 'near')])),
    who(WEAVER, 'I felt you on the thread an hour ago. So you got past Sessik. He came through here fast, and he told me your name.', { bed: { wood: 0.7, drone: 0.7 }, shot: on('wood', [lesser('vethra', 0.6, { view: 'f', tint: TINT.weaver, roll: 180, y: -0.4, keys: [{ y: 0.42, at: 0, ms: 1300 }] })], { end: [0.55, 0.45, 0.84] }), acts: [cue('silk', 0, 1.2), cue('sting', 700, 0.6), cue('riser', 2900, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('There was an old coat hung up in the web, with great care, and nobody in it. Somebody had been keeping it for years.', { music: 'none', bed: { wood: 0.8, drone: 0.4 }, hold: 5600, shot: film('c2g', { via: 'black' }), acts: [cue('silk', 600, 1.3)] }),
    ...lines(k, 'ch2', 'won', { music: 'camp', shot: k.two('wood', { him: { gaze: [0, -0.4], brow: 0.5 } }) }, on('wood', [k.mate(0.56, 'near')])),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('It was a long time before I saw that the biggest web had a man in it. His name was Vethra.', { music: 'none', bed: { wood: 0.5, drone: 0.8 }, hold: 5200, shot: at('c2e', 'wood', [double('enemy-spider', 0.62, 0.86, [['idle', 0, 1]], { y: 0.86, look: -1, dark: 0.55 }), k.meAt(0.3, 0.44, { view: 'b', y: 1.0 })], { via: 'black', viaMs: 1200, from: [0.44, 0.72, 0.6], end: [0.53, 0.5, 0.88], ms: 6000, ease: 'inOut' }), acts: [cue('silk', 800, 1)] }),
    who(VETHRA, 'My people never leave me. I pull a thread, and they come. One of them got away, once. All that I have left of him is his coat. So I wrap them tighter now.', { shot: on('wood', [face('vethra', 0.56, 'near', { glow: RED, brow: 0.7, keys: [{ brow: -0.6, head: 6, at: 4200, ms: 1200 }] })], { end: [0.54, 0.45, 0.8], ms: 10000 }) }),
    who(VETHRA, 'You have one that follows you. Pull its thread, boy. Show me how it comes.', { shot: k.past('wood', face('vethra', 0.66, 'near', { glow: RED, gaze: [-0.6, 0.2] })) }),
    k.mah('There is no thread. I have never once had to pull. I wake up, and it is there.', { hold: 5200, shot: on('wood', [k.mate(0.18, 'near', { look: 1, soft: 0.15 }), k.me(0.58, 'near', { look: 1, brow: 0.3, keys: [{ gaze: [-0.8, 0.1], at: 1800, ms: 500 }, { gaze: [0, 0], brow: -0.15, at: 3800, ms: 500 }] })], { end: [0.5, 0.47, 0.88] }) }),
    ...lines(k, 'ch2', 'boss', { shot: on('wood', [k.mate(0.46, 'close', { look: 1 })]), acts: [cue('drum', 1500, 0.9), cue('riser', 1700, 0.7)] }),
  ],
  // He spares this one because he needs him. Staying for the afternoon is the first thing he gives away.
  afterBoss: (k: Kit): Beat[] => [
    who(VETHRA, 'Finish it, then. I would.', { hold: 4000, music: 'none', bed: { wood: 0.6 }, shot: on('wood', [double('enemy-spider', 0.68, 0.8, [['death', 3, 1]], { y: 1.0 }), k.meAt(0.28, 0.98, { y: 1.12 })], { via: 'white', viaMs: 700, end: [0.52, 0.54, 0.88] }), acts: [cue('fall', 0, 0.6)] }),
    k.mah('You know the way out of this wood, and I do not. Get up.', { hold: 4000, shot: k.facing('wood', 'vethra', { head: 6, gaze: [0.4, 0.4] }) }),
    tell('He showed us the path, and we could have taken it. We stayed, and tore at his webs until the sun got in. He had not seen it in years.', { music: 'camp', bed: { wood: 0.5, wind: 0.3 }, hold: 7000, acts: [{ do: 'flash', v: 0.5, color: [1, 0.96, 0.78] }, cue('hope', 200, 1), cue('silk', 1200, 1), cue('silk', 3000, 1)], shot: at('n-web', 'sunwood', [k.beside(0.24, 0.6, {}), k.meDoes(0.44, 0.62, [['claw', 1, 1], ['claw', 3, 900], ['claw', 1, 1600], ['claw', 3, 2700], ['idle', 0, 3800]]), double('enemy-spider', 0.78, 0.56, [['idle', 0, 1]], { look: -1, dark: 0.3 })], { via: 'white', viaMs: 1600, from: [0.48, 0.56, 0.86], end: [0.5, 0.5, 1], ms: 8000 }) }),
    ...lines(k, 'ch2', 'after', { shot: k.two('sunwood', { him: { smile: 0.6, brow: 0.8, lids: 0.15 } }) }),
    who(VETHRA, 'Leave it open.', { hold: 4600, shot: on('sunwood', [face('vethra', 0.54, 'near', { view: 'f', mild: 0.9, brow: 1, head: 0, gaze: [0, -0.7], keys: [{ lids: 1, at: 2600, ms: 900 }] })], { end: [0.53, 0.45, 0.82] }) }),
  ],
};

// ------------------------------------------------------------------ three: the river

const DREVIK = 'Drevik the Drowned', SNAPPER = 'Broken Pack Snapper';
export const ch3 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'camp', bed: { river: 0.9 }, card: { over: 'Chapter Three', title: 'The River’s Share' }, shot: k.travel('c3a', 'river', { h: 0.62, y: 1.24, x: 0.2, far: 0.2, via: 'black', viaMs: 1400, from: [0.42, 0.56, 0.86], end: [0.52, 0.5, 0.98] }) }),
    tell('Yorrun taught me to swim in a river like this one. He was my father’s best friend. I used to call him uncle.', { music: 'none', bed: { river: 0.5 }, acts: [cue('hope', 300, 0.6)], shot: film('c3c', { memory: 0.35, via: 'dissolve', viaMs: 1500, from: [0.5, 0.5, 1], end: [0.42, 0.34, 0.42], ms: 7000, ease: 'inOut' }) }),
    tell('Somebody had killed his wolf when he was young. For us that is like losing a wife, or a husband. He never felt that pull again.', { hold: 6600, shot: on('swim', [face('oldflat', 0.5, 'near', { h: 0.72, brow: 0.9, gaze: [0.3, 0.5], lids: 0.35 })], { memory: 0.35, via: 'dissolve', viaMs: 1300, end: [0.5, 0.47, 0.86], ms: 7000 }) }),
    tell('Sometimes he would stop, and tilt his head, as if it had just said something. Then he would remember.', { hold: 5800, shot: on('swim', [face('oldflat', 0.5, 'near', { h: 0.72, brow: 0.9, gaze: [0.3, 0.5], lids: 0.35, keys: [{ head: 13, gaze: [0.7, -0.3], lids: 0.1, brow: 1, at: 700, ms: 800 }, { head: -3, gaze: [0, 0.7], lids: 1, brow: 0.9, at: 3300, ms: 1100 }] })], { memory: 0.35, via: 'glide', viaMs: 300, from: [0.5, 0.47, 0.86], end: [0.5, 0.46, 0.68], ms: 6000 }), acts: [cue('call:wolf', 700, 0.3), cue('grief', 3000, 0.7)] }),
    tell('Then my father was kind to one stranger, and Yorrun stood by that fire half the night with a knife in his hand.', { bed: { fire: 0.6, drone: 0.9 }, acts: [cue('sting', 2800, 0.8)], shot: film('c3d', { ...PAST, memory: 0.3, via: 'dissolve', viaMs: 700, end: [0.53, 0.58, 0.8] }) }),
    k.mah('He held me up in that water until I stopped being afraid. That is the part I cannot forgive.', { hold: 5000, bed: { river: 0.9 }, shot: on('river', [k.me(0.46, 'near', { head: 8, gaze: [0.2, 0.8], lids: 0.3, brow: 0.6, keys: [{ brow: -0.8, at: 3200, ms: 700 }] })], { via: 'dissolve', viaMs: 900, end: [0.47, 0.45, 0.8] }) }),
    ...lines(k, 'ch3', 'in', { shot: k.heard('river', { gaze: [0.4, 0.2] }) }, on('river', [k.mate(0.56, 'near')])),
    who(SNAPPER, 'Everyone who crosses this river belongs to Drevik.', { bed: { river: 0.4, drone: 0.9 }, shot: on('river', [lesser('drevik', 0.6, { tint: TINT.snapper, y: 1.3, keys: [{ y: 0.72, at: 200, ms: 1400 }] })], { end: [0.56, 0.47, 0.88] }), acts: [cue('splash', 300, 1.2), cue('sting', 700, 0.8)] }),
    k.mah('Then he can come and take me.', { hold: 3600, shot: k.facing('river', 'drevik', { brow: -0.8 }, push([0.45, 0.46, 0.92], [0.42, 0.45, 0.76], 3600)), acts: [cue('riser', 700, 0.7), cue('drum', 900, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('There were boots all along the bottom of the river. Everyone who had tried to cross before us.', { hold: 5600, music: 'none', bed: { river: 0.35, drone: 0.7 }, acts: [cue('grief', 900, 0.6)], shot: film('c3h', { via: 'black', viaMs: 1000, from: [0.3, 0.6, 0.72], end: [0.66, 0.58, 0.72], ms: 7000, ease: 'inOut' }) }),
    ...lines(k, 'ch3', 'won', { music: 'camp', bed: { river: 0.8 }, shot: k.alone('river', { head: 8, gaze: [0, 0.6] }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('The deepest part of the river belonged to Drevik.', { music: 'none', bed: { river: 0.4, drone: 0.8 }, hold: 5000, shot: at('c3a', 'river', [stand('drevik', 0.66, 0.8, { y: 1.9, dark: 0.6, keys: [{ y: 1.4, at: 500, ms: 2600 }] }), k.meAt(0.2, 0.7, { view: 'b', y: 1.18 })], { via: 'black', viaMs: 1200, from: [0.5, 0.5, 0.96], end: [0.54, 0.54, 0.8] }), acts: [cue('beat', 1600, 0.5), cue('splash', 900, 1), cue('beat', 2900, 0.6)] }),
    who(DREVIK, 'I drowned my brothers, one after another, so that I would be full. I am not full. Come in.', { hold: 6000, shot: on('river', [face('drevik', 0.6, 'near', { glow: RED, head: 4 })], { end: [0.56, 0.46, 0.8], ms: 8000 }) }),
    ...lines(k, 'ch3', 'boss', { shot: k.loom('river', { brow: -0.4 }) }),
    k.mah('How many would be enough?', { hold: 3600, shot: k.facing('river', 'drevik', { brow: 0.3 }) }),
    who(DREVIK, 'One more.', { hold: 3400, shot: on('river', [face('drevik', 0.58, 'close', { glow: RED, lids: 0.3 })], push([0.55, 0.48, 0.92], [0.56, 0.47, 0.74], 3400)), acts: [cue('drum', 1000, 0.9), cue('riser', 1200, 0.7)] }),
  ],
  // The first time that he gives before he has a reason to.
  afterBoss: (k: Kit): Beat[] => [
    tell('Then he let himself sink. A crocodile does not drown. That was what was left of the man, giving up.', { music: 'none', bed: { river: 0.6 }, hold: 6000, shot: on('deep', [stand('drevik', 0.6, 1.1, { y: 0.9, tip: -16, head: 12, lids: 0.9, near: [40, 20, 10], far: [55, 10, 10], shadow: 0, keys: [{ y: 1.5, tip: -28, at: 300, ms: 5200 }] })], { via: 'white', viaMs: 700, end: [0.54, 0.52, 0.92] }) }),
    tell('I was halfway up the bank. I could have kept walking.', { hold: 4400, shot: at('c3a', 'river', [k.beside(0.17, 0.8, { look: -1, y: 1.12 }), k.meAt(0.5, 0.86, { look: -1, y: 1.24, keys: [{ x: 0.38, walk: 1, at: 0, ms: 2400 }, { walk: 0, at: 2400, ms: 200 }, { head: -4, gaze: [-0.8, 0], at: 2700, ms: 500 }] })], { via: 'dissolve', viaMs: 700, from: [0.44, 0.5, 0.96], end: [0.4, 0.5, 0.86] }), acts: [cue('steps', 100, 0.6)] }),
    hush(5200, { bed: { river: 1 }, acts: [cue('splash', 100, 1.4), cue('hope', 1500, 0.8)], shot: on('deep', [
      { who: 'sunk-drevik', view: 'f', x: 0.56, y: 0.58, h: 0.56, face: true, look: 1, keys: [{ y: 0.72, at: 0, ms: 1250 }, { alpha: 0, at: 1240, ms: 16 }] },
      { who: `grip-${k.ME}`, view: 'f', x: 0.34, y: -0.1, h: 0.56, face: true, look: 1, roll: -16, keys: [{ x: 0.56, y: 0.72, roll: 0, at: 150, ms: 1100 }, { alpha: 0, at: 1240, ms: 16 }] },
      { who: `hold-${k.ME}-drevik`, view: 'f', x: 0.56, y: 0.72, h: 0.56, face: true, look: 1, alpha: 0, keys: [{ alpha: 1, at: 1240, ms: 16 }, { y: 0.77, at: 1300, ms: 500 }, { x: 0.5, y: 0.34, at: 2100, ms: 2600 }] },
    ], { end: [0.5, 0.5, 0.9] }) }),
    tell('I went back in.', { hold: 3600, shot: at('c3a', 'river', [k.beside(0.12, 0.7, { look: 1, y: 1.08 }), stand('drevik', 0.76, 1.0, { look: 1, y: 1.64, roll: -50, lids: 1, brow: 1, shadow: 0, keys: [{ x: 0.6, at: 0, ms: 4200 }] }), k.meAt(0.6, 1.0, { view: 'b', y: 1.44, look: -1, keys: [{ x: 0.44, walk: 0.7, at: 0, ms: 4200 }] })], { via: 'dissolve', viaMs: 900, from: [0.5, 0.52, 0.94], end: [0.44, 0.52, 0.86] }) }),
    who(DREVIK, 'Why did you pull me out?', { hold: 3800, music: 'camp', bed: { river: 0.6 }, shot: on('riverfire', [face('drevik', 0.64, 'near', { mild: 0.9, head: 16, lids: 0.62, brow: 1, gaze: [0, 0.4] })], { via: 'black', viaMs: 900, end: [0.58, 0.47, 0.88] }) }),
    k.mah('Because my father would have.', { hold: 4000, shot: on('riverfire', [k.me(0.42, 'near', { brow: 0.7, head: 4, gaze: [0.4, 0.3] })], { end: [0.44, 0.46, 0.84] }) }),
    tell('Something came for me too, on the night I lay down to die. It might have been a crocodile. That was the whole difference between us.', { hold: 6400, shot: at('n-bank', 'riverfire', [k.kneels(0.32, 0.42, { y: 0.96 }), k.lying(0.14, 0.42, { look: 1, y: 0.94 }), double('enemy-crocodile', 0.68, 0.42, [['death', 3, 1]], { y: 0.96, look: -1 })], { look: 'filmNight', via: 'dissolve', viaMs: 900, from: [0.44, 0.66, 0.68], end: [0.48, 0.58, 0.88], ms: 8000 }) }),
    ...lines(k, 'ch3', 'after', { shot: k.two('riverfire', { it: { gaze: [0.4, 0.1] }, him: { gaze: [0.5, 0], brow: 0.7, smile: 0.3 } }) }),
  ],
};

// ------------------------------------------------------------------ four: the ice

const SKARROW = 'Skarrow the Unburied';
/** where his hand is when he kneels on the ice to eat, which each drawing of him does in its own way */
const inHand: Record<string, [number, number]> = { bear: [0, -0.026], moose: [0.012, -0.165], boar: [0, -0.01], elk: [0, 0.028], platypus: [-0.018, -0.2], mountainLion: [0, 0.008], bobcat: [0.03, 0.012], buffalo: [0.012, 0.004], wolf: [0.03, 0.026], eagle: [0.02, 0.028], falcon: [0.034, 0.018] };
const rill = (text: string, d: Direction = {}) => who('Rill', text, { who: 'rillwarm', ...d });
const sorry = (text: string, d: Direction = {}) => who('Rill', text, { who: 'rillsad', ...d });
export const ch4 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5400, { music: 'camp', bed: { storm: 0.7 }, card: { over: 'Chapter Four', title: 'White Ground' }, shot: k.cross('n-ice', 'ice', [0.3, 1.0, 0.5], [0.5, 0.95, 0.4], { via: 'black', viaMs: 1400, from: [0.42, 0.68, 0.6], end: [0.5, 0.5, 1] }), acts: [cue('steps', 300, 0.6), cue('steps', 2500, 0.6)] }),
    tell('After the river there was only ice. Three weeks of it, and we had food for half.', { shot: on('ice', [k.me(0.56, 'near', { look: 1, lids: 0.45, head: 8 }), k.mate(0.2, 'near', { look: 1, lids: 0.4, head: 8 })], { end: [0.5, 0.47, 0.9] }) }),
    rill('You want Yorrun’s valley? I know a quick way. Ten days. I’ll take you, if you’ll share your food.', { shot: k.past('ice', face('rillwarm', 0.64, 'near', { brow: -0.15, lids: 0.14, gaze: [-0.1, 0], head: -2 }), { via: 'dissolve' }) }),
    ...lines(k, 'ch4', 'in', { shot: on('ice', [face('rillwarm', 0.9, 'near', { brow: -0.15, lids: 0.14, soft: 0.5 }), k.mate(0.42, 'near', { look: 1, lids: 0.2 })], { end: [0.46, 0.47, 0.88] }) }),
    tell(k.a.id === 'boar' ? 'The boar liked him. So did I. All I heard was “ten days.”' : `The ${k.low} did not trust him. I did not listen. All I heard was “ten days.”`, { shot: k.facing('ice', 'rill', { smile: 0.5, brow: 0.4 }) }),
    rill('What did he do to you, this Yorrun?', { music: 'none', bed: { fire: 0.6, wind: 0.35 }, shot: on('icefire', [face('rillwarm', 0.62, 'near', { brow: -0.15, smile: -0.4, lids: 0.18, gaze: [-0.2, 0] })], { via: 'black', viaMs: 1200, end: [0.57, 0.46, 0.88] }) }),
    k.mah('My father let a man live, and Yorrun killed him for it. He made me watch. I have not been right since.', { shot: on('icefire', [k.me(0.4, 'near', { head: 8, gaze: [0, 0.7], lids: 0.3, brow: 0.6 })], { end: [0.43, 0.46, 0.84] }) }),
    sorry('...I’m sorry. I mean that.', { hold: 4600, shot: on('icefire', [face('rillsad', 0.62, 'near', { brow: 0.25, head: 6, keys: [{ gaze: [0.2, 0.8], lids: 0.4, at: 2200, ms: 700 }] })], { from: [0.57, 0.46, 0.88], end: [0.58, 0.45, 0.72] }) }),
    tell('I gave him half of my food. My father would have. I thought that I had made a friend.', { hold: 6000, shot: on('icefire', [k.myHand(0.12, 0.72, 'open', { h: 0.52, keys: [{ x: 0.42, y: 0.72, at: 200, ms: 2200 }] }), thing('food', 0.12, 0.64, 0.24, { keys: [{ x: 0.42, y: 0.64, at: 200, ms: 2200 }] }), face('rillwarm', 0.86, 'near', { smile: -1.7, brow: 0.75, gaze: [-0.4, 0.9], lids: 0.42, head: 6 })], { end: [0.55, 0.5, 0.9] }) }),
    hush(3800, { bed: { storm: 0.6, crows: 1, drone: 0.7 }, shot: film('c4i', { via: 'dissolve', viaMs: 800, ms: 4000 }), acts: [cue('sting', 700, 0.8), cue('wings', 1400, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    k.mah('They never touched you, Rill. They flew right past you.', { music: 'camp', bed: { storm: 0.5, wind: 0.4 }, shot: k.facing('ice', 'rill', { brow: 0.4 }, { via: 'black' }) }),
    rill('...Lucky me.', { hold: 4200, shot: k.past('ice', face('rillwarm', 0.64, 'near', { lids: 0.18, gaze: [0.8, 0.2], keys: [{ smile: -0.9, brow: 0.5, gaze: [0.7, 0.7], at: 2000, ms: 700 }] }), push([0.55, 0.48, 0.94], [0.58, 0.46, 0.76], 4200)) }),
    ...lines(k, 'ch4', 'won', { shot: k.two('ice', { him: { look: 1 } }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    sorry('This is as far as I go. Sessik ran ahead of you, and he told them your name. The Broken Pack paid me to bring you here. I’m sorry.', { music: 'none', bed: { storm: 0.9 }, shot: k.past('ice', face('rillsad', 0.64, 'near', { brow: 0.25, gaze: [0, 0.5] }), { via: 'white', viaMs: 900 }) }),
    k.mah('I gave you half my food.', { hold: 4200, shot: on('ice', [k.me(0.44, 'near', { brow: 1 })], { end: [0.45, 0.45, 0.8] }) }),
    tell('He took his purse, and he went. We were still looking for the way out when it got dark.', { hold: 6000, shot: at('n-ice', 'ice', [{ who: 'rillback', view: 'f', x: 0.56, y: 0.97, h: 0.74, shadow: 0.7, walk: 1, keys: [{ x: 0.6, y: 0.68, h: 0.17, walk: 1, at: 0, ms: 6000 }] }, ...k.nape(0.12, { soft: 0.6, dark: 0.35 })], { end: [0.53, 0.5, 0.88], ms: 6000 }), acts: [cue('steps', 100, 0.8), cue('grief', 700, 0.9)] }),
    who(SKARROW, 'Tired. Hungry. Nobody coming to help. That is how my tribe likes them. We wait, and then we eat.', { hold: 7000, bed: { storm: 0.8, drone: 0.8, crows: 0.7 }, shot: on('icenight', [face('skarrow', 0.6, 'near', { glow: RED, y: 1.2, keys: [{ y: 0.46, at: 0, ms: 900 }, { head: 8, at: 2800, ms: 1500 }] })], { via: 'black', viaMs: 900, end: [0.56, 0.46, 0.84] }), acts: [cue('wings', 0, 1.2), cue('boom', 850, 0.7), { do: 'shake', v: 0.5, at: 880 }] }),
    ...lines(k, 'ch4', 'boss', { shot: on('icenight', [k.mate(0.66, 'near', { x: 0.8, keys: [{ x: 0.62, at: 300, ms: 1500 }] }), k.me(0.34, 'near', { lids: 0.4, head: 6, keys: [{ lids: 0, head: 0, at: 2200, ms: 700 }] })], { end: [0.5, 0.48, 0.9] }) }),
    k.mah('Then come and try.', { hold: 3400, shot: k.facing('icenight', 'skarrow', { brow: -1, lids: 0.12 }, push([0.45, 0.46, 0.92], [0.4, 0.44, 0.68], 3400)), acts: [cue('drum', 300, 1), cue('riser', 700, 0.7)] }),
  ],
  // The magic breaks here. A good animal can say enough. He takes what it will not give, and it goes silent.
  afterBoss: (k: Kit): Beat[] => {
    const snow = { hand: 1.1 } as const;
    return [
      tell('I had him beaten. He was on his knees in the snow, and he had stopped fighting.', { hold: 4800, music: 'none', bed: { storm: 0.5, heart: 1, drone: 0.9 }, acts: [cue('fall', 200, 0.9)], shot: at('n-snownight', 'icenight', [double('enemy-vulture', 0.64, 0.5, [['death', 3, 1]]), k.meDoes(0.38, 0.58, [['claw', 0, 1]])], { ...snow, via: 'white', viaMs: 600, from: [0.5, 0.62, 0.76], end: [0.52, 0.64, 0.6], ms: 6000 }) }),
      hush(4200, { acts: [cue('riser', 0, 0.7), cue('fall', 780, 1.2), { do: 'shake', v: 0.9, at: 800 }, cue('boom', 800, 0.7), cue('drum', 2300, 0.6)], shot: at('n-snownight', 'icenight', [double('enemy-vulture', 0.655, 0.95, [['death', 2, 1], ['death', 3, 260]], { y: 1.14, dark: 0.93, keys: [{ y: 1.17, at: 800, ms: 160 }, { y: 1.215, at: 1300, ms: 2600 }] }), k.meDoes(0.36, 1.25, [['claw', 3, 1], ['claw', 3, 680], ['claw', 1, 90]], { y: 1.3, dark: 0.96, keys: [{ y: 1.33, at: 1300, ms: 2600 }] })], { ...snow, hand: 1.6, from: [0.5, 0.5, 1], end: [0.54, 0.5, 0.86], ms: 4400, roll: -4, rollTo: -9 }) }),
      ...lines(k, 'ch4', 'after', { shot: on('icenight', [k.me(k.antlers ? 0.26 : 0.34, 'close', { head: 6, brow: -1, jaw: 0.15, lids: 0.1, keys: [{ head: 2, brow: -0.15, at: 1300, ms: 500 }] }), k.mate(0.72, 'close', { x: 1.25, brow: 1, head: 4, keys: [{ x: k.antlers ? 0.8 : 0.64, at: 200, ms: 1000 }] })], { ...snow, ms: 7000 }), acts: [k.call(0, 1.3)] }),
      tell(`The ${k.low} said enough, and it stopped giving. I took it anyway.`, { hold: 7000, bed: { heart: 1.2, drone: 1 }, acts: [cue('riser', 300, 1), { do: 'fade', v: 1, ms: 90, at: 6000 }, cue('boom', 6000, 1)], shot: on('icenight', [k.me(0.5, 'close', { view: 'f', head: 3, brow: -1, lids: 0.18, glow: [1, 0.12, 0.06], rim: [0.7, 0.1, 0.06], light: [0.62, 0.42, 0.5] })], { ...snow, hand: 1.8, end: [0.5, 0.46, 0.74], ms: 6000, ease: 'in', roll: 3, rollTo: 11 }) }),
      hush(3400, { bed: { wind: 0.2 }, shot: on('icenight', [k.mate(0.6, 'near', { view: 'f', lids: 1, head: 8, dark: 0.35 })], { via: 'black', viaMs: 1200, ms: 5000 }) }),
      tell(`I let go of him. For the first time since that night in the grass, I could not hear the ${k.low}.`, { hold: 6600, bed: { wind: 0.4 }, acts: [cue('breath', 700, 1.4)], shot: at('n-snownight', 'icenight', [k.kneels(0.42, 0.52, { look: 1 }), double('enemy-vulture', 0.68, 0.5, [['death', 3, 1]])], { via: 'dissolve', viaMs: 900, from: [0.5, 0.62, 0.72], end: [0.5, 0.54, 0.95], ms: 9000 }) }),
      tell(`The ${k.low} was down in the snow beside me. I had taken so much that it could not stand. I had not seen it fall.`, { hold: 7000, shot: at('n-snownight', 'icenight', [double('enemy-vulture', 0.86, 0.28, [['death', 3, 1]], { y: 0.7, dark: 0.35 }), k.kneels(k.antlers ? 0.72 : 0.63, 0.62, { look: -1, y: 0.93 }), k.fallen(k.antlers ? 0.2 : 0.3, k.antlers ? 0.8 : 1.0, { look: 1, y: 1.0, dark: 0.2 })], { via: 'dissolve', viaMs: 700, from: [0.5, 0.6, 0.86], end: [0.46, 0.68, 0.66], ms: 8000 }), acts: [cue('grief', 600, 0.8)] }),
      who(SKARROW, 'You stopped. Nobody ever stopped for me.', { hold: 4800, shot: on('icenight', [face('skarrow', 0.62, 'near', { head: 6, brow: 1, gaze: [-0.4, -0.5] }), ...k.nape(0.1, { soft: 0.7, dark: 0.45 })], { ...snow }) }),
      hush(4800, { music: 'camp', acts: [cue('hope', 900, 0.8)], shot: on('icenight', [hand('skarrow', 1.1, 0.62, 'open', { look: -1, keys: [{ x: 0.66, y: 0.6, at: 700, ms: 1300 }] }), k.myHand(0.1, 0.52, 'open', { keys: [{ x: 0.36, y: 0.5, at: 0, ms: 1700 }, { x: 0.2, y: 0.52, at: 3100, ms: 1500 }] }), thing('food', 0.1, 0.42, 0.25, { keys: [{ x: 0.36, y: 0.4, at: 0, ms: 1700 }, { x: 0.63, y: 0.5, at: 2200, ms: 800 }] })], { end: [0.5, 0.5, 0.9] }) }),
      tell(`I gave him half of what I had left. We ate, and nobody spoke. Then, very quietly, I could hear the ${k.low} again.`, { hold: 7200, bed: { wind: 0.4 }, shot: at('n-snownight', 'icenight', [k.kneels(0.45, 0.62, { y: 0.93 }), double('enemy-vulture', 0.72, 0.6, [['death', 3, 1]], { y: 0.94 }), thing('food', 0.522 + inHand[k.a.id][0], 0.862 + inHand[k.a.id][1], 0.055), thing('food', 0.634, 0.872, 0.055), double(k.a.id, 0.24, 0.62 * k.tall, [['death', 5, 1], ['death', 4, 4300], ['death', 3, 5000]], { look: 1, y: 0.97 })], { via: 'dissolve', viaMs: 1100, from: [0.5, 0.58, 0.88], end: [0.42, 0.66, 0.66], ms: 9000 }) }),
      k.mind(BACK_VOICES[k.a.id], { hold: 5200, acts: [k.call(0, 0.6), cue('bond', 200, 0.7)], shot: k.two('icenight', { him: { brow: 1, lids: 0.7, gaze: [0, 0.5], head: 6, keys: [{ lids: 0, gaze: [0.6, 0], smile: 0.7, head: -2, at: 900, ms: 700 }] }, it: { x: 0.64 }, from: [0.5, 0.5, 0.93], end: [0.51, 0.48, 0.8] }) }),
    ];
  },
};

// ------------------------------------------------------------------ five: the black canopy

const CORVATH = 'Corvath the Unbound', TALON = 'Broken Pack Talon';
export const ch5 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'none', bed: { crows: 1, wood: 0.8, drone: 0.4 }, card: { over: 'Chapter Five', title: 'The Black Canopy' }, shot: k.travel('c5a', 'black', { h: 0.36, via: 'black', viaMs: 1500, from: [0.44, 0.62, 0.76], end: [0.54, 0.54, 0.92] }), acts: [cue('wings', 2400, 0.7)] }),
    tell('One more wood, and then Yorrun’s valley. The leader of the whole Broken Pack lives here. His name is Corvath.', { shot: on('black', [k.mate(0.2, 'near', { look: 1, soft: 0.2 }), k.me(0.58, 'near', { look: 1, gaze: [0, -0.7], head: -6 })], { end: [0.52, 0.46, 0.88] }), acts: [cue('whisper', 300, 1.2), cue('wings', 2300, 0.8)] }),
    k.mah('What if there is nothing left of me, after Yorrun?', { hold: 5000, bed: { fire: 0.6, wood: 0.6, crows: 0.25 }, shot: at('c5f', 'blackfire', [k.kneels(0.34, 0.4, { y: 0.96 }), k.lying(0.72, 0.42, { look: -1, y: 0.94 })], { via: 'black', viaMs: 1400, from: [0.5, 0.52, 0.96], end: [0.5, 0.62, 0.74], ms: 7000 }) }),
    k.mind(FIRE_VOICES[k.a.id].after, { shot: on('blackfire', [k.mate(0.58, 'near', {})], { end: [0.56, 0.47, 0.86] }) }),
    k.mah('You never told me why it was me.', { hold: 3600, shot: on('blackfire', [k.me(0.42, 'near', { gaze: [0.6, 0], brow: 0.6 })], { end: [0.44, 0.46, 0.86] }) }),
    k.mind(WHY_VOICES[k.a.id], { hold: 7200, music: 'camp', acts: [k.call(0, 0.5), cue('hope', 1600, 0.9)], shot: k.two('blackfire', { him: { gaze: [0.6, 0], brow: 0.8, keys: [{ lids: 0.5, gaze: [0, 0.6], head: 6, at: 4200, ms: 1100 }] }, it: { x: 0.68, ...k.kind, lids: 0.45, head: 12, gaze: [0.5, 0.8], keys: [{ head: -1, lids: 0.12, gaze: [0.5, -0.2], at: 3300, ms: 1100 }, { tender: 0.5, at: 5200, ms: 900 }] }, end: [0.51, 0.48, 0.82], ms: 9000 }) }),
    ...lines(k, 'ch5', 'in', { music: 'none', bed: { crows: 1, wood: 0.8, drone: 0.6 }, shot: k.loom('black', { gaze: [0.2, -0.6], brow: 0.2 }, { via: 'black', viaMs: 1100 }) }),
    who(TALON, 'You are Orren’s son. Corvath said that you would come.', { shot: on('black', [lesser('corvath', 0.6, { tint: TINT.talon, y: 0.26, head: 22, keys: [{ head: 12, at: 1500, ms: 500 }] })], { end: [0.56, 0.45, 0.86] }), acts: [cue('sting', 0, 0.7)] }),
    k.mah('What is my father to Corvath?', { hold: 3400, shot: k.facing('black', 'corvath', { brow: 0.3, gaze: [0.4, -0.4], head: -5 }) }),
    who(TALON, 'He was up in a tree, the night that your father let that man go. He heard every word that was said.', { shot: k.past('black', lesser('corvath', 0.66, { tint: TINT.talon, y: 0.28, head: 18 })), acts: [cue('riser', 2200, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    k.mah('Corvath is at the top of this wood. He knows what my father said, and I am going to beat it out of him.', { music: 'none', bed: { wood: 0.8, crows: 0.4 }, shot: at('c5a', 'black', [k.beside(0.2, 0.6, {}), k.meAt(0.42, 0.62, { look: 1, keys: [{ x: 0.6, walk: 1, at: 200, ms: 4200 }] })], { via: 'black', from: [0.44, 0.58, 0.86], end: [0.54, 0.56, 0.8], ms: 5000 }), acts: [cue('steps', 300, 0.7)] }),
    ...lines(k, 'ch5', 'won', { shot: on('black', [k.mate(0.48, 'near', { look: 1 })]) }),
  ],
  // Mercy has a bill, and he is shown it.
  beforeBoss: (k: Kit): Beat[] => [
    who(CORVATH, 'You have his face.', { hold: 5600, music: 'none', bed: { wind: 0.8, crows: 0.3 }, acts: [cue('beat', 1900, 0.6), cue('wings', 200, 0.6)], shot: at('n-ridge', 'ridge', [stand('corvath', 0.68, 0.62, { y: 0.93 }), k.meAt(0.16, 0.8, { view: 'b', y: 1.12 })], { via: 'black', viaMs: 1400, from: [0.5, 0.5, 1], end: [0.56, 0.46, 0.8], ms: 6000 }) }),
    k.mah('You were there. You saw my father let him go.', { hold: 4000, shot: k.facing('ridge', 'corvath', { brow: -0.3 }) }),
    who(CORVATH, 'I had waited two years for that war. Ravens eat well after a battle. Then your father gave one man his hand, and the man went home, and he talked. Two tribes put down their spears.', { hold: 8000, shot: on('ridge', [face('corvath', 0.6, 'near', { glow: RED, head: 2, keys: [{ head: 10, at: 3000, ms: 1400 }] })], { end: [0.56, 0.45, 0.82], ms: 9000 }) }),
    who(CORVATH, 'You are just like him. You let Sessik walk. He brought me your name, so I paid Rill to find you. I do like mercy.', { hold: 6600, shot: k.past('ridge', face('corvath', 0.66, 'near', { glow: RED, lids: 0.25 })) }),
    ...lines(k, 'ch5', 'boss', { shot: on('ridge', k.antlers ? [k.me(0.7, 'mid', { look: 1, brow: -0.8, lids: 0.1 }), k.mate(0.24, 'near', { look: 1 })] : [k.mate(0.2, 'near', { look: 1 }), k.me(0.58, 'near', { look: 1, brow: -0.8, lids: 0.1 })], { end: [0.5, 0.48, 0.88] }) }),
    who(CORVATH, 'You are thin. But there are a great many of us, and nobody will go without.', { hold: 4800, shot: at('n-ridge', 'ridge', [double('beast-raven', 0.92, 0.24, [['idle', 0, 1]], { y: 0.9, look: -1, dark: 0.6 }), stand('corvath', 0.68, 0.8, { y: 0.96, near: [55, 30, 0], far: [70, 20, 0], jaw: 0.3 }), double('beast-raven', 0.5, 0.18, [['idle', 0, 1]], { y: 0.86, look: -1, dark: 0.6 }), k.meDoes(0.26, 0.76, [['idle', 0, 1]], { y: 1.0 })], { from: [0.52, 0.52, 0.96], end: [0.52, 0.54, 0.84] }), acts: [cue('wings', 500, 1.2), cue('drum', 1200, 1)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    k.mah('You heard them that night. Why did my father let him go?', { hold: 4800, music: 'none', bed: { wind: 0.8 }, shot: at('n-ridge', 'ridge', [double('enemy-raven', 0.66, 0.62, [['death', 3, 1]], { y: 0.94, look: -1 }), k.meAt(0.36, 0.76, { y: 0.98 })], { via: 'white', viaMs: 700, from: [0.5, 0.52, 0.92], end: [0.52, 0.56, 0.78] }) }),
    who(CORVATH, 'The man asked him the same. Your father said that he was an honorable man, and so was he. The man did not believe that was all of it.', { shot: on('ridge', [face('corvath', 0.6, 'near', { head: -6, gaze: [-0.4, -0.5] })], { end: [0.56, 0.45, 0.84], ms: 8000 }) }),
    who(CORVATH, 'So he told him the rest.', { hold: 2800, shot: on('ridge', [face('corvath', 0.6, 'near', { head: -4, lids: 0.3 })], push([0.57, 0.44, 0.7], [0.57, 0.44, 0.6], 3400)) }),
    who(CORVATH, '“I have a boy asleep in that camp. I want this to stop before it gets to him.”', { hold: 6200, voice: 'over', bed: { fire: 0.5, heart: 0.5 }, acts: [cue('grief', 300, 0.8)], shot: film('n-asleep', { look: 'filmFire', via: 'dissolve', viaMs: 900, memory: 0.42, from: [0.4, 0.52, 0.62], end: [0.38, 0.54, 0.44], ms: 7000 }) }),
    hush(5200, { bed: { rain: 0.8, heart: 0.6 }, acts: [cue('hope', 1500, 0.7), cue('thunder', 3200, 0.3)], shot: on('storm', gripped('orren', 'stranger', { come: 200, meet: 1500, light: WET }), { memory: 0.3, via: 'dissolve', viaMs: 900, end: [0.5, 0.5, 0.86] }) }),
    hush(5400, { bed: { wind: 0.7, heart: 0.8 }, shot: on('ridge', [k.me(0.48, 'close', { view: 'f', gaze: [0, 0.5], brow: 0.6, keys: [{ lids: 1, brow: 1, head: 5, at: 1500, ms: 1300 }] })], { via: 'dissolve', viaMs: 900, end: [0.5, 0.46, 0.8], ms: 7000 }) }),
    who(CORVATH, 'I wanted my war back. I burned four of Yorrun’s camps, and I left that tribe’s spears in the ashes. Yorrun believed it. And the man’s people still would not fight.', { shot: on('ridge', [face('corvath', 0.6, 'near', { head: 6, gaze: [0, 0.4] })], { via: 'dissolve', viaMs: 700, end: [0.56, 0.45, 0.8], ms: 8000 }) }),
    k.mah('Then my father beat you, with one open hand. Get up, Corvath. I am not going to feed you another death.', { music: 'camp', hold: 6000, shot: k.facing('ridge', 'corvath', { brow: 0.2, head: 2 }) }),
    ...lines(k, 'ch5', 'after', { shot: k.two('ridge', { him: { brow: 0.7, gaze: [0, 0.4] }, it: { ...k.kind, gaze: [0.4, 0.3] } }) }),
    tell('He wanted it to stop before it got to me. It had got to me. I kept walking.', { hold: 7200, shot: at('c5q', 'valley', [k.beside(0.2, 0.44, { y: 0.98 }), k.meAt(0.34, 0.46, { view: 'b', y: 1.0 })], { via: 'dissolve', viaMs: 1400, from: [0.4, 0.62, 0.72], end: [0.5, 0.5, 1], ms: 9000 }), acts: [cue('drum', 2600, 0.7)] }),
  ],
};
