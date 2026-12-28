import atlas from '../data/fighterAtlas.json';
import type { ArtId } from '../data/types';
import { asset } from '../lib/asset';
import { imageTexture, loadBitmap } from './gl';

// One illustrated body: its key poses on a single sheet, and how each pose bends into the next.

interface Anim { at: number; hit: number; front: number }
interface Sheet {
  facing: number; w: number; h: number; cell: number; height: number; front: number; back: number;
  poses: number[][]; anims: Record<string, Anim>; links: number[][];
}
const SHEETS = atlas as unknown as Record<string, Sheet>;

/** Characters without a sheet of their own borrow one. */
const STAND_IN: Partial<Record<ArtId, string>> = { oldChief: 'mahery-wolf', clanWarrior: 'mahery-bear', mahery: 'mahery-bear', skulker: 'enemy-snake', sessik: 'enemy-snake', weaver: 'enemy-spider', vethra: 'enemy-spider' };
export const sheetId = (art: ArtId): string => (SHEETS[art] ? art : STAND_IN[art] ?? 'mahery-bear');
export const sheetOf = (art: ArtId): Sheet => SHEETS[sheetId(art)];

export interface Mesh { offset: number; nx: number; ny: number }
export interface Body { sheet: Sheet; tex: WebGLTexture; verts: WebGLBuffer; links: Map<number, Mesh>; rest: Mesh[] }

const key = (a: number, b: number) => a * 100 + b;

/** Interleaved (rest, bend) positions for every link, in eighths of an atlas pixel. */
function buildVerts(sheet: Sheet, bend: Int16Array) {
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
  return { out, links, rest };
}

