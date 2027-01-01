import { FIRE_VOICES } from '../../data/fireVoices';
import { flinch, glance, harden, pricks, shut, sinks, slowBlink, soften } from '../acting';
import type { Actor } from '../puppets';
import { at, cue, face, film, gripped, hand, hush, on, say, tell, type Beat, type Kit } from '../kit';

// One night, told plainly: the fight, the honorable man his father helped up off the ground, the chief
// who had never spared anyone, and what that left of Mahery. Four things are put down here to be picked
// up later: “only afraid”, “I would do it again”, that Yorrun killed two people that night, and the
// draw he feels towards something in the grass that he cannot see.
// What is past is a drawn cartoon. From the bond on it is all painted, like the fights: that is how he
// has seen the world since. A bond is for life, and nobody changes back.

const CHIEF = 'Chief Yorrun';
/** the storm the battle is fought in */
const storm = { look: 'filmNight', memory: 0.12 } as const;
/** two hands, with the moon on them */
export const WET: [number, number, number] = [0.86, 0.9, 1.04];
/** the clan's fire on the night of the sentence */
const court = { look: 'filmFire', memory: 0.08 } as const;

/** the boy, held where he can see it */
const watching = (keys: Actor['keys'], o: Partial<Actor> = {}) => on('campfire', [face('boy', 0.5, 'near', { h: 1.02, y: 0.48, brow: 1, ...o, keys })], { ...court, end: [0.5, 0.46, 0.84], ms: 4000 });
/** who a forbidden bond has eaten: a shape, two lit eyes, and gone */
const eaten = (who: string, look: 1 | -1, keys: Actor['keys']) => on('grass', [face(who, look > 0 ? 0.42 : 0.58, 'near', { look, dark: 0.82, glow: [1, 0.13, 0.05], keys })], { look: 'filmNight', from: [0.5, 0.47, 0.88], end: [0.5, 0.46, 0.76], ms: 1800 });

