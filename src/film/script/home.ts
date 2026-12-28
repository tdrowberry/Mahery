import { ROAD_VOICES, type RoadSlot } from '../../data/roadVoices';
import { boyMan, clan, cue, faceCam, father, foe, grass, hush, KIN, PAINT, say, shot, tell, yorrun, type Beat, type Kit } from '../kit';
import type { ActorSpec, Direction, Shot } from '../types';
import { afterwards } from './after';
import { TELLING } from './opening';

// The last chapter, and the two ways it can end. Both endings come back to the fire the story is
// being told at, because the listener has as much riding on it as anyone.

const CHIEF = 'Yorrun the Old Chief';
const chiefBody = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'body:mahery-wolf', x, face: -1, size: 1.12, tint: KIN, ...o });
const warrior = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'mahery-bear-front', x, tint: KIN, size: 1.04, ...o });
/** Yorrun's son, watching */
const son = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'plate-child', x, size: 0.66, dim: 0.35, ...o });
/** everyone he let live, on the high ground */
const RIDGE: Record<string, ActorSpec> = {
  r1: foe('snake', -1.5, { dim: 0.05, d: 0.3 }), r2: foe('spider', -0.75, { dim: 0.05 }), r3: foe('crocodile', 0.05, { dim: 0.05, d: 0.2, size: 1.08 }), r4: foe('vulture', 1.35, { dim: 0.05, d: 0.5 }), r5: foe('raven', 2.05, { dim: 0.05, d: 1.2 }),
};
const lodges = [{ id: 'lodge', x: 1.7, d: 1.5, h: 2.1 }, { id: 'lodge', x: -1.9, d: 2.4, h: 2.1, flip: true }, { id: 'lodge', x: 0.3, d: 4.2, h: 2 }];

const lines = (k: Kit, slot: RoadSlot, d: Direction[] = [{}]): Beat[] => ROAD_VOICES[k.a.id].final[slot].map((t, i) => k.mind(t, d[i] ?? {}));
const onMate = (k: Kit, look: Shot['look'], z = 1.1): Shot => { const m = k.mate(0, { face: 1 }); return k.make(look, k.mateCam(m, z, 0.35), { look2: 0.3, cast: { mate: m } }); };
const onMe = (k: Kit, look: Shot['look'], h = 0.46, side = 0.3, o: Partial<Omit<Shot, 'look' | 'cam'>> = {}): Shot => { const m = k.me(0); return shot(look, faceCam(m, h, side), { look2: 0.3, cast: { me: m }, ...o }); };
const onChief = (h = 0.5, side = -0.3, o: Partial<Omit<Shot, 'look' | 'cam'>> = {}, spec: Partial<ActorSpec> = {}): Shot => { const c = yorrun(0, spec); return shot('campNight', faceCam(c, h, side), { look2: 0.6, fire: [{ x: -0.85, d: -0.3, s: 0.6 }], cast: { foe: c }, ...o }); };
/** Yorrun's son, grown, on the other side of the fire: framed the way Mahery was, the night it happened */
const listener = ({ to, ms, ...o }: { to?: number; ms?: number } & Partial<Omit<Shot, 'look' | 'cam' | 'to' | 'ms'>> = {}, h = 0.46): Shot => { const s = boyMan(0, { tint: [1.1, 0.84, 0.76, 0.34], dim: 0.9 }); return shot('tellingFire', faceCam(s, h, -0.2), { look2: 0.62, fire: [{ x: -0.7, y: 0.05, d: -0.35, s: 0.55, bare: true }], cast: { boy: s }, ...(to ? { to: faceCam(s, to, -0.1), ms } : {}), ...o }); };
const atTheFire = (o: Partial<Omit<Shot, 'look' | 'cam'>> & { cam?: Shot['cam'] } = {}): Shot => { const { cam = { x: 0, y: 0.95, h: 2.6, w: 3 }, ...rest } = o; return shot('tellingFire', cam, { fire: [{ x: 0, s: 0.5 }], cast: TELLING, plates: grass(0.05, 0.28, 0.4), hz: 0.8, ...rest }); };

