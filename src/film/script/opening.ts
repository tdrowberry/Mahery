import { boyMan, clan, cue, eyesOf, faceCam, father, grass, hush, say, shot, tell, yorrun, type Beat, type Kit } from '../kit';
import type { ActorSpec, Shot } from '../types';

// One night, told plainly: the fight, the man his father let go, what the law did about it, and
// the promise Mahery made. Everything after this is him keeping it, or not.

/** the enemy who was let go. It is Corvath, and Mahery will not know that for seven years */
export const spared = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'body:mahery-bear', x, face: -1, pose: 'kneel', dim: 0.42, tint: [0.7, 0.75, 0.9, 0.6], ...o });
const me16 = boyMan(0, {}), CHIEF = 'Chief Yorrun';
/** the clan's fire on the night of the sentence */
export const sentence = (cam: Shot['cam'], o: Partial<Omit<Shot, 'look' | 'cam'>> = {}): Shot => shot('clanNight', cam, { memory: 0.3, fire: [{ x: -0.7, d: -0.35, s: 0.8 }], ...o });

export const PROLOGUE_WAKE: Beat[] = [
  tell('My name is Mahery. I lost everything I had in one night.', {
    hold: 5200, bed: { rain: 1, wind: 0.5 }, music: 'none', acts: [cue('thunder', 500, 0.9), { do: 'flash', v: 0.7, at: 500 }, cue('drum', 1900, 0.6)],
    shot: shot('clanRain', { x: 0.05, y: 1.3, h: 4.4, w: 4.4 }, { via: 'black', viaMs: 1800, memory: 0.4, rain: 1, wind: 1.2, hz: 0.42, cast: { ...clan(5, -2.2, 2.2, { d: 1.8, dim: 0.16 }), ...clan(2, -1.8, 1.9, { d: -0.7, dim: 0.02, blur: 0.5 }, true) }, plates: grass(0.1, 0.3), to: { x: 0.05, y: 1.1, h: 3.2, w: 3.4 }, ms: 9000 }),
  }),
  tell('My clan was at war that night. My father, Orren, was the best fighter we had.', {
    shot: shot('clanRain', faceCam(father(0), 0.62, 0.28), { memory: 0.4, rain: 1, wind: 1.2, cast: { father: father(0) }, to: faceCam(father(0), 0.46, 0.2), ms: 8000 }), acts: [cue('spears', 400, 0.7)],
  }),
  tell('He beat an enemy warrior. He had him on his knees, with a spear at his throat.', {
    shot: shot('clanRain', { x: 0.1, y: 0.9, h: 2.6, w: 2.8 }, { memory: 0.4, rain: 1, wind: 1, hz: 0.42, cast: { father: father(-0.5, { dim: 0.7 }), man: spared(0.6) }, plates: [{ id: 'spear', x: -0.05, h: 1.05, turn: 102, y: 0.12, d: -0.05 }, ...grass(0.2, 0.3)], to: { x: 0.1, y: 0.8, h: 2, w: 2.3 }, ms: 8000 }), acts: [cue('beat', 1200, 0.7), cue('beat', 2300, 0.8)],
  }),
  say('Orren', 'Get up. Go home. Enough people have died tonight.', {
    who: 'father', hold: 4800, shot: shot('clanRain', faceCam(father(0), 0.42, 0.2), { memory: 0.4, rain: 0.8, wind: 1.2, cast: { father: father(0, { bow: 4 }) } }), acts: [cue('breath', 300, 0.8)],
  }),
  tell('My father let him live.', {
    hold: 4400, shot: shot('clanRain', { x: 0.25, y: 0.9, h: 2.4, w: 2.7 }, { memory: 0.4, rain: 0.9, wind: 1, hz: 0.42, cast: { father: father(-0.55, { dim: 0.5 }), man: spared(0.5) }, plates: [{ id: 'spear', x: -0.95, h: 1.5, turn: 4 }, ...grass(0.2, 0.3)] }), acts: [{ do: 'pose', who: 'man', pose: 'stoop', ms: 900, at: 500 }, { do: 'turn', who: 'man', face: 1, at: 1500 }, { do: 'move', who: 'man', x: 2.6, d: 1.6, ms: 3600, at: 1500, walk: true }, cue('steps', 1600, 0.7)],
  }),
  tell('But our clan had a law. Blood answers blood. If you let an enemy live, you die in his place.', {
    bed: { fire: 0.8, drone: 0.7 }, acts: [cue('drum', 300, 0.9), cue('drum', 1500, 0.9)],
    shot: sentence({ x: 0, y: 1.05, h: 3.6, w: 4.4 }, { via: 'dissolve', viaMs: 1100, hz: 0.46, fire: [{ x: 0, d: 0.5, s: 0.95 }], cast: { father: father(-0.15, { d: 0.9, dim: 0.5 }), ...clan(6, -2.2, 2.2, { d: 1.7, dim: 0.42 }), ...clan(2, -1.75, 1.7, { d: -0.7, dim: 0.02, blur: 0.5 }, true) }, to: { x: 0, y: 1, h: 2.7, w: 3.4 }, ms: 10000 }),
  }),
  say(CHIEF, 'You had him, Orren, and you let him go. You know what the law says.', { who: 'chief', shot: sentence(faceCam(yorrun(0), 0.52, -0.25), { cast: { chief: yorrun(0) }, to: faceCam(yorrun(0), 0.42, -0.2), ms: 7000 }) }),
  say('Orren', 'I know what it says. I would do it again.', { who: 'father', hold: 4200, shot: sentence(faceCam(father(0), 0.5, 0.25), { fire: [{ x: 0.7, d: -0.35, s: 0.7 }], cast: { father: father(0), ...clan(3, -1.4, 1.5, { d: 1.7, dim: 0.3 }) } }) }),
  tell('So Chief Yorrun sentenced my father to die, and he did it himself.', {
    bed: { fire: 0.7, drone: 0.9, heart: 0.6 }, acts: [cue('riser', 1600, 0.6)],
    shot: sentence({ x: 0.05, y: 0.95, h: 2, w: 2.2 }, { fire: [{ x: 0, d: 0.5, s: 0.9 }], cast: { chief: yorrun(0.55), father: father(-0.5, { bow: 6 }), ...clan(5, -1.9, 1.9, { d: 1.7, dim: 0.3 }) }, to: { x: 0.12, y: 0.98, h: 1.5, w: 1.7 }, ms: 8000 }),
  }),
  tell('I was sixteen. They made me stand there and watch.', {
    bed: { fire: 0.6, drone: 0.8, heart: 1 }, acts: [cue('riser', 1900, 0.9), cue('blade', 4200, 0.9), { do: 'fade', v: 1, ms: 60, at: 4260 }], hold: 4500,
    shot: sentence(faceCam(me16, 0.46, -0.2), { cast: { me: me16, ...clan(3, -0.9, 1.2, { d: 1, dim: 0.06 }) }, to: { x: eyesOf(me16)[0], y: eyesOf(me16)[1], h: 0.14, w: 0.34 }, ms: 4400, ease: 'in' }),
  }),
  hush(2600, {
    bed: {}, acts: [cue('boom', 0, 1), { do: 'move', who: 'f', y: 0.3, x: 0.1, ms: 5200 }, { do: 'bow', who: 'f', v: 110, ms: 5200 }],
    shot: shot('void', { x: 0, y: 0.5, h: 1.4, w: 1.4 }, { cast: { f: { art: 'plate-feather', x: -0.1, y: 0.95, size: 0.34, lean: 0.5, bow: 60 } }, to: { x: 0, y: 0.5, h: 1.3, w: 1.3 } }),
  }),
  say(CHIEF, 'You are his son, so you are nothing to us now. Get out. If you ever come back, you die too.', {
    who: 'chief', bed: { fire: 0.6, drone: 0.8 }, shot: sentence(faceCam(yorrun(0), 0.4, -0.15), { via: 'black', viaMs: 700, cast: { chief: yorrun(0, { glow: 0.2 }) }, to: faceCam(yorrun(0), 0.26, -0.05), ms: 8000, ease: 'in' }), acts: [{ do: 'glow', who: 'chief', v: 0.8, ms: 2500, at: 2800 }, cue('sting', 3600, 0.7)],
  }),
  tell('They banished me that same night. No father. No clan. Nobody.', {
    bed: { wind: 0.7 }, acts: [{ do: 'move', who: 'me', x: 0.5, ms: 9000, walk: true }, cue('steps', 200, 0.7), cue('steps', 2400, 0.6)],
    shot: shot('roadDusk', { x: 0.5, y: 0.9, h: 3, w: 3 }, { via: 'dissolve', viaMs: 1000, hz: 0.42, wind: 0.8, cast: { me: { art: 'man-stride', x: -0.55, face: 1, dim: 0.5 } }, look2: 0.72, plates: grass(0.12), to: { x: 0.85, y: 0.9, h: 3, w: 3 }, ms: 9000, ease: 'linear' }),
  }),
  tell('So I made a promise. One day I would go back, and I would kill Yorrun.', {
    hold: 5600, bed: { wind: 0.5, heart: 0.8 }, acts: [cue('drum', 2600, 0.9), cue('riser', 2900, 0.9)],
    shot: shot('roadDusk', faceCam(me16, 0.5, 0.2), { wind: 1, cast: { me: me16 }, to: faceCam(me16, 0.2, 0), ms: 5600, ease: 'in' }),
  }),
  hush(4800, {
    music: 'theme', bed: { wind: 0.5 }, card: { title: 'Mahery', style: 'title' }, acts: [cue('title', 0, 0.9)],
    shot: shot('title', { x: 0, y: 2.4, h: 6.4, w: 5 }, { via: 'black', viaMs: 900, hz: 0.82, cast: { me: { art: 'man-stride', x: -1.7, y: 0.05, dim: 0.04, blur: 0 } }, plates: grass(0.03, 0.24), to: { x: 0.1, y: 2.3, h: 5.6, w: 4.6 }, ms: 9000 }),
  }),
  tell('I walked for three nights. On the third I lay down, and I could not get up again.', {
    bed: { night: 1, wind: 0.25 }, music: 'none',
    shot: shot('roadNight', { x: 0, y: 1.7, h: 4.6, w: 3.6 }, { via: 'dissolve', viaMs: 1500, hz: 0.84, cast: { me: { art: 'body:mahery-bear', x: 0, pose: 'down', dim: 0.4 } }, plates: grass(0.05, 0.2, 0.6), to: { x: 0, y: 2.1, h: 5.4, w: 4 }, ms: 9000 }),
  }),
  tell('Something in the dark had been following me.', {
    bed: { night: 0.6, drone: 0.6 },
    shot: shot('black', { x: 0, y: 0.62, h: 0.55, w: 0.6 }, { via: 'black', viaMs: 1200, cast: { eyes: { art: 'wolf-front', x: 0, dim: 0, glow: 0, glowColor: [1, 0.66, 0.24] } }, to: { x: 0, y: 0.55, h: 0.36, w: 0.45 }, ms: 7000 }),
    acts: [{ do: 'glow', who: 'eyes', v: 1.1, ms: 1200, at: 700 }, cue('breath', 900, 1), cue('beat', 2400, 0.7), cue('beat', 3500, 0.8)],
  }),
];

