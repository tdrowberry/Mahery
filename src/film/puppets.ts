import CAST from '../data/filmCast.json';
import { asset } from '../lib/asset';
import { beastBend, beastBones, beastSkin, lungs, manHips, manLegs, nearLeg, smooth, STILL, type Leg, type Man, type Beast, type Gait, type Mat, type Skin } from './limbs';
import type { RGB } from './types';

// The film's actors. Everyone is drawn once, on the model sheet the fights are drawn from, and that one
// drawing is jointed here so that it can stand, breathe, turn its head, lift an arm, blink, frown and
// speak. Nobody can look different from one shot to the next, because there is only one of them.
// tools/art/film-cast.py cuts the sheets up and marks where the joints, eyes and mouths are.

type P = [number, number];
/** from in front, half turned, from behind, and (the animals) from the side */
export type ViewId = 'f' | 'q' | 'b' | 's';
export interface Rig {
  w: number; h: number; /** which way a side view looks: 1 right, -1 left, 0 at us */ face: number;
  neck: P; waist: number; hip: number; chin: number; /** the length of the head */ head: number;
  eyes: number[][]; mouth: (number | string)[] | null; arms: P[][]; legs: P[][];
  /** where each part lies on the sheet: x, y, w, h, and its place in the whole figure */
  parts: number[][]; sheet: P;
  /** an animal from the side: its legs, neck and tail (tools/art/film-beasts.py) */ beast?: Beast;
  /** hip, knee, ankle and toe of each leg, for a figure whose legs are parts of their own (tools/art/film-legs.py) */ limbs?: Leg[];
}
export type CastId = string;
export const rigOf = (id: CastId, view: ViewId): Rig | undefined => { const c = (CAST as unknown as Record<string, Partial<Record<ViewId, Rig>>>)[id]; return c?.[view] ?? c?.f; };
export const castUrl = (id: CastId, view: ViewId) => asset(`/art/cast/${id}-${view}.webp`);

/** What a body is doing. Angles are in degrees; everything is 0 at rest. */
export interface Pose {
  /** the whole body tips, the chest turns over the hips, the head tips over the neck: above 0 is towards where he looks */
  tip?: number; lean?: number; head?: number;
  /** all of it turns about the eyes, or a hand about its palm: for a head laid down, or a blade held level */
  roll?: number;
  /** shoulder, elbow, wrist. Above 0 lifts the arm forwards */
  near?: [number, number, number]; far?: [number, number, number];
  /** 1 is a worried, open brow, -1 a scowl */
  brow?: number;
  /** 0 open eyes, 1 shut */
  lids?: number;
  /** where he looks: across and down, -1 to 1 */
  gaze?: P;
  /** 1 is a smile */
  smile?: number;
  /** an animal only: 1 is its gentle face, with the ears back and the corner of the mouth down */
  tender?: number;
  /** how far the mouth is open when he is not speaking */
  jaw?: number;
  /** 1 is a full stride */
  walk?: number;
  /** out of breath, 0 to 1 */
  pant?: number;
  /** an animal's ears: 1 is pricked, -1 laid flat */
  ears?: number;
}
export interface Key extends Pose { /** when it starts and how long it takes, in ms */ at?: number; ms?: number; /** where he has got to, in the picture */ x?: number; y?: number; h?: number; alpha?: number; /** the lens finds him, or lets him go */ soft?: number; dark?: number }
export interface Actor extends Pose {
  who: CastId; view?: ViewId;
  /** he is not standing and talking but fighting, falling or lying there: poses from the fight's own sheets, as [clip, frame, ms to reach it] */
  moves?: [string, number, number][];
  /** standing: his neck is above x, his feet are on y, and h is how tall he is. A `face` is placed by the middle of the eyes instead, and h is the length of the head */
  x: number; y: number; h: number; face?: boolean;
  /** 1 looks to the right, -1 to the left */
  look?: 1 | -1;
  /** what he does during the shot */
  keys?: Key[];
  /** his mouth moves while this one speaks (see Beat.who) */
  as?: string;
  /** only these parts of him: 0 is the body, 1 the near arm, 2 the far one. For somebody who is held on to, and stands between a man and his own arm */ only?: number[];
  /** the light on him, if it is not that of the place */
  light?: RGB; rim?: RGB; side?: number; /** eyes and edges burn in this colour */ glow?: RGB;
  /** a shape against the light */ dark?: number;
  /** out of focus, 0 to 1 */ soft?: number;
  /** the hunger has gone out of the eyes, 0 to 1 */ mild?: number;
  shadow?: number; alpha?: number;
  /** 1 is twenty years on: grey in his hair, and lines in his face */ age?: number;
  /** painted over in this colour, this strongly, as the lesser ones of a tribe are in the fights */ tint?: [number, number, number, number];
}

const RAD = Math.PI / 180, CELL = 26;
const step = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type M = [number, number, number, number, number, number];
const turn = (p: P, deg: number): M => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]]; };
const mul = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];

