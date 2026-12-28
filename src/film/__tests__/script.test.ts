import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER, getAnimal } from '../../data/animals';
import { ENEMIES } from '../../data/enemies';
import { ENCOUNTERS } from '../../data/encounters';
import atlas from '../../data/fighterAtlas.json';
import ACTORS from '../../data/filmActors.json';
import { REELS } from '../../data/sceneList';
import { getScene, PROLOGUE_WAKE, SCENES } from '../../data/story';
import { clipOf } from '../footage';
import { LOOKS } from '../looks';
import type { Beat } from '../kit';
import type { Act, Shot } from '../types';

const everyScene = (): [string, Beat[]][] => [['prologue.wake', PROLOGUE_WAKE], ...ANIMAL_ORDER.flatMap((a) => Object.keys(SCENES).map((id): [string, Beat[]] => [`${id} (${a})`, getScene(id, getAnimal(a))]))];
const drawn = (art: string) => (art.startsWith('plate-') ? existsSync(`public/art/film/${art}.webp`) : art.startsWith('body:') ? art.slice(5) in atlas : art in ACTORS && existsSync(`public/art/film/${art}.webp`));

describe('the film can be shown', () => {
  it('every picture, place and prop in every scene exists, for every animal', () => {
    const lost = new Set<string>();
    for (const [id, beats] of everyScene()) for (const b of beats) {
      if (!b.shot) continue;
      if (!(b.shot.look in LOOKS)) lost.add(`${id}: look ${b.shot.look}`);
      for (const s of Object.values(b.shot.cast ?? {})) if (!drawn(s.art)) lost.add(`${id}: ${s.art}`);
      for (const p of b.shot.plates ?? []) if (!drawn(`plate-${p.id}`)) lost.add(`${id}: plate ${p.id}`);
      for (const n of [b.shot.cam.x, b.shot.cam.y, b.shot.cam.h, b.shot.cam.w ?? 1, b.shot.to?.x ?? 0, b.shot.to?.h ?? 1]) if (!Number.isFinite(n)) lost.add(`${id}: a camera with no position`);
    }
    for (const l of Object.values(LOOKS)) if (!existsSync(`public${l.image}`)) lost.add(l.image);
    expect([...lost]).toEqual([]);
  });
  it('every piece of footage is there, with its first frame and somewhere for a phone to look', () => {
    const lost = new Set<string>();
    for (const [, beats] of everyScene()) for (const { shot } of beats) if (shot?.clip) {
      const c = clipOf(shot.clip), at = `public/art/movie/${shot.clip}`;
      if (!c || !existsSync(`${at}.mp4`) || !existsSync(`${at}.webp`)) { lost.add(shot.clip); continue; }
      if (!(c.w > 0 && c.h > 0 && c.ms > 800 && c.at.every((n) => n >= 0 && n <= 1))) lost.add(`${shot.clip}: odd measurements`);
      for (const f of [shot.cam, shot.to]) if (f && !(f.h > 0.2 && f.h <= 1 && f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 1)) lost.add(`${shot.clip}: framed outside the picture`);
    }
    expect([...lost]).toEqual([]);
  });
  it('nobody is told to act who is not in the shot, and whoever speaks aloud can be seen', () => {
    const wrong = new Set<string>();
    for (const [id, beats] of everyScene()) {
      let shot: Shot | undefined;
      for (const [i, b] of beats.entries()) {
        shot = b.shot ?? shot;
        if (i === 0 && !shot) wrong.add(`${id}: opens on nothing`);
        const cast = Object.keys(shot?.cast ?? {});
        for (const a of (b.acts ?? []) as (Act & { who?: string })[]) if (a.who && !cast.includes(a.who)) wrong.add(`${id} ${i}: ${a.do} ${a.who}`);
        if (b.who && b.voice !== 'over' && cast.length && !cast.includes(b.who) && !cast.every((c) => shot!.cast![c].art.startsWith('plate-'))) wrong.add(`${id} ${i}: ${b.who} speaks`);
      }
    }
    expect([...wrong]).toEqual([]);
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
