import { ROAD_VOICES, STAY_VOICES, type RoadSlot } from '../../data/roadVoices';
import { at, cue, double, face, film, gripped, hush, on, say, stand, tell, type Beat, type Frame, type Kit } from '../kit';
import type { Actor } from '../puppets';
import type { Direction, Shot } from '../types';
import { afterwards } from './after';

// The last chapter, and the two ways it can end. Yorrun is on his knees where Orren once stood,
// and Yorrun's son is watching from where Mahery once did. Killing him makes another Mahery;
// letting him go is what Orren died for. What was put down in the opening is picked up here: why
// Mahery was left alive, the end of what his father said to him, and a wolf that is not there.
// Mahery stands on the left of the great fire and Yorrun on the right of it, in every shot.

const CHIEF = 'Yorrun the Old Chief', SON = 'Yorrun’s son', WARRIOR = 'Clan Warrior';
const NEAR: Frame = [0.5, 0.44, 0.8], NEARER: Frame = [0.5, 0.42, 0.62];
const push = (from: Frame, end: Frame, ms = 6000) => ({ from, end, ms });
/** by the clan's fire on the night it is all about */
const fire = { look: 'filmFire' } as const, night = { look: 'filmNight' } as const;
const lines = (k: Kit, slot: RoadSlot, d: Direction = {}, ...more: Shot[]): Beat[] => ROAD_VOICES[k.a.id].final[slot].map((t, i) => k.mind(t, i ? { shot: more[i - 1] } : d));
const he = (text: string, d: Direction = {}): Beat => say(CHIEF, text, { who: 'yorrun', ...d });
const warrior = (text: string, d: Direction = {}): Beat => say(WARRIOR, text, { who: 'warrior', ...d });
const yorrun = (o: Parameters<typeof face>[3] = {}, x = 0.64) => face('yorrun', x, 'near', o);
/** beaten, and on his knees */
const beaten = { head: 14, lids: 0.35, gaze: [-0.4, 0.3] as [number, number], brow: 0.5 };
const down = (x = 0.68, h = 0.62, o: Parameters<typeof double>[4] = {}) => double('oldChief', x, h, [['death', 3, 1]], { look: -1, dark: 0.3, ...o });
/** Mahery standing over him, on the spot where a stranger once knelt in front of Orren */
const over = (k: Kit) => [down(0.7, 0.62, { y: 0.93 }), k.meAt(0.26, 0.92, { view: 'b', y: 1.1 })];
/** Yorrun's son in the doorway */
const onSon = (o: Parameters<typeof film>[1] = {}): Shot => film('f10', { ...fire, at: [0.61, 0.52], end: [0.56, 0.52, 0.62], from: [0.55, 0.52, 0.86], ...o });
/** the five he let live, small and dark against the last of the light */
const ridge = (view: 'f' | 'b' = 'f') => ([['sessik', 0.045, 0.14, 0.508], ['skarrow', 0.13, 0.155, 0.512], ['drevik', 0.105, 0.15, 0.52], ['vethra', 0.18, 0.14, 0.522], ['corvath', 0.255, 0.18, 0.532]] as const).map(([id, x, h, y]) => stand(id, x, h, { view: view === 'f' && id === 'drevik' ? 'q' : view, y, look: 1, dark: 0.85, glow: [0.9, 0.12, 0.05] }));