interface PartMesh { src: Float32Array; bones: Uint8Array; w: Float32Array; index: Uint16Array; box: number[]; skin?: Skin }
const HIP = 0, CHEST = 1, HEAD = 2, ARM = 3, LEG = 9;
/** the parts in the order they are drawn, the furthest away first */
export const orderOf = (rig: Rig): number[] => {
  if (rig.beast) { const have = rig.beast.legs.flatMap((l, i) => (l ? [i] : [])); return [...have.flatMap((i, n) => (i > 1 ? [n + 1] : [])), 0, ...have.flatMap((i, n) => (i < 2 ? [n + 1] : []))]; }
  const near = rig.limbs ? nearLeg(rig.limbs) : 0, legs = rig.limbs ? [4 - near, 3 + near] : [];
  return rig.face ? [2, ...legs, 0, 1] : [...legs, 0, 1, 2];
};

/** which bones carry each point of a part */
function mesh(rig: Rig, n: number): PartMesh {
  const box = rig.parts[n], [, , w, h, ox, oy] = box, nx = Math.ceil(w / CELL) + 1, ny = Math.ceil(h / CELL) + 1;
  const src = new Float32Array(nx * ny * 2), bones = new Uint8Array(nx * ny * 3), wt = new Float32Array(nx * ny * 3), index = new Uint16Array((nx - 1) * (ny - 1) * 6);
  for (let j = 0, v = 0; j < ny; j++) for (let i = 0; i < nx; i++, v++) {
    const x = ox + Math.min(w, i * CELL), y = oy + Math.min(h, j * CELL);
    src[v * 2] = x; src[v * 2 + 1] = y;
    let b: [number, number, number] = [HIP, HIP, HIP], k: [number, number, number] = [1, 0, 0];
    if (n > 2 && rig.limbs) { // a leg
      const L = rig.limbs[n - 3], at = LEG + (n - 3) * 3, hold = step(rig.hip, rig.hip + 190, y), shin = step(-70, 60, y - L[1][1]), foot = step(-34, 26, y - L[2][1]);
      b = shin > 0 ? [at, at + 1, at + 2] : [HIP, at, at]; k = shin > 0 ? [1 - shin, shin * (1 - foot), shin * foot] : [1 - hold, hold, 0];
    } else if (n > 0 && !rig.beast && rig.arms.length) { // an arm
      const [s, e, r] = rig.arms[n - 1], len = Math.hypot(r[0] - s[0], r[1] - s[1]), ux = (r[0] - s[0]) / len, uy = (r[1] - s[1]) / len, at = ARM + (n - 1) * 3;
      const lo = step(-46, 46, (x - e[0]) * ux + (y - e[1]) * uy), hand = step(-26, 26, (x - r[0]) * ux + (y - r[1]) * uy);
      b = [at, at + 1, at + 2]; k = [1 - lo, lo * (1 - hand), lo * hand];
    } else {
      const wide = rig.legs.length || rig.arms.length ? 0.22 : 0.05;
      const people = rig.legs.length || rig.arms.length, up = 1 - step(people ? -18 : -rig.head * 0.25, people ? 54 : rig.head * 0.6, y - rig.neck[1] + Math.abs(x - rig.neck[0]) * wide - 8), chest = 1 - step(rig.waist - 70, rig.hip + 10, y);
      b = [HIP, CHEST, HEAD]; k = [(1 - chest) * (1 - up), chest * (1 - up), up];
      if (rig.limbs) { // the thighs are on the body, and the cloth between them goes with both
        const d = rig.limbs.map((l) => Math.abs(x - lerp(l[0][0], l[1][0], Math.min(1, Math.max(0, (y - l[0][1]) / (l[1][1] - l[0][1])))))), hold = step(rig.hip, rig.hip + 190, y) * (1 - step(105, 190, Math.min(...d))), m = step(-70, 70, d[0] - d[1]);
        if (hold > 0) { b = [HIP, LEG, LEG + 3]; k = [1 - hold, hold * (1 - m), hold * m]; }
      } else if (rig.legs.length && y > rig.hip) {
        const near = rig.legs.map((l) => { const a = y < l[1][1] ? 0 : 1, t = Math.min(1, Math.max(0, (y - l[a][1]) / (l[a + 1][1] - l[a][1]))); return Math.abs(x - lerp(l[a][0], l[a + 1][0], t)); });
        const m = near[0] <= near[1] ? 0 : 1, hold = step(rig.hip, rig.hip + 190, y) * (1 - step(105, 190, near[m])), shin = step(-60, 60, y - rig.legs[m][1][1]);
        b = [HIP, LEG + m * 2, LEG + m * 2 + 1]; k = [1 - hold, hold * (1 - shin), hold * shin];
      }
    }
    bones.set(b, v * 3); wt.set(k, v * 3);
  }
  for (let j = 0, q = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; index.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], q); q += 6; }
  return { src, bones, w: wt, index, box, skin: rig.beast && beastSkin(rig as Rig & { beast: Beast }, n, src) };
}
/** where the corner of an animal's mouth is on its three-quarter drawing, and then the tips of its ears */
export const TENDER: Record<string, P[]> = {
  bear: [[796, 426], [634, 77], [938, 90]], moose: [[173, 530]], boar: [[709, 502], [485, 79], [775, 66]], elk: [[126, 605], [356, 406], [103, 430]], platypus: [[211, 238]], mountainLion: [[189, 362], [281, 32], [54, 49]],
  bobcat: [[171, 424], [285, 48], [57, 70]], buffalo: [[132, 623], [409, 313]], wolf: [[192, 384], [258, 42], [78, 48]],
};
const meshes = new WeakMap<Rig, PartMesh[]>();
export const meshesOf = (rig: Rig) => { let m = meshes.get(rig); if (!m) { m = rig.parts.map((_, i) => mesh(rig, i)); meshes.set(rig, m); } return m; };

