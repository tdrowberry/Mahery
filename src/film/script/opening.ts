import { cue, film, hush, say, tell, type Beat, type Kit } from '../kit';

// One night, told plainly: the fight, the man his father helped up off the ground, the chief who had
// never spared anyone, and what that left of Mahery. Three things are put down here to be picked up
// at the end: “only afraid”, “I would do it again”, and that Yorrun killed two people that night.

const CHIEF = 'Chief Yorrun';
/** the storm the battle is fought in: rain falls in front of the film as well as in it */
const storm = { look: 'filmNight', rain: 0.55, memory: 0.12 } as const;
/** the clan's fire on the night of the sentence */
const court = { look: 'filmFire', memory: 0.08 } as const;

export const PROLOGUE_WAKE: Beat[] = [
  tell('My name is Mahery. I lost everything I had in one night.', {
    hold: 5600, bed: { rain: 1, wind: 0.5 }, music: 'none', acts: [cue('thunder', 500, 0.9), { do: 'flash', v: 0.5, at: 500 }, cue('drum', 1900, 0.6), cue('spears', 2600, 0.5)],
    shot: film('p01', { ...storm, via: 'black', viaMs: 1800, end: [0.5, 0.52, 0.86] }),
  }),
  tell('We were at war. My father, Orren, was the best fighter in the clan, and he hated every minute of it.', { shot: film('p02', { ...storm, from: [0.5, 0.48, 1], end: [0.5, 0.42, 0.8] }), acts: [cue('spears', 400, 0.7)] }),
  tell('He beat an enemy warrior. He had him on his knees, with a spear at his throat. One push would have done it.', { shot: film('p03', { ...storm, end: [0.52, 0.5, 0.82] }), acts: [cue('beat', 1200, 0.7), cue('beat', 2300, 0.8)] }),
  say('Orren', 'Get up. Go home. Enough people have died tonight.', { who: 'father', hold: 5000, shot: film('p04', { ...storm, rain: 0.35 }), acts: [cue('breath', 300, 0.8)] }),
  tell('He gave the man his hand and pulled him up off the ground. That was my father. He had more heart than the rest of us put together.', { hold: 5000, shot: film('p05', { ...storm }), acts: [cue('steps', 600, 0.8), cue('thunder', 2600, 0.5)] }),
  tell('Chief Yorrun saw it. He had never spared anyone in his life, and he did not forgive men who did.', {
    bed: { fire: 0.8, drone: 0.7 }, acts: [cue('drum', 300, 0.9), cue('drum', 1500, 0.9)],
    shot: film('p06', { ...court, via: 'dissolve', viaMs: 1100, end: [0.5, 0.54, 0.78], ms: 11000 }),
  }),
  say(CHIEF, 'You gave him your hand, Orren. He will be back, and he will come for our children. Mercy is only a slower way to die.', { who: 'chief', shot: film('p07', { ...court }) }),
  say('Orren', 'He was only afraid, Yorrun. Most of them are. I would do it again.', { who: 'father', hold: 4600, shot: film('p08', { ...court }) }),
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
  tell('I walked for three nights. On the third I lay down in the grass, and I did not plan on getting up.', { bed: { night: 1, wind: 0.25 }, music: 'none', shot: film('p16', { look: 'filmNight', via: 'dissolve', viaMs: 1500, from: [0.5, 0.5, 0.84], end: [0.5, 0.5, 1] }) }),
  tell('But something had been following me, and it had other plans.', { bed: { night: 0.6, drone: 0.6 }, shot: film('p17', { look: 'filmNight', via: 'black', viaMs: 1200, end: [0.5, 0.5, 0.8] }), acts: [cue('breath', 900, 1), cue('beat', 2400, 0.7), cue('beat', 3500, 0.8)] }),
];

export const bonding = (k: Kit): Beat[] => {
  const { a } = k, v = a.voice.prologue;
  return [
    hush(4200, { bed: { wind: 0.4, drone: 0.4 }, music: 'none', acts: [cue('breath', 300), cue('bond', 1200), k.call(1500, 0.6)], shot: k.beast('dark', { look: 'filmNight', via: 'black', viaMs: 700, end: [0.5, 0.5, 0.86] }) }),
    tell(`It was ${/^[aeiou]/i.test(a.name) ? 'an' : 'a'} ${k.low}. It gave me half of its strength, and that was enough to keep me alive. My people call that a bond.`, {
      bed: { wind: 0.5 }, hold: 6400, shot: film('b01', { via: 'white', viaMs: 1300 }),
      acts: [{ do: 'fx', fx: 'light', x: 0.5, y: 0.75, n: 26, at: 1300, color: [1, 0.76, 0.4] }, cue('bond', 900, 1), cue('boom', 1500, 0.5)],
    }),
    ...v.slice(0, 2).map((t, i) => k.mind(t, i ? {} : { shot: k.beast('day') })),
    k.mah('My father did a kind thing, and they killed him for it. I have nothing left.', { shot: film('b02') }),
    ...v.slice(2).map((t, i) => k.mind(t, i ? {} : { shot: k.beast('day', { from: [0.5, 0.46, 0.84], end: [0.5, 0.45, 0.76] }) })),
    k.mah('Then make me strong. I am going back there, and I am going to kill Yorrun.', { hold: 5400, shot: film('b03', { end: [0.5, 0.42, 0.8] }), acts: [cue('riser', 1800, 0.5)] }),
    tell('And that is what we did. When I fight, I take its shape. The rest of the time I am only a man.', { hold: 6400, music: 'camp', acts: [cue('hope', 300, 0.9)], shot: k.beast('walk', { via: 'dissolve', viaMs: 1300, from: [0.5, 0.52, 0.86], end: [0.5, 0.5, 1] }) }),
  ];
};
