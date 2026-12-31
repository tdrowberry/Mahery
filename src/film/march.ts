import type { Gait, Leg } from './limbs';
import { tallOf, rigOf, type Actor, type Rig } from './puppets';

// The line that walks over the hill behind the title: an animal, then whoever is bonded to it, then the
// next animal, for as long as anybody looks. Everybody goes at the same pace, one behind the other, on a
// belt that joins its own beginning, so the last pair is followed by the first and nothing starts again.
// Feet are put down on the hill itself (Gait.ground). The hill is painted by tools/art/film-march.py.

/** the edge of the hill: how far down the picture it is, at x. The same line as RIDGE in film-march.py */
export const ridge = (x: number) => 0.752 + 0.62 * (x - 0.5) ** 2 + 0.0035 * Math.sin(x * 23 + 0.6) + 0.002 * Math.sin(x * 51);

/** the pairs in the order they come, and how tall the animal stands beside a man */
export const LINE: [id: string, tall: number][] = [['elk', 1.2], ['wolf', 0.62], ['bear', 0.8], ['eagle', 0.44], ['moose', 1.3], ['bobcat', 0.46], ['buffalo', 0.98], ['platypus', 0.36], ['mountainLion', 0.62], ['falcon', 0.36], ['boar', 0.6]];

/** a man's height, as a share of the picture, and how much of it he walks in a second */
export const MAN = 0.158, PACE = 0.56;
/** the ground an animal walks in front of its human, and the room behind him before the next animal, in men */
const BEHIND = 0.42, ROOM = 0.95;

/** The birds, cut into a body and a wing. `root` is the line the wing beats about, from the tail to the neck. */
interface Bird { w: number; h: number; root: [number, number, number, number]; /** how large its drawing is, in men */ size: number; /** how high over the hill, in men */ up: number; beat: number }
export const BIRDS: Record<string, Bird> = {
  eagle: { w: 402, h: 728, root: [100, 540, 278, 452], size: 0.92, up: 0.62, beat: 1.3 },
  falcon: { w: 600, h: 879, root: [140, 622, 440, 486], size: 0.8, up: 0.68, beat: 0.95 },
};

export interface Walker {
  actor: Actor; /** the picture he is cut from */ pic: string; bird?: Bird;
  /** where his neck is, in men, from the front of the line back */ at: number;
  /** ground covered in one cycle of his legs, in men; and where in that cycle he starts */ step: number; phase: number;
}
/** how far a figure reaches in front of and behind its neck, in men */
const reach = (r: Rig, h: number) => { const k = h / tallOf(r), front = r.face < 0 ? r.neck[0] : r.w - r.neck[0]; return [front * k, (r.w - front) * k]; };
const feetOf = (rig: Rig): Leg[] => (rig.beast ? rig.beast.legs.filter((l): l is Leg => !!l) : rig.limbs!);
/** how long the legs are, in men */
const legOf = (r: Rig, h: number) => { const all = feetOf(r).map((l) => l[l.length - 1][1] - l[0][1]); return (all.reduce((s, v) => s + v, 0) / all.length) * h / tallOf(r); };
/** an even stride: long for the large, quick for the small, and never longer than the legs can reach */
const strideOf = (h: number, r: Rig) => Math.min(legOf(r, h) * (r.beast ? 1.6 : 1.36), Math.max(h * 0.56, PACE * (r.beast ? 1.5 : 1.2) * Math.sqrt(h)));

/** Everybody, and how long the whole line is */
export const WALKERS: Walker[] = [];
export const LONG = (() => {
  let s = 0;
  LINE.forEach(([id, tall], n) => {
    const base = { y: 0, x: 0, shadow: 0, look: 1 as const, dark: 0.93 }, bird = BIRDS[id], man = 1 + 0.035 * Math.sin(n * 2.4), [mf, mb] = [0.3, 0.3];
    const [f, b] = bird ? [(bird.w - bird.root[2]) / bird.h * bird.size, bird.root[2] / bird.h * bird.size] : reach(rigOf(id, 's')!, tall);
    s += f; WALKERS.push({ actor: { ...base, who: id, view: bird ? 'q' : 's', h: MAN * tall }, pic: `cast:march-${id}`, bird, at: s, step: bird ? 1 : strideOf(tall, rigOf(id, 's')!), phase: n * 0.37 });
    s += b + BEHIND + mf; WALKERS.push({ actor: { ...base, who: `mahery-${id}`, view: 'q', h: MAN * man }, pic: `cast:march-mahery-${id}`, at: s, step: strideOf(man, rigOf(`mahery-${id}`, 'q')!), phase: n * 0.61 + 0.2 });
    s += mb + ROOM;
  });
  return s;
})();
export const marchPics = () => WALKERS.map((w) => w.pic);

