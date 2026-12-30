import { FIRE_VOICES } from '../../data/fireVoices';
import type { RoadChapter, RoadSlot } from '../../data/roadVoices';
import { ROAD_VOICES } from '../../data/roadVoices';
import { cue, film, hush, say, tell, type Beat, type Kit } from '../kit';
import type { Direction, Him, Shot } from '../types';

// The road back: five chapters, five leaders of the Broken Pack between Mahery and the man he means
// to kill. Every chapter opens with one big scene that moves that forward. Between fights there are
// only a line or two, because by then the player wants to play:
//   beforeStage1  the big scene
//   afterStage1   a moment, two or three lines
//   beforeBoss    who this is, and what they say to him
//   afterBoss     what he does about them

/** what the animal says in this slot: the first line on its own shot, the rest on the same picture */
function lines(k: Kit, ch: RoadChapter | 'ch1', slot: RoadSlot, d: Direction = {}): Beat[] {
  const v = k.a.voice, words = ch === 'ch1' ? { in: v.beforeStage1, won: v.afterStage1, boss: v.beforeBoss, after: v.afterBoss }[slot] : ROAD_VOICES[k.a.id][ch][slot];
  return words.map((t, i) => k.mind(t, i ? {} : d));
}
const who = (name: string, text: string, d: Direction = {}): Beat => say(name, text, { who: 'foe', ...d });
type Frame = [number, number, number];
/** closer on a face than the shot was drawn, for when the same picture comes back */
const NEAR: Frame = [0.5, 0.44, 0.8], NEARER: Frame = [0.5, 0.42, 0.64];
const push = (from: Frame, end: Frame, ms = 5000): Partial<Shot> & { from: Frame; end: Frame } => ({ from, end, ms });
/** the light a wide shot falls on him with: over the whole of him, and along his edges */
const LIT = {
  gulch: { light: [0.8, 0.62, 0.54], rim: [0.5, 0.3, 0.14] }, camp: { light: [0.62, 0.52, 0.6], rim: [0.34, 0.2, 0.12] }, wood: { light: [0.56, 0.7, 0.64], rim: [0.2, 0.3, 0.27] }, sun: { light: [0.42, 0.32, 0.22], rim: [0.95, 0.72, 0.32] },
  river: { light: [0.5, 0.6, 0.57], rim: [0.18, 0.24, 0.23] }, snow: { light: [0.74, 0.8, 0.92], rim: [0.2, 0.24, 0.3] }, black: { light: [0.5, 0.45, 0.72], rim: [0.28, 0.22, 0.42] }, dawn: { light: [0.58, 0.42, 0.36], rim: [0.7, 0.42, 0.18] },
} satisfies Record<string, Partial<Him>>;
/** in on the other one, past the edge of whoever stands in front of him */
const onRight = (y = 0.5, h = 0.66): { from: Frame; end: Frame; at: [number, number] } => ({ from: [0.76, y, h], end: [0.77, y - 0.02, h * 0.88], at: [0.77, y] });
/** remembered, not seen */
const PAST = { look: 'filmFire', memory: 0.5 } as const;

// ------------------------------------------------------------------ one: the gulch

