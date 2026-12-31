// How legs carry a body. Feet are put down on the ground and stay there while the body moves on over
// them: the knees follow from where the hip and the foot are. The pace comes from how far somebody
// really goes in the picture, so nobody slides. Used for the animals from the side, and for people.

export type Pt = [number, number];
/** hip, knee, hock, ankle, toe: a person has no hock, and its place is taken by the knee */
export type Leg = Pt[];
export type Mat = [number, number, number, number, number, number];

export const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const TAU = Math.PI * 2;
export const turnAt = (p: Pt, rad: number): Mat => { const c = Math.cos(rad), s = Math.sin(rad); return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]]; };
export const join = (a: Mat, b: Mat): Mat => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
export const put = (m: Mat, p: Pt): Pt => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
const spin = (v: Pt, r: number): Pt => [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)];
/** carries the bone from p to q onto the one from P to Q, without stretching it */
const carry = (p: Pt, q: Pt, P: Pt, Q: Pt): Mat => { const r = Math.atan2(Q[1] - P[1], Q[0] - P[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]), m = turnAt(p, r); return [m[0], m[1], m[2], m[3], m[4] + P[0] - p[0], m[5] + P[1] - p[1]]; };

/** One foot, somewhere in its step. Everything is in the figure's own pixels. */
export interface Step { /** where the toe is, from where it was drawn */ dx: number; lift: number; /** heel up, in radians */ tip: number; /** how far the thigh has swung */ swing: number }
/**
 * @param at how far through the cycle this foot is, 0 to 1: it is on the ground until `duty`
 * @param reach the length of ground it covers while the body passes over it
 */
export function stepOf(at: number, duty: number, reach: number, high: number): Step {
  const p = ((at % 1) + 1) % 1;
  if (p < duty) { const k = p / duty; return { dx: reach * (0.5 - k), lift: 0, tip: 0.62 * smooth(0.72, 1, k) - 0.16 * (1 - smooth(0, 0.14, k)), swing: reach * (0.5 - k) }; }
  const q = (p - duty) / (1 - duty), e = q * q * q * (q * (6 * q - 15) + 10), go = mix(q, e, 0.7);
  return { dx: reach * (go - 0.5), lift: high * Math.sin(Math.PI * q ** 0.85) ** 1.15, tip: mix(0.62, -0.16, smooth(0, 0.8, q)), swing: reach * (go - 0.5) };
}

/** Bones for one leg: thigh, shin, foot (with a hock: thigh, shin, cannon, foot). `hip` is how the body carries the hip. */
export function legBones(L: Leg, hip: Mat, s: Step, centre: number, thigh: number, dir: number, /** the knee can only bend forwards, whichever way it was drawn */ strict = false): Mat[] {
  const n = L.length, ankle = L[n - 2], toe = L[n - 1], hock = n === 5, up = put(hip, L[0]);
  const tip = s.tip * dir, foot: Pt = [toe[0] - ankle[0], toe[1] - ankle[1]], back = spin(foot, tip);
  const goal: Pt = [toe[0] + centre + s.dx * dir - back[0], toe[1] - s.lift - back[1]];
  // the first joint: with a hock the thigh only leads the way, and the two bones under it do the reaching
  let first: Pt = hock ? (() => { const v = spin([L[1][0] - L[0][0], L[1][1] - L[0][1]], -((s.swing * dir + centre) / Math.max(1, ankle[1] - L[0][1])) * thigh); return [up[0] + v[0], up[1] + v[1]] as Pt; })() : up;
  const A = hock ? L[1] : L[0], B = hock ? L[2] : L[1], a = Math.hypot(B[0] - A[0], B[1] - A[1]), b = Math.hypot(ankle[0] - B[0], ankle[1] - B[1]);
  // on a slope the thigh gives as well, as far as it takes for the foot to reach the ground
  if (hock && strict) {
    const v: Pt = [first[0] - up[0], first[1] - up[1]], at = (r: number): Pt => { const w = spin(v, r); return [up[0] + w[0], up[1] + w[1]]; }, short = (q: Pt) => Math.hypot(goal[0] - q[0], goal[1] - q[1]) - (a + b) * 0.999;
    if (short(first) > 0) { const to = short(at(0.02)) < short(at(-0.02)) ? 1 : -1; let r = 0; while (r < 1 && short(at((r + 0.02) * to)) < short(at(r * to))) { r += 0.02; if (short(at(r * to)) <= 0) break; } first = at(r * to); }
  }
  let dx = goal[0] - first[0], dy = goal[1] - first[1]; const far = Math.hypot(dx, dy) || 1, d = Math.min(far, (a + b) * 0.9995); dx /= far; dy /= far;
  const side = strict && !hock ? -dir : Math.sign((B[0] - A[0]) * (ankle[1] - A[1]) - (B[1] - A[1]) * (ankle[0] - A[0])) || (hock ? 1 : -dir), along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
  const bend: Pt = [first[0] + dx * along + dy * out * side, first[1] + dy * along - dx * out * side], heel: Pt = [first[0] + dx * d, first[1] + dy * d], end: Pt = [heel[0] + back[0], heel[1] + back[1]];
  return hock ? [carry(L[0], L[1], up, first), carry(L[1], L[2], first, bend), carry(L[2], L[3], bend, heel), carry(L[3], L[4], heel, end)] : [carry(L[0], L[1], up, bend), carry(L[1], L[2], bend, heel), carry(L[2], L[3], heel, end)];
}

