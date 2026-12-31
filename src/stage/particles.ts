// Sparks, dust, rings and slashes. A fixed pool, simulated here and drawn in two instanced calls
// (one blended normally, one added as light).

export const K = { glow: 0, spark: 1, ring: 2, slash: 3, smoke: 4, shard: 5, feather: 6, burst: 7, web: 8, beam: 9, drop: 10, ward: 11, claws: 12, dash: 13, fangs: 14, flame: 15, crack: 16, flare: 17, stain: 18 } as const;
export type RGB = readonly [number, number, number];

export interface Spawn {
  x: number; y: number; vx?: number; vy?: number; size: number; grow?: number; stretch?: number;
  rot?: number; spin?: number; kind: number; life: number; color: RGB; alpha?: number;
  gravity?: number; drag?: number; add?: boolean; /** seconds before it appears */ delay?: number;
  /** keep the long side pointing along its motion */
  align?: boolean; sway?: number; floor?: number;
  /** alpha rises over this share of its life instead of starting full */
  fadeIn?: number;
  /** lies on the ground, under everyone's feet */
  flat?: boolean;
}
interface P extends Required<Omit<Spawn, 'delay' | 'floor'>> { t: number; seed: number; floor: number }

const MAX = 1400;

export class Particles {
  live: P[] = [];
  readonly data = new Float32Array(MAX * 12);

  add(s: Spawn) {
    if (this.live.length >= MAX) this.live.shift();
    this.live.push({
      vx: 0, vy: 0, grow: 0, stretch: 1, rot: 0, spin: 0, alpha: 1, gravity: 0, drag: 0, add: true, align: false, sway: 0, fadeIn: 0, flat: false, ...s,
      floor: s.floor ?? 1e9, t: -(s.delay ?? 0), seed: Math.random() * 50,
    });
  }

  step(dt: number) {
    let n = 0;
    for (const p of this.live) {
      p.t += dt;
      if (p.t >= p.life) continue;
      if (p.t > 0) {
        const k = Math.exp(-p.drag * dt);
        p.vx *= k; p.vy = p.vy * k + p.gravity * dt;
        p.x += (p.vx + (p.sway ? Math.sin(p.t * 2.2 + p.seed) * p.sway : 0)) * dt;
        p.y += p.vy * dt;
        if (p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; p.spin *= 0.5; }
        p.rot = p.align ? Math.atan2(p.vy, p.vx) : p.rot + p.spin * dt;
        p.size = Math.max(0, p.size + p.grow * dt);
      }
      this.live[n++] = p;
    }
    this.live.length = n;
  }

  /** Pack one blend group for the GPU; returns how many. */
  pack(add: boolean, flat = false): number {
    let n = 0;
    const d = this.data;
    for (const p of this.live) {
      if (p.add !== add || p.flat !== flat || p.t < 0) continue;
      const k = p.t / p.life, o = n * 12;
      const fade = (p.fadeIn && k < p.fadeIn ? k / p.fadeIn : 1) * (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1);
      d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.size; d[o + 3] = p.stretch;
      d[o + 4] = p.rot; d[o + 5] = p.kind; d[o + 6] = k; d[o + 7] = p.seed;
      d[o + 8] = p.color[0]; d[o + 9] = p.color[1]; d[o + 10] = p.color[2]; d[o + 11] = p.alpha * fade;
      n++;
    }
    return n;
  }
}

/** A light that passes: a blow landing, a flame, a spell. It falls on everyone near it and on the ground. */
export interface Glow { x: number; y: number; r: number; c: RGB; p: number; ms: number; t: number; /** share of its life spent brightening */ rise: number; on?: () => [number, number] | null }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Ready-made effects, sized by `u`: one unit is about a hand's width on the current screen. */
export class Effects {
  /** the colour of the ground here, for dust kicked up from it */
  ground: RGB = [0.55, 0.48, 0.38];
  readonly lights: Glow[] = [];
  /** pressure waves that bend the picture as they pass */
  readonly waves: { x: number; y: number; t: number; ms: number; p: number }[] = [];
  constructor(readonly p: Particles, public u = 10) {}

