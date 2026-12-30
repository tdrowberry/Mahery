import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER, getAnimal, heroArtId } from '../../data/animals';
import { CHAPTERS, ENCOUNTERS, getEncounter } from '../../data/encounters';
import { ENEMIES } from '../../data/enemies';
import atlas from '../../data/fighterAtlas.json';
import { ROLE_INFO, STATUS_INFO } from '../../data/glossary';
import { GEMS } from '../../data/gems';
import { SCENES as STORY } from '../../data/story';
import type { ArtId } from '../../data/types';
import { CHIEFS_FIRE, SCENES } from '../../stage/scenes';
import { MAX_ENEMIES } from '../combat';
import { getAnimalSkills, getCompanionSkills } from '../skills';

const readable = (text: string) => { expect(text.length).toBeGreaterThan(8); expect(text).not.toMatch(/undefined|NaN|null|\[object/); };

describe('everything the game refers to exists', () => {
  it('every fighter has its battle art, still and portrait', () => {
    const arts = new Set<ArtId>([...ANIMAL_ORDER.flatMap((a) => [getAnimal(a).art, heroArtId(a)]), ...Object.values(ENEMIES).filter((e) => !e.corrupted).map((e) => e.art)]);
    expect(arts.size).toBeGreaterThan(25);
    for (const art of arts) {
      expect(atlas, art).toHaveProperty(art);
      for (const file of [`fighters/${art}`, `stills/${art}`, `portraits/${art}`]) expect(existsSync(`public/art/${file}.webp`), file).toBe(true);
    }
    for (const look of [1, 2, 3, 4, 5, 6].map((n) => SCENES[n]).concat(CHIEFS_FIRE)) expect(existsSync(`public${look.image}`), look.image).toBe(true);
  });
  it('every enemy has a move it can always use, and its patterns and summons are real', () => {
    for (const e of Object.values(ENEMIES)) {
      const ids = e.moves.map((k) => k.id);
      if (!e.pattern) expect(e.moves.some((k) => !k.cooldown && !k.ai && k.target !== 'ally'), `${e.name} could be left with nothing to do`).toBe(true);
      for (const id of [...(e.pattern ?? []), ...(e.phases ?? []).flatMap((p) => p.pattern)]) expect(ids, e.name).toContain(id);
      for (const k of e.moves) { readable(k.summary); for (const f of k.effects) if (f.kind === 'summon') expect(ENEMIES).toHaveProperty(f.enemyId); }
      for (const l of [...(e.loot ?? []).map((x) => x.itemId), ...(e.guaranteedLoot ? [e.guaranteedLoot] : [])]) expect(GEMS).toHaveProperty(l);
      expect(ROLE_INFO).toHaveProperty(e.role ?? 'striker');
    }
  });
  it('every stage is on the map, fits the field, and has its scenes', () => {
    expect(new Set(CHAPTERS.flatMap((c) => c.encounterIds))).toEqual(new Set(ENCOUNTERS.map((e) => e.id)));
    for (const e of ENCOUNTERS) {
      expect(e.enemyIds.length).toBeLessThanOrEqual(MAX_ENEMIES);
      for (const id of e.enemyIds) expect(ENEMIES).toHaveProperty(id);
      for (const scene of [e.sceneBefore, e.sceneAfter]) if (scene) expect(STORY).toHaveProperty([scene]);
    }
    expect(getEncounter('final-s2').isBoss).toBe(true);
  });
  it('every move and condition explains itself', () => {
    for (const a of ANIMAL_ORDER) for (const k of [...getAnimalSkills(getAnimal(a)), ...getCompanionSkills(getAnimal(a))]) for (const r of k.ranks) {
      readable(r.summary);
      for (const f of r.effects) if (f.kind === 'status') readable(STATUS_INFO[f.status].text(0.3));
    }
  });
});
