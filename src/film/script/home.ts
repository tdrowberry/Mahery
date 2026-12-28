import { ROAD_VOICES, type RoadSlot } from '../../data/roadVoices';
import { cue, film, hush, say, tell, type Beat, type Kit } from '../kit';
import type { Direction, Shot } from '../types';
import { afterwards } from './after';

// The last chapter, and the two ways it can end. Yorrun is on his knees where Orren once stood,
// and Yorrun's son is watching from where Mahery once did. Killing him makes another Mahery;
// letting him go is what Orren died for. What was put down in the opening is picked up here: why
// Mahery was left alive, and the end of what his father said to him.

const CHIEF = 'Yorrun the Old Chief', SON = 'Yorrun’s son';
type Frame = [number, number, number];
const NEAR: Frame = [0.5, 0.44, 0.8], NEARER: Frame = [0.5, 0.42, 0.62], CLOSE: Frame = [0.5, 0.42, 0.5];
const push = (from: Frame, end: Frame, ms = 6000) => ({ from, end, ms });
/** by the clan's fire, tonight and on the night it is all about */
const fire = { look: 'filmFire' } as const, night = { look: 'filmNight' } as const;
const lines = (k: Kit, slot: RoadSlot, d: Direction = {}): Beat[] => ROAD_VOICES[k.a.id].final[slot].map((t, i) => k.mind(t, i ? {} : d));
const he = (text: string, d: Direction = {}): Beat => say(CHIEF, text, { who: 'foe', ...d });
/** Yorrun's son in the doorway */
const onSon = (o: Parameters<typeof film>[1] = {}): Shot => film('f10', { ...fire, end: [0.5, 0.46, 0.7], ...o });