  light(x: number, y: number, c: RGB, power = 1, ms = 260, reach = 26, rise = 0.06, on?: Glow['on']) {
    if (this.lights.length > 11) this.lights.shift();
    this.lights.push({ x, y, c, p: power, r: reach * this.u, ms, t: 0, rise, on });
  }
  wave(x: number, y: number, power = 1, ms = 420) { if (this.waves.length > 2) this.waves.shift(); this.waves.push({ x, y, t: 0, ms, p: power }); }
  step(dt: number) {
    for (const l of this.lights) { l.t += dt * 1000; const at = l.on?.(); if (at) [l.x, l.y] = at; }
    for (const w of this.waves) w.t += dt * 1000;
    const keep = <T extends { t: number; ms: number }>(a: T[]) => { let n = 0; for (const v of a) if (v.t < v.ms) a[n++] = v; a.length = n; };
    keep(this.lights); keep(this.waves);
  }

  impact(x: number, y: number, dir: number, color: RGB, power = 1) {
    const { p, u } = this;
    this.light(x, y, mixc(color, [1, 0.8, 0.5], 0.4), 0.4 + 0.32 * power, 240 + 110 * power, 20 + 9 * power);
    p.add({ x, y, size: u * 13 * power, stretch: 1.9, grow: -u * 34, kind: K.flare, life: 0.17, color: mixc(color, [1, 0.85, 0.6], 0.5), alpha: 0.2 * Math.min(1.3, power) });
    p.add({ x, y, size: u * 4 * power, grow: u * 12, kind: K.burst, life: 0.2, color: mixc(color, [1, 0.86, 0.6], 0.25), rot: rnd(0, 6), alpha: 0.46 });
    // what stays in the air after it: embers that slow down and fall, and a thin cloud driven off by the blow
    for (let i = 0; i < 9 * power; i++) { const a = rnd(-1.4, 1.4) + (dir > 0 ? 0 : Math.PI), v = rnd(6, 30) * u; p.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - u * 10, size: rnd(0.16, 0.42) * u, kind: K.glow, life: rnd(0.5, 1.15), color: mixc(color, [1, 0.75, 0.4], 0.4), drag: 2.4, gravity: u * 26, sway: u * 3 }); }
    for (let i = 0; i < 4; i++) p.add({ x, y: y + rnd(-1, 2) * u, vx: dir * rnd(5, 22) * u, vy: rnd(-9, 2) * u, size: rnd(1.6, 3) * u * power, grow: rnd(8, 15) * u, kind: K.smoke, life: rnd(0.4, 0.75), color: mixc(this.ground, color, 0.25), alpha: 0.26, drag: 4, add: false, spin: rnd(-1.5, 1.5) });
    p.add({ x, y, size: u * 5 * power, grow: u * 8, kind: K.glow, life: 0.2, color, alpha: 0.16 });
    for (let i = 0; i < 18 * power; i++) {
      const a = rnd(-1.15, 1.15) + (dir > 0 ? 0 : Math.PI), v = rnd(24, 95) * u * 0.62 * power;
      p.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - u * 7, size: rnd(0.3, 0.75) * u * 0.6, stretch: rnd(6, 14), kind: K.spark, life: rnd(0.18, 0.55), color: mixc(color, [1, 0.9, 0.6], rnd(0, 0.7)), drag: 3.5, gravity: u * 55, align: true });
    }
  }
  /** the pressure wave off a heavy blow */
  ringOut(x: number, y: number, color: RGB, power = 1) {
    this.p.add({ x, y, size: this.u * 3, grow: this.u * 52 * power, kind: K.ring, life: 0.26, color: mixc(color, [1, 1, 1], 0.12), alpha: 0.3 });
  }
  slash(x: number, y: number, dir: number, color: RGB, power = 1, tilt = 0) {
    const { p, u } = this;
    for (const [d, a] of [[0, -0.45 + tilt], [0.05, 0.5 + tilt]] as const) {
      p.add({ x: x - dir * u, y, size: u * 10.5 * power, grow: u * 9, stretch: dir * 1.25, rot: dir * a, kind: K.slash, life: 0.25, color, delay: d, alpha: 0.5 });
    }
  }
  /** the path a limb leaves in the air as it comes round */
  swipe(x: number, y: number, dir: number, size: number, color: RGB, tilt = 0) {
    const { p } = this;
    p.add({ x, y, size, grow: size * 0.5, stretch: dir * 1.15, rot: dir * (0.95 + tilt), kind: K.slash, life: 0.3, color: mixc(color, [1, 0.96, 0.88], 0.35), alpha: 0.62 });
    p.add({ x: x - dir * size * 0.08, y: y + size * 0.05, size: size * 0.78, grow: size * 0.4, stretch: dir * 1.2, rot: dir * (0.8 + tilt), kind: K.slash, life: 0.36, color, alpha: 0.32, delay: 0.03 });
  }
  claws(x: number, y: number, dir: number, color: RGB, power = 1) {
    const { p, u } = this;
    p.add({ x, y, size: u * 6.6 * power, grow: u * 5, stretch: dir * 1.45, rot: dir * 0.78, kind: K.claws, life: 0.34, color });
    p.add({ x: x - dir * u * 1.5, y: y - u, size: u * 10 * power, grow: u * 8, stretch: dir * 1.2, rot: dir * 0.7, kind: K.slash, life: 0.24, color, alpha: 0.24 });
  }
  /** two rows of teeth closing */
  jaws(x: number, y: number, color: RGB, power = 1) {
    const { p, u } = this, gap = 5.2 * u * power, life = 0.26;
    for (const s of [-1, 1]) p.add({ x, y: y + s * gap, vy: (-s * gap * 0.86) / (life * 0.45), drag: 5, size: u * 5.4 * power, stretch: 1.35, rot: s > 0 ? Math.PI : 0, kind: K.fangs, life, color });
  }
  blood(x: number, y: number, dir: number, n = 9) {
    const { p, u } = this;
    for (let i = 0; i < n; i++) p.add({ x, y, vx: dir * rnd(8, 58) * u, vy: rnd(-34, 2) * u, size: rnd(0.1, 0.36) * u, stretch: rnd(2.6, 4.6), kind: K.drop, life: rnd(0.35, 0.7), color: [0.62, 0.05, 0.05], alpha: 0.95, gravity: u * 110, align: true, add: false });
  }
  dust(x: number, y: number, dir: number, n = 6, color: RGB = this.ground) {
    const { p, u } = this;
    for (let i = 0; i < n; i++) p.add({ x: x + rnd(-2, 2) * u, y: y - rnd(0, 0.6) * u, vx: -dir * rnd(2, 16) * u, vy: -rnd(0.5, 5) * u, size: rnd(1.8, 3.6) * u, grow: rnd(9, 17) * u, stretch: rnd(1.3, 2.1), kind: K.smoke, life: rnd(0.4, 0.8), color, alpha: 0.17, drag: 3, add: false, spin: rnd(-1, 1) });
  }
  debris(x: number, y: number, color: RGB, n = 12, up = 1) {
    const { p, u } = this;
    for (let i = 0; i < n; i++) p.add({ x: x + rnd(-3, 3) * u, y, vx: rnd(-30, 30) * u, vy: -rnd(18, 62) * u * up, size: rnd(0.45, 1.3) * u, stretch: rnd(1, 1.8), rot: rnd(0, 6), spin: rnd(-14, 14), kind: K.shard, life: rnd(0.55, 1), color: mixc(color, [0, 0, 0], rnd(0, 0.4)), gravity: u * 135, floor: y + u, add: false });
  }
  /** a ring running out over the ground, or, for a roar, through the air */
  shock(x: number, y: number, color: RGB, power = 1, air = false) {
    const { p, u } = this;
    this.light(x, y - u * 2, color, 2.4 * power, 460, 34 * power);
    this.wave(x, y, power);
    for (const [s, d] of [[92, 0], [62, 0.07]] as const) p.add({ x, y, size: u * 3, grow: u * s * power, stretch: 1, kind: K.ring, life: 0.5, color, alpha: air ? 0.3 : 0.75, delay: d, flat: !air });
    p.add({ x, y, size: u * 14 * power, grow: u * 18, kind: K.glow, life: 0.3, color, alpha: air ? 0.3 : 0.5, flat: !air });
  }
  /** motes gathering in towards a point, then holding there */
  gather(x: number, y: number, color: RGB, secs: number, r = 16, n = 26) {
    const { p, u } = this;
    this.light(x, y, color, 0.8, secs * 1000 + 120, 24, 0.8);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), life = rnd(0.28, 0.5), d = rnd(0.5, 1) * r * u;
      p.add({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d / life, vy: -Math.sin(a) * d / life, size: rnd(0.2, 0.42) * u, stretch: 5, kind: K.spark, life, color, align: true, delay: rnd(0, Math.max(0, secs - 0.35)), fadeIn: 0.5 });
    }
    p.add({ x, y, size: u * 1.5, grow: (u * 6) / secs, kind: K.glow, life: secs, color, fadeIn: 0.3 });
  }
  /** a column of light and rising motes, for buffs and healing */
  rise(x: number, y: number, h: number, color: RGB, n = 24, kind: number = K.spark) {
    const { p, u } = this;
    this.light(x, y - h * 0.3, color, 1.5, 850, 24, 0.25);
    p.add({ x, y: y - h * 0.45, size: h * 0.62, kind: K.glow, life: 0.75, color, alpha: 0.2, fadeIn: 0.25 });
    p.add({ x, y, size: u * 2, grow: u * 32, kind: K.ring, life: 0.55, color, alpha: 0.9, flat: true });
    for (let i = 0; i < n; i++) p.add({ x: x + rnd(-0.24, 0.24) * h, y: y - rnd(0, 0.5) * h, vy: -rnd(0.35, 1.05) * h, size: rnd(0.35, 0.85) * u, stretch: kind === K.spark ? 3 : 1, rot: -1.57, kind, life: rnd(0.5, 1), color: mixc(color, [1, 1, 1], rnd(0, 0.5)), delay: rnd(0, 0.35), sway: u * 2, fadeIn: 0.2 });
  }
  /** something heavy and dark settling on a target */
  sink(x: number, y: number, h: number, color: RGB, n = 16) {
    const { p, u } = this;
    for (let i = 0; i < n; i++) p.add({ x: x + rnd(-0.28, 0.28) * h, y: y - h * rnd(0.75, 1.1), vy: rnd(0.3, 0.8) * h, size: rnd(1.6, 3.6) * u, grow: u * 6, kind: K.smoke, life: rnd(0.5, 0.95), color, alpha: 0.3, delay: rnd(0, 0.25), add: false, fadeIn: 0.25, spin: rnd(-1, 1) });
    p.add({ x, y: y - h * 0.5, size: h * 0.55, kind: K.glow, life: 0.6, color, alpha: 0.4, fadeIn: 0.3 });
  }
  ward(x: number, y: number, h: number, color: RGB) {
    this.light(x, y - h * 0.5, color, 1.3, 620, 22, 0.15);
    this.p.add({ x, y: y - h * 0.48, size: h * 0.5, grow: h * 0.12, kind: K.ward, life: 0.95, color, alpha: 0.9, fadeIn: 0.12 });
    this.p.add({ x, y: y - h * 0.48, size: h * 0.6, kind: K.glow, life: 0.5, color, alpha: 0.1 });
  }
  feathers(x: number, y: number, color: RGB, n = 12) {
    const { p, u } = this;
    for (let i = 0; i < n; i++) p.add({ x, y, vx: rnd(-34, 34) * u, vy: rnd(-34, 12) * u, size: rnd(1.1, 2.3) * u, stretch: 1.6, rot: rnd(0, 6), spin: rnd(-6, 6), kind: K.feather, life: rnd(0.8, 1.6), color, drag: 2.6, gravity: u * 11, sway: u * 7, add: false });
  }
  /** the ground breaking under a heavy landing */
  crack(x: number, y: number, power = 1) {
    const { p, u } = this;
    p.add({ x, y, size: u * 8.5 * power, rot: rnd(0, 6), kind: K.crack, life: 4.5, color: mixc(this.ground, [0, 0, 0], 0.86), alpha: 0.72, add: false, flat: true });
    p.add({ x, y, size: u * 9.5 * power, grow: u * 0.4, kind: K.stain, life: 3.8, color: [0.03, 0.02, 0.015], alpha: 0.32, add: false, flat: true });
  }
  /** what a wound leaves on the ground */
  stain(x: number, y: number, color: RGB = [0.24, 0.012, 0.012], power = 1) {
    const { u } = this;
    for (let i = 0; i < 3; i++) this.p.add({ x: x + rnd(-4, 4) * u, y: y + rnd(-0.6, 0.8) * u, size: rnd(0.7, 2) * u * power, stretch: rnd(1, 1.7), kind: K.stain, life: rnd(4, 7), color, alpha: 0.6, add: false, flat: true, fadeIn: 0.04, delay: rnd(0.15, 0.4) });
  }
  /** a burst of real flame */
  fire(x: number, y: number, h: number, n = 14, color: RGB = [1, 0.46, 0.12]) {
    const { p, u } = this;
    this.light(x, y - h * 0.4, color, 2.6, 620, 30, 0.12);
    for (let i = 0; i < n; i++) p.add({ x: x + rnd(-0.26, 0.26) * h, y: y - rnd(0, 0.5) * h, vx: rnd(-2, 2) * u, vy: -rnd(0.4, 1.1) * h, size: rnd(0.16, 0.34) * h, grow: -0.12 * h, stretch: 0.8, kind: K.flame, life: rnd(0.35, 0.7), color, alpha: 0.6, delay: rnd(0, 0.22), fadeIn: 0.12 });
  }
  /** legs that will not carry him: the ground clings to the feet */
  drag(x: number, y: number, h: number, color: RGB) {
    const { p } = this;
    for (const d of [0, 0.16]) p.add({ x, y, size: h * 0.42, grow: -h * 0.5, kind: K.ring, life: 0.55, color, alpha: 0.5, delay: d, flat: true, add: false });
    for (let i = 0; i < 8; i++) p.add({ x: x + rnd(-0.22, 0.22) * h, y: y - rnd(0.12, 0.42) * h, vy: rnd(0.25, 0.55) * h, size: h * rnd(0.02, 0.035), stretch: 5, rot: Math.PI / 2, kind: K.spark, life: rnd(0.3, 0.55), color, alpha: 0.55, delay: rnd(0, 0.2) });
  }
  web(x: number, y: number, size: number) {
    // it wraps on, tightens, then slackens and slides off
    this.p.add({ x, y, size: size * 1.05, grow: -size * 0.16, kind: K.web, life: 1.15, color: [0.86, 0.9, 0.98], alpha: 0.72, rot: rnd(-0.4, 0.4), stretch: 0.86, add: false, gravity: size * 0.5, fadeIn: 0.06 });
  }
  /** a net thrown across the field, opening as it flies */
  net(x0: number, y0: number, x1: number, y1: number, size: number, secs: number) {
    this.p.add({ x: x0, y: y0, vx: (x1 - x0) / secs, vy: (y1 - y0) / secs, size: size * 0.12, grow: (size * 0.88) / secs, kind: K.web, life: secs * 1.05, color: [0.9, 0.93, 1], alpha: 0.85, spin: 3.2, add: false });
  }
  splash(x: number, y: number, color: RGB, n = 16) {
    const { p, u } = this;
    for (let i = 0; i < n; i++) p.add({ x, y, vx: rnd(-28, 28) * u, vy: rnd(-40, 6) * u, size: rnd(0.25, 0.85) * u, kind: K.drop, life: rnd(0.4, 0.8), color: mixc(color, [1, 1, 1], rnd(0, 0.3)), gravity: u * 90, add: false, alpha: 0.9 });
    p.add({ x, y, size: u * 6, grow: u * 14, kind: K.smoke, life: 0.6, color, alpha: 0.55, add: false });
  }
  embers(x: number, y: number, h: number, n = 26, color: RGB = [1, 0.5, 0.15]) {
    const { p, u } = this;
    this.light(x, y - h * 0.4, color, 1.4, 900, 22, 0.2);
    for (let i = 0; i < n; i++) p.add({ x: x + rnd(-0.22, 0.22) * h, y: y - rnd(0, 0.9) * h, vx: rnd(-3, 3) * u, vy: -rnd(3, 17) * u, size: rnd(0.3, 0.8) * u, kind: K.glow, life: rnd(0.7, 1.7), color, delay: rnd(0, 0.7), sway: u * 5, fadeIn: 0.2 });
  }
}
