import type { ArtId } from '../data/types';
import { BACKDROP_FS, BLOB_FS, BODY_FS, BODY_VS, BRIGHT_FS, CONTACT_FS, DOWN_FS, DRIFT_FS, FIGHTER_FS, FOREGROUND_FS, FULL_VS, LIGHTS, MIX_FS, PARTICLE_FS, PARTICLE_VS, POST_FS, QUAD_VS, RAYS_FS, RING_FS, SHADOW_FS, TUFT_FS, UP_FS } from './shaders';
import { copyTarget, dropTarget, imageTexture, loadBitmap, program, target, type Program, type Target } from './gl';
import { Effects, K, Particles } from './particles';
import { Fighter, loadBody, sheetId, type Body } from './fighter';
import { SCENES, type SceneLook } from './scenes';

// The battlefield. Owns the canvas, the clock and everyone standing on it. It knows how to move,
// light and shake things; what should happen, and when, is the director's business. The story
// scenes (src/film) are filmed on a subclass of it.

/** Sizes of the square canvases a body can be put together on before it goes into the picture. */
const POTS = [256, 384, 512, 768, 1024, 1536];
/** The most dots worth drawing, however sharp the screen: about a 1440p picture. */
const DOTS = 3.4e6;
/** How finely this machine can keep up with drawing, 1 being every dot. Learned once, kept for every fight. */
const pace = { share: 1, before: 0, slow: 0, give: false };

export type Ease = (k: number) => number;
export const ease = {
  linear: (k: number) => k,
  in: (k: number) => k * k * k,
  out: (k: number) => 1 - (1 - k) ** 3,
  outExpo: (k: number) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
  inOut: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};

interface Task { t: number; ms: number; ease: Ease; fn?: (k: number) => void; done: () => void }
export interface Insets { top: number; bottom: number }
type U = Record<string, WebGLUniformLocation>;
interface Pot { size: number; a: Target; b: Target; out: Target }
/** a body put together on a pot, and where on it the body stands */
interface Cast { pot: Pot; use: number; local: number; feet: number; tall: number; px: number }

/** Move towards `to` as a heavy thing on a good damper does: no jump in speed, no overshoot. */
const damp = (v: number, vel: number, to: number, w: number, dt: number): [number, number] => { const x = v - to, q = (vel + w * x) * dt, e = Math.exp(-w * dt); return [to + (x + q) * e, (vel - w * q) * e]; };