export const final = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5600, { music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter Six', title: 'The Open Hand' }, shot: film('f01', { via: 'black', viaMs: 1500, end: [0.5, 0.56, 0.8] }) }),
    tell('Home. Seven years, and it was smaller than I remembered.', { shot: film('f02') }),
    ...lines(k, 'in', { shot: k.beast('day') }),
    tell('I could see the fire from there. It was the same one. That was where my father stood, and that was where they held me.', {
      music: 'none', bed: { fire: 0.7, drone: 0.7 }, acts: [cue('beat', 1800, 0.6), cue('beat', 3000, 0.7)], shot: film('p06', { ...fire, memory: 0.5, via: 'dissolve', viaMs: 1500, from: [0.5, 0.54, 0.9], end: [0.5, 0.56, 0.6], ms: 10000 }),
    }),
    tell('Most of me had never left it. Tonight I was going to kill Yorrun beside that fire, and then it would be over.', { bed: { wind: 0.6, heart: 0.8 }, shot: film('f02', { via: 'dissolve', viaMs: 900, ...push(NEAR, NEARER, 7000) }), acts: [cue('drum', 2800, 0.9)] }),
    say('Clan Warrior', 'Mahery. You were told never to come back.', { who: 'foe', music: 'none', bed: { wind: 0.6, drone: 0.7 }, shot: film('f04') }),
    k.mah('I am here for Yorrun. You do not have to die for him.', { shot: film('f02', push([0.5, 0.45, 0.92], NEAR)) }),
    say('Clan Warrior', 'If we let you past, he will kill us too. ...Please. Do not make us.', { who: 'foe', hold: 4400, shot: film('f05'), acts: [cue('drum', 1500, 0.8), cue('spears', 2100, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    say('Clan Warrior', 'We were all there that night. Any one of us could have said something. Nobody did.', { who: 'foe', music: 'none', bed: { wind: 0.6 }, shot: film('f05', { via: 'black' }) }),
    ...lines(k, 'won', { shot: k.beast('day') }),
    tell('Up on the ridge stood everyone I had let live. All five of them had followed me home.', { hold: 7000, acts: [cue('riser', 200, 0.6), cue('hope', 1500, 1)], shot: film('f06', { via: 'dissolve', viaMs: 1200, end: [0.5, 0.46, 0.82] }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('Yorrun. In my head he had been a giant for seven years. He was an old man, sitting by himself.', { music: 'none', bed: { fire: 0.8, drone: 0.6 }, hold: 5600, shot: film('f07', { ...fire, via: 'black', viaMs: 1700, end: [0.55, 0.5, 0.74] }) }),
    he('Orren’s boy. I have been waiting for you.', { shot: film('f08', { ...fire }) }),
    k.mah('You killed my father for being kind to somebody.', { shot: film('f09', { ...fire }) }),
    he('And that somebody came back and burned nine of my camps. Count the dead, boy. Then tell me about kindness.', { shot: film('f08', { ...fire, ...push([0.5, 0.45, 0.9], NEAR, 7000) }) }),
    k.mah('He came back to say thank you. You had put the man he came to thank in the ground.', { shot: film('f09', { ...fire, ...push(NEAR, NEARER) }) }),
    he('...Yes. I have had seven years to think about that. I would do it again.', { hold: 5000, shot: film('f08', { ...fire, ...push([0.5, 0.43, 0.7], CLOSE) }), acts: [cue('grief', 500, 0.6)] }),
    ...lines(k, 'boss', { shot: k.beast('night', { ...fire }) }),
    tell('His son was standing in the doorway behind him. He was about to see what I had seen.', { shot: onSon(), acts: [cue('beat', 1400, 0.6), cue('beat', 2700, 0.6)] }),
    he('Let him watch. You watched, and look how strong it made you.', { hold: 5200, shot: film('f11', { ...fire, end: [0.5, 0.48, 0.84] }), acts: [cue('drum', 1300, 1), cue('drum', 2300, 1), cue('riser', 1800, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    hush(3800, { music: 'none', bed: { fire: 0.7 }, shot: film('f12', { ...fire, via: 'white', viaMs: 700 }), acts: [cue('fall', 900, 0.9)] }),
    he('Go on. This is what comes of letting a boy live.', { hold: 4600, shot: film('f14', { ...fire }) }),
    he('I should have killed you with him. I stood by that fire half the night with the knife in my hand, and I could not. It is the one soft thing I ever did.', { voice: 'over', bed: { fire: 0.6, drone: 0.4 }, shot: film('c3d', { ...fire, memory: 0.4, via: 'dissolve', viaMs: 1000, end: [0.5, 0.44, 0.76], ms: 10000 }) }),
    he('You never heard the end of it, did you? What he said to you. I was closer.', { shot: film('f14', { ...fire, via: 'dissolve', viaMs: 900, ...push(NEAR, NEARER, 7000) }), acts: [cue('beat', 1600, 0.6), cue('beat', 3000, 0.6)] }),
    say('Orren', 'Do not hate him for this, Mahery. He is only afraid.', { who: 'father', hold: 6400, bed: { fire: 0.4 }, shot: film('p08', { ...fire, memory: 0.5, via: 'dissolve', viaMs: 1200, ...push(NEAR, NEARER, 7000) }), acts: [cue('grief', 400, 1)] }),
    he('He had my knife at his throat, and he was sorry for me.', { hold: 5400, bed: { fire: 0.7 }, shot: film('f14', { ...fire, via: 'dissolve', viaMs: 900, ...push(NEARER, CLOSE, 6000) }) }),
    tell('I had wanted this for seven years. He was on his knees in front of me, the way Corvath had knelt in front of my father.', { shot: film('f13', { ...fire, end: [0.5, 0.48, 0.8], ms: 10000 }) }),
    tell('And his son was looking at me the way I once looked at him.', { hold: 5200, shot: onSon(push([0.5, 0.46, 0.82], [0.5, 0.44, 0.56])), acts: [cue('beat', 1200, 0.7), cue('beat', 2500, 0.7)] }),
    ...lines(k, 'after', { shot: k.beast('night', { ...fire }) }),
  ],
};

/** the last question, held for as long as the player needs */
export const choiceShot = (_k: Kit): Shot => film('f13', { ...fire, via: 'dissolve', viaMs: 1200, end: [0.5, 0.48, 0.8], ms: 26000 });

export const kill = (k: Kit): Beat[] => [
  hush(3600, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: film('f15', { ...fire, end: [0.5, 0.5, 0.8], ms: 3400 }), acts: [cue('riser', 700, 1), cue('blade', 2700, 1), { do: 'fade', v: 1, ms: 60, at: 2760 }, cue('boom', 2760, 1)] }),
  tell('I killed him. It was quick.', { hold: 4200, bed: { fire: 0.6 }, shot: film('p11', { ...night, from: [0.5, 0.5, 0.9] }) }),
  tell('I waited to feel better. Then I waited to feel anything.', { hold: 6000, shot: film('k01', { ...night, via: 'black', viaMs: 1500, end: [0.5, 0.43, 0.8] }) }),
  tell('Then the clan knelt. They were used to being afraid of somebody. They put his paint on my face.', { bed: { fire: 0.7, drone: 0.5 }, acts: [cue('drum', 2600, 0.7)], shot: film('k02', { ...fire, via: 'dissolve', viaMs: 1200 }) }),
  tell('Up on the ridge, the people I had let live turned round and went away.', { hold: 6200, shot: film('k03', { via: 'dissolve', viaMs: 1300, desat: 0.25 }), acts: [cue('grief', 600, 1)] }),
  tell('And Yorrun’s son had seen all of it. I knew the look on his face. I had worn it for seven years.', { hold: 7000, shot: onSon({ ...push([0.5, 0.45, 0.7], [0.5, 0.4, 0.36], 7500) }), acts: [cue('beat', 1800, 0.7), cue('beat', 3100, 0.7), cue('beat', 4400, 0.8)] }),
  tell('Twenty years later, a young man sat down at my fire.', { bed: { fire: 0.8, night: 0.6 }, hold: 5600, shot: film('k04', { ...night, via: 'black', viaMs: 2200, end: [0.5, 0.56, 0.78] }) }),
  say(SON, 'You are Mahery. You killed my father.', { who: 'boy', hold: 4800, shot: film('k05', { ...fire }), acts: [cue('beat', 900, 0.6), cue('beat', 2300, 0.7), cue('sting', 2600, 0.6)] }),
  hush(3400, { bed: { fire: 0.7, heart: 1 }, shot: film('k06', { ...fire, via: 'dissolve', viaMs: 500, ms: 4000 }) }),
  k.mah('I know. I have been waiting for you.', { hold: 5200, bed: { fire: 0.5, heart: 1.2 }, shot: film('k07', { ...fire, end: [0.5, 0.42, 0.7], ms: 5200 }), acts: [cue('riser', 2200, 1)] }),
  hush(2400, { bed: {}, shot: film('p11', { ...night }), acts: [{ do: 'fade', v: 1, ms: 40 }, cue('boom', 0, 1.1)] }),
  hush(6400, { music: 'theme', card: { title: 'Mahery', sub: 'It goes on', style: 'end' }, shot: film('p11', { ...night, via: 'black', viaMs: 1200 }) }),
  ...afterwards(k, 'kill'),
];

export const banish = (k: Kit): Beat[] => [
  hush(3400, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: film('f15', { ...fire, from: [0.5, 0.5, 0.82], end: [0.5, 0.5, 1], ms: 3600 }), acts: [cue('riser', 300, 0.7), cue('breath', 1500, 1.4)] }),
  tell('I put the knife down, and I held out my hand, the way my father did.', { bed: { fire: 0.7 }, hold: 5000, shot: film('p04', { ...night, via: 'dissolve', viaMs: 1000, memory: 0.5, rain: 0.4 }) }),
  k.mah('Get up, Yorrun. Enough people have died tonight.', { music: 'camp', hold: 4400, shot: film('e01', { ...fire, via: 'dissolve', viaMs: 800 }) }),
  he('I would never have done this for you.', { hold: 3800, shot: film('f14', { ...fire, ...push(NEAR, NEARER, 4000) }) }),
  k.mah('You did. Once. So now you walk, the way I did. You go tonight, and you do not come back.', { shot: film('e01', { ...fire, ...push([0.5, 0.42, 0.84], [0.5, 0.4, 0.66], 8000) }) }),
  k.mah('Take this. It is full. There are people past the white rocks who will let you sit at their fire. Nobody told me that when it was my turn.', { shot: film('e02', { ...fire }) }),
  he('Why?', { hold: 3000, shot: film('e03', { ...fire }) }),
  k.mah('Because your son is watching.', { hold: 4800, shot: film('e01', { ...fire, ...push([0.5, 0.4, 0.7], [0.5, 0.38, 0.5], 5000) }), acts: [cue('hope', 700, 1)] }),
  tell('He walked out by the same path I had.', { hold: 6200, bed: { wind: 0.6 }, shot: film('e04', { via: 'dissolve', viaMs: 1400, from: [0.5, 0.54, 0.84], end: [0.5, 0.5, 1] }), acts: [cue('steps', 300, 0.7), cue('steps', 2500, 0.6), cue('steps', 4700, 0.4)] }),
  tell('Up on the ridge, the people I had let live moved over, and let him through.', { hold: 7200, shot: film('e05', { via: 'dissolve', viaMs: 1300 }) }),
  tell('Then somebody put wood on the fire, and we all sat down. His son sat next to me.', { hold: 6800, bed: { fire: 0.9 }, shot: film('e06', { ...fire, via: 'dissolve', viaMs: 1300 }) }),
  tell('That was twenty years ago. He is grown now. He has never had to kill anyone.', { bed: { fire: 0.8, night: 0.6 }, hold: 6600, shot: film('e07', { ...fire, via: 'black', viaMs: 2200, end: [0.5, 0.56, 0.8] }) }),
  tell('My father wanted it to stop before it got to me. It was late. But it stopped.', { hold: 6800, shot: film('e08', { ...fire }) }),
  tell('I used to say that Yorrun killed two people that night. I was wrong about one of them.', { hold: 7000 }),
  hush(7000, { music: 'theme', bed: { wind: 0.4 }, acts: [cue('hope', 600, 1), cue('steps', 500, 0.5)], shot: film('e09', { via: 'black', viaMs: 2000, from: [0.5, 0.58, 0.8], end: [0.5, 0.5, 1], ms: 12000 }) }),
  hush(6000, { card: { title: 'Mahery', sub: 'It stops here', style: 'end' }, acts: [cue('title', 0, 0.8), { do: 'fade', v: 1, ms: 1300, at: 4700 }] }),
  ...afterwards(k, 'banish'),
];
