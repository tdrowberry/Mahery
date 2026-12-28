import { FIRE_VOICES } from '../../data/fireVoices';
import type { RoadChapter, RoadSlot } from '../../data/roadVoices';
import { ROAD_VOICES } from '../../data/roadVoices';
import { cue, eyesOf, faceCam, father, foe, foeBody, foeSide, grass, hush, pin, rill, say, shot, tell, yorrun, clan, type Beat, type Clan, type Kit } from '../kit';
import type { ActorSpec, Direction, Shot } from '../types';
import { sentence, spared } from './opening';

// The road back: five chapters, five leaders of the Broken Pack between Mahery and the man he means
// to kill. Every chapter opens with one big scene that moves that forward. Between fights there are
// only a line or two, because by then the player wants to play:
//   beforeStage1  the big scene
//   afterStage1   a moment, two or three lines
//   beforeBoss    who this is, and what they say to him
//   afterBoss     what he does about them
// Mahery stands on the left and looks right; whoever is in his way does the opposite.

type Look = Shot['look'];
type More = Partial<Omit<Shot, 'look' | 'cam'>>;

/** what the animal says in this slot, first line on `shot`, the rest on the same picture */
function lines(k: Kit, ch: RoadChapter | 'ch1', slot: RoadSlot, d: Direction[] = [{}]): Beat[] {
  const v = k.a.voice, words = ch === 'ch1' ? { in: v.beforeStage1, won: v.afterStage1, boss: v.beforeBoss, after: v.afterBoss }[slot] : ROAD_VOICES[k.a.id][ch][slot];
  return words.map((t, i) => k.mind(t, d[i] ?? {}));
}

/** the animal, close, with the place behind it */
const onMate = (k: Kit, look: Look, z = 1.15, o: More = {}): Shot => { const m = k.mate(0, { face: 1 }); return k.make(look, k.mateCam(m, z, 0.35), { look2: 0.4, cast: { mate: m }, ...o }); };
/** Mahery's face */
const onMe = (k: Kit, look: Look, h = 0.48, side = 0.3, o: More = {}): Shot => { const m = k.me(0); return shot(look, faceCam(m, h, side), { look2: 0.38, cast: { me: m }, ...o }); };
/** someone's face past his shoulder */
const overMe = (k: Kit, look: Look, f: ActorSpec, h = 0.66, o: More = {}): Shot => shot(look, faceCam(f, h, -0.42), { look2: 0.64, rack: true, cast: { foe: f, near: k.back(f.x - h * 0.98, { d: -0.42, face: 1, dim: 0.22, blur: 0.62 }) }, ...o });
/** a face on its own, filling the picture */
const onFoe = (look: Look, f: ActorSpec, h = 0.44, side = -0.3, o: More = {}): Shot => shot(look, faceCam(f, h, side), { look2: 0.62, cast: { foe: f }, ...o });
/** both of them, whole */
const both = (k: Kit, look: Look, f: ActorSpec, o: More & { h?: number; mate?: boolean } = {}): Shot => {
  const { h = 1.9, mate = true, ...rest } = o;
  return k.make(look, { x: 0, y: h * 0.44, h, w: 2.5 }, { cast: { me: k.back(-0.86, { face: 1, dim: 0.8 }), ...(mate ? { mate: k.mate(-1.5, { d: 0.5, dim: 0.8 }) } : {}), foe: f }, ...rest });
};
const who = (name: string, text: string, d: Direction = {}): Beat => say(name, text, { who: 'foe', ...d });
/** Mahery at a fire at night, his face lit from below */
const atFire = (k: Kit, look: Look, h = 0.48, o: More = {}): Shot => { const m = k.me(0); return shot(look, faceCam(m, h, 0.34), { look2: 0.36, fire: [{ x: h * 0.98, y: 0.94 - h * 0.74, d: -0.12 * h, s: h * 0.68, bare: true }], cast: { me: m }, ...o }); };
/** the animal, from the other side of the same fire */
const mateAtFire = (k: Kit, look: Look, z = 1.15, o: More = {}): Shot => {
  const m = k.mate(0, { face: -1 }), cam = k.mateCam(m, z, -0.36), [x, y] = eyesOf(m), h = cam.h;
  return k.make(look, cam, { look2: 0.62, fire: [{ x: x - h * 0.98, y: y - h * 0.98, d: -0.22 * h, s: h * 0.78, bare: true }], cast: { mate: m }, ...o });
};

// ------------------------------------------------------------------ one: the gulch

