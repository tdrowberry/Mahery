import atlas from '../data/fighterAtlas.json';
import type { ArtId } from '../data/types';
import { asset } from '../lib/asset';
import { imageTexture, loadBitmap } from './gl';

// One illustrated body: its key poses on a single sheet, and how each pose bends into the next.

interface Anim { at: number; hit: number; front: number }
export interface Sheet {
  facing: number; w: number; h: number; cell: number; height: number; front: number; back: number;
  /** how tall a person is drawn here, and how far any pose reaches from the spot it stands on: up, down, aside */
  unit: number; reach: [number, number, number];
  poses: number[][]; anims: Record<string, Anim>; links: number[][];
  /** a second, smaller sheet (tools/codefilm/more.mjs): first the drawings of a run, then those of standing, then one drawing half way through each move.
   * stride: how far a full round of the run carries him; mid: which two drawings each one stands between;
   * still: for each stance, its drawing on the first sheet, the breath from top to bottom, and last a blink */
  more?: { w: number; h: number; scale: number; run: number; stride: number; still: number[][]; poses: number[][]; mid: number[][] };
}
const SHEETS = atlas as unknown as Record<string, Sheet>;

/** Characters without a sheet of their own borrow one. */
const STAND_IN: Partial<Record<ArtId, string>> = { clanWarrior: 'mahery-wolf', mahery: 'mahery-bear', skulker: 'enemy-snake', sessik: 'enemy-snake', weaver: 'enemy-spider', vethra: 'enemy-spider' };
export const sheetId = (art: ArtId): string => (SHEETS[art] ? art : STAND_IN[art] ?? 'mahery-bear');
export const sheetOf = (art: ArtId): Sheet => SHEETS[sheetId(art)];

export interface Mesh { offset: number; nx: number; ny: number }
/** the second sheet, measured in dots of the first, so that both are drawn the same way */
export interface More { tex: WebGLTexture; verts: WebGLBuffer; w: number; h: number; run: number; stride: number; poses: number[][]; rest: Mesh[]; mid: Map<number, number>; still: Map<number, number[]> }
export interface Body { more?: More; /** settled once the second sheet is here, or is not coming */ soon?: Promise<unknown>; sheet: Sheet; tex: WebGLTexture; verts: WebGLBuffer; links: Map<number, Mesh>; rest: Mesh[]; /** how far the body moves along each link, on average */ far: Map<number, number>; /** see `give` in buildVerts */ give: Map<number, number>; turn: (a: number, b: number, c: number) => number }

const key = (a: number, b: number) => a * 100 + b;

/** how much of its own size any piece of a drawing may be pulled by */
export const GIVE = 0.11;

/** Interleaved (rest, bend) positions for every link, in eighths of an atlas pixel. */
export function buildVerts(sheet: Sheet, bend: Int16Array) {
  const links = new Map<number, Mesh>();
  const rest: Mesh[] = [];
  let total = 0;
  const dims = sheet.links.map(([a]) => { const [, , w, h] = sheet.poses[a]; const nx = Math.ceil(w / sheet.cell) + 1, ny = Math.ceil(h / sheet.cell) + 1; total += nx * ny; return [nx, ny]; });
  const out = new Int16Array(total * 4);
  let v = 0;
  sheet.links.forEach(([a, b, from], i) => {
    const [nx, ny] = dims[i], [, , , , ax, ay] = sheet.poses[a];
    const mesh = { offset: v * 8, nx, ny };
    for (let j = 0; j < ny; j++) for (let c = 0; c < nx; c++, v++) {
      const s = from + (j * nx + c) * 2;
      out[v * 4] = (c * sheet.cell - ax) * 8; out[v * 4 + 1] = (j * sheet.cell - ay) * 8;
      out[v * 4 + 2] = bend[s]; out[v * 4 + 3] = bend[s + 1];
    }
    links.set(key(a, b), mesh);
    rest[a] ??= mesh;
  });
  // How far the body travels along each link, and how much of the way through one it is already
  // heading for the next: a swing should run through its middle pose, not stop there.
  const far = new Map<number, number>(), size = new Map<number, number>();
  const each = (m: Mesh, f: (k: number) => void) => { for (let i = 0; i < m.nx * m.ny; i++) f(m.offset / 2 + i * 4); };
  for (const [k, m] of links) { let s = 0, n = 0; each(m, (o) => { const d = Math.hypot(out[o + 2], out[o + 3]) / 8; s += d; if (d > 0.5) n++; }); far.set(k, s / Math.max(1, n)); size.set(k, s); }
  // How far a drawing may be bent towards the next one before it stops being that animal. Small changes melt all
  // the way over; for a big one the drawing gives a little, the next one takes its place, and settles.
  const give = new Map<number, number>();
  for (const [k, m] of links) {
    const s: number[] = [], at = (c: number, j: number) => m.offset / 2 + (j * m.nx + c) * 4;
    for (let j = 1; j < m.ny; j++) for (let c = 1; c < m.nx; c++) { const o = at(c, j), l = at(c - 1, j), u = at(c, j - 1); s.push(Math.max(Math.hypot(out[o + 2] - out[l + 2], out[o + 3] - out[l + 3]), Math.hypot(out[o + 2] - out[u + 2], out[o + 3] - out[u + 3])) / 8 / sheet.cell); }
    s.sort((x, y) => x - y); give.set(k, Math.min(1, GIVE / Math.max(0.001, s[Math.floor(s.length * 0.92)] ?? 0)));
  }
  const known = new Map<number, number>();
  const turn = (a: number, b: number, c: number) => {
    const id = (a * 100 + b) * 100 + c, had = known.get(id);
    if (had !== undefined) return had;
    const back = links.get(key(b, a)), on = links.get(key(b, c));
    let dot = 0, p = 0, q = 0;
    if (back && on && a !== c) each(back, (o) => { const k = o - back.offset / 2 + on.offset / 2; dot -= out[o + 2] * out[k + 2] + out[o + 3] * out[k + 3]; p += out[o + 2] ** 2 + out[o + 3] ** 2; q += out[k + 2] ** 2 + out[k + 3] ** 2; });
    const v = p && q ? Math.max(0, dot / Math.sqrt(p * q)) : 0;
    known.set(id, v);
    return v;
  };
  return { out, links, rest, far, turn, give };
}