export interface Gait { /** how many whole steps it has taken, both feet counted as one */ phase: number; /** ground covered in one of them */ stride: number; /** 0 standing, 1 walking */ on: number;
  /** ground that is not level: how much lower it is this far in front of the neck, in the figure's own pixels */ ground?: (ahead: number) => number; /** and what the feet stand on there, for feet drawn at different heights */ floor?: number }
/** how steeply it goes down there, in radians */
const slopeOf = (g: Gait, ahead: number) => (g.ground ? Math.atan((g.ground(ahead + 40) - g.ground(ahead - 40)) / 80) : 0);
/**
 * How far a body has to come down for its feet, without a jolt when the next foot takes over: never less than `need` says
 * anywhere in the cycle, and passing from one height to the next in one soft curve.
 */
export function eased(phase: number, need: (phase: number) => number): number {
  const N = 24, at = (((phase % 1) + 1) % 1) * N, i = Math.floor(at), k = at - i, all = Array.from({ length: N }, (_, j) => need(j / N)), most = Math.max(...all);
  const top = (j: number) => { let v = 0; for (let q = j - 2; q <= j + 2; q++) v = Math.max(v, all[(i + q + 2 * N) % N]); return v; };
  const soft = (top(-1) * (1 - k) ** 3 + top(0) * (3 * k ** 3 - 6 * k * k + 4) + top(1) * (-3 * k ** 3 + 3 * k * k + 3 * k + 1) + top(2) * k ** 3) / 6;
  return mix(soft, most, 0.5); // and the knees take half of it, as anybody's do
}
export const STILL: Gait = { phase: 0, stride: 0, on: 0 };

// ---------------------------------------------------------------- the animals, from the side

export interface Beast { legs: (Leg | null)[]; neck: Pt[]; tail: Pt[] | null; belly: number[] }
interface Fig { w: number; h: number; beast: Beast; eyes: number[][] }
/** root, chest, three of the neck, three of the tail, and then four for each leg */
const PELVIS = 0, CHEST = 1, NECK = 2, TAIL = 5, LEGS = 8, MANY = 6;
export interface Skin { bones: Uint8Array; w: Float32Array }
const NAMES = 4;
const off = (p: Pt, a: Pt, b: Pt): [number, number] => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, k = Math.min(1, Math.max(0, t)); return [Math.hypot(p[0] - a[0] - k * (b[0] - a[0]), p[1] - a[1] - k * (b[1] - a[1])), t]; };

