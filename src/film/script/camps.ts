import { CAMP_VOICES, type CampChapter } from '../../data/campVoices';
import { cue, eyesOf, faceCam, grass, pin, rill, say, shot, tell, type Beat, type Kit } from '../kit';
import type { Cam, Direction, Shot } from '../types';

// The night in the middle of each chapter. Nothing happens in these except that the two of them
// get to know each other, which is what the rest of the story is standing on. Fire runs through
// all of them: he cannot keep one in at the start, and by the end he can.

type Look = Shot['look'];
type More = Partial<Omit<Shot, 'look' | 'cam'>>;

const voice = (k: Kit, ch: CampChapter, i: number, d: Direction = {}): Beat => k.mind(CAMP_VOICES[k.a.id][ch][i], d);

/** the two of them and the fire, with a lot of night on top */
const wide = (k: Kit, look: Look, s: number, o: More & { cam?: Cam } = {}): Shot => {
  const { cam = { x: 0.05, y: 1.2, h: 3.3, w: 3 }, ...rest } = o;
  return k.make(look, cam, { via: 'black', viaMs: 1700, hz: 0.62, fire: [{ x: 0, s }], cast: { me: k.meBody(-0.72, { pose: 'kneel' }), mate: k.mate(0.62 + k.tall * 0.24, { face: -1, d: 0.25 }) }, plates: grass(0.04, 0.22, 0.6), to: { ...cam, y: cam.y - 0.25, h: cam.h * 0.76, w: cam.w! * 0.78 }, ms: 11000, ...rest });
};
/** his face, with the fire low in the corner */
const me = (k: Kit, look: Look, h = 0.48, o: More = {}): Shot => { const m = k.me(0); return shot(look, faceCam(m, h, 0.34), { look2: 0.36, fire: [{ x: h * 0.98, y: 0.94 - h * 0.74, d: -0.12 * h, s: h * 0.68, bare: true }], cast: { me: m }, ...o }); };
/** the animal's, from the other side of the same fire */
const mate = (k: Kit, look: Look, z = 1.15, o: More = {}): Shot => {
  const m = k.mate(0, { face: -1 }), cam = k.mateCam(m, z, -0.36), [x, y] = eyesOf(m), h = cam.h;
  return k.make(look, cam, { look2: 0.62, fire: [{ x: x - h * 0.98, y: y - h * 0.98, d: -0.22 * h, s: h * 0.78, bare: true }], cast: { mate: m }, ...o });
};
/** both, across the flames */
const across = (k: Kit, look: Look, o: More = {}): Shot => k.make(look, { x: 0.05, y: 0.72, h: 1.7, w: 2.2 }, { hz: 0.44, fire: [{ x: 0.05, d: -0.45, s: 0.4 }], cast: { me: k.meBody(-0.62, { pose: 'kneel' }), mate: k.mate(0.52 + k.tall * 0.24, { face: -1, d: 0.2 }) }, ...o });

export const camp1 = (k: Kit): Beat[] => [
  tell('That night I made a fire, and it went out. I made another one. My father had always done that part.', { music: 'none', bed: { fire: 0.4, night: 0.6, wind: 0.2 }, hold: 6400, shot: wide(k, 'gulchNight', 0.3) }),
  k.mah('You followed me for two nights. Why did you not say something?', { shot: me(k, 'gulchNight') }),
  voice(k, 'ch1', 0, { shot: mate(k, 'gulchNight'), acts: [k.call(200, 0.35)] }),
  k.mah('And what changed your mind?', { hold: 2800, shot: me(k, 'gulchNight', 0.38) }),
  voice(k, 'ch1', 1, { shot: mate(k, 'gulchNight', 0.95) }),
  tell('I did not laugh. I had not laughed since the fire. But I noticed the place where it would have gone.', { shot: across(k, 'gulchNight', { to: { x: 0.05, y: 0.8, h: 2.2, w: 2.6 }, ms: 9000 }), acts: [{ do: 'fade', v: 1, ms: 1500, at: 5600 }] }),
];

export const camp2 = (k: Kit): Beat[] => [
  tell('There was no getting out of that wood before dark. I made the fire small. I could not stop thinking about the coat.', { music: 'none', bed: { fire: 0.5, wood: 0.7 }, hold: 6600, shot: wide(k, 'webNight', 0.36, { hz: 0.52, plates: [pin('web', 0.8, [-0.08, -0.22], { dim: 0.6, blur: 0.35, alpha: 0.35 }), pin('bundle', 1.06, [0.82, -0.64], { dim: 0.35, blur: 0.3, sway: -0.7 })] }) }),
  k.mah('I have nothing of his. They burned it. I have been trying to remember his voice, and I keep getting my own.', { shot: me(k, 'webNight', 0.5, { to: faceCam(k.me(0), 0.36, 0.28), ms: 9000 }) }),
  voice(k, 'ch2', 0, { shot: mate(k, 'webNight') }),
  k.mah('Did you have anyone? Before?', { hold: 3000, shot: me(k, 'webNight', 0.38) }),
  voice(k, 'ch2', 1, { hold: 7000, shot: mate(k, 'webNight', 1.05, { to: k.mateCam(k.mate(0, { face: -1 }), 0.72, -0.25), ms: 9000 }), acts: [cue('grief', 1200, 0.4)] }),
  tell('It was the first thing it had told me that I did not need to know.', { hold: 5200, shot: across(k, 'webNight'), acts: [{ do: 'fade', v: 1, ms: 1500, at: 4000 }] }),
];