const SESSIK = 'Sessik the Coiled', snake: Clan = 'snake';
export const ch1 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(4200, {
      music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter One', title: 'The Shed Skin' },
      shot: k.make('gulch', { x: 0.2, y: 1.7, h: 4.8, w: 4.2 }, { via: 'black', viaMs: 1300, wind: 0.6, cast: { me: k.back(-0.35, { dim: 0.55, face: 1 }), mate: k.mate(0.45, { dim: 0.55, d: 0.3 }) }, plates: grass(0.1, 0.24), to: { x: 0.2, y: 1.4, h: 3.6, w: 3.4 }, ms: 8000 }),
    }),
    tell(`Seven years went by. The ${k.low} and I lived in the wild. I grew up, I got strong, and I did not forget.`, { shot: onMe(k, 'gulch', 0.62, 0.28, { wind: 0.8, to: faceCam(k.me(0), 0.46, 0.25), ms: 8000 }) }),
    tell('Then I started back, to kill Yorrun. There is only one road into his valley.', {
      shot: shot('roadDusk', { x: 0.3, y: 1.1, h: 3, w: 2.8 }, { via: 'dissolve', wind: 0.8, look2: 0.7, cast: { me: k.back(0, { face: 1, dim: 0.4 }) }, plates: grass(0.1), to: { x: 0.4, y: 1.2, h: 3.4, w: 3.1 }, ms: 8000 }),
    }),
    tell('The Broken Pack hold it. They were all banished once, like me. Now they rob and kill anyone who comes by. They have five leaders. I would have to get past all five.', {
      music: 'none', bed: { wind: 0.5, drone: 0.7 }, acts: [cue('drum', 600, 0.7)],
      shot: shot('title', { x: 0.2, y: 1.5, h: 4, w: 4.6 }, { via: 'dissolve', viaMs: 1200, hz: 0.8, wind: 0.9, cast: { r1: foe('snake', -1.5, { dim: 0.05, d: 0.3, glow: 0.5, glowColor: [1, 0.3, 0.15] }), r2: foe('spider', -0.75, { dim: 0.05, glow: 0.5, glowColor: [1, 0.3, 0.15] }), r3: foe('crocodile', 0.05, { dim: 0.05, d: 0.2, size: 1.08, glow: 0.5, glowColor: [1, 0.3, 0.15] }), r4: foe('vulture', 0.95, { dim: 0.05, d: 0.4, glow: 0.5, glowColor: [1, 0.3, 0.15] }), r5: foe('raven', 1.75, { dim: 0.05, d: 0.2, size: 1.1, glow: 0.5, glowColor: [1, 0.3, 0.15] }) }, plates: grass(0.02, 0.2), to: { x: 0.2, y: 1.25, h: 3, w: 4.2 }, ms: 11000 }),
    }),
    ...lines(k, 'ch1', 'in', [{ music: 'camp', shot: onMate(k, 'gulch') }]),
    hush(2600, {
      music: 'none', bed: { wind: 0.5, drone: 0.8 },
      shot: shot('gulchLow', { x: 0.1, y: 0.72, h: 1.9, w: 2.4 }, { look2: 0.55, cast: { foe: foeBody(snake, 0.62, { pose: 'down', dim: 0.85 }), near: k.back(-0.95, { d: -0.3, face: 1, dim: 0.25, blur: 0.4 }) }, plates: [{ id: 'rocks', x: 0.95, d: 0.35, h: 0.5 }, { id: 'rocks', x: -0.9, d: 0.8, h: 0.44, flip: true }, ...grass(0.2, 0.24)] }),
      acts: [{ do: 'pose', who: 'foe', pose: 'guard', ms: 1100, at: 500 }, { do: 'fx', fx: 'dust', x: 0.62, n: 8, at: 550 }, cue('sting', 600, 0.8)],
    }),
    who('Broken Pack Skulker', 'This is our road. Nobody walks it. Turn round.', { shot: overMe(k, 'gulchLow', foeSide(snake, 0, { face: -1, glow: 0.25, glowColor: [1, 0.25, 0.15] })) }),
    k.mah('A man up this road killed my father. I am going to him. Move.', { shot: onMe(k, 'gulchLow', 0.42) }),
    who('Broken Pack Skulker', 'Then you will die on it.', { hold: 2800, shot: onFoe('gulchLow', foe(snake, 0, { glow: 0.3, glowColor: [1, 0.25, 0.15] }), 0.34), acts: [{ do: 'glow', who: 'foe', v: 1, ms: 1200, at: 500 }, cue('riser', 500, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    ...lines(k, 'ch1', 'won', [{ music: 'camp', bed: { wind: 0.6 }, shot: onMate(k, 'gulch', 1.1, { via: 'black' }) }]),
    k.mah('Good. Let them tell the others that I am coming.', { shot: onMe(k, 'gulch', 0.46) }),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const side = foeSide(snake, 0, { size: 1.06, face: -1, glow: 0.2, glowColor: [1, 0.3, 0.12] });
    return [
      tell('Sessik. The first of the five leaders.', {
        music: 'none', bed: { wind: 0.4, drone: 0.7 }, hold: 4200,
        shot: shot('hollow', { x: 0.3, y: 0.9, h: 2.6, w: 2.8 }, { via: 'black', viaMs: 1000, cast: { foe: foeBody(snake, 0.7, { pose: 'kneel', size: 1.1, d: 0.6, dim: 0.75 }), near: k.back(-0.7, { d: -0.5, face: 1, dim: 0.16, blur: 0.5 }) }, plates: [{ id: 'rocks', x: 0.9, d: 1.1, h: 0.7 }, { id: 'skins', x: 1.7, d: 0.3, h: 1.9, y: 0.4, sway: -0.8 }], to: { x: 0.45, y: 0.8, h: 2, w: 2.3 }, ms: 9000 }),
      }),
      who(SESSIK, 'My clan banished me eleven winters ago. I wanted revenge too, boy. Nobody ever makes it back.', { shot: onFoe('hollow', side, 0.5, -0.35, { to: faceCam(side, 0.34, -0.3), ms: 8000 }) }),
      ...lines(k, 'ch1', 'boss', [{ shot: onMate(k, 'hollow', 1.05) }]),
      k.mah('I will.', { hold: 2400, shot: onMe(k, 'hollow', 0.3, 0.05, { to: faceCam(k.me(0), 0.2, 0), ms: 2600 }), acts: [{ do: 'glow', who: 'me', v: 0.7, ms: 900, at: 400 }, cue('drum', 300, 0.9), cue('riser', 500, 0.6)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const s = foeSide(snake, 0, { size: 1.06, face: -1, bow: 14, y: -0.4 });
    return [
      hush(2300, { music: 'none', bed: { wind: 0.7 }, shot: shot('hollow', { x: 0.1, y: 0.6, h: 1.8, w: 2.2 }, { via: 'white', viaMs: 700, cast: { foe: foeBody(snake, 0.55, { size: 1.1, pose: 'reel' }), me: k.back(-0.62, { face: 1, dim: 0.8 }) }, plates: grass(0.16, 0.22) }), acts: [{ do: 'pose', who: 'foe', pose: 'kneel', ms: 800, at: 350 }, { do: 'fx', fx: 'dust', x: 0.55, n: 10, at: 900 }, cue('fall', 850, 0.9)] }),
      who(SESSIK, 'Go on. Finish me.', { hold: 2600, shot: overMe(k, 'hollow', s, 0.62) }),
      k.mah('No. You did not kill my father. Yorrun did.', { shot: onMe(k, 'hollow', 0.42) }),
      who(SESSIK, 'Your father let a man live, and it got him killed. You are just like him.', { shot: onFoe('hollow', { ...s, bow: 4 }, 0.36) }),
      ...lines(k, 'ch1', 'after', [{ shot: onMate(k, 'gulch', 1.1), music: 'camp' }]),
    ];
  },
};

// ------------------------------------------------------------------ two: the wood

const VETHRA = 'Vethra the Weaver', spider: Clan = 'spider', webs = [pin('web', 1.05, [0.6, -0.26], { dim: 0.9, blur: 0.2, alpha: 0.55 }), pin('web', 0.9, [-0.12, -0.3], { dim: 0.9, blur: 0.4, alpha: 0.45, flip: true })];
export const ch2 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(4600, {
      music: 'camp', bed: { fire: 0.6, night: 0.6 }, card: { over: 'Chapter Two', title: 'What the Spider Keeps' },
      shot: k.make('gulchNight', { x: 0.05, y: 1.3, h: 3.6, w: 3.2 }, { via: 'black', viaMs: 1600, hz: 0.62, fire: [{ x: 0, s: 0.42 }], cast: { me: k.meBody(-0.72, { pose: 'kneel' }), mate: k.mate(0.62 + k.tall * 0.24, { face: -1, d: 0.25 }) }, plates: grass(0.04, 0.22, 0.6), to: { x: 0.05, y: 1, h: 2.6, w: 2.5 }, ms: 9000 }),
    }),
    k.mah('I keep trying to remember my father’s voice. It is getting harder.', { music: 'none', shot: atFire(k, 'gulchNight', 0.5, { to: faceCam(k.me(0), 0.38, 0.3), ms: 8000 }) }),
    k.mind(FIRE_VOICES[k.a.id].voice, { shot: mateAtFire(k, 'gulchNight') }),
    tell('I do remember the last thing he said to me. They let him turn round, and he looked at me.', {
      bed: { fire: 0.7, drone: 0.6 }, shot: sentence(faceCam(father(0), 0.6, 0.1), { via: 'dissolve', viaMs: 1300, memory: 0.6, fire: [{ x: 0.7, d: -0.35, s: 0.7 }], cast: { father: father(0), ...clan(3, -1.4, 1.5, { d: 1.7, dim: 0.3 }) }, to: faceCam(father(0), 0.44, 0.05), ms: 8000 }),
    }),
    say('Orren', 'Do not hate them for this, Mahery.', { who: 'father', hold: 4000, shot: sentence(faceCam(father(0), 0.32, 0), { memory: 0.6, fire: [{ x: 0.7, d: -0.35, s: 0.7 }], cast: { father: father(0, { bow: 3 }) }, to: faceCam(father(0), 0.27, 0), ms: 4500 }), acts: [cue('grief', 300, 0.8)] }),
    tell('I hated them anyway.', { hold: 3600, bed: { fire: 0.5, night: 0.5, heart: 0.7 }, shot: atFire(k, 'gulchNight', 0.3, { via: 'dissolve', viaMs: 700, to: faceCam(k.me(0), 0.2, 0.1), ms: 3800 }), acts: [{ do: 'glow', who: 'me', v: 0.8, ms: 1500, at: 900 }, cue('drum', 900, 0.8)] }),
    tell('In the morning we came to a wood with web in every tree.', { bed: { wood: 0.9 }, acts: [cue('silk', 700, 1)], shot: k.make('webWood', { x: 0, y: 1.6, h: 4.6, w: 3.8 }, { via: 'dissolve', viaMs: 1500, cast: { me: k.back(-0.3, { face: 1, dim: 0.4 }), mate: k.mate(0.5, { dim: 0.4, d: 0.3 }) }, plates: webs, to: { x: 0, y: 1.3, h: 3.4, w: 3 }, ms: 8000 }) }),
    ...lines(k, 'ch2', 'in', [{ shot: onMate(k, 'webWood') }, { shot: onMate(k, 'webWood', 0.95) }]),
    who('Broken Pack Weaver', 'You beat Sessik. You will not beat us. Nobody has ever walked out of this wood.', { bed: { wood: 0.7, drone: 0.7 }, shot: overMe(k, 'webWood', foe(spider, 0, { glow: 0.3, glowColor: [1, 0.18, 0.14] }), 0.7, { plates: webs, to: faceCam(foe(spider, 0), 0.5, -0.35), ms: 6000 }), acts: [cue('sting', 0, 0.6), { do: 'glow', who: 'foe', v: 1, ms: 1600, at: 2600 }, cue('riser', 2900, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('There was an old coat tied up in the web, with nobody in it. Somebody had kept it for years.', { music: 'none', bed: { wood: 0.8, drone: 0.4 }, hold: 5200, shot: shot('webWood', { x: 0, y: 0.62, h: 1.7, w: 2 }, { via: 'black', look2: 0.5, cast: { coat: { art: 'plate-coat', x: 0.28, y: 1.9, size: 0.78, lean: 0.12 }, near: k.back(-0.6, { d: -0.35, face: 1, dim: 0.35, blur: 0.4 }) }, plates: [pin('web', 0.7, [0.74, -0.2], { dim: 0.9, blur: 0.3, alpha: 0.5 })] }), acts: [{ do: 'move', who: 'coat', y: -0.1, ms: 620, at: 700 }, { do: 'bow', who: 'coat', v: 11, ms: 700, at: 700 }, cue('silk', 600, 1.3), cue('fall', 1250, 0.5), { do: 'fx', fx: 'ash', x: 0.28, y: 0.3, n: 16, at: 1250 }] }),
    ...lines(k, 'ch2', 'won', [{ music: 'camp', shot: onMate(k, 'webWood', 1.05) }]),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(spider, 0, { size: 1.04, glow: 0.25, glowColor: [1, 0.2, 0.16] }), side = foeSide(spider, 0, { size: 1.04, face: -1 });
    return [
      tell('Vethra. The second leader.', { music: 'none', bed: { wood: 0.5, drone: 0.8 }, hold: 4000, shot: shot('webHollow', { x: 0.2, y: 1.2, h: 3.4, w: 3 }, { via: 'black', viaMs: 1200, cast: { foe: { ...s, x: 0.5, d: 1.2, dim: 0.4 }, near: k.back(-0.75, { d: -0.5, face: 1, dim: 0.12, blur: 0.5 }) }, plates: [{ id: 'web', x: 0.5, y: 0.4, d: 1.6, h: 3 }, ...webs], to: { x: 0.35, y: 1, h: 2.4, w: 2.4 }, ms: 9000 }), acts: [cue('silk', 800, 1)] }),
      who(VETHRA, 'When they banished me, I waited two years for someone to come and take me home. Nobody came. So now nobody leaves me.', { shot: onFoe('webHollow', side, 0.52, -0.35, { to: faceCam(side, 0.36, -0.3), ms: 9000 }) }),
      ...lines(k, 'ch2', 'boss', [{ shot: onMate(k, 'webHollow', 1.05) }]),
      k.mah('I am leaving. You can move, or I can move you.', { hold: 3800, shot: onMe(k, 'webHollow', 0.36, 0.1, { to: faceCam(k.me(0), 0.26, 0.05), ms: 4000 }), acts: [{ do: 'glow', who: 'me', v: 0.7, ms: 900, at: 1500 }, cue('drum', 1500, 0.9), cue('riser', 1700, 0.7)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const s = foeSide(spider, 0, { size: 1.04, face: -1, bow: 10, y: -0.42 });
    return [
      who(VETHRA, 'Finish it, then. I would.', { hold: 3000, music: 'none', bed: { wood: 0.6 }, shot: overMe(k, 'webHollow', s, 0.62, { via: 'white', viaMs: 700 }), acts: [cue('fall', 0, 0.6)] }),
      k.mah('I did not come here for you.', { hold: 3000, shot: onMe(k, 'webHollow', 0.42) }),
      tell('Before we went, we tore his webs down. It took all day. He had not seen the sun in years.', { music: 'camp', bed: { wood: 0.5, wind: 0.3 }, hold: 6000, acts: [{ do: 'flash', v: 0.6, color: [1, 0.96, 0.78] }, cue('hope', 200, 1)], shot: k.make('webLight', { x: 0, y: 1.5, h: 3.8, w: 3.2 }, { via: 'white', viaMs: 1600, cast: { me: k.back(-0.35, { face: 1, dim: 0.7 }), mate: k.mate(0.55, { d: 0.35, dim: 0.8 }) }, plates: [pin('web', 0.6, [0.78, -0.3], { dim: 1, alpha: 0.5, blur: 0.2, sway: 1 })], to: { x: 0, y: 1.2, h: 2.8, w: 2.6 }, ms: 9000 }) }),
      ...lines(k, 'ch2', 'after', [{ shot: onMate(k, 'webLight', 1.1) }]),
      who(VETHRA, 'Leave it open.', { hold: 3400, shot: onFoe('webLight', foe(spider, 0, { size: 1.04, bow: -10 }), 0.36, -0.1) }),
    ];
  },
};

// ------------------------------------------------------------------ three: the river

const DREVIK = 'Drevik the Drowned', croc: Clan = 'crocodile', reeds = [pin('reeds', 0.8, [-0.06, 0.32], { dim: 0.25, blur: 0.35, sway: 0.8 }), pin('reeds', 0.66, [0.8, 0.46], { dim: 0.2, blur: 0.5, sway: 0.8, flip: true })];
export const ch3 = {
  beforeStage1: (k: Kit): Beat[] => {
    const chief = yorrun(0);
    return [
      hush(4600, { music: 'camp', bed: { river: 0.9 }, card: { over: 'Chapter Three', title: 'The River’s Share' }, shot: k.make('river', { x: 0, y: 1.9, h: 5.4, w: 4.2 }, { via: 'black', viaMs: 1400, cast: { me: k.back(-0.35, { face: 1, dim: 0.5 }), mate: k.mate(0.5, { dim: 0.5, d: 0.3 }) }, plates: reeds, to: { x: 0, y: 1.5, h: 4, w: 3.4 }, ms: 8000 }) }),
      tell('Yorrun taught me to swim in a river like this one.', { hold: 4600, shot: onMe(k, 'river', 0.6, 0.28, { to: faceCam(k.me(0), 0.46, 0.22), ms: 6000 }) }),
      tell('He was my father’s best friend. They fought side by side for twenty years. I used to call him uncle.', {
        music: 'none', bed: { fire: 0.7, river: 0.3 }, acts: [cue('hope', 300, 0.6)],
        shot: sentence({ x: 0, y: 1, h: 2, w: 2.3 }, { via: 'dissolve', viaMs: 1500, memory: 0.85, fire: [{ x: 0, d: 0.4, s: 0.85 }], cast: { chief: { ...chief, x: 0.5, age: 0.4, mark: [0, 0, 0, 0] }, father: father(-0.45), ...clan(5, -2, 2, { d: 1.9, dim: 0.35 }) }, to: { x: 0.02, y: 1.05, h: 1.5, w: 1.8 }, ms: 10000 }),
      }),
      tell('And when my father broke the law, Yorrun killed him before the fire had burned down.', {
        bed: { fire: 0.6, drone: 0.9 }, acts: [{ do: 'glow', who: 'chief', v: 0.8, ms: 2500, at: 2600 }, cue('sting', 2800, 0.8)],
        shot: sentence(faceCam(chief, 0.5, 0), { memory: 0.5, cast: { chief }, to: faceCam(chief, 0.22, 0), ms: 7500, ease: 'in' }),
      }),
      k.mah('His best friend. That is the part I cannot forgive.', { hold: 4800, bed: { river: 0.9 }, shot: onMe(k, 'river', 0.36, 0.15, { via: 'dissolve', viaMs: 900 }) }),
      ...lines(k, 'ch3', 'in', [{ shot: onMate(k, 'river') }]),
      hush(3000, { bed: { river: 0.4, drone: 0.9 }, shot: shot('riverDeep', { x: 0.1, y: 0.62, h: 1.7, w: 2 }, { look2: 0.5, pool: 3.4, cast: { foe: foeBody(croc, 0.45, { y: -1.15, d: 0.2 }), foe2: foeBody(croc, 1.05, { y: -1.2, d: 0.8, size: 0.95 }) }, plates: reeds }), acts: [{ do: 'move', who: 'foe', y: -0.32, ms: 1300, at: 700 }, { do: 'fx', fx: 'splash', x: 0.45, y: 0, n: 26, at: 850 }, cue('splash', 700, 1), { do: 'move', who: 'foe2', y: -0.3, ms: 1300, at: 1100 }, { do: 'fx', fx: 'splash', x: 0.95, y: 0, n: 18, at: 1250 }, cue('sting', 900, 0.8)] }),
      who('Broken Pack Snapper', 'Everyone who crosses this river belongs to Drevik.', { shot: overMe(k, 'riverDeep', foeSide(croc, 0, { face: -1, glow: 0.3, glowColor: [1, 0.2, 0.1] }), 0.7) }),
      k.mah('Then he can come and take me.', { hold: 3000, shot: onMe(k, 'riverDeep', 0.4), acts: [cue('riser', 700, 0.7), cue('drum', 900, 0.8)] }),
    ];
  },
  afterStage1: (k: Kit): Beat[] => [
    tell('There were boots all along the bottom. Everyone who had tried to cross before us.', { hold: 5200, music: 'none', bed: { river: 0.35, drone: 0.7 }, acts: [cue('grief', 900, 0.6)], shot: shot('riverbed', { x: -0.2, y: 0.5, h: 1.5, w: 1.8 }, { via: 'black', viaMs: 1000, hz: 0.3, look2: 0.5, soft: 0.4, plates: [
      { id: 'boot', x: -0.55, d: 0, h: 0.3, turn: -7, sway: 0.2 }, { id: 'boot', x: 0.3, d: 0.5, h: 0.3, flip: true, turn: 12 }, { id: 'boot', x: 0.85, d: 0.1, h: 0.3, turn: 74, y: -0.08 }, { id: 'boot', x: -1.3, d: 0.9, h: 0.3, flip: true }, { id: 'boot', x: 0, d: 1.6, h: 0.3 }, { id: 'boot', x: 1.5, d: 1.5, h: 0.3, turn: -20 }, { id: 'boot', x: -0.8, d: 2.4, h: 0.3, flip: true }, { id: 'boot', x: 0.9, d: 2.8, h: 0.3 },
      pin('boot', 0.42, [-0.1, 0.72], { blur: 0.6, dim: 0.35, flip: true, turn: 14 }), pin('reeds', 0.8, [0.82, 0.34], { dim: 0.12, blur: 0.5, sway: 1.6 }) ], to: { x: 0.25, y: 0.42, h: 1.2, w: 1.5 }, ms: 8000 }) }),
    ...lines(k, 'ch3', 'won', [{ music: 'camp', bed: { river: 0.8 }, shot: onMate(k, 'river', 1.05) }]),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(croc, 0, { size: 1.12, y: -0.4, glow: 0.25, glowColor: [1, 0.24, 0.1] }), side = foeSide(croc, 0, { size: 1.12, y: -0.4, face: -1 });
    return [
      tell('Drevik. The third leader.', { music: 'none', bed: { river: 0.4, drone: 0.8 }, hold: 4400, shot: shot('riverDeep', { x: 0.1, y: 0.8, h: 2.2, w: 2.4 }, { via: 'black', viaMs: 1200, cast: { foe: { ...s, x: 0.5, y: -0.86, d: 0.7, dim: 0.12, glow: 0.7 }, near: k.back(-0.7, { d: -0.45, y: -0.12, face: 1, dim: 0.14, blur: 0.5 }) }, pool: 4, plates: [{ id: 'deadtree', x: 1.4, d: 1.3, h: 2.6, dim: 0.5 }, { id: 'deadtree', x: -1.2, d: 1.9, h: 2.8, dim: 0.5, flip: true }, ...reeds], to: { x: 0.3, y: 0.66, h: 1.6, w: 1.9 }, ms: 8000 }), acts: [cue('beat', 1600, 0.5), cue('beat', 2900, 0.6)] }),
      who(DREVIK, 'My own brothers tied a stone to my leg and threw me in here. I did not die. Now I drown whoever comes after me.', { shot: onFoe('riverDeep', side, 0.6, -0.4, { to: faceCam(side, 0.42, -0.35), ms: 9000 }), acts: [cue('splash', 0, 0.5)] }),
      ...lines(k, 'ch3', 'boss', [{ shot: onMate(k, 'riverDeep', 1.05) }]),
      k.mah('Not me. I have somewhere to be.', { hold: 3200, shot: onMe(k, 'riverDeep', 0.36, 0.1, { to: faceCam(k.me(0), 0.26, 0.05), ms: 3400 }), acts: [{ do: 'glow', who: 'me', v: 0.7, ms: 900, at: 1100 }, cue('drum', 1000, 0.9), cue('riser', 1200, 0.7)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const side = foeSide(croc, 0, { size: 1.12, y: -0.42, face: -1, bow: 12 });
    return [
      tell('He stopped fighting, and he let himself sink. I could have walked away.', { music: 'none', bed: { river: 0.6 }, hold: 5000, shot: shot('riverDeep', { x: 0.1, y: 0.62, h: 1.8, w: 2.1 }, { via: 'white', viaMs: 700, cast: { foe: foeBody(croc, 0.5, { y: -0.35, size: 1.12, pose: 'reel' }), me: k.back(-0.7, { face: 1, y: -0.1, dim: 0.7 }) }, pool: 3.4, plates: reeds }), acts: [{ do: 'move', who: 'foe', y: -0.92, ms: 3600, at: 900 }, { do: 'fx', fx: 'splash', x: 0.5, y: 0, n: 10, at: 1300 }] }),
      hush(2500, { bed: { river: 1 }, shot: shot('riverDeep', { x: 0, y: 0.7, h: 2.3, w: 2.4 }, { pool: 3.4, cast: { me: k.meBody(-0.75, { y: -0.1 }) }, plates: reeds }), acts: [{ do: 'move', who: 'me', x: 0.25, y: -0.45, ms: 950, at: 250 }, { do: 'fx', fx: 'splash', x: 0.15, y: 0, n: 40, at: 950 }, cue('splash', 850, 1.4), { do: 'shake', v: 0.35, at: 950 }, { do: 'fade', v: 1, ms: 800, at: 1600 }] }),
      who(DREVIK, 'Why did you pull me out?', { hold: 3200, music: 'camp', bed: { river: 0.6 }, shot: onFoe('farBank', { ...side, bow: 0 }, 0.5, -0.3, { via: 'black', viaMs: 900 }) }),
      k.mah('I have watched one man die for nothing. I will not watch another.', { shot: onMe(k, 'farBank', 0.44) }),
      ...lines(k, 'ch3', 'after', [{ shot: onMate(k, 'farBank', 1.1) }]),
    ];
  },
};

// ------------------------------------------------------------------ four: the ice

const SKARROW = 'Skarrow the Unburied', vult: Clan = 'vulture';
export const ch4 = {
  beforeStage1: (k: Kit): Beat[] => {
    const r = rill(0), onRill = (h: number, o: More = {}): Shot => shot('iceNightFire', faceCam(r, h, -0.32), { look2: 0.6, snow: 0.25, fire: [{ x: -h * 0.98, y: 0.94 - h * 0.76, d: -0.12 * h, s: h * 0.62, bare: true }], cast: { foe: r }, ...o });
    return [
      hush(4600, { music: 'camp', bed: { storm: 0.7, wind: 0.5 }, card: { over: 'Chapter Four', title: 'White Ground' }, shot: k.make('ice', { x: 0, y: 2.1, h: 6, w: 4.6 }, { via: 'white', viaMs: 1700, snow: 0.8, wind: 1.4, cast: { me: k.back(-0.35, { face: 1, dim: 0.5 }), mate: k.mate(0.5, { dim: 0.5, d: 0.3 }) }, to: { x: 0.1, y: 1.6, h: 4.2, w: 3.6 }, ms: 9000 }) }),
      tell('After the river there was only ice. Three weeks of it, and we had food for one.', { shot: onMe(k, 'ice', 0.6, 0.28, { snow: 0.6, wind: 1.2, to: faceCam(k.me(0), 0.46, 0.25), ms: 7000 }) }),
      tell('Then we met a man called Rill, out there all alone.', { hold: 4400, shot: shot('ice', { x: 0.2, y: 0.9, h: 2.4, w: 2.6 }, { snow: 0.5, cast: { foe: { ...r, x: 0.62, d: 0.5 }, near: k.back(-0.7, { d: -0.4, face: 1, dim: 0.35, blur: 0.4 }) } }) }),
      say('Rill', 'You want Yorrun’s valley? I know a quick way. Ten days. I’ll take you, if you’ll share your food.', { who: 'foe', shot: onFoe('ice', r, 0.5, -0.25, { snow: 0.4 }) }),
      ...lines(k, 'ch4', 'in', [{ shot: onMate(k, 'ice', 1.1, { snow: 0.4 }) }]),
      tell(`The ${k.low} did not trust him. I did not listen. All I heard was “ten days.”`, { shot: k.make('ice', { x: 0.1, y: 1.15, h: 3, w: 3 }, { via: 'dissolve', snow: 0.6, wind: 1, cast: { me: k.back(-0.45, { face: 1, dim: 0.8 }), foe: { ...rill(0.3), art: 'rill-side', face: 1 }, mate: k.mate(-1.3, { d: 0.5, dim: 0.85 }) } }) }),
      say('Rill', 'What did he do to you, this Yorrun?', { who: 'foe', music: 'none', bed: { fire: 0.6, wind: 0.35 }, shot: onRill(0.5, { via: 'black', viaMs: 1200 }) }),
      k.mah('My father let an enemy live, and Yorrun killed him for it. He made me watch.', { shot: atFire(k, 'iceNightFire', 0.44, { snow: 0.25, to: faceCam(k.me(0), 0.32, 0.28), ms: 7000 }) }),
      say('Rill', '...I’m sorry. I mean that.', { who: 'foe', hold: 4000, shot: onRill(0.36), acts: [{ do: 'bow', who: 'foe', v: 11, ms: 1600, at: 1400 }] }),
      tell('I gave him half of my food. I thought that I had made a friend.', { hold: 5200, shot: k.make('iceNightFire', { x: 0.1, y: 1.15, h: 3.2, w: 3.2 }, { hz: 0.5, snow: 0.3, fire: [{ x: 0, s: 0.42 }], cast: { me: k.meBody(-0.75, { pose: 'kneel' }), foe: { art: 'rill-side', x: 0.72, face: -1, d: 0.1 }, mate: k.mate(-1.35 - k.tall * 0.2, { d: 0.5, dim: 0.8 }) }, to: { x: 0.1, y: 1, h: 2.6, w: 2.8 }, ms: 7000 }) }),
      hush(2600, { bed: { storm: 0.6, crows: 1, drone: 0.7 }, shot: shot('ice', { x: 0, y: 4.2, h: 5, w: 4 }, { via: 'dissolve', viaMs: 800, hz: 0.88, snow: 0.4, cast: { a: { art: 'plate-soar', x: -1.5, y: 4.3, d: 1.6, size: 0.62, bow: -9, lean: 0.05 }, b: { art: 'plate-soar', x: 1.3, y: 5.5, d: 3.6, size: 0.6, bow: 12, lean: 0.06, face: -1 }, c: { art: 'plate-soar', x: 2.6, y: 4.6, d: 5.5, size: 0.6, bow: 7, lean: 0.05, face: -1 } }, to: { x: 0.1, y: 4, h: 4.4, w: 3.6 }, ms: 3000 }), acts: [{ do: 'move', who: 'a', x: 0.9, y: 4.05, ms: 5200 }, { do: 'bow', who: 'a', v: 10, ms: 5200 }, { do: 'move', who: 'b', x: -1.1, y: 5, ms: 5200 }, { do: 'bow', who: 'b', v: -6, ms: 5200 }, { do: 'move', who: 'c', x: 1, y: 4.9, ms: 5200 }, cue('sting', 700, 0.8), cue('wings', 1400, 0.8)] }),
    ];
  },
  afterStage1: (k: Kit): Beat[] => [
    k.mah('They never touched you, Rill. They flew right past you.', { music: 'camp', bed: { storm: 0.5, wind: 0.4 }, shot: onMe(k, 'ice', 0.42, 0.3, { via: 'black', snow: 0.4 }) }),
    say('Rill', '...Lucky me.', { who: 'foe', hold: 3000, shot: onFoe('ice', rill(0), 0.4, -0.2, { snow: 0.4 }), acts: [{ do: 'bow', who: 'foe', v: 12, ms: 900, at: 900 }] }),
    ...lines(k, 'ch4', 'won', [{ shot: onMate(k, 'ice', 1.05, { snow: 0.4 }) }]),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const r = rill(0), s = foe(vult, 0, { size: 1.1, glow: 0.3, glowColor: [1, 0.22, 0.12] });
    return [
      say('Rill', 'This is as far as I go. The Broken Pack paid me to bring you here. I’m sorry.', { who: 'foe', music: 'none', bed: { storm: 0.9 }, shot: onFoe('iceStorm', r, 0.5, 0.2, { via: 'white', viaMs: 900, snow: 0.9, wind: 1.6 }), acts: [{ do: 'bow', who: 'foe', v: 8, ms: 1500, at: 3200 }] }),
      k.mah('I gave you half my food.', { hold: 3000, shot: onMe(k, 'iceStorm', 0.4, -0.2, { snow: 0.9, wind: 1.6 }) }),
      hush(3400, { shot: shot('iceStorm', { x: -0.1, y: 1.15, h: 3.2, w: 2.8 }, { snow: 1.1, wind: 1.6, cast: { near: k.back(0.75, { d: -0.4, face: -1, dim: 0.2, blur: 0.4 }), foe: { art: 'rill-side', x: -0.4, d: 0.6, face: -1 } } }), acts: [{ do: 'move', who: 'foe', x: -1.7, d: 5.5, ms: 3600, walk: true }, { do: 'alpha', who: 'foe', v: 0, ms: 1400, at: 2100 }, cue('steps', 100, 0.8), cue('grief', 700, 0.9)] }),
      who(SKARROW, 'Tired. Hungry. Nobody coming to help. That is how I like them.', { bed: { storm: 0.8, drone: 0.8, crows: 0.7 }, shot: shot('iceStorm', { x: 0.25, y: 1, h: 2.3, w: 2.4 }, { snow: 0.9, wind: 1.4, cast: { foe: { ...s, x: 0.6, y: 1.5, dim: 0.55 }, near: k.back(-0.62, { d: -0.45, face: 1, dim: 0.2, blur: 0.5 }) } }), acts: [{ do: 'move', who: 'foe', y: 0, ms: 700 }, cue('wings', 0, 1.2), cue('boom', 650, 0.7), { do: 'shake', v: 0.6, at: 680 }, { do: 'fx', fx: 'dust', x: 0.6, n: 16, at: 680 }, { do: 'fx', fx: 'feathers', x: 0.6, y: 0.9, n: 14, at: 680, color: [0.12, 0.08, 0.07] }] }),
      ...lines(k, 'ch4', 'boss', [{ shot: onMate(k, 'iceStorm', 1.05, { snow: 0.8 }) }]),
      k.mah('Then come and try.', { hold: 2600, shot: onMe(k, 'iceStorm', 0.26, 0.05, { snow: 0.9, wind: 1.6, to: faceCam(k.me(0), 0.19, 0), ms: 2800 }), acts: [{ do: 'glow', who: 'me', v: 0.9, ms: 900, at: 700 }, cue('drum', 300, 1), cue('riser', 700, 0.7)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => [
    tell('I had him beaten, and I did not stop.', { hold: 4200, music: 'none', bed: { storm: 0.5, heart: 1, drone: 0.9 }, shot: shot('iceNight', { x: 0.1, y: 0.62, h: 1.6, w: 1.9 }, { via: 'white', viaMs: 600, snow: 0.7, desat: 0.35, hand: 2, cast: { me: k.meBody(-0.28, { lean: 0.06, glow: 0.6 }), foe: foeBody(vult, 0.42, { pose: 'kneel', size: 1.06 }) }, to: { x: 0.08, y: 0.68, h: 1.15, w: 1.4 }, ms: 5000 }), acts: [{ do: 'clip', who: 'me', clip: 'strike', at: 300 }, cue('fall', 620, 0.9), { do: 'shake', v: 0.6, at: 640 }] }),
    tell('He was not Yorrun. He was not even Rill. But I was so angry that I wanted to kill somebody, and he was there.', { hold: 6800, shot: onMe(k, 'iceNight', 0.3, 0.05, { snow: 0.6, desat: 0.35, hand: 2.2, cast: { me: k.me(0, { bow: 8, glow: 0.5 }) }, to: faceCam(k.me(0, { bow: 8 }), 0.15, 0, -0.005), ms: 7000, ease: 'in' }), acts: [{ do: 'glow', who: 'me', v: 1.3, ms: 4500, at: 1000 }, cue('riser', 4000, 0.7)] }),
    ...lines(k, 'ch4', 'after', [{ bed: { wind: 0.3 }, shot: onMate(k, 'iceNight', 0.86, { snow: 0.3, via: 'cut' }), acts: [k.call(0, 1.3), { do: 'glow', who: 'mate', v: 0.8, ms: 600 }] }]),
    tell('I let him go. That was the first time I was afraid of what I was turning into.', { hold: 6200, bed: { wind: 0.5 }, music: 'camp', shot: onMe(k, 'iceNight', 0.3, 0.05, { snow: 0.4, cast: { me: k.me(0, { bow: 8, glow: 1.2 }) }, to: faceCam(k.me(0), 0.46, 0.15), ms: 6000 }), acts: [{ do: 'glow', who: 'me', v: 0, ms: 1700, at: 500 }, { do: 'bow', who: 'me', v: 0, ms: 2200, at: 900 }, cue('breath', 700, 1.4)] }),
  ],
};

// ------------------------------------------------------------------ five: the black canopy

const CORVATH = 'Corvath the Unbound', raven: Clan = 'raven', trunks = [pin('trunk', 1.6, [-0.05, -0.25], { dim: 0.05, blur: 0.5 }), pin('trunk', 1.5, [0.9, -0.2], { dim: 0.05, blur: 0.6, flip: true })];
/** ravens in the branches, all round the fire: only their eyes */
const WATCHERS: Record<string, ActorSpec> = Object.fromEntries([[-2.3, 2, 0.5], [-1.8, 1.7, 1.15], [-1.3, 2.7, 1.8], [-0.75, 2.2, 0.85], [-0.2, 3, 1.6], [0.35, 2.4, 1.15], [0.95, 2.8, 2], [1.4, 1.9, 0.75], [1.9, 2.3, 1.5], [2.5, 2, 0.95]].map(([x, d, y], i) => [`w${i}`, { art: 'enemy-raven-front', x, d, y, dim: -1, glow: 1.3 + (i % 3) * 0.5, glowColor: [1, 0.2, 0.16], size: 1.15 }]));
export const ch5 = {
  beforeStage1: (k: Kit): Beat[] => {
    const s = foeSide(raven, 0, { face: -1, glow: 0.35, glowColor: [1, 0.24, 0.2] });
    return [
      hush(4600, { music: 'none', bed: { crows: 1, wood: 0.8, drone: 0.4 }, card: { over: 'Chapter Five', title: 'The Black Canopy' }, shot: k.make('blackWood', { x: 0, y: 2, h: 5.4, w: 4.2 }, { via: 'black', viaMs: 1500, cast: { me: k.back(-0.35, { face: 1, dim: 0.35 }), mate: k.mate(0.45, { dim: 0.35, d: 0.3 }) }, plates: trunks, to: { x: 0, y: 1.5, h: 3.8, w: 3.2 }, ms: 8000 }), acts: [cue('wings', 2400, 0.7)] }),
      tell('One more wood, and then Yorrun’s valley. The leader of the whole Broken Pack lives here. His name is Corvath.', { shot: onMe(k, 'blackWood', 0.7, 0.25, { plates: trunks, to: faceCam(k.me(0), 0.5, 0.2), ms: 7000 }), acts: [cue('whisper', 300, 1.2), cue('wings', 2300, 0.8)] }),
      ...lines(k, 'ch5', 'in', [{ shot: onMate(k, 'blackWood', 1.1) }]),
      say('Broken Pack Talon', 'You are Orren’s son. Corvath has been waiting for you.', { who: 'foe', shot: overMe(k, 'blackWood', s, 0.66), acts: [cue('sting', 0, 0.7), { do: 'fx', fx: 'feathers', x: 0.1, y: 1.1, n: 9 }] }),
      k.mah('How does he know my father’s name?', { hold: 3000, shot: onMe(k, 'blackWood', 0.42) }),
      say('Broken Pack Talon', 'Your father had a spear at his throat once. In the rain. He let him live.', { who: 'foe', shot: onFoe('blackWood', foe(raven, 0, { glow: 0.4, glowColor: [1, 0.24, 0.2] }), 0.34), acts: [{ do: 'glow', who: 'foe', v: 1.2, ms: 1500, at: 1300 }, cue('riser', 2200, 0.8)] }),
      hush(3400, { bed: { rain: 1 }, shot: shot('clanRain', { x: 0.25, y: 0.7, h: 1.7, w: 1.9 }, { via: 'white', viaMs: 500, memory: 0.7, rain: 1, cast: { man: spared(0.5, { dim: 0.75 }), father: father(-0.35, { d: -0.35, dim: 0.12, blur: 0.4 }) }, to: { x: 0.45, y: 0.62, h: 1, w: 1.2 }, ms: 3400 }), acts: [{ do: 'flash', v: 0.8 }, cue('thunder', 0, 1), { do: 'flash', v: 0.9, at: 2100 }, cue('thunder', 2100, 0.7)] }),
      k.mah('It’s him. He is the man my father died for.', { hold: 4200, bed: { wood: 0.7, drone: 0.7, heart: 0.8 }, shot: onMe(k, 'blackWood', 0.3, 0.05, { to: faceCam(k.me(0), 0.2, 0), ms: 4400 }), acts: [cue('drum', 1200, 0.9)] }),
      tell('I did not sleep that night. My father had been dead for seven years. That man had been alive for all of them.', { bed: { fire: 0.6, wood: 0.6, crows: 0.25 }, hold: 6600, shot: k.make('blackFire', { x: 0, y: 1.35, h: 3.6, w: 3.2 }, { via: 'black', viaMs: 1400, hz: 0.5, fire: [{ x: 0, s: 0.5 }], cast: { ...WATCHERS, me: k.meBody(-0.72, { pose: 'kneel' }), mate: k.mate(0.62 + k.tall * 0.24, { face: -1, d: 0.25 }) }, to: { x: 0, y: 1.05, h: 2.7, w: 2.6 }, ms: 9000 }) }),
      k.mah('Two of them to pay back now. And if there is nothing left, after Yorrun?', { shot: atFire(k, 'blackFire', 0.4) }),
      k.mind(FIRE_VOICES[k.a.id].after, { shot: mateAtFire(k, 'blackFire', 0.95) }),
    ];
  },
  afterStage1: (k: Kit): Beat[] => [
    k.mah('Corvath is at the top of this wood. He is going to pay for my father too.', { music: 'none', bed: { wood: 0.8, crows: 0.4 }, shot: onMe(k, 'blackWood', 0.44, 0.3, { via: 'black' }) }),
    ...lines(k, 'ch5', 'won', [{ shot: onMate(k, 'blackWood', 1.05) }]),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(raven, 0, { size: 1.1, glow: 0.2, glowColor: [1, 0.3, 0.2] });
    return [
      say(CORVATH, 'You have his face.', { who: 'foe', hold: 5200, music: 'none', bed: { wind: 0.8, crows: 0.3 }, acts: [cue('beat', 1900, 0.6)], shot: shot('perch', { x: 0.35, y: 1.8, h: 4.6, w: 3.8 }, { via: 'black', viaMs: 1400, look2: 0.6, cast: { foe: foeBody(raven, 0.9, { size: 1.1, face: 1, dim: 0.22 }), near: k.back(-0.7, { d: -0.6, face: 1, dim: 0.08, blur: 0.5 }) }, plates: [{ id: 'rocks', x: 1.1, d: 0.3, h: 0.5, dim: 0.3 }], to: { x: 0.5, y: 1.5, h: 3.2, w: 2.9 }, ms: 8000 }) }),
      k.mah('My father is dead because of you.', { hold: 3400, shot: onMe(k, 'perch', 0.36, 0.1) }),
      say(CORVATH, 'I know. I have thought about it every day for seven years.', { who: 'foe', shot: onFoe('perch', s, 0.4, -0.2, { to: faceCam(s, 0.28, -0.1), ms: 6000 }) }),
      ...lines(k, 'ch5', 'boss', [{ shot: onMate(k, 'perch', 1.05) }]),
      say(CORVATH, 'Come on, then. Take it out on me.', { who: 'foe', hold: 4000, shot: both(k, 'perch', foeBody(raven, 0.85, { size: 1.1 }), { h: 2.2, look2: 0.6, plates: [{ id: 'rocks', x: 1.2, d: 0.5, h: 0.4, dim: 0.5 }] }), acts: [{ do: 'clip', who: 'foe', clip: 'cast', at: 700 }, { do: 'fx', fx: 'feathers', x: 0.85, y: 0.9, n: 20, at: 1200 }, cue('wings', 900, 1.2), cue('drum', 1200, 1)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const side = foeSide(raven, 0, { size: 1.1, face: -1, y: -0.42, bow: 6 }), dad = father(0);
    return [
      k.mah('Why you? Why did he let you live?', { hold: 4000, music: 'none', bed: { wind: 0.8 }, shot: k.make('perch', { x: 0.05, y: 0.9, h: 2.4, w: 2.6 }, { via: 'white', viaMs: 700, look2: 0.6, cast: { foe: foeBody(raven, 0.6, { size: 1.1, pose: 'kneel' }), me: k.back(-0.55, { face: 1, dim: 0.75 }), mate: k.mate(-1.25, { d: 0.5, dim: 0.7 }) } }) }),
      say(CORVATH, 'I asked him that. He said, “I have a boy asleep in that camp. I want this to stop before it gets to him.”', { who: 'foe', shot: onFoe('perch', side, 0.5, -0.35, { to: faceCam(side, 0.32, -0.25), ms: 9000 }) }),
      hush(4000, { bed: { rain: 0.8 }, acts: [cue('grief', 200, 1), { do: 'bow', who: 'father', v: 6, ms: 2600, at: 700 }], shot: shot('clanRain', faceCam(dad, 0.5, 0.1), { via: 'dissolve', viaMs: 900, memory: 0.85, rain: 0.8, cast: { father: dad }, to: faceCam(dad, 0.34, 0), ms: 5000 }) }),
      tell('He did it for me.', { hold: 4200, bed: { wind: 0.7, heart: 0.8 }, shot: onMe(k, 'perch', 0.32, 0.05, { via: 'dissolve', viaMs: 700, to: faceCam(k.me(0), 0.2, 0), ms: 4600 }) }),
      say(CORVATH, 'I came back to thank him, and I found his grave. So I burned nine of Yorrun’s camps. It did not help.', { who: 'foe', shot: shot('roadDawn', { x: 0, y: 0.62, h: 1.9, w: 2 }, { via: 'dissolve', viaMs: 900, memory: 0.7, desat: 0.3, wind: 1, look2: 0.7, cast: { foe: { ...foe(raven, 0.75), d: 1.3, dim: 0.1 } }, plates: [{ id: 'cairn', x: -0.2, h: 0.8 }, ...grass(0.25, 0.3)], to: { x: -0.1, y: 0.55, h: 1.3, w: 1.5 }, ms: 8000 }) }),
      k.mah('Get up. I am not going to kill the man my father died to save.', { music: 'camp', shot: onMe(k, 'perch', 0.42, 0.2, { via: 'dissolve', viaMs: 700 }) }),
      ...lines(k, 'ch5', 'after', [{ shot: onMate(k, 'perch', 1.05) }]),
      tell('My father died trying to end this. And I was still on my way to kill Yorrun.', { hold: 6000, shot: k.make('title', { x: 0, y: 2.2, h: 5.6, w: 4.4 }, { via: 'dissolve', viaMs: 1400, look2: 0.6, cast: { me: k.back(-0.3, { face: 1, dim: 0.05 }), mate: k.mate(0.6, { dim: 0.05, d: 0.2 }) }, plates: grass(0.03, 0.2), to: { x: 0, y: 1.9, h: 4.6, w: 3.9 }, ms: 8000 }), acts: [cue('drum', 2600, 0.7)] }),
    ];
  },
};
