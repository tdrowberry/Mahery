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
  it.each(all)('%s has a run, and a drawing in the middle of every blow', (_, s) => {
    const m = s.more!, has = new Set(m.mid.map(([a, b]) => `${a}>${b}`));
    expect(Math.max(m.w, m.h)).toBeLessThanOrEqual(4096); expect(m.stride).toBeGreaterThan(100); expect(m.poses.length).toBe(m.run + m.still.flatMap((l) => l.slice(1)).length + m.mid.length);
    for (const n of ['idle', 'hurt', 'guard']) if (s.anims[n]) expect(m.still.some(([at]) => at === s.anims[n].at)).toBe(true);
    for (const [x, y, w, h] of m.poses) { expect(x + w).toBeLessThanOrEqual(m.w); expect(y + h).toBeLessThanOrEqual(m.h); }
    for (const [n, a] of Object.entries(s.anims)) if (!['idle', 'death', 'hurt', 'guard', 'win'].includes(n)) for (let i = 0; i < 5; i++) expect(has.has(`${a.at + i}>${a.at + i + 1}`)).toBe(true);
  });
  it('bends over a bad wound, braces behind a guard, and straightens when healed', () => {
    const f = new Fighter('mahery', 'mahery-bear' as ArtId, 'player'), A = f.sheet.anims;
    f.health(80, 100); expect(f.stand).toBe(A.idle.at);
    f.signs.add('guard'); expect(f.stand).toBe(A.guard.at);
    f.health(30, 100); expect(f.stand).toBe(A.hurt.at);
    f.signs.clear(); f.health(60, 100); expect(f.stand).toBe(A.idle.at);
  });
});