export async function loadBody(gl: WebGL2RenderingContext, art: ArtId, shrink: number): Promise<Body> {
  const id = sheetId(art), sheet = SHEETS[id];
  const [img, bin] = await Promise.all([
    loadBitmap(asset(`/art/fighters/${id}.webp`), shrink),
    fetch(asset(`/art/fighters/${id}.bin`)).then((r) => { if (!r.ok) throw new Error(`${id}.bin: ${r.status}`); return r.arrayBuffer(); }),
  ]);
  const tex = imageTexture(gl, img, true);
  img.close();
  const { out, links, rest } = buildVerts(sheet, new Int16Array(bin));
  const verts = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, verts);
  gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
  return { sheet, tex, verts, links, rest };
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
  tremble = 0;
  // springs: a push decays with a wobble instead of a stop
  lean = 0; leanV = 0; squash = 1; squashV = 0; push = 0; pushV = 0;
  leanTo = 0;
  trail: { x: number; y: number; a: number }[] = [];
  trailOn = false;
  body: Body | null = null;
  a = 0; b = 1; t = 0;
  private stepMs = IDLE_MS;
  private queue: Step[] = [];
  private done: (() => void) | null = null;
  readonly seed = Math.random() * 100;
  readonly sheet: Sheet;

  constructor(readonly id: string, readonly art: ArtId, readonly side: 'player' | 'enemy') {
    this.sheet = sheetOf(art);
    this.t = Math.random();
    const i = Math.floor(Math.random() * 6);
    this.a = this.sheet.anims.idle.at + i; this.b = this.sheet.anims.idle.at + ((i + 1) % 6);
    this.face = side === 'player' ? 1 : -1;
  }

  get height() { return this.sheet.height * this.size; }
  get midY() { return this.y + this.lift - this.height * 0.55; }
  get cx() { return this.x + this.push; }

  anim(name: string): Anim { return this.sheet.anims[name] ?? this.sheet.anims.idle; }

  /** Move through these poses in order; resolves on the last. */
  run(steps: Step[]): Promise<void> {
    this.done?.();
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
    const s = this.queue.shift();
    // Whichever pose is showing most is where the next move begins.
    if (this.t >= 0.5) this.a = this.b;
    if (!s) return false;
    this.b = s.to; this.stepMs = Math.max(1, s.ms); this.t = 0;
    return true;
  }
  rest() {
    const at = this.anim('idle').at;
    return this.run([{ to: at, ms: 150 }]);
  }
  setMood(m: Mood) {
    if (this.mood === m) return;
    this.mood = m;
    if (m === 'staggered') void this.run([{ to: this.anim('death').at + 1, ms: 160 }]);
    else if (m === 'charging') void this.run([{ to: this.anim(this.sheet.anims.headbutt ? 'headbutt' : 'special').at + 1, ms: 260 }]);
    else if (m === 'idle') void this.rest();
  }

  hitFrom(dir: number, power: number) {
    this.leanV += dir * 2.8 * power; // lean is in screen space: positive tips to the right
    this.pushV += dir * 620 * power;
    this.squashV -= 2.2 * power;
  }

  step(dt: number, now: number, real = dt) {
    // poses
    if (this.a !== this.b || this.queue.length) {
      this.t += (dt * 1000) / this.stepMs;
      while (this.t >= 1) {
        const over = (this.t - 1) * this.stepMs;
        this.t = 1;
        if (this.queue.length) { this.next(); this.t = Math.min(0.99, over / this.stepMs); continue; }
        if (this.done) { const d = this.done; this.done = null; d(); }
        if (this.mood === 'idle' && !this.queue.length) {
          const at = this.anim('idle').at;
          const from = this.b >= at && this.b < at + 6 ? this.b : at;
          this.a = this.b; this.b = this.b === from ? at + ((from - at + 1) % 6) : at;
          this.stepMs = IDLE_MS; this.t = Math.min(0.99, over / IDLE_MS);
        }
        break;
      }
    }
    // springs
    const spring = (v: number, vel: number, to: number, k: number, c: number) => { vel += ((to - v) * k - vel * c) * dt; return [v + vel * dt, vel] as const; };
    [this.lean, this.leanV] = spring(this.lean, this.leanV, this.leanTo + (this.mood === 'staggered' ? Math.sin(now * 2.6 + this.seed) * 0.05 : 0), 170, 15);
    [this.squash, this.squashV] = spring(this.squash, this.squashV, 1, 260, 17);
    [this.push, this.pushV] = spring(this.push, this.pushV, 0, 95, 15);
    this.squash = Math.min(1.35, Math.max(0.68, this.squash));
    this.lean = Math.min(0.4, Math.max(-0.4, this.lean));
    this.flash[3] = Math.max(0, this.flash[3] - real * 6);
    for (let i = 0; i < 4; i++) this.glow[i] += (this.glowTo[i] - this.glow[i]) * Math.min(1, dt * 7);
    const q = Math.min(1, real * 11), m = this.mark;
    for (let i = 0; i < 3; i++) if (m) this.outline[i] = m.color[i];
    this.outline[3] += ((m ? m.power * (0.82 + 0.18 * Math.sin(now * 6)) : 0) - this.outline[3]) * q;
    for (let i = 0; i < 4; i++) this.ring[i] += (this.ringTo[i] - this.ring[i]) * q;
    if (this.trailOn) this.trail.push({ x: this.cx, y: this.y + this.lift, a: 0.42 });
    for (const g of this.trail) g.a -= dt * 2.6;
    this.trail = this.trail.filter((g) => g.a > 0.02).slice(-9);
  }

  meshes(): { a: Mesh; b: Mesh; ta: number; tb: number; mix: number } | null {
    const L = this.body;
    if (!L) return null;
    const ab = L.links.get(key(this.a, this.b)), ba = L.links.get(key(this.b, this.a));
    const t = Math.min(1, Math.max(0, this.t));
    const e = this.queue.length || this.mood !== 'idle' || this.done ? t * t * (3 - 2 * t) : t;
    const k = Math.min(1, Math.max(0, (e - 0.3) / 0.4));
    const mix = k * k * (3 - 2 * k);
    if (ab && ba) return { a: ab, b: ba, ta: e, tb: 1 - e, mix };
    return { a: L.rest[this.a], b: L.rest[this.b], ta: 0, tb: 0, mix: Math.min(1, e * 1.6) };
  }
}