export const bonding = (k: Kit): Beat[] => {
  const { a } = k, man = boyMan(0), m = k.mate(0.95, { face: -1, d: 0.5 }), v = a.voice.prologue;
  return [
    hush(3300, {
      bed: { wind: 0.4, drone: 0.4 }, music: 'none', acts: [{ do: 'glow', who: 'mate', v: 1.2, ms: 1400, at: 500 }, { do: 'dim', who: 'mate', v: 0.8, ms: 2200, at: 1300 }, cue('breath', 300), cue('bond', 1200), k.call(1500, 0.6)],
      shot: k.make('black', k.mateCam(k.mateFront(0), 1.1), { via: 'black', viaMs: 700, cast: { mate: k.mateFront(0, { dim: 0, glow: 0 }) }, to: k.mateCam(k.mateFront(0), 0.8), ms: 5000 }),
    }),
    tell(`It was ${/^[aeiou]/i.test(a.name) ? 'an' : 'a'} ${k.low}. It gave me its strength, and it saved my life. My people call that a bond.`, {
      bed: { wind: 0.5 }, hold: 5600,
      shot: shot('roadDawn', faceCam(man, 0.62, 0.1), { via: 'white', viaMs: 1300, cast: { me: man }, to: faceCam(k.me(0), 0.48, 0.1), ms: 6000 }),
      acts: [{ do: 'flash', v: 0.95, color: [1, 0.86, 0.6], at: 1500 }, { do: 'turn', who: 'me', art: k.me(0).art, at: 1530 }, { do: 'fx', fx: 'light', x: 0, y: 0.5, n: 26, at: 1500, color: [1, 0.76, 0.4] }, { do: 'glow', who: 'me', v: 0.9, ms: 100, at: 1540 }, { do: 'glow', who: 'me', v: 0, ms: 2400, at: 1900 }, cue('bond', 900, 1), cue('boom', 1500, 0.5)],
    }),
    ...v.slice(0, 2).map((t, i) => k.mind(t, i ? {} : { shot: k.make('roadDawn', k.mateCam(m, 1.25, -0.5), { cast: { mate: m, back: k.back(0.36 - 1.2, { d: -0.35, face: 1, dim: 0.35, blur: 0.6 }) } }) })),
    k.mah('They killed my father. They threw me out. I have nothing left.', { shot: shot('roadDawn', faceCam(k.me(0), 0.46, -0.25), { cast: { me: k.me(0) } }) }),
    ...v.slice(2).map((t) => k.mind(t, { shot: k.make('roadDawn', k.mateCam(m, 0.95, -0.4), { cast: { mate: m } }) })),
    k.mah('Then help me get strong. I am going back to kill the chief who did this.', { hold: 5000, shot: shot('roadDawn', faceCam(k.me(0), 0.4, 0.25), { cast: { me: k.me(0) }, to: faceCam(k.me(0), 0.3, 0.12), ms: 6000 }), acts: [{ do: 'glow', who: 'me', v: 0.7, ms: 1500, at: 1800 }] }),
    tell('And that is what we did.', {
      hold: 5000, music: 'camp', acts: [cue('hope', 300, 0.9)],
      shot: k.make('roadDawn', { x: 0.25, y: 1.05, h: 2.6, w: 2.8 }, { via: 'dissolve', viaMs: 1300, hz: 0.45, wind: 0.8, cast: { back: k.back(0, { dim: 0.7 }), mate: k.mate(0.85, { face: 1, dim: 0.75 }) }, plates: grass(0.14), to: { x: 0.3, y: 1.5, h: 4.4, w: 4 }, ms: 9000 }),
    }),
  ];
};