/** Which bones carry each point: part 0 is the body, and 1 to 4 are the legs in the order they were cut. */
export function beastSkin(rig: Fig, part: number, src: Float32Array): Skin {
  const { legs, neck, tail, belly } = rig.beast, n = src.length / 2, bones = new Uint8Array(n * MANY), w = new Float32Array(n * MANY), have = legs.map((l, i) => (l ? i : -1)).filter((i) => i >= 0), mine = part ? have[part - 1] : -1;
  const [n0, , n2] = neck, long = Math.hypot(n2[0] - n0[0], n2[1] - n0[1]), ux = (n2[0] - n0[0]) / long, uy = (n2[1] - n0[1]) / long;
  for (let v = 0; v < n; v++) {
    const p: Pt = [src[v * 2], src[v * 2 + 1]], list: [number, number][] = [], add = (b: number, k: number) => { if (k > 0.001) list.push([b, k]); };
    const leg = (i: number, hold: number) => { // the thigh takes over from the body a little at a time, and the joints below are soft
      const L = legs[i]!, at = LEGS + i * NAMES, u = rig.h * 0.045, knee = smooth(-u, u * 0.9, p[1] - L[1][1] - 0), hock = smooth(-u * 0.8, u * 0.8, off(p, L[2], L[3])[1] * Math.hypot(L[3][0] - L[2][0], L[3][1] - L[2][1])), foot = smooth(-u * 0.35, u * 0.35, (p[1] - L[3][1]) * 0.9 + u * 0.1);
      add(at, hold * (1 - knee)); add(at + 1, hold * knee * (1 - hock)); add(at + 2, hold * knee * hock * (1 - foot)); add(at + 3, hold * knee * hock * foot);
    };
    const trunk = (left: number) => {
      const s = ((p[0] - n0[0]) * ux + (p[1] - n0[1]) * uy) / long, a = smooth(-0.5, 0.5, s), b = smooth(0.1, 0.95, s), c = smooth(0.55, 1.4, s), chest = smooth(belly[0] - belly[2] * 0.7, belly[0] + belly[2] * 0.7, p[0]);
      let t = 0; if (tail) { const root = tail[0], d = Math.min(off(p, tail[0], tail[1])[0], off(p, tail[1], tail[2])[0], off(p, tail[2], [tail[2][0] * 2 - tail[1][0], tail[2][1] * 2 - tail[1][1]])[0]), away = Math.hypot(p[0] - root[0], p[1] - root[1]), hang = tail[2][1] > root[1]; t = (1 - smooth(rig.h * 0.05, rig.h * 0.085, d)) * smooth(rig.h * 0.01, rig.h * 0.11, away) * (hang ? smooth(root[0] + rig.h * 0.03, root[0] - rig.h * 0.03, p[0] - Math.max(0, p[1] - root[1]) * 0.06) : 1); if (t > 0) { const m = smooth(-0.35, 0.35, off(p, tail[0], tail[1])[1] - 1), e = smooth(-0.4, 0.4, off(p, tail[1], tail[2])[1] - 0.75) * m; add(TAIL, left * t * (1 - m)); add(TAIL + 1, left * t * (m - e)); add(TAIL + 2, left * t * e); } }
      const r = left * (1 - t); add(PELVIS, r * (1 - a) * (1 - chest)); add(CHEST, r * (1 - a) * chest); add(NECK, r * (a - b)); add(NECK + 1, r * (b - c)); add(NECK + 2, r * c);
    };
    if (mine >= 0) { const L = legs[mine]!, h = smooth(L[0][1] + (L[1][1] - L[0][1]) * 0.15, L[1][1], p[1]); leg(mine, h); if (h < 1) trunk(1 - h); }
    else { // the skin over a shoulder or a haunch goes with the leg on our side
      let rest = 1; for (const i of [0, 1]) { const L = legs[i]; if (!L) continue; const wide = rig.h * (0.1 + 0.03 * smooth(L[1][1], L[0][1], p[1])), h = (1 - smooth(wide * 0.75, wide * 1.7, off(p, L[0], L[1])[0])) * smooth(L[0][1] + (L[1][1] - L[0][1]) * 0.15, L[1][1], p[1]); const k = Math.min(rest, h); if (k > 0) { add(LEGS + i * NAMES, k * (1 - smooth(-rig.h * 0.045, rig.h * 0.04, p[1] - L[1][1]))); add(LEGS + i * NAMES + 1, k * smooth(-rig.h * 0.045, rig.h * 0.04, p[1] - L[1][1])); rest -= k; } }
      trunk(rest);
    }
    list.sort((x, y) => y[1] - x[1]); const top = list.slice(0, MANY), sum = top.reduce((q, x) => q + x[1], 0) || 1; top.forEach(([b, k], i) => { bones[v * MANY + i] = b; w[v * MANY + i] = k / sum; });
  }
  return { bones, w };
}