export const camp3 = (k: Kit): Beat[] => {
  const flat = (cam: Cam, to: Cam, o: More = {}): Shot => k.make('riverNight', cam, { hz: 0.7, fire: [{ x: -0.95, d: 0.35, s: 0.42 }], cast: { me: k.meBody(0, { pose: 'down', dim: 0.9 }), mate: k.mate(0.5 + k.tall * 0.3, { face: -1, d: 0.35, dim: 0.9 }) }, plates: grass(0.05, 0.2, 0.7), to, ms: 12000, ...o });
  return [
    tell('I could not get dry, and I could not sleep. Every time I shut my eyes I was back in the water, and something had hold of my foot.', { music: 'none', bed: { fire: 0.5, river: 0.5, night: 0.5 }, hold: 7000, shot: flat({ x: 0, y: 0.95, h: 2.8, w: 2.9 }, { x: 0, y: 0.75, h: 2.1, w: 2.4 }, { via: 'black', viaMs: 1700, hz: 0.55 }) }),
    k.mah('Talk to me. I do not mind what about.', { hold: 3200, shot: me(k, 'riverNight', 0.4) }),
    voice(k, 'ch3', 0, { shot: mate(k, 'riverNight') }),
    voice(k, 'ch3', 1, { hold: 7000, shot: flat({ x: 0.1, y: 1.3, h: 3.4, w: 3 }, { x: 0.1, y: 2.9, h: 4.4, w: 3.4 }, { via: 'dissolve', viaMs: 1500, hz: 0.78 }) }),
    tell('I do not know how it ends. I have never asked.', { hold: 5600, bed: { river: 0.3, night: 0.6 }, acts: [{ do: 'fade', v: 1, ms: 2200, at: 3300 }] }),
  ];
};

export const camp4 = (k: Kit): Beat[] => {
  const r = rill(0), onRill = (h: number, o: More = {}): Shot => shot('iceNightFire', faceCam(r, h, -0.32), { look2: 0.6, snow: 0.25, fire: [{ x: -h * 0.98, y: 0.94 - h * 0.76, d: -0.12 * h, s: h * 0.62, bare: true }], cast: { foe: r }, ...o });
  const seated = (o: More = {}, cam: Cam = { x: 0.1, y: 1.15, h: 3.2, w: 3.2 }): Shot => k.make('iceNightFire', cam, { hz: 0.5, snow: 0.3, fire: [{ x: 0, s: 0.42 }], cast: { me: k.meBody(-0.75, { pose: 'kneel' }), foe: { art: 'rill-side', x: 0.72, face: -1, d: 0.1 }, mate: k.mate(-1.35 - k.tall * 0.2, { d: 0.5, dim: 0.8 }) }, plates: [], ...o });
  return [
    tell('That night the wind dropped, and we burned the last of the wood.', { music: 'none', bed: { fire: 0.6, wind: 0.35 }, hold: 5200, shot: seated({ via: 'black', viaMs: 1700, to: { x: 0.1, y: 1, h: 2.5, w: 2.8 }, ms: 9000 }) }),
    say('Rill', 'What did you do, then? To get put out.', { who: 'foe', shot: onRill(0.5) }),
    k.mah('My father let a man live.', { hold: 3000, shot: me(k, 'iceNightFire', 0.46, { snow: 0.25 }) }),
    say('Rill', 'And for that they put you out.', { who: 'foe', hold: 3000, shot: onRill(0.38) }),
    k.mah('I was his.', { hold: 2800, shot: me(k, 'iceNightFire', 0.36, { snow: 0.25 }) }),
    say('Rill', 'I never had one. A clan. I’ve stayed with eleven. You get so you can tell, to the day, when they’re going to ask you to leave. I like to go the day before.', { who: 'foe', shot: onRill(0.44, { to: faceCam(r, 0.28, -0.2), ms: 10000 }) }),
    tell('There was one piece of dried meat left. I broke it, and gave him the bigger half. He looked at it as if it might be a trick.', { hold: 6600, shot: onRill(0.4, { cast: { foe: { ...r, bow: 12 } }, to: faceCam(r, 0.32, -0.28), ms: 8000 }), acts: [{ do: 'bow', who: 'foe', v: 0, ms: 1500, at: 4300 }] }),
    say('Rill', 'You shouldn’t do that. People will think you’ve got more.', { who: 'foe', shot: onRill(0.34), acts: [{ do: 'bow', who: 'foe', v: 9, ms: 1600, at: 1300 }] }),
    voice(k, 'ch4', 0, { shot: mate(k, 'iceNightFire', 1.1, { snow: 0.25 }) }),
    tell('Later I woke, and he was up, looking back along our tracks and moving his lips. I thought he was praying. He was counting.', {
      hold: 8200, bed: { fire: 0.2, wind: 0.5, drone: 0.5 }, shot: shot('iceNight', { x: 0.45, y: 1, h: 2.3, w: 2.4 }, { via: 'dissolve', viaMs: 1600, snow: 0.3, hz: 0.3, look2: 0.7, fire: [{ x: -0.62, d: 0.2, s: 0.12 }], cast: { foe: { art: 'rill-side', x: 0, face: 1, dim: 0.8 } }, to: { x: 0.16, y: 0.86, h: 0.62, w: 0.9 }, ms: 9000 }), acts: [cue('riser', 5200, 0.4), { do: 'fade', v: 1, ms: 1200, at: 7000 }],
    }),
  ];
};