export async function loadBody(gl: WebGL2RenderingContext, art: ArtId, shrink: number, file?: string): Promise<Body> {
  const id = sheetId(art), sheet = SHEETS[id];
  const [img, bin] = await Promise.all([
    loadBitmap(asset(file ?? `/art/fighters/${id}.webp`), shrink),
    fetch(asset(`/art/fighters/${id}.bin`)).then((r) => { if (!r.ok) throw new Error(`${id}.bin: ${r.status}`); return r.arrayBuffer(); }),
  ]);
  const tex = imageTexture(gl, img, true);
  img.close();
  const { out, links, rest, far, turn, give } = buildVerts(sheet, new Int16Array(bin));
  const verts = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, verts);
  gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
  return { sheet, tex, verts, links, rest, far, turn, give };
}

/** The run and the in-between drawings. A fight can start without them: until they are here, one drawing bends into the next. */
export async function loadMore(gl: WebGL2RenderingContext, art: ArtId, shrink: number): Promise<More | undefined> {
  const id = sheetId(art), m = SHEETS[id].more, cell = SHEETS[id].cell;
  if (!m) return undefined;
  const img = await loadBitmap(asset(`/art/fighters/${id}-more.webp`), shrink), tex = imageTexture(gl, img, true), poses = m.poses.map((p) => p.map((v) => v / m.scale)), rest: Mesh[] = [], data: number[] = [];
  img.close();
  for (const [, , w, h, ax, ay] of poses) {
    const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1;
    rest.push({ offset: data.length * 2, nx, ny });
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) data.push(Math.round((i * cell - ax) * 8), Math.round((j * cell - ay) * 8), 0, 0);
  }
  const verts = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, verts); gl.bufferData(gl.ARRAY_BUFFER, new Int16Array(data), gl.STATIC_DRAW);
  return { tex, verts, w: m.w / m.scale, h: m.h / m.scale, run: m.run, stride: m.stride, poses, rest, still: new Map(m.still.map(([at, ...l]) => [at, l])), mid: new Map(m.mid.flatMap(([a, b], i) => { const at = m.poses.length - m.mid.length + i; return [[key(a, b), at], [key(b, a), at]]; })) };
}

export type Sign = 'poison' | 'bleed' | 'regen' | 'blur' | 'guard' | 'rot' | 'marked' | 'strong';
export type Mood = 'idle' | 'charging' | 'staggered' | 'down';
interface Step { to: number; ms: number }

const IDLE_MS = 470;

