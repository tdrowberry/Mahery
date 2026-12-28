import { ROAD_VOICES, type RoadSlot } from '../../data/roadVoices';
import { cue, film, hush, say, tell, type Beat, type Kit } from '../kit';
import type { Direction, Shot } from '../types';
import { afterwards } from './after';

// The last chapter, and the two ways it can end. Yorrun is on his knees where Orren once stood,
// and Yorrun's son is watching from where Mahery once did. Killing him makes another Mahery;
// letting him go is what Orren died for.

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
    hush(5600, { music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter Six', title: 'Blood Answers Blood' }, shot: film('f01', { via: 'black', viaMs: 1500, end: [0.5, 0.56, 0.8] }) }),
    tell('Home. Seven years, and it was smaller than I remembered.', { shot: film('f02') }),
    ...lines(k, 'in', { shot: k.beast('day') }),
    tell('I could see the fire from there. It was the same one. That was where they stood my father, and that was where they made me watch.', {
      music: 'none', bed: { fire: 0.7, drone: 0.7 }, acts: [cue('beat', 1800, 0.6), cue('beat', 3000, 0.7)], shot: film('p06', { ...fire, memory: 0.5, via: 'dissolve', viaMs: 1500, from: [0.5, 0.54, 0.9], end: [0.5, 0.56, 0.6], ms: 10000 }),
    }),
    tell('Yorrun had killed him there. Tonight I was going to do the same to Yorrun.', { bed: { wind: 0.6, heart: 0.8 }, shot: film('f02', { via: 'dissolve', viaMs: 900, ...push(NEAR, NEARER, 7000) }), acts: [cue('drum', 2800, 0.9)] }),
    say('Clan Warrior', 'Mahery. You were told never to come back.', { who: 'foe', music: 'none', bed: { wind: 0.6, drone: 0.7 }, shot: film('f04') }),
    k.mah('I am here for Yorrun. You do not have to die for him.', { shot: film('f02', push([0.5, 0.45, 0.92], NEAR)) }),
    say('Clan Warrior', 'It is the law. ...Please. Do not make us.', { who: 'foe', hold: 4400, shot: film('f05'), acts: [cue('drum', 1500, 0.8), cue('spears', 2100, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    say('Clan Warrior', 'We were all there that night. We did nothing. I am sorry.', { who: 'foe', music: 'none', bed: { wind: 0.6 }, shot: film('f05', { via: 'black' }) }),
    ...lines(k, 'won', { shot: k.beast('day') }),
    tell('Up on the ridge stood everyone I had let live. All five of them had followed me home.', { hold: 7000, acts: [cue('riser', 200, 0.6), cue('hope', 1500, 1)], shot: film('f06', { via: 'dissolve', viaMs: 1200, end: [0.5, 0.46, 0.82] }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('Yorrun. He had got old. Nobody had told me that he would.', { music: 'none', bed: { fire: 0.8, drone: 0.6 }, hold: 5600, shot: film('f07', { ...fire, via: 'black', viaMs: 1700, end: [0.55, 0.5, 0.74] }) }),
    he('Orren’s boy. I wondered how long it would take you.', { shot: film('f08', { ...fire }) }),
    k.mah('You killed my father for letting a man live.', { shot: film('f09', { ...fire }) }),
    he('And that man came back and burned nine of my camps. That is why we have the law.', { shot: film('f08', { ...fire, ...push([0.5, 0.45, 0.9], NEAR, 7000) }) }),
    k.mah('He burned them because you killed my father.', { shot: film('f09', { ...fire, ...push(NEAR, NEARER) }) }),
    he('...Yes. I have had seven years to think about that.', { hold: 5000, shot: film('f08', { ...fire, ...push([0.5, 0.43, 0.7], CLOSE) }), acts: [cue('grief', 500, 0.6)] }),
    ...lines(k, 'boss', { shot: k.beast('night', { ...fire }) }),
    tell('His son was standing in the doorway behind him. He was about to watch what I had watched.', { shot: onSon(), acts: [cue('beat', 1400, 0.6), cue('beat', 2700, 0.6)] }),
    he('Let him watch. You did. Blood answers blood.', { hold: 5200, shot: film('f11', { ...fire, end: [0.5, 0.48, 0.84] }), acts: [cue('drum', 1300, 1), cue('drum', 2300, 1), cue('riser', 1800, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    hush(3800, { music: 'none', bed: { fire: 0.7 }, shot: film('f12', { ...fire, via: 'white', viaMs: 700 }), acts: [cue('fall', 900, 0.9)] }),
    he('Do it, then. It is the law.', { hold: 3800, shot: film('f14', { ...fire }) }),
    tell('This was what I had wanted for seven years. He was on his knees in front of me, the way Corvath had been in front of my father.', { shot: film('f13', { ...fire, end: [0.5, 0.48, 0.8], ms: 10000 }) }),
    tell('And his son was looking at me the way I once looked at him.', { hold: 5200, shot: onSon(push([0.5, 0.46, 0.82], [0.5, 0.44, 0.56])), acts: [cue('beat', 1200, 0.7), cue('beat', 2500, 0.7)] }),
    ...lines(k, 'after', { shot: k.beast('night', { ...fire }) }),
  ],
};

/** the last question, held for as long as the player needs */
export const choiceShot = (_k: Kit): Shot => film('f13', { ...fire, via: 'dissolve', viaMs: 1200, end: [0.5, 0.48, 0.8], ms: 26000 });

export const kill = (k: Kit): Beat[] => [
  hush(3600, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: film('f15', { ...fire, end: [0.5, 0.5, 0.8], ms: 3400 }), acts: [cue('riser', 700, 1), cue('blade', 2700, 1), { do: 'fade', v: 1, ms: 60, at: 2760 }, cue('boom', 2760, 1)] }),
  tell('I killed him. It was quick.', { hold: 4200, bed: { fire: 0.6 }, shot: film('p11', { ...night, from: [0.5, 0.5, 0.9] }) }),
  tell('I had thought I would feel better. I did not feel anything.', { hold: 6000, shot: film('k01', { ...night, via: 'black', viaMs: 1500, end: [0.5, 0.43, 0.8] }) }),
  tell('The clan knelt. I had done what the law said, so now I was their chief. They put his paint on my face.', { bed: { fire: 0.7, drone: 0.5 }, acts: [cue('drum', 2600, 0.7)], shot: film('k02', { ...fire, via: 'dissolve', viaMs: 1200 }) }),
  tell('Up on the ridge, the people I had let live turned round and went away.', { hold: 6200, shot: film('k03', { via: 'dissolve', viaMs: 1300, desat: 0.25 }), acts: [cue('grief', 600, 1)] }),
  tell('And Yorrun’s son had seen all of it. I knew the look on his face. It used to be mine.', { hold: 7000, shot: onSon({ ...push([0.5, 0.45, 0.7], [0.5, 0.4, 0.36], 7500) }), acts: [cue('beat', 1800, 0.7), cue('beat', 3100, 0.7), cue('beat', 4400, 0.8)] }),
  tell('Twenty years later, a young man sat down at my fire.', { bed: { fire: 0.8, night: 0.6 }, hold: 5600, shot: film('k04', { ...night, via: 'black', viaMs: 2200, end: [0.5, 0.56, 0.78] }) }),
  say(SON, 'You are Mahery. You killed my father.', { who: 'boy', hold: 4800, shot: film('k05', { ...fire }), acts: [cue('beat', 900, 0.6), cue('beat', 2300, 0.7), cue('sting', 2600, 0.6)] }),
  hush(3400, { bed: { fire: 0.7, heart: 1 }, shot: film('k06', { ...fire, via: 'dissolve', viaMs: 500, ms: 4000 }) }),
  k.mah('I know. I have been waiting for you.', { hold: 5200, bed: { fire: 0.5, heart: 1.2 }, shot: film('k07', { ...fire, end: [0.5, 0.42, 0.7], ms: 5200 }), acts: [cue('riser', 2200, 1)] }),
  hush(2400, { bed: {}, shot: film('p11', { ...night }), acts: [{ do: 'fade', v: 1, ms: 40 }, cue('boom', 0, 1.1)] }),
  hush(6400, { music: 'theme', card: { title: 'Mahery', sub: 'Blood answers blood', style: 'end' }, shot: film('p11', { ...night, via: 'black', viaMs: 1200 }) }),
  ...afterwards(k, 'kill'),
];

export const banish = (k: Kit): Beat[] => [
  hush(3400, { music: 'none', bed: { fire: 0.6, heart: 1 }, shot: film('f15', { ...fire, from: [0.5, 0.5, 0.82], end: [0.5, 0.5, 1], ms: 3600 }), acts: [cue('riser', 300, 0.7), cue('breath', 1500, 1.4)] }),
  tell('I put my hand down, the way my father did.', { bed: { fire: 0.7 }, hold: 5000, shot: film('p04', { ...night, via: 'dissolve', viaMs: 1000, memory: 0.5, rain: 0.4 }) }),
  k.mah('No. It stops here. Get up.', { music: 'camp', hold: 4400, shot: film('e01', { ...fire, via: 'dissolve', viaMs: 800 }) }),
  he('That is not the law.', { hold: 3200, shot: film('f14', { ...fire, ...push(NEAR, NEARER, 4000) }) }),
  k.mah('Then the law is finished. You are banished, Yorrun. You go tonight, with your boots, the way I did.', { shot: film('e01', { ...fire, ...push([0.5, 0.42, 0.84], [0.5, 0.4, 0.66], 8000) }) }),
  k.mah('But take this. It is full. And there are people past the white rocks who will let you sit at their fire.', { shot: film('e02', { ...fire }) }),
  he('Why?', { hold: 3000, shot: film('e03', { ...fire }) }),
  k.mah('Because your son is watching.', { hold: 4800, shot: film('e01', { ...fire, ...push([0.5, 0.4, 0.7], [0.5, 0.38, 0.5], 5000) }), acts: [cue('hope', 700, 1)] }),
  tell('He walked out by the same path I had.', { hold: 6200, bed: { wind: 0.6 }, shot: film('e04', { via: 'dissolve', viaMs: 1400, from: [0.5, 0.54, 0.84], end: [0.5, 0.5, 1] }), acts: [cue('steps', 300, 0.7), cue('steps', 2500, 0.6), cue('steps', 4700, 0.4)] }),
  tell('Up on the ridge, the people I had let live moved over, and let him through.', { hold: 7200, shot: film('e05', { via: 'dissolve', viaMs: 1300 }) }),
  tell('Then somebody put wood on the fire, and we all sat down. His son sat next to me.', { hold: 6800, bed: { fire: 0.9 }, shot: film('e06', { ...fire, via: 'dissolve', viaMs: 1300 }) }),
  tell('That was twenty years ago. He is grown now. He has never had to kill anyone.', { bed: { fire: 0.8, night: 0.6 }, hold: 6600, shot: film('e07', { ...fire, via: 'black', viaMs: 2200, end: [0.5, 0.56, 0.8] }) }),
  tell('My father wanted it to stop before it got to me. It was late. But it stopped.', { hold: 6800, shot: film('e08', { ...fire }) }),
  hush(7000, { music: 'theme', bed: { wind: 0.4 }, acts: [cue('hope', 600, 1), cue('steps', 500, 0.5)], shot: film('e09', { via: 'black', viaMs: 2000, from: [0.5, 0.58, 0.8], end: [0.5, 0.5, 1], ms: 12000 }) }),
  hush(6000, { card: { title: 'Mahery', sub: 'It stops here', style: 'end' }, acts: [cue('title', 0, 0.8), { do: 'fade', v: 1, ms: 1300, at: 4700 }] }),
  ...afterwards(k, 'banish'),
];
