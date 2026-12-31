import { describe, expect, it } from 'vitest';
import ATLAS from '../../data/fighterAtlas.json';
import { Fighter, type Sheet } from '../fighter';
import type { ArtId } from '../../data/types';

const all = Object.entries(ATLAS as unknown as Record<string, Sheet>), people = all.filter(([, s]) => s.anims.cast);

describe('how a fighter stands', () => {
  it.each(people)('%s can be hurt, on guard and victorious, and gets there from standing', (_, s) => {
    const has = new Set(s.links.map(([a, b]) => `${a}>${b}`));
    for (const n of ['hurt', 'guard', 'win']) { const at = s.anims[n].at; expect(s.poses[at]).toBeDefined(); expect(has.has(`${s.anims.idle.at}>${at}`) && has.has(`${at}>${s.anims.idle.at}`)).toBe(true); }
  });
  it.each(all)('%s fits a sheet that older phones can hold', (_, s) => {
    expect(Math.max(s.w, s.h)).toBeLessThanOrEqual(4096);
    for (const [x, y, w, h] of s.poses) { expect(x + w).toBeLessThanOrEqual(s.w); expect(y + h).toBeLessThanOrEqual(s.h); }
  });
  it('bends over a bad wound, braces behind a guard, and straightens when healed', () => {
    const f = new Fighter('mahery', 'mahery-bear' as ArtId, 'player'), A = f.sheet.anims;
    f.health(80, 100); expect(f.stand).toBe(A.idle.at);
    f.signs.add('guard'); expect(f.stand).toBe(A.guard.at);
    f.health(30, 100); expect(f.stand).toBe(A.hurt.at);
    f.signs.clear(); f.health(60, 100); expect(f.stand).toBe(A.idle.at);
  });
});
