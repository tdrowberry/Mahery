import { FIRE_VOICES } from '../../data/fireVoices';
import { cue, film, hush, say, tell, type Beat, type Kit } from '../kit';

// One night, told plainly: the fight, the honorable man his father helped up off the ground, the chief
// who had never spared anyone, and what that left of Mahery. Three things are put down here to be picked
// up at the end: “only afraid”, “I would do it again”, and that Yorrun killed two people that night.
// Then something finds him in the grass, the player says what it was, and the bond is made on screen.
// From there on he is half animal in every picture: a bond is for life, and nobody changes back.

const CHIEF = 'Chief Yorrun';
/** the storm the battle is fought in */
const storm = { look: 'filmNight', memory: 0.12 } as const;
/** the clan's fire on the night of the sentence */
const court = { look: 'filmFire', memory: 0.08 } as const;

export const PROLOGUE_WAKE: Beat[] = [
  tell('My name is Mahery. I lost everything I had in one night.', {
    hold: 5600, bed: { rain: 1, wind: 0.5 }, music: 'none', acts: [cue('thunder', 500, 0.9), { do: 'flash', v: 0.5, at: 500 }, cue('drum', 1900, 0.6), cue('spears', 2600, 0.5)],
    shot: film('p01', { ...storm, via: 'black', viaMs: 1800, end: [0.5, 0.52, 0.86] }),
  }),
  tell('We were at war. My father, Orren, was bonded to the wolf, like most of our clan. He was the best fighter we had, and he hated every minute of it.', { shot: film('p02', { ...storm, from: [0.5, 0.48, 1], end: [0.5, 0.42, 0.8] }), acts: [cue('spears', 400, 0.7)] }),
  tell('He beat an enemy warrior, a man from another good tribe, no worse than ours. He had him on his knees, with a spear at his throat. One push would have done it.', { shot: film('p03', { ...storm, end: [0.52, 0.5, 0.82] }), acts: [cue('beat', 1200, 0.7), cue('beat', 2300, 0.8)] }),
  say('Orren', 'I watched you fight. You are an honorable man, and so am I. Get up. Enough people have died tonight.', { who: 'father', hold: 6400, shot: film('p04', { ...storm }), acts: [cue('breath', 300, 0.8)] }),
  tell('My father knew an honorable man when he saw one. He gave him his hand, and he let him go home. He had more heart than the rest of us put together.', { hold: 6800, shot: film('p05', { ...storm }), acts: [cue('steps', 600, 0.8), cue('thunder', 2600, 0.5)] }),
  tell('That night they stood him in front of the whole clan.', { hold: 4600, bed: { fire: 0.8, drone: 0.7 }, acts: [cue('drum', 300, 0.9), cue('drum', 1500, 0.9)], shot: film('p06', { ...court, via: 'dissolve', viaMs: 1100, end: [0.5, 0.54, 0.78], ms: 8000 }) }),
  tell('Chief Yorrun had seen it. He was bonded to a great wolf, and the whole clan followed it. He had never spared anyone in his life, and he did not forgive men who did.', {
    shot: film('p07', { ...court, end: [0.5, 0.48, 0.86], ms: 11000 }),
  }),
  say(CHIEF, 'You gave him your hand, Orren. He will be back, and he will come for our children. Mercy is only a slower way to die.', { who: 'chief', shot: film('p07', { ...court, via: 'glide', viaMs: 7000, from: [0.5, 0.48, 0.86], end: [0.5, 0.45, 0.68], ms: 8000 }) }),
  say('Orren', 'He is an honorable man, Yorrun, and he was only afraid. Most of them are. I would do it again.', { who: 'father', hold: 5400, shot: film('p08', { ...court }) }),
  tell('So Yorrun killed him. Nothing said that he had to. He did it himself, in front of everyone, because my father had been kind.', { bed: { fire: 0.7, drone: 0.9, heart: 0.6 }, acts: [cue('riser', 1600, 0.6)], shot: film('p09', { ...court, end: [0.5, 0.45, 0.8] }) }),
  tell('I was sixteen. They held me there and made me watch.', {
    bed: { fire: 0.6, drone: 0.8, heart: 1 }, acts: [cue('riser', 1900, 0.9), cue('blade', 4200, 0.9), { do: 'fade', v: 1, ms: 60, at: 4260 }], hold: 4500,
    shot: film('p10', { ...court, end: [0.5, 0.4, 0.5], ms: 4400, ease: 'in' }),
  }),
  hush(3200, { bed: {}, acts: [cue('boom', 0, 1)], shot: film('p11', { look: 'filmNight' }) }),
  say(CHIEF, 'Get out, boy. Let the cold have you. If I ever see your face again, I will finish this.', { who: 'chief', bed: { fire: 0.6, drone: 0.8 }, shot: film('p12', { ...court, via: 'black', viaMs: 700, end: [0.5, 0.48, 0.92], ms: 8000 }), acts: [cue('sting', 3600, 0.7)] }),
  tell('Yorrun killed two people that night. I was only the one who could still walk.', { bed: { wind: 0.7 }, acts: [cue('steps', 200, 0.7), cue('steps', 2400, 0.6)], shot: film('p13', { via: 'dissolve', viaMs: 1000, from: [0.5, 0.55, 0.86], end: [0.5, 0.5, 1] }) }),
  tell('Whatever was good in me stayed by that fire. The rest of me wanted one thing. I was going to come back and kill him.', { hold: 6000, bed: { wind: 0.5, heart: 0.8 }, acts: [cue('drum', 2600, 0.9), cue('riser', 2900, 0.9)], shot: film('p14', { end: [0.5, 0.42, 0.66], ms: 6000, ease: 'in' }) }),
  hush(5400, { music: 'theme', bed: { wind: 0.5 }, card: { title: 'Mahery', style: 'title' }, acts: [cue('title', 0, 0.9)], shot: film('p15', { via: 'black', viaMs: 900 }) }),
  tell('I walked for three nights. On the third I fell down in the grass, and I did not plan on getting up.', { bed: { night: 1, wind: 0.25 }, music: 'none', shot: film('p16', { look: 'filmNight', via: 'dissolve', viaMs: 1500, from: [0.5, 0.5, 0.84], end: [0.5, 0.5, 1] }) }),
  tell('But something had been following me.', { hold: 4600, bed: { night: 0.6, drone: 0.6 }, shot: film('p17', { look: 'filmNight', via: 'black', viaMs: 1200, end: [0.5, 0.5, 0.8] }), acts: [cue('breath', 900, 1), cue('beat', 2400, 0.7), cue('beat', 3500, 0.8)] }),
  tell('In our country, an animal will sometimes choose a person. We call it a bond, and it is for life. It is so common that whole tribes have grown up around one animal.', { hold: 6800, shot: film('p17', { look: 'filmNight', via: 'glide', viaMs: 9000, from: [0.5, 0.5, 0.8], end: [0.5, 0.5, 0.64], ms: 9000 }), acts: [cue('beat', 900, 0.8), cue('beat', 2300, 0.8), cue('breath', 3600, 1)] }),
  tell('But the gods have forbidden some bonds. The hunger of the animal eats the person, until there is more animal than human. I lay there in the dark, and I could not see which kind this was.', { hold: 8400, bed: { night: 0.4, drone: 0.9 }, shot: film('p17', { look: 'filmNight', via: 'glide', viaMs: 8000, from: [0.5, 0.5, 0.64], end: [0.5, 0.5, 0.46], ms: 8000 }), acts: [cue('beat', 700, 0.8), cue('beat', 1900, 0.9), cue('beat', 3000, 1), cue('breath', 4200, 1)] }),
];

