import type { SaveFile } from '../state/saveFormat';

// Every scene that can be watched again from the title screen, in the order the story tells them.

export interface Reel { over: string; name: string; image: string; scenes: { id: string; name: string }[] }

const four = (ch: string, a: string, b: string, c: string, d: string) => [
  { id: `${ch}.beforeStage1`, name: a }, { id: `${ch}.afterStage1`, name: b }, { id: `${ch}.beforeBoss`, name: c }, { id: `${ch}.afterBoss`, name: d },
];

export const REELS: Reel[] = [
  { over: 'Prologue', name: 'One Night', image: '/art/film/set-oak.webp', scenes: [{ id: 'prologue.wake', name: 'What They Did to My Father' }, { id: 'prologue.bond', name: 'The Bond' }] },
  { over: 'Chapter One', name: 'The Shed Skin', image: '/art/backdrops/ch1.webp', scenes: four('ch1', 'Seven Years Later', 'Let Them Tell the Others', 'Sessik', 'Just Like Him') },
  { over: 'Chapter Two', name: 'What the Spider Keeps', image: '/art/backdrops/ch2.webp', scenes: four('ch2', 'The Last Thing He Said', 'A Coat with Nobody in It', 'Vethra', 'Leave It Open') },
  { over: 'Chapter Three', name: 'The River’s Share', image: '/art/backdrops/ch3.webp', scenes: four('ch3', 'My Father’s Best Friend', 'Boots', 'Drevik', 'Why Did You Pull Me Out?') },
  { over: 'Chapter Four', name: 'White Ground', image: '/art/backdrops/ch4.webp', scenes: four('ch4', 'Ten Days', 'Lucky Me', 'Half My Food', 'What I Was Turning Into') },
  { over: 'Chapter Five', name: 'The Black Canopy', image: '/art/backdrops/ch5.webp', scenes: four('ch5', 'The Man He Let Live', 'He Is Going to Pay Too', 'Corvath', 'Why He Did It') },
  { over: 'Chapter Six', name: 'Blood Answers Blood', image: '/art/backdrops/ch6.webp', scenes: [...four('final', 'Home', 'Everyone I Let Live', 'Yorrun', 'On His Knees'), { id: 'ending.kill', name: 'Kill Him' }, { id: 'ending.banish', name: 'Let Him Go' }] },
];

/** Whether this game has got as far as a scene. */
export function hasSeen(save: SaveFile, id: string): boolean {
  if (id.startsWith('prologue.')) return true;
  return !!save.story.flags[id.startsWith('ending.') ? `ending:${id.slice(7)}` : `seen:${id}`];
}