const NUM = ['roll', 'tip', 'lean', 'head', 'brow', 'lids', 'smile', 'tender', 'jaw', 'walk', 'pant', 'ears', 'soft', 'dark', 'x', 'y', 'h', 'alpha'] as const;
const VEC = ['near', 'far', 'gaze'] as const;
export type Now = Required<Omit<Pose, 'near' | 'far' | 'gaze'>> & { near: number[]; far: number[]; gaze: number[]; x: number; y: number; h: number; alpha: number; soft: number; dark: number };
/** where an actor has got to, this long into the shot */
export function poseAt(a: Actor, ms: number): Now {
  const now = { roll: 0, tip: 0, lean: 0, head: 0, brow: 0, lids: 0, smile: 0, tender: 0, jaw: 0, walk: 0, pant: 0, ears: 0, soft: 0, dark: 0, near: [0, 0, 0], far: [0, 0, 0], gaze: [0, 0], alpha: 1 } as unknown as Now;
  for (const k of NUM) if (a[k] !== undefined) now[k] = a[k]!;
  for (const k of VEC) if (a[k]) now[k] = [...a[k]!];
  for (const key of a.keys ?? []) {
    const t = Math.min(1, Math.max(0, (ms - (key.at ?? 0)) / Math.max(1, key.ms ?? 700))); if (t <= 0) continue;
    const e = key.walk !== undefined || key.x !== undefined ? t : t * t * (3 - 2 * t);
    for (const k of NUM) if (key[k] !== undefined) now[k] = lerp(now[k], key[k]!, k === 'walk' ? step(0, 0.12, t) * (key.walk ? 1 - step(0.9, 1, t) : 1) : e);
    for (const k of VEC) if (key[k]) now[k] = now[k].map((v, i) => lerp(v, key[k]![i], e));
  }
  return now;
}

/**
 * How somebody walks: from the ground covered in the picture, so that a foot that is down stays where it is.
 * A short way is gone in short steps and a long one in long steps, never in slow ones.
 * @param wide how many times wider than high the picture is
 */
export function gaitOf(a: Actor, ms: number, wide: number, beat: number): Gait {
  let at = { x: a.x, y: a.y, h: a.h, walk: a.walk ?? 0 }, phase = 0, out: Gait = STILL;
  const keys = (a.keys ?? []).filter((k) => k.walk !== undefined || k.x !== undefined);
  if (!keys.length) return at.walk ? { phase: ms / beat, stride: tallOf(rigOf(a.who, a.view ?? 'f')!) * 0.35, on: at.walk } : STILL;
  for (const k of keys) {
    const from = k.at ?? 0, long = Math.max(1, k.ms ?? 700), to = { x: k.x ?? at.x, y: k.y ?? at.y, h: k.h ?? at.h, walk: k.walk ?? at.walk }, h = (at.h + to.h) / 2;
    if (to.walk > 0 && ms > from) {
      const far = (Math.abs(to.x - at.x) * wide + Math.abs(to.y - at.y) * 0.4) / h, steps = Math.max(far / 0.86, Math.min(long / beat, Math.max(far / 0.56, long / (beat * 1.35))), 0.5), k1 = Math.min(1, (ms - from) / long);
      out = { phase: phase + steps * k1, stride: Math.max(0.12, (Math.abs(to.x - at.x) * wide) / h / steps), on: to.walk * smooth(0, 320, ms - from) * (1 - smooth(long - 60, long + 300, ms - from)) }; phase += steps * k1;
    }
    at = to;
  }
  return { ...out, phase, stride: out.stride * tallOf(rigOf(a.who, a.view ?? 'f')!) };
}

/** the figure's own size, so that antlers and head-dresses stand above a man instead of making him smaller */
export const tallOf = (rig: Rig) => (rig.head === 228 ? rig.h - rig.chin + 232 : rig.h);

