import { ROAD_VOICES, type RoadSlot } from '../../data/roadVoices';
import { boyMan, clan, cue, faceCam, father, foe, grass, hush, KIN, PAINT, say, shot, tell, yorrun, type Beat, type Kit } from '../kit';
import type { ActorSpec, Direction, Shot } from '../types';
import { afterwards } from './after';

// The last chapter, and the two ways it can end. Yorrun is on his knees where Orren once stood,
// and Yorrun's son is watching from where Mahery once did. Killing him makes another Mahery;
// letting him go is what Orren died for.

const CHIEF = 'Yorrun the Old Chief', SON = 'Yorrun’s son';
const chiefBody = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'body:mahery-wolf', x, face: -1, size: 1.12, tint: KIN, ...o });
const warrior = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'mahery-bear-front', x, tint: KIN, size: 1.04, ...o });
/** Yorrun's son, watching */
const son = (x: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ art: 'plate-child', x, size: 0.66, dim: 0.35, ...o });
/** the five leaders he let live, on the high ground */
const RIDGE: Record<string, ActorSpec> = {
  r1: foe('snake', -1.5, { dim: 0.05, d: 0.3 }), r2: foe('spider', -0.75, { dim: 0.05 }), r3: foe('crocodile', 0.05, { dim: 0.05, d: 0.2, size: 1.08 }), r4: foe('vulture', 1.35, { dim: 0.05, d: 0.5 }), r5: foe('raven', 2.05, { dim: 0.05, d: 1.2 }),
};
const lodges = [{ id: 'lodge', x: 1.7, d: 1.5, h: 2.1 }, { id: 'lodge', x: -1.9, d: 2.4, h: 2.1, flip: true }, { id: 'lodge', x: 0.3, d: 4.2, h: 2 }];
/** two people at a fire, years later */
const YEARS_ON = { old: { art: 'plate-elder', x: -1.0, size: 0.86, dim: 0.55 } as ActorSpec, boy: { art: 'plate-boy', x: 0.98, size: 0.7, face: -1, dim: 0.5 } as ActorSpec };

