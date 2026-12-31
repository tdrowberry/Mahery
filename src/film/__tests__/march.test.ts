import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BIRDS, LINE, LONG, MAN, marchAt, marchGait, marchPics, PACE, ridge, WALKERS, wingAt } from '../march';
import { beastBones, manHips, manLegs, nearLeg, put, type Man } from '../limbs';
import { rigOf, tallOf } from '../puppets';
import { titleReel } from '../script/frames';

// The line behind the title: it never ends, never jumps, and walks on the hill rather than over it.

const WIDE = 2.25;
describe('the line over the hill', () => {
  it('has a picture for everybody', () => { for (const p of [...marchPics()]) expect(existsSync(`public/art/cast/${p.slice(5)}.webp`), p).toBe(true); for (const e of ['mp4', 'webp']) expect(existsSync(`public/art/movie/n-hill.${e}`)).toBe(true); });
  it('brings every animal first, and then its own human', () => {
    expect(WALKERS.length).toBe(LINE.length * 2);
    LINE.forEach(([id], n) => { expect(WALKERS[n * 2].actor.who).toBe(id); expect(WALKERS[n * 2 + 1].actor.who).toBe(`mahery-${id}`); expect(WALKERS[n * 2 + 1].at).toBeGreaterThan(WALKERS[n * 2].at); });
  });
  it('is longer than the picture is wide, so nobody has to be in two places', () => expect(LONG).toBeGreaterThan(WIDE / MAN + 3.2));
  it('never leaves the hill empty, and nobody ever jumps, also where the line joins its own beginning', () => {
    const dt = 100, step = (PACE * dt) / 1000 * MAN / WIDE; let was = new Map(marchAt(0, WIDE).map((m) => [m.key, m.x]));
    for (let ms = dt; ms < (LONG / PACE) * 2500; ms += dt) {
      const now = new Map(marchAt(ms, WIDE).map((m) => [m.key, m.x])); expect([...now.values()].filter((x) => x > 0.1 && x < 0.9).length).toBeGreaterThan(4);
      for (const [k, x] of now) if (was.has(k)) expect(x - was.get(k)!).toBeCloseTo(step, 6); else expect(x).toBeLessThan(-0.05);
      for (const [k, x] of was) if (!now.has(k)) expect(x).toBeGreaterThan(1.05);
      was = now;
    }
  });
  it('is painted along the same edge as it is walked', () => {
    const py = readFileSync('tools/art/film-march.py', 'utf8').match(/RIDGE = lambda x: (.+)/)![1], f = new Function('x', `return ${py.replace(/np\./g, 'Math.').replace(/(^|[^\d.])\.(\d)/g, '$10.$2')}`) as (x: number) => number;
    for (let x = 0; x <= 1; x += 0.05) expect(f(x)).toBeCloseTo(ridge(x), 9);
  });
  it.each(WALKERS.filter((w) => !w.bird).map((w) => [w.actor.who, w] as const))('%s keeps its feet on the hill, wherever it is', (_, w) => {
    const rig = rigOf(w.actor.who, w.actor.view!)!, mh = 1000, mw = mh * WIDE, size = (w.actor.h * mh) / tallOf(rig), face = rig.face || 1, feet = rig.beast ? rig.beast.legs : rig.limbs!;
    /** where the toes are in the picture, across and down, when he has come `on` cycles further than x0 */
    const toes = (x0: number, on: number) => {
      const x = x0 + (on * w.step * MAN) / WIDE, g = marchGait(w, x, on, rig, size, mw, mh), M = rig.beast ? beastBones(rig as never, { head: 0, tip: 0, lean: 0, roll: 0, pant: 0, gait: g }, 0, 0) : manLegs(rig as unknown as Man, manHips(rig as unknown as Man, g, 0, 0), g, face);
      return feet.map((L, i) => { if (!L) return null; const p = put(M[rig.beast ? 8 + i * 4 + 3 : i * 3 + 2], L[L.length - 1]); return [x * mw + (p[0] - rig.neck[0]) * size * face, ridge(x) * mh + (p[1] - g.floor!) * size]; });
    };
    /** is this foot carrying him, and will it still be a moment later? (the order of steps in limbs.ts) */
    const near = rig.beast ? 0 : nearLeg(rig.limbs!), planted = (i: number, q: number) => { const p = (q + (rig.beast ? [0, 0.75, 0.5, 0.25][i] : i === near ? 0 : 0.5)) % 1; return p < (rig.beast ? 0.64 : 0.6) - 0.021; };
    for (const x of [0.15, 0.4, 0.62, 0.85]) for (let q = 0; q < 1; q += 0.05) {
      const a = toes(x, q), b = toes(x, q + 0.02);
      a.forEach((t, i) => { if (!t) return; const under = ridge(t[0] / mw) * mh, tall = w.actor.h * mh; expect(t[1] - under, 'nobody sinks in').toBeLessThan(tall * 0.012);
        if (planted(i, q)) { expect(under - t[1], 'a foot that is down is on the hill').toBeLessThan(tall * 0.045); expect(Math.abs(b[i]![0] - t[0]), 'and stays where it is').toBeLessThan(tall * 0.012 + 0.2); } });
    }
  });
  it('never moves the picture itself: only they move', () => { for (const s of titleReel()) { expect(s.hand).toBe(0); expect(s.to).toEqual(s.cam); expect(s.roll ?? 0).toBe(0); expect(s.rollTo ?? 0).toBe(0); } });
  it.each(WALKERS.filter((w) => !w.bird).map((w) => [w.actor.who, w] as const))('%s is carried softly, without a jolt when a foot comes down', (_, w) => {
    const rig = rigOf(w.actor.who, w.actor.view!)!, mh = 1000, mw = mh * WIDE, size = (w.actor.h * mh) / tallOf(rig), n = 60, neck = rig.neck as [number, number];
    // the same sixty moments of every step, so that a quick small animal is measured like a slow large one
    const at = Array.from({ length: n * 3 }, (_, i) => { const on = i / n, g = marchGait(w, 0.3 + (on * w.step * MAN) / WIDE, on, rig, size, mw, mh); return put(rig.beast ? beastBones(rig as never, { head: 0, tip: 0, lean: 0, roll: 0, pant: 0, gait: g }, 0, 0)[1] : manHips(rig as unknown as Man, g, 0, 0), neck)[1] / rig.h; });
    for (let i = 2; i < at.length; i++) expect(Math.abs(at[i] - 2 * at[i - 1] + at[i - 2])).toBeLessThan(0.004);
  });
  it('beats its wings without a jump', () => {
    for (const b of Object.values(BIRDS)) { const tip = new Float32Array([b.w * 0.5, 0]); let was = wingAt(b, tip, 0, false); for (let t = 1 / 60; t < b.beat * 2; t += 1 / 60) { const now = wingAt(b, tip, t, false); expect(Math.hypot(now[0] - was[0], now[1] - was[1]) / b.h).toBeLessThan(0.12); was = now; } }
  });
});