const bodies = new WeakMap<Rig, M[]>(), frames = new WeakMap<Rig, Mat[]>();
/** call this before a figure is drawn: its joints are worked out once for all of its parts */
export const freshen = (rig: Rig) => { bodies.delete(rig); frames.delete(rig); };
/** A person. The feet stand on the ground and the body is carried over them; a breath fills the chest and lifts the shoulders, and the head only follows. */
function bendMan(rig: Rig & { limbs: Leg[] }, part: PartMesh, p: Now, t: number, seed: number, still: boolean, gait: Gait): Float32Array {
  const dir = rig.face || 1, u = rig.h / 1400, every = 4.2 - p.pant * 2.6, air = still ? 0 : lungs(t, every), deep = 1 + p.pant * 2.4, ph = gait.phase * Math.PI * 2, on = gait.on;
  let M = bodies.get(rig);
  if (!M) {
    const waist: P = [rig.neck[0], rig.waist], feet: P = [rig.neck[0], rig.h], hub: P = rig.eyes.length ? [rig.eyes.reduce((s, e) => s + e[0], 0) / rig.eyes.length, rig.eyes.reduce((s, e) => s + e[1], 0) / rig.eyes.length] : [rig.neck[0], rig.chin - rig.head * 0.5];
    const hip = mul(mul(turn(hub, p.roll * dir), turn(feet, p.tip * dir)), still ? [1, 0, 0, 1, 0, 0] : manHips(rig as Man, gait, t, seed)), swing = on * Math.cos(ph) * (rig.face ? 1 : 0.4);
    const chest = mul(hip, mul([1, 0, 0, 1, 0, -air * 3.4 * deep * u], turn(waist, p.lean * dir + (1 - on) * Math.sin(t * 0.47 + seed + 0.5) * 0.45 + on * (rig.face ? 3 * dir + Math.sin(ph * 2) * 0.9 + Math.cos(ph) * 1.6 : Math.sin(ph) * 2.6) - air * 0.25 * deep * dir)));
    const late = still ? 0 : lungs(t - every * 0.1, every), head = mul(chest, turn(rig.neck, p.head * dir - on * (rig.face ? 2.2 * dir + Math.sin(ph * 2 - 0.7) * 0.8 : Math.sin(ph - 0.3) * 1.9) + Math.sin(t * 0.61 + 2) * 0.55 + Math.sin(t * 0.27 + seed) * 0.6 - (late - 0.5) * p.pant * 3 * dir));
    M = [hip, chest, head];
    rig.arms.forEach((a, i) => {
      const [s, e, h] = i ? p.far : p.near, out = rig.face ? dir : i ? -1 : 1, go = i ? swing : -swing, sway = Math.sin(t * 0.7 + i * 2 + seed) * 0.7 + go * 19 - air * deep * 0.5;
      const up = mul(chest, turn(a[0], (-s - sway) * out)), lo = mul(up, turn(a[1], -(e + on * (6 + 7 * Math.max(0, go))) * out)), hand = mul(lo, turn(a[2], -(h + go * 5) * out)); M!.push(up, lo, hand);
    });
    while (M.length < LEG) M.push(chest);
    M.push(...manLegs(rig as Man, hip as Mat, gait, dir)); bodies.set(rig, M);
  }
  const n = part.src.length / 2, out = new Float32Array(n * 2), body = part === meshesOf(rig)[0], cy = rig.neck[1] + (rig.waist - rig.neck[1]) * 0.42, ry = (rig.waist - rig.neck[1]) * 0.6, fill = air * 0.011 * deep;
  // hair and feathers beside the face stir in the air
  const fx = rig.eyes.length ? rig.eyes.reduce((q, e) => q + e[0], 0) / rig.eyes.length : rig.neck[0], fy = rig.eyes.length ? rig.eyes[0][1] : rig.neck[1] - rig.head * 0.6, wind = still || !body ? 0 : rig.head * 0.02;
  for (let v = 0; v < n; v++) {
    let x = part.src[v * 2]; const y = part.src[v * 2 + 1]; let X = 0, Y = 0;
    if (body && fill) x += (x - rig.neck[0]) * fill * Math.exp(-(((y - cy) / ry) ** 2)) * part.w[v * 3 + 1];
    if (wind && y > fy && y < fy + rig.head * 2.4) x += wind * (Math.sin(t * 1.25 + y * 0.011) + 0.5 * Math.sin(t * 2.3 + y * 0.02 + x * 0.01)) * step(rig.head * 0.4, rig.head * 0.8, Math.abs(part.src[v * 2] - fx)) * step(fy, fy + rig.head * 0.5, y) * (1 - step(fy + rig.head * 1.3, fy + rig.head * 2.4, y));
    for (let k = 0; k < 3; k++) { const w = part.w[v * 3 + k]; if (!w) continue; const m = M[part.bones[v * 3 + k]]; X += w * (m[0] * x + m[2] * y + m[4]); Y += w * (m[1] * x + m[3] * y + m[5]); }
    out[v * 2] = X; out[v * 2 + 1] = Y;
  }
  return out;
}