export interface BeastPose { head: number; tip: number; lean: number; roll: number; pant: number; gait: Gait }

/** a breath: in quickly, held for a moment, and out slowly */
export const lungs = (t: number, every: number) => { const k = (((t / every) % 1) + 1) % 1; return k < 0.4 ? smooth(0, 0.4, k) : 1 - smooth(0.46, 1, k); };

/** when each leg takes its step: hind and fore on our side, and then the far ones */
const ORDER = [0, 0.75, 0.5, 0.25];
/** Where every bone of an animal is. */
export function beastBones(rig: Fig, p: BeastPose, t: number, seed: number): Mat[] {
  const { legs, neck, tail, belly } = rig.beast, { gait } = p, on = gait.on, h = rig.h, RAD = Math.PI / 180, ph = gait.phase * TAU;
  const every = 3.6 - p.pant * 2.25, air = lungs(t + seed, every), late = lungs(t + seed - every * 0.12, every);
  // the weight goes over the legs twice in every cycle; standing, it shifts slowly from one side to the other
  const bob = on * Math.cos(ph * 2 + 0.6) * h * 0.007, shift = (1 - on) * Math.sin(t * 0.42 + seed) * h * 0.006, pitch = on * Math.sin(ph * 2 + 2.2) * 0.5 * RAD + p.tip * RAD;
  const mid: Pt = [belly[0], belly[1]], pair = (i: number) => { const L = legs[i] ?? legs[i ^ 2]!, O = legs[i ^ 2] ?? L; return (L[4][0] - L[0][0] + O[4][0] - O[0][0]) / 2; };
  // on a hill the body comes down as far as the legs that carry it need
  let sink = 0; if (gait.ground) { const g = gait.ground, tilt = Math.tan(slopeOf(gait, mid[0] - neck[0][0])), here = g(mid[0] - neck[0][0]); sink = eased(gait.phase, (phase) => legs.reduce((most, L, i) => {
    if (!L) return most; const p = (((phase + ORDER[i]) % 1) + 1) % 1, s = stepOf(p, 0.64, gait.stride * 0.64, 0), q = (p - 0.64) / 0.36, load = p < 0.64 ? 1 : Math.max(1 - smooth(0, 0.3, q), smooth(0.7, 1, q)), back = spin([L[4][0] - L[3][0], L[4][1] - L[3][1]], s.tip * 0.9), long = [0, 1, 2].reduce((n, k) => n + Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]), 0) * 0.985;
    const toe = L[0][0] + pair(i) + s.dx, gx = toe - back[0] - L[0][0], lower = here + (L[0][0] - mid[0]) * tilt, need = L[4][1] - back[1] - L[0][1] + g(toe - neck[0][0]) - lower - Math.sqrt(Math.max(0, long * long - gx * gx)); return Math.max(most, Math.min(h * 0.12, need) * load);
  }, 0)); }
  const root = join([1, 0, 0, 1, shift, bob + (gait.ground ? gait.ground(mid[0] - neck[0][0]) + sink : 0)], join(turnAt(mid, slopeOf(gait, mid[0] - neck[0][0])), turnAt([rig.beast.legs[0]![4][0] * 0.4 + belly[0] * 0.6, h], pitch))), pelvis = root;
  const chest = join(root, join([1, 0, 0, 1, 0, -air * h * (0.0028 + 0.0075 * p.pant)], turnAt(mid, (-0.25 * air * (1 + p.pant * 2) + on * Math.sin(ph * 2) * 0.55 + p.lean * 0.4) * RAD)));
  // a walking animal nods; a tired one lets its head hang and lifts it with each breath
  const nod = p.head + on * Math.sin(ph * 2 - 0.5) * 1.7 + (1 - on) * (Math.sin(t * 0.37 + seed * 2) * 1.6 + Math.sin(t * 0.83 + seed) * 0.6) - late * (0.5 + p.pant * 3.2), a = nod * RAD;
  const one = join(chest, turnAt(neck[0], a * 0.36)), two = join(one, turnAt(neck[1], a * 0.34)), head = join(two, turnAt(neck[2], a * 0.3 + (1 - on) * Math.sin(t * 0.51 + seed * 3) * 0.6 * RAD));
  const M: Mat[] = [pelvis, chest, one, two, head];
  if (tail) { const hang = tail[2][1] > tail[0][1] ? 1 : 0.6, wag = (d: number) => (Math.sin(t * 1.25 + seed - d) * (3.4 + 1.6 * Math.sin(t * 0.31 + seed)) + on * Math.sin(ph - d) * 3.5) * hang * RAD, x = join(pelvis, turnAt(tail[0], wag(0))), y = join(x, turnAt(tail[1], wag(0.8) * 1.3)); M.push(x, y, join(y, turnAt(tail[2], wag(1.6) * 1.5))); } else M.push(pelvis, pelvis, pelvis);
  legs.forEach((L, i) => {
    if (!L) { M.push(pelvis, pelvis, pelvis, pelvis); return; }
    const tall = L[4][1] - L[0][1], duty = 0.64, s = stepOf(gait.phase + ORDER[i], duty, gait.stride * duty, tall * 0.13);
    const k = { dx: s.dx * on, lift: s.lift * on, tip: s.tip * on * 0.9, swing: s.swing * on }, centre = (L[0][0] + pair(i) - L[4][0]) * on; let from = i % 2 ? chest : pelvis; // the far legs are drawn higher up: on a ridge they stand on the same line
    if (gait.ground) { const ahead = L[4][0] + centre + s.dx - neck[0][0]; const far = (gait.floor ?? L[4][1]) - L[4][1]; k.lift -= far + gait.ground(ahead); from = join([1, 0, 0, 1, 0, far], from); k.tip += slopeOf(gait, ahead); } // on a hill each foot finds its own ground
    M.push(...legBones(L, from, k, centre, i % 2 ? 0.42 : 0.5, 1, !!gait.ground));
  });
  return M;
}