type Extra = Partial<Omit<Shot, 'look' | 'cam'>>;
const lines = (k: Kit, slot: RoadSlot, d: Direction[] = [{}]): Beat[] => ROAD_VOICES[k.a.id].final[slot].map((t, i) => k.mind(t, d[i] ?? {}));
const onMate = (k: Kit, look: Shot['look'], z = 1.1): Shot => { const m = k.mate(0, { face: 1 }); return k.make(look, k.mateCam(m, z, 0.35), { look2: 0.3, cast: { mate: m } }); };
const onMe = (k: Kit, look: Shot['look'], h = 0.46, side = 0.3, o: Extra = {}): Shot => { const m = k.me(0); return shot(look, faceCam(m, h, side), { look2: 0.3, cast: { me: m }, ...(look === 'campNight' ? { fire: [{ x: 0.8, d: -0.3, s: 0.6 }] } : {}), ...o }); };
const onChief = (h = 0.5, side = -0.3, o: Extra = {}, spec: Partial<ActorSpec> = {}): Shot => { const c = yorrun(0, spec); return shot('campNight', faceCam(c, h, side), { look2: 0.6, fire: [{ x: -0.85, d: -0.3, s: 0.6 }], cast: { foe: c }, ...o }); };
/** Yorrun's son in the doorway */
const onSon = (o: Extra = {}): Shot => shot('campNight', { x: 0.1, y: 0.62, h: 1.3, w: 1.5 }, { look2: 0.75, fire: [{ x: -0.95, d: -0.5, s: 0.6 }], cast: { son: son(0.12, { dim: 0.5 }) }, plates: [{ id: 'lodge', x: 0.42, d: 0.5, h: 2.1, dim: 0.7 }], to: { x: 0.12, y: 0.58, h: 0.8, w: 1 }, ms: 7000, ...o });
/** Yorrun's son, grown, across the fire: framed the way Mahery was the night his father died */
const grown = ({ to, ms, ...o }: { to?: number; ms?: number } & Partial<Omit<Shot, 'look' | 'cam' | 'to' | 'ms'>> = {}, h = 0.46): Shot => { const s = boyMan(0, { tint: [1.1, 0.84, 0.76, 0.34], dim: 0.9 }); return shot('tellingFire', faceCam(s, h, -0.2), { look2: 0.62, fire: [{ x: -0.7, y: 0.05, d: -0.35, s: 0.55, bare: true }], cast: { boy: s }, ...(to ? { to: faceCam(s, to, -0.1), ms } : {}), ...o }); };
const yearsOn = (o: Extra = {}): Shot => shot('tellingFire', { x: 0, y: 1.3, h: 3.6, w: 3.6 }, { via: 'black', viaMs: 2200, fire: [{ x: 0, s: 0.5 }], cast: YEARS_ON, plates: grass(0.05, 0.28, 0.4), hz: 0.8, to: { x: 0.05, y: 0.95, h: 2.5, w: 2.8 }, ms: 10000, ...o });
/** Mahery, grown old */
const elder = (k: Kit, from: number, to: number, ms: number, o: Partial<ActorSpec> = {}): Shot => { const a = k.me(0, { age: 1, dim: 0.95, ...o }); return shot('tellingFire', faceCam(a, from, 0.22), { look2: 0.4, fire: [{ x: 0.75, y: 0.1, d: -0.35, s: 0.55, bare: true }], cast: { me: a }, to: faceCam(a, to, 0.08), ms }); };
/** what is left of the chief's paint, on the man who killed him */
const WORN: Partial<ActorSpec> = { mark: [PAINT[0] * 0.7, PAINT[1], PAINT[2], 0.62] };
const he = (text: string, d: Direction = {}): Beat => say(CHIEF, text, { who: 'foe', ...d });