/** Bend a part. Returns points in the figure's own pixels. */
export function bend(rig: Rig, part: PartMesh, p: Now, time: number, seed: number, still: boolean, gait: Gait = STILL): Float32Array {
  if (rig.beast && part.skin) {
    const beast = rig as Rig & { beast: Beast }, pose = { head: p.head, tip: p.tip, lean: p.lean, roll: p.roll, pant: still ? 0 : p.pant, gait }, T = still ? 0 : time;
    if (!frames.has(rig)) frames.set(rig, beastBones(beast, pose, T, seed));
    return beastBend(beast, part.src, part.skin, frames.get(rig)!, part === meshesOf(rig)[0], pose, T, seed);
  }
  if (rig.limbs) return bendMan(rig as Rig & { limbs: Leg[] }, part, p, still ? 0 : time + seed * 7.3, seed, still, gait);
  const t = still ? 0 : time + seed * 7.3, breath = lungs(t, 4.2 - p.pant * 2.6) * 2 - 1, dir = rig.face || 1, people = rig.legs.length > 0 || rig.arms.length > 0;
  const stride = p.walk ? Math.sin(t * 5.2) * p.walk : 0, waist: P = [rig.neck[0], rig.waist], feet: P = [rig.neck[0], rig.h];
  const hub: P = rig.eyes.length ? [rig.eyes.reduce((s, e) => s + e[0], 0) / rig.eyes.length, rig.eyes.reduce((s, e) => s + e[1], 0) / rig.eyes.length] : [rig.neck[0], rig.chin - rig.head * 0.5];
  const hip: M = mul(mul(turn(hub, p.roll * dir), [1, 0, 0, 1, 0, p.walk && (people || rig.face || rig.eyes.length) ? -Math.abs(Math.cos(t * 5.2)) * 9 * p.walk : 0]), turn(feet, p.tip * dir));
  const chest = mul(hip, mul([1, 0, 0, 1, Math.sin(t * 0.55) * 1.6, -breath * (people ? 2.1 : 3) * (1 + p.pant * 2)], turn(waist, p.lean * dir + Math.sin(t * 0.62 + 1) * 0.35 + stride * 1.2)));
  const nod = people ? p.head : 13 * Math.tanh(p.head / 11), head = mul(chest, turn(rig.neck, nod * dir + Math.sin(t * 0.83 + 2) * (people ? 0.7 : 1.1)));
  const M: M[] = [hip, chest, head];
  rig.arms.forEach((a, i) => {
    const [s, e, h] = i ? p.far : p.near, out = rig.face ? dir : i ? -1 : 1, sway = Math.sin(t * 0.9 + i * 2) * 0.8 + (i ? stride : -stride) * 9;
    // forwards is up and towards where he looks: a hanging arm turns against the clock when he looks right
    const up = mul(chest, turn(a[0], (-s + sway) * out)), lo = mul(up, turn(a[1], -e * out)), hand = mul(lo, turn(a[2], -h * out)); M.push(up, lo, hand);
  });
  while (M.length < LEG) M.push(chest);
  rig.legs.forEach((l, i) => { const s = (i ? -stride : stride) * 13, up = mul(hip, turn(l[0], -s * dir)); M.push(up, mul(up, turn(l[1], Math.max(0, s) * 1.3 * dir))); });
  const n = part.src.length / 2, out = new Float32Array(n * 2), behind = !people && !rig.face && !rig.eyes.length && p.walk ? p.walk : 0, legs = !people && !behind && p.walk ? p.walk : 0;
  for (let v = 0; v < n; v++) {
    const x = part.src[v * 2], y = part.src[v * 2 + 1]; let X = 0, Y = 0;
    for (let k = 0; k < 3; k++) { const w = part.w[v * 3 + k]; if (!w) continue; const m = M[part.bones[v * 3 + k]]; X += w * (m[0] * x + m[2] * y + m[4]); Y += w * (m[1] * x + m[3] * y + m[5]); }
    // from behind, with a tail over the legs: each foot is only picked up and put down
    if (behind) {
      const c = t * 5.2, dx = x - rig.neck[0], side = step(-34, 34, dx), up = (q: number) => Math.max(0, Math.sin(c + q * Math.PI)) ** 1.2, high = 1 - step(rig.h * 0.5, rig.h * 0.82, y);
      Y -= step(rig.h * 0.62, rig.h * 0.86, y) * ((1 - side) * up(0) + side * up(1)) * rig.h * 0.05 * behind;
      X += Math.sin(c) * rig.h * 0.013 * behind * high; Y -= Math.abs(Math.sin(c)) * rig.h * 0.008 * behind * high; // the weight goes over the leg that stands
      const arm = step(rig.h * 0.1, rig.h * 0.17, Math.abs(dx)) * step(rig.h * 0.24, rig.h * 0.46, y) * (1 - step(rig.h * 0.6, rig.h * 0.68, y)); Y += arm * Math.sin(c) * Math.sign(dx) * rig.h * 0.016 * behind;
    }
    // an animal has no joints in its legs: each of them swings from the belly down, a little after the one before it
    if (legs && y > rig.h * 0.56) { const k = (y - rig.h * 0.56) / (rig.h * 0.44), at = t * 5.2 + (x / rig.w) * 9.5; X += Math.sin(at) * k * rig.h * 0.075 * legs; Y -= Math.max(0, Math.cos(at)) * k * k * rig.h * 0.045 * legs; }
    out[v * 2] = X; out[v * 2 + 1] = Y;
  }
  return out;
}