/** A fighter standing on the stage: where it is, what pose it is in, and how it is lit. */
export class Fighter {
  x = 0; y = 0;
  homeX = 0; homeY = 0;
  lift = 0;
  /** atlas pixels to stage pixels */
  size = 1;
  /** 1 faces right */
  face = 1;
  /** drawn over the others, while the blow is his */
  front = false;
  /** 1 while others fight and he only watches */
  aside = 0; asideTo = 0;
  alpha = 1; dissolve = 0; dim = 1;
  flash: [number, number, number, number] = [1, 1, 1, 0];
  glow: [number, number, number, number] = [1, 1, 1, 0];
  glowTo: [number, number, number, number] = [1, 1, 1, 0];
  outline: [number, number, number, number] = [1, 1, 1, 0];
  /** what is wrong with it, or helping it, seen on the body itself */
  signs = new Set<Sign>();
  /** lit up because it can be, or is being, chosen */
  mark: { color: readonly [number, number, number]; power: number } | null = null;
  ringTo: [number, number, number, number] = [1, 0.8, 0.42, 0];
  /** war paint: a colour washed over the drawing, and how strongly */
  tint: [number, number, number, number] = [1, 1, 1, 0];
  ring: [number, number, number, number] = [1, 1, 1, 0];
  /** drawn as a being of light in this colour, casting no shadow */
  spirit: readonly [number, number, number] | null = null;
  mood: Mood = 'idle';
  hidden = false;
  /** filmed: one drawing gives way to the next at once, as in a cartoon, and the film lays the shadow */
  drawn = false;
  /** badly wounded: he stands bent over the wound */
  hurt = false;
  // springs: a push eases back, and does not swing past and back again
  lean = 0; leanV = 0; whip = 0; whipV = 0; squash = 1; squashV = 0; push = 0; pushV = 0;
  leanTo = 0;
  trail: { x: number; y: number; a: number }[] = [];
  trailOn = false;
  body: Body | null = null;
  a = 0; b = 1; t = 0;
  /** how fast it was moving through the pose it left, and will move through the one it is heading for */
  private m0 = 0; private m1 = 0;
  /** what is left of a movement that was cut short: the pose it was bending towards, and how far it had got */
  private left = { to: 0, k: 0 };
  /** how far it travelled in the last picture, for the smear a quick move leaves */
  vx = 0; vy = 0; private px = NaN; private py = 0;
  private stepMs = IDLE_MS;
  private queue: Step[] = [];
  private done: (() => void) | null = null;
  readonly seed = Math.random() * 100;
  readonly sheet: Sheet;

  constructor(readonly id: string, readonly art: ArtId, readonly side: 'player' | 'enemy') {
    this.sheet = sheetOf(art);
    this.a = this.b = this.sheet.anims.idle.at;
    this.face = side === 'player' ? 1 : -1;
  }

  get height() { return this.sheet.height * this.size; }
  get midY() { return this.y + this.lift - this.height * 0.55; }
  get cx() { return this.x + this.push; }

  anim(name: string): Anim { return this.sheet.anims[name] ?? this.sheet.anims.idle; }

  /** Move through these poses in order; resolves on the last. */
  run(steps: Step[]): Promise<void> {
    this.done?.();
    this.gait = -1;
    this.queue = steps.slice();
    this.next();
    return new Promise((r) => { this.done = r; });
  }
  /** Shorthand: a named clip, frame indexes 0-5 with a duration for reaching each. */
  clip(name: string, frames: [number, number][]) {
    const at = this.anim(name).at;
    return this.run(frames.map(([f, ms]) => ({ to: at + f, ms })));
  }
  private next() {
    const s = this.queue.shift(), was = this.bend(), done = this.t >= 1, exit = done ? this.m1 / this.stepMs * this.span(this.a, this.b) : 0;
    // Whichever pose is showing most is where the next move begins; the rest of the old one eases out.
    if (this.t >= 0.5) { this.left = { to: this.a, k: 1 - was }; this.a = this.b; } else this.left = { to: this.b, k: was };
    if (!s) return false;
    this.b = s.to; this.stepMs = Math.max(1, s.ms); this.t = 0;
    this.m0 = exit ? Math.min(2.6, (exit * this.stepMs) / this.span(this.a, this.b)) : 0;
    this.m1 = this.through(s.to, this.queue[0]);
    return true;
  }
  private span(a: number, b: number) { return Math.max(1, this.body?.far.get(key(a, b)) ?? 30); }
  /** the speed to carry through pose `at`, given what follows it */
  private through(at: number, then: Step | undefined) {
    if (!then || !this.body) return 0;
    const go = this.body.turn(this.a, at, then.to);
    if (go < 0.15) return 0;
    const one = this.span(this.a, at) / this.stepMs, two = this.span(at, then.to) / Math.max(1, then.ms);
    return Math.min(2.6, (Math.min(one, two) * 1.5 * go) / one);
  }
  /** how far along the present link the body is: a curve that keeps its speed from pose to pose */
  private bend() {
    const t = Math.min(1, Math.max(0, this.t)), u = 1 - t;
    return Math.min(1.04, Math.max(-0.04, t * u * u * this.m0 + t * t * (3 - 2 * t) - t * t * u * this.m1));
  }
  get fourLegged() { const h = this.sheet, [, , , t] = h.poses[this.anim('idle').at]; return h.front + h.back > t * 0.85; }
  /** the drawing he stands in: bent over a bad wound, braced behind a guard, or ready */
  get stand() { const A = this.sheet.anims; return (this.hurt && A.hurt || this.signs.has('guard') && A.guard || A.idle).at; }
  rest() { return this.run([{ to: this.stand, ms: 150 }]); }
  /** Take up the right stance, if he is only standing there. */
  restand() {
    const A = this.sheet.anims, at = this.a;
    if (this.mood === 'idle' && this.a === this.b && !this.queue.length && at !== this.stand && [A.idle, A.hurt, A.guard].some((x) => x?.at === at)) void this.run([{ to: this.stand, ms: 260 }]);
  }
  /** The state of his body: under three tenths of his strength he is hurt. */
  health(now: number, max: number) { this.hurt = now > 0 && now <= max * 0.3; this.restand(); }
  setMood(m: Mood) {
    if (this.mood === m) return;
    this.mood = m;
    if (m === 'staggered') void this.run([{ to: this.anim('death').at + 1, ms: 160 }]);
    else if (m === 'charging') void this.run([{ to: this.anim(this.sheet.anims.headbutt ? 'headbutt' : 'special').at + 1, ms: 260 }]);
    else if (m === 'idle') void this.rest();
  }

