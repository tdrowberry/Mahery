import type { ArtId } from '../data/types';
import { BACKDROP_FS, BLOB_FS, BLUR_FS, BODY_FS, BODY_VS, BRIGHT_FS, FIGHTER_FS, FOREGROUND_FS, FULL_VS, PARTICLE_FS, PARTICLE_VS, POST_FS, QUAD_VS, RING_FS, SHADOW_FS } from './shaders';
import { dropTarget, imageTexture, loadBitmap, program, target, type Program, type Target } from './gl';
import { Effects, K, Particles } from './particles';
import { Fighter, loadBody, sheetId, type Body } from './fighter';
import { SCENES, type SceneLook } from './scenes';

// The battlefield. Owns the canvas, the clock and everyone standing on it. It knows how to move,
// light and shake things; what should happen, and when, is the director's business. The story
// scenes (src/film) are filmed on a subclass of it.

const LOCAL = 1040;       // each fighter is drawn on its own square canvas this many atlas pixels wide...
const FEET = 0.85;        // ...with its feet this far down
const BUF = 1024;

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
  protected cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, shake: 0, kick: 0, punch: 0 };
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
  protected fa!: Target; protected fb!: Target; protected scene: Target | null = null; protected b1: Target | null = null; protected b2: Target | null = null;
  protected backdrop: WebGLTexture | null = null;
  protected airClock = 0;
  protected raf = 0; protected timer = 0; protected last = 0;
  protected dead = false;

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
  protected rebuild() { this.bodies.clear(); this.index.clear(); this.scene = this.b1 = this.b2 = null; this.setup(); void this.setScene(this.look); for (const f of this.fighters.values()) { f.body = null; void this.attach(f); } this.resize(); }

  protected setup() {
    const gl = this.gl;
    this.prog = {
      body: program(gl, BODY_VS, BODY_FS), fighter: program(gl, QUAD_VS, FIGHTER_FS), shadow: program(gl, QUAD_VS, SHADOW_FS),
      blob: program(gl, QUAD_VS, BLOB_FS), ring: program(gl, QUAD_VS, RING_FS), backdrop: program(gl, QUAD_VS, BACKDROP_FS), front: program(gl, QUAD_VS, FOREGROUND_FS),
      part: program(gl, PARTICLE_VS, PARTICLE_FS), bright: program(gl, FULL_VS, BRIGHT_FS), blur: program(gl, FULL_VS, BLUR_FS), post: program(gl, FULL_VS, POST_FS),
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
    this.fa = target(gl, BUF, BUF);
    this.fb = target(gl, BUF, BUF);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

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
    this.fx.ground = look.mist.map((v, i) => v * 0.4 + look.dark[i] * 1.6 + 0.08) as unknown as typeof this.fx.ground;
    const img = await loadBitmap(look.image);
    if (this.dead) return;
    if (this.backdrop) this.gl.deleteTexture(this.backdrop);
    this.backdrop = imageTexture(this.gl, img, false);
    img.close();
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
    c.tx = Math.max(-0.05, Math.min(0.05, (x / this.w - 0.5) * 0.34)) * this.w;
    c.ty = Math.max(-0.045, Math.min(0.045, (y / this.h - 0.55) * 0.3)) * this.h;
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

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.w * this.h > 1.3e6 ? 1.25 : 1.75);
    const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr);
    if (this.canvas.width === W && this.canvas.height === H && this.scene) return;
    this.canvas.width = W; this.canvas.height = H;
    for (const t of [this.scene, this.b1, this.b2]) dropTarget(this.gl, t);
    this.scene = target(this.gl, W, H);
    this.b1 = target(this.gl, W >> 2, H >> 2);
    this.b2 = target(this.gl, W >> 2, H >> 2);
  }

  protected loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    this.frame(now);
  };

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
    const c = this.cam, real = ms / 1000, q = 1 - Math.exp(-real * 7);
    c.x += (c.tx - c.x) * q; c.y += (c.ty - c.y) * q; c.z += (c.tz - c.z) * q;
    c.shake = Math.max(0, c.shake - real * 3.1); c.kick *= Math.exp(-real * 9); c.punch = Math.max(0, c.punch - real * 4.5);
    const s = c.shake * c.shake * this.h * 0.018, t = performance.now() / 1000;
    this.sx = Math.sin(t * 71) * s + Math.sin(t * 113) * s * 0.5; this.sy = Math.cos(t * 83) * s * 0.8;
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
      if (f.signs.has('poison') && R() < 0.55) p.add({ x, y, vy: u, size: u * (0.22 + R() * 0.3), kind: K.drop, life: 0.9, color: [0.45, 0.9, 0.22], gravity: u * 26, add: false, alpha: 0.85, floor: f.y });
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
  protected view(u: Record<string, WebGLUniformLocation>) {
    this.gl.uniform4f(u.uView, this.cx, this.cy, this.zoom, 0);
    this.gl.uniform2f(u.uStage, this.w, this.h);
  }
  protected rect() { this.gl.bindVertexArray(this.vaoQuad); this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }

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

  /** Both poses of one fighter, bent towards each other, onto the two scratch canvases. */
  protected drawBody(f: Fighter): { mix: number; use: number } | null {
    const gl = this.gl, B = f.body, m = f.meshes();
    if (!B || !m) return null;
    const px = Math.min(BUF, Math.ceil(LOCAL * f.size * this.zoom * this.dpr));
    const u = this.use('body');
    const flip = f.face * B.sheet.facing;
    gl.bindVertexArray(this.vaoBody);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, B.tex);
    gl.uniform1i(u.uTex, 0);
    gl.uniform2f(u.uAtlas, B.sheet.w, B.sheet.h);
    gl.uniform2f(u.uLocal, LOCAL, FEET);
    gl.uniform1f(u.uH, B.sheet.height);
    const still = f.mood === 'down';
    const rate = f.mood === 'charging' ? 5 : f.mood === 'staggered' ? 3.4 : 1.9;
    gl.uniform1f(u.uBreath, still ? 0 : Math.sin(this.time * rate + f.seed));
    gl.uniform1f(u.uSway, still ? 0 : Math.sin(this.time * 0.9 + f.seed * 1.7) * 0.012);
    gl.uniform1f(u.uLean, (f.lean + (f.tremble ? Math.sin(this.time * 62) * 0.006 * f.tremble : 0)) * flip);
    gl.uniform1f(u.uSquash, f.squash);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.verts);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.viewport(0, 0, px, px);
    gl.disable(gl.BLEND);
    for (const [t, mesh, pose, k] of [[this.fa, m.a, f.a, m.ta], [this.fb, m.b, f.b, m.tb]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const p = B.sheet.poses[pose];
      const e = this.indexFor(mesh.nx, mesh.ny);
      gl.bindVertexArray(this.vaoBody);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.buf);
      gl.bindBuffer(gl.ARRAY_BUFFER, B.verts);
      gl.vertexAttribPointer(0, 2, gl.SHORT, false, 8, mesh.offset);
      gl.vertexAttribPointer(1, 2, gl.SHORT, false, 8, mesh.offset + 4);
      gl.uniform2f(u.uPose, p[0], p[1]);
      gl.uniform2f(u.uSize, p[2], p[3]);
      gl.uniform2f(u.uAnchor, p[4], p[5]);
      gl.uniform1f(u.uT, k);
      gl.drawElements(gl.TRIANGLES, e.n, gl.UNSIGNED_SHORT, 0);
    }
    gl.enable(gl.BLEND);
    return { mix: m.mix, use: px / BUF };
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

  protected drawFighter(f: Fighter) {
    if (f.hidden || f.alpha <= 0.01) return;
    const gl = this.gl, L = this.look;
    const d = this.drawBody(f);
    if (!d) return;
    this.toScene();
    const s = LOCAL * f.size, x = f.cx, y = f.y + f.lift;
    const flip = f.face * f.sheet.facing;
    const air = Math.max(0, 1 + f.lift / (f.height * 1.4));
    const half = ((f.sheet.front + f.sheet.back) / 2) * f.size;
    if (!f.spirit) {
    this.blob(f.x, f.y, half * 1.55, half * 0.42, [...f.ring.slice(0, 3), f.ring[3]] as [number, number, number, number], 'ring');
    this.blob(x, f.y, half * 1.25 * (0.6 + 0.4 * air), half * 0.3 * (0.6 + 0.4 * air), [0, 0, 0, 0.62 * f.alpha * air * (1 - f.dissolve)]);
    }

    const bind = (u: Record<string, WebGLUniformLocation>) => {
      this.view(u);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fa.tex); gl.uniform1i(u.uA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fb.tex); gl.uniform1i(u.uB, 1);
      gl.uniform1f(u.uMix, d.mix); gl.uniform1f(u.uUse, d.use); gl.uniform1f(u.uFlip, flip); gl.uniform1f(u.uFeet, FEET);
      gl.uniform2f(u.uTexel, 1 / BUF, 1 / BUF);
    };
    if (air > 0.2 && f.dissolve < 0.4 && !f.spirit) {
      const u = this.use('shadow');
      bind(u);
      const sh = s * FEET * 0.3;
      gl.uniform4f(u.uRect, x - s / 2, f.y - sh, s, sh);
      gl.uniform2f(u.uSkew, (L.sunAt[0] < 0.5 ? 1 : -1) * s * 0.16, 0);
      gl.uniform1f(u.uAlpha, 0.42 * f.alpha * air);
      this.rect();
    }
    const u = this.use('fighter');
    bind(u);
    gl.uniform2f(u.uSkew, 0, 0);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uSeed, f.seed);
    gl.uniform1f(u.uLit, f.dim);
    gl.uniform4fv(u.uTint, f.tint);
    gl.uniform3fv(u.uAmbient, L.ambient); gl.uniform3fv(u.uRim, L.rim); gl.uniform3fv(u.uRimB, L.rimBack);
    gl.uniform2f(u.uRimDir, L.rimDir[0], -L.rimDir[1]);
    const rect = (px: number, py: number) => gl.uniform4f(u.uRect, px - s / 2, py - s * FEET, s, s);
    if (f.trail.length) {
      gl.uniform4f(u.uFlash, L.rim[0], L.rim[1], L.rim[2], 0.55);
      gl.uniform4f(u.uOutline, 0, 0, 0, 0); gl.uniform4f(u.uGlow, 0, 0, 0, 0); gl.uniform1f(u.uDissolve, 0);
      for (const g of f.trail) { rect(g.x, g.y); gl.uniform1f(u.uAlpha, g.a * f.alpha); this.rect(); }
    }
    if (f.spirit) {
      const [r, g, b] = f.spirit;
      gl.uniform4f(u.uFlash, r * 0.95, g * 0.95, b * 0.95, 0.46); gl.uniform4f(u.uOutline, r, g, b, 1); gl.uniform4f(u.uGlow, r, g, b, 1);
    } else { gl.uniform4fv(u.uFlash, f.flash); gl.uniform4fv(u.uOutline, f.outline); gl.uniform4fv(u.uGlow, f.glow); }
    gl.uniform1f(u.uDissolve, f.dissolve);
    gl.uniform1f(u.uAlpha, f.alpha);
    rect(x, y);
    this.rect();
  }

  protected drawParticles(add: boolean) {
    const n = this.particles.pack(add);
    if (!n) return;
    const gl = this.gl, u = this.use('part');
    this.view(u);
    gl.uniform1f(u.uAdd, add ? 1 : 0);
    gl.bindVertexArray(this.vaoPart);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.particles.data, 0, n * 12);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  protected fullRect(u: Record<string, WebGLUniformLocation>) {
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

  protected draw() {
    const gl = this.gl, L = this.look, S = this.scene!;
    this.toScene();
    gl.clearColor(0.03, 0.03, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.backdrop) {
      const u = this.use('backdrop');
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.backdrop); gl.uniform1i(u.uTex, 0);
      gl.uniform1f(u.uHorizon, L.horizon); gl.uniform1f(u.uDim, L.dim); gl.uniform3fv(u.uSun, L.sun); gl.uniform2fv(u.uSunAt, L.sunAt);
      gl.uniform1f(u.uShafts, L.shafts); gl.uniform1f(u.uHush, this.dimNow); gl.uniform1f(u.uWind, this.calm ? 0 : L.wind);
      this.fullRect(u);
    }
    for (const f of [...this.fighters.values()].sort((a, b) => a.y - b.y)) this.drawFighter(f);
    for (const f of this.ghosts) this.drawFighter(f);
    this.toScene();
    this.drawParticles(false);
    this.drawParticles(true);
    {
      const u = this.use('front');
      gl.uniform1f(u.uBlades, L.blades); gl.uniform3fv(u.uDark, L.dark);
      this.fullRect(u);
    }
    // light spilling out of the bright parts
    gl.disable(gl.BLEND);
    const pass = (name: string, to: Target | null, tex: WebGLTexture, set: (u: Record<string, WebGLUniformLocation>) => void) => {
      const u = this.use(name);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null);
      gl.viewport(0, 0, to?.w ?? this.canvas.width, to?.h ?? this.canvas.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0);
      set(u);
      this.rect();
    };
    const B1 = this.b1!, B2 = this.b2!;
    pass('bright', B1, S.tex, (u) => gl.uniform2f(u.uPx, 1 / S.w, 1 / S.h));
    for (const r of [1, 2.4]) {
      pass('blur', B2, B1.tex, (u) => gl.uniform2f(u.uDir, r / B1.w, 0));
      pass('blur', B1, B2.tex, (u) => gl.uniform2f(u.uDir, 0, r / B1.h));
    }
    pass('post', null, S.tex, (u) => {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B1.tex); gl.uniform1i(u.uBloom, 1);
      gl.uniform1f(u.uPunch, this.cam.punch); gl.uniform1f(u.uDesat, this.desat); gl.uniform1f(u.uVignette, L.vignette); gl.uniform1f(u.uTime, this.time);
      gl.uniform4f(u.uFlash, ...this.flash.c, this.flash.a); gl.uniform3fv(u.uLift, L.lift); gl.uniform3fv(u.uGain, L.gain);
      gl.uniform2f(u.uFocus, 0.5, 0.5);
    });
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
      f.size = (base / 431) * depth * u.scale * (u.beast ? 0.78 : 1);
      if (move) { f.x = f.homeX; f.y = f.homeY; }
    }
  }
}