// a breath: in quickly, out slowly, and a moment's rest
const breathOf = (a: number) => { const k = (((a / (Math.PI * 2)) % 1) + 1) % 1, up = (v: number) => v * v * (3 - 2 * v); return k < 0.38 ? up(k / 0.38) * 2 - 1 : k < 0.9 ? 1 - up((k - 0.38) / 0.52) * 2 : -1; };
export class Stage {
  readonly gl: WebGL2RenderingContext;
  readonly fighters = new Map<string, Fighter>();
  /** beings of light that come and go within a single move */
  readonly ghosts = new Set<Fighter>();
  readonly particles = new Particles();
  readonly fx = new Effects(this.particles);
  look: SceneLook = SCENES[1];
  w = 1; h = 1; dpr = 1;
  insets: Insets = { top: 0, bottom: 0 };
  time = 0;
  /** 1 is normal; the player can ask for quicker fights */
  speed = 1;
  calm = false;
  onFrame: (() => void) | null = null;
  protected tasks: Task[] = [];
  protected freezeMs = 0;
  protected slow = { k: 1, ms: 0 };
  protected cam = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 1, shake: 0, kick: 0, punch: 0 };
  protected signClock = 0;
  protected flash = { c: [1, 1, 1] as [number, number, number], a: 0 };
  protected desat = 0; desatTo = 0;
  /** lowers the light on everything behind the fighters */
  dimTo = 0; protected dimNow = 0;
  protected bodies = new Map<string, Promise<Body>>();
  protected prog: Record<string, Program> = {};
  protected quad!: WebGLBuffer; protected inst!: WebGLBuffer;
  protected index = new Map<string, { buf: WebGLBuffer; n: number }>();
  protected vaoQuad!: WebGLVertexArrayObject; protected vaoBody!: WebGLVertexArrayObject; protected vaoPart!: WebGLVertexArrayObject;
  protected pots = new Map<number, Pot>();
  protected scene: Target | null = null;
  /** the glow, at half size and halved again and again; and the sun's rays */
  protected levels: Target[] = []; protected rays: Target[] = [];
  /** the battlefield with nobody on it yet */
  protected bare: Target | null = null; protected drift: Target | null = null;
  protected backdrop: WebGLTexture | null = null; protected map: WebGLTexture | null = null;
  /** where a light at chest height meets the ground */
  protected floor = 0;
  protected lit = { n: 0, at: new Float32Array(LIGHTS * 4), c: new Float32Array(LIGHTS * 3), ground: new Float32Array(LIGHTS * 4) };
  protected airClock = 0;
  protected raf = 0; protected timer = 0; protected last = 0;
  protected dead = false;
  private beat = { at: 0, sum: 0, n: 0, wait: 0 };

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 is not available.');
    this.gl = gl;
    this.setup();
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.restored);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    // Browsers stop drawing hidden pages. Keep the clock going so a fight never hangs half-way.
    this.timer = window.setInterval(() => { if (performance.now() - this.last > 220) this.frame(performance.now()); }, 120);
  }

  protected lost = (e: Event) => { e.preventDefault(); };
  protected restored = () => { this.rebuild(); };
  /** everything that lived on the graphics card is gone */
  protected forget() { this.bodies.clear(); this.index.clear(); this.pots.clear(); this.scene = this.bare = this.drift = null; this.levels = []; this.rays = []; this.backdrop = this.map = null; }
  protected rebuild() { this.forget(); this.setup(); void this.setScene(this.look); for (const f of this.fighters.values()) { f.body = null; void this.attach(f); } this.resize(); }

  protected setup() {
    const gl = this.gl;
    this.prog = {
      body: program(gl, BODY_VS, BODY_FS), mix: program(gl, FULL_VS, MIX_FS), fighter: program(gl, QUAD_VS, FIGHTER_FS), shadow: program(gl, QUAD_VS, SHADOW_FS), contact: program(gl, QUAD_VS, CONTACT_FS), tuft: program(gl, QUAD_VS, TUFT_FS),
      blob: program(gl, QUAD_VS, BLOB_FS), ring: program(gl, QUAD_VS, RING_FS), drift: program(gl, QUAD_VS, DRIFT_FS), backdrop: program(gl, QUAD_VS, BACKDROP_FS), front: program(gl, QUAD_VS, FOREGROUND_FS),
      part: program(gl, PARTICLE_VS, PARTICLE_FS), bright: program(gl, FULL_VS, BRIGHT_FS), down: program(gl, FULL_VS, DOWN_FS), up: program(gl, FULL_VS, UP_FS), rays: program(gl, FULL_VS, RAYS_FS), post: program(gl, FULL_VS, POST_FS),
    };
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.vaoQuad = gl.createVertexArray()!;
    gl.bindVertexArray(this.vaoQuad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.inst = gl.createBuffer()!;
    this.vaoPart = gl.createVertexArray()!;
    gl.bindVertexArray(this.vaoPart);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.bufferData(gl.ARRAY_BUFFER, this.particles.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
    this.vaoBody = gl.createVertexArray()!;
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND);
    this.over();
  }
  /** Lay things over the picture. Its alpha is left to say how much open sky still shows. */
  protected over() { const gl = this.gl; gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    clearInterval(this.timer);
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.canvas.removeEventListener('webglcontextrestored', this.restored);
    for (const t of this.tasks) t.done();
    this.tasks = [];
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  // ---------- who is here ----------

  async setScene(look: SceneLook) {
    this.look = look;
    // dust is mostly the colour of dust, wherever it is
    const grey = (look.mist[0] + look.mist[1] + look.mist[2]) / 3;
    this.fx.ground = look.mist.map((v, i) => (v * 0.35 + grey * [0.74, 0.64, 0.54][i]) * 0.38 + look.dark[i] * 1.2 + 0.07) as unknown as typeof this.fx.ground;
    const [img, map] = await Promise.all([loadBitmap(look.image, this.shrink === 1 ? 1 : 0.6), loadBitmap(look.image.replace('.webp', '-map.webp')).catch(() => null)]);
    if (this.dead) return;
    for (const t of [this.backdrop, this.map]) if (t) this.gl.deleteTexture(t);
    this.backdrop = imageTexture(this.gl, img, true);
    this.map = map && imageTexture(this.gl, map, false);
    img.close(); map?.close();
  }

  /** Phones get half-size sheets: nobody can see the difference, and memory is short. */
  protected get shrink() { return Math.min(window.innerWidth, window.innerHeight) * Math.min(2, window.devicePixelRatio || 1) < 760 || (navigator as { deviceMemory?: number }).deviceMemory! <= 3 ? 0.5 : 1; }

  body(art: ArtId): Promise<Body> {
    const id = sheetId(art);
    let p = this.bodies.get(id);
    if (!p) { p = loadBody(this.gl, art, this.shrink); this.bodies.set(id, p); p.catch(() => this.bodies.delete(id)); }
    return p;
  }
  protected async attach(f: Fighter) { f.body = await this.body(f.art); }

  async addFighter(id: string, art: ArtId, side: 'player' | 'enemy'): Promise<Fighter> {
    const f = new Fighter(id, art, side);
    this.fighters.set(id, f);
    await this.attach(f);
    return f;
  }

  // ---------- time ----------

  wait(ms: number) { return new Promise<void>((done) => { this.tasks.push({ t: 0, ms, ease: ease.linear, done }); }); }
  tween(ms: number, fn: (k: number) => void, e: Ease = ease.inOut) { return new Promise<void>((done) => { this.tasks.push({ t: 0, ms, ease: e, fn, done }); }); }
  /** Hold the whole field still for a blink: what makes a blow feel like it met something. */
  freeze(ms: number) { if (!this.calm) this.freezeMs = Math.max(this.freezeMs, ms); }
  slowmo(k: number, ms: number) { if (!this.calm) this.slow = { k, ms }; }

  // ---------- camera ----------

  focus(x: number, y: number, z: number) {
    if (this.calm) return;
    const c = this.cam;
    // how close the lens comes, and as far to the side as it can go without looking past the edge of the picture
    z = Math.min(1.36, 1 + (z - 1) * (this.w > this.h ? 2.2 : 1.4)); const room = (1 - 1 / z) * 0.46, keep = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    c.tx = keep((x / this.w - 0.5) * 0.7, Math.max(0.02, room)) * this.w;
    // whoever is only watching may stand at the edge, but is not cut in half by it
    const on = [...this.fighters.values()].filter((f) => !f.hidden && f.alpha > 0.5 && !f.spirit), span = this.w / (2 * z);
    if (on.length) { const l = Math.min(...on.map((f) => f.homeX - f.height * 0.22)), r = Math.max(...on.map((f) => f.homeX + f.height * 0.16)); const hi = Math.max(0, l - this.w / 2 + span), lo = Math.min(0, r - this.w / 2 - span); c.tx = Math.max(lo, Math.min(hi, c.tx)); }
    c.ty = keep((y / this.h - 0.5) * 0.6, Math.max(0.015, room * 0.9)) * this.h;
    c.tz = z;
  }
  unfocus() { this.cam.tx = this.cam.ty = 0; this.cam.tz = 1; }
  shake(n: number) { if (!this.calm) this.cam.shake = Math.min(1.3, this.cam.shake + n); }
  punch(n: number) { if (!this.calm) { this.cam.punch = Math.max(this.cam.punch, n); this.cam.kick = Math.max(this.cam.kick, n * 0.045); } }
  flashScreen(c: [number, number, number], a: number) { this.flash = { c, a: this.calm ? a * 0.25 : a }; }

  /** Stage point to CSS pixels on the canvas. */
  project(x: number, y: number): [number, number] {
    const z = this.zoom;
    return [(x - this.cx) * z + this.w / 2, (y - this.cy) * z + this.h / 2];
  }
  protected get zoom() { return this.cam.z + this.cam.kick; }
  protected sx = 0; protected sy = 0;
  protected get cx() { return this.w / 2 + this.cam.x + this.sx; }
  protected get cy() { return this.h / 2 + this.cam.y + this.sy; }

  // ---------- frame ----------

  /** picture dots to one CSS pixel: less than the screen has when the machine cannot keep up */
  protected get res() { return this.scene!.w / this.w; }

  resize() {
    const r = this.canvas.getBoundingClientRect(), gl = this.gl;
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(DOTS / (this.w * this.h))));
    const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr), sw = Math.max(1, Math.round(W * pace.share)), sh = Math.max(1, Math.round(H * pace.share));
    if (this.canvas.width === W && this.canvas.height === H && this.scene?.w === sw && this.scene.h === sh) return;
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    for (const t of [this.scene, this.bare, this.drift, ...this.levels, ...this.rays]) dropTarget(gl, t);
    this.bare = this.drift = null;
    const at = (k: number) => target(gl, Math.max(2, sw >> k), Math.max(2, sh >> k), { light: true });
    this.scene = target(gl, sw, sh, { light: true });
    this.levels = [1, 2, 3, 4, 5, 6].map(at);
    this.rays = [at(2), at(2)];
    this.beat = { at: 0, sum: 0, n: 0, wait: 40 };
  }

  protected loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    this.keepUp(now);
    this.frame(now);
  };

  /** Draw a little less finely when pictures come too slowly, unless that turns out not to help. */
  protected keepUp(now: number) {
    const b = this.beat, gap = now - b.at;
    b.at = now;
    if (pace.give || document.hidden || gap > 130 || gap <= 0) return;
    if (b.wait > 0) { b.wait--; return; }
    b.sum += gap;
    if (++b.n < 50) return;
    const ms = b.sum / b.n;
    b.sum = b.n = 0;
    if (pace.before && ms > pace.before * 0.94) { pace.share = Math.min(1, pace.share / 0.82); pace.before = 0; pace.give = true; this.resize(); return; }
    pace.before = 0;
    pace.slow = ms > 20.5 ? pace.slow + 1 : 0;
    if (pace.slow < 2 || pace.share < 0.5) return;
    pace.slow = 0; pace.before = ms; pace.share *= 0.82;
    this.resize();
  }

  /** One step of the clock and one picture. Public so tests can drive it by hand. */
  frame(now: number, force?: number) {
    if (this.dead) return;
    const real = force ?? Math.min(now - this.last, document.hidden ? 1000 : 50);
    this.last = now;
    if (real <= 0) return;
    let left = real * this.speed;
    // long gaps are walked in small steps so nothing is skipped
    while (left > 0) { const d = Math.min(33, left); this.step(d); left -= d; }
    this.onFrame?.();
    if (!this.gl.isContextLost() && this.scene) this.draw();
  }

  protected step(ms: number) {
    let k = 1;
    const stopped = this.freezeMs > 0;
    if (stopped) { this.freezeMs -= ms; k = 0.03; }
    else if (this.slow.ms > 0) { this.slow.ms -= ms; k = this.slow.k; }
    const g = ms * k, dt = g / 1000;
    this.time += dt;
    const due: Task[] = [];
    for (const t of this.tasks) { t.t += g; const q = t.ms <= 0 ? 1 : Math.min(1, t.t / t.ms); t.fn?.(t.ease(q)); if (q >= 1) due.push(t); }
    if (due.length) { this.tasks = this.tasks.filter((t) => !due.includes(t)); due.forEach((t) => t.done()); }
    for (const f of this.fighters.values()) f.step(dt, this.time, ms / 1000);
    for (const f of this.ghosts) f.step(dt, this.time, ms / 1000);
    // bodies stop on a hit; the light and sparks coming off it do not
    this.particles.step(stopped ? (ms / 1000) * 0.55 : dt);
    this.fx.step(stopped ? (ms / 1000) * 0.55 : dt);
    const c = this.cam, real = ms / 1000, rate = c.tz > 1.001 ? 13 : 6, /* quick to come in, slow to leave */ q = 1 - Math.exp(-real * 7);
    [c.x, c.vx] = damp(c.x, c.vx, c.tx, rate, real); [c.y, c.vy] = damp(c.y, c.vy, c.ty, rate, real); [c.z, c.vz] = damp(c.z, c.vz, c.tz, rate, real);
    c.shake = Math.max(0, c.shake - real * 2.8); c.kick *= Math.exp(-real * 9); c.punch = Math.max(0, c.punch - real * 4.5);
    const s = c.shake * c.shake * this.h * 0.017, t = performance.now() / 1000;
    this.sx = (Math.sin(t * 43) * 0.62 + Math.sin(t * 71 + 1) * 0.38) * s; this.sy = (Math.cos(t * 51) * 0.6 + Math.sin(t * 83) * 0.4) * s;
    // the lens is hand held: it never quite stops moving
    if (!this.calm) { this.sx += Math.sin(t * 0.31) * this.w * 0.0035; this.sy += Math.sin(t * 0.43 + 1) * this.h * 0.003; }
    this.flash.a = Math.max(0, this.flash.a - real * 4.2);
    this.desat += (this.desatTo - this.desat) * q;
    this.dimNow += (this.dimTo - this.dimNow) * q;
    this.air(real);
    this.showSigns(real);
  }

  /** Venom drips, wounds bleed, shields shimmer: a glance at the body says what the badges say. */
  protected showSigns(dt: number) {
    this.signClock += dt;
    if (this.signClock < 0.13) return;
    this.signClock = 0;
    const p = this.particles, u = this.fx.u, R = Math.random;
    for (const f of this.fighters.values()) {
      if (!f.signs.size || f.hidden || f.mood === 'down') continue;
      const x = f.cx + (R() - 0.5) * f.height * 0.3, y = f.y + f.lift - f.height * (0.25 + R() * 0.55);
      if (f.signs.has('poison') && R() < 0.55) p.add({ x, y, vy: u, size: u * (0.13 + R() * 0.17), stretch: 1.9, align: true, kind: K.drop, life: 0.9, color: [0.3, 0.56, 0.12], gravity: u * 34, add: false, alpha: 0.8, floor: f.y });
      if (f.signs.has('bleed') && R() < 0.5) p.add({ x, y, vy: u, size: u * (0.18 + R() * 0.22), stretch: 1.6, align: true, kind: K.drop, life: 0.8, color: [0.6, 0.04, 0.04], gravity: u * 60, add: false, floor: f.y });
      if (f.signs.has('regen') && R() < 0.4) p.add({ x, y, vy: -u * 5, size: u * 0.5, stretch: 3, rot: -1.57, kind: K.spark, life: 0.9, color: [0.45, 1, 0.5], fadeIn: 0.3 });
      if (f.signs.has('strong') && R() < 0.3) p.add({ x, y: f.y - R() * f.height * 0.3, vy: -u * 9, size: u * 0.5, stretch: 3.5, rot: -1.57, kind: K.spark, life: 0.7, color: [1, 0.55, 0.2], fadeIn: 0.3 });
      if (f.signs.has('rot') && R() < 0.35) p.add({ x, y, vy: -u * 2, size: u * 2, grow: u * 2, kind: K.smoke, life: 1.1, color: [0.4, 0.45, 0.16], alpha: 0.4, add: false, fadeIn: 0.4 });
      if (f.signs.has('blur') && R() < 0.5) p.add({ x, y, vx: (R() - 0.5) * u * 5, vy: -u * 2, size: u * 2.4, grow: u * 3, kind: K.smoke, life: 0.8, color: [0.12, 0.1, 0.22], alpha: 0.55, add: false, fadeIn: 0.3 });
      if (f.signs.has('guard') && R() < 0.11) p.add({ x: f.cx, y: f.midY, size: f.height * 0.46, grow: f.height * 0.05, kind: K.ward, life: 1.3, color: [0.45, 0.68, 1], alpha: 0.3, fadeIn: 0.5 });
      if (f.signs.has('marked') && R() < 0.09) p.add({ x: f.cx, y: f.midY - f.height * 0.05, size: u * 3.4, grow: -u, kind: K.dash, life: 1.2, color: [1, 0.2, 0.16], alpha: 0.7, spin: 1.2, fadeIn: 0.3 });
    }
  }

  /** What hangs in the air here. */
  protected air(dt: number) {
    if (this.calm) return;
    this.airClock += dt;
    const every = { pollen: 0.16, fireflies: 0.3, spray: 0.24, snow: 0.05, feathers: 0.5, embers: 0.09 }[this.look.air];
    if (this.airClock < every) return;
    this.airClock = 0;
    const { w, h, particles: p } = this, u = this.fx.u, R = Math.random;
    const x = R() * w, y = h * (0.25 + R() * 0.6);
    switch (this.look.air) {
      case 'pollen': p.add({ x, y, vx: u * (1 + R() * 3), vy: -u * R(), size: u * (0.12 + R() * 0.24), kind: K.glow, life: 5, color: [1, 0.86, 0.55], alpha: 0.55, sway: u * 1.5, fadeIn: 0.3 }); break;
      case 'fireflies': p.add({ x, y, vy: -u * R() * 1.2, size: u * (0.25 + R() * 0.3), kind: K.glow, life: 2.6 + R() * 2, color: [0.75, 1, 0.45], alpha: 0.8, sway: u * 3, fadeIn: 0.5 }); break;
      case 'spray': p.add({ x, y, vx: u * (2 + R() * 3), size: u * (0.12 + R() * 0.2), kind: K.glow, life: 4, color: [0.85, 0.92, 1], alpha: 0.4, sway: u * 2, fadeIn: 0.3 }); break;
      case 'snow': p.add({ x: x * 1.3, y: -u, vx: -u * (3 + R() * 7), vy: u * (6 + R() * 8), size: u * (0.14 + R() * 0.26), kind: K.glow, life: 9, color: [0.9, 0.94, 1], alpha: 0.75, sway: u * 2 }); break;
      case 'feathers': p.add({ x, y: h * 0.1, vx: -u * 2 * R(), vy: u * (3 + R() * 3), size: u * (0.7 + R() * 0.7), stretch: 1.6, spin: R() * 2 - 1, rot: R() * 6, kind: K.feather, life: 7, color: [0.09, 0.09, 0.15], alpha: 0.9, sway: u * 6, add: false, fadeIn: 0.15 }); break;
      case 'embers': p.add({ x, y: h * (0.7 + R() * 0.3), vx: u * (R() * 4 - 1), vy: -u * (4 + R() * 7), size: u * (0.14 + R() * 0.28), kind: K.glow, life: 3.5, color: [1, 0.45, 0.12], alpha: 0.9, sway: u * 4, fadeIn: 0.1 }); break;
    }
  }

  // ---------- drawing ----------

  protected use(name: string) { const p = this.prog[name]; this.gl.useProgram(p.p); return p.u; }
  protected view(u: U) {
    this.gl.uniform4f(u.uView, this.cx, this.cy, this.zoom, 0);
    this.gl.uniform2f(u.uStage, this.w, this.h);
  }
  protected rect() { this.gl.bindVertexArray(this.vaoQuad); this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }
  protected tex(t: WebGLTexture | null, u: WebGLUniformLocation, n = 0) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }

  protected indexFor(nx: number, ny: number) {
    const k = `${nx}x${ny}`;
    let e = this.index.get(k);
    if (!e) {
      const a = new Uint16Array((nx - 1) * (ny - 1) * 6);
      let n = 0;
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; a.set([q, q + 1, q + nx, q + 1, q + nx + 1, q + nx], n); n += 6; }
      const buf = this.gl.createBuffer()!;
      this.gl.bindVertexArray(this.vaoBody);
      this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, buf);
      this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, a, this.gl.STATIC_DRAW);
      e = { buf, n };
      this.index.set(k, e);
    }
    return e;
  }

  private pot(px: number): Pot {
    const size = POTS.find((s) => s >= px) ?? POTS[POTS.length - 1];
    let p = this.pots.get(size);
    if (!p) { const { gl } = this; p = { size, a: target(gl, size, size), b: target(gl, size, size), out: target(gl, size, size, { mips: true }) }; this.pots.set(size, p); }
    return p;
  }

  /** Both poses of one fighter, bent towards each other and melted into one body on a canvas of its own. */
  protected drawBody(f: Fighter): Cast | null {
    const gl = this.gl, B = f.body, m = f.meshes();
    if (!B || !m) return null;
    const { height, reach: [up, down, side] } = B.sheet, below = down + height * 0.07;
    const local = Math.max(2 * (side * 1.04 + height * 0.16), up * 1.05 + below + height * 0.16), feet = 1 - below / local;
    const px = Math.max(16, Math.min(POTS[POTS.length - 1], Math.ceil(local * f.size * this.zoom * this.res))), pot = this.pot(px);
    const u = this.use('body'), flip = f.face * B.sheet.facing;
    this.tex(B.tex, u.uTex);
    gl.uniform2f(u.uAtlas, B.sheet.w, B.sheet.h);
    gl.uniform2f(u.uLocal, local, feet);
    gl.uniform1f(u.uH, height);
    const still = f.mood === 'down', rate = f.mood === 'charging' ? 5 : f.mood === 'staggered' ? 3.4 : 1.9;
    const shiver = f.tremble ? Math.sin(this.time * 62) * 0.006 * f.tremble : 0;
    gl.uniform1f(u.uTime, this.time + f.seed); gl.uniform1f(u.uLoose, still || this.calm ? 0 : 1);
    gl.uniform1f(u.uBreath, still ? 0 : breathOf(this.time * rate + f.seed));
    gl.uniform1f(u.uSway, still ? 0 : (Math.sin(this.time * 0.9 + f.seed * 1.7) * 0.7 + Math.sin(this.time * 0.37 + f.seed) * 0.5) * 0.014);
    const four = B.sheet.front + B.sheet.back > height * 0.85 ? 0.4 : 1, lean = Math.max(-0.26, Math.min(0.26, f.lean * four)); // an animal on four legs hardly tips
    gl.uniform1f(u.uLean, (lean + shiver) * flip); gl.uniform1f(u.uWhip, Math.max(-0.1, Math.min(0.1, (f.whip - f.lean) * 0.5)) * four * flip);
    gl.uniform1f(u.uSquash, f.squash);
    gl.viewport(0, 0, px, px);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    for (const [t, mesh, pose, k, left] of [[pot.a, m.a, f.a, m.ta, m.left], [pot.b, m.b, f.b, m.tb, null]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const p = B.sheet.poses[pose], e = this.indexFor(mesh.nx, mesh.ny);
      gl.bindVertexArray(this.vaoBody);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.buf);
      gl.bindBuffer(gl.ARRAY_BUFFER, B.verts);
      gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 2, gl.SHORT, false, 8, mesh.offset);
      gl.vertexAttribPointer(1, 2, gl.SHORT, false, 8, mesh.offset + 4);
      if (left) { gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.SHORT, false, 8, left.offset + 4); } else { gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); }
      gl.uniform1f(u.uT2, left ? m.leftK : 0);
      gl.uniform2f(u.uPose, p[0], p[1]);
      gl.uniform2f(u.uSize, p[2], p[3]);
      gl.uniform2f(u.uAnchor, p[4], p[5]);
      gl.uniform1f(u.uT, k);
      gl.drawElements(gl.TRIANGLES, e.n, gl.UNSIGNED_SHORT, 0);
    }
    const x = this.use('mix'), use = px / pot.size;
    gl.bindFramebuffer(gl.FRAMEBUFFER, pot.out.fb);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.tex(pot.a.tex, x.uA, 0); this.tex(pot.b.tex, x.uB, 1);
    gl.uniform1f(x.uMix, m.mix); gl.uniform1f(x.uUse, use);
    this.rect();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pot.out.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.BLEND);
    return { pot, use, local, feet, tall: height / local, px };
  }

  protected toScene() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene!.fb); gl.viewport(0, 0, this.scene!.w, this.scene!.h); }

  protected blob(x: number, y: number, rx: number, ry: number, c: [number, number, number, number], prog = 'blob') {
    if (c[3] <= 0.01) return;
    const u = this.use(prog);
    this.view(u);
    this.gl.uniform4f(u.uRect, x - rx, y - ry, rx * 2, ry * 2);
    this.gl.uniform2f(u.uSkew, 0, 0);
    this.gl.uniform4f(u.uColor, c[0], c[1], c[2], c[3]);
    if (u.uTime) this.gl.uniform1f(u.uTime, this.time);
    this.rect();
  }

  /** Work out which passing lights matter most just now, for the bodies and for the ground. */
  protected gatherLights() {
    const L = this.lit, all = this.fx.lights.map((l) => { const k = l.t / l.ms, up = k < l.rise ? k / l.rise : (1 - (k - l.rise) / (1 - l.rise)) ** 1.7; return { l, p: l.p * up * (this.calm ? 0.45 : 1) }; }).filter((v) => v.p > 0.02).sort((a, b) => b.p - a.p).slice(0, LIGHTS);
    L.n = all.length;
    all.forEach(({ l, p }, i) => {
      const down = Math.max(l.y, this.floor), [gx, gy] = this.project(l.x, down);
      L.at.set([l.x, l.y, l.r * 0.3, l.r], i * 4);
      L.c.set([l.c[0] * p, l.c[1] * p, l.c[2] * p], i * 3);
      L.ground.set([gx / this.w, gy / this.h, Math.max(0, 1 - (down - l.y) / (l.r * 1.3)) * 0.5, (l.r * this.zoom * 1.25) / this.h], i * 4);
    });
  }
  protected setLights(u: U, ground = false) {
    const gl = this.gl, L = this.lit;
    gl.uniform1i(u.uLn, L.n);
    if (L.n) { gl.uniform4fv(u.uL, ground ? L.ground : L.at); gl.uniform3fv(u.uLc, L.c); }
  }

  protected drawFighter(f: Fighter) {
    if (f.hidden || f.alpha <= 0.01) return;
    const gl = this.gl, L = this.look, d = this.drawBody(f);
    if (!d) return;
    this.toScene();
    // the drawings end a hair above the line they stand on
    const s = d.local * f.size, x = f.cx, y = f.y + f.lift + f.height * 0.011, flip = f.face * f.sheet.facing;
    const air = Math.max(0, 1 + f.lift / (f.height * 1.4)), half = ((f.sheet.front + f.sheet.back) / 2) * f.size;
    const bind = (u: U) => {
      this.view(u);
      this.tex(d.pot.out.tex, u.uA);
      gl.uniform1f(u.uUse, d.use); gl.uniform1f(u.uFlip, flip); gl.uniform1f(u.uFeet, d.feet); gl.uniform1f(u.uTall, d.tall);
      gl.uniform2f(u.uTexel, 1 / d.pot.size, 1 / d.pot.size);
      gl.uniform2f(u.uSkew, 0, 0);
    };
    if (!f.spirit) {
      this.blob(f.cx, f.y, half * 1.55, half * 0.42, [...f.ring] as [number, number, number, number], 'ring');
      const solid = f.alpha * Math.max(0, 1 - f.dissolve * 2);
      if (air > 0.15 && solid > 0.02) {
        // the sun is low behind them, so the long shadow falls towards us and away from it
        const long = f.height * L.shade, u = this.use('shadow');
        bind(u);
        gl.uniform4f(u.uRect, x - s / 2, f.y - f.height * 0.02 + long, s, -long);
        gl.uniform2f(u.uSkew, (0.5 - L.sunAt[0]) * f.height * 1.1 * (0.4 + L.shade), 0);
        gl.uniform1f(u.uAlpha, 0.62 * solid * air);
        this.rect();
        this.blob(x, f.y - f.height * 0.012, half * 1.3 * (0.6 + 0.4 * air), half * 0.3 * (0.6 + 0.4 * air), [0, 0, 0, 0.4 * solid * air]);
        const c = this.use('contact'), r = f.height * 0.045;
        bind(c);
        gl.uniform4f(c.uRect, x - s / 2, f.y - f.height * 0.014 - r, s, r * 2);
        gl.uniform1f(c.uAlpha, 0.8 * solid * air * air);
        this.rect();
      }
    }
    const u = this.use('fighter');
    bind(u);
    gl.uniform1f(u.uTime, this.time); gl.uniform1f(u.uSeed, f.seed); gl.uniform1f(u.uLit, f.dim * (1 - 0.42 * f.aside));
    gl.uniform1f(u.uGrain, (d.px * d.tall) / 640);
    gl.uniform4fv(u.uTint, f.tint);
    gl.uniform3fv(u.uAmbient, L.ambient); gl.uniform3fv(u.uRim, L.rim); gl.uniform3fv(u.uRimB, L.rimBack);
    gl.uniform3fv(u.uKey, L.key); gl.uniform3fv(u.uKeyAt, L.keyAt); gl.uniform3fv(u.uBounce, L.bounce); gl.uniform1f(u.uSheen, 0.16);
    gl.uniform2f(u.uRimDir, L.rimDir[0], -L.rimDir[1]);
    this.setLights(u);
    const rect = (px: number, py: number) => gl.uniform4f(u.uRect, px - s / 2, py - s * d.feet, s, s);
    gl.uniform2f(u.uVel, 0, 0);
    if (f.trail.length) {
      gl.uniform4f(u.uFlash, L.rim[0], L.rim[1], L.rim[2], 0.55);
      gl.uniform4f(u.uOutline, 0, 0, 0, 0); gl.uniform4f(u.uGlow, 0, 0, 0, 0); gl.uniform1f(u.uDissolve, 0);
      for (const g of f.trail) { rect(g.x, g.y); gl.uniform1f(u.uAlpha, g.a * f.alpha); this.rect(); }
    }
    if (f.spirit) {
      const [r, g, b] = f.spirit;
      gl.uniform4f(u.uFlash, r * 1.15, g * 1.15, b * 1.15, 0.46); gl.uniform4f(u.uOutline, r, g, b, 1); gl.uniform4f(u.uGlow, r, g, b, 1);
    } else { gl.uniform4fv(u.uFlash, f.flash); gl.uniform4fv(u.uOutline, f.outline); gl.uniform4fv(u.uGlow, f.glow); }
    // the smear a camera would catch
    if (!this.calm) gl.uniform2f(u.uVel, Math.max(-0.055, Math.min(0.055, (f.vx * 0.4) / s)), Math.max(-0.055, Math.min(0.055, (f.vy * 0.4) / s)));
    gl.uniform1f(u.uDissolve, f.dissolve);
    gl.uniform1f(u.uAlpha, f.alpha);
    rect(x, y);
    this.rect();
    if (this.bare && L.blades && !f.spirit && air > 0.9 && f.alpha > 0.5 && f.dissolve < 0.5) {
      const t = this.use('tuft'), w = Math.max(half, f.height * 0.2) * 1.45, S = this.scene!;
      this.view(t);
      this.tex(this.bare.tex, t.uGround);
      gl.uniform4f(t.uRect, x - w, f.y - f.height * 0.085, w * 2, f.height * 0.14); gl.uniform2f(t.uSkew, 0, 0);
      gl.uniform2f(t.uSize, S.w, S.h); gl.uniform1f(t.uTall, f.height / Math.max(0.6, (f.height / this.fx.u) / 30)); gl.uniform1f(t.uFoot, f.y); gl.uniform1f(t.uTime, this.calm ? 0 : this.time); gl.uniform1f(t.uSeed, Math.floor(f.seed));
      gl.uniform1f(t.uAlpha, (air - 0.9) * 10 * (1 - f.dissolve * 2));
      this.rect();
    }
  }

  protected drawParticles(add: boolean, flat = false) {
    const n = this.particles.pack(add, flat);
    if (!n) return;
    const gl = this.gl, u = this.use('part');
    this.view(u);
    gl.uniform1f(u.uAdd, add ? 1 : 0); gl.uniform1f(u.uFlat, flat ? 0.3 : 1); gl.uniform3fv(u.uAir, this.look.ambient);
    gl.bindVertexArray(this.vaoPart);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.particles.data, 0, n * 12);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  protected fullRect(u: U) {
    // the backdrop and foreground ignore the camera's transform and read it themselves
    const gl = this.gl;
    gl.uniform4f(u.uView, this.w / 2, this.h / 2, 1, 0);
    gl.uniform2f(u.uStage, this.w, this.h);
    gl.uniform4f(u.uRect, 0, 0, this.w, this.h);
    gl.uniform2f(u.uSkew, 0, 0);
    gl.uniform3f(u.uCam, (this.cx - this.w / 2) / this.w, (this.cy - this.h / 2) / this.h, this.zoom);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform3fv(u.uMist, this.look.mist);
    this.rect();
  }

  protected pass(name: string, to: Target | null, tex: WebGLTexture, set: (u: U) => void) {
    const gl = this.gl, u = this.use(name);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null);
    gl.viewport(0, 0, to?.w ?? this.canvas.width, to?.h ?? this.canvas.height);
    this.tex(tex, u.uTex);
    set(u);
    this.rect();
  }
  /** Light spilling out of the bright parts of the picture. Leaves the result in the largest level. */
  protected bloom(knee: number): WebGLTexture {
    const gl = this.gl, V = this.levels, S = this.scene!;
    this.pass('bright', V[0], S.tex, (u) => { gl.uniform2f(u.uPx, 1 / S.w, 1 / S.h); gl.uniform1f(u.uKnee, knee); });
    for (let i = 1; i < V.length; i++) this.pass('down', V[i], V[i - 1].tex, (u) => gl.uniform2f(u.uPx, 1 / V[i - 1].w, 1 / V[i - 1].h));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = V.length - 1; i > 0; i--) this.pass('up', V[i - 1], V[i].tex, (u) => { gl.uniform2f(u.uPx, 1 / V[i].w, 1 / V[i].h); gl.uniform1f(u.uGain, 0.82); });
    this.over(); gl.disable(gl.BLEND);
    return V[0].tex;
  }
  /** The sun's rays, cut by whoever stands in front of it. `at` is in screen fractions, y down. */
  protected sunRays(at: readonly [number, number]): WebGLTexture {
    const gl = this.gl, [A, B] = this.rays;
    for (const [to, from, reach, first] of [[A, this.scene!, 0.7, 1], [B, A, 0.05, 0]] as const) this.pass('rays', to, from.tex, (u) => { gl.uniform2f(u.uAt, at[0], 1 - at[1]); gl.uniform1f(u.uReach, reach); gl.uniform1f(u.uFirst, first); });
    return B.tex;
  }

  protected draw() {
    const gl = this.gl, L = this.look, S = this.scene!;
    this.gatherLights();
    this.toScene();
    gl.clearColor(0.03, 0.03, 0.04, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.drift ??= target(gl, Math.max(2, S.w >> 2), Math.max(2, S.h >> 2));
    if (this.backdrop) {
      const v = this.use('drift');
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.drift.fb); gl.viewport(0, 0, this.drift.w, this.drift.h);
      gl.disable(gl.BLEND);
      gl.uniform2fv(v.uSunAt, L.sunAt);
      this.fullRect(v);
      this.toScene();
      const u = this.use('backdrop');
      this.tex(this.backdrop, u.uTex, 0); this.tex(this.map, u.uMap, 1); this.tex(this.drift.tex, u.uDrift, 2);
      gl.uniform1f(u.uHorizon, L.horizon); gl.uniform1f(u.uRise, L.rise ?? 0); gl.uniform1f(u.uDim, L.dim); gl.uniform3fv(u.uSun, L.sun); gl.uniform2fv(u.uSunAt, L.sunAt);
      gl.uniform1f(u.uShafts, L.shafts); gl.uniform1f(u.uHush, this.dimNow); gl.uniform1f(u.uWind, this.calm ? 0 : L.wind); gl.uniform1f(u.uSoft, L.soft);
      this.setLights(u, true);
      gl.disable(gl.BLEND); // its alpha is the sky, not something to see through
      this.fullRect(u);
      this.bare ??= target(gl, S.w >> 1, S.h >> 1, { light: true });
      copyTarget(gl, S, this.bare);
      this.toScene();
      gl.enable(gl.BLEND);
    }
    this.drawParticles(false, true);
    this.drawParticles(true, true);
    for (const f of this.ghosts) if (!f.front) this.drawFighter(f); // a spirit rises behind the one who calls it
    for (const f of [...this.fighters.values()].sort((a, b) => Number(a.front) - Number(b.front) || a.y - b.y)) this.drawFighter(f);
    for (const f of this.ghosts) if (f.front) this.drawFighter(f);
    this.toScene();
    this.drawParticles(false);
    this.drawParticles(true);
    {
      const u = this.use('front');
      this.tex(this.drift.tex, u.uDrift);
      gl.uniform1f(u.uBlades, L.blades); gl.uniform3fv(u.uDark, L.dark); gl.uniform3fv(u.uSun, L.sun); gl.uniform2fv(u.uSunAt, L.sunAt);
      this.fullRect(u);
    }
    gl.disable(gl.BLEND);
    const glow = this.bloom(0.95), rays = L.rays > 0 ? this.sunRays(L.sunAt) : null;
    this.pass('post', null, S.tex, (u) => {
      this.tex(glow, u.uBloom, 1); this.tex(rays ?? glow, u.uRays, 2);
      gl.uniform1f(u.uRayP, rays ? L.rays * (1 - this.dimNow) : 0); gl.uniform3fv(u.uSun, L.sun); gl.uniform2f(u.uPx, 1 / S.w, 1 / S.h); gl.uniform2f(u.uStage, this.w, this.h);
      gl.uniform1f(u.uPunch, this.cam.punch); gl.uniform1f(u.uDesat, this.desat); gl.uniform1f(u.uVignette, L.vignette); gl.uniform1f(u.uTime, this.time);
      gl.uniform4f(u.uFlash, ...this.flash.c, this.flash.a); gl.uniform3fv(u.uLift, L.lift); gl.uniform3fv(u.uGain, L.gain);
      gl.uniform2f(u.uFocus, 0.5, 0.5);
      const waves = new Float32Array(12);
      if (!this.calm) this.fx.waves.forEach((v, i) => { const k = v.t / v.ms, [px, py] = this.project(v.x, v.y); waves.set([px / this.w, 1 - py / this.h, ease.out(k) * 0.55 * Math.min(1.3, v.p), 0.016 * v.p * (1 - k) ** 2], i * 4); });
      gl.uniform4fv(u.uWaves, waves);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND);
  }

  // ---------- positions ----------

  /** Where everyone stands. Front rows are lower and larger; the two sides mirror each other. */
  place(units: { id: string; side: 'player' | 'enemy'; slot: number; scale: number; beast: boolean }[], move = true) {
    const { w, h, insets } = this;
    const field = h - insets.top - insets.bottom;
    const narrow = w / field < 1.35;
    const base = Math.max(90, Math.min(field * 0.6, w * (narrow ? 0.34 : 0.25), 430)); // height of a full-grown fighter
    this.fx.u = base / 30;
    const ground = h - insets.bottom - field * 0.055;
    this.floor = ground - field * 0.07;
    const solo = units.filter((u) => u.side === 'enemy').length === 1;
    const SPOTS: [number, number][] = narrow
      ? [[0.71, 0.02], [0.87, 0.24], [0.6, 0.38], [0.86, 0.5]]
      : [[0.665, 0.03], [0.8, 0.17], [0.575, 0.27], [0.905, 0.32]];
    for (const u of units) {
      const f = this.fighters.get(u.id);
      if (!f) continue;
      let at: [number, number];
      if (u.side === 'player') at = u.id === 'mahery' ? [narrow ? 0.3 : 0.315, 0.05] : [narrow ? 0.13 : 0.165, 0.26];
      else at = solo && u.slot === 0 ? [0.7, 0.08] : SPOTS[u.slot % 4];
      f.homeX = at[0] * w;
      f.homeY = ground - at[1] * field * 0.62;
      const depth = 1 - at[1] * 0.34;
      f.size = (base / f.sheet.unit) * depth * u.scale * (u.beast ? 0.78 : 1);
      if (move) { f.x = f.homeX; f.y = f.homeY; }
    }
  }
}