export const PROLOGUE_WAKE: Beat[] = [
  tell('My name is Mahery. I lost everything I had in one night.', {
    hold: 5600, bed: { rain: 1, wind: 0.5 }, music: 'none', acts: [cue('thunder', 500, 0.9), { do: 'flash', v: 0.5, at: 500 }, cue('drum', 1900, 0.6), cue('spears', 3050, 0.7), cue('spears', 4200, 0.5)],
    shot: film('p01', { ...storm, via: 'black', viaMs: 1800, end: [0.5, 0.52, 0.86] }),
  }),
  tell('We were at war. My father, Orren, was bonded to the wolf, like most of our clan. He was the best fighter we had, and he hated every minute of it.', { shot: film('p02', { ...storm, from: [0.5, 0.48, 1], end: [0.5, 0.42, 0.8] }), acts: [cue('spears', 400, 0.7)], then: [[6200, film('p02', { ...storm, from: [0.5, 0.36, 0.56], end: [0.5, 0.35, 0.46], ms: 4500 })]] }),
  tell('He beat a man from another good tribe, no worse than ours. He had him on his knees, with a spear at his throat. One push would have done it.', { shot: film('p03', { ...storm, at: [0.36, 0.43], end: [0.52, 0.49, 0.86] }), acts: [cue('beat', 1200, 0.7), cue('beat', 2300, 0.8), cue('beat', 5200, 0.8), cue('breath', 7000, 0.6)], then: [[4000, film('p03', { ...storm, at: [0.72, 0.45], from: [0.7, 0.44, 0.6], end: [0.72, 0.43, 0.5], ms: 3200 })], [6700, film('p04', { ...storm, from: [0.5, 0.38, 0.62], end: [0.5, 0.36, 0.5], ms: 4000 })]] }),
  say('Orren', 'I watched you fight. You are an honorable man, and so am I. Get up. Enough people have died tonight.', { who: 'father', hold: 6400, shot: film('p04s', { ...storm }), acts: [cue('breath', 300, 0.8)] }),
  tell('And he held out his hand.', { hold: 5400, acts: [cue('hope', 2500, 0.8), cue('thunder', 3600, 0.4)], shot: on('storm', gripped('orren', 'stranger', { light: WET }), { memory: 0.12, via: 'dissolve', viaMs: 700, end: [0.5, 0.5, 0.88] }) }),
  tell('That night they stood my father in front of the whole clan. Our chief, Yorrun, had seen it all, and he had never spared anyone in his life.', { hold: 4600, bed: { fire: 0.8, drone: 0.7 }, acts: [cue('drum', 300, 0.9), cue('drum', 1500, 0.9)], shot: film('p06', { ...court, via: 'dissolve', viaMs: 1100, end: [0.5, 0.54, 0.78], ms: 5000 }), then: [[4100, watching([...glance(300, -0.6, 0), { gaze: [0.5, -0.1], lids: 0, at: 1500, ms: 150 }, ...slowBlink(2100)])], [6900, film('p07', { ...court, from: [0.5, 0.42, 0.66], end: [0.5, 0.41, 0.56], ms: 4000 })]] }),
  say(CHIEF, 'You gave him your hand, Orren. He will be back, and he will come for our children. Mercy is only a slower way to die.', { who: 'chief', shot: film('p07s', { ...court, from: [0.5, 0.48, 0.94], end: [0.5, 0.45, 0.7], ms: 8000 }), then: [[4300, film('p08', { ...court, from: [0.5, 0.42, 0.8], end: [0.5, 0.41, 0.68], ms: 3000 })], [6400, film('p07s', { ...court, from: [0.5, 0.42, 0.62], end: [0.5, 0.4, 0.46], ms: 3400 })]] }),
  say('Orren', 'He is an honorable man, Yorrun, and he was only afraid. Most of them are. I would do it again.', { who: 'father', hold: 5400, shot: film('p08s', { ...court }), acts: [cue('riser', 2600, 0.6)], then: [[4900, watching([...flinch(150), { brow: 1, lids: 0, head: 4, at: 1000, ms: 300 }, { lids: 0.5, smile: -0.7, at: 1700, ms: 400 }])]] }),
  tell('I was sixteen. They held me there and made me watch.', {
    bed: { fire: 0.6, drone: 0.8, heart: 1 }, acts: [cue('riser', 1900, 0.9), cue('blade', 4200, 0.9), { do: 'fade', v: 1, ms: 60, at: 4260 }], hold: 4500,
    shot: film('p10', { ...court, end: [0.5, 0.4, 0.5], ms: 4400, ease: 'in' }),
  }),
  hush(3200, { bed: {}, acts: [cue('boom', 0, 1)], shot: film('p11', { look: 'filmNight' }) }),
  say(CHIEF, 'Get out, boy. Let the cold have you. If I ever see your face again, I will finish this.', { who: 'chief', bed: { fire: 0.6, drone: 0.8 }, shot: film('p12', { ...court, via: 'black', viaMs: 700, end: [0.5, 0.48, 0.92], ms: 8000 }), acts: [cue('sting', 3600, 0.7)], then: [[3700, watching([{ gaze: [-0.5, -0.5], at: 200, ms: 200 }, ...shut(900), { gaze: [-0.5, -0.4], lids: 0.1, brow: 0.1, head: 3, at: 2200, ms: 400 }], { head: 10, lids: 0.5, gaze: [0, 0.7] })]] }),
  tell('Yorrun killed two people that night. I was only the one who could still walk.', { bed: { wind: 0.7 }, acts: [cue('steps', 200, 0.7), cue('steps', 2400, 0.6)], shot: film('p13', { via: 'dissolve', viaMs: 1000, from: [0.5, 0.55, 0.86], end: [0.5, 0.5, 1] }), then: [[3300, on('grass', [face('boy', 0.46, 'near', { h: 1.02, y: 0.48, brow: 1, lids: 0.45, head: 9, gaze: [0, 0.7], keys: [{ gaze: [-0.8, 0], lids: 0.1, head: 2, at: 700, ms: 250 }, { lids: 1, at: 1900, ms: 200 }, { gaze: [0.2, 0.6], lids: 0.45, head: 9, at: 2300, ms: 400 }] })], { look: 'filmNight', end: [0.48, 0.46, 0.84], ms: 4000 })]] }),
  hush(5400, { music: 'theme', bed: { wind: 0.5 }, card: { title: 'Mahery', style: 'title' }, acts: [cue('title', 0, 0.9)], shot: film('p15', { via: 'black', viaMs: 900 }) }),
  tell('On the second night, something was following me. I was not afraid of it. I felt it the way you feel a fire when you come in from the cold.', { hold: 6800, bed: { night: 1, wind: 0.25 }, music: 'none', acts: [cue('steps', 300, 0.5)], shot: at('p13', 'grass', [{ who: 'eyes', view: 'f', x: 0.17, y: 0.67, h: 0.05, face: true, alpha: 0, light: [1.3, 1.2, 1], keys: [{ alpha: 1, at: 1300, ms: 700 }, { alpha: 0, at: 3300, ms: 160 }, { x: 0.37, y: 0.76, h: 0.075, at: 3500, ms: 200 }, { alpha: 1, at: 4300, ms: 500 }] }], { look: 'filmNight', fore: null, via: 'dissolve', viaMs: 1500, from: [0.46, 0.56, 0.9], end: [0.56, 0.6, 0.68], ms: 8000 }), then: [[5600, on('grass', [face('boy', 0.44, 'near', { h: 1.02, y: 0.48, brow: 0.6, lids: 0.15, gaze: [0, 0.3], keys: [{ gaze: [0.9, 0.2], lids: 0, at: 400, ms: 120 }, { head: 5, brow: 0.9, at: 900, ms: 600 }, ...slowBlink(1900, 200), { lids: 0.3, smile: 0.2, at: 2700, ms: 600 }] })], { look: 'filmNight', end: [0.47, 0.46, 0.84], ms: 4400 })]] }),
  tell('On the third night I lay down, and I did not plan on getting up.', { hold: 5000, shot: film('p16', { look: 'filmNight', via: 'dissolve', viaMs: 1500, from: [0.5, 0.5, 0.84], end: [0.5, 0.5, 1] }), then: [[3000, film('p16', { look: 'filmNight', from: [0.35, 0.5, 0.56], end: [0.33, 0.5, 0.44], ms: 3600 })]] }),
  tell('In our country, a person and an animal can be ready for each other. Both of them feel it, and it draws them together. We call it a bond, and it is for life.', { hold: 6800, bed: { night: 0.6, drone: 0.6 }, shot: film('p17', { look: 'filmNight', via: 'black', viaMs: 1200, end: [0.5, 0.5, 0.72], ms: 9000 }), acts: [cue('breath', 900, 1), cue('beat', 2400, 0.7), cue('beat', 3500, 0.8)], then: [[3700, film('p16w', { look: 'filmNight', from: [0.33, 0.5, 0.46], end: [0.33, 0.5, 0.56], ms: 3000 })], [6300, film('p17', { look: 'filmNight', from: [0.5, 0.5, 0.8], end: [0.5, 0.5, 0.72], ms: 4400 })]] }),
  tell('But the gods have forbidden some of them. A good animal knows when it has had enough. Those never do. They eat the person, and the face goes first. I could not see which kind had come for me.', { hold: 8400, bed: { night: 0.4, drone: 0.9 }, shot: film('p17', { look: 'filmNight', via: 'glide', viaMs: 8000, from: [0.5, 0.5, 0.72], end: [0.5, 0.5, 0.46], ms: 9000 }), acts: [cue('beat', 700, 0.8), cue('beat', 1900, 0.9), cue('beat', 3000, 1), cue('breath', 9800, 1), cue('beat', 4600, 1), cue('beat', 6200, 1), cue('beat', 7800, 1)], then: [[4300, eaten('sessik', 1, [{ head: 9, at: 300, ms: 900 }])], [5900, eaten('vethra', -1, [{ lids: 1, at: 300, ms: 140 }, { lids: 0, head: -4, at: 600, ms: 160 }])], [7500, eaten('drevik', 1, [{ jaw: 1, head: -6, at: 250, ms: 700 }])], [9100, film('p17', { look: 'filmNight', from: [0.5, 0.5, 0.6], end: [0.5, 0.5, 0.42], ms: 4500 })]] }),
];