const SESSIK = 'Sessik the Coiled';
export const ch1 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'camp', bed: { wind: 0.7 }, card: { over: 'Chapter One', title: 'The Shed Skin' }, shot: film('c1a', { via: 'black', viaMs: 1300, end: [0.5, 0.56, 0.82], him: k.him('back', 0.505, 0.18, 1.02, LIT.gulch) }) }),
    tell(`For seven years the ${k.low} and I lived wild, and I got strong. They say that time heals you. I was careful not to let it.`, { shot: k.heroAt('gulch') }),
    tell('Then I went back to kill him. There is only one road into Yorrun’s valley.', { shot: film('c1c', { via: 'dissolve', end: [0.5, 0.54, 0.84] }) }),
    tell('A bond leaves half of you human. The gods forbid the kinds that do not. Snake. Spider. Scorpion. Crocodile. Alligator. Vulture. Raven. There are more.', { music: 'none', bed: { wind: 0.5, drone: 0.7 }, acts: [cue('drum', 600, 0.7)], shot: film('c1d', { via: 'dissolve', viaMs: 1200, end: [0.5, 0.48, 0.84], ms: 11000 }) }),
    tell('Whoever carries one is eaten up by hunger. They want what the animal wants, and nothing else, until the person is gone. More animal than human.', { shot: film('c1d', { from: [0.5, 0.48, 0.84], end: [0.5, 0.46, 0.72], ms: 10000 }) }),
    tell('They have tribes of their own: snake, spider, crocodile, vulture and raven. Together they are the Broken Pack, and that road is theirs. Each tribe has a leader, and I had to get past all five.', { shot: film('c1c', { via: 'dissolve', from: [0.5, 0.54, 0.84], end: [0.5, 0.52, 0.7] }) }),
    ...lines(k, 'ch1', 'in', { music: 'camp', shot: k.beastAt('gulch') }),
    who('Broken Pack Skulker', 'I used to ask people their names. Now I only smell them. This is our road. Turn round.', { music: 'none', bed: { wind: 0.5, drone: 0.8 }, shot: film('c1e'), acts: [cue('sting', 100, 0.8)] }),
    k.mah('A man up this road killed my father. I am going to him. Move.', { shot: k.heroAt('gulch', { flip: true }) }),
    who('Broken Pack Skulker', 'Then you will die on it.', { hold: 3000, shot: film('c1e', push(NEAR, NEARER, 3000)), acts: [cue('riser', 500, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    ...lines(k, 'ch1', 'won', { music: 'camp', bed: { wind: 0.6 }, shot: k.beastAt('gulch', { via: 'black' }) }),
    tell('For a moment, when he fell, there was a man looking out of those eyes. Then the snake shut them again.', { hold: 5400, shot: k.heroAt('gulch', { via: 'dissolve', viaMs: 700, ...push([0.5, 0.45, 0.9], NEAR, 6500) }), acts: [cue('breath', 900, 0.8)] }),
    k.mah('Let him run. He can tell the others that I am coming.', { shot: k.heroAt('gulch', { via: 'glide', viaMs: 5000, from: NEAR, end: NEARER }) }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('Sessik. The first of the five leaders.', { music: 'none', bed: { wind: 0.4, drone: 0.7 }, hold: 5000, shot: film('c1g', { via: 'black', viaMs: 1000, end: [0.55, 0.48, 0.8], him: k.him('back', 0.755, 0.3, 1.75, { light: [0.3, 0.34, 0.4], rim: [0.24, 0.27, 0.26] }) }) }),
    who(SESSIK, 'I lead the snake tribe. I have robbed this road for eleven winters, and I have liked every one of them. Look at me, boy. More snake than man. Nobody goes back from that.', { shot: film('c1h') }),
    ...lines(k, 'ch1', 'boss', { shot: k.beastAt('cave') }),
    k.mah('I am going back.', { hold: 3000, shot: k.heroAt('cave', { ...push([0.5, 0.45, 0.9], NEARER, 3000) }), acts: [cue('drum', 300, 0.9), cue('riser', 500, 0.6)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    who(SESSIK, 'Well? What are you waiting for?', { hold: 4600, music: 'none', bed: { wind: 0.7 }, shot: film('c1j', { via: 'white', viaMs: 700, end: [0.54, 0.52, 0.86], him: k.him('back', 0.215, 0.0, 2.1, { light: [0.36, 0.4, 0.44], rim: [0.26, 0.3, 0.26] }) }), acts: [cue('fall', 250, 0.9)] }),
    k.mah('You are not worth stopping for. I came to kill one man, and you are not him.', { shot: k.heroAt('cave') }),
    who(SESSIK, 'Yorrun? Then you are Orren’s boy. I thought that you were dead.', { shot: film('c1h', { desat: 0.3, ...push([0.5, 0.45, 0.92], NEAR, 7000) }), acts: [cue('breath', 400, 0.9)] }),
    who(SESSIK, 'People still tell that story. Your father let a man go once, and it killed him. You are just like him.', { shot: film('c1h', { desat: 0.3, via: 'glide', viaMs: 7000, ...push(NEAR, NEARER, 7000) }) }),
    who(SESSIK, 'But they say Yorrun never spared anyone in his life. So tell me, boy. Why are you still breathing?'),
    tell('Seven years, and I had never thought to ask.', { hold: 4200, shot: k.heroAt('cave', { ...push(NEAR, NEARER, 5000) }), acts: [cue('beat', 900, 0.6), cue('beat', 2200, 0.6)] }),
    ...lines(k, 'ch1', 'after', { shot: k.beastAt('gulch'), music: 'camp' }),
  ],
};

// ------------------------------------------------------------------ two: the wood

const VETHRA = 'Vethra the Weaver';
export const ch2 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'camp', bed: { fire: 0.6, night: 0.6 }, card: { over: 'Chapter Two', title: 'What the Spider Keeps' }, shot: film('c2a', { look: 'filmNight', via: 'black', viaMs: 1600, end: [0.5, 0.58, 0.8], him: k.him('sit', 0.7, 0.08, 0.98, LIT.camp) }) }),
    k.mah('I keep trying to remember my father’s voice. It is getting harder.', { music: 'none', shot: k.heroAt('gulchfire') }),
    k.mind(FIRE_VOICES[k.a.id].voice, { shot: k.beastAt('gulchfire') }),
    tell('I do remember the last thing he said to me. He turned round, and he found me in the crowd, and he smiled.', { bed: { fire: 0.7, drone: 0.6 }, shot: film('c2c', { ...PAST, via: 'dissolve', viaMs: 1300 }) }),
    say('Orren', 'Do not hate him for this, Mahery. He is...', { who: 'father', hold: 4600, shot: film('p08', { ...PAST, ...push(NEAR, NEARER) }), acts: [cue('grief', 300, 0.8)] }),
    tell('The fire cracked, and I lost the end of it. I have been trying to hear it ever since. I hated Yorrun anyway.', { hold: 4000, bed: { fire: 0.5, night: 0.5, heart: 0.7 }, shot: k.heroAt('gulchfire', { via: 'dissolve', viaMs: 700, ...push(NEAR, [0.5, 0.42, 0.56], 4200) }), acts: [cue('drum', 900, 0.8)] }),
    tell('In the morning we came to a wood with a web in every tree.', { bed: { wood: 0.9 }, acts: [cue('silk', 700, 1)], shot: film('c2e', { via: 'dissolve', viaMs: 1500, end: [0.5, 0.56, 0.82], him: k.him('back', 0.475, 0.17, 1.3, LIT.wood) }) }),
    ...lines(k, 'ch2', 'in', { shot: k.beastAt('wood') }),
    who('Broken Pack Weaver', 'I felt you on the thread an hour ago. So you got past Sessik. It does not matter. Nobody has ever walked out of this wood.', { bed: { wood: 0.7, drone: 0.7 }, shot: film('c2f', { end: [0.5, 0.44, 0.78] }), acts: [cue('sting', 0, 0.6), cue('riser', 2900, 0.7)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('There was an old coat hung up in the web, with great care, and nobody in it. Somebody had been keeping it for years.', { music: 'none', bed: { wood: 0.8, drone: 0.4 }, hold: 5600, shot: film('c2g', { via: 'black' }), acts: [cue('silk', 600, 1.3)] }),
    ...lines(k, 'ch2', 'won', { music: 'camp', shot: k.beastAt('wood') }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('It was a long time before I saw that the biggest web had a man in it. His name was Vethra.', { music: 'none', bed: { wood: 0.5, drone: 0.8 }, hold: 4800, shot: film('c2h', { via: 'black', viaMs: 1200, end: [0.55, 0.47, 0.8], him: k.him('back', 0.505, 0.67, 0.86, { light: [0.3, 0.34, 0.42], rim: [0.24, 0.32, 0.4] }) }), acts: [cue('silk', 800, 1)] }),
    who(VETHRA, 'My tribe never leaves me. I make sure of it. One of them tried, long ago, and all that I have left of him is his coat. So now I wrap them tighter.', { shot: film('c2i', { ms: 10000 }) }),
    ...lines(k, 'ch2', 'boss', { shot: k.beastAt('wood') }),
    k.mah('I am leaving. You can move, or I can move you.', { hold: 4200, shot: k.heroAt('wood', { flip: true, end: [0.5, 0.42, 0.7], ms: 4400 }), acts: [cue('drum', 1500, 0.9), cue('riser', 1700, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    who(VETHRA, 'Finish it, then. I would.', { hold: 4000, music: 'none', bed: { wood: 0.6 }, shot: film('c2k', { via: 'white', viaMs: 700 }), acts: [cue('fall', 0, 0.6)] }),
    k.mah('I know. That is why I will not.', { hold: 3400, shot: k.heroAt('wood', { flip: true }) }),
    tell('We could have walked on. We stayed, and we tore at his webs until the sun got in. It took all day. He had not seen it in years.', { music: 'camp', bed: { wood: 0.5, wind: 0.3 }, hold: 6600, acts: [{ do: 'flash', v: 0.5, color: [1, 0.96, 0.78] }, cue('hope', 200, 1)], shot: film('n-web', { via: 'white', viaMs: 1600, him: k.him('back', 0.505, 0.34, 0.6, LIT.sun) }) }),
    ...lines(k, 'ch2', 'after', { shot: k.beastAt('sunwood') }),
    who(VETHRA, 'Leave it open.', { hold: 4200, shot: film('c2m', { end: [0.5, 0.44, 0.82] }) }),
  ],
};

// ------------------------------------------------------------------ three: the river

const DREVIK = 'Drevik the Drowned';
export const ch3 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'camp', bed: { river: 0.9 }, card: { over: 'Chapter Three', title: 'The River’s Share' }, shot: film('c3a', { via: 'black', viaMs: 1400, end: [0.5, 0.56, 0.82], him: k.him('back', 0.495, 0.14, 1.12, LIT.river) }) }),
    tell('Yorrun taught me to swim in a river like this one.', { hold: 5000, shot: k.heroAt('river') }),
    tell('He was my father’s best friend. They fought side by side for twenty years. I used to call him uncle.', { music: 'none', bed: { river: 0.5 }, acts: [cue('hope', 300, 0.6)], shot: film('c3c', { memory: 0.35, via: 'dissolve', viaMs: 1500 }) }),
    tell('Twenty years. My father was kind to one stranger, and Yorrun killed him before the fire had burned down.', { bed: { fire: 0.6, drone: 0.9 }, acts: [cue('sting', 2800, 0.8)], shot: film('c3d', { ...PAST, memory: 0.3, via: 'dissolve', viaMs: 700, end: [0.5, 0.44, 0.7] }) }),
    k.mah('He held me up in that water until I stopped being afraid. That is the part I cannot forgive.', { hold: 5000, bed: { river: 0.9 }, shot: k.heroAt('river', { via: 'dissolve', viaMs: 900, ...push(NEAR, NEARER) }) }),
    ...lines(k, 'ch3', 'in', { shot: k.beastAt('river') }),
    hush(4000, { bed: { river: 0.4, drone: 0.9 }, shot: film('c3e', { ms: 4400 }), acts: [cue('splash', 700, 1), cue('sting', 900, 0.8)] }),
    who('Broken Pack Snapper', 'Everyone who crosses this river belongs to Drevik.', { shot: film('c3f') }),
    k.mah('Then he can come and take me.', { hold: 3600, shot: k.heroAt('river', { flip: true, end: [0.5, 0.4, 0.8], ms: 4000 }), acts: [cue('riser', 700, 0.7), cue('drum', 900, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    tell('There were boots all along the bottom of the river. Everyone who had tried to cross before us.', { hold: 5600, music: 'none', bed: { river: 0.35, drone: 0.7 }, acts: [cue('grief', 900, 0.6)], shot: film('c3h', { via: 'black', viaMs: 1000 }) }),
    ...lines(k, 'ch3', 'won', { music: 'camp', bed: { river: 0.8 }, shot: k.beastAt('river') }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    tell('The deepest part of the river belonged to Drevik.', { music: 'none', bed: { river: 0.4, drone: 0.8 }, hold: 5000, shot: film('c3i', { via: 'black', viaMs: 1200, him: k.him('back', 0.785, 0.07, 2.1, LIT.river) }), acts: [cue('beat', 1600, 0.5), cue('splash', 900, 1), cue('beat', 2900, 0.6)] }),
    who(DREVIK, 'I had brothers. I drowned them, one after another, to lead the crocodile tribe. I thought that the hunger would stop then. It does not stop. You are next.', { shot: film('c3j', { ms: 9000 }) }),
    ...lines(k, 'ch3', 'boss', { shot: k.beastAt('river') }),
    k.mah('Not me. I have somewhere to be.', { hold: 3600, shot: k.heroAt('river', { flip: true, ...push([0.5, 0.42, 0.86], NEARER, 3800) }), acts: [cue('drum', 1000, 0.9), cue('riser', 1200, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    tell('Then he let himself sink. A crocodile does not drown. That was what was left of the man, giving up.', { music: 'none', bed: { river: 0.6 }, hold: 5400, shot: film('c3k', { via: 'white', viaMs: 700 }) }),
    tell('I was halfway up the bank. I could have kept walking.', { hold: 4200, shot: k.heroAt('river', { via: 'dissolve', viaMs: 700, ...push([0.5, 0.45, 0.9], NEAR) }) }),
    tell('I went back in.', { hold: 4200, bed: { river: 1 }, shot: film('n-sink', { ms: 4400, from: [0.5, 0.52, 0.9], end: [0.5, 0.52, 0.8], him: k.him('back', 0.665, 0.44, 1.5, { light: [0.2, 0.46, 0.36], rim: [0.2, 0.5, 0.3], near: 1 }) }), acts: [cue('splash', 200, 1.4), cue('hope', 1400, 0.7), { do: 'fade', v: 1, ms: 700, at: 3500 }] }),
    who(DREVIK, 'Why did you pull me out?', { hold: 3800, music: 'camp', bed: { river: 0.6 }, shot: film('c3m', { via: 'black', viaMs: 900 }) }),
    k.mah('Because my father would have.', { shot: k.hero('fire', { look: 'filmFire' }) }),
    tell('Something came for me too, on the night I lay down to die. It might have been a crocodile. That was the whole difference between us.', { hold: 6000, shot: k.hero('fire', { look: 'filmFire', via: 'glide', viaMs: 7000, ...push(NEAR, NEARER, 7000) }) }),
    ...lines(k, 'ch3', 'after', { shot: k.beast('night', { look: 'filmFire' }) }),
  ],
};

// ------------------------------------------------------------------ four: the ice

const SKARROW = 'Skarrow the Unburied';
const blizzard = { look: 'filmRiver' } as const, coldFire = { look: 'filmFire' } as const;
export const ch4 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'camp', bed: { storm: 0.7, wind: 0.5 }, card: { over: 'Chapter Four', title: 'White Ground' }, shot: film('n-snow', { via: 'white', viaMs: 1700, end: [0.5, 0.57, 0.8], him: k.him('back', 0.495, 0.35, 0.64, LIT.snow) }) }),
    tell('After the river there was only ice. Three weeks of it, and we had food for half.', { shot: k.heroAt('ice') }),
    tell('Then we met a man called Rill, out there all alone.', { hold: 5000, shot: film('c4c') }),
    say('Rill', 'You want Yorrun’s valley? I know a quick way. Ten days. I’ll take you, if you’ll share your food.', { who: 'foe', shot: film('c4d') }),
    ...lines(k, 'ch4', 'in', { shot: k.beast('snow') }),
    tell(k.a.id === 'boar' ? 'The boar liked him. So did I. All I heard was “ten days.”' : `The ${k.low} did not trust him. I did not listen. All I heard was “ten days.”`, { shot: film('n-rill', { via: 'dissolve' }) }),
    say('Rill', 'What did he do to you, this Yorrun?', { who: 'foe', music: 'none', bed: { fire: 0.6, wind: 0.35 }, shot: film('c4f', { ...coldFire, via: 'black', viaMs: 1200 }) }),
    k.mah('My father let a man live, and Yorrun killed him for it. He made me watch. I have not been right since.', { shot: k.heroAt('icefire') }),
    say('Rill', '...I’m sorry. I mean that.', { who: 'foe', hold: 4200, shot: film('c4f', { ...coldFire, ...push(NEAR, NEARER) }) }),
    tell('I gave him half of my food. My father would have. I thought that I had made a friend.', { hold: 5800, shot: film('c4h', { ...coldFire, ...onRight(0.4, 0.6) }) }),
    hush(3800, { bed: { storm: 0.6, crows: 1, drone: 0.7 }, shot: film('c4i', { via: 'dissolve', viaMs: 800, ms: 4000 }), acts: [cue('sting', 700, 0.8), cue('wings', 1400, 0.8)] }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    k.mah('They never touched you, Rill. They flew right past you.', { music: 'camp', bed: { storm: 0.5, wind: 0.4 }, shot: k.heroAt('ice', { via: 'black', from: NEAR, end: NEARER }) }),
    say('Rill', '...Lucky me.', { who: 'foe', hold: 3600, shot: film('c4d', { ...push(NEAR, NEARER, 4000) }) }),
    ...lines(k, 'ch4', 'won', { shot: k.beast('snow') }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    say('Rill', 'This is as far as I go. The Broken Pack paid me to bring you here. I’m sorry.', { who: 'foe', music: 'none', bed: { storm: 0.9 }, shot: film('c4j', { ...blizzard, via: 'white', viaMs: 900 }) }),
    k.mah('I gave you half my food.', { hold: 4000, shot: k.heroAt('ice', { flip: true }) }),
    tell('He took his money, and he went. We were still looking for the way out when it got dark.', { shot: film('c4l', { ...blizzard }), acts: [cue('steps', 100, 0.8), cue('grief', 700, 0.9)] }),
    who(SKARROW, 'Tired. Hungry. Nobody coming to help. That is how my tribe likes them. We wait, and then we eat.', { hold: 7000, bed: { storm: 0.8, drone: 0.8, crows: 0.7 }, shot: film('c4m', { ...blizzard, end: [0.5, 0.42, 0.78] }), acts: [cue('wings', 0, 1.2), cue('boom', 450, 0.7), { do: 'shake', v: 0.5, at: 480 }] }),
    ...lines(k, 'ch4', 'boss', { shot: k.beastAt('icenight') }),
    k.mah('Then come and try.', { hold: 3200, shot: k.heroAt('icenight', { flip: true, ...push([0.5, 0.45, 0.8], [0.5, 0.42, 0.55], 3400) }), acts: [cue('drum', 300, 1), cue('riser', 700, 0.7)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    tell('I had him beaten, and I did not stop.', { hold: 4800, music: 'none', bed: { storm: 0.5, heart: 1, drone: 0.9 }, shot: film('c4n', { look: 'filmNight', via: 'white', viaMs: 600, hand: 1.4, from: [0.8, 0.6, 0.56], end: [0.8, 0.56, 0.46], at: [0.8, 0.6] }), acts: [cue('fall', 620, 0.9), { do: 'shake', v: 0.5, at: 640 }] }),
    tell('He was not Yorrun. He was not even Rill. I just wanted somebody to die, and he was there.', { hold: 6800, shot: k.heroAt('icenight', { hand: 1.6, ...push([0.5, 0.42, 0.72], [0.5, 0.38, 0.44], 7000) }), acts: [cue('riser', 4000, 0.7)] }),
    ...lines(k, 'ch4', 'after', { bed: { wind: 0.3 }, shot: k.beastAt('icenight'), acts: [k.call(0, 1.3)] }),
    tell('I let go of him. No god ever forbade my bond. The hunger that had hold of me was my own.', { hold: 6000, bed: { wind: 0.4 }, shot: k.heroAt('icenight', push([0.5, 0.45, 1], [0.5, 0.45, 0.9], 7000)), acts: [cue('breath', 700, 1.4)] }),
    who(SKARROW, 'You stopped. Nobody ever stopped for me.', { hold: 4800, bed: { wind: 0.4 }, shot: film('c4n', { look: 'filmNight', via: 'dissolve', viaMs: 700, from: [0.8, 0.58, 0.5], end: [0.8, 0.57, 0.44], at: [0.8, 0.58] }) }),
    k.mah('I have some food left. Take half.', { hold: 4000, music: 'camp', shot: k.heroAt('icenight', { flip: true }) }),
    tell('I had hated Yorrun for so long that I was turning into him.', { hold: 6400, bed: { wind: 0.5 }, shot: k.heroAt('icenight', { via: 'dissolve', viaMs: 900, ...push([0.5, 0.45, 0.9], NEARER, 8000) }) }),
  ],
};

// ------------------------------------------------------------------ five: the black canopy

const CORVATH = 'Corvath the Unbound';
export const ch5 = {
  beforeStage1: (k: Kit): Beat[] => [
    hush(5200, { music: 'none', bed: { crows: 1, wood: 0.8, drone: 0.4 }, card: { over: 'Chapter Five', title: 'The Black Canopy' }, shot: film('c5a', { via: 'black', viaMs: 1500, end: [0.5, 0.56, 0.82], him: k.him('back', 0.505, 0.18, 1.2, LIT.black) }), acts: [cue('wings', 2400, 0.7)] }),
    tell('One more wood, and then Yorrun’s valley. The leader of the whole Broken Pack lives here. His name is Corvath.', { shot: k.heroAt('black'), acts: [cue('whisper', 300, 1.2), cue('wings', 2300, 0.8)] }),
    ...lines(k, 'ch5', 'in', { shot: k.beastAt('black') }),
    say('Broken Pack Talon', 'You are Orren’s son. Corvath said that you would come.', { who: 'foe', shot: film('c5c'), acts: [cue('sting', 0, 0.7)] }),
    k.mah('What is my father to Corvath?', { hold: 3400, shot: k.heroAt('black', { ...push(NEAR, NEARER, 4000) }) }),
    say('Broken Pack Talon', 'He was up in a tree the night that your father let that man go. He saw all of it, and he heard what was said.', { who: 'foe', shot: film('c5c', push(NEAR, NEARER, 6000)), acts: [cue('riser', 2200, 0.8)] }),
    hush(3800, { bed: { rain: 1 }, shot: film('p03', { look: 'filmNight', via: 'white', viaMs: 500, memory: 0.45, ...push([0.56, 0.5, 0.86], [0.6, 0.48, 0.6], 3800) }), acts: [{ do: 'flash', v: 0.7 }, cue('thunder', 0, 1), { do: 'flash', v: 0.7, at: 2100 }, cue('thunder', 2100, 0.7)] }),
    k.mah('That is the night my father died for. And somebody heard why.', { hold: 4600, bed: { wood: 0.7, drone: 0.7, heart: 0.8 }, shot: k.heroAt('black', { flip: true, end: [0.5, 0.42, 0.7], ms: 4800 }), acts: [cue('drum', 1200, 0.9)] }),
    tell('I did not sleep that night. My father had died for a stranger, and I had never found out what the stranger did with it.', { bed: { fire: 0.6, wood: 0.6, crows: 0.25 }, hold: 7000, shot: film('c5f', { look: 'filmNight', via: 'black', viaMs: 1400, end: [0.5, 0.58, 0.8], him: k.him('sit', 0.41, 0.235, 0.74, LIT.camp) }) }),
    k.mah('One more wood, and then Yorrun. And if there is nothing left of me, after that?', { shot: k.hero('fire', { look: 'filmFire' }) }),
    k.mind(FIRE_VOICES[k.a.id].after, { shot: k.beast('night', { look: 'filmFire' }) }),
  ],
  afterStage1: (k: Kit): Beat[] => [
    k.mah('Corvath is at the top of this wood. He knows what my father said, and I am going to beat it out of him.', { music: 'none', bed: { wood: 0.8, crows: 0.4 }, shot: k.heroAt('black', { flip: true, via: 'black' }) }),
    ...lines(k, 'ch5', 'won', { shot: k.beastAt('black') }),
  ],
  beforeBoss: (k: Kit): Beat[] => [
    say(CORVATH, 'You have his face.', { who: 'foe', hold: 5800, music: 'none', bed: { wind: 0.8, crows: 0.3 }, acts: [cue('beat', 1900, 0.6)], shot: film('c5h', { via: 'black', viaMs: 1400, end: [0.55, 0.46, 0.78], him: k.him('back', 0.85, 0.13, 2.1, LIT.black) }) }),
    k.mah('You were there. You saw my father let him go.', { hold: 4000, shot: k.heroAt('ridge') }),
    say(CORVATH, 'I had waited two years for that war. Ravens eat well after a battle. Then your father gave one man his hand.', { who: 'foe', shot: film('c5i') }),
    k.mah('One man went home. What was that to you?', { shot: k.heroAt('ridge', { flip: true, ...push([0.5, 0.45, 0.92], NEAR) }) }),
    say(CORVATH, 'He talked. His tribe put down their spears, and mine went hungry. I laughed when I heard what Yorrun did to your father.', { who: 'foe', hold: 5000, shot: film('c5i', push(NEAR, NEARER, 6000)) }),
    ...lines(k, 'ch5', 'boss', { shot: k.beastAt('ridge') }),
    say(CORVATH, 'You are thin. But there are a great many of us, and nobody will go without.', { who: 'foe', hold: 4600, shot: film('c5k', { from: [0.54, 0.46, 0.92], end: [0.56, 0.44, 0.8], at: [0.66, 0.36], him: k.him('back', 0.365, 0.08, 2.1, LIT.black) }), acts: [cue('wings', 500, 1.2), cue('drum', 1200, 1)] }),
  ],
  afterBoss: (k: Kit): Beat[] => [
    k.mah('You heard them that night. Why did my father let him go?', { hold: 4800, music: 'none', bed: { wind: 0.8 }, shot: film('c5l', { via: 'white', viaMs: 700, end: [0.53, 0.5, 0.86], him: k.him('back', 0.31, 0.08, 2.1, LIT.black) }) }),
    say(CORVATH, 'The man asked him the same. Your father said that he was an honorable man, and so was he. The man did not believe that was all of it.', { who: 'foe', shot: film('c5i', push([0.5, 0.45, 0.92], NEAR, 8000)) }),
    say(CORVATH, 'So he told him the rest. “I have a boy asleep in that camp. I want this to stop before it gets to him.”', { who: 'foe', shot: film('c5i', push(NEAR, NEARER, 8000)) }),
    hush(4600, { bed: { rain: 0.8 }, acts: [cue('grief', 200, 1)], shot: film('p04', { look: 'filmNight', via: 'dissolve', viaMs: 900, memory: 0.5, ...push([0.5, 0.45, 0.94], NEAR) }) }),
    tell('He did it for me.', { hold: 5000, bed: { wind: 0.7, heart: 0.8 }, shot: k.heroAt('ridge', { via: 'dissolve', viaMs: 700, ...push(NEAR, NEARER, 7000) }) }),
    say(CORVATH, 'The man ran home, and he kept faith with your father. His tribe has not fought yours from that day to this.', { who: 'foe', shot: film('p05', { look: 'filmNight', via: 'dissolve', viaMs: 900, memory: 0.4, from: [0.7, 0.42, 0.7], end: [0.76, 0.42, 0.5] }) }),
    say(CORVATH, 'He came back once, to say thank you, and he found a grave. I know, because I was standing over it.', { who: 'foe', hold: 5400, shot: film('c5o', { via: 'dissolve', viaMs: 900, memory: 0.35 }) }),
    say(CORVATH, 'I wanted my war back. I burned nine of Yorrun’s camps, and I left that tribe’s spears in the ashes. Yorrun believed it. The man’s people still would not fight.', { who: 'foe', shot: film('c5i', { via: 'dissolve', viaMs: 700, ...push(NEAR, NEARER, 8000) }) }),
    k.mah('Then my father beat you with one open hand. Get up, Corvath. I am not going to feed you another death.', { music: 'camp', shot: k.heroAt('ridge', { flip: true, via: 'dissolve', viaMs: 700 }) }),
    ...lines(k, 'ch5', 'after', { shot: k.beastAt('ridge') }),
    tell('My father died so that this would stop with him. And I was still on my way to kill Yorrun.', { hold: 6600, shot: film('c5q', { via: 'dissolve', viaMs: 1400, from: [0.5, 0.56, 0.84], end: [0.5, 0.5, 1], him: k.him('back', 0.3, 0.05, 2, LIT.dawn) }), acts: [cue('drum', 2600, 0.7)] }),
  ],
};
