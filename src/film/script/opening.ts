import { boyMan, clan, cue, eyesOf, faceCam, father, grass, hush, shot, tell, type Beat, type Kit } from '../kit';
import type { ActorSpec } from '../types';

// The first minutes: the fire the story is told at, the law, the ring, three nights of road, and
// what was waiting at the end of the third.

const spared: ActorSpec = { art: 'body:mahery-bear', x: 0.62, face: -1, pose: 'kneel', dim: 0.3, tint: [0.7, 0.75, 0.9, 0.6] };
const me16 = boyMan(0, {});

/** Two people at a fire, too dark to make out. */
export const TELLING = {
  old: { art: 'plate-elder', x: -1.0, size: 0.86, dim: 0.55 } as ActorSpec,
  boy: { art: 'plate-boy', x: 0.98, size: 0.7, face: -1, dim: 0.5 } as ActorSpec,
};

export const PROLOGUE_WAKE: Beat[] = [
  tell('Put another log on. This takes a while.', {
    hold: 4200, bed: { fire: 0.9, night: 0.5 }, music: 'none',
    shot: shot('tellingFire', { x: 0, y: 0.34, h: 0.9, w: 1.3 }, { via: 'black', viaMs: 2600, fire: [{ x: 0, s: 0.62 }], to: { x: 0, y: 0.42, h: 1.25, w: 2 }, ms: 9000, hz: 0.24, look2: 0.4, soft: 0.8 }),
  }),
  tell('You asked me who he was, your father. Everybody at this fire will tell you something different.', {
    shot: shot('tellingFire', { x: 0, y: 0.95, h: 2.5, w: 3 }, { via: 'dissolve', fire: [{ x: 0, s: 0.62 }], cast: TELLING, plates: grass(0.06, 0.3, 0.5), hz: 0.8, to: { x: 0, y: 1.25, h: 3.6, w: 4 }, ms: 12000 }),
  }),
  tell('I can only tell you who he was to me. And for that I have to start with mine.'),
  hush(2600, {
    bed: { rain: 0.9, wind: 0.4 }, acts: [cue('thunder', 0, 0.8), { do: 'flash', v: 0.5 }],
    shot: shot('clanRain', { x: 0.1, y: 0.95, h: 3.4, w: 3.4 }, { via: 'white', viaMs: 900, memory: 0.6, rain: 1, wind: 1, hz: 0.42, cast: { father: father(-0.55, { dim: 0.5 }), man: spared }, plates: [{ id: 'spear', x: -0.86, h: 1.5, turn: 0 }, ...grass(0.2, 0.34)], to: { x: 0.05, y: 0.9, h: 2.5, w: 2.6 }, ms: 9000 }),
  }),
  tell('His name was Orren. He won a fight once, in the rain, against a man he had sworn to kill.'),
  tell('And then he put the spear down.', {
    shot: shot('clanRain', faceCam(father(0, {}), 0.5, 0.3), { memory: 0.6, rain: 0.8, wind: 1.2, cast: { father: father(0, { bow: 7 }) } }),
    acts: [{ do: 'bow', who: 'father', v: 13, ms: 2600, at: 900 }, cue('fall', 1100, 0.35)],
  }),
  tell('My clan had a law about that. Blood answers blood. Four words with one missing, he used to say, and nobody could tell him which.', {
    bed: { fire: 0.8, drone: 0.7 },
    shot: shot('clanNight', { x: 0, y: 1.05, h: 3.6, w: 4.4 }, { via: 'dissolve', viaMs: 1300, memory: 0.35, hz: 0.46, fire: [{ x: 0, d: 0.5, s: 0.95 }], cast: { ...clan(6, -2.2, 2.2, { d: 1.5, dim: 0.5 }), ...clan(2, -1.75, 1.7, { d: -0.7, dim: 0.02, blur: 0.5 }, true) }, to: { x: 0, y: 1, h: 2.7, w: 3.4 }, ms: 11000 }),
    acts: [cue('drum', 300, 0.7)],
  }),
  tell('So they stood him at the fire and asked him if he was sorry. He said he was sorry it had taken him so long.', {
    shot: shot('clanNight', { x: 0.1, y: 0.8, h: 0.95, w: 1.1 }, { memory: 0.35, fire: [{ x: 0.62, d: -0.35, s: 0.7 }], cast: { father: father(0), ...clan(4, -1.5, 1.6, { d: 1.7, dim: 0.35 }) }, to: { x: 0.04, y: 0.88, h: 0.62, w: 0.8 }, ms: 9000 }),
  }),
  tell('I was sixteen. I was standing close enough to feel the heat.', {
    bed: { fire: 0.6, drone: 0.8, heart: 0.8 },
    shot: shot('clanNight', faceCam(me16, 0.46, -0.2), { memory: 0.3, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], cast: { me: me16, ...clan(3, -0.9, 1.2, { d: 1, dim: 0.06 }) }, to: faceCam(me16, 0.3), ms: 7000, ease: 'in' }),
  }),
  tell('People ask me whose hand it was. I tell them I looked away.', {
    shot: shot('clanNight', { x: eyesOf(me16)[0], y: eyesOf(me16)[1], h: 0.13, w: 0.32 }, { memory: 0.3, hand: 1.4, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], cast: { me: me16 }, to: { x: eyesOf(me16)[0], y: eyesOf(me16)[1], h: 0.1, w: 0.27 }, ms: 5000 }),
    acts: [cue('riser', 1400, 0.9), cue('blade', 3100, 0.8)],
  }),
  hush(3400, {
    bed: {}, acts: [cue('boom', 0, 1), { do: 'move', who: 'f', y: 0.12, x: 0.16, ms: 6500 }, { do: 'bow', who: 'f', v: 120, ms: 6500 }],
    shot: shot('void', { x: 0, y: 0.5, h: 1.4, w: 1.4 }, { cast: { f: { art: 'plate-feather', x: -0.1, y: 0.95, size: 0.34, lean: 0.5, bow: 60 } }, to: { x: 0, y: 0.5, h: 1.3, w: 1.3 } }),
  }),
  hush(5200, {
    music: 'theme', bed: { wind: 0.5 }, card: { title: 'Mahery', style: 'title' }, acts: [cue('title', 0, 0.9)],
    shot: shot('title', { x: 0, y: 2.4, h: 6.4, w: 5 }, { via: 'black', viaMs: 1500, hz: 0.82, cast: { me: { art: 'man-stride', x: -1.7, y: 0.05, dim: 0.04, blur: 0 } }, plates: grass(0.03, 0.24), to: { x: 0.1, y: 2.3, h: 5.6, w: 4.6 }, ms: 9000 }),
  }),
  tell('They let me keep my boots. That was the law as well.', {
    bed: { wind: 0.6 },
    shot: shot('roadDusk', { x: 0.5, y: 0.9, h: 3, w: 3 }, { via: 'dissolve', hz: 0.42, wind: 0.8, cast: { me: { art: 'man-stride', x: -0.55, face: 1, dim: 0.5 } }, look2: 0.72, plates: grass(0.12), to: { x: 0.85, y: 0.9, h: 3, w: 3 }, ms: 9000, ease: 'linear' }),
    acts: [{ do: 'move', who: 'me', x: 0.5, ms: 9000, walk: true }, cue('steps', 200, 0.7), cue('steps', 2400, 0.6)],
  }),
  tell('Three nights I walked. Nobody followed. I kept turning round to check.', {
    shot: shot('roadDusk', { x: 0.25, y: 0.9, h: 0.72, w: 0.95 }, { wind: 1, cast: { me: { art: 'man-side', x: 0, face: 1 } }, to: { x: 0.2, y: 0.92, h: 0.6, w: 0.85 }, ms: 7000 }),
  }),
  tell('On the third I lay down, and I did not much mind whether I got up.', {
    bed: { night: 1, wind: 0.25 }, music: 'none',
    shot: shot('roadNight', { x: 0, y: 1.7, h: 4.6, w: 3.6 }, { via: 'dissolve', viaMs: 1500, hz: 0.84, cast: { me: { art: 'body:mahery-bear', x: 0, pose: 'down', dim: 0.4 } }, plates: grass(0.05, 0.2, 0.6), to: { x: 0, y: 2.1, h: 5.4, w: 4 }, ms: 9000 }),
  }),
  tell('Something had been watching me for two of them.', {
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
    tell('When I opened my eyes the change was already in me.', {
      bed: { wind: 0.5 }, hold: 4600,
      shot: shot('roadDawn', faceCam(man, 0.62, 0.1), { via: 'white', viaMs: 1300, cast: { me: man }, to: faceCam(k.me(0), 0.48, 0.1), ms: 6000 }),
      acts: [{ do: 'flash', v: 0.95, color: [1, 0.86, 0.6], at: 1500 }, { do: 'turn', who: 'me', art: k.me(0).art, at: 1530 }, { do: 'fx', fx: 'light', x: 0, y: 0.5, n: 26, at: 1500, color: [1, 0.76, 0.4] }, { do: 'glow', who: 'me', v: 0.9, ms: 100, at: 1540 }, { do: 'glow', who: 'me', v: 0, ms: 2400, at: 1900 }, cue('bond', 900, 1), cue('boom', 1500, 0.5)],
    }),
    ...v.slice(0, 1).map((t) => k.mind(t, {
      shot: k.make('roadDawn', k.mateCam(m, 1.25, -0.5), { cast: { mate: m, back: k.back(0.36 - 1.2, { d: -0.35, face: 1, dim: 0.35, blur: 0.6 }) } }),
    })),
    k.mah('Who said that?', { shot: shot('roadDawn', faceCam(k.me(0), 0.46, -0.25), { cast: { me: k.me(0) } }) }),
    tell(`There was ${/^[aeiou]/i.test(a.name) ? 'an' : 'a'} ${k.low} three paces off. It did not look like it was going anywhere.`, {
      shot: k.make('roadDawn', { x: 0.35, y: 0.75, h: 1.9, w: 2.3 }, { hz: 0.42, cast: { me: k.me(-0.35), mate: k.mate(0.85, { face: -1 }) }, plates: grass(0.3, 0.26) }),
    }),
    ...v.slice(1, 2).map((t) => k.mind(t, { shot: k.make('roadDawn', k.mateCam(m, 1.05, -0.45), { cast: { mate: m } }) })),
    k.mah('My father used to say the bond only comes to people the world still has a use for. He said it like a joke.', {
      shot: shot('roadDawn', faceCam(k.me(0), 0.52, 0.3), { cast: { me: k.me(0) } }),
    }),
    ...v.slice(2).map((t) => k.mind(t, { shot: k.make('roadDawn', k.mateCam(m, 0.9, -0.3), { cast: { mate: m } }) })),
    tell('There was a road east. I took it because it went away.', {
      hold: 5600, music: 'camp', acts: [cue('hope', 300, 0.9)],
      shot: k.make('roadDawn', { x: 0.25, y: 1.05, h: 2.6, w: 2.8 }, { via: 'dissolve', viaMs: 1300, hz: 0.45, wind: 0.8, cast: { back: k.back(0, { dim: 0.7 }), mate: k.mate(0.85, { face: 1, dim: 0.75 }) }, plates: grass(0.14), to: { x: 0.3, y: 1.5, h: 4.4, w: 4 }, ms: 9000 }),
    }),
  ];
};