export function beastBend(rig: Fig, src: Float32Array, skin: Skin, M: Mat[], trunk: boolean, p: BeastPose, t: number, seed: number): Float32Array {
  const out = new Float32Array(src.length), [bx, by, rx, ry] = rig.beast.belly, every = 3.6 - p.pant * 2.25, air = trunk ? lungs(t + seed, every) * (0.028 + 0.05 * p.pant) : 0;
  for (let v = 0; v < src.length / 2; v++) {
    let x = src[v * 2], y = src[v * 2 + 1]; const X0 = x, Y0 = y;
    if (air) { const u = (X0 - bx) / (rx * 1.25), q = (Y0 - by) / (ry * 1.25), k = Math.exp(-(u * u + q * q) * 0.75) * air; x += (X0 - bx) * k * 0.55; y += (Y0 - by) * k * (Y0 > by ? 1.5 : 0.55); }
    let X = 0, Y = 0; for (let i = 0; i < MANY; i++) { const w = skin.w[v * MANY + i]; if (!w) break; const m = M[skin.bones[v * MANY + i]]; X += w * (m[0] * x + m[2] * y + m[4]); Y += w * (m[1] * x + m[3] * y + m[5]); }
    out[v * 2] = X; out[v * 2 + 1] = Y;
  }
  return out;
}

// ---------------------------------------------------------------- people

export interface Man { limbs: Leg[]; h: number; face: number; neck: Pt; waist: number }
/** the leg nearer to us stands lower in the picture */
export const nearLeg = (limbs: Leg[]) => (limbs[0][3][1] >= limbs[1][3][1] ? 0 : 1);