export const final = {
  beforeStage1: (k: Kit): Beat[] => {
    const dad = father(0);
    return [
      hush(5000, {
        music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter Six', title: 'Blood Answers Blood' },
        shot: k.make('camp', { x: 0.1, y: 2, h: 5.6, w: 4.4 }, { via: 'black', viaMs: 1500, wind: 1, cast: { me: k.back(-0.3, { dim: 0.35, face: 1 }), mate: k.mate(0.5, { dim: 0.35, d: 0.3 }) }, plates: grass(0.06, 0.24), to: { x: 0.1, y: 1.6, h: 4, w: 3.4 }, ms: 8500 }),
      }),
      tell('Home. Seven years, and it was smaller than I remembered.', { shot: onMe(k, 'camp', 0.62, 0.28, { wind: 0.8, to: faceCam(k.me(0), 0.46, 0.25), ms: 6500 }) }),
      ...lines(k, 'in', [{ shot: onMate(k, 'camp') }]),
      tell('I could see the fire from there. It was the same one. That was where they stood my father, and that was where they made me watch.', {
        music: 'none', bed: { fire: 0.7, drone: 0.7 }, acts: [cue('beat', 1800, 0.6), cue('beat', 3000, 0.7)],
        shot: shot('clanNight', { x: 0, y: 1.05, h: 3, w: 3.6 }, { via: 'dissolve', viaMs: 1500, memory: 0.6, hz: 0.46, fire: [{ x: 0, d: 0.5, s: 0.9 }], cast: { chief: { ...yorrun(0.55), d: 0.5 }, father: { ...dad, x: -0.45, d: 0.5 }, ...clan(6, -2.2, 2.2, { d: 1.8, dim: 0.35 }) }, to: { x: 0, y: 1, h: 2, w: 2.4 }, ms: 10000 }),
      }),
      tell('Yorrun had killed him there. Tonight I was going to do the same to Yorrun.', { bed: { wind: 0.6, heart: 0.8 }, shot: onMe(k, 'camp', 0.36, 0.1, { via: 'dissolve', viaMs: 900, wind: 0.8, to: faceCam(k.me(0), 0.24, 0.02), ms: 7000 }), acts: [{ do: 'glow', who: 'me', v: 0.8, ms: 2500, at: 2500 }, cue('drum', 2800, 0.9)] }),
      say('Clan Warrior', 'Mahery. You were told never to come back.', {
        who: 'foe', music: 'none', bed: { wind: 0.6, drone: 0.7 },
        shot: shot('camp', { x: 0.25, y: 1, h: 2.4, w: 2.6 }, { look2: 0.6, cast: { foe: warrior(0.45, { d: 0.5 }), foe2: { art: 'mahery-boar-front', x: 1.2, d: 0.8, tint: KIN }, near: k.back(-0.7, { d: -0.4, face: 1, dim: 0.2, blur: 0.5 }) }, plates: [{ id: 'lodge', x: 2, d: 3, h: 2 }] }),
      }),
      k.mah('I am here for Yorrun. You do not have to die for him.', { shot: onMe(k, 'camp', 0.4, 0.25) }),
      say('Clan Warrior', 'It is the law. ...Please. Do not make us.', { who: 'foe', hold: 3800, shot: shot('camp', faceCam(warrior(0), 0.4, -0.2), { look2: 0.65, cast: { foe: warrior(0, { bow: 5 }) } }), acts: [cue('drum', 1500, 0.8), cue('spears', 2100, 0.8)] }),
    ];
  },
  afterStage1: (k: Kit): Beat[] => [
    say('Clan Warrior', 'We were all there that night. We did nothing. I am sorry.', { who: 'foe', music: 'none', bed: { wind: 0.6 }, shot: shot('camp', faceCam(warrior(0, { y: -0.4 }), 0.48, -0.3), { via: 'black', look2: 0.65, cast: { foe: warrior(0, { y: -0.4, bow: 9 }) } }) }),
    ...lines(k, 'won', [{ shot: onMate(k, 'camp', 1.05) }]),
    tell('Up on the ridge stood everyone I had let live. All five of them had followed me home.', {
      hold: 6400, acts: [cue('riser', 200, 0.6), cue('hope', 1500, 1)],
      shot: shot('title', { x: 0.2, y: 1.5, h: 4, w: 4.6 }, { via: 'dissolve', viaMs: 1200, hz: 0.8, wind: 0.9, cast: RIDGE, plates: grass(0.02, 0.2), to: { x: 0.25, y: 1.2, h: 2.9, w: 4.2 }, ms: 9500 }),
    }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('Yorrun. He had got old. Nobody had told me that he would.', { music: 'none', bed: { fire: 0.8, drone: 0.6 }, shot: shot('campNight', { x: 0.15, y: 1.15, h: 3.4, w: 3.4 }, { via: 'black', viaMs: 1700, hz: 0.46, fire: [{ x: 0.1, d: 0.1, s: 0.8 }], cast: { foe: chiefBody(0.85, { pose: 'kneel', d: 0.3 }), near: k.back(-0.85, { d: -0.5, face: 1, dim: 0.08, blur: 0.5 }), ...clan(5, -2.1, 2.3, { d: 2.2, dim: 0.3 }) }, plates: lodges, to: { x: 0.35, y: 1, h: 2.4, w: 2.6 }, ms: 10000 }) }),
    he('Orren’s boy. I wondered how long it would take you.', { shot: onChief(0.52) }),
    k.mah('You killed my father for letting a man live.', { shot: onMe(k, 'campNight', 0.36, 0.25) }),
    he('And that man came back and burned nine of my camps. That is why we have the law.', { shot: onChief(0.44, -0.3, { to: faceCam(yorrun(0), 0.32, -0.2), ms: 7000 }) }),
    k.mah('He burned them because you killed my father.', { shot: onMe(k, 'campNight', 0.3, 0.12) }),
    he('...Yes. I have had seven years to think about that.', { hold: 4400, shot: onChief(0.27, -0.05, { to: faceCam(yorrun(0), 0.22, 0), ms: 4600 }), acts: [{ do: 'bow', who: 'foe', v: 7, ms: 1800, at: 900 }, cue('grief', 500, 0.6)] }),
    ...lines(k, 'boss', [{ shot: onMate(k, 'campNight', 1.05) }]),
    tell('His son was standing in the doorway behind him. He was about to watch what I had watched.', { shot: onSon(), acts: [cue('beat', 1400, 0.6), cue('beat', 2700, 0.6)] }),
    he('Let him watch. You did. Blood answers blood.', { hold: 4600, shot: shot('campNight', { x: 0, y: 0.95, h: 2.2, w: 2.6 }, { hz: 0.46, fire: [{ x: 0, d: 0.5, s: 0.9 }], cast: { foe: chiefBody(0.8), me: k.meBody(-0.8), ...clan(4, -2, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges }), acts: [{ do: 'glow', who: 'foe', v: 1, ms: 1200, at: 1200 }, cue('drum', 1300, 1), cue('drum', 2300, 1), cue('riser', 1800, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => {
    const down = yorrun(0, { y: -0.42, bow: 6 });
    return [
      hush(2700, { music: 'none', bed: { fire: 0.7 }, shot: shot('campNight', { x: 0.1, y: 0.75, h: 1.9, w: 2.3 }, { via: 'white', viaMs: 700, hz: 0.46, fire: [{ x: 0, d: 0.6, s: 0.85 }], cast: { foe: chiefBody(0.6, { pose: 'reel' }), me: k.back(-0.62, { face: 1, dim: 0.6 }), ...clan(4, -2, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges }), acts: [{ do: 'pose', who: 'foe', pose: 'kneel', ms: 900, at: 400 }, { do: 'fx', fx: 'embers', x: 0.5, n: 16, at: 1100 }, cue('fall', 1000, 0.9)] }),
      he('Do it, then. It is the law.', { shot: shot('campNight', faceCam(down, 0.5, -0.35), { look2: 0.6, fire: [{ x: -0.75, y: -0.35, d: 0.3, s: 0.5 }], cast: { foe: down, near: k.back(-0.52, { d: -0.42, face: 1, dim: 0.1, blur: 0.6 }) } }) }),
      tell('This was what I had wanted for seven years. He was on his knees in front of me, the way Corvath had been in front of my father.', { shot: shot('campNight', { x: 0.05, y: 1.2, h: 3.8, w: 3.8 }, { hz: 0.42, fire: [{ x: 0, d: 0.6, s: 0.9 }], cast: { foe: chiefBody(0.55, { pose: 'kneel' }), me: k.meBody(-0.5), son: son(1.45, { d: 0.9, dim: 0.3 }), ...clan(6, -2.3, 2.3, { d: 2, dim: 0.35 }) }, plates: lodges, to: { x: 0.05, y: 1.1, h: 2.8, w: 3 }, ms: 9000 }) }),
      tell('And his son was looking at me the way I once looked at him.', { shot: onSon(), acts: [cue('beat', 1200, 0.7), cue('beat', 2500, 0.7)] }),
      ...lines(k, 'after', [{ shot: onMate(k, 'campNight', 1) }]),
    ];
  },
};

/** the last question, held for as long as the player needs */
export const choiceShot = (k: Kit): Shot => shot('campNight', { x: 0, y: 0.86, h: 2.1, w: 2.3 }, {
  via: 'dissolve', viaMs: 1200, hz: 0.45, fire: [{ x: 0, d: 0.7, s: 0.9 }], cast: { foe: chiefBody(0.6, { pose: 'kneel' }), me: k.back(-0.55, { face: 1, dim: 0.7 }), son: son(1.55, { d: 1, dim: 0.3 }), ...clan(5, -2.2, 2.2, { d: 2.2, dim: 0.3 }) }, plates: lodges, to: { x: 0, y: 0.8, h: 1.75, w: 2 }, ms: 26000, ease: 'out',
});

export const kill = (k: Kit): Beat[] => [
  hush(3200, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: onMe(k, 'campNight', 0.22, 0, { cast: { me: k.me(0, { glow: 0.5 }) }, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], to: faceCam(k.me(0), 0.15, 0), ms: 3000 }), acts: [cue('riser', 700, 1), cue('blade', 2500, 1), { do: 'fade', v: 1, ms: 60, at: 2560 }, cue('boom', 2560, 1)] }),
  tell('I killed him. It was quick.', { hold: 4200, bed: { fire: 0.6 }, shot: shot('void', { x: 0, y: 0.5, h: 1, w: 1 }) }),
  tell('I had thought I would feel better. I did not feel anything.', { shot: onMe(k, 'campNight', 0.42, 0.12, { via: 'black', viaMs: 1500, fire: [{ x: -0.7, d: -0.4, s: 0.6 }], to: faceCam(k.me(0), 0.3, 0.05), ms: 7000 }) }),
  tell('The clan knelt. I had done what the law said, so now I was their chief. They put his paint on my face.', { bed: { fire: 0.7, drone: 0.5 }, acts: [cue('drum', 2600, 0.7)], shot: shot('campNight', { x: 0, y: 1, h: 3, w: 3.4 }, { via: 'dissolve', viaMs: 1200, hz: 0.44, fire: [{ x: 0, d: 0.6, s: 0.9 }], cast: { me: k.back(0, { face: 1, d: -0.1, dim: 0.35 }), a: { art: 'body:mahery-bear', x: -1.5, d: 1.2, face: 1, pose: 'kneel', dim: 0.4, tint: KIN }, b: { art: 'body:mahery-moose', x: -0.85, d: 1.9, face: 1, pose: 'kneel', dim: 0.4, tint: KIN }, c: { art: 'body:mahery-boar', x: 0.95, d: 1.9, face: -1, pose: 'kneel', dim: 0.4, tint: KIN }, e: { art: 'body:mahery-buffalo', x: 1.6, d: 1.2, face: -1, pose: 'kneel', dim: 0.4, tint: KIN } }, plates: lodges, to: { x: 0, y: 1.2, h: 4, w: 4 }, ms: 10000 }) }),
  tell('Up on the ridge, the people I had let live turned round and went away.', {
    shot: shot('title', { x: 0.3, y: 1.4, h: 3.6, w: 4.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.8, desat: 0.35, cast: RIDGE, plates: grass(0.02, 0.2) }),
    acts: [...['r1', 'r2', 'r3', 'r4', 'r5'].flatMap((who, i) => [{ do: 'move' as const, who, d: 3, ms: 3000, at: 700 + i * 600 }, { do: 'alpha' as const, who, v: 0, ms: 1700, at: 1300 + i * 600 }]), cue('grief', 600, 1)],
  }),
  tell('And Yorrun’s son had seen all of it. I knew the look on his face. It used to be mine.', { hold: 6800, shot: onSon({ to: { x: 0.12, y: 0.52, h: 0.42, w: 0.6 }, ms: 7500 }), acts: [cue('beat', 1800, 0.7), cue('beat', 3100, 0.7), cue('beat', 4400, 0.8)] }),
  tell('Twenty years later, a young man sat down at my fire.', { bed: { fire: 0.8, night: 0.6 }, shot: yearsOn() }),
  say(SON, 'You are Mahery. You killed my father.', { who: 'boy', hold: 4600, shot: grown({ to: 0.34, ms: 5000 }), acts: [cue('beat', 900, 0.6), cue('beat', 2300, 0.7), cue('sting', 2600, 0.6)] }),
  hush(3000, { bed: { fire: 0.7, heart: 1 }, shot: shot('void', { x: 0, y: 0.42, h: 0.62, w: 0.9 }, { via: 'dissolve', viaMs: 500, cast: { knife: { art: 'plate-knife', x: 0, y: 0.32, size: 0.2, bow: 72 } }, fire: [{ x: -0.75, y: 0.1, d: 0.1, s: 0.36, bare: true }], to: { x: 0, y: 0.42, h: 0.46, w: 0.7 }, ms: 4000 }) }),
  k.mah('I know. I have been waiting for you.', { hold: 4600, bed: { fire: 0.5, heart: 1.2 }, shot: elder(k, 0.42, 0.24, 4800, WORN), acts: [cue('riser', 2000, 1)] }),
  hush(2400, { bed: {}, shot: shot('void', { x: 0, y: 5, h: 1, w: 1 }), acts: [cue('boom', 0, 1.1)] }),
  hush(6000, { music: 'theme', card: { title: 'Mahery', sub: 'Blood answers blood', style: 'end' }, shot: shot('void', { x: 0, y: 0.5, h: 1.4, w: 1.4 }, { cast: { f: { art: 'plate-feather', x: 0.45, y: 0.95, size: 0.24, lean: 0.4, bow: 40, alpha: 0.5 } } }), acts: [{ do: 'move', who: 'f', y: -0.4, x: 0.6, ms: 7000 }, { do: 'bow', who: 'f', v: 130, ms: 7000 }] }),
  ...afterwards(k, 'kill'),
];

export const banish = (k: Kit): Beat[] => {
  const dad = father(0);
  return [
    hush(3200, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: onMe(k, 'campNight', 0.22, 0, { cast: { me: k.me(0, { glow: 0.5 }) }, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], to: faceCam(k.me(0), 0.3, 0.05), ms: 3400 }), acts: [cue('riser', 300, 0.7), { do: 'glow', who: 'me', v: 0, ms: 1300, at: 1300 }, cue('breath', 1500, 1.4)] }),
    tell('I put my hand down, the way my father did.', { bed: { fire: 0.7 }, shot: shot('clanRain', faceCam(dad, 0.5, 0.2), { via: 'dissolve', viaMs: 1000, memory: 0.8, rain: 0.8, cast: { father: dad }, to: faceCam(dad, 0.4, 0.12), ms: 6500 }), acts: [{ do: 'bow', who: 'father', v: 8, ms: 2600, at: 1000 }] }),
    k.mah('No. It stops here. Get up.', { music: 'camp', hold: 3800, shot: onMe(k, 'campNight', 0.4, 0.25, { via: 'dissolve', viaMs: 800 }) }),
    he('That is not the law.', { hold: 2800, shot: onChief(0.38, -0.2, {}, { y: -0.42, bow: -4 }) }),
    k.mah('Then the law is finished. You are banished, Yorrun. You go tonight, with your boots, the way I did.', { shot: onMe(k, 'campNight', 0.34, 0.15) }),
    k.mah('But take this. It is full. And there are people past the white rocks who will let you sit at their fire.', { shot: shot('void', { x: 0, y: 0.45, h: 0.7, w: 0.9 }, { cast: { skin: { art: 'plate-waterskin', x: 0, y: 0.2, size: 0.42, lean: 0.12 } }, fire: [{ x: -0.72, y: 0.1, d: 0.1, s: 0.36, bare: true }], to: { x: 0, y: 0.43, h: 0.56, w: 0.76 }, ms: 8000 }) }),
    he('Why?', { hold: 2400, shot: onChief(0.32, -0.15) }),
    k.mah('Because your son is watching.', { hold: 4200, shot: onMe(k, 'campNight', 0.24, 0.05), acts: [cue('hope', 700, 1)] }),
    tell('He walked out by the same path I had.', { hold: 5800, bed: { wind: 0.6 }, shot: shot('camp', { x: 0.2, y: 1.4, h: 3.8, w: 3.4 }, { via: 'dissolve', viaMs: 1400, wind: 0.9, cast: { foe: { ...yorrun(0.1), art: 'mahery-wolf-back', dim: 0.4 } }, plates: grass(0.08, 0.26), to: { x: 0.2, y: 1.6, h: 4.6, w: 3.8 }, ms: 9000 }), acts: [{ do: 'move', who: 'foe', d: 4.5, x: 0.5, ms: 9000, walk: true }, cue('steps', 300, 0.7), cue('steps', 2500, 0.6), cue('steps', 4700, 0.4)] }),
    tell('Up on the ridge, the people I had let live moved over, and let him through.', { hold: 7000, shot: shot('title', { x: 0.3, y: 1.4, h: 3.6, w: 4.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.8, cast: { ...RIDGE, old: { ...yorrun(-2.9), art: 'mahery-wolf-back', dim: 0.05, d: -0.15 } }, plates: grass(0.02, 0.2), to: { x: 0.7, y: 1.2, h: 2.9, w: 3.8 }, ms: 11000 }), acts: [{ do: 'move', who: 'old', x: 1.62, ms: 8000, walk: true }, { do: 'move', who: 'r1', x: -1.7, d: 0.8, ms: 1500, at: 1500 }, { do: 'move', who: 'r2', d: 0.7, ms: 1500, at: 2700 }, { do: 'move', who: 'r3', d: 0.8, ms: 1500, at: 4000 }] }),
    tell('Then somebody put wood on the fire, and we all sat down. His son sat next to me.', { bed: { fire: 0.9 }, shot: k.make('campNight', { x: 0, y: 1.05, h: 3, w: 3.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.44, fire: [{ x: 0.15, d: 0.3, s: 0.95 }], cast: { me: k.meBody(-0.95, { pose: 'kneel' }), son: { art: 'plate-child', x: -0.42, d: 0.15, size: 0.52, dim: 0.75 }, mate: k.mate(-1.7, { d: 0.5 }), b: { art: 'body:mahery-moose', x: 0.95, d: 0.5, face: -1, pose: 'kneel', tint: KIN }, c: { art: 'body:mahery-bear', x: 1.6, d: 0.9, face: -1, pose: 'kneel', tint: KIN } }, plates: lodges, to: { x: -0.05, y: 0.95, h: 2.4, w: 2.8 }, ms: 9000 }) }),
    tell('That was twenty years ago. He is grown now. He has never had to kill anyone.', { bed: { fire: 0.8, night: 0.6 }, shot: yearsOn({ ms: 9000 }) }),
    tell('My father wanted it to stop before it got to me. It was late. But it stopped.', { hold: 6400, shot: elder(k, 0.56, 0.42, 8000) }),
    hush(6800, {
      music: 'theme', bed: { wind: 0.4 }, acts: [{ do: 'move', who: 'old', x: 0.75, ms: 12000, walk: true }, { do: 'move', who: 'boy', x: 0.1, ms: 12000, walk: true }, { do: 'move', who: 'mate', x: 1.75, ms: 12000 }, cue('hope', 600, 1), cue('steps', 500, 0.5)],
      shot: k.make('tellingDawn', { x: 0.1, y: 1.8, h: 5, w: 4 }, { via: 'black', viaMs: 2000, hz: 0.8, cast: { old: { art: 'man-stride', x: -0.75, dim: 0.06, face: 1 }, boy: { art: 'man-walk', x: -1.4, dim: 0.06, size: 0.95, face: 1 }, mate: k.bird ? { art: 'plate-soar', x: -0.2, y: 2.5, d: 0.6, size: 0.32, bow: -7, lean: 0.06 } : k.mate(0.25, { dim: 0.06, face: 1 }) }, plates: grass(0.03, 0.22), to: { x: 0.3, y: 2, h: 5.4, w: 4.2 }, ms: 12000 }),
    }),
    hush(6000, { card: { title: 'Mahery', sub: 'It stops here', style: 'end' }, acts: [cue('title', 0, 0.8), { do: 'fade', v: 1, ms: 1300, at: 4700 }] }),
    ...afterwards(k, 'banish'),
  ];
};
