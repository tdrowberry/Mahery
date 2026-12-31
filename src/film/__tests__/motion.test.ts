import { describe, expect, it } from 'vitest';
import CAST from '../../data/filmCast.json';
import { bend, gesture, meshesOf, poseAt, rigOf, type Actor } from '../puppets';
import { put, stepOf, legBones, type Gait } from '../limbs';

// The film once faked breathing and walking by stretching and tilting whole drawings. These watch the
// bodies move and make sure that nobody grows, shrinks or slides.

const ANIMALS = ['bear', 'moose', 'boar', 'elk', 'platypus', 'mountainLion', 'bobcat', 'buffalo', 'wolf'];
const BIRDS = ['eagle', 'falcon'];
const PEOPLE = Object.keys(CAST).filter((id) => /^mahery-/.test(id) || ['man', 'yorrun', 'warrior', 'drevik', 'skarrow', 'corvath'].includes(id));
const pose = (more: Partial<Actor> = {}) => poseAt({ id: 'bear', x: 0.5, y: 0.9, h: 0.5, ...more } as Actor, 0);

/** the height and width of the body as it is drawn at one moment */
function size(id: string, view: 'q' | 's', t: number, pant: number, gait?: Gait) {
  const rig = rigOf(id, view)!; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const part of meshesOf(rig)) { const v = bend(rig, part, pose({ pant }), t, 0.3, false, gait); for (let i = 0; i < v.length; i += 2) { x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]); y0 = Math.min(y0, v[i + 1]); y1 = Math.max(y1, v[i + 1]); } }
  return { w: x1 - x0, h: y1 - y0, foot: y1 };
}

describe('nobody is stretched to look alive', () => {
  for (const [ids, view] of [[ANIMALS, 's'], [BIRDS, 'q'], [PEOPLE, 'q']] as const) it.each(ids)(`%s keeps its size while it breathes hard (${view})`, (id) => {
    const all = Array.from({ length: 24 }, (_, i) => size(id, view, i * 0.21, 1)), h = all.map((s) => s.h), tall = rigOf(id, view)!.h;
    expect((Math.max(...h) - Math.min(...h)) / tall).toBeLessThan(0.045);
    const foot = all.map((s) => s.foot); expect((Math.max(...foot) - Math.min(...foot)) / tall).toBeLessThan(0.012);
  });
});

describe('everybody has joints to walk with', () => {
  it.each(ANIMALS)('%s has four legs, a neck and a belly from the side', (id) => { const b = rigOf(id, 's')?.beast; expect(b?.legs.length).toBe(4); expect(b!.legs.filter(Boolean).length).toBeGreaterThanOrEqual(3); expect(b!.neck.length).toBe(3); });
  it.each(PEOPLE)('%s has hips, knees and ankles', (id) => { expect(rigOf(id, 'q')?.limbs?.length).toBe(2); expect(rigOf(id, 'f')?.limbs?.length).toBe(2); });
});

describe('a foot stays where it is put down', () => {
  it('goes back exactly as fast as the body goes forward, and is flat on the ground', () => {
    const duty = 0.6, reach = 300;
    for (let p = 0.01; p < duty; p += 0.02) { const s = stepOf(p, duty, reach, 80); expect(s.lift).toBe(0); expect(s.dx + (reach / duty) * p).toBeCloseTo(reach / 2, 6); }
  });
  it.each(PEOPLE)('%s bends at the knee, and no bone changes length', (id) => {
    const L = rigOf(id, 'q')!.limbs![0];
    for (let p = 0; p < 1; p += 0.05) {
      const M = legBones(L, [1, 0, 0, 1, 0, 8], stepOf(p, 0.6, rigOf(id, 'q')!.h * 0.2, 60), 0, 1, 1);
      M.forEach((m, i) => { const a = put(m, L[i]), b = put(m, L[i + 1]); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(Math.hypot(L[i][0] - L[i + 1][0], L[i][1] - L[i + 1][1]), 2); });
    }
  });
});

describe('hands while somebody speaks', () => {
  it('never jump, and hang still when nobody speaks', () => {
    for (let t = 0; t < 40; t += 1 / 60) { const a = gesture(t, 1), b = gesture(t + 1 / 60, 1); a.near.forEach((v, i) => expect(Math.abs(b.near[i] - v)).toBeLessThan(4)); a.far.forEach((v, i) => expect(Math.abs(b.far[i] - v)).toBeLessThan(4)); expect(gesture(t, 0).near.every((v) => v === 0)).toBe(true); }
  });
});
