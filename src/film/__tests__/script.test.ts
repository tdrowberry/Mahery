import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER, getAnimal } from '../../data/animals';
import { ENEMIES } from '../../data/enemies';
import { ENCOUNTERS } from '../../data/encounters';
import { REELS } from '../../data/sceneList';
import { getScene, PROLOGUE_WAKE, SCENES } from '../../data/story';
import { clipOf, cutOf } from '../footage';
import type { Beat } from '../kit';

const everyScene = (): [string, Beat[]][] => [['prologue.wake', PROLOGUE_WAKE], ...ANIMAL_ORDER.flatMap((a) => Object.keys(SCENES).map((id): [string, Beat[]] => [`${id} (${a})`, getScene(id, getAnimal(a))]))];

describe('the film can be shown', () => {
  it('every piece of footage is there, with its first frame and somewhere for a phone to look', () => {
    const lost = new Set<string>();
    for (const [, beats] of everyScene()) for (const { shot } of beats) if (shot?.clip) {
      if (shot.place && !existsSync(`public/art/movie/at-${shot.place}.webp`)) lost.add(`at-${shot.place}`);
      if (/-cut$/.test(shot.clip) !== !!shot.place) lost.add(`${shot.clip}: a cut-out figure and the country behind it go together`);
      const c = clipOf(shot.clip), at = `public/art/movie/${shot.clip}`;
      if (!c || !existsSync(`${at}.mp4`) || !existsSync(`${at}.webp`)) { lost.add(shot.clip); continue; }
      if (!(c.w > 0 && c.h > 0 && c.ms > 800 && c.at.every((n) => n >= 0 && n <= 1))) lost.add(`${shot.clip}: odd measurements`);
      for (const f of [shot.cam, shot.to]) if (f && !(f.h > 0.2 && f.h <= 1 && f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 1)) lost.add(`${shot.clip}: framed outside the picture`);
    }
    expect([...lost]).toEqual([]);
  });
  it('after the bond he is half animal for good', () => {
    // clips drawn with a plain man in them, from before the bond was for life: only behind a cut-out of him, or cropped past him
    const MAN = /^(c1[abfi]|c2[abehjl]|c3[abgiln]|c4[abeghkno]|c5[abefghjklnpq]|f(01|02|07|09|11|13|15)|k0[1247]|e0[126789]|b0[23]|m-.*-walk)$/;
    const wrong = new Set<string>(), lost = new Set<string>();
    for (const [id, beats] of everyScene()) for (const { shot } of beats) {
      if (id !== 'prologue.wake' && shot && MAN.test(shot.clip) && !shot.him && !(shot.at && shot.at[0] > 0.62)) wrong.add(`${id}: ${shot.clip}`);
      if (shot?.him && !(cutOf(shot.him.art) && existsSync(`public/art/movie/${shot.him.art}.webp`))) lost.add(shot.him.art);
    }
    expect([...wrong]).toEqual([]);
    expect([...lost]).toEqual([]);
  });
  it('every scene opens on a picture', () => {
    for (const [id, beats] of everyScene()) expect(beats[0].shot, id).toBeDefined();
  });
  it('every line is said by someone who exists, and is written out in full', () => {
    const known = new Set(['', 'Narrator', 'Mahery', 'Rill', 'Clan Warrior', 'Orren', 'Chief Yorrun', 'Yorrun’s son', ...Object.values(ENEMIES).flatMap((e) => [e.name, `${e.name} ${e.title ?? ''}`.trim()]), ...ANIMAL_ORDER.map((a) => getAnimal(a).name)]);
    for (const [id, beats] of everyScene()) for (const b of beats) {
      expect(known, id).toContain(b.speaker);
      expect(!!b.text, `${id}: a voice with nothing to say`).toBe(!!b.speaker);
      expect(b.text, id).not.toMatch(/undefined|NaN|\[object|\{|\}/);
      expect(b.text.length, `${id}: too long to read off a picture: ${b.text}`).toBeLessThan(215);
    }
  });
  it('the list on the title screen holds every scene once', () => {
    const listed = REELS.flatMap((r) => r.scenes.map((s) => s.id));
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual(['prologue.wake', ...Object.keys(SCENES)].sort());
    const used = ENCOUNTERS.flatMap((e) => [e.sceneBefore, e.sceneAfter]).filter(Boolean);
    for (const id of used) expect(listed).toContain(id);
    for (const r of REELS) expect(existsSync(`public${r.image}`), r.image).toBe(true);
  });
});