  /** Run: the drawing follows the ground covered, so a foot that is down stays where it is. Any other move ends it. */
  private gait = -1;
  get running() { return this.gait >= 0; }
  get runs() { return !!this.body?.more; }
  /** how long it takes to cover this much ground at a run */
  runMs(dist: number) { return Math.min(560, Math.max(260, (Math.abs(dist) / Math.max(1, (this.body?.more?.stride ?? 600) * this.size)) * 330)); }
  startRun() { if (this.runs) { this.a = this.b = this.stand; this.queue = []; this.left.k = 0; this.t = 0; this.gait = 0; this.done?.(); this.done = null; } }
  /** Standing: breathing and blinking, drawn. It begins where he came to rest, so nothing jumps. */
  private air = 0; private breaths = 0;
  /** true while a drawn breath is showing */
  get breathing() { return this.a === this.b && this.gait < 0 && !this.drawn && this.mood === 'idle' && !!this.body?.more?.still.has(this.a); }
  /** set for people who want little movement */
  calm = false;
  /** the drawing of the second sheet to show just now, if it is one of those */
  get extra(): number | null {
    const m = this.body?.more;
    if (!m || this.drawn) return null;
    if (this.gait >= 0) return Math.floor((this.gait % 1) * m.run) % m.run;
    if (this.breathing && !this.calm) {
      const l = m.still.get(this.a)!, n = l.length - 1, turn = 2 * (n - 1), k = Math.floor(this.air * turn) % turn;
      return k === 0 && this.breaths % 2 === 1 ? l[n] : l[k < n ? k : turn - k];
    }
    const i = this.a === this.b ? undefined : m.mid.get(key(this.a, this.b)), e = this.bend();
    return i !== undefined && e > 0.22 && e < 0.78 ? i : null;
  }

  hitFrom(dir: number, power: number) {
    this.leanV += dir * 2.8 * power; // lean is in screen space: positive tips to the right
    this.pushV += dir * 620 * power;
    this.squashV -= 0.9 * power;
  }