export const camp5 = (k: Kit): Beat[] => {
  const red: [number, number, number] = [1, 0.2, 0.16];
  const watched = Object.fromEntries([[-2.3, 2, 0.5], [-1.8, 1.7, 1.15], [-1.3, 2.7, 1.8], [-0.75, 2.2, 0.85], [-0.2, 3, 1.6], [0.35, 2.4, 1.15], [0.95, 2.8, 2], [1.4, 1.9, 0.75], [1.9, 2.3, 1.5], [2.5, 2, 0.95]].map(([x, d, y], i) => [`w${i}`, { art: 'enemy-raven-front', x, d, y, dim: -1, glow: 1.3 + (i % 3) * 0.5, glowColor: red, size: 1.15 }]));
  return [
    tell('Nobody came near us that night. They sat in the branches all the way round, and watched us eat.', { music: 'none', bed: { fire: 0.6, wood: 0.6, crows: 0.25 }, hold: 6400, shot: k.make('blackFire', { x: 0, y: 1.35, h: 3.6, w: 3.2 }, { via: 'black', viaMs: 1700, hz: 0.5, fire: [{ x: 0, s: 0.5 }], cast: { ...watched, me: k.meBody(-0.72, { pose: 'kneel' }), mate: k.mate(0.62 + k.tall * 0.24, { face: -1, d: 0.2 }) }, plates: [pin('bough', 0.5, [-0.06, -0.12], { dim: 0.02 }), pin('bough', 0.46, [0.72, -0.14], { dim: 0.02, flip: true })], to: { x: 0, y: 1.2, h: 2.9, w: 2.8 }, ms: 10000 }) }),
    k.mah('When I set out, I was only walking away from something. I do not know when that stopped.', { shot: me(k, 'blackFire') }),
    voice(k, 'ch5', 0, { shot: mate(k, 'blackFire') }),
    k.mah('And if there is nothing at the end of it?', { hold: 3000, shot: me(k, 'blackFire', 0.38) }),
    voice(k, 'ch5', 1, { hold: 3400, shot: mate(k, 'blackFire', 0.9) }),
    tell('I banked the fire the way he used to. You cover it over. People think that puts it out.', { hold: 5600, bed: { fire: 0.35, wood: 0.6 }, shot: shot('blackFire', { x: 0, y: 0.32, h: 1, w: 1.4 }, { via: 'dissolve', fire: [{ x: 0, s: 0.24 }], cast: { me: k.meBody(-0.66, { pose: 'kneel' }) }, to: { x: -0.05, y: 0.3, h: 0.8, w: 1.1 }, ms: 7000 }), acts: [{ do: 'fx', fx: 'ash', x: 0, y: 0.15, n: 18, at: 1500 }] }),
    tell('In the morning it was still there, under the ash.', { hold: 5000, music: 'camp', shot: shot('blackDawn', { x: 0, y: 0.12, h: 0.5, w: 0.75 }, { via: 'dissolve', viaMs: 2000, soft: 0.5, fire: [{ x: 0.02, y: 0.02, s: 0.045, bare: true }, { x: -0.05, y: 0.03, d: 0.02, s: 0.03, bare: true }], plates: [{ id: 'logs', x: 0, d: 0.03, h: 0.16 }], to: { x: 0, y: 0.3, h: 1, w: 1.3 }, ms: 7000 }), acts: [cue('hope', 900, 0.7), { do: 'fx', fx: 'embers', x: 0, y: 0.1, n: 14, at: 1500 }, { do: 'fade', v: 1, ms: 1200, at: 3900 }] }),
  ];
};