export const final = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5600, { music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter Six', title: 'The Open Hand' }, shot: k.away('f01', 'camp', [0.3, 1.02, 0.66], [0.46, 0.9, 0.36], { stop: 3600, fore: null, via: 'black', viaMs: 1500, from: [0.46, 0.56, 0.94], end: [0.52, 0.56, 0.86] }) }),
    tell('Home. Seven years, and it was smaller than I remembered.', { shot: on('camp', [k.me(0.46, 'near', { brow: 0.4, gaze: [0.4, 0], keys: [{ gaze: [-0.3, 0.1], at: 2600, ms: 700 }] })], { end: [0.47, 0.46, 0.86] }) }),
    ...lines(k, 'in', { shot: k.alone('camp', { gaze: [-0.4, 0], keys: [{ gaze: [0.5, 0.1], at: 1800, ms: 600 }] }) }),
    tell('I could see the fire from there. It was the same one. That was where my father stood, and that was where they held me.', {
      music: 'none', bed: { fire: 0.7, drone: 0.7 }, acts: [cue('beat', 1800, 0.6), cue('beat', 3000, 0.7)], shot: film('p06', { ...fire, memory: 0.5, via: 'dissolve', viaMs: 1500, from: [0.5, 0.54, 0.9], end: [0.5, 0.56, 0.6], ms: 10000 }),
    }),
    warrior(`Mahery. So ${/^[aeiou]/i.test(k.a.name) ? 'an' : 'a'} ${k.low} chose you. You were told never to come back.`, { music: 'none', bed: { wind: 0.6, drone: 0.7 }, shot: at('f01', 'camp', [stand('warrior', 0.86, 0.6, { y: 0.97, tint: [0.78, 0.84, 1.0, 0.5] }), stand('warrior', 0.7, 0.66, { y: 1.0 }), stand('warrior', 0.55, 0.58, { y: 0.96, tint: [1.12, 0.86, 0.62, 0.5] }), k.meAt(0.16, 0.9, { view: 'b', y: 1.2 })], { via: 'dissolve', viaMs: 700, from: [0.5, 0.54, 0.92], end: [0.52, 0.56, 0.84] }) }),
    k.mah('I am here for Yorrun. You do not have to die for him.', { shot: k.facing('camp', 'warrior', { brow: 0.1 }) }),
    warrior('If we let you past, he will kill us too. ...Please. Do not make us.', { hold: 4600, shot: on('camp', [face('warrior', 0.62, 'near', { brow: 1, gaze: [-0.3, 0.1], keys: [{ gaze: [0.6, 0.2], at: 1200, ms: 400 }, { gaze: [-0.3, 0], at: 2600, ms: 400 }] })], { end: [0.57, 0.46, 0.84] }), acts: [cue('drum', 1500, 0.8), cue('spears', 2600, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    warrior('We were all there that night. Any one of us could have said something. Nobody did.', { music: 'none', bed: { wind: 0.6 }, shot: on('camp', [face('warrior', 0.6, 'near', { head: 12, brow: 1, gaze: [0, 0.7], lids: 0.3 })], { via: 'black', end: [0.56, 0.46, 0.84] }) }),
    ...lines(k, 'won', { shot: at('f01', 'camp', [k.beside(0.2, 0.52, { look: 1, y: 0.86, head: 8 }), k.meAt(0.4, 0.54, { look: 1, y: 0.88, head: 14, gaze: [0.3, 0.7] }), double('clanWarrior', 0.7, 0.62, [['death', 5, 1]], { look: -1, y: 0.97, tint: [1.12, 0.84, 0.66, 0.4] })], { from: [0.5, 0.58, 0.86], end: [0.5, 0.64, 0.72] }) }),
    tell('Up on the ridge stood everyone I had let live. All five of them had followed me home.', { hold: 6000, acts: [cue('riser', 200, 0.6), cue('hope', 1500, 0.8)], shot: at('n-ridge', 'ridge', ridge(), { via: 'dissolve', viaMs: 1200, from: [0.4, 0.74, 0.5], end: [0.22, 0.42, 0.42], ms: 5200, ease: 'inOut' }) }),
    say('Sessik the Coiled', 'You have the good kind of bond. We came to see if you can stop. If you can’t, what are we?', { who: 'sessik', shot: on('ridge', [face('corvath', 0.92, 'mid', { soft: 0.5, dark: 0.4 }), face('sessik', 0.56, 'near', { look: -1, brow: 0.7 })], { end: [0.54, 0.46, 0.86] }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('Yorrun. In my head he had been a giant for seven years. He was an old man, standing by himself.', { music: 'none', bed: { fire: 0.8, drone: 0.6 }, hold: 5600, shot: at('n-fire', 'campfire', [stand('yorrun', 0.72, 0.4, { view: 'b', y: 0.86 }), k.meAt(0.27, 1.1, { view: 'b', y: 1.36, dark: 0.2 })], { via: 'black', viaMs: 1700, from: [0.5, 0.5, 1], end: [0.53, 0.52, 0.86], ms: 8000 }) }),
    he('Orren’s boy. I have been waiting for you.', { hold: 4600, shot: on('campfire', [yorrun({ head: 6, lids: 0.3, keys: [{ lids: 0, head: 0, at: 700, ms: 700 }] })], { end: [0.57, 0.46, 0.88] }) }),
    k.mah('You killed my father for sparing an honorable man. His wolf lay down beside him, and it never got up.', { hold: 6000, shot: k.facing('campfire', 'yorrun', { brow: -0.8 }) }),
    he('My father spared a man, too. In the spring that man came back, and he killed my wolf.', { hold: 6000, shot: on('campfire', [yorrun({ head: 8, lids: 0.3, gaze: [-0.2, 0.6], brow: 0.5 }, 0.6)], { from: [0.55, 0.46, 0.88], end: [0.57, 0.45, 0.7], ms: 8000 }) }),
    he('I held it until it was cold. I was younger than you are, and I have been alone in my own head ever since.', { voice: 'over', hold: 7600, bed: { wind: 0.5, heart: 0.4 }, acts: [cue('grief', 300, 0.9)], shot: at('n-path', 'valley', [double('oldChief', 0.6, 0.6, [['death', 3, 1]], { look: -1, y: 0.92, dark: 0.55 }), double('wolf', 0.47, 0.46, [['death', 5, 1]], { look: 1, y: 0.97, dark: 0.36 })], { memory: 0.4, desat: 0.35, fore: { what: 'grass', side: -1 }, via: 'dissolve', viaMs: 1100, from: [0.5, 0.6, 0.86], end: [0.51, 0.7, 0.56], ms: 8000 }) }),
    tell(`The ${k.low} moved in against my side. Neither of us said anything.`, { hold: 5000, bed: { fire: 0.8, drone: 0.6 }, shot: k.close2('campfire', { brow: 0.7, gaze: [0.2, 0.5], lids: 0.2 }, { via: 'dissolve', viaMs: 900, end: [0.48, 0.48, 0.86] }) }),
    he('And your honorable man came back, the same as ours did. He burned four of my camps. Count the dead, boy.', { shot: k.past('campfire', yorrun({ brow: -1 }, 0.67)) }),
    k.mah('That was Corvath. He left another tribe’s spears in the ashes. He is up on that ridge. Ask him. The man my father spared got his people to stop.', { shot: k.facing('campfire', 'yorrun', { brow: -0.2 }, push([0.46, 0.46, 0.9], [0.42, 0.45, 0.74], 8000)) }),
    ...lines(k, 'boss', { shot: k.loom('campfire', { keys: [{ gaze: [-0.6, 0.1], at: 1500, ms: 500 }] }) }),
    he('If that is true, I killed my best friend for nothing. ...So it is not true. Come here, boy.', { hold: 7600, shot: on('campfire', [yorrun({ gaze: [0, 0], y: 0.5, keys: [{ gaze: [0.2, 0.8], lids: 0.4, head: 8, brow: 0.8, at: 900, ms: 1100 }, { gaze: [-0.3, 0], lids: 0, head: 0, brow: -1, at: 4600, ms: 500 }] }, 0.56)], push([0.58, 0.48, 0.92], [0.57, 0.46, 0.76], 7600)), acts: [cue('grief', 500, 0.6)] }),
    tell('His son was standing in the doorway behind him. He was about to see what I had seen.', { hold: 5400, shot: onSon({ via: 'dissolve', viaMs: 700 }), acts: [cue('beat', 1400, 0.6), cue('beat', 2700, 0.6)] }),
    he('Let him watch. You watched, and look how strong it made you.', { hold: 5200, shot: onSon({ cast: [face('yorrun', 0.93, 'close', { view: 'b', look: -1, soft: 0.75, dark: 0.5 }), ...k.nape(0.16, { soft: 0.75, dark: 0.55 })], lit: 'campfire', via: 'dissolve', viaMs: 500, from: [0.555, 0.52, 0.98], end: [0.56, 0.52, 0.8], ms: 5200 }), acts: [cue('drum', 1300, 1), cue('drum', 2300, 1), cue('riser', 1800, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    hush(4000, { music: 'none', bed: { fire: 0.7 }, shot: at('n-fire', 'campfire', [double('oldChief', 0.74, 1.02, [['death', 0, 1], ['death', 1, 500], ['death', 2, 800], ['death', 3, 1150]], { look: -1, y: 1.0, dark: 0.3 }), knife(k, 0.4, 0.4, { x: -0.1, y: 0.4, keys: [{ x: 0.36, y: 0.48, at: 1500, ms: 1100 }] })], { via: 'white', viaMs: 700, from: [0.5, 0.52, 0.96], end: [0.54, 0.54, 0.86], ms: 5000 }), acts: [cue('fall', 1000, 0.9), cue('beat', 2700, 0.8)] }),
    he('Go on. This is what comes of letting a boy live.', { hold: 4600, shot: on('campfire', [yorrun({ ...beaten, gaze: [-0.5, -0.4] }, 0.6)], { end: [0.56, 0.46, 0.86] }) }),
    he('I should have killed you with him. I stood by that fire half the night with the knife in my hand, and I could not. It is the one soft thing I ever did.', { voice: 'over', bed: { fire: 0.6, drone: 0.4 }, shot: film('c3d', { ...fire, memory: 0.4, via: 'dissolve', viaMs: 1000, end: [0.53, 0.58, 0.82], ms: 10000 }) }),
    he('You never heard the end of it, did you? What he said to you. I was closer.', { shot: k.past('campfire', yorrun({ ...beaten, gaze: [-0.5, -0.4] }, 0.66), { via: 'dissolve', viaMs: 900 }), acts: [cue('beat', 1600, 0.6), cue('beat', 3000, 0.6)] }),
    say('Orren', 'Do not hate him for this, Mahery. He is only afraid.', { who: 'father', hold: 6400, bed: { fire: 0.4 }, shot: film('p08', { ...fire, memory: 0.5, via: 'dissolve', viaMs: 1200, ...push(NEAR, NEARER, 7000) }), acts: [cue('grief', 400, 1)] }),
    he('He had my knife at his throat, and he was sorry for me.', { hold: 5600, bed: { fire: 0.7 }, shot: on('campfire', [yorrun({ ...beaten, keys: [{ lids: 1, head: 20, at: 3000, ms: 1100 }] }, 0.6)], { via: 'dissolve', viaMs: 900, ...push([0.56, 0.46, 0.76], [0.58, 0.45, 0.6], 6000) }) }),
    he('A wolf says “enough”, and you stop. Mine had been dead for thirty years. There was nobody left to say it to me.', { hold: 7600, shot: at('n-fire', 'campfire', [down(0.76, 0.6, { y: 0.93 }), k.beside(0.36, 0.72, { look: 1, y: 0.96, dark: 0.3 }), k.meAt(0.2, 0.86, { view: 'b', y: 1.04, dark: 0.3 })], { via: 'dissolve', viaMs: 800, from: [0.5, 0.52, 0.98], end: [0.54, 0.56, 0.84], ms: 8000 }), acts: [cue('breath', 2600, 0.6)] }),
    hush(3600, { bed: { fire: 0.6, heart: 0.7 }, acts: [cue('breath', 900, 0.9)], shot: on('campfire', [yorrun({ ...beaten, y: 0.4, head: -12, lids: 1 }, 0.76), knife(k, 0.34, 0.6, { h: 0.5, keys: [{ x: 0.3, y: 0.9, roll: 48, at: 1300, ms: 2200 }] })], { via: 'dissolve', viaMs: 600, end: [0.5, 0.5, 0.88], ms: 4000 }) }),
    hush(4600, { shot: k.facing('campfire', 'yorrun', { brow: 0.5, gaze: [0.4, 0.3], keys: [{ lids: 0.9, at: 1700, ms: 700 }, { lids: 0, gaze: [0.7, -0.2], brow: 0.2, at: 3300, ms: 500 }] }, { from: [0.42, 0.46, 0.84], end: [0.39, 0.45, 0.66], ms: 5400 }), bed: { fire: 0.6, heart: 0.7 } }),
    tell('And his son was looking at me the way I once looked at him.', { hold: 5200, shot: onSon({ via: 'dissolve', viaMs: 600, from: [0.6, 0.55, 0.6], end: [0.63, 0.56, 0.4], ms: 5600 }), acts: [cue('beat', 1200, 0.7), cue('beat', 2500, 0.7)] }),
    tell(`The ${k.low} had stopped giving. Whatever I did now, I would do with my own hand.`, { hold: 6000, shot: k.loom('campfire', { look: -1, x: 0.64, gaze: [0.6, 0.1], keys: [{ gaze: [0, 0.8], head: 8, at: 2600, ms: 900 }] }, { via: 'dissolve', viaMs: 700 }) }),
    ...lines(k, 'after', { shot: k.two('campfire', { it: { x: k.a.id === 'eagle' ? 0.15 : 0.2, look: 1, gaze: [0.4, 0], ...k.kind }, him: { x: k.a.id === 'eagle' ? 0.76 : 0.68, look: 1, brow: 0.6 } }) }, on('campfire', [k.mate(0.44, 'near', { look: 1 })], { via: 'dissolve', viaMs: 700 })),
  ],
};

/** the last question, held for as long as the player needs */
export const choiceShot = (k: Kit): Shot => at('n-fire', 'campfire', over(k), { via: 'dissolve', viaMs: 1200, from: [0.52, 0.52, 0.94], end: [0.55, 0.55, 0.8], ms: 26000 });

/** his fist, with the knife in it */
function knife(k: Kit, x: number, y: number, o: Partial<Actor> = {}): Actor { return { who: `knife-${k.ME}`, view: 'f', x, y, h: 0.5, face: true, look: 1, roll: 33, light: [0.98, 0.78, 0.66], ...o }; }
/** twenty years on, by a fire under a tree: grey, and sitting down */
const oldFire = (k: Kit, clip: string, { warm, ...o }: NonNullable<Parameters<typeof film>[1]> & { warm?: boolean } = {}): Shot => at(clip, 'tree', [k.lying(0.3, 0.5, { look: 1, y: 0.9, dark: 0.3 }), k.meAt(0.17, 1.25, { ...(warm ? { look: 1, brow: 0.8, smile: 0.7, lids: 0.2, gaze: [0.4, 0] as [number, number], head: 3 } : { view: 'b' as const }), y: 1.62, age: 1, dark: 0.12 })], { look: 'filmNight', at: [0.62, 0.5], ...o });

export const kill = (k: Kit): Beat[] => [
  hush(3600, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: on('campfire', [k.me(0.5, 'close', { brow: -1, look: 1 })], { from: [0.5, 0.44, 0.7], end: [0.52, 0.44, 0.44], ms: 3400, roll: 2, rollTo: 9 }), acts: [cue('riser', 700, 1), cue('blade', 2700, 1), { do: 'fade', v: 1, ms: 60, at: 2760 }, cue('boom', 2760, 1)] }),
  tell(`I killed him with my own hand. The ${k.low} gave me nothing for it. That was the human half.`, { hold: 6800, bed: { fire: 0.6 }, shot: at('n-fire', 'campfire', [double('oldChief', 0.78, 0.6, [['death', 5, 1]], { look: -1, y: 0.96, dark: 0.65 }), k.beside(0.26, 0.6, { look: 1 }), k.meAt(0.56, 0.64, { look: 1, head: 14, y: 0.97 })], { via: 'black', viaMs: 1500, from: [0.5, 0.54, 0.86], end: [0.46, 0.54, 0.96], ms: 8000 }) }),
  tell(`I waited to feel better. Then I waited to hear the ${k.low}. It has not spoken since.`, { hold: 7000, shot: on('campfire', [k.mate(0.2, 'near', { look: -1, soft: 0.3, dark: 0.3, ...k.kind }), k.me(0.6, 'near', { look: 1, lids: 0.3, gaze: [0, 0.6], brow: 0.5, keys: [{ gaze: [-0.8, 0.2], at: 3000, ms: 800 }] })], { via: 'dissolve', viaMs: 1200, end: [0.52, 0.46, 0.84], desat: 0.35 }) }),
  tell('Then the clan knelt. They were used to being afraid of somebody. They gave me his place at the fire, and it was as quiet there for me as it had been for him.', { bed: { fire: 0.7, drone: 0.5 }, acts: [cue('drum', 2600, 0.7)], shot: at('k02', 'campfire', [k.meAt(0.51, 0.6, { view: 'b', y: 1.04 })], { via: 'dissolve', viaMs: 1200, end: [0.5, 0.56, 0.84] }) }),
  tell('And Yorrun’s son had seen all of it. I knew the look on his face. I had worn it for seven years.', { hold: 7000, shot: onSon({ from: [0.6, 0.55, 0.6], end: [0.63, 0.56, 0.32], ms: 7500 }), acts: [cue('beat', 1800, 0.7), cue('beat', 3100, 0.7), cue('beat', 4400, 0.8)] }),
  tell('Twenty years later, a young man sat down at my fire.', { bed: { fire: 0.8, night: 0.6 }, hold: 5600, shot: oldFire(k, 'k04', { via: 'black', viaMs: 2200, end: [0.5, 0.56, 0.84] }) }),
  say(SON, 'You are Mahery. You killed my father.', { who: 'sonman', hold: 5000, shot: film('k05', { ...night }), acts: [cue('beat', 900, 0.6), cue('beat', 2300, 0.7), cue('sting', 2600, 0.6)] }),
  hush(3400, { bed: { fire: 0.7, heart: 1 }, shot: film('k06', { ...fire, via: 'dissolve', viaMs: 500, ms: 4000 }) }),
  k.mah('I know. I have been waiting for you.', { hold: 5200, bed: { fire: 0.5, heart: 1.2 }, shot: on('tree', [k.me(0.5, 'near', { view: 'f', lids: 0.25, brow: 0.5, age: 1 })], { from: [0.5, 0.46, 0.9], end: [0.5, 0.45, 0.7], ms: 5200 }), acts: [cue('riser', 2200, 1)] }),
  tell('I put my knife down and held out my hand. What he did with it is another story.', { hold: 8200, bed: { fire: 0.6, heart: 0.8 }, shot: on('tree', [k.myHand(0.1, 0.62, 'open', { keys: [{ x: 0.42, y: 0.55, at: 300, ms: 2200 }] })], { via: 'dissolve', viaMs: 900, end: [0.52, 0.5, 0.86], ms: 9000 }), acts: [cue('beat', 3400, 0.7), cue('beat', 4900, 0.8), { do: 'fade', v: 1, ms: 50, at: 7600 }, cue('boom', 7600, 1)] }),
  ...afterwards(k, 'kill'),
];

export const banish = (k: Kit): Beat[] => [
  hush(3600, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: on('campfire', [k.me(0.5, 'close', { brow: -1, look: 1, keys: [{ lids: 1, brow: 0.4, at: 900, ms: 700 }, { lids: 0, at: 2500, ms: 500 }] })], { from: [0.52, 0.44, 0.5], end: [0.5, 0.45, 0.74], ms: 3000, roll: 7, rollTo: 0, ease: 'inOut' }), acts: [cue('riser', 300, 0.7), cue('breath', 1500, 1.4)] }),
  tell('I put the knife down, and I held out my hand, the way my father did.', { bed: { fire: 0.7 }, hold: 6400, shot: on('campfire', [k.myHand(0.12, 0.6, 'open', { keys: [{ x: 0.46, y: 0.55, at: 300, ms: 2200 }] })], { via: 'dissolve', viaMs: 1000, end: [0.52, 0.52, 0.86], ms: 9000 }), acts: [cue('beat', 3600, 0.5), cue('beat', 5200, 0.5)] }),
  k.mah('Get up, Yorrun. Enough people have died.', { music: 'camp', hold: 4400, shot: k.facing('campfire', 'yorrun', { brow: 0.8, lids: 0.12 }) }),
  he('I would never have done this for you.', { hold: 3800, shot: on('campfire', [yorrun({ ...beaten, brow: 0.6 }, 0.6)], push([0.56, 0.46, 0.84], [0.57, 0.45, 0.7], 4000)) }),
  k.mah('You did. Once. So now you walk, the way I did, and you do not come back.', { shot: k.facing('campfire', 'yorrun', { brow: 0.7, lids: 0.15, keys: [{ gaze: [0.1, 0.6], lids: 0.4, at: 900, ms: 500 }, { gaze: [0.4, 0], lids: 0.1, brow: 0.5, at: 2600, ms: 600 }] }, push([0.44, 0.46, 0.9], [0.4, 0.45, 0.72], 8000)) }),
  he('Why?', { hold: 3000, shot: k.past('campfire', yorrun({ head: -4, gaze: [-0.4, -0.3], brow: 0.6 }, 0.66)) }),
  k.mah('Because your son is watching.', { hold: 5000, shot: onSon({ via: 'dissolve', viaMs: 500, from: [0.62, 0.55, 0.5], end: [0.6, 0.54, 0.62], ms: 5200 }), voice: 'over', acts: [cue('hope', 700, 1)] }),
  tell('He took my hand.', { hold: 5600, bed: { fire: 0.7 }, shot: on('campfire', gripped(k.ME, 'yorrun', { come: 500, meet: 2300 }), { via: 'dissolve', viaMs: 800, end: [0.51, 0.5, 0.8], ms: 6000 }), acts: [cue('hope', 1900, 1)] }),
  tell('Before he went, he said something to his son. I was not close enough to hear it. I did not ask.', { hold: 7600, bed: { fire: 0.6, wind: 0.3 }, shot: film('n-bye', { ...fire, at: [0.69, 0.5], lit: 'campfire', cast: [double('oldChief', 0.8, 0.82, [['death', 3, 1]], { look: -1, y: 0.94, dark: 0.42, keys: [{ y: 0.95, at: 300, ms: 2200 }] }), ...k.nape(0.1, { soft: 0.8, dark: 0.6 })], via: 'dissolve', viaMs: 900, from: [0.56, 0.52, 0.96], end: [0.57, 0.53, 0.9], ms: 7600 }), acts: [cue('grief', 900, 0.5)] }),
  tell('At first light he walked out, by the same path I had. At the edge of the grass he stopped, and tilted his head. A long way off, a wolf was calling.', { hold: 9500, bed: { wind: 0.6 }, shot: at('n-path', 'valley', [stand('yorrun', 0.512, 0.44, { view: 'b', y: 0.97, walk: 1, shadow: 1.2, dark: 0.55, light: [0.9, 0.8, 0.76], rim: [1, 0.72, 0.34], keys: [{ x: 0.528, h: 0.27, y: 0.8, walk: 1, at: 0, ms: 4600 }, { walk: 0, at: 4700, ms: 300 }, { head: 13, at: 6000, ms: 900 }] })], { via: 'dissolve', viaMs: 1400, from: [0.5, 0.56, 0.84], end: [0.5, 0.56, 0.7], ms: 10000 }), acts: [cue('steps', 300, 0.7), cue('steps', 2500, 0.6), { do: 'cue', cue: 'call:wolf', at: 5400, v: 0.45 }] }),
  tell('The clan had no chief now, so they knelt to me. It was all they knew.', { hold: 5200, bed: { fire: 0.7 }, shot: at('n-kneel', 'dawn', [k.meAt(0.51, 0.6, { view: 'b', y: 1.04 })], { via: 'dissolve', viaMs: 1200, end: [0.5, 0.56, 0.86] }) }),
  tell('I told them to get up. I would lead them, but nobody was going to kneel. Then somebody put wood on the fire, and his son came and sat down next to me.', { hold: 8600, bed: { fire: 0.9 }, shot: at('n-sit', 'dawn', [k.meAt(0.56, 1.06, { y: 1.47, look: 1, only: [0, 2], far: [16, 62, 8], brow: 0.6, gaze: [0.5, 0.3], keys: [{ head: 7, gaze: [0.6, 0.5], at: 3500, ms: 1200 }] }), { who: 'fore-rug', view: 'f', x: 0.55, y: 0.95, h: 0.27, face: true, look: 1 }, k.meAt(0.56, 1.06, { y: 1.47, look: 1, only: [1], near: [16, 62, 8], shadow: 0 })], { fore: null, at: [0.69, 0.5], via: 'dissolve', viaMs: 1300, from: [0.45, 0.46, 0.9], end: [0.5, 0.43, 0.76], ms: 9000 }) }),
  k.mind(STAY_VOICES[k.a.id], { hold: 5200, acts: [k.call(0, 0.4)], shot: k.two('dawn', { him: { brow: 0.6, smile: 0.4, keys: [{ gaze: [0.7, 0.1], at: 900, ms: 500 }] }, it: { gaze: [0.4, 0.1], lids: 0.2, brow: 0.6 }, via: 'dissolve', viaMs: 900 }) }),
  tell('That was twenty years ago. He is grown now. He has never had to kill anyone.', { bed: { fire: 0.8, night: 0.6 }, hold: 6600, shot: oldFire(k, 'e07', { warm: true,  via: 'black', viaMs: 2200, from: [0.5, 0.5, 1], end: [0.52, 0.56, 0.82] }) }),
  tell('My father wanted it to stop before it got to me. It was late. But it stopped.', { hold: 6800, shot: film('e07', { ...night, via: 'dissolve', viaMs: 900, from: [0.76, 0.52, 0.5], end: [0.78, 0.52, 0.42] }) }),
  tell('I used to say that Yorrun killed two people that night. I was wrong about one of them.', { hold: 8000, music: 'theme', shot: at('g12', 'valley', [k.beside(0.8, 0.36, { look: -1, y: 0.95 }), k.meAt(0.64, 0.4, { view: 'b', y: 0.97, age: 1 })], { via: 'dissolve', viaMs: 1300, from: [0.5, 0.56, 0.78], end: [0.5, 0.5, 1], ms: 9000 }), acts: [cue('hope', 600, 1)] }),
  ...afterwards(k, 'banish'),
];