/** They feel it join them, they can hear each other, and it makes him what he is from then on. */
export const bonding = (k: Kit): Beat[] => {
  const { a } = k, v = a.voice.prologue;
  return [
    tell(`It was ${/^[aeiou]/i.test(a.name) ? 'an' : 'a'} ${k.low}${a.id === 'wolf' ? ', like my father’s' : ''}. It could have left me there on any of those three nights.`, { hold: 5200, bed: { night: 0.6, drone: 0.4 }, music: 'none', acts: [cue('breath', 300), k.call(1500, 0.6)], shot: k.beast('dark', { look: 'filmNight', via: 'black', viaMs: 700, end: [0.5, 0.5, 0.86] }) }),
    tell('It put its head against mine instead, and something in us joined. I felt its heart beating next to my own, and it felt mine.', {
      hold: 7200, bed: { night: 0.4, heart: 0.8 }, shot: k.hero('bond', { look: 'filmNight', via: 'dissolve', viaMs: 1300, end: [0.5, 0.48, 0.86] }),
      acts: [cue('bond', 1100, 1), { do: 'light', x: 0.5, y: 0.6, n: 16, at: 1400, color: [1, 0.78, 0.36] }, cue('beat', 2600, 0.8), cue('beat', 2850, 0.6), cue('beat', 4000, 0.8), cue('beat', 4250, 0.6)],
    }),
    k.mah('...I can hear you.', { hold: 3400, shot: k.hero('bond', { look: 'filmNight', from: [0.42, 0.47, 0.8], end: [0.4, 0.46, 0.68], ms: 5000 }) }),
    k.mind(FIRE_VOICES[a.id].bond, { shot: k.hero('bond', { look: 'filmNight', from: [0.6, 0.47, 0.8], end: [0.62, 0.46, 0.68], ms: 6000 }) }),
    tell('Then the bond changed me. Half of you stays human. The other half never will be again. Nobody has ever changed back.', {
      bed: { wind: 0.5 }, hold: 6800, shot: film('b01', { via: 'white', viaMs: 1300 }),
      acts: [{ do: 'light', x: 0.5, y: 0.75, n: 26, at: 1300, color: [1, 0.76, 0.4] }, cue('bond', 900, 1), cue('riser', 3600, 0.7), { do: 'fade', v: 1, ms: 900, at: 5900, color: [1, 1, 1] }],
    }),
    tell(`In the morning the boy was gone. I was half man and half ${k.low}, and I have been that ever since.`, {
      hold: 6400, music: 'camp', acts: [cue('boom', 200, 0.6), cue('hope', 500, 1), { do: 'light', x: 0.5, y: 0.8, n: 22, at: 500, color: [1, 0.8, 0.42] }], shot: k.hero('dawn', { via: 'white', viaMs: 1900, end: [0.5, 0.44, 0.84] }),
    }),
    ...v.slice(0, 2).map((t, i) => k.mind(t, i ? {} : { shot: k.beast('day') })),
    k.mah('My father did an honorable thing, and they killed him for it. I have nothing left.', { shot: k.hero('dawn', { from: [0.5, 0.44, 0.92], end: [0.5, 0.42, 0.78] }) }),
    ...v.slice(2).map((t, i) => k.mind(t, i ? {} : { shot: k.beast('day', { from: [0.5, 0.46, 0.84], end: [0.5, 0.45, 0.76] }) })),
    k.mah('Then make me strong. We are going back there, and I am going to kill Yorrun.', { hold: 6000, shot: k.hero('dawn', { from: [0.5, 0.42, 0.72], end: [0.5, 0.36, 0.5], ms: 7000 }), acts: [cue('drum', 2300, 0.9), cue('riser', 2500, 0.8)] }),
  ];
};
