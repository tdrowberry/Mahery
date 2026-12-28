import type { AnimalDef } from './types';
import { kit, type Beat, type Kit } from '../film/kit';
import { bonding } from '../film/script/opening';
import { ch1, ch2, ch3, ch4, ch5 } from '../film/script/road';
import { banish, final, kill } from '../film/script/home';

// Every story scene by id. The words and the staging live together in src/film/script; an
// encounter names the scenes that play before and after it (see encounters.ts).

export { PROLOGUE_WAKE } from '../film/script/opening';

type Scene = (k: Kit) => Beat[];
const CHAPTERS: Record<string, Record<string, Scene>> = { ch1, ch2, ch3, ch4, ch5, final };

export const SCENES: Record<string, Scene> = {
  'prologue.bond': bonding, 'ending.kill': kill, 'ending.banish': banish,
  ...Object.fromEntries(Object.entries(CHAPTERS).flatMap(([ch, scenes]) => Object.entries(scenes).map(([name, scene]) => [`${ch}.${name}`, scene]))),
};

export function getScene(id: string, animal: AnimalDef): Beat[] {
  const scene = SCENES[id];
  if (!scene) throw new Error(`Unknown scene "${id}"`);
  return scene(kit(animal));
}
