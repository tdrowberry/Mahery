import type { SaveFile } from '../state/saveFormat';

// Every scene that can be watched again from the title screen, in the order the story tells them.

export interface Reel { over: string; name: string; image: string; scenes: { id: string; name: string }[] }

const four = (ch: string, a: string, b: string, c: string, d: string) => [
  { id: `${ch}.beforeStage1`, name: a }, { id: `${ch}.afterStage1`, name: b }, { id: `${ch}.beforeBoss`, name: c }, { id: `${ch}.afterBoss`, name: d },
];

export const REELS: Reel[] = [
  { over: 'Prologue', name: 'Four Words', image: '/art/film/set-oak.webp', scenes: [{ id: 'prologue.wake', name: 'Put Another Log On' }, { id: 'prologue.bond', name: 'Three Paces Off' }] },
  { over: 'Chapter One', name: 'The Shed Skin', image: '/art/backdrops/ch1.webp', scenes: four('ch1', 'Like Washing', 'Same as Us', 'Eleven Winters', 'And That Is All?') },
  { over: 'Chapter Two', name: 'What the Spider Keeps', image: '/art/backdrops/ch2.webp', scenes: four('ch2', 'Old Web', 'A Coat with Nobody in It', 'Two Years', 'And Then What?') },
  { over: 'Chapter Three', name: 'The River’s Share', image: '/art/backdrops/ch3.webp', scenes: four('ch3', 'Slow Is How We Eat', 'A Great Many Boots', 'My Own Brothers', 'What a Horse Weighs') },
  { over: 'Chapter Four', name: 'White Ground', image: '/art/backdrops/ch4.webp', scenes: four('ch4', 'That’s Not a No', 'The Bigger Half', 'The Where and the When', 'Like Being Warm') },
  { over: 'Chapter Five', name: 'The Black Canopy', image: '/art/backdrops/ch5.webp', scenes: four('ch5', 'It Must Be a Trick', 'Under the Ash', 'It Was Raining', 'No, I Did Not') },
  { over: 'Chapter Six', name: 'Blood Answers Blood', image: '/art/backdrops/ch6.webp', scenes: [...four('final', 'In by the Same Path', 'People on the Ridge', 'Nine Camps', 'What It Weighs'), { id: 'ending.kill', name: 'Again' }, { id: 'ending.banish', name: 'Until' }] },
];

/** Whether this game has got as far as a scene. */
export function hasSeen(save: SaveFile, id: string): boolean {
  if (id.startsWith('prologue.')) return true;
  return !!save.story.flags[id.startsWith('ending.') ? `ending:${id.slice(7)}` : `seen:${id}`];
}