/** The line is already on its way over when the curtain goes up: the first of them is this far across. */
const AHEAD = 0.6;
/**
 * Who is on the hill, `ms` after the picture came up, and where.
 * @param wide how many times wider than high the picture is
 */
export function marchAt(ms: number, wide: number): { w: Walker; x: number; /** whole steps taken */ steps: number; key: number }[] {
  const men = wide / MAN, gone = (ms / 1000) * PACE + AHEAD * men, out: ReturnType<typeof marchAt> = [];
  WALKERS.forEach((w, key) => {
    // in men, from the left edge; `room` is how far outside it somebody is wholly out of sight. The belt is longer than the picture is wide, so nobody is in two places
    const room = 1.6, went = gone - w.at + room, on = ((went % LONG) + LONG) % LONG;
    const x = on - room; if (x < men + room) out.push({ w, x: x / men, steps: went / w.step + w.phase, key });
  });
  return out;
}

/** How he walks there. `size` is the picture's pixels to one of the figure's; mw and mh are the picture's. */
export function marchGait(w: Walker, x: number, steps: number, rig: Rig, size: number, mw: number, mh: number): Gait {
  const here = ridge(x), ground = (ahead: number) => ((ridge(x + (ahead * size) / mw) - here) * mh) / size;
  return { phase: steps, stride: (w.step * MAN * mh) / size, on: 1, ground, floor: Math.max(...feetOf(rig).map((l) => l[l.length - 1][1])) };
}

const RAD = Math.PI / 180, ease = (k: number) => k * k * (3 - 2 * k);
/** how far over the level the wing stands at this point of its beat, in radians: down hard, up again slower */
const lift = (p: number) => { const q = ((p % 1) + 1) % 1, k = q < 0.42 ? 1 - ease(q / 0.42) : ease((q - 0.42) / 0.58); return (-58 + k * 126) * RAD; };
/** How far a bird rides up while its wings push down */
export const bob = (b: Bird, t: number) => Math.sin((t / b.beat) * Math.PI * 2 - 0.4) * 0.028;

/**
 * A wing seen from the side beats towards us and away: what we see of its length is the sine of the angle
 * it stands at. The tip comes after the shoulder, so the wing bows. Returns points, in the drawing's pixels.
 */
export function wingAt(b: Bird, src: Float32Array, t: number, far: boolean): Float32Array {
  const [ax, ay, bx, by] = b.root, long = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / long, uy = (by - ay) / long, out = new Float32Array(src.length), span = b.h * 0.72, N = 12, p = t / b.beat;
  const up = [0], back = [0]; for (let i = 0; i < N; i++) { const s = (i + 0.5) / N, a = lift(p - s * 0.13); up.push(up[i] + Math.sin(a) / N); back.push(back[i] + (1 - Math.max(0, Math.sin(a))) * 0.5 / N); }
  for (let v = 0; v < src.length; v += 2) {
    const dx = src[v] - ax, dy = src[v + 1] - ay, along = dx * ux + dy * uy, over = dx * uy - dy * ux; // over the line is above 0
    const s = Math.max(0, Math.min(1, over / span)) * N, i = Math.min(N - 1, Math.floor(s)), k = s - i, y = over < 0 ? over : (up[i] + (up[i + 1] - up[i]) * k) * span, x = over < 0 ? 0 : (back[i] + (back[i + 1] - back[i]) * k) * span;
    const A = along - x + (far ? long * 0.1 : 0), O = y * (far ? 0.9 : 1), low = over > 0 && O < 0 ? -O * 0.8 : 0, high = low ? 0 : O;
    out[v] = ax + A * ux + high * uy - low * 0.3; out[v + 1] = ay + A * uy - high * ux + low; // over the back it stands up from it, and under it it hangs straight down, a little behind
  }
  return out;
}
/** Level flight: the drawings climb, so the whole bird is tipped forwards about its breast. Changes the points it is given. */
export function level(b: Bird, at: Float32Array): Float32Array {
  const c = Math.cos(15 * RAD), s = Math.sin(15 * RAD), [, , x0, y0] = b.root;
  for (let v = 0; v < at.length; v += 2) { const x = at[v] - x0, y = at[v + 1] - y0; at[v] = x0 + x * c - y * s; at[v + 1] = y0 + x * s + y * c; }
  return at;
}
/** a sheet of squares over a drawing of this size */
export function gridOf(w: number, h: number, cell: number): { src: Float32Array; index: Uint16Array } {
  const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1, src = new Float32Array(nx * ny * 2), index = new Uint16Array((nx - 1) * (ny - 1) * 6);
  for (let j = 0, v = 0; j < ny; j++) for (let i = 0; i < nx; i++) { src[v++] = Math.min(w, i * cell); src[v++] = Math.min(h, j * cell); }
  for (let j = 0, q = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++, q += 6) { const a = j * nx + i; index.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], q); }
  return { src, index };
}