/** the storyteller, seen at last */
const elder = (k: Kit, from: number, to: number, ms: number, o: Partial<ActorSpec> = {}): Shot => { const a = k.me(0, { age: 1, dim: 0.95, ...o }); return shot('tellingFire', faceCam(a, from, 0.22), { look2: 0.4, fire: [{ x: 0.75, y: 0.1, d: -0.35, s: 0.55, bare: true }], cast: { old: a }, to: faceCam(a, to, 0.08), ms }); };
/** what is left of the chief's paint, on the man who killed him */
const WORN: Partial<ActorSpec> = { mark: [PAINT[0] * 0.7, PAINT[1], PAINT[2], 0.62] };
const he = (text: string, d: Direction = {}): Beat => say(CHIEF, text, { who: 'foe', ...d });

export const final = {
  beforeStage1: (k: Kit): Beat[] => [
    tell('This is the part that your father is in. We can stop here, if you would rather.', { hold: 5600, music: 'none', bed: { fire: 0.8, night: 0.5 }, shot: listener({ via: 'black', viaMs: 1500, to: 0.42, ms: 9000 }, 0.56) }),
    tell('No. I did not think so.', { hold: 3600, shot: elder(k, 0.44, 0.38, 4000) }),
    hush(5200, {
      music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter Six', title: 'Blood Answers Blood' },
      shot: k.make('camp', { x: 0.1, y: 2, h: 5.6, w: 4.4 }, { via: 'black', viaMs: 1500, wind: 1, cast: { me: k.back(-0.3, { dim: 0.35, face: 1 }), mate: k.mate(0.5, { dim: 0.35, d: 0.3 }) }, plates: grass(0.06, 0.24), to: { x: 0.1, y: 1.6, h: 4, w: 3.4 }, ms: 8500 }),
    }),
    tell('The valley was smaller than I had been carrying it.', { shot: onMe(k, 'camp', 0.62, 0.28, { wind: 0.8, to: faceCam(k.me(0), 0.46, 0.25), ms: 6500 }) }),
    ...lines(k, 'in', [{ shot: onMate(k, 'camp') }]),
    k.mah('I went out by this path. I am going in by it.', { shot: onMe(k, 'camp', 0.42, 0.25, { wind: 0.8 }) }),
    tell('Two of them were standing across it. I knew them both. One of them had taught me to fish.', {
      music: 'none', bed: { wind: 0.6, drone: 0.7 },
      shot: shot('camp', { x: 0.25, y: 1, h: 2.4, w: 2.6 }, { look2: 0.6, cast: { foe: warrior(0.45, { d: 0.5 }), foe2: { art: 'mahery-boar-front', x: 1.2, d: 0.8, tint: KIN }, near: k.back(-0.7, { d: -0.4, face: 1, dim: 0.2, blur: 0.5 }) }, plates: [{ id: 'lodge', x: 2, d: 3, h: 2 }] }),
    }),
    say('Clan Warrior', 'You should not have come back.', { who: 'foe', shot: shot('camp', faceCam(warrior(0), 0.5, -0.3), { look2: 0.65, cast: { foe: warrior(0) } }) }),
    k.mah('Is he at the fire?', { shot: onMe(k, 'camp', 0.4, 0.25) }),
    say('Clan Warrior', 'He is always at the fire. ...Please. Do not make us.', { who: 'foe', hold: 4200, shot: shot('camp', faceCam(warrior(0), 0.36, -0.2), { look2: 0.65, cast: { foe: warrior(0, { bow: 5 }) } }), acts: [cue('drum', 1900, 0.8), cue('spears', 2500, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('They went down like men who had been hoping to.', { music: 'none', bed: { wind: 0.6 }, shot: k.make('camp', { x: 0.1, y: 0.95, h: 2.3, w: 2.6 }, { via: 'black', look2: 0.6, cast: { foe: { art: 'body:mahery-bear', x: 0.6, face: -1, tint: KIN, pose: 'kneel' }, me: k.back(-0.45, { face: 1, dim: 0.75 }), mate: k.mate(-1.15, { d: 0.4, dim: 0.8 }) }, plates: grass(0.12, 0.24) }) }),
    ...lines(k, 'won', [{ shot: onMate(k, 'camp', 1.05) }]),
    say('Clan Warrior', 'That night. All of us looked at the ground. Every one. We do not talk about it.', { who: 'foe', shot: shot('camp', faceCam(warrior(0, { y: -0.4 }), 0.48, -0.3), { look2: 0.65, cast: { foe: warrior(0, { y: -0.4, bow: 9 }) } }) }),
    k.mah('I know. I told everyone that I did, too.', { shot: onMe(k, 'camp', 0.38, 0.2) }),
    tell('When I turned round, there were people on the ridge.', {
      hold: 5600, acts: [cue('riser', 200, 0.6), cue('hope', 1500, 1)],
      shot: shot('title', { x: 0.2, y: 1.5, h: 4, w: 4.6 }, { via: 'dissolve', viaMs: 1200, hz: 0.8, wind: 0.9, cast: RIDGE, plates: grass(0.02, 0.2), to: { x: 0.25, y: 1.2, h: 2.9, w: 4.2 }, ms: 9500 }),
    }),
    tell('Sessik. Vethra, squinting at so much light. Drevik. Skarrow, standing well apart. And one more behind them, with his hood up.'),
    tell('They had not come to fight. They had come to see which one of us was right.', { shot: onMe(k, 'camp', 0.34, 0.15, { to: faceCam(k.me(0), 0.24, 0.05), ms: 6500 }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const boyShot = shot('campNight', { x: 0.1, y: 0.62, h: 1.3, w: 1.5 }, { look2: 0.75, fire: [{ x: -0.95, d: -0.5, s: 0.6 }], cast: { son: son(0.12, { dim: 0.5 }) }, plates: [{ id: 'lodge', x: 0.42, d: 0.5, h: 2.1, dim: 0.7 }], to: { x: 0.12, y: 0.62, h: 0.9, w: 1.1 }, ms: 7000 });
    return [
      tell('He was sitting where he had always sat. He had got old. Nobody had told me that he would.', { music: 'none', bed: { fire: 0.8, drone: 0.6 }, shot: shot('campNight', { x: 0.15, y: 1.15, h: 3.4, w: 3.4 }, { via: 'black', viaMs: 1700, hz: 0.46, fire: [{ x: 0.1, d: 0.1, s: 0.8 }], cast: { foe: chiefBody(0.85, { pose: 'kneel', d: 0.3 }), near: k.back(-0.85, { d: -0.5, face: 1, dim: 0.08, blur: 0.5 }), ...clan(5, -2.1, 2.3, { d: 2.2, dim: 0.3 }) }, plates: lodges, to: { x: 0.35, y: 1, h: 2.4, w: 2.6 }, ms: 10000 }) }),
      he('All the others looked at the ground that night. You did not. I thought: that one will be back.', { shot: onChief(0.54) }),
      k.mah('I saw your hand.', { hold: 2600, shot: onMe(k, 'campNight', 0.38, 0.25, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] }) }),
      he('I never hid it.', { hold: 2500, shot: onChief(0.38, -0.2) }),
      he('The man he let up burned nine camps. I went to every one of them afterwards, and I counted. Would you like the numbers?', { shot: onChief(0.46, -0.3, { to: faceCam(yorrun(0), 0.3, -0.2), ms: 9000 }) }),
      tell('He had them. He had the names as well. He had been saying them to that fire for years.', { shot: shot('campNight', { x: 0.1, y: 0.9, h: 2, w: 2.3 }, { hz: 0.46, fire: [{ x: 0.05, d: -0.25, s: 0.7 }], cast: { foe: { ...yorrun(0.75), d: 0.2 }, me: k.me(-0.7) }, plates: lodges }) }),
      k.mah('I have met him. He lived on bark that winter, because no one had given him anywhere to go.', { shot: onMe(k, 'campNight', 0.42, 0.28, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] }) }),
      he('If your father had struck, there are nine camps standing.', { shot: onChief(0.36, -0.2) }),
      k.mah('And if anyone had fed the man, there are nine camps standing.', { shot: onMe(k, 'campNight', 0.32, 0.15, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] }) }),
      he('...Yes. I have thought of that one too.', { hold: 4200, shot: onChief(0.28, -0.05, { to: faceCam(yorrun(0), 0.22, 0), ms: 4600 }), acts: [{ do: 'bow', who: 'foe', v: 7, ms: 1800, at: 900 }, cue('grief', 500, 0.6)] }),
      ...lines(k, 'boss', [{ shot: onMate(k, 'campNight', 1.05) }]),
      tell('There was a boy in the door of the lodge behind him. Eight, or nine. Nobody had thought to send him inside.', { shot: boyShot, acts: [cue('beat', 1400, 0.6), cue('beat', 2700, 0.6)] }),
      he('He stays. He ought to see how it is done.', { shot: onChief(0.34, -0.2) }),
      k.mah('That is what you thought about me.', { hold: 3000, shot: onMe(k, 'campNight', 0.26, 0.05, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] }) }),
      he('And here you are.', { hold: 3600, shot: shot('campNight', { x: 0, y: 0.95, h: 2.2, w: 2.6 }, { hz: 0.46, fire: [{ x: 0, d: 0.5, s: 0.9 }], cast: { foe: chiefBody(0.8), me: k.meBody(-0.8), ...clan(4, -2, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges }), acts: [{ do: 'glow', who: 'foe', v: 1, ms: 1200, at: 800 }, cue('drum', 900, 1), cue('drum', 1900, 1), cue('riser', 1400, 0.7)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const down = yorrun(0, { y: -0.42, bow: 6 });
    return [
      hush(2900, { music: 'none', bed: { fire: 0.7 }, shot: shot('campNight', { x: 0.1, y: 0.75, h: 1.9, w: 2.3 }, { via: 'white', viaMs: 700, hz: 0.46, fire: [{ x: 0, d: 0.6, s: 0.85 }], cast: { foe: chiefBody(0.6, { pose: 'reel' }), me: k.back(-0.62, { face: 1, dim: 0.6 }), ...clan(4, -2, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges }), acts: [{ do: 'pose', who: 'foe', pose: 'kneel', ms: 900, at: 400 }, { do: 'fx', fx: 'embers', x: 0.5, n: 16, at: 1100 }, cue('fall', 1000, 0.9)] }),
      he('There. Now you know what it weighs.', { shot: shot('campNight', faceCam(down, 0.6, -0.4), { look2: 0.6, fire: [{ x: -0.75, y: -0.35, d: 0.3, s: 0.5 }], cast: { foe: down, near: k.back(-0.62, { d: -0.42, face: 1, dim: 0.1, blur: 0.6 }) } }) }),
      he('You have the right. I would not think any less of you. And if you let me up, boy, think hard about where you put me. We have both seen what grows.', { shot: shot('campNight', faceCam(down, 0.4, -0.25), { look2: 0.6, fire: [{ x: -0.85, d: -0.3, s: 0.5 }], cast: { foe: down }, to: faceCam(down, 0.28, -0.15), ms: 10000 }) }),
      tell('Everyone was watching. The clan. The five of them up on the ridge. The boy.', { shot: shot('campNight', { x: 0.05, y: 1.2, h: 3.8, w: 3.8 }, { hz: 0.42, fire: [{ x: 0, d: 0.6, s: 0.9 }], cast: { foe: chiefBody(0.55, { pose: 'kneel' }), me: k.meBody(-0.5), son: son(1.45, { d: 0.9, dim: 0.3 }), ...clan(6, -2.3, 2.3, { d: 2, dim: 0.35 }) }, plates: lodges, to: { x: 0.05, y: 1.1, h: 3, w: 3.2 }, ms: 9000 }) }),
      ...lines(k, 'after', [{ shot: onMate(k, 'campNight', 1) }]),
      tell('It was the same fire. It was the same place. I was standing where he had stood.', { bed: { fire: 0.8, heart: 1 }, shot: onMe(k, 'campNight', 0.4, 0.1, { fire: [{ x: -0.7, d: -0.4, s: 0.7 }], to: faceCam(k.me(0), 0.2, 0), ms: 7500, ease: 'in' }) }),
    ];
  },
};

/** the last question, held for as long as the player needs */
export const choiceShot = (k: Kit): Shot => shot('campNight', { x: 0, y: 0.86, h: 2.1, w: 2.3 }, {
  via: 'dissolve', viaMs: 1200, hz: 0.45, fire: [{ x: 0, d: 0.7, s: 0.9 }], cast: { foe: chiefBody(0.6, { pose: 'kneel' }), me: k.back(-0.55, { face: 1, dim: 0.7 }), son: son(1.55, { d: 1, dim: 0.3 }), ...clan(5, -2.2, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges, to: { x: 0, y: 0.8, h: 1.75, w: 2 }, ms: 26000, ease: 'out',
});

export const kill = (k: Kit): Beat[] => {
  const boy = son(0, { dim: 0.55 });
  return [
    hush(3200, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: onMe(k, 'campNight', 0.22, 0, { cast: { me: k.me(0, { glow: 0.5 }) }, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], to: faceCam(k.me(0), 0.15, 0), ms: 3000 }), acts: [cue('riser', 700, 1), cue('blade', 2500, 1), { do: 'fade', v: 1, ms: 60, at: 2560 }, cue('boom', 2560, 1)] }),
    tell('It was quick. He would have wanted you to know that.', { hold: 5200, bed: { fire: 0.6 }, shot: shot('void', { x: 0, y: 0.5, h: 1, w: 1 }) }),
    tell('They knelt, all of them. I had not asked them to. I remember thinking that somebody should tell them to stop.', { bed: { fire: 0.7, drone: 0.5 }, shot: shot('campNight', { x: 0, y: 1, h: 3, w: 3.4 }, { via: 'black', viaMs: 1800, hz: 0.44, fire: [{ x: 0, d: 0.6, s: 0.9 }], cast: { me: k.back(0, { face: 1, d: -0.1, dim: 0.35 }), a: { art: 'body:mahery-bear', x: -1.5, d: 1.2, face: 1, pose: 'kneel', dim: 0.4, tint: KIN }, b: { art: 'body:mahery-moose', x: -0.85, d: 1.9, face: 1, pose: 'kneel', dim: 0.4, tint: KIN }, c: { art: 'body:mahery-boar', x: 0.95, d: 1.9, face: -1, pose: 'kneel', dim: 0.4, tint: KIN }, e: { art: 'body:mahery-buffalo', x: 1.6, d: 1.2, face: -1, pose: 'kneel', dim: 0.4, tint: KIN } }, plates: lodges, to: { x: 0, y: 1.2, h: 4, w: 4 }, ms: 10000 }) }),
    tell('Somebody put his paint on my face. I let them.', { hold: 5200, shot: onMe(k, 'campNight', 0.42, 0.12, { cast: { me: k.me(0, { mark: PAINT }) }, fire: [{ x: -0.7, d: -0.4, s: 0.6 }], to: faceCam(k.me(0), 0.3, 0.05), ms: 6000 }), acts: [cue('drum', 600, 0.6)] }),
    tell('Up on the ridge they turned round, one at a time, and went. Corvath was the last. He waited a while, in case I had something to say.', {
      shot: shot('title', { x: 0.3, y: 1.4, h: 3.6, w: 4.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.8, desat: 0.35, cast: RIDGE, plates: grass(0.02, 0.2) }),
      acts: [...['r1', 'r2', 'r3', 'r4'].flatMap((who, i) => [{ do: 'move' as const, who, d: 3, ms: 3000, at: 900 + i * 700 }, { do: 'alpha' as const, who, v: 0, ms: 1900, at: 1600 + i * 700 }]), { do: 'alpha', who: 'r5', v: 0, ms: 1800, at: 7000 }, cue('grief', 600, 1)],
    }),
    tell(`The ${k.low} did not say anything. It came and stood next to me.`, { shot: k.make('campNight', { x: 0.1, y: 0.8, h: 1.9, w: 2.2 }, { fire: [{ x: -0.9, d: -0.35, s: 0.6 }], cast: { me: k.back(-0.25, { face: 1, dim: 0.75 }), mate: k.mate(0.6, { face: -1, dim: 0.85 }) } }) }),
    tell('And then I looked at the lodge. And you had not gone in.', { hold: 6200, shot: shot('campNight', { x: 0.05, y: 0.55, h: 1.2, w: 1.4 }, { look2: 0.75, fire: [{ x: -0.85, d: -0.4, s: 0.6 }], cast: { son: boy }, plates: [{ id: 'lodge', x: 0.42, d: 0.5, h: 2.1, dim: 0.7 }], to: { x: 0, y: 0.5, h: 0.42, w: 0.6 }, ms: 7000 }), acts: [cue('beat', 1800, 0.7), cue('beat', 3100, 0.7), cue('beat', 4400, 0.8)] }),
    tell('Blood answers blood. My father always said that there was a word missing. I found it that night, looking at you. It is “again.”', { hold: 8200, bed: { fire: 0.8, night: 0.6 }, shot: atTheFire({ via: 'dissolve', viaMs: 1800, to: { x: 0.1, y: 0.85, h: 2, w: 2.4 }, ms: 11000 }) }),
    tell('So that was your father. He was sure of things. He was wrong about one of them, and I was the one he taught it to.', { shot: elder(k, 0.62, 0.5, 9000, WORN) }),
    tell('You have had your hand under your cloak since I started talking. I know what is in it. I carried one just like it, all the way home.', { shot: listener({ to: 0.3, ms: 9000 }), acts: [cue('beat', 2500, 0.6), cue('beat', 4000, 0.7), cue('beat', 5500, 0.8)] }),
    tell('I am not going to tell you what to do with it. I only want to do one thing better than the people who watched me.', { bed: { fire: 0.7, heart: 1 }, shot: shot('void', { x: 0, y: 0.42, h: 0.62, w: 0.9 }, { via: 'dissolve', cast: { knife: { art: 'plate-knife', x: 0, y: 0.32, size: 0.2, bow: 72 } }, fire: [{ x: -0.75, y: 0.1, d: 0.1, s: 0.36, bare: true }], to: { x: 0, y: 0.42, h: 0.46, w: 0.7 }, ms: 8000 }) }),
    tell('I am not going to look away.', { hold: 5600, bed: { fire: 0.5, heart: 1.2 }, shot: elder(k, 0.42, 0.24, 5400, WORN), acts: [cue('riser', 2600, 1)] }),
    hush(2600, { bed: {}, shot: shot('void', { x: 0, y: 5, h: 1, w: 1 }), acts: [cue('boom', 0, 1.1)] }),
    hush(6400, { music: 'theme', card: { title: 'Mahery', sub: 'Blood answers blood again', style: 'end' }, shot: shot('void', { x: 0, y: 0.5, h: 1.4, w: 1.4 }, { cast: { f: { art: 'plate-feather', x: 0.45, y: 0.95, size: 0.24, lean: 0.4, bow: 40, alpha: 0.5 } } }), acts: [{ do: 'move', who: 'f', y: -0.4, x: 0.6, ms: 7000 }, { do: 'bow', who: 'f', v: 130, ms: 7000 }] }),
    ...afterwards(k, 'kill'),
  ];
};

export const banish = (k: Kit): Beat[] => {
  const dad = father(0);
  return [
    hush(3600, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: onMe(k, 'campNight', 0.22, 0, { cast: { me: k.me(0, { glow: 0.5 }) }, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], to: faceCam(k.me(0), 0.3, 0.05), ms: 3600 }), acts: [cue('riser', 300, 0.7), { do: 'glow', who: 'me', v: 0, ms: 1300, at: 1500 }, cue('breath', 1700, 1.4)] }),
    tell('I put my hand down. That was my father’s half of it.', { bed: { fire: 0.7 }, shot: shot('clanRain', faceCam(dad, 0.5, 0.2), { via: 'dissolve', viaMs: 1000, memory: 0.8, rain: 0.8, cast: { father: dad }, to: faceCam(dad, 0.4, 0.12), ms: 6500 }), acts: [{ do: 'bow', who: 'father', v: 8, ms: 2600, at: 1000 }] }),
    tell('Then I did the other half.', { hold: 4000, music: 'camp', shot: shot('campNight', { x: 0, y: 0.8, h: 2, w: 2.3 }, { via: 'dissolve', viaMs: 1000, hz: 0.45, fire: [{ x: 0, d: 0.7, s: 0.9 }], cast: { foe: chiefBody(0.6, { pose: 'kneel' }), me: k.back(-0.45, { face: 1, dim: 0.75 }), ...clan(4, -2.1, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges }), acts: [{ do: 'pose', who: 'foe', pose: 'stoop', ms: 1800, at: 1500 }, cue('hope', 1600, 0.8)] }),
    k.mah('Here. It is full. There is a fire-striker tied to the strap.', { shot: shot('void', { x: 0, y: 0.45, h: 0.7, w: 0.9 }, { cast: { skin: { art: 'plate-waterskin', x: 0, y: 0.2, size: 0.42, lean: 0.12 } }, fire: [{ x: -0.72, y: 0.1, d: 0.1, s: 0.36, bare: true }], to: { x: 0, y: 0.43, h: 0.56, w: 0.76 }, ms: 6500 }) }),
    k.mah('There is water north of the white rocks. Past that there is a wood, and a man living in it with no roof. Tell him I sent you. At the river, ask for Drevik. He will complain. Let him.', { shot: onMe(k, 'campNight', 0.44, 0.28, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }], to: faceCam(k.me(0), 0.34, 0.2), ms: 11000 }) }),
    he('Why?', { hold: 2600, shot: onChief(0.36, -0.2) }),
    k.mah('So that there is somewhere for you to go.', { shot: onMe(k, 'campNight', 0.32, 0.15, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] }) }),
    he('I would not have done it for you.', { shot: onChief(0.3, -0.1) }),
    k.mah('No. You did not.', { hold: 3000, shot: onMe(k, 'campNight', 0.26, 0.05, { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] }) }),
    tell('He walked out by the same path I had. Nobody threw anything. Nobody said anything, either.', { bed: { wind: 0.6 }, shot: shot('camp', { x: 0.2, y: 1.4, h: 3.8, w: 3.4 }, { via: 'dissolve', viaMs: 1400, wind: 0.9, cast: { foe: { ...yorrun(0.1), art: 'mahery-wolf-back', dim: 0.4 } }, plates: grass(0.08, 0.26), to: { x: 0.2, y: 1.6, h: 4.6, w: 3.8 }, ms: 9000 }), acts: [{ do: 'move', who: 'foe', d: 4.5, x: 0.5, ms: 9000, walk: true }, cue('steps', 300, 0.7), cue('steps', 2500, 0.6), cue('steps', 4700, 0.4)] }),
    tell('Up on the ridge, they moved over to let him through. Corvath was the last. He looked at him for a long time. Then he showed him where the path was.', { shot: shot('title', { x: 0.3, y: 1.4, h: 3.6, w: 4.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.8, cast: { ...RIDGE, old: { ...yorrun(-2.9), art: 'mahery-wolf-back', dim: 0.05, d: -0.15 } }, plates: grass(0.02, 0.2), to: { x: 0.7, y: 1.2, h: 2.9, w: 3.8 }, ms: 11000 }), acts: [{ do: 'move', who: 'old', x: 1.62, ms: 9500, walk: true }, { do: 'move', who: 'r1', x: -1.7, d: 0.8, ms: 1500, at: 1800 }, { do: 'move', who: 'r2', d: 0.7, ms: 1500, at: 3300 }, { do: 'move', who: 'r3', d: 0.8, ms: 1500, at: 4800 }, cue('hope', 1500, 0.9)] }),
    tell('And then somebody put wood on the fire, and somebody else sat down.', { bed: { fire: 0.9 }, shot: k.make('campNight', { x: 0, y: 1.05, h: 3, w: 3.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.44, fire: [{ x: 0, d: 0.3, s: 0.95 }], cast: { me: k.meBody(-0.85, { pose: 'kneel' }), mate: k.mate(-1.6, { d: 0.5 }), b: { art: 'body:mahery-moose', x: 0.85, d: 0.5, face: -1, pose: 'kneel', tint: KIN }, c: { art: 'body:mahery-bear', x: 1.55, d: 0.9, face: -1, pose: 'kneel', tint: KIN } }, plates: lodges }) }),
    tell('Now you are going to ask me if he is alive.', { hold: 5200, bed: { fire: 0.8, night: 0.6 }, music: 'none', shot: atTheFire({ via: 'dissolve', viaMs: 1800, to: { x: 0.1, y: 0.85, h: 2, w: 2.4 }, ms: 11000 }) }),
    tell('Every spring somebody leaves a white stone on the path, from north of the rocks. I have never seen who. This year’s came nine days ago.', { shot: shot('roadDawn', { x: -0.3, y: 0.34, h: 1.25, w: 1.6 }, { via: 'dissolve', viaMs: 1400, hz: 0.34, wind: 0.6, plates: [{ id: 'stones', x: 0.1, d: 0, h: 0.32 }, ...grass(0.12, 0.2, 0.8), { id: 'cairn', x: 1.35, d: 1.6, h: 0.7 }], to: { x: 0.45, y: 0.3, h: 0.72, w: 1.05 }, ms: 9500 }), acts: [cue('hope', 3600, 0.8)] }),
    tell('Blood answers blood. My father always said that there was a word missing. I think that it was “until.”', { bed: { fire: 0.8, night: 0.6 }, shot: elder(k, 0.6, 0.46, 9000) }),
    tell('You have had your hand under your cloak since I started talking. If that is a knife, bring it. We will want it for the bread.', { shot: listener({ to: 0.38, ms: 9000 }) }),
    tell('No. I have never been down that road to look. I think I was waiting for you to be old enough to ask.', { shot: elder(k, 0.46, 0.38, 8000) }),
    tell('Get some sleep. We leave when it is light.', { hold: 5200, shot: atTheFire({ cam: { x: 0, y: 1.3, h: 3.6, w: 3.6 }, to: { x: 0, y: 1.9, h: 4.8, w: 4 }, ms: 8000 }), acts: [{ do: 'fade', v: 1, ms: 1500, at: 3700 }] }),
    hush(7600, {
      music: 'theme', bed: { wind: 0.4 }, acts: [{ do: 'move', who: 'old', x: 0.75, ms: 12000, walk: true }, { do: 'move', who: 'boy', x: 0.1, ms: 12000, walk: true }, { do: 'move', who: 'mate', x: 1.75, ms: 12000 }, cue('hope', 600, 1), cue('steps', 500, 0.5)],
      shot: k.make('tellingDawn', { x: 0.1, y: 1.8, h: 5, w: 4 }, { via: 'black', viaMs: 2400, hz: 0.8, cast: { old: { art: 'man-stride', x: -0.75, dim: 0.06, face: 1 }, boy: { art: 'man-walk', x: -1.4, dim: 0.06, size: 0.7, face: 1 }, mate: k.bird ? { art: 'plate-soar', x: -0.2, y: 2.5, d: 0.6, size: 0.32, bow: -7, lean: 0.06 } : k.mate(0.25, { dim: 0.06, face: 1 }) }, plates: grass(0.03, 0.22), to: { x: 0.3, y: 2, h: 5.4, w: 4.2 }, ms: 12000 }),
    }),
    hush(6400, { card: { title: 'Mahery', sub: 'Blood answers blood until', style: 'end' }, acts: [cue('title', 0, 0.8), { do: 'fade', v: 1, ms: 1300, at: 5000 }] }),
    ...afterwards(k, 'banish'),
  ];
};