/** how open a speaking mouth is */
export const chatter = (t: number) => Math.max(0, 0.5 + 0.5 * Math.sin(t * 13.1) * Math.sin(t * 7.7 + 1) + 0.28 * Math.sin(t * 21 + 2)) * (Math.sin(t * 2.3) > -0.72 ? 1 : 0.12);
/** Hands while somebody speaks, in degrees at the shoulder, the elbow and the wrist. They rise, stay a moment and sink; which hand it is, and how high, changes. */
export function gesture(t: number, say: number): { near: number[]; far: number[] } {
  const every = 2.3, n = Math.floor(t / every), q = t / every - n, pick = (s: number) => { const v = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  const up = step(0.04, 0.3, q) * (1 - step(0.62, 0.98, q)), beat = Math.sin(step(0.3, 0.62, q) * Math.PI * 2) * 3.5, high = 0.55 + 0.45 * pick(1), both = pick(2) > 0.7, left = pick(3) > 0.45;
  const arm = (on: number) => { const k = up * on * say; return [k * (13 + 9 * high), k * (34 * high + 18 + beat), k * (8 - beat)]; };
  return { near: arm(both || left ? 1 : 0.12), far: arm(both || !left ? 0.9 : 0.12) };
}
/** eyelids on their own: a blink every few seconds */
export const blink = (t: number, seed: number) => { const k = (t + seed * 3.7) % (3.1 + (seed % 1) * 1.9); return k < 0.17 ? Math.sin((k / 0.17) * Math.PI) : 0; };

export const PUPPET_VS = `#version 300 es
layout(location=0) in vec2 aAt; layout(location=1) in vec2 aSrc;
uniform vec4 uPlace; uniform vec2 uStage; out vec2 vSrc; out vec2 vAt;
void main(){ vec2 p=uPlace.xy+aAt*uPlace.zw; vSrc=aSrc; vAt=p; gl_Position=vec4(p.x/uStage.x*2.-1., 1.-p.y/uStage.y*2., 0., 1.); }`;

/** One part of a figure. The face is pushed about here, pixel by pixel, on the drawing itself. */
export const PUPPET_FS = `#version 300 es
precision highp float;
in vec2 vSrc; in vec2 vAt; out vec4 o; uniform sampler2D uTex;
uniform vec4 uBox; uniform vec2 uOff, uSheet, uFig, uStage;
uniform vec4 uEye[2]; uniform int uEyes; uniform vec4 uMouth; uniform int uMouthKind; uniform float uChin;
uniform float uCalm, uBrow, uLids, uSmile, uJaw, uDir, uSat, uSide, uDark, uSoft, uAlpha, uLow, uHead, uFace; uniform vec2 uGaze; uniform vec3 uLight, uRim, uHaze, uGlow; uniform float uGlowOn; uniform vec4 uTint; uniform vec4 uPull[3]; uniform int uPulls; uniform float uAge, uMild, uKey, uMidX, uSpan;
float hn(float x){ return fract(sin(x*91.7)*4375.5); } float ln(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hn(i),hn(i+1.),f); }
vec4 at(vec2 s){ vec2 q=s-uOff; if(q.x<.5||q.y<.5||q.x>uBox.z-.5||q.y>uBox.w-.5) return vec4(0.); vec2 uv=(uBox.xy+q)/uSheet;
  if(uSoft<.01) return texture(uTex,uv); vec4 c=vec4(0.); float r=uSoft*9.; for(int i=0;i<8;i++){ float a=float(i)*.785; c+=texture(uTex,uv+vec2(cos(a),sin(a))*r/uSheet,uSoft*2.); } return c*.125; }
float gau(vec2 d, vec2 r){ d/=r; return exp(-dot(d,d)); }
void main(){
  vec2 s=vSrc; float gap=0., lidA=0., lash=0., lidK=0., u=uHead/228.; vec4 lidE=vec4(0.); vec2 inEye=vec2(0.); vec3 inside=vec3(.09,.025,.03);
  if(uFace>.5){
    for(int i=0;i<uPulls;i++) s-=uPull[i].zw*gau(vSrc-uPull[i].xy-uPull[i].zw*.6,i==0?uHead*vec2(.085,.06):uHead*vec2(.15,.19));
    // the mouth
    if(uMouthKind==1){ // lips: everything under them goes down with the jaw
      vec2 a=uMouth.xy, b=uMouth.zw, m=(a+b)*.5; float w=length(b-a)*.5, X=(s.x-m.x)/w, line=mix(a.y,b.y,clamp((s.x-a.x)/(b.x-a.x),0.,1.));
      float d=max(0.,uJaw*13.*sqrt(max(0.,1.-X*X*1.15))-1.6), wide=uJaw*13.*(1.-smoothstep(.9,2.3,abs(X)));
      float y=s.y-line; if(y>0.&&y<d){ gap=1.; float k=y/max(d,.01); inside=mix(vec3(.5,.42,.36),inside,smoothstep(.12,.34,k)); inside=mix(inside,vec3(.32,.1,.1),smoothstep(.6,1.,k)*.8); inside=mix(vec3(.27,.21,.21),inside,smoothstep(2.,8.,d)); }
      else if(y>=d){ float down=(1.-smoothstep(uChin-4.,uChin+34.,s.y)); s.y-=mix(d,wide,smoothstep(0.,26.,y))*down; }
      // its corners
      float c=max(gau(vSrc-a,vec2(15.,12.)*max(u,1.)),gau(vSrc-b,vec2(15.,12.)*max(u,1.))); s.y+=uSmile*6.*max(u,1.)*c; }
    if(uMouthKind>=2){ // a snout or a beak: the under half swings from its hinge
      vec2 a=uMouth.xy, b=uMouth.zw, d=b-a; float L=length(d); vec2 t=d/L, n=vec2(-t.y,t.x); if(n.y<0.) n=-n; vec2 q=vSrc-a; float k=dot(q,t)/L, y=dot(q,n);
      float open=uJaw*L*.17*clamp(k,0.,1.15);
      if(uMouthKind==3) { if(k>-.35) s-=n*open*.75*smoothstep(-3.,L*.14,y)*(1.-smoothstep(L*.42,L*.8,y)); } // teeth that close past each other: the skin gives instead
      else if(k>0.&&k<1.02&&y>0.&&y<open) { gap=1.; inside=vec3(.16,.03,.04); }
      else if(y>=open&&k>-.35) s-=n*uJaw*L*.17*clamp(k+.05,0.,1.15)*(1.-smoothstep(L*.42,L*.8,y)); }
    // the brows, and then the eyes under them
    vec2 mid=uEyes>1?(uEye[0].xy+uEye[1].xy)*.5:uEye[0].xy+vec2(uDir*30.,0.);
    for(int i=0;i<uEyes;i++){ vec4 e=uEye[i]; float in_=sign(mid.x-e.x); vec2 q=vSrc-e.xy;
      float lift=gau(q-vec2(in_*e.z*.75,-e.w*2.3),vec2(e.z*1.25,e.w*1.9))-gau(q-vec2(-in_*e.z*1.2,-e.w*2.5),vec2(e.z*1.3,e.w*1.9))*.55;
      float kind=max(uBrow,0.); if(kind>.01) lift=mix(lift,gau(q-vec2(in_*e.z*.8,-e.w*2.5),vec2(e.z*1.2,e.w*2.9))*1.45-gau(q-vec2(-in_*e.z*1.25,-e.w*2.4),vec2(e.z*1.2,e.w*2.7))*.95,min(1.,kind*1.6));
      s.y+=uBrow*lift*7.*u*(e.z/14./max(u,.01)>1.6?.8:1.);
      vec2 r=q/e.zw; float R=dot(r,r);
      if(R<1.7){ s.xy-=uGaze*e.zw*vec2(.34,.3)*(1.-smoothstep(.2,1.3,R)); }
      if(abs(r.x)<1.25){ float bow=sqrt(max(0.,1.-r.x*r.x*.64)), top=-e.w*bow*1.12, low=e.w*bow*.85, edge=mix(top,low,uLids);
        if(uLids>.03){ // skin, soft into the brow above it and ending in one line of lashes, which is a flatter curve than the eye
          float shut=smoothstep(.6,1.,uLids), side=1.-smoothstep(1.02,1.24,abs(r.x)); edge=mix(edge,e.w*(.62-.42*r.x*r.x),shut); float up=smoothstep(top-e.w*(.25+.5*shut),top+e.w*.1,q.y);
          lidA=up*side*(1.-smoothstep(edge-.7,edge+.7,q.y)); lash=exp(-pow((q.y-edge+.6*u)/(1.75*u*(1.15-.6*r.x*r.x)),2.))*(1.-smoothstep(.9,1.2,abs(r.x))); lidE=e; lidK=clamp((q.y-top)/max(edge-top,1.),0.,1.); }
        if(lidA<.5) inEye=vec2(1.-smoothstep(.55,1.1,R),0.); } }
  }
  vec4 t=at(s); if(uFace>.5&&uEyes>1&&uMouthKind<2&&uBrow>.05){ // a kind brow is a smooth one: the frown between his eyes goes
    vec2 g=vSrc-(uEye[0].xy+uEye[1].xy)*.5-vec2(0.,-uHead*.075); float ease=uCalm*min(1.,uBrow*1.5)*(1.-smoothstep(.55,1.,length(g/(uHead*vec2(.062,.1))))); if(ease>.01){ vec3 near=vec3(0.); float n=0., top=0.;
      for(int i=0;i<24;i++){ float a=float(i)*2.4, d=sqrt(float(i)+.5)*uHead*.0125; vec4 c=at(s+vec2(cos(a),sin(a))*d); float l=dot(c.rgb,vec3(.33)); float w=l*l*c.a+1e-4; near+=c.rgb*w; n+=w; } near/=n; t.rgb=mix(t.rgb,max(t.rgb,near),ease*.85); } }
  if(gap>.5) t=vec4(inside,1.)*max(t.a,at(vSrc).a); float a=t.a; if(a<.004) discard;
  vec3 c=t.rgb/a;
  if(lidA>.003){ vec3 sum=vec3(0.); float n=1e-3; vec2 m=vec2(mix(lidE.x,vSrc.x,.72),lidE.y+lidE.w*(2.05+lidK*.5)); for(int i=0;i<9;i++){ float g=float(i)*2.4, d=sqrt(float(i))*lidE.w*(uEyes>1&&uMouthKind<2?.24:.03); vec4 k=at(m+vec2(cos(g)*1.4,sin(g))*d); float w=k.a*(.15+dot(k.rgb,vec3(.33))); sum+=k.rgb/max(k.a,.01)*w; n+=w; }
    vec3 skin=sum/n*(.8+.2*sin(lidK*2.6)); c=mix(c,skin,lidA); }
  c*=1.-.82*lash;
  if(uAge>.01){ // twenty years: his hair goes grey in streaks, first at the temples, and there are lines round the eyes and across the brow
    vec2 m=uEyes>1?(uEye[0].xy+uEye[1].xy)*.5:uEyes>0?uEye[0].xy:vec2(-9e3); vec2 f=(vSrc-m-vec2(0.,uHead*.14))/(uHead*vec2(.32,.42)); float in_face=1.-smoothstep(.72,1.02,length(f)), y=dot(c,vec3(.3,.59,.11));
    float hair=(1.-smoothstep(.2,.36,y))*(1.-smoothstep(.07,.15,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))))*(1.-in_face)*(1.-smoothstep(uChin+uHead*.55,uChin+uHead*.95,vSrc.y)), far=vSrc.x*.16/max(u,.2);
    float from=length((vSrc-m)/(uHead*vec2(.42,.62))), temple=1.-smoothstep(.95,1.9,from), feather=smoothstep(1.95,2.35,length((vSrc-m-vec2(0.,uHead*.1))/(uHead*vec2(.42,.9)))), lock=.72+.28*ln(vSrc.x*.03/max(u,.2)+ln(vSrc.y*.006/max(u,.2))*3.);
    float lit=.14; if(uEyes<1){ float off=abs(vSrc.x-uMidX)/uHead; hair=(1.-smoothstep(.42,.62,off))*(1.-smoothstep(uChin-uHead*.06,uChin+uHead*.62-off*uHead*.5,vSrc.y))*(1.-smoothstep(.3,.42,y)*smoothstep(.12,.2,c.r-c.b)); temple=1.; feather=0.; lit=.2; }
    vec3 grey=vec3(.74,.74,.76)*(lit+y*3.4); if(uEyes<1) grey=min(vec3(.68,.75,.86)*(lit+y*3.4),vec3(.68,.75,.86)*max(.74,y*1.45)); c=mix(c,grey,uAge*hair*lock*(.5+.45*temple)*(1.-feather));
    for(int i=0;i<uEyes;i++){ vec4 e=uEye[i]; vec2 q=(vSrc-e.xy)/e.zw; float bag=abs(q.y-1.9+q.x*q.x*.5)*e.w/u; c*=1.-.3*uAge*(1.-smoothstep(.6,2.2,bag))*(1.-smoothstep(.7,1.1,abs(q.x))); }
    if(uEyes>1) for(int i=0;i<3;i++){ vec2 q=vSrc-m; float line=abs(q.y+uHead*(.2+float(i)*.052)+sin(q.x/uHead*9.+float(i))*uHead*.006)/u; c*=1.-.24*uAge*(1.-smoothstep(.5,2.,line))*(1.-smoothstep(uHead*.1,uHead*.19,abs(q.x+float(i)*3.))); } }
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); vec3 raw=c; c=mix(c,uTint.rgb*l*(1.15+l*.6),uTint.a*mix(1.,.42,smoothstep(.42,.82,l))); c*=uLight;
  float across=uDir*(vSrc.x/uFig.x-.5);
  if(uMild>.01){ float red=smoothstep(.1,.26,raw.r-max(raw.g,raw.b)*1.35)*step(.5,uFace); c=mix(c,vec3(l)*vec3(1.1,.78,.5),red*uMild); }
  if(abs(uSide)>.05){ float to=-(vSrc.x-uMidX)/uSpan*sign(uSide), K=uKey*min(1.,abs(uSide)), cut=smoothstep(.18,.3,to+(.34-dot(raw,vec3(.33)))*.9); c*=mix(1.+.2*K,1.-.34*K,smoothstep(-1.,1.,to)); c*=mix(vec3(1.),vec3(.7,.66,.8),cut*min(1.,K*1.5)); } // light from one side
  c*=mix(1.04,.72,smoothstep(.4,1.05,vSrc.y/uFig.y));
  // the light that catches him: soft, and only on the side that it comes from
  vec2 r=vec2(uSide*8.,-7.+abs(uSide)*5.)*u; float edge=0.; for(int i=1;i<5;i++) edge+=a-min(a,at(vSrc+r*float(i)*.55).a); edge*=.25;
  float bright=.45+.55*smoothstep(.1,.5,dot(raw,vec3(.33)));
  c+=uRim*bright*mix(smoothstep(0.,1.,edge),smoothstep(.3,.45,edge)*1.15,.75*step(.5,uFace+uKey))*(1.-.6*smoothstep(.4,1.,vSrc.y/uFig.y))*.85;
  c=mix(c,uHaze,.05);
  if(uGlowOn>.01){ float hot=smoothstep(.28,.6,raw.r-max(raw.g,raw.b)*1.15)*step(.5,uFace)*inEye.x; c+=uGlow*uGlowOn*(hot*2.4+smoothstep(.1,1.,edge)*.2); }
  c=mix(c,uHaze*.16,uDark); if(uDark>.3&&uGlowOn>.01) c+=(raw*1.5*smoothstep(.12,.4,max(raw.r,raw.g))+uGlow*.5)*inEye.x*step(.5,uFace)*uDark*uGlowOn*(1.-lidA);
  c=pow(max(c,0.),vec3(1.12)); if(uLow<.999) c*=1.-smoothstep(uLow*.68,uLow,vAt.y/uStage.y);
  o=vec4(c*a,a)*uAlpha;
}`;
