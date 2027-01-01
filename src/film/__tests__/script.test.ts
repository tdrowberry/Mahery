import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER, getAnimal } from '../../data/animals';
import { ENEMIES } from '../../data/enemies';
import { ENCOUNTERS } from '../../data/encounters';
import { REELS } from '../../data/sceneList';
import { getScene, PROLOGUE_WAKE, SCENES } from '../../data/story';
import type { ArtId } from '../../data/types';
import ATLAS from '../../data/fighterAtlas.json';
import { clipOf } from '../footage';
import { picturesOf, type Beat } from '../kit';
import { rigOf } from '../puppets';
import { sheetId } from '../../stage/fighter';

/** the people, as against the animals: film-ink.py draws other poses of theirs */
const ENEMIES_LIKE = /^(enemy-|oldChief|clanWarrior)/;
const everyScene = (): [string, Beat[]][] => [['prologue.wake', PROLOGUE_WAKE], ...ANIMAL_ORDER.flatMap((a) => Object.keys(SCENES).map((id): [string, Beat[]] => [`${id} (${a})`, getScene(id, getAnimal(a))]))];

describe('the film can be shown', () => {
  it('every piece of footage is there, with its first frame and somewhere for a phone to look', () => {
    const lost = new Set<string>();
    for (const [, beats] of everyScene()) for (const shot of beats.flatMap(picturesOf)) if (shot.clip) {
      const c = clipOf(shot.clip), at = `public/art/movie/${shot.clip}`;
      if (!c || !existsSync(`${at}.webp`) || (!c.still && !existsSync(`${at}.mp4`))) { lost.add(shot.clip); continue; }
      if (!(c.w > 0 && c.h > 0 && (c.still || c.ms > 800) && c.at.every((n) => n >= 0 && n <= 1))) lost.add(`${shot.clip}: odd measurements`);
      for (const f of [shot.cam, shot.to]) if (f && !(f.h > 0.2 && f.h <= 1 && f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 1)) lost.add(`${shot.clip}: framed outside the picture`);
    }
    expect([...lost]).toEqual([]);
  });
  it('everyone in a shot has been drawn, and can do what is asked of them', () => {
    const lost = new Set<string>();
    for (const [id, beats] of everyScene()) for (const a of beats.flatMap(picturesOf).flatMap((x) => x.cast ?? [])) {
      if (a.moves) {
        const sheet = (ATLAS as unknown as Record<string, { anims: Record<string, { at: number }>; poses: unknown[] }>)[sheetId(a.who as ArtId)];
        if (!sheet) { lost.add(`${id}: nobody fights as ${a.who}`); continue; }
        if (!existsSync(`public/art/cast/fight-${sheetId(a.who as ArtId)}.webp`)) lost.add(`${id}: ${a.who} has not been inked`);
        const inked = a.who.startsWith('mahery') || ENEMIES_LIKE.test(a.who) ? ['idle', 'death', 'claw', 'cast', 'hurt'] : ['idle', 'death', 'primary', 'special'];
        for (const [clip] of a.moves) if (!inked.includes(clip)) lost.add(`${id}: ${a.who} has no inked ${clip}`);
        for (const [clip, frame] of a.moves) if (!sheet.anims[clip] || frame > 5 || !sheet.poses[sheet.anims[clip].at + frame]) lost.add(`${id}: ${a.who} has no ${clip} ${frame}`);
      } else {
        const v = a.view ?? 'f', view = rigOf(a.who, v) !== rigOf(a.who, 'f') ? v : 'f';
        if (!rigOf(a.who, view) || !existsSync(`public/art/cast/${a.who}-${view}.webp`)) lost.add(`${id}: ${a.who}-${view}`);
      }
    }
    expect([...lost]).toEqual([]);
  });
  it('only one Mahery is ever seen: the one who carries this player’s animal', () => {
    const wrong = new Set<string>();
    for (const [id, beats] of everyScene()) for (const a of beats.flatMap(picturesOf).flatMap((x) => x.cast ?? [])) {
      const m = /mahery-(\w+)/.exec(a.who)?.[1];
      if (m && id !== 'prologue.wake' && !id.endsWith(`(${m})`)) wrong.add(`${id}: ${a.who}`);
    }
    expect([...wrong]).toEqual([]);
  });
  it('cuts inside a line come in order, and each is up long enough to be seen', () => {
    for (const [id, beats] of everyScene()) for (const b of beats) (b.then ?? []).reduce((was, [at]) => { expect(at - was, `${id}: ${b.text}`).toBeGreaterThanOrEqual(800); return at; }, 0);
  });
  it('nobody is shown up close without doing something', () => {
    const still = new Set<string>();
    for (const [id, beats] of everyScene()) for (const shot of beats.flatMap(picturesOf)) {
      const seen = (shot.cast ?? []).filter((a) => a.face && !a.moves && (a.soft ?? 0) < 0.45 && a.view !== 'b' && rigOf(a.who, a.view ?? 'f')?.eyes.length);
      if (seen.length && !seen.some((a) => a.keys?.length)) still.add(`${id}: ${seen.map((a) => a.who)}`);
    }
    expect([...still]).toEqual([]);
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
