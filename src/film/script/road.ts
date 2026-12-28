import type { RoadChapter, RoadSlot } from '../../data/roadVoices';
import { ROAD_VOICES } from '../../data/roadVoices';
import { boyMan, cue, eyesOf, faceCam, father, foe, foeBody, foeSide, grass, hush, pin, rill, say, shot, tell, yorrun, clan, type Beat, type Clan, type Kit } from '../kit';
import type { ActorSpec, Direction, Shot } from '../types';
import { camp1, camp2, camp3, camp4, camp5 } from './camps';
import { TELLING } from './opening';

// The road: five chapters of it, each with an arrival, a fight behind him, a face at the end of it,
// and the question of what to do with someone you have beaten. Mahery stands on the left and looks
// right; whoever is in his way does the opposite.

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

// ------------------------------------------------------------------ one: the gulch

const SESSIK = 'Sessik the Coiled', snake: Clan = 'snake';
export const ch1 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5000, {
      music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter One', title: 'The Shed Skin' },
      shot: k.make('gulch', { x: 0.2, y: 1.7, h: 4.8, w: 4.2 }, { via: 'black', viaMs: 1300, wind: 0.6, cast: { me: k.back(-0.35, { dim: 0.55, face: 1 }), mate: k.mate(0.45, { dim: 0.55, d: 0.3 }) }, plates: grass(0.1, 0.24), to: { x: 0.2, y: 1.4, h: 3.6, w: 3.4 }, ms: 8000 }),
    }),
    tell('The road went down into a dry gulch. Somebody had hung snakeskins in the thorn trees, like washing.', {
      shot: shot('gulchLow', { x: 0.1, y: 0.95, h: 1.7, w: 1.9 }, { wind: 0.8, look2: 0.7, cast: { me: k.me(0.42, { d: 0.6 }) }, plates: [pin('skins', 0.95, [0.02, -0.08], { dim: 0.62, sway: -1.3, blur: 0.12 }), pin('skins', 0.7, [0.74, -0.12], { dim: 0.4, sway: -1.6, blur: 0.4, flip: true })], to: { x: 0.24, y: 0.95, h: 1.5, w: 1.7 }, ms: 8000 }),
    }),
    ...lines(k, 'ch1', 'in', [{ shot: onMate(k, 'gulch') }, { shot: onMate(k, 'gulch', 0.92) }]),
    tell('Then one of the rocks stood up.', {
      music: 'none', bed: { wind: 0.5, drone: 0.8 }, hold: 3600,
      shot: shot('gulchLow', { x: 0.1, y: 0.72, h: 1.9, w: 2.4 }, { look2: 0.55, cast: { foe: foeBody(snake, 0.62, { pose: 'down', dim: 0.85 }), near: k.back(-0.95, { d: -0.3, face: 1, dim: 0.25, blur: 0.4 }) }, plates: [{ id: 'rocks', x: 0.95, d: 0.35, h: 0.5 }, { id: 'rocks', x: -0.9, d: 0.8, h: 0.44, flip: true }, ...grass(0.2, 0.24)] }),
      acts: [{ do: 'pose', who: 'foe', pose: 'guard', ms: 1500, at: 900 }, { do: 'fx', fx: 'dust', x: 0.62, n: 8, at: 950 }, cue('sting', 1000, 0.8)],
    }),
    who('Broken Pack Skulker', 'Exile. We can smell it on you. Same as us.', { shot: overMe(k, 'gulchLow', foeSide(snake, 0, { face: -1, glow: 0.25, glowColor: [1, 0.25, 0.15] })) }),
    k.mah('Then you know I have nothing worth taking.', { shot: onMe(k, 'gulchLow') }),
    who('Broken Pack Skulker', 'You have a bond. That is worth plenty.', { shot: onFoe('gulchLow', foe(snake, 0, { glow: 0.3, glowColor: [1, 0.25, 0.15] }), 0.36), acts: [{ do: 'glow', who: 'foe', v: 0.9, ms: 1500, at: 700 }, cue('riser', 700, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('They ran. One of them was bleeding, and it did not run away from us. It ran toward something.', {
      music: 'camp', bed: { wind: 0.6 },
      shot: k.make('gulch', { x: 0.1, y: 1, h: 2.3, w: 2.6 }, { via: 'black', cast: { me: k.back(-0.5, { face: 1, dim: 0.85 }), mate: k.mate(0.35, { d: 0.3 }) }, plates: grass(0.2, 0.28) }),
    }),
    ...lines(k, 'ch1', 'won', [{ shot: onMate(k, 'gulch', 1.1) }, { shot: onMate(k, 'gulch', 0.9) }]),
    k.mah('It said we were the same.', { shot: onMe(k, 'gulch', 0.5) }),
    tell('Same as us. I walked on that all afternoon.', { shot: shot('roadDusk', { x: 0.3, y: 1.1, h: 3, w: 2.8 }, { via: 'dissolve', wind: 0.8, look2: 0.7, cast: { me: k.back(0, { face: 1, dim: 0.4 }) }, plates: [...grass(0.1), { id: 'skins', x: 1.5, d: 0.6, h: 2.1, y: 0.3, dim: 0.35, sway: -1 }] }) }),
    ...camp1(k),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(snake, 0, { size: 1.06, glow: 0.2, glowColor: [1, 0.3, 0.12] });
    return [
      tell('The gulch ended in a bowl of warm stone, and he was lying in the middle of it as if he had been poured there.', {
        music: 'none', bed: { wind: 0.4, drone: 0.7 },
        shot: shot('hollow', { x: 0.3, y: 0.9, h: 2.6, w: 2.8 }, { via: 'black', viaMs: 1200, cast: { foe: foeBody(snake, 0.7, { pose: 'kneel', size: 1.1, d: 0.6, dim: 0.75 }), near: k.back(-0.7, { d: -0.5, face: 1, dim: 0.16, blur: 0.5 }) }, plates: [{ id: 'rocks', x: 0.9, d: 1.1, h: 0.7 }, { id: 'skins', x: 1.7, d: 0.3, h: 1.9, y: 0.4, sway: -0.8 }], to: { x: 0.45, y: 0.8, h: 2, w: 2.3 }, ms: 9000 }),
      }),
      who(SESSIK, `${/^[aeiou]/i.test(k.a.name) ? 'An' : 'A'} ${k.low}. Out here. Somebody up there has a sense of humour.`, { shot: onFoe('hollow', s, 0.52), acts: [cue('breath', 0, 0.6)] }),
      who(SESSIK, 'I was put out too, boy. Eleven winters. I stopped asking to be let back in. It turns out you do not need a fire if everyone is afraid of the dark.', { shot: onFoe('hollow', foeSide(snake, 0, { size: 1.06, face: -1 }), 0.5, -0.35, { to: faceCam(foeSide(snake, 0, { size: 1.06, face: -1 }), 0.34, -0.3), ms: 9000 }) }),
      ...lines(k, 'ch1', 'boss', [{ shot: onMate(k, 'hollow', 1.05) }]),
      k.mah('My father was killed for letting a man live. I do not want your road. I only want to walk down it.', { shot: onMe(k, 'hollow', 0.5) }),
      who(SESSIK, 'I know that one. They tell it all along this road.', { shot: overMe(k, 'hollow', s, 0.6) }),
      who(SESSIK, 'They tell it as a joke.', { hold: 3000, shot: onFoe('hollow', s, 0.24, -0.1, { to: faceCam(s, 0.19, -0.05), ms: 3200 }), acts: [{ do: 'glow', who: 'foe', v: 1.1, ms: 1800, at: 500 }, cue('sting', 1000, 0.7)] }),
      hush(1700, { shot: onMe(k, 'hollow', 0.2, 0.05, { to: faceCam(k.me(0), 0.16, 0), ms: 1700 }), acts: [{ do: 'glow', who: 'me', v: 0.7, ms: 900, at: 400 }, cue('drum', 0, 0.9)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const s = foeSide(snake, 0, { size: 1.06, face: -1, bow: 14 }), fire: ActorSpec = father(0, { art: 'father-front' });
    return [
      hush(2800, { music: 'none', bed: { wind: 0.7 }, shot: shot('hollow', { x: 0.1, y: 0.6, h: 1.8, w: 2.2 }, { via: 'white', viaMs: 700, cast: { foe: foeBody(snake, 0.55, { size: 1.1, pose: 'reel' }), me: k.back(-0.62, { face: 1, dim: 0.8 }) }, plates: grass(0.16, 0.22) }), acts: [{ do: 'pose', who: 'foe', pose: 'kneel', ms: 800, at: 350 }, { do: 'fx', fx: 'dust', x: 0.55, n: 10, at: 900 }, cue('fall', 850, 0.9)] }),
      who(SESSIK, 'Go on. Finish it. That is what the road does.', { shot: overMe(k, 'hollow', { ...s, y: -0.4 }, 0.62) }),
      k.mah('No.', { shot: onMe(k, 'hollow', 0.4) }),
      who(SESSIK, 'No? And that is all? You win, and you walk off?', { shot: onFoe('hollow', { ...s, y: -0.4 }, 0.42) }),
      tell('I did not understand the question. I thought not killing a man was the whole of it.', { shot: onMe(k, 'hollow', 0.56, -0.2) }),
      ...lines(k, 'ch1', 'after', [{ shot: onMate(k, 'gulch', 1.1), music: 'camp' }, { shot: onMate(k, 'gulch', 0.9) }]),
      who(SESSIK, 'Boy. North of the white rocks there is water. I never told the pack that.', { shot: shot('hollow', { x: 0.2, y: 0.62, h: 1.5, w: 1.8 }, { cast: { foe: foeBody(snake, 0.55, { size: 1.1, pose: 'kneel' }), near: k.back(-0.5, { d: -0.55, face: -1, dim: 0.14, blur: 0.8 }) } }) }),
      who(SESSIK, 'I do not know why I am telling you.', { shot: onFoe('hollow', { ...s, y: -0.4, bow: 4 }, 0.34) }),
      tell('I dreamed about my father that night. He was showing me how to bank a fire. You cover it over, he said. People think that puts it out.', {
        bed: { fire: 0.7, night: 0.5 }, music: 'none',
        shot: shot('tellingFire', { x: -0.05, y: 0.72, h: 1.15, w: 1.4 }, { via: 'dissolve', viaMs: 1500, memory: 0.8, hz: 0.7, fire: [{ x: 0.5, d: -0.15, s: 0.42 }], cast: { father: { ...fire, x: -0.28 } }, to: { x: -0.1, y: 0.82, h: 0.8, w: 1 }, ms: 11000 }),
        acts: [{ do: 'bow', who: 'father', v: 12, ms: 3000, at: 1200 }],
      }),
      tell('In the morning the trees closed over the road, and somebody had sewn them together.', {
        bed: { wood: 0.8 }, acts: [cue('silk', 700, 1)],
        shot: k.make('webWood', { x: 0.1, y: 1.4, h: 3.8, w: 3.2 }, { via: 'dissolve', viaMs: 1500, cast: { me: k.back(-0.25, { face: 1, dim: 0.35 }), mate: k.mate(0.6, { dim: 0.35, d: 0.3 }) }, plates: [pin('web', 0.95, [0.62, -0.2], { dim: 0.9, blur: 0.12, alpha: 0.7 }), pin('web', 0.8, [-0.1, -0.24], { dim: 0.9, blur: 0.3, alpha: 0.5, flip: true })] }),
      }),
    ];
  },
};

// ------------------------------------------------------------------ two: the wood

const VETHRA = 'Vethra the Weaver', spider: Clan = 'spider', webs = [pin('web', 1.05, [0.6, -0.26], { dim: 0.9, blur: 0.2, alpha: 0.55 }), pin('web', 0.9, [-0.12, -0.3], { dim: 0.9, blur: 0.4, alpha: 0.45, flip: true })];
export const ch2 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5000, { music: 'camp', bed: { wood: 0.9 }, card: { over: 'Chapter Two', title: 'What the Spider Keeps' }, shot: k.make('webWood', { x: 0, y: 1.6, h: 4.6, w: 3.8 }, { via: 'black', viaMs: 1400, cast: { me: k.back(-0.3, { face: 1, dim: 0.4 }), mate: k.mate(0.5, { dim: 0.4, d: 0.3 }) }, plates: webs, to: { x: 0, y: 1.3, h: 3.4, w: 3 }, ms: 8000 }), acts: [cue('silk', 1200, 0.8)] }),
    tell('The next wood was quiet in the wrong way. Every branch had old web on it, grey, and heavy with dust.', { shot: shot('webWood', faceCam(k.me(0), 0.95, 0.3), { cast: { me: k.me(0) }, look2: 0.4, plates: [pin('web', 1.2, [0.46, -0.2], { dim: 1, blur: 0.02, alpha: 0.85, sway: 0.3 })] }), acts: [cue('silk', 400, 0.9)] }),
    ...lines(k, 'ch2', 'in', [{ shot: onMate(k, 'webWood') }, { shot: onMate(k, 'webWood', 0.95) }]),
    who('Broken Pack Weaver', 'The snakes let you by. That was their mistake to make.', { music: 'none', bed: { wood: 0.7, drone: 0.7 }, shot: overMe(k, 'webWood', foe(spider, 0, { glow: 0.3, glowColor: [1, 0.18, 0.14] }), 0.7, { plates: webs }), acts: [cue('sting', 0, 0.6)] }),
    k.mah('I am only looking for the road.', { shot: onMe(k, 'webWood') }),
    who('Broken Pack Weaver', 'You are standing on it. Everyone who ever used it is still here.', { shot: onFoe('webWood', foeSide(spider, 0, { face: -1, glow: 0.4, glowColor: [1, 0.18, 0.14] }), 0.42), acts: [{ do: 'glow', who: 'foe', v: 1, ms: 1600, at: 900 }, cue('riser', 1200, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('There were shapes tied up in the branches.', { music: 'none', bed: { wood: 0.8, drone: 0.4 }, hold: 4200, shot: shot('webWood', { x: 0, y: 2.6, h: 3.2, w: 3 }, { via: 'black', hz: 0.86, look2: 0.6, plates: [{ id: 'bundle', x: -1.9, y: 2.3, d: 2.4, h: 4.6, sway: -0.5 }, { id: 'bundle', x: 0.5, y: 2.1, d: 1.3, h: 3.7, sway: -0.6, flip: true }, { id: 'bundle', x: -0.75, y: 1.75, d: 0.4, h: 3.1, sway: -0.8 }, { id: 'bundle', x: 1.5, y: 1.5, d: -0.3, h: 3.3, sway: -0.9, dim: 0.35, blur: 0.4 }, ...webs], to: { x: 0.1, y: 2.3, h: 2.6, w: 2.6 }, ms: 7000 }), acts: [cue('silk', 500, 1)] }),
    tell('I cut one down. It was a coat, with nobody in it.', { hold: 5200, shot: shot('webWood', { x: 0, y: 0.62, h: 1.7, w: 2 }, { look2: 0.5, cast: { coat: { art: 'plate-coat', x: 0.28, y: 1.9, size: 0.78, lean: 0.12 }, near: k.back(-0.6, { d: -0.35, face: 1, dim: 0.35, blur: 0.4 }) }, plates: [pin('web', 0.7, [0.74, -0.2], { dim: 0.9, blur: 0.3, alpha: 0.5 })] }), acts: [{ do: 'move', who: 'coat', y: -0.1, ms: 620, at: 700 }, { do: 'bow', who: 'coat', v: 11, ms: 700, at: 700 }, cue('silk', 600, 1.3), cue('fall', 1250, 0.5), { do: 'fx', fx: 'ash', x: 0.28, y: 0.3, n: 16, at: 1250 }] }),
    hush(3000, { music: 'camp', shot: k.make('webWood', { x: 0.1, y: 0.72, h: 1.55, w: 1.9 }, { look2: 0.62, cast: { coat: { art: 'plate-coat', x: 0.78, y: -0.16, d: -0.5, size: 0.62, bow: -16, dim: 0.3, blur: 0.5 }, me: k.me(-0.32, { bow: 9 }), mate: k.mate(0.5, { face: -1, d: 0.5 }) }, plates: webs }) }),
    k.mah('Who keeps a coat?', { shot: onMe(k, 'webWood', 0.5) }),
    ...lines(k, 'ch2', 'won', [{ shot: onMate(k, 'webWood', 1.05) }]),
    ...camp2(k),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(spider, 0, { size: 1.04, glow: 0.25, glowColor: [1, 0.2, 0.16] }), side = foeSide(spider, 0, { size: 1.04, face: -1 });
    return [
      tell('He lived at the bottom of it, where no light got in. He had made pillars of silk as thick as trees, and there was no one for them to hold a roof over.', { music: 'none', bed: { wood: 0.5, drone: 0.8 }, shot: shot('webHollow', { x: 0.2, y: 1.2, h: 3.4, w: 3 }, { via: 'black', viaMs: 1400, cast: { foe: { ...s, x: 0.5, d: 1.2, dim: 0.4 }, near: k.back(-0.75, { d: -0.5, face: 1, dim: 0.12, blur: 0.5 }) }, plates: [{ id: 'web', x: 0.5, y: 0.4, d: 1.6, h: 3 }, ...webs], to: { x: 0.35, y: 1, h: 2.4, w: 2.4 }, ms: 10000 }), acts: [cue('silk', 800, 1)] }),
      who(VETHRA, `${/^[aeiou]/i.test(k.a.name) ? 'An' : 'A'} ${k.low}, walking through my house as if he owned the floor.`, { shot: onFoe('webHollow', s, 0.5, -0.3, { plates: [{ id: 'web', x: 0.3, y: 0.1, d: 0.6, h: 2.2, alpha: 0.6 }] }) }),
      who(VETHRA, 'I waited, you know. At the edge of my people’s land. Two years, in case someone came out to fetch me.', { shot: onFoe('webHollow', side, 0.52, -0.35, { to: faceCam(side, 0.36, -0.3), ms: 8000 }) }),
      who(VETHRA, 'Then I stopped waiting, and started on this.'),
      ...lines(k, 'ch2', 'boss', [{ shot: onMate(k, 'webHollow', 1.05) }]),
      k.mah('I have not come to take anything. I am only going past.', { shot: onMe(k, 'webHollow', 0.5) }),
      who(VETHRA, 'Everyone is only going past. That is why I learned to weave.', { hold: 4000, shot: onFoe('webHollow', s, 0.3, -0.1, { to: faceCam(s, 0.22, -0.05), ms: 4200 }), acts: [{ do: 'glow', who: 'foe', v: 1.2, ms: 2000, at: 700 }, cue('drum', 600, 0.8), cue('riser', 1700, 0.8)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const s = foeSide(spider, 0, { size: 1.04, face: -1, bow: 10, y: -0.42 });
    return [
      who(VETHRA, 'Finish it, then. I would.', { music: 'none', bed: { wood: 0.6 }, shot: overMe(k, 'webHollow', s, 0.62, { via: 'white', viaMs: 700 }), acts: [cue('fall', 0, 0.6)] }),
      k.mah('I know. No.', { shot: onMe(k, 'webHollow', 0.42) }),
      who(VETHRA, 'And then what?', { hold: 2600, shot: onFoe('webHollow', s, 0.36) }),
      k.mah('What?', { hold: 1700, shot: onMe(k, 'webHollow', 0.34, 0.2) }),
      who(VETHRA, 'You will go off up the road feeling clean. I will still be down here in the dark. And then what?', { shot: onFoe('webHollow', { ...s, bow: 0 }, 0.4, -0.3, { to: faceCam({ ...s, bow: 0 }, 0.27, -0.2), ms: 7000 }) }),
      tell('It was the second time I had been asked that. It was the first time I heard it.', { shot: onMe(k, 'webHollow', 0.26, 0.05, { to: faceCam(k.me(0), 0.19, 0), ms: 5200 }) }),
      hush(3600, { bed: { wood: 0.7 }, shot: shot('webHollow', { x: 0, y: 1.3, h: 2.6, w: 2.4 }, { cast: { me: k.meBody(-0.1, { dim: 0.6 }) }, plates: [{ id: 'web', x: 0.35, y: 0.2, d: 0.5, h: 2.6 }, ...webs] }), acts: [{ do: 'clip', who: 'me', clip: 'strike', at: 300 }, cue('silk', 700, 1.4), cue('leaves', 700, 1.4), { do: 'fx', fx: 'ash', x: 0.35, y: 0.6, n: 30, at: 750 }, { do: 'clip', who: 'me', clip: 'strike', at: 1500 }, cue('silk', 1900, 1.4), { do: 'flash', v: 0.85, color: [1, 0.96, 0.78], at: 2000 }, { do: 'fade', v: 1, ms: 1200, color: [1, 0.97, 0.84], at: 2100 }] }),
      tell('We pulled down everything we could reach. It took until evening. I had forgotten there was a sun.', { music: 'camp', bed: { wood: 0.5, wind: 0.3 }, hold: 6500, acts: [cue('hope', 200, 1)], shot: k.make('webLight', { x: 0, y: 1.5, h: 3.8, w: 3.2 }, { via: 'white', viaMs: 2400, cast: { me: k.back(-0.35, { face: 1, dim: 0.7 }), mate: k.mate(0.55, { d: 0.35, dim: 0.8 }) }, plates: [pin('web', 0.6, [0.78, -0.3], { dim: 1, alpha: 0.5, blur: 0.2, sway: 1 })], to: { x: 0, y: 1.2, h: 2.8, w: 2.6 }, ms: 9000 }) }),
      ...lines(k, 'ch2', 'after', [{ shot: onMate(k, 'webLight', 1.1) }]),
      who(VETHRA, 'It is not much of a house, without the walls.', { shot: onFoe('webLight', foeSide(spider, 0, { size: 1.04, face: -1, bow: -6 }), 0.62, -0.35) }),
      who(VETHRA, '...Leave it open.', { hold: 3400, shot: onFoe('webLight', foe(spider, 0, { size: 1.04, bow: -10 }), 0.36, -0.1) }),
      tell('I asked my father once what became of the man he let go. He said, I don’t know. He looked as if nobody had ever put it to him.', { music: 'none', bed: { rain: 0.7 }, shot: shot('clanRain', faceCam(father(0), 0.6, -0.25), { via: 'dissolve', viaMs: 1500, memory: 0.8, rain: 0.7, cast: { father: father(0) }, to: faceCam(father(0), 0.4, -0.15), ms: 10000 }), acts: [{ do: 'bow', who: 'father', v: 9, ms: 2600, at: 3600 }] }),
      tell('Past the trees I could hear the river.', { bed: { river: 0.8 }, shot: k.make('river', { x: 0.1, y: 1.6, h: 4.4, w: 3.6 }, { via: 'dissolve', viaMs: 1500, cast: { me: k.back(-0.2, { face: 1, dim: 0.5 }), mate: k.mate(0.65, { dim: 0.5, d: 0.3 }) }, plates: grass(0.12, 0.26) }) }),
    ];
  },
};

// ------------------------------------------------------------------ three: the river

const DREVIK = 'Drevik the Drowned', croc: Clan = 'crocodile', reeds = [pin('reeds', 0.8, [-0.06, 0.32], { dim: 0.25, blur: 0.35, sway: 0.8 }), pin('reeds', 0.66, [0.8, 0.46], { dim: 0.2, blur: 0.5, sway: 0.8, flip: true })];
export const ch3 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5000, { music: 'camp', bed: { river: 0.9 }, card: { over: 'Chapter Three', title: 'The River’s Share' }, shot: k.make('river', { x: 0, y: 1.9, h: 5.4, w: 4.2 }, { via: 'black', viaMs: 1400, cast: { me: k.back(-0.35, { face: 1, dim: 0.5 }), mate: k.mate(0.5, { dim: 0.5, d: 0.3 }) }, plates: reeds, to: { x: 0, y: 1.5, h: 4, w: 3.4 }, ms: 8000 }) }),
    tell('The road went into the water and did not come out.', { shot: shot('riverDeep', { x: 0.2, y: 0.95, h: 1.7, w: 1.9 }, { look2: 0.6, pool: 3, cast: { me: k.me(-0.1, { y: -0.12 }) }, plates: reeds }) }),
    ...lines(k, 'ch3', 'in', [{ shot: onMate(k, 'river') }]),
    hush(3000, { music: 'none', bed: { river: 0.4, drone: 0.9 }, shot: shot('riverDeep', { x: 0.1, y: 0.62, h: 1.7, w: 2 }, { look2: 0.5, pool: 3.4, cast: { foe: foeBody(croc, 0.45, { y: -1.15, d: 0.2 }), foe2: foeBody(croc, 1.05, { y: -1.2, d: 0.8, size: 0.95 }) }, plates: reeds }), acts: [{ do: 'move', who: 'foe', y: -0.32, ms: 1300, at: 700 }, { do: 'fx', fx: 'splash', x: 0.45, y: 0, n: 26, at: 850 }, cue('splash', 700, 1), { do: 'move', who: 'foe2', y: -0.3, ms: 1300, at: 1100 }, { do: 'fx', fx: 'splash', x: 0.95, y: 0, n: 18, at: 1250 }, cue('sting', 900, 0.8)] }),
    who('Broken Pack Snapper', 'People try to cross fast. Fast is how you drown.', { shot: overMe(k, 'riverDeep', foeSide(croc, 0, { face: -1, glow: 0.3, glowColor: [1, 0.2, 0.1] }), 0.7) }),
    k.mah('Then I will go slow.', { shot: onMe(k, 'riverDeep') }),
    who('Broken Pack Snapper', 'Slow is how we eat.', { hold: 2900, shot: onFoe('riverDeep', foe(croc, 0, { glow: 0.4, glowColor: [1, 0.2, 0.1] }), 0.38), acts: [{ do: 'glow', who: 'foe', v: 1.1, ms: 1200, at: 600 }, cue('riser', 600, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('Then it was only water again.', { hold: 3600, music: 'camp', bed: { river: 0.8 }, shot: k.make('river', { x: 0, y: 1, h: 2.4, w: 2.6 }, { via: 'black', cast: { me: k.back(-0.4, { face: 1, dim: 0.85 }), mate: k.mate(0.5, { d: 0.3 }) }, plates: reeds }) }),
    tell('You could see all the way to the bottom. There were a great many boots on it.', { hold: 6000, music: 'none', bed: { river: 0.35, drone: 0.7 }, acts: [cue('grief', 900, 0.6)], shot: shot('riverbed', { x: -0.2, y: 0.5, h: 1.5, w: 1.8 }, { via: 'dissolve', viaMs: 1100, hz: 0.3, look2: 0.5, soft: 0.4, plates: [
      { id: 'boot', x: -0.55, d: 0, h: 0.3, turn: -7, sway: 0.2 }, { id: 'boot', x: 0.3, d: 0.5, h: 0.3, flip: true, turn: 12 }, { id: 'boot', x: 0.85, d: 0.1, h: 0.3, turn: 74, y: -0.08 }, { id: 'boot', x: -1.3, d: 0.9, h: 0.3, flip: true }, { id: 'boot', x: 0, d: 1.6, h: 0.3 }, { id: 'boot', x: 1.5, d: 1.5, h: 0.3, turn: -20 }, { id: 'boot', x: -0.8, d: 2.4, h: 0.3, flip: true }, { id: 'boot', x: 0.9, d: 2.8, h: 0.3 },
      pin('boot', 0.42, [-0.1, 0.72], { blur: 0.6, dim: 0.35, flip: true, turn: 14 }), pin('reeds', 0.8, [0.82, 0.34], { dim: 0.12, blur: 0.5, sway: 1.6 }) ], to: { x: 0.25, y: 0.42, h: 1.2, w: 1.5 }, ms: 8000 }) }),
    k.mah('They never came after us. They just waited for us to get in.', { shot: onMe(k, 'river', 0.5) }),
    ...lines(k, 'ch3', 'won', [{ shot: onMate(k, 'river', 1.05) }]),
    ...camp3(k),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(croc, 0, { size: 1.12, y: -0.4, glow: 0.25, glowColor: [1, 0.24, 0.1] }), side = foeSide(croc, 0, { size: 1.12, y: -0.4, face: -1 });
    return [
      tell('He was in the deep part, under the drowned trees. All you could see of him was the eyes.', { music: 'none', bed: { river: 0.4, drone: 0.8 }, hold: 5600, shot: shot('riverDeep', { x: 0.1, y: 0.8, h: 2.2, w: 2.4 }, { via: 'black', viaMs: 1300, cast: { foe: { ...s, x: 0.5, y: -0.86, d: 0.7, dim: 0.12, glow: 0.7 }, near: k.back(-0.7, { d: -0.45, y: -0.12, face: 1, dim: 0.14, blur: 0.5 }) }, pool: 4, plates: [{ id: 'deadtree', x: 1.4, d: 1.3, h: 2.6, dim: 0.5 }, { id: 'deadtree', x: -1.2, d: 1.9, h: 2.8, dim: 0.5, flip: true }, ...reeds], to: { x: 0.3, y: 0.66, h: 1.6, w: 1.9 }, ms: 8000 }), acts: [cue('beat', 2200, 0.5), cue('beat', 3500, 0.6)] }),
      who(DREVIK, `${/^[aeiou]/i.test(k.a.name) ? 'An' : 'A'} ${k.low}. The river has had plenty go over it. It does not give many back.`, { shot: onFoe('riverDeep', s, 0.56), acts: [cue('splash', 0, 0.5)] }),
      who(DREVIK, 'My brothers threw me in. My own brothers, with a stone on my leg. I was a long time on the bottom. After a while I noticed I was not dead.', { shot: onFoe('riverDeep', side, 0.6, -0.4, { to: faceCam(side, 0.42, -0.35), ms: 10000 }) }),
      ...lines(k, 'ch3', 'boss', [{ shot: onMate(k, 'riverDeep', 1.05) }]),
      k.mah('I only want to get to the other side.', { shot: onMe(k, 'riverDeep', 0.48) }),
      who(DREVIK, 'So did I.', { hold: 3000, shot: onFoe('riverDeep', s, 0.3, -0.08, { to: faceCam(s, 0.23, -0.05), ms: 3200 }), acts: [{ do: 'glow', who: 'foe', v: 1.2, ms: 1600, at: 500 }, cue('drum', 400, 0.8)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const side = foeSide(croc, 0, { size: 1.12, y: -0.42, face: -1, bow: 12 });
    return [
      tell('He did not give up. He only stopped swimming.', { music: 'none', bed: { river: 0.6 }, hold: 5000, shot: shot('riverDeep', { x: 0.1, y: 0.62, h: 1.8, w: 2.1 }, { via: 'white', viaMs: 700, cast: { foe: foeBody(croc, 0.5, { y: -0.35, size: 1.12, pose: 'reel' }), me: k.back(-0.7, { face: 1, y: -0.1, dim: 0.7 }) }, pool: 3.4, plates: reeds }), acts: [{ do: 'move', who: 'foe', y: -0.92, ms: 3600, at: 900 }, { do: 'fx', fx: 'splash', x: 0.5, y: 0, n: 10, at: 1300 }] }),
      who(DREVIK, 'Leave me. It is quiet down here.', { shot: onFoe('riverDeep', { ...side, y: -0.52 }, 0.5) }),
      tell('I had promised myself that just once I would win and walk away. I got as far as the bank.', { shot: shot('riverDeep', { x: 0.05, y: 0.95, h: 1.5, w: 1.7 }, { look2: 0.3, pool: 3, cast: { me: k.me(0, { y: -0.08 }) }, plates: reeds, to: faceCam(k.me(0), 0.6, 0.1), ms: 7000 }), acts: [{ do: 'bow', who: 'me', v: 10, ms: 1800, at: 2600 }] }),
      hush(2700, { bed: { river: 1 }, shot: shot('riverDeep', { x: 0, y: 0.7, h: 2.3, w: 2.4 }, { pool: 3.4, cast: { me: k.meBody(-0.75, { y: -0.1 }) }, plates: reeds }), acts: [{ do: 'move', who: 'me', x: 0.25, y: -0.45, ms: 950, at: 250 }, { do: 'fx', fx: 'splash', x: 0.15, y: 0, n: 40, at: 950 }, cue('splash', 850, 1.4), { do: 'shake', v: 0.35, at: 950 }, { do: 'fade', v: 1, ms: 900, at: 1700 }] }),
      tell('He weighed about what a horse weighs.', { music: 'camp', bed: { river: 0.6 }, shot: shot('farBank', { x: 0.1, y: 0.6, h: 1.8, w: 2.1 }, { via: 'black', viaMs: 1300, cast: { foe: foeBody(croc, 0.5, { size: 1.12, pose: 'kneel' }), me: k.meBody(-0.45, { pose: 'kneel' }) }, plates: grass(0.22, 0.26) }) }),
      who(DREVIK, 'Why?', { hold: 2400, shot: onFoe('farBank', { ...side, bow: 0 }, 0.46) }),
      k.mah('I had already done the hard part. It seemed a waste.', { shot: onMe(k, 'farBank', 0.46) }),
      tell('We sat there until he stopped shaking. I had never done that before, sat with somebody I had beaten. It takes longer than the fight.', { shot: k.make('farBank', { x: 0.1, y: 1.1, h: 3, w: 2.8 }, { via: 'dissolve', cast: { foe: foeBody(croc, 0.55, { size: 1.12, pose: 'kneel', dim: 0.8 }), me: k.meBody(-0.35, { pose: 'kneel', dim: 0.8 }), mate: k.mate(-1.05, { d: 0.4, dim: 0.8 }) }, plates: grass(0.15) }) }),
      ...lines(k, 'ch3', 'after', [{ shot: onMate(k, 'farBank', 1.1) }]),
      tell('Beyond the river it turned cold. No trees, no smoke. Only white, all the way to the edge.', { music: 'none', bed: { storm: 0.6, wind: 0.5 }, shot: k.make('ice', { x: 0.1, y: 1.9, h: 5.2, w: 4 }, { via: 'dissolve', viaMs: 1500, snow: 0.6, wind: 1.2, cast: { me: k.back(-0.2, { face: 1, dim: 0.45 }), mate: k.mate(0.6, { dim: 0.45, d: 0.3 }) } }) }),
    ];
  },
};

// ------------------------------------------------------------------ four: the ice

const SKARROW = 'Skarrow the Unburied', vult: Clan = 'vulture';
export const ch4 = {
  beforeStage1: (k: Kit): Beat[] => {
    const r = rill(0);
    return [
      tell('Put another log on. No, a big one. This next part is cold.', { hold: 4600, music: 'none', bed: { fire: 0.9, night: 0.5 }, shot: shot('tellingFire', { x: 0, y: 1.1, h: 3, w: 3.2 }, { via: 'black', viaMs: 1400, hz: 0.8, fire: [{ x: 0, s: 0.42 }], cast: TELLING, plates: grass(0.05, 0.28, 0.4), to: { x: 0, y: 0.9, h: 2.4, w: 2.8 }, ms: 8000 }), acts: [{ do: 'fx', fx: 'embers', x: 0, y: 0.3, n: 26, at: 2600 }, cue('crack', 2600, 0.3)] }),
      hush(5000, { music: 'camp', bed: { storm: 0.7, wind: 0.5 }, card: { over: 'Chapter Four', title: 'White Ground' }, shot: k.make('ice', { x: 0, y: 2.1, h: 6, w: 4.6 }, { via: 'white', viaMs: 1700, snow: 0.8, wind: 1.4, cast: { me: k.back(-0.35, { face: 1, dim: 0.5 }), mate: k.mate(0.5, { dim: 0.5, d: 0.3 }) }, to: { x: 0.1, y: 1.6, h: 4.2, w: 3.6 }, ms: 9000 }) }),
      tell('There was a man sitting out on the ice as if he were waiting for a boat. No bond in his eyes at all. I had forgotten what that looked like.', { shot: shot('ice', { x: 0.2, y: 0.9, h: 2.4, w: 2.6 }, { snow: 0.5, cast: { foe: { ...r, x: 0.62, d: 0.5 }, near: k.back(-0.7, { d: -0.4, face: 1, dim: 0.35, blur: 0.4 }) } }) }),
      say('Rill', 'You’re bonded. Good. It’s hard to find company out here that can fight. Rill. Mind if I walk with you?', { who: 'foe', shot: onFoe('ice', r, 0.5, -0.25, { snow: 0.4 }) }),
      k.mah('It is not my road.', { shot: onMe(k, 'ice', 0.48, 0.3, { snow: 0.4 }) }),
      say('Rill', 'That’s not a no.', { who: 'foe', hold: 2600, shot: onFoe('ice', { ...r, bow: -4 }, 0.38, -0.2, { snow: 0.4 }) }),
      ...lines(k, 'ch4', 'in', [{ shot: onMate(k, 'ice', 1.1, { snow: 0.4 }) }]),
      tell('He talked the whole of the first day. Nobody but the ' + k.low + ' had talked to me in weeks. I want you to know that I liked him.', { shot: k.make('ice', { x: 0.1, y: 1.15, h: 3, w: 3 }, { via: 'dissolve', snow: 0.6, wind: 1, cast: { me: k.back(-0.45, { face: 1, dim: 0.8 }), foe: { ...rill(0.3), art: 'rill-side', face: -1 }, mate: k.mate(1.2, { d: 0.5, dim: 0.85 }) } }) }),
      hush(2600, { music: 'none', bed: { storm: 0.6, crows: 1, drone: 0.7 }, shot: shot('ice', { x: 0, y: 4.2, h: 5, w: 4 }, { hz: 0.88, snow: 0.4, cast: { a: { art: 'plate-soar', x: -1.5, y: 4.3, d: 1.6, size: 0.62, bow: -9, lean: 0.05 }, b: { art: 'plate-soar', x: 1.3, y: 5.5, d: 3.6, size: 0.6, bow: 12, lean: 0.06, face: -1 }, c: { art: 'plate-soar', x: 2.6, y: 4.6, d: 5.5, size: 0.6, bow: 7, lean: 0.05, face: -1 } }, to: { x: 0.1, y: 4, h: 4.4, w: 3.6 }, ms: 3000 }), acts: [{ do: 'move', who: 'a', x: 0.9, y: 4.05, ms: 5200 }, { do: 'bow', who: 'a', v: 10, ms: 5200 }, { do: 'move', who: 'b', x: -1.1, y: 5, ms: 5200 }, { do: 'bow', who: 'b', v: -6, ms: 5200 }, { do: 'move', who: 'c', x: 1, y: 4.9, ms: 5200 }, cue('sting', 700, 0.8), cue('wings', 1400, 0.8)] }),
    ];
  },
  afterStage1: (k: Kit): Beat[] => {
    const r = rill(0);
    return [
      say('Rill', 'Nicely done. I’d have been lunch.', { who: 'foe', music: 'camp', bed: { storm: 0.5, wind: 0.4 }, shot: onFoe('ice', r, 0.54, -0.25, { via: 'black', snow: 0.4 }) }),
      k.mah('They never looked at you. Not once.', { shot: onMe(k, 'ice', 0.42, 0.3, { snow: 0.4 }) }),
      say('Rill', '...Lucky me.', { who: 'foe', hold: 3400, shot: onFoe('ice', r, 0.38, -0.2, { snow: 0.4 }), acts: [{ do: 'bow', who: 'foe', v: 12, ms: 900, at: 900 }] }),
      ...lines(k, 'ch4', 'won', [{ shot: onMate(k, 'ice', 1.05, { snow: 0.4 }) }]),
      tell('He looked at his boots when he said it. I saw that. I decided I had not.', { shot: onMe(k, 'ice', 0.3, 0.05, { snow: 0.4, to: faceCam(k.me(0), 0.21, 0), ms: 6500 }) }),
      ...camp4(k),
    ];
  },
  beforeBoss: (k: Kit): Beat[] => {
    const r = rill(0), s = foe(vult, 0, { size: 1.1, glow: 0.3, glowColor: [1, 0.22, 0.12] });
    return [
      tell('On the sixth day he stopped walking.', { music: 'none', bed: { storm: 0.9 }, shot: shot('iceStorm', { x: 0.1, y: 1, h: 2.6, w: 2.6 }, { via: 'white', viaMs: 1200, snow: 1, wind: 1.6, cast: { me: k.back(0.55, { face: 1, dim: 0.75 }), foe: { ...rill(-0.55), d: 0.3 } } }) }),
      say('Rill', 'This is as far as I go.', { who: 'foe', shot: onFoe('iceStorm', r, 0.5, 0.2, { snow: 0.9, wind: 1.6 }) }),
      say('Rill', 'It isn’t anything you did. They pay for where you’ll be, and how tired. That’s all I sold them. Only the where and the when.', { who: 'foe' }),
      k.mah('I gave you half my food.', { shot: onMe(k, 'iceStorm', 0.4, -0.2, { snow: 0.9, wind: 1.6 }) }),
      say('Rill', 'I know. I’ve still got some.', { who: 'foe', shot: onFoe('iceStorm', { ...r, bow: 8 }, 0.36, 0.15, { snow: 0.9, wind: 1.6 }) }),
      hush(4200, { shot: shot('iceStorm', { x: -0.1, y: 1.15, h: 3.2, w: 2.8 }, { snow: 1.1, wind: 1.6, cast: { near: k.back(0.75, { d: -0.4, face: -1, dim: 0.2, blur: 0.4 }), foe: { art: 'rill-side', x: -0.4, d: 0.6, face: -1 } } }), acts: [{ do: 'move', who: 'foe', x: -1.7, d: 5.5, ms: 4200, walk: true }, { do: 'alpha', who: 'foe', v: 0, ms: 1600, at: 2600 }, cue('steps', 100, 0.8), cue('grief', 900, 0.9)] }),
      who(SKARROW, 'Worn thin, and nobody with you. Good. I like them finished before I start.', { bed: { storm: 0.8, drone: 0.8, crows: 0.7 }, shot: shot('iceStorm', { x: 0.25, y: 1, h: 2.3, w: 2.4 }, { snow: 0.9, wind: 1.4, cast: { foe: { ...s, x: 0.6, y: 1.5, dim: 0.55 }, near: k.back(-0.62, { d: -0.45, face: 1, dim: 0.2, blur: 0.5 }) } }), acts: [{ do: 'move', who: 'foe', y: 0, ms: 700 }, cue('wings', 0, 1.2), cue('boom', 650, 0.7), { do: 'shake', v: 0.6, at: 680 }, { do: 'fx', fx: 'dust', x: 0.6, n: 16, at: 680 }, { do: 'fx', fx: 'feathers', x: 0.6, y: 0.9, n: 14, at: 680, color: [0.12, 0.08, 0.07] }] }),
      ...lines(k, 'ch4', 'boss', [{ shot: onMate(k, 'iceStorm', 1.05, { snow: 0.8 }) }]),
      k.mah('Then start.', { hold: 2600, shot: onMe(k, 'iceStorm', 0.26, 0.05, { snow: 0.9, wind: 1.6, to: faceCam(k.me(0), 0.19, 0), ms: 2800 }), acts: [{ do: 'glow', who: 'me', v: 0.9, ms: 900, at: 700 }, cue('drum', 300, 1), cue('riser', 700, 0.7)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const s = foeSide(vult, 0, { size: 1.1, face: -1, bow: -8, y: -0.45 });
    return [
      tell('I had him down, and I did not stop.', { music: 'none', bed: { storm: 0.5, heart: 1, drone: 0.9 }, shot: shot('iceNight', { x: 0.1, y: 0.62, h: 1.6, w: 1.9 }, { via: 'white', viaMs: 600, snow: 0.7, desat: 0.35, hand: 2, cast: { me: k.meBody(-0.28, { lean: 0.06, glow: 0.6 }), foe: foeBody(vult, 0.42, { pose: 'kneel', size: 1.06 }) }, to: { x: 0.08, y: 0.68, h: 1.15, w: 1.4 }, ms: 5000 }), acts: [{ do: 'clip', who: 'me', clip: 'strike', at: 300 }, cue('fall', 620, 0.9), { do: 'shake', v: 0.6, at: 640 }] }),
      who(SKARROW, 'Go on. The little man would have. Everyone does, in the end.', { shot: onFoe('iceNight', s, 0.42, -0.3, { snow: 0.6, desat: 0.35, hand: 1.8 }) }),
      tell('I wanted to. I need you to hear that part. I had my hand on his throat, and I wanted to so badly that it felt like being warm.', { hold: 8200, shot: onMe(k, 'iceNight', 0.3, 0.05, { snow: 0.6, desat: 0.35, hand: 2.2, cast: { me: k.me(0, { bow: 8, glow: 0.5 }) }, to: faceCam(k.me(0, { bow: 8 }), 0.15, 0, -0.005), ms: 8200, ease: 'in' }), acts: [{ do: 'glow', who: 'me', v: 1.3, ms: 5000, at: 1500 }, cue('riser', 5200, 0.7)] }),
      ...lines(k, 'ch4', 'after', [{ bed: { wind: 0.3 }, shot: onMate(k, 'iceNight', 0.86, { snow: 0.3, via: 'cut' }), acts: [k.call(0, 1.3), { do: 'glow', who: 'mate', v: 0.8, ms: 600 }] }]),
      hush(3600, { bed: { wind: 0.5 }, shot: onMe(k, 'iceNight', 0.3, 0.05, { snow: 0.4, cast: { me: k.me(0, { bow: 8, glow: 1.2 }) }, to: faceCam(k.me(0), 0.42, 0.15), ms: 3800 }), acts: [{ do: 'glow', who: 'me', v: 0, ms: 1700, at: 500 }, { do: 'bow', who: 'me', v: 0, ms: 2200, at: 900 }, cue('breath', 700, 1.4)] }),
      tell('I did not forgive anybody that day. I only took my hand away. Sometimes that is all it is.', { music: 'camp', shot: k.make('ice', { x: 0.05, y: 0.95, h: 2.4, w: 2.6 }, { via: 'dissolve', viaMs: 1300, snow: 0.4, cast: { me: k.back(-0.5, { face: 1, dim: 0.8 }), mate: k.mate(-1.15, { d: 0.35 }), foe: foeBody(vult, 0.65, { size: 1.06, pose: 'kneel' }) } }) }),
      tell('My father’s hands shook when he put the spear down. I had forgotten that. I had always told it as though it were easy for him.', { bed: { rain: 0.7 }, music: 'none', shot: shot('clanRain', { x: -0.1, y: 0.85, h: 1.7, w: 1.9 }, { via: 'dissolve', viaMs: 1500, memory: 0.85, rain: 0.9, cast: { father: father(-0.1, { bow: 6 }) }, plates: [{ id: 'spear', x: 0.36, h: 1.45, turn: 6 }], to: faceCam(father(-0.1), 0.5, 0.1), ms: 11000 }), acts: [{ do: 'bow', who: 'father', v: 13, ms: 3400, at: 1500 }] }),
      tell('We left Skarrow what food there was. I could not tell you which of us was more surprised.', { music: 'camp', bed: { wind: 0.5, storm: 0.3 }, shot: k.make('ice', { x: 0.2, y: 1.7, h: 4.6, w: 3.8 }, { via: 'dissolve', viaMs: 1300, snow: 0.5, wind: 1, cast: { me: k.back(-0.9, { face: -1, dim: 0.55, d: 0.8 }), mate: k.mate(-1.7, { face: -1, dim: 0.55, d: 1 }), foe: foeBody(vult, 0.95, { size: 1.06, pose: 'kneel', dim: 0.6 }) } }) }),
      tell('Then the trees came back. Black ones, and full of wings.', { music: 'none', bed: { crows: 1, wood: 0.6 }, shot: k.make('blackWood', { x: 0, y: 1.8, h: 4.8, w: 3.8 }, { via: 'dissolve', viaMs: 1500, cast: { me: k.back(-0.2, { face: 1, dim: 0.25 }), mate: k.mate(0.6, { dim: 0.25, d: 0.3 }) }, plates: [pin('trunk', 1.5, [-0.03, -0.2], { dim: 0.06, blur: 0.4 })] }), acts: [cue('wings', 900, 0.7)] }),
    ];
  },
};

// ------------------------------------------------------------------ five: the black canopy

const CORVATH = 'Corvath the Unbound', raven: Clan = 'raven', trunks = [pin('trunk', 1.6, [-0.05, -0.25], { dim: 0.05, blur: 0.5 }), pin('trunk', 1.5, [0.9, -0.2], { dim: 0.05, blur: 0.6, flip: true })];
export const ch5 = {
  beforeStage1: (k: Kit): Beat[] => {
    const s = foeSide(raven, 0, { face: -1, glow: 0.35, glowColor: [1, 0.24, 0.2] });
    return [
      hush(5000, { music: 'none', bed: { crows: 1, wood: 0.8, drone: 0.4 }, card: { over: 'Chapter Five', title: 'The Black Canopy' }, shot: k.make('blackWood', { x: 0, y: 2, h: 5.4, w: 4.2 }, { via: 'black', viaMs: 1500, cast: { me: k.back(-0.35, { face: 1, dim: 0.35 }), mate: k.mate(0.45, { dim: 0.35, d: 0.3 }) }, plates: trunks, to: { x: 0, y: 1.5, h: 3.8, w: 3.2 }, ms: 8000 }), acts: [cue('wings', 2400, 0.7)] }),
      tell('You heard them before you saw them. And then you did not see them.', { shot: onMe(k, 'blackWood', 0.7, 0.25, { plates: trunks, to: faceCam(k.me(0), 0.5, 0.2), ms: 6000 }), acts: [cue('whisper', 300, 1.2), cue('wings', 2300, 0.8), cue('whisper', 3300, 1)] }),
      ...lines(k, 'ch5', 'in', [{ shot: onMate(k, 'blackWood', 1.1) }]),
      say('Broken Pack Talon', 'So you are the one who lets people live. They talk about you.', { who: 'foe', shot: overMe(k, 'blackWood', s, 0.66), acts: [cue('sting', 0, 0.7), { do: 'fx', fx: 'feathers', x: 0.1, y: 1.1, n: 9 }] }),
      k.mah('What do they say?', { shot: onMe(k, 'blackWood', 0.46) }),
      say('Broken Pack Talon', 'That it must be a trick. We are supposed to find out what you want.', { who: 'foe', shot: onFoe('blackWood', foe(raven, 0, { glow: 0.4, glowColor: [1, 0.24, 0.2] }), 0.36), acts: [{ do: 'glow', who: 'foe', v: 1.2, ms: 1500, at: 1300 }, cue('riser', 1500, 0.7)] }),
    ];
  },
  afterStage1: (k: Kit): Beat[] => [
    tell('One of them stopped at the edge of the trees. He wants to meet you, it said. He has wanted to for years.', { music: 'none', bed: { wood: 0.8, crows: 0.4 }, shot: shot('blackWood', { x: 0.2, y: 1, h: 2.4, w: 2.5 }, { via: 'black', cast: { foe: { ...foe(raven, 0.75), d: 1.6, dim: 0.3, glow: 0.7, glowColor: [1, 0.24, 0.2] }, near: k.back(-0.5, { d: -0.35, face: 1, dim: 0.3, blur: 0.4 }) }, plates: trunks }), acts: [{ do: 'dissolve', who: 'foe', v: 1, ms: 1500, at: 5200 }, cue('wings', 5200, 0.9)] }),
    k.mah('I have only been out here since the spring.', { shot: onMe(k, 'blackWood', 0.44) }),
    ...lines(k, 'ch5', 'won', [{ shot: onMate(k, 'blackWood', 1.05) }]),
    ...camp5(k),
  ],
  beforeBoss: (k: Kit): Beat[] => {
    const s = foe(raven, 0, { size: 1.1, glow: 0.2, glowColor: [1, 0.3, 0.2] }), side = foeSide(raven, 0, { size: 1.1, face: -1 });
    return [
      tell('The top of the wood was bare rock. He was standing on it looking at the moon, like a man whose friend is late.', { music: 'none', bed: { wind: 0.8, crows: 0.3 }, shot: shot('perch', { x: 0.35, y: 1.8, h: 4.6, w: 3.8 }, { via: 'black', viaMs: 1600, look2: 0.6, cast: { foe: foeBody(raven, 0.9, { size: 1.1, face: 1, dim: 0.22 }), near: k.back(-0.7, { d: -0.6, face: 1, dim: 0.08, blur: 0.5 }) }, plates: [{ id: 'rocks', x: 1.1, d: 0.3, h: 0.5, dim: 0.3 }], to: { x: 0.5, y: 1.5, h: 3.4, w: 3 }, ms: 10000 }) }),
      say(CORVATH, 'You have his face.', { who: 'foe', hold: 3600, shot: onFoe('perch', side, 0.5, -0.35), acts: [cue('beat', 300, 0.5)] }),
      k.mah('Whose?', { hold: 1900, shot: onMe(k, 'perch', 0.42) }),
      say(CORVATH, 'Sessik was mine. Vethra. Drevik. Skarrow. Everyone this road ever spat out, I picked up, and I gave them to each other.', { who: 'foe', shot: overMe(k, 'perch', s, 0.64) }),
      say(CORVATH, 'And you have come through them one at a time, and left every one of them alive to tell me so.', { who: 'foe', shot: onFoe('perch', side, 0.44, -0.3, { to: faceCam(side, 0.32, -0.25), ms: 7000 }) }),
      say(CORVATH, 'Only one man has ever done that to me. It was raining.', { who: 'foe', shot: onFoe('perch', s, 0.26, -0.05, { to: faceCam(s, 0.2, 0), ms: 5200 }), acts: [cue('riser', 2300, 0.8)] }),
      hush(3600, { bed: { rain: 1 }, shot: shot('clanRain', { x: 0.25, y: 0.7, h: 1.7, w: 1.9 }, { via: 'white', viaMs: 500, memory: 0.7, rain: 1, cast: { man: { art: 'body:mahery-bear', x: 0.5, face: -1, pose: 'kneel', tint: [0.7, 0.75, 0.95, 0.5], dim: 0.75 }, father: father(-0.35, { d: -0.35, dim: 0.12, blur: 0.4 }) }, to: { x: 0.45, y: 0.62, h: 1, w: 1.2 }, ms: 3600 }), acts: [{ do: 'flash', v: 0.8 }, cue('thunder', 0, 1), { do: 'flash', v: 0.9, at: 2300 }, cue('thunder', 2300, 0.7)] }),
      k.mah('It’s you. You are the one he let up.', { bed: { wind: 0.7, drone: 0.7 }, shot: onMe(k, 'perch', 0.3, 0.1) }),
      ...lines(k, 'ch5', 'boss', [{ shot: onMate(k, 'perch', 1.05) }]),
      say(CORVATH, 'Go home, he told me. I had just lost the only thing I had. Where did he think that was?', { who: 'foe', shot: onFoe('perch', side, 0.42, -0.3) }),
      say(CORVATH, 'Come here, then. Let us see what he died of.', { who: 'foe', hold: 4000, shot: both(k, 'perch', foeBody(raven, 0.85, { size: 1.1 }), { h: 2.2, look2: 0.6, plates: [{ id: 'rocks', x: 1.2, d: 0.5, h: 0.4, dim: 0.5 }] }), acts: [{ do: 'clip', who: 'foe', clip: 'cast', at: 700 }, { do: 'fx', fx: 'feathers', x: 0.85, y: 0.9, n: 20, at: 1200 }, cue('wings', 900, 1.2), cue('drum', 1200, 1)] }),
    ];
  },
  afterBoss: (k: Kit): Beat[] => {
    const side = foeSide(raven, 0, { size: 1.1, face: -1, y: -0.42, bow: 6 }), young = boyMan(0), chief = yorrun(0), e = eyesOf(young);
    return [
      tell('It took all night to beat him. Toward the end I do not think he was trying to win.', { music: 'none', bed: { wind: 0.8 }, shot: k.make('perch', { x: 0.05, y: 0.9, h: 2.4, w: 2.6 }, { via: 'white', viaMs: 700, look2: 0.6, cast: { foe: foeBody(raven, 0.6, { size: 1.1, pose: 'kneel' }), me: k.back(-0.55, { face: 1, dim: 0.75 }), mate: k.mate(-1.25, { d: 0.5, dim: 0.7 }) } }) }),
      say(CORVATH, 'I ate bark that winter. I would have thanked him for the knife. He gave me my life, boy, and nowhere at all to put it.', { who: 'foe', shot: onFoe('perch', side, 0.5, -0.35, { to: faceCam(side, 0.36, -0.3), ms: 9000 }) }),
      say(CORVATH, 'In the spring I went back to tell him so. There was a pile of stones.', { who: 'foe', shot: shot('roadDawn', { x: 0, y: 0.62, h: 1.9, w: 2 }, { via: 'dissolve', viaMs: 1300, memory: 0.7, desat: 0.3, wind: 1, look2: 0.7, cast: { foe: { ...foe(raven, 0.75), d: 1.3, dim: 0.1 } }, plates: [{ id: 'cairn', x: -0.2, h: 0.8 }, ...grass(0.25, 0.3)], to: { x: -0.1, y: 0.55, h: 1.3, w: 1.5 }, ms: 7500 }), acts: [cue('grief', 600, 0.9)] }),
      say(CORVATH, 'And you have walked all this way telling people that you never saw who did it.', { who: 'foe', shot: onFoe('perch', { ...side, bow: 0 }, 0.36, -0.25) }),
      k.mah('I looked away.', { hold: 2900, shot: onMe(k, 'perch', 0.34, 0.1) }),
      say(CORVATH, 'No. You did not.', { who: 'foe', hold: 3300, bed: { heart: 1, drone: 1 }, shot: onFoe('perch', foe(raven, 0, { size: 1.1, y: -0.42, glow: 0.3, glowColor: [1, 0.3, 0.2] }), 0.22, 0, { to: faceCam(foe(raven, 0, { size: 1.1, y: -0.42 }), 0.17), ms: 3300 }) }),
      hush(3000, { shot: onMe(k, 'perch', 0.17, 0, { to: { ...faceCam(k.me(0), 0.075, 0), y: eyesOf(k.me(0))[1], w: 0.2 }, ms: 3000, ease: 'in' }), acts: [cue('riser', 1000, 1)] }),
      tell('No. I did not.', { hold: 3600, bed: { fire: 1, heart: 1 }, shot: shot('clanNight', { x: e[0], y: e[1], h: 0.12, w: 0.3 }, { via: 'white', viaMs: 400, memory: 0.45, fire: [{ x: -0.7, d: -0.4, s: 0.7 }], cast: { me: young }, to: faceCam(young, 0.5), ms: 4200, ease: 'out' }), acts: [cue('boom', 0, 0.8)] }),
      tell('It was Yorrun. The chief. He did not give it to someone else to do; he would not have thought that was fair.', { bed: { fire: 0.9, drone: 0.9 }, shot: shot('clanNight', { x: 0.05, y: 0.95, h: 2, w: 2.2 }, { memory: 0.45, fire: [{ x: 0, d: 0.5, s: 0.9 }], cast: { chief: { ...chief, x: 0.55 }, father: father(-0.5, { bow: 6 }), ...clan(5, -1.9, 1.9, { d: 1.7, dim: 0.3 }) }, to: { x: 0.2, y: 0.98, h: 1.5, w: 1.7 }, ms: 9000 }), acts: [cue('blade', 1300, 0.8)] }),
      tell('And the whole time, he was not looking at my father. He was looking at me. To make sure that I was learning.', { shot: shot('clanNight', faceCam(chief, 0.6, 0), { memory: 0.45, fire: [{ x: -0.7, d: -0.35, s: 0.8 }], cast: { chief }, to: faceCam(chief, 0.2, 0), ms: 8500, ease: 'in' }), acts: [{ do: 'glow', who: 'chief', v: 0.8, ms: 3000, at: 4000 }, cue('sting', 4200, 0.9)] }),
      hush(2600, { bed: {}, shot: shot('void', { x: 0, y: 1, h: 1, w: 1 }, {}), acts: [cue('boom', 0, 1.1)] }),
      tell('But you knew that. You only wanted to hear me say it.', { hold: 6400, bed: { fire: 0.9, night: 0.5 }, shot: shot('tellingFire', { x: 0.55, y: 0.6, h: 1.3, w: 1.6 }, { via: 'black', viaMs: 2000, hz: 0.72, fire: [{ x: 0, s: 0.6 }], cast: { boy: TELLING.boy, old: TELLING.old }, to: { x: 0.85, y: 0.55, h: 0.9, w: 1.2 }, ms: 7000 }) }),
      k.mah('Get up.', { hold: 2300, bed: { wind: 0.7 }, music: 'camp', shot: onMe(k, 'perch', 0.44, 0.2, { via: 'dissolve', viaMs: 1200 }) }),
      k.mah('There is a fire down there somewhere. Come and sit at it.'),
      say(CORVATH, 'You would have me at your fire.', { who: 'foe', shot: overMe(k, 'perch', { ...side, bow: 0 }, 0.6) }),
      k.mah('I have not got one yet.', { hold: 3000, shot: onMe(k, 'perch', 0.36, 0.15) }),
      ...lines(k, 'ch5', 'after', [{ shot: onMate(k, 'perch', 1.05) }]),
      tell('He did not come. He stood up there until it was light, and then he was not there. But he had heard me.', { shot: shot('title', { x: 0, y: 2.2, h: 5.6, w: 4.4 }, { via: 'dissolve', viaMs: 1700, look2: 0.6, cast: { foe: foeBody(raven, 0.4, { size: 1.1, face: 1, dim: 0.05 }) }, plates: grass(0.03, 0.2) }), acts: [{ do: 'dissolve', who: 'foe', v: 1, ms: 2400, at: 4200 }, { do: 'fx', fx: 'feathers', x: 0.4, y: 0.8, n: 10, at: 4600 }, cue('wings', 4400, 0.7)] }),
      tell('There was a people living on the river who had heard about me, and opened the door anyway.', { music: 'camp', bed: { fire: 0.8, river: 0.3, night: 0.4 }, shot: k.make('newFire', { x: 0.1, y: 1.1, h: 3.2, w: 3.4 }, { via: 'dissolve', viaMs: 1700, hz: 0.42, fire: [{ x: 0.1, s: 0.75 }], cast: { me: k.meBody(-0.75, { pose: 'kneel' }), mate: k.mate(-1.5, { d: 0.5 }), ...clan(4, 0.7, 2, { d: 0.7, dim: 0.6 }) }, plates: [{ id: 'lodge', x: 1.75, d: 1.9, h: 2 }, { id: 'lodge', x: -1.9, d: 2.8, h: 2, flip: true }], to: { x: 0, y: 1, h: 2.6, w: 2.9 }, ms: 12000 }), acts: [cue('hope', 500, 1)] }),
      tell('They gave me a place to sit. They had scratched my name on it. They had even spelled it right.', { hold: 6000, shot: shot('newFire', { x: 0, y: 0.42, h: 0.95, w: 1.35 }, { hz: 0.34, look2: 0.4, fire: [{ x: -0.95, y: 0, d: -0.2, s: 0.62, bare: true }], plates: [{ id: 'seat', x: 0.06, d: 0, h: 0.5 }, { id: 'lodge', x: 1.6, d: 2.6, h: 2 }, ...grass(0.05, 0.16, 0.5)], to: { x: 0.06, y: 0.42, h: 0.62, w: 0.95 }, ms: 7500 }) }),
      tell('In the autumn a man came and stood where the light stopped. He had lost two fingers to the cold.', { shot: shot('newFire', { x: 0.4, y: 0.95, h: 1.8, w: 2 }, { hz: 0.42, fire: [{ x: -0.35, d: -0.1, s: 0.6 }], cast: { foe: rill(0.95, { d: 0.7, dim: 0.5 }), near: k.back(-0.35, { d: -0.6, face: 1, dim: 0.12, blur: 0.6 }) } }) }),
      say('Rill', 'I’m not asking to sit.', { who: 'foe', shot: shot('newFire', faceCam(rill(0), 0.46, -0.25), { fire: [{ x: -0.8, d: -0.3, s: 0.6 }], cast: { foe: rill(0, { bow: 6 }) } }) }),
      tell('I moved over.', { hold: 5200, shot: k.make('newFire', { x: 0, y: 1.3, h: 3.6, w: 3.4 }, { via: 'dissolve', viaMs: 1300, hz: 0.45, fire: [{ x: 0.35, s: 0.75 }], cast: { me: k.meBody(-0.95, { pose: 'kneel', dim: 0.8 }), foe: { art: 'body:mahery-bear', x: -0.32, d: 0.2, face: 1, pose: 'kneel', dim: 0.8 }, mate: k.mate(-1.75, { d: 0.5, dim: 0.8 }) }, plates: [{ id: 'lodge', x: 1.75, d: 1.9, h: 2 }] }), acts: [cue('hope', 700, 0.9)] }),
      tell('I could have stayed there. But there was a thing I had seen, and said that I had not.', { shot: shot('newFire', faceCam(k.me(0), 0.46, 0.2), { fire: [{ x: 0.8, d: -0.3, s: 0.6 }], cast: { me: k.me(0) }, to: faceCam(k.me(0), 0.28, 0.08), ms: 7500 }) }),
    ];
  },
};