  step(dt: number, now: number, real = dt) {
    // poses
    if (this.a !== this.b || this.queue.length) {
      this.t += (dt * 1000) / this.stepMs;
      while (this.t >= 1) {
        const over = (this.t - 1) * this.stepMs;
        this.t = 1;
        if (this.queue.length) { this.next(); this.left.k = 0; this.t = Math.min(0.99, over / this.stepMs); continue; }
        if (this.done) { const d = this.done; this.done = null; d(); }
        // Standing, a fighter holds one drawing: the breath, the weight and the air move it (BODY_VS).
        // Going round its six standing drawings made the head and the body change size as it stood there.
        if (!this.queue.length) { this.a = this.b; this.t = 0; this.m0 = this.m1 = 0; }
        break;
      }
    }
    // springs
    const spring = (v: number, vel: number, to: number, k: number, c: number) => { vel += ((to - v) * k - vel * c) * dt; return [v + vel * dt, vel] as const; };
    [this.lean, this.leanV] = spring(this.lean, this.leanV, this.leanTo + (this.mood === 'staggered' ? Math.sin(now * 2.6 + this.seed) * 0.05 : 0), 170, 24);
    [this.whip, this.whipV] = spring(this.whip, this.whipV, this.lean - (this.vx / Math.max(1, this.height)) * 1.5, 120, 20);
    [this.squash, this.squashV] = spring(this.squash, this.squashV, 1, 260, 22);
    [this.push, this.pushV] = spring(this.push, this.pushV, 0, 95, 19);
    this.squash = Math.min(1.07, Math.max(0.91, this.squash));
    this.lean = Math.min(0.4, Math.max(-0.4, this.lean)); this.whip = Math.min(0.5, Math.max(-0.5, this.whip));
    this.left.k *= Math.exp(-dt * 15); if (this.left.k < 0.004) this.left.k = 0;
    // pixels per sixtieth of a second, eased a little so that one long frame does not smear the picture
    const nx = this.cx, ny = this.y + this.lift;
    if (dt > 0) { const s = 1 / 60 / dt, e = Math.min(1, dt * 40); this.vx += ((Number.isNaN(this.px) ? 0 : (nx - this.px) * s) - this.vx) * e; this.vy += ((Number.isNaN(this.px) ? 0 : (ny - this.py) * s) - this.vy) * e; }
    if (this.gait >= 0 && !Number.isNaN(this.px)) this.gait += Math.abs(nx - this.px) / Math.max(1, this.body!.more!.stride * this.size);
    this.px = nx; this.py = ny;
    if (this.breathing) { this.air += dt / (this.hurt ? 1.5 : 2.3 + (this.seed % 1) * 0.5); if (this.air >= 1) { this.air -= 1; this.breaths++; } } else { this.air = 0; }
    this.aside += (this.asideTo - this.aside) * Math.min(1, real * 9);
    this.flash[3] = Math.max(0, this.flash[3] - real * 6);
    for (let i = 0; i < 4; i++) this.glow[i] += (this.glowTo[i] - this.glow[i]) * Math.min(1, dt * 7);
    const q = Math.min(1, real * 11), m = this.mark;
    for (let i = 0; i < 3; i++) if (m) this.outline[i] = m.color[i];
    this.outline[3] += ((m ? m.power * (0.82 + 0.18 * Math.sin(now * 6)) : 0) - this.outline[3]) * q;
    for (let i = 0; i < 4; i++) this.ring[i] += (this.ringTo[i] - this.ring[i]) * q;
    if (this.trailOn) this.trail.push({ x: this.cx, y: this.y + this.lift, a: 0.2 });
    for (const g of this.trail) g.a -= dt * 1.5;
    this.trail = this.trail.filter((g) => g.a > 0.02).slice(-7);
  }

  meshes(): { a: Mesh; b: Mesh; ta: number; tb: number; mix: number; left: Mesh | null; leftK: number } | null {
    const L = this.body;
    if (!L) return null;
    const ab = L.links.get(key(this.a, this.b)), ba = L.links.get(key(this.b, this.a));
    const e = this.a === this.b ? 0 : this.bend(), ga = L.give.get(key(this.a, this.b)) ?? 1, gb = L.give.get(key(this.b, this.a)) ?? 1, wide = 0.1 + 0.5 * Math.min(1, ga * 1.4, gb * 1.4), mix = this.drawn ? (e < 0.5 ? 0 : 1) : Math.min(1, Math.max(0, (e - 0.5) / wide + 0.5));
    const left = this.left.k > 0 ? L.links.get(key(this.a, this.left.to)) ?? null : null, leftK = Math.min(this.left.k, L.give.get(key(this.a, this.left.to)) ?? 1);
    // where there is a drawing for the middle of this move, each one is held and gives way to the next, as in a cartoon
    if (ab && L.more?.mid.has(key(this.a, this.b)) && !this.drawn) { const at = L.rest[this.a], to = L.rest[this.b]; return { a: at, b: to, ta: 0, tb: 0, mix: e < 0.5 ? 0 : 1, left: null, leftK: 0 }; }
    if (ab && ba) return { a: ab, b: ba, ta: Math.min(e, ga), tb: Math.min(1 - e, gb), mix, left, leftK };
    return { a: L.rest[this.a], b: L.rest[this.b], ta: 0, tb: 0, mix: this.drawn ? (e < 0.5 ? 0 : 1) : Math.min(1, e * 1.6), left, leftK };
  }
}