export interface Foot extends Step { /** what sets the step about the hip */ centre: number; /** the far leg is drawn standing higher; walking, it comes down to the same ground */ down: number; /** 1 while it carries weight */ load: number; /** how far the hip comes in under the body: half turned to us they are drawn apart, and from the side one is behind the other */ inward: number }
/** Both feet, wherever they are in their steps. */
export function manFeet(m: Man, gait: Gait): Foot[] {
  const { limbs } = m, on = gait.on, duty = 0.6, pair = limbs.reduce((s, l) => s + l[3][0] - l[0][0], 0) / 2, near = nearLeg(limbs), floor = limbs[near][3][1];
  return limbs.map((L, i) => {
    const p = (((gait.phase + (i === near ? 0 : 0.5)) % 1) + 1) % 1, tall = L[3][1] - L[0][1], s = stepOf(p, duty, m.face ? gait.stride * duty : 0, tall * (m.face ? 0.11 : 0.13)), q = (p - duty) / (1 - duty), inward = gait.ground ? ((limbs[0][0][0] + limbs[1][0][0]) / 2 - L[0][0]) * 0.6 : 0, centre = gait.ground ? L[0][0] + inward + pair - L[3][0] : m.face ? (L[0][0] + pair - L[3][0]) * on * 0.8 : 0;
    return { dx: s.dx * on, lift: s.lift * on, tip: s.tip * on * 0.8 + slopeOf(gait, s.dx), swing: s.swing * on, centre, down: gait.ground ? floor - L[3][1] + gait.ground((L[3][0] + centre - m.neck[0]) * m.face + s.dx) : m.face ? (floor - L[3][1]) * 0.7 * on : 0, inward, load: p < duty ? 1 : Math.max(1 - smooth(0, 0.3, q), smooth(0.75, 1, q)) };
  });
}

/** How the hips are carried: they sink until a foot on the ground can stay there, rise over each leg in turn, and standing they go from one foot to the other. */
export function manHips(m: Man, gait: Gait, t: number, seed: number): Mat {
  const on = gait.on, ph = gait.phase * TAU, u = m.h / 1400, rest = Math.sin(t * 0.47 + seed) * 0.7 + Math.sin(t * 0.19 + seed * 2) * 0.5, dir = m.face || 1;
  const x = (1 - on) * rest * 7 * u + (m.face ? 0 : on * Math.sin(ph) * 17 * u); const y = (on * (15 - 8 * Math.cos(ph * 2 - 2.3)) + (1 - on) * (2 + Math.abs(rest) * 1.5)) * u;
  const low = (g: Gait) => manFeet(m, g).reduce((most, f, i) => {
    const [a, b, c, d] = m.limbs[i], long = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) * 0.997, back = spin([d[0] - c[0], d[1] - c[1]], f.tip * dir);
    const gx = d[0] + f.centre + f.dx * dir - back[0] - a[0] - f.inward - x, need = d[1] + (gait.ground ? f.down : 0) - f.lift - back[1] - a[1] - Math.sqrt(Math.max(0, long * long - gx * gx));
    return Math.max(most, Math.min(m.h * (gait.ground ? 0.1 : 0.06), need) * f.load * on);
  }, y);
  return [1, 0, 0, 1, x, !m.face || on <= 0 ? y : gait.ground ? eased(gait.phase, (phase) => low({ ...gait, phase })) : low(gait)];
}
/** thigh, shin and foot of each leg */
export function manLegs(m: Man, hip: Mat, gait: Gait, dir: number): Mat[] {
  return manFeet(m, gait).flatMap((f, i) => {
    const L = m.limbs[i];
    if (!m.face) { const up: Mat = [1, 0, 0, 1, hip[4] * 0.12, -f.lift]; return [join(hip, [1, 0, 0, 1, 0, -f.lift * 0.35]), up, up]; } // towards us, or away: the knee comes up, and nothing swings to the side
    if (gait.ground) return legBones(L, join([1, 0, 0, 1, f.inward, 0], hip), { ...f, lift: f.lift - f.down }, f.centre, 1, dir, true); // the hip stays where the body is, and the knee makes up for the hill
    const low: Mat = [1, 0, 0, 1, 0, f.down]; return legBones(L, hip, f, f.centre, 1, dir).map((M) => join(low, M));
  });
}