/** They feel it join them, they can hear each other, and it makes him what he is from then on. */
export const bonding = (k: Kit): Beat[] => {
  const { a } = k, v = a.voice.prologue, gold: Partial<Actor> = { light: [0.98, 0.84, 0.62], rim: [0.7, 0.46, 0.16] };
  // brow to brow: where its eyes come to rest, and how far its head turns; antlers stay above him, and those two put their noses to him
  const [bx, by, turn] = ({ bear: [0.285, 0.44, 72], wolf: [0.27, 0.46, 74], moose: [0.17, 0.17, 26], elk: [0.17, 0.17, 26], eagle: [0.25, 0.44, 72], platypus: [0.25, 0.42, 72] } as Record<string, [number, number, number]>)[a.id] ?? [0.255, 0.43, 72];
  const boy = (x: number, o: Partial<Actor> = {}) => face('boy', x, 'near', { h: 1.12, y: 0.46, ...o });
  return [
    tell(`It was ${/^[aeiou]/i.test(a.name) ? 'an' : 'a'} ${k.low}${a.id === 'wolf' ? ', like my father’s' : ''}. It had felt the same thing that I had, all that way.`, { hold: 5600, bed: { night: 0.6, drone: 0.4 }, music: 'none', acts: [cue('breath', 300), k.call(1500, 0.6)], shot: on('grass', [k.mate(0.54, 'near', { view: 'f', alpha: 0, keys: [{ alpha: 1, at: 200, ms: 1800 }, { lids: 1, at: 2600, ms: 220 }, { lids: 0.2, head: 6, at: 3000, ms: 500 }] })], { via: 'black', viaMs: 700 }), then: [[3900, on('grass', [k.mate(0.56, 'near', { head: -2, gaze: [-0.4, 0.5], keys: [...pricks(150, -0.5, 0.6), { head: 9, lids: 0.35, ears: 0, at: 1000, ms: 700 }] })], { look: 'filmNight', end: [0.54, 0.46, 0.84], ms: 3000 })]] }),
    tell('It put its head against mine, and something in us joined. I felt its heart beating next to my own.', {
      hold: 7000, bed: { night: 0.4, heart: 0.8 }, shot: at('p16', 'grass', [k.mate(0.1, 'near', { x: 0.02, y: 0.1, h: 0.5, look: 1, roll: 20, keys: [{ x: bx, y: by, roll: turn, at: 200, ms: 2100 }, { lids: 1, at: 2200, ms: 700 }] })], { look: 'filmNight', via: 'dissolve', viaMs: 1300, from: [0.44, 0.5, 0.92], end: [0.32, 0.52, 0.66], ms: 7000 }),
      acts: [cue('bond', 1800, 1), { do: 'light', x: 0.38, y: 0.72, n: 18, at: 2000, color: [1, 0.78, 0.36] }, cue('beat', 2600, 0.8), cue('beat', 2850, 0.6), cue('beat', 4000, 0.8), cue('beat', 4250, 0.6)],
    }),
    say('Mahery', '...I can hear you.', { who: 'man', hold: 3400, shot: on('grass', [boy(0.5, { brow: 1, lids: 1, gaze: [0.4, -0.2], ...gold, keys: [{ lids: 0.5, at: 300, ms: 400 }, { lids: 1, at: 800, ms: 150 }, { lids: 0, gaze: [0.6, 0], at: 1050, ms: 200 }, { smile: 0.3, head: 4, at: 1700, ms: 600 }] })], { end: [0.5, 0.46, 0.8] }) }),
    k.mind(FIRE_VOICES[a.id].bond, { shot: on('grass', [k.mate(0.56, 'near', { ...gold, head: 9, gaze: [-0.4, 0.6], keys: [...slowBlink(500), ...pricks(1300, -0.5, 0.5), { head: 13, lids: 0.3, at: 2100, ms: 700 }] })], { end: [0.54, 0.46, 0.84] }) }),
    tell('What it lent me, it went without. What hurt me, it felt. It could say “enough”. Nothing could make me listen but me.', { hold: 7600, shot: on('grass', [boy(0.4, { gaze: [0.6, 0], brow: 0.8, ...gold, keys: [...slowBlink(900), { gaze: [0, 0.7], lids: 0.4, head: 5, at: 2200, ms: 400 }] }), k.mate(0.84, 'close', { soft: 0.5, dark: 0.35 })], { via: 'dissolve', viaMs: 900, end: [0.47, 0.47, 0.84] }), then: [[4200, on('grass', [k.mate(0.55, 'close', { ...gold, keys: [...sinks(200), { lids: 0.05, head: 2, gaze: [-0.4, 0], ears: 1, at: 2000, ms: 300 }] })], { look: 'filmNight', end: [0.54, 0.46, 0.84], ms: 4400 })]], acts: [{ do: 'light', x: 0.62, y: 0.6, n: 10, at: 600, color: [1, 0.78, 0.36] }, { do: 'light', x: 0.4, y: 0.6, n: 14, at: 1900, color: [1, 0.78, 0.36] }] }),
    tell('Then it changed me. Half of you stays human. The other half never will be again. Nobody has ever changed back.', {
      bed: { wind: 0.5 }, hold: 6800, shot: on('grass', [hand('man', 0.52, 0.55, 'open', { h: 0.66, ...gold, keys: [{ alpha: 0, at: 3000, ms: 900 }] }), k.myHand(0.52, 0.55, 'open', { h: 0.66, ...gold, alpha: 0, keys: [{ alpha: 1, at: 1900, ms: 1700 }] })], { via: 'dissolve', viaMs: 900, end: [0.5, 0.5, 0.86] }),
      acts: [{ do: 'light', x: 0.42, y: 0.6, n: 30, at: 1700, color: [1, 0.76, 0.4] }, cue('bond', 900, 1), cue('riser', 3600, 0.7), { do: 'fade', v: 1, ms: 900, at: 5900, color: [1, 1, 1] }],
    }),
    tell(`In the morning the boy was gone. I was half man and half ${k.low}, and I have been that ever since.`, {
      hold: 6800, music: 'camp', acts: [cue('boom', 200, 0.6), cue('hope', 500, 1), { do: 'light', x: 0.5, y: 0.8, n: 22, at: 500, color: [1, 0.8, 0.42] }], shot: at('c1c', 'morning', [k.beside(0.64, 0.56, { look: -1 }), k.meAt(0.42, 0.56, { near: [22, 40, 0], head: 8, keys: [{ near: [0, 0, 0], head: -4, at: 2600, ms: 1400 }] })], { via: 'white', viaMs: 1900, from: [0.52, 0.66, 0.68], end: [0.52, 0.58, 0.84], ms: 5000 }),
      then: [[4200, on('morning', [k.me(0.46, 'near', { brow: 0.8, head: 12, gaze: [0.1, 0.9], lids: 0.3, keys: [{ lids: 1, at: 700, ms: 160 }, { lids: 0, gaze: [0.7, 0], head: 0, at: 1100, ms: 300 }, { brow: 1, at: 1600, ms: 400 }] })], { end: [0.47, 0.46, 0.82], ms: 3600 })]],
    }),
    k.mind(v[0], k.talk('morning', [...pricks(200, 0.5, 0), ...slowBlink(1500)], [...glance(200, 0.8), ...soften(700)], { him: { brow: 0.5 } })),
    k.mah('Why me?', { hold: 2600, shot: on('morning', [k.me(0.42, 'near', { brow: 0.5, gaze: [0, 0.6], lids: 0.3, keys: [{ gaze: [0.7, 0], lids: 0, brow: 1, head: 3, at: 350, ms: 200 }] })], { end: [0.44, 0.46, 0.86] }) }),
    k.mind(v[1], k.talk('morning', [{ gaze: [0.6, 0.2], at: 400, ms: 130 }, { head: 6, ears: -0.3, at: 700, ms: 500 }, { gaze: [0, 0], head: 0, ears: 1, at: 1700, ms: 250 }], [{ lids: 1, at: 400, ms: 160 }, { lids: 0.1, at: 700, ms: 200 }, { gaze: [0, 0.6], head: 5, at: 1200, ms: 400 }], { him: { brow: 0.8 } })),
    k.mah('My father did an honorable thing, and they killed him for it. I have nothing left.', { shot: on('morning', [k.me(0.44, 'near', { brow: 0.9, head: 6, gaze: [0, 0.6], lids: 0.3, keys: [{ gaze: [0.5, 0], lids: 0.1, head: 0, at: 700, ms: 250 }, { brow: -0.4, at: 2200, ms: 300 }, ...shut(3200), { brow: 1, lids: 0.4, head: 9, gaze: [0, 0.8], at: 4200, ms: 500 }] })], { end: [0.46, 0.46, 0.82] }) }),
    ...v.slice(2).map((t) => k.mind(t, { shot: k.two('morning', { swap: true, him: { head: 4, brow: 0.9, keys: [...glance(600, -0.6, 0), ...harden(2000)] }, it: { keys: pricks(300, 0.6) }, from: [0.48, 0.5, 0.96], end: [0.44, 0.48, 0.84] }) })),
    k.mah('Then make me strong. We are going back there, and I am going to kill Yorrun.', { hold: 6000, shot: on('morning', [k.me(0.48, 'close', { view: 'f', head: 4, brow: 0, keys: [{ brow: -1, head: 0, lids: 0.12, at: 1200, ms: 1600 }] })], { end: [0.5, 0.44, 0.7], ms: 7000 }), acts: [cue('drum', 2300, 0.9), cue('riser', 2500, 0.8)] }),
  ];
};
