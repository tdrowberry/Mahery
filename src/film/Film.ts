import type { ArtId } from '../data/types';
import META from '../data/filmActors.json';
import { asset } from '../lib/asset';
import { ease, Stage } from '../stage/Stage';
import { Fighter, sheetOf } from '../stage/fighter';
import { dropTarget, imageTexture, loadBitmap, program, target, type Target } from '../stage/gl';
import { K } from '../stage/particles';
import { QUAD_VS, FULL_VS } from '../stage/shaders';
import type { SceneLook } from '../stage/scenes';
import { clipOf, posterUrl, Projector } from './footage';
import { FILM_POST_FS, FLAME_FS, FOOTAGE_FS, PLATE_FS, POOL_FS, RIG_FS, SET_FS, WEATHER_FS } from './shaders';
import { TALL } from './sizes';
import { LOOKS, type Look, type LookId } from './looks';
import type { Act, ActorSpec, Cam, PlateSpec, Pose, RGB, Shot } from './types';

// The film camera. It shares the battle stage's clock, bodies, sparks and bloom, but looks at the
// world through a lens that can go anywhere: distances are in people, things further off are
// smaller, slower and softer, and the painted distance is lit for whatever hour the scene needs.

interface Meta { w: number; h: number; foot: number; axis: number; facing: number; eyes?: number[]; lid?: number[]; mouth?: number[] }
const ART = META as unknown as Record<string, Meta>;
const PERSON = 1330;
const PLATE_LIFT: Record<string, number> = { logs: 0.13, cairn: 0.06, rocks: 0.05, grass: 0.02, lodge: 0.02 };

interface Pic { tex: WebGLTexture; w: number; h: number }
type Tween = { t: number; ms: number; e: (k: number) => number; fn: (k: number) => void };
const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Someone in the shot. */
class Player {
  x: number; y: number; d: number; size: number; face: 1 | -1;
  dim: number; alpha: number; glow: number; bow: number; lean: number; dissolve = 0;
  /** softness by hand; left alone it follows from the distance */
  blur: number | undefined;
  glowColor: RGB;
  walk = 0; walked = 0; talk = 0; talkTo = 0; mind = 0;
  private lid = 1 + Math.random() * 3; blink = 0;
  readonly seed = Math.random() * 60;
  body: Fighter | null = null;
  constructor(readonly key: string, public spec: ActorSpec) {
    this.x = spec.x; this.y = spec.y ?? 0; this.d = spec.d ?? 0; this.size = spec.size ?? 1; this.face = spec.face ?? 1;
    this.dim = spec.dim ?? 1; this.alpha = spec.alpha ?? 1; this.glow = spec.glow ?? 0; this.bow = spec.bow ?? 0; this.lean = spec.lean ?? 0;
    this.glowColor = spec.glowColor ?? [1, 0.72, 0.3]; this.blur = spec.blur;
  }
  get rig() { return !this.spec.art.startsWith('body:'); }
  step(dt: number, time: number) {
    this.lid -= dt;
    if (this.lid < 0) { const k = -this.lid / 0.2; this.blink = k < 1 ? Math.sin(k * Math.PI) : 0; if (k >= 1) this.lid = Math.random() < 0.16 ? 0.12 : 2.2 + Math.random() * 3.6; }
    // a voice is a run of syllables: mostly short, now and then held, with pauses for breath
    const s = this.seed, beat = Math.sin(time * 17.3 + s) * 0.5 + Math.sin(time * 10.7 + s * 2) * 0.5, breath = smooth(-0.55, -0.1, Math.sin(time * 1.9 + s) + Math.sin(time * 3.1 + s) * 0.4);
    const want = this.talkTo * breath * Math.max(0, 0.42 + beat * 0.62);
    this.talk += (want - this.talk) * Math.min(1, dt * 26);
    if (this.walk) this.walked += dt * 8.6 * this.walk;
  }
}

export class Film extends Stage {
  /** what fills the picture beside black bars; the captions sit against it */
  protected lk: Look = LOOKS.black;
  protected shot: Shot = { look: 'black', cam: { x: 0, y: 1, h: 2 } };
  readonly cast = new Map<string, Player>();
  protected view3 = { x: 0, y: 1, h: 2, w: 0 };
  private pics = new Map<string, Promise<Pic>>();
  private got = new Map<string, Pic>();
  private moves: Tween[] = [];
  private camMove: Tween | null = null;
  private prev: Target | null = null;
  private prevMix = 0; private prevRate = 0;
  private fade = { c: [0, 0, 0] as RGB, a: 1 };
  private queued: { at: number; run: () => void }[] = [];
  private shotAge = 0;
  private bolt = 0;
  parked = false;
  /** how the painting sits behind this frame, kept for light that belongs to it */
  private frameMap = [0, 0, 1, 1];
  private U = 1; private hz = 0.5; private eye = 1; private D = 3;
  private old: [number, number, number] | null = null;
  private projector = new Projector();
  /** the frame of film now on the screen, and which one it is */
  private reel: { tex: WebGLTexture; id: string; at: number; w: number; h: number } | null = null;

  constructor(canvas: HTMLCanvasElement) { super(canvas); this.filmSetup(); }

  private filmSetup() {
    const gl = this.gl;
    Object.assign(this.prog, {
      set: program(gl, QUAD_VS, SET_FS), rig: program(gl, QUAD_VS, RIG_FS), plate: program(gl, QUAD_VS, PLATE_FS), flame: program(gl, QUAD_VS, FLAME_FS), pool: program(gl, QUAD_VS, POOL_FS),
      footage: program(gl, QUAD_VS, FOOTAGE_FS), weather: program(gl, QUAD_VS, WEATHER_FS), film: program(gl, FULL_VS, FILM_POST_FS),
    });
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  protected override rebuild() {
    this.forget(); this.prev = null; this.reel = null; this.pics.clear(); this.got.clear();
    this.setup(); this.filmSetup(); this.resize();
    void this.load([...this.wants(this.shot)]).then(() => { for (const p of this.cast.values()) if (p.body) { p.body.body = null; void this.attach(p.body); } });
  }

  // the lens does the placing, so the stage's own camera stays out of it
  protected override get zoom() { return 1; }
  protected override get cx() { return this.w / 2; }
  protected override get cy() { return this.h / 2; }

  // ---------- pictures ----------

  private pic(id: string): Promise<Pic> {
    let p = this.pics.get(id);
    if (!p) {
      const url = id.startsWith('look:') ? LOOKS[id.slice(5) as LookId].image : id.startsWith('clip:') ? posterUrl(id.slice(5)) : asset(`/art/film/${id}.webp`);
      const key = id.startsWith('look:') ? url : id;
      const known = this.pics.get(key);
      p = known ?? loadBitmap(url, /^(look|clip):/.test(id) ? 1 : this.shrink).then((img) => { const t = { tex: imageTexture(this.gl, img, true), w: img.width, h: img.height }; img.close(); return t; });
      this.pics.set(key, p); this.pics.set(id, p);
      p.then((t) => this.got.set(id, t), () => { this.pics.delete(id); this.pics.delete(key); });
    }
    return p;
  }
  private *wants(s: Shot): Iterable<string> {
    yield s.clip ? `clip:${s.clip}` : `look:${s.look}`;
    for (const a of Object.values(s.cast ?? {})) yield a.art;
    for (const p of s.plates ?? []) yield `plate-${p.id}`;
    if (s.fire?.some((f) => !f.bare)) yield 'plate-logs';
  }
  /** Fetch everything a run of shots needs, so that no cut ever waits. */
  async load(ids: string[], report?: (k: number) => void) {
    let n = 0;
    const all = [...new Set(ids)];
    await Promise.all(all.map(async (id) => { if (id.startsWith('body:')) await this.body(id.slice(5) as ArtId); else await this.pic(id); report?.(++n / all.length); }));
  }
  async loadShots(shots: Shot[], extra: string[] = [], report?: (k: number) => void) {
    // every first frame, and the first pieces of film; the rest of the film comes in while those play
    const clips = shots.flatMap((s) => (s.clip ? [s.clip] : []));
    this.projector.still = !!this.calm;
    this.projector.schedule(clips);
    const opening = this.calm ? [] : clips.slice(0, 2).map((c) => this.projector.fetch(c).catch(() => ''));
    await Promise.all([this.load([...shots.flatMap((s) => [...this.wants(s)]), ...extra], report), ...opening]);
    if (!this.calm) void (async () => { for (const c of clips.slice(2)) await this.projector.fetch(c).catch(() => ''); })();
  }
  /** Let go of pictures that are not in `ids`: phones have little memory to spare. */
  keepOnly(shots: Shot[], extra: string[] = []) {
    const keep = new Set([...shots.flatMap((s) => [...this.wants(s)]), ...this.wants(this.shot), ...extra]), used = new Set<WebGLTexture>();
    this.projector.keepOnly(new Set([...shots, this.shot].flatMap((s) => (s.clip ? [s.clip] : []))));
    for (const id of keep) { const t = this.got.get(id); if (t) used.add(t.tex); }
    for (const [id, t] of [...this.got]) if (!used.has(t.tex)) { this.gl.deleteTexture(t.tex); this.got.delete(id); for (const [k, v] of [...this.pics]) if (k === id || v === this.pics.get(id)) this.pics.delete(k); }
  }

  // ---------- the lens ----------

  /** how far down the screen a piece of footage reaches, as a share of it */
  private low = 1;
  private frameUp() {
    const v = this.view3, { w, h } = this;
    const film = this.shot.clip ? clipOf(this.shot.clip) : undefined;
    if (film) {
      // behind a menu on an upright phone it keeps to the top, and the words have the dark underneath
      const tall = Math.min(h, w * 1.2), asp = film.w / film.h, H = Math.max(tall, w / asp) / Math.max(0.05, v.h), W = H * asp;
      this.low = tall / h;
      // a picture cut down to a phone's shape is cut around whoever it is about
      const k = clamp((1.7 - w / tall) / 0.5, 0, 1), x = mix(v.x, film.at[0] + (v.x - 0.5) * 0.35, k), y = v.y;
      this.frameMap = [clamp(w / 2 - x * W, w - W, 0), clamp(tall / 2 - y * H, tall - H, 0), W, H];
      this.U = H * 0.5; this.D = 3;
      return;
    }
    this.U = Math.min(h / v.h, v.w ? w / v.w : 1e9);
    const tall = h / this.U;
    this.D = Math.max(1.25, tall * 1.7);
    const L = this.lk, pic = this.got.get(`look:${this.shot.look}`);
    this.hz = clamp(this.shot.hz ?? L.horizon, 0.1, 0.9);
    this.eye = v.y - (this.hz - 0.5) * tall;
    const asp = pic ? pic.w / pic.h : 1.83, near = clamp((2.6 / tall) ** 0.4, 1, 2.3) * (this.shot.near ?? 1);
    const H = Math.max((this.hz * h) / L.horizon, ((1 - this.hz) * h) / (1 - L.horizon), w / asp, h) * near * 1.03, W = H * asp;
    const at = (this.shot.look2 ?? 0.5) + v.x * 0.02;
    this.frameMap = [clamp(w / 2 - at * W, w - W, 0), clamp(this.hz * h - L.horizon * H, h - H, 0), W, H];
  }
  /** world to picture */
  spot(x: number, y: number, d = 0): [number, number, number] {
    if (this.shot.clip) { const [mx, my, W, H] = this.frameMap; return [mx + x * W, my + y * H, H * 0.5]; }
    const p = this.D / Math.max(0.15, this.D + d), s = this.U * p;
    return [this.w / 2 + (x - this.view3.x) * s, this.hz * this.h - (y - this.eye) * s, s];
  }

  // ---------- shots ----------

  /** Cut, or dissolve, to a new shot. Its pictures must already be loaded. */
  show(shot: Shot) {
    const via = shot.via ?? 'cut', ms = shot.viaMs ?? (via === 'dissolve' ? 900 : 700);
    if (via === 'dissolve' && this.scene && this.got.size && !this.calm) {
      if (!this.prev || this.prev.w !== this.canvas.width || this.prev.h !== this.canvas.height) { dropTarget(this.gl, this.prev); this.prev = target(this.gl, this.canvas.width, this.canvas.height); }
      this.compose(this.prev);
      this.prevMix = 1; this.prevRate = 1000 / ms;
    } else this.prevMix = 0;
    if (via === 'black' || via === 'white') { this.fade = { c: via === 'black' ? [0, 0, 0] : [1, 1, 1], a: 1 }; } else if (via === 'cut') this.fade.a = 0;
    this.shot = shot; this.lk = LOOKS[shot.look];
    if (shot.clip) this.projector.run(shot.clip); else this.projector.stop();
    this.moves = []; this.queued = []; this.shotAge = 0; this.old = null;
    if (this.fade.a > 0) { const from = this.fade.a; this.fadeTo(0, ms, this.fade.c, from); }
    this.particles.live.length = 0;
    const L = this.lk;
    this.fx.ground = L.fog;
    this.look = { ...this.look, ambient: L.amb.map((v, i) => v + L.key[i] * L.keyP * 0.42) as unknown as SceneLook['ambient'], rim: L.rim, rimBack: L.back, rimDir: L.rimDir, sunAt: L.sunAt };
    this.desatTo = shot.desat ?? 0; this.desat = this.desatTo;
    for (const [k, spec] of Object.entries(shot.cast ?? {})) this.enter(k, spec);
    for (const k of [...this.cast.keys()]) if (!shot.cast?.[k]) this.leave(k);
    const near = this.cast.get('near'), foe = this.cast.get('foe');
    if (shot.rack && near && foe && !this.calm) { const n = near.blur ?? 0.6, f = foe.blur ?? 0; this.queued.push({ at: 420, run: () => this.glide(900, (k) => { near.blur = mix(0.03, n, k); foe.blur = mix(0.55, f, k); }) }); near.blur = 0.03; foe.blur = 0.55; }
    const c = shot.cam;
    this.view3 = { x: c.x, y: c.y, h: c.h, w: c.w ?? 0 };
    this.camMove = null;
    if (!this.calm) this.dolly(shot.to ?? { ...c, h: c.h * 0.955, w: c.w }, shot.to ? shot.ms ?? 6000 : 11000, shot.ease ?? (shot.to ? 'inOut' : 'out'));
    this.frameUp();
  }
  private enter(key: string, spec: ActorSpec) {
    this.leave(key);
    const p = new Player(key, spec);
    this.cast.set(key, p);
    if (!p.rig) {
      const f = new Fighter(key, spec.art.slice(5) as ArtId, p.face > 0 ? 'player' : 'enemy');
      p.body = f; this.fighters.set(key, f); void this.attach(f);
      if (spec.tint) f.tint = spec.tint;
      this.pose(p, spec.pose ?? 'guard', 0);
    }
  }
  private leave(key: string) { this.cast.delete(key); this.fighters.delete(key); }

  dolly(to: Cam, ms: number, e: Shot['ease'] = 'inOut') {
    const a = { ...this.view3 }, b = { x: to.x, y: to.y, h: to.h, w: to.w ?? (a.w ? (a.w * to.h) / a.h : 0) };
    // sizes change by ratio, so that a push feels even all the way in
    this.camMove = { t: 0, ms: Math.max(1, ms), e: { linear: ease.linear, inOut: ease.inOut, out: (k: number) => 1 - (1 - k) ** 2, in: (k: number) => k * k }[e], fn: (k) => {
      this.view3 = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), h: a.h * (b.h / a.h) ** k, w: a.w && b.w ? a.w * (b.w / a.w) ** k : 0 };
    } };
  }

  pose(p: Player, pose: Pose, ms = 420) {
    const f = p.body; if (!f) return;
    if (pose === 'fly') { const { at } = f.anim('primary'), wide = f.sheet.poses.slice(at, at + 6).map((q) => q[2]), i = at + wide.indexOf(Math.max(...wide)); f.mood = 'down'; void f.run([]); f.a = f.b = i; f.t = 1; return; }
    const at = f.anim('death').at, frame = { guard: -1, reel: 1, stoop: 2, kneel: 3, fall: 4, down: 5 }[pose as 'guard'];
    if (frame < 0) { f.mood = 'idle'; void f.rest(); return; }
    f.mood = pose === 'down' || pose === 'fall' ? 'down' : 'staggered';
    if (ms <= 0) { f.a = f.b = at + frame; f.t = 1; void f.run([]); f.a = f.b = at + frame; return; }
    const now = f.b >= at && f.b < at + 6 ? f.b - at : 0, steps = [];
    for (let i = now; i !== frame;) { i += Math.sign(frame - i); steps.push({ to: at + i, ms: ms / Math.max(1, Math.abs(frame - now)) }); }
    void f.run(steps);
  }

  // ---------- what happens in a shot ----------

  private glide(ms: number, fn: (k: number) => void, e: (k: number) => number = ease.inOut) { if (ms <= 0) fn(1); else this.moves.push({ t: 0, ms, e, fn }); }
  fadeTo(a: number, ms: number, c: RGB = this.fade.c, from = this.fade.a) { this.fade.c = c; this.glide(ms, (k) => { this.fade.a = mix(from, a, k); }, ease.linear); }

  /** Finish whatever is still going on: the next beat may not wait for it. */
  settle() {
    for (const q of this.queued) q.run();
    this.queued = [];
    for (const m of this.moves) m.fn(1);
    this.moves = [];
  }
  act(list: Act[], cue: (name: string, v: number) => void) {
    for (const a of list) { const run = () => this.perform(a, cue); if (a.at) this.queued.push({ at: this.shotAge + a.at, run }); else run(); }
  }
  private perform(a: Act, cue: (name: string, v: number) => void) {
    const p = 'who' in a ? this.cast.get(a.who) : undefined;
    const slide = (key: 'glow' | 'dim' | 'alpha' | 'dissolve' | 'bow' | 'lean' | 'blur', v: number, ms = 500) => { if (!p) return; const from = p[key] ?? this.softOf(p.d); this.glide(ms, (k) => { p[key] = mix(from, v, k); }); };
    switch (a.do) {
      case 'move': if (p) {
        const f = { x: p.x, y: p.y, d: p.d }; if (a.walk) p.walk = 1;
        this.glide(a.ms, (k) => { p.x = mix(f.x, a.x ?? f.x, k); p.y = mix(f.y, a.y ?? f.y, k); p.d = mix(f.d, a.d ?? f.d, k); if (k >= 1) p.walk = 0; }, a.walk ? ease.linear : ease.inOut);
      } break;
      case 'pose': if (p) this.pose(p, a.pose, a.ms); break;
      case 'clip': if (p?.body) {
        const f = p.body; f.mood = 'idle';
        if (a.clip === 'roar') void f.clip(f.sheet.anims.headbutt ? 'headbutt' : 'special', [[1, 260], [2, 240], [1, 420], [0, 260]]);
        else if (a.clip === 'reel') { void f.clip('death', [[1, 90], [1, 200], [0, 320]]); f.hitFrom(-p.face, 0.8); }
        else void f.clip(a.clip === 'cast' && f.sheet.anims.cast ? 'cast' : f.sheet.anims.claw ? 'claw' : 'primary', [[1, 210], [2, 80], [3, 60], [4, 170], [5, 200], [0, 240]]);
      } break;
      case 'turn': if (p) { if (a.face) p.face = a.face; if (a.art) p.spec = { ...p.spec, art: a.art }; if (p.body) p.body.face = p.face; } break;
      case 'glow': case 'dim': case 'alpha': case 'dissolve': case 'bow': case 'lean': case 'blur': slide(a.do, a.v, a.ms); break;
      case 'shake': this.shake(a.v); break;
      case 'flash': this.flashScreen(a.color ?? [1, 1, 1], a.v); if (!a.color) this.bolt = a.v; break;
      case 'fade': this.fadeTo(a.v, a.ms, a.color); break;
      case 'cam': if (this.calm) { this.dolly(a.to, 1); } else this.dolly(a.to, a.ms, a.ease); break;
      case 'desat': this.desatTo = a.v; break;
      case 'cue': cue(a.cue, a.v ?? 1); break;
      case 'fx': this.burst(a); break;
    }
  }
  private burst(a: Extract<Act, { do: 'fx' }>) {
    const [x, y, s] = this.spot(a.x, a.y ?? 0), u = (this.fx.u = s / 30), n = a.n ?? 12, R = Math.random;
    if (this.calm && a.fx !== 'light') return;
    if (a.fx === 'dust') this.fx.dust(x, y, 1, n, this.lk.fog);
    else if (a.fx === 'feathers') this.fx.feathers(x, y, a.color ?? [0.08, 0.08, 0.13], n);
    else if (a.fx === 'embers') this.fx.embers(x, y, s, n, a.color);
    else if (a.fx === 'burst') this.fx.impact(x, y, 1, a.color ?? [1, 0.7, 0.4], 1);
    else if (a.fx === 'splash') this.fx.splash(x, y, a.color ?? [0.5, 0.6, 0.66], n);
    else if (a.fx === 'light') this.fx.rise(x, y, s, a.color ?? [1, 0.8, 0.5], n);
    else if (a.fx === 'ash') for (let i = 0; i < n; i++) this.particles.add({ x: x + (R() - 0.5) * s, y: y - R() * s, vy: -u * (2 + R() * 4), size: u * (0.3 + R() * 0.5), kind: K.glow, life: 3, color: [0.5, 0.48, 0.46], add: false, sway: u * 5, fadeIn: 0.3 });
    else for (let i = 0; i < n; i++) this.particles.add({ x: x + (R() - 0.5) * s * 3, y: y - s * R(), vx: u * (4 + R() * 12), vy: u * (R() * 6 - 1), size: u * (0.6 + R()), stretch: 1.5, rot: R() * 6, spin: R() * 6 - 3, kind: K.feather, life: 4, color: a.color ?? [0.42, 0.3, 0.12], sway: u * 9, add: false, fadeIn: 0.1 });
  }
  /** Who is speaking, and whether aloud or straight into someone's head. */
  speaking(who: string | null, mind = false) { for (const p of this.cast.values()) { const me = p.key === who; p.talkTo = me && !mind ? 1 : 0; p.mind = me && mind ? 1 : 0; } }

  // ---------- time ----------

  protected override loop = (now: number) => { if (this.dead) return; this.raf = requestAnimationFrame(this.loop); if (!this.parked) { this.keepUp(now); this.frame(now); } };
  override frame(now: number, force?: number) { if (!this.parked) super.frame(now, force); }

  protected override step(ms: number) {
    super.step(ms);
    const dt = ms / 1000;
    this.shotAge += ms;
    if (this.queued.length) { const due = this.queued.filter((q) => q.at <= this.shotAge); if (due.length) { this.queued = this.queued.filter((q) => q.at > this.shotAge); due.forEach((q) => q.run()); } }
    const run = (m: Tween) => { m.t += ms; const k = Math.min(1, m.t / m.ms); m.fn(m.e(k)); return k < 1; };
    if (this.moves.length) { const now = this.moves; this.moves = []; const left = now.filter(run); this.moves = [...left, ...this.moves]; }
    if (this.camMove && !run(this.camMove)) this.camMove = null;
    if (this.prevMix > 0) this.prevMix = Math.max(0, this.prevMix - dt * this.prevRate);
    this.bolt *= Math.exp(-dt * 5);
    for (const p of this.cast.values()) p.step(dt, this.time);
  }
  protected override showSigns() { /* nobody is wounded in a story */ }

  protected override air(dt: number) {
    const kind = this.lk.air;
    if (this.calm || kind === 'none' || this.w < 2) return;
    this.airClock += dt;
    const every = { pollen: 0.13, fireflies: 0.34, embers: 0.1, ash: 0.09, feathers: 0.6, drift: 0.2 }[kind];
    if (this.airClock < every) return;
    this.airClock = 0;
    const { w, h, particles: p } = this, u = h / 60, R = Math.random, x = R() * w, y = h * R(), near = R() < 0.12 ? 3.4 : 1;
    if (kind === 'pollen') p.add({ x, y, vx: u * (1 + R() * 3), vy: -u * R(), size: u * (0.13 + R() * 0.22) * near, kind: K.glow, life: 6, color: this.lk.sun, alpha: 0.55 / near, sway: u * 1.5, fadeIn: 0.3 });
    else if (kind === 'fireflies') p.add({ x, y: h * (0.45 + R() * 0.5), vy: -u * R(), size: u * (0.3 + R() * 0.3) * near, kind: K.glow, life: 3 + R() * 2, color: [0.8, 1, 0.45], alpha: 0.75 / near, sway: u * 3, fadeIn: 0.5 });
    else if (kind === 'embers') p.add({ x, y: h * (0.6 + R() * 0.45), vx: u * (R() * 4 - 1), vy: -u * (3 + R() * 7), size: u * (0.12 + R() * 0.24) * near, kind: K.glow, life: 4, color: [1, 0.45, 0.12], alpha: 0.85 / near, sway: u * 4, fadeIn: 0.12 });
    else if (kind === 'feathers') p.add({ x, y: -u * 2, vx: -u * 2 * R(), vy: u * (3 + R() * 3), size: u * (0.7 + R() * 0.8) * near, stretch: 1.6, spin: R() * 2 - 1, rot: R() * 6, kind: K.feather, life: 14, color: [0.05, 0.05, 0.1], alpha: 0.9, sway: u * 6, add: false, fadeIn: 0.05 });
    else p.add({ x, y, vx: u * (0.4 + R()), vy: u * R() * 0.5, size: u * (0.16 + R() * 0.3) * near, kind: K.glow, life: 7, color: [0.8, 0.86, 0.84], alpha: 0.3 / near, sway: u * 2, fadeIn: 0.3 });
  }

  // ---------- drawing ----------

  private quadAt(u: Record<string, WebGLUniformLocation>, x: number, y: number, w: number, h: number) {
    const gl = this.gl;
    gl.uniform4f(u.uView, this.w / 2, this.h / 2, 1, 0); gl.uniform2f(u.uStage, this.w, this.h); gl.uniform4f(u.uRect, x, y, w, h);
    if (u.uSkew) gl.uniform2f(u.uSkew, 0, 0);
    this.rect();
  }
  private bindTex(t: WebGLTexture, u: WebGLUniformLocation, n = 0) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }
  private get flick() { const t = this.time; return this.calm ? 0.92 : 0.86 + 0.09 * Math.sin(t * 9.1) + 0.06 * Math.sin(t * 23.3 + 1) + 0.05 * Math.sin(t * 5.3 + 2); }

  private drawSet() {
    const pic = this.got.get(`look:${this.shot.look}`), gl = this.gl, L = this.lk, [mx, my, mw, mh] = this.frameMap;
    if (!pic) return;
    const u = this.use('set'), uv = (x: number, y: number): [number, number] => [(mx + (this.shot.flip ? 1 - x : x) * mw) / this.w, (my + y * mh) / this.h];
    this.bindTex(pic.tex, u.uTex);
    gl.uniform4f(u.uMap, mx, my, mw, mh);
    const tall = this.h / this.U, soft = this.shot.soft ?? clamp((1.35 - tall) * 0.6, 0, 0.72), calm = this.calm;
    gl.uniform1f(u.uFlip, this.shot.flip ? -1 : 1); gl.uniform1f(u.uBlur, soft); gl.uniform1f(u.uTime, calm ? 3 : this.time);
    gl.uniform1f(u.uHz, (my + L.horizon * mh) / this.h); gl.uniform1f(u.uPan, this.view3.x * 0.1);
    gl.uniform1f(u.uSat, L.sat); gl.uniform1f(u.uGamma, L.gamma); gl.uniform1f(u.uStars, L.stars); gl.uniform1f(u.uMistA, L.mistA); gl.uniform1f(u.uWind, calm ? 0 : L.wind);
    gl.uniform1f(u.uShafts, L.shafts); gl.uniform1f(u.uWater, L.water); gl.uniform1f(u.uGlowSun, L.sunGlow);
    const b = 1 + this.bolt * 2.4;
    gl.uniform3f(u.uTone, L.tone[0] * b, L.tone[1] * b, L.tone[2] * b); gl.uniform3f(u.uSkyTone, L.sky[0] * b, L.sky[1] * b, L.sky[2] * b);
    gl.uniform3fv(u.uMist, L.mist); gl.uniform3fv(u.uSun, L.sun);
    gl.uniform2fv(u.uSunAt, uv(...L.sunAt));
    const m = uv(L.moon[0], L.moon[1]); gl.uniform3f(u.uMoon, m[0], m[1], (L.moon[2] * mh) / this.h);
    const f = this.shot.fire?.[0];
    if (f) { const [x, y, s] = this.spot(f.x, f.y ?? 0, f.d ?? 0); gl.uniform4f(u.uFireP, x / this.w, y / this.h, clamp((s * f.s * 3.4) / this.h, 0.25, 2.2), this.flick * 0.95); } else gl.uniform4f(u.uFireP, 0, 0, 1, 0);
    gl.uniform3f(u.uFireC, 1, 0.42, 0.14);
    this.quadAt(u, 0, 0, this.w, this.h);
  }

  /** the running piece of film, or its first frame until it runs */
  private drawFootage(id: string) {
    const gl = this.gl, v = this.projector.running === id ? this.projector.frame : null, L = this.lk, first = this.got.get(`clip:${id}`), [mx, my, mw, mh] = this.frameMap;
    if (v) {
      const fresh = !this.reel || this.reel.w !== v.videoWidth || this.reel.h !== v.videoHeight;
      if (fresh || this.reel!.id !== id || this.reel!.at !== v.currentTime) {
        const tex = this.reel?.tex ?? gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, v);
        for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, q);
        this.reel = { tex, id, at: v.currentTime, w: v.videoWidth, h: v.videoHeight };
      }
    }
    const film = this.reel?.id === id ? this.reel : null, pic = film ?? first;
    if (!pic) return;
    const u = this.use('footage'), b = 1 + this.bolt * 0.9;
    this.bindTex(pic.tex, u.uTex);
    gl.uniform2f(u.uSize, pic.w, pic.h); gl.uniform4f(u.uMap, mx / this.w, my / this.h, mw / this.w, mh / this.h); gl.uniform1f(u.uFlip, this.shot.flip ? -1 : 1);
    gl.uniform3f(u.uTone, L.tone[0] * b, L.tone[1] * b, L.tone[2] * b); gl.uniform1f(u.uSat, L.sat); gl.uniform1f(u.uCrisp, 0.55); gl.uniform1f(u.uLow, this.low);
    this.quadAt(u, 0, 0, this.w, this.h);
  }

  private fogOf(d: number): [number, number, number, number] { const L = this.lk; return [...L.fog, clamp(1 - Math.exp(-Math.max(0, d) * L.fogD), 0, 0.92)]; }
  private softOf(d: number, own?: number) {
    if (own !== undefined) return own;
    const tall = this.h / this.U;
    return d < 0 ? clamp((-d * 0.85) / tall, 0, 1.3) : clamp((d - 0.25) * 0.13 / tall, 0, 0.7);
  }
  /** the light nearest to someone: a fire if there is one, otherwise the sky */
  private lightOn(x: number, y: number, d: number): { key: RGB; dir: [number, number]; p: number } {
    const L = this.lk;
    let best = { key: L.key, dir: L.keyDir, p: L.keyP };
    for (const f of this.shot.fire ?? []) {
      const dx = f.x - x, dy = (f.y ?? 0) + f.s * 0.35 - y, dd = (f.d ?? 0) - d, r = Math.hypot(dx, dy, dd), p = (1.9 * f.s * this.flick) / (0.35 + r * r * 0.32 / Math.max(0.3, f.s));
      if (p > best.p) { const q = Math.hypot(dx, dy) || 1; best = { key: [1, 0.55, 0.24], dir: [dx / q, dy / q], p: Math.min(1.75, p) }; }
    }
    return best;
  }

  private drawRig(p: Player) {
    const m = ART[p.spec.art], pic = this.got.get(p.spec.art), gl = this.gl, L = this.lk;
    if (!m || !pic || p.alpha <= 0.01) return;
    const beast = TALL[p.spec.art.split('-')[0]], person = p.spec.art.startsWith('mahery') || p.spec.art.startsWith('enemy') || !beast;
    const unit = (person ? 1 : beast / ((m.foot - 14) / PERSON)) * p.size;
    const step = p.walk ? Math.abs(Math.sin(p.walked)) : 0;
    const [x, y, s] = this.spot(p.x, p.y + step * 0.016, p.d), px = (s * unit) / PERSON, w = m.w * px, h = m.h * px;
    if (x + w < 0 || x - w > this.w || y - h > this.h) return;
    const flip = p.face * m.facing < 0 ? -1 : 1;
    if (p.y < 0.05 && y < this.h * 1.15) this.blob(x, y, w * (person ? 0.3 : 0.46), s * unit * 0.055, [0, 0, 0, 0.5 * p.alpha * (1 - p.dissolve)]);
    const u = this.use('rig'), t = this.time, still = this.calm ? 0.35 : 1;
    this.bindTex(pic.tex, u.uTex);
    gl.uniform2f(u.uSize, pic.w, pic.h); gl.uniform1f(u.uFlip, flip); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uSeed, p.seed);
    gl.uniform1f(u.uAlpha, p.alpha); gl.uniform1f(u.uDim, p.dim); gl.uniform1f(u.uBlur, this.softOf(p.d, p.blur));
    gl.uniform1f(u.uBreath, Math.sin(t * 1.75 + p.seed) * still);
    gl.uniform1f(u.uLean, (p.lean + (Math.sin(t * 0.62 + p.seed) * 0.006 + (p.walk ? Math.sin(p.walked) * 0.016 : 0)) * still) * flip);
    gl.uniform1f(u.uWind, (0.35 + L.wind * 0.75 + (this.shot.wind ?? 0)) * (this.calm ? 0.15 : 1));
    const eyes = m.eyes ?? [], n = eyes.length / 2;
    gl.uniform4f(u.uEyes, eyes[0] ?? 0, eyes[1] ?? 0, eyes[2] ?? eyes[0] ?? 0, eyes[3] ?? eyes[1] ?? 0);
    gl.uniform3f(u.uLid, m.lid?.[0] ?? 0.01, m.lid?.[1] ?? 0.01, n);
    gl.uniform1f(u.uBlink, p.blink); gl.uniform1f(u.uTalk, p.talk);
    const mo = m.mouth ?? [0, 0, 0, 0]; gl.uniform4f(u.uMouth, mo[0], mo[1], mo[2], mo[3]);
    const ex = n ? (n > 1 ? (eyes[0] + eyes[2]) / 2 : eyes[0]) : m.axis / m.w;
    const hy = person ? (m.foot - PERSON * 0.862) / m.h : (eyes[1] ?? 0.2) + 0.12;
    gl.uniform2f(u.uHead, person ? mix(ex, m.axis / m.w, 0.4) : ex, hy);
    const say = p.talk * 0.018, deg = Math.PI / 180;
    gl.uniform3f(u.uNod, ((Math.sin(t * 0.53 + p.seed) * 0.011 + Math.sin(t * 2.3 + p.seed) * say) * still + p.bow * 0.35 * deg) * flip, Math.sin(t * 0.37 + p.seed * 2) * 0.0012 * still, (Math.sin(t * 0.71 + p.seed) * 0.0009 + say * 0.14) * still + p.bow * 0.0011);
    gl.uniform1f(u.uAge, p.spec.age ?? 0); gl.uniform4fv(u.uMark, p.spec.mark ?? [0, 0, 0, 0]);
    gl.uniform1f(u.uStiff, person ? 0 : p.spec.art.startsWith('eagle') || p.spec.art.startsWith('falcon') ? 0.95 : 0.7);
    gl.uniform1f(u.uDissolve, p.dissolve); gl.uniform1f(u.uGlow, p.glow + (p.mind ? 0.32 + 0.2 * Math.sin(t * 4.2 + p.seed) : 0)); gl.uniform3fv(u.uGlowC, p.glowColor);
    gl.uniform3fv(u.uAmb, L.amb); gl.uniform3fv(u.uRim, L.rim); gl.uniform2fv(u.uRimDir, L.rimDir); gl.uniform3fv(u.uBack, L.back);
    const l = this.lightOn(p.x, p.y + unit * 0.85, p.d);
    gl.uniform3fv(u.uKey, l.key); gl.uniform2fv(u.uKeyDir, l.dir); gl.uniform1f(u.uKeyP, l.p + this.bolt * 1.4);
    gl.uniform4fv(u.uTint, p.spec.tint ?? [1, 1, 1, 0]); gl.uniform4f(u.uFlash, 1, 1, 1, 0); gl.uniform4fv(u.uFog, this.fogOf(p.d));
    const ax = flip < 0 ? 1 - m.axis / m.w : m.axis / m.w;
    this.quadAt(u, x - ax * w, y - m.foot * px, w, h);
  }

  private drawBodyActor(p: Player) {
    const f = p.body!; if (!f.body) return;
    const [x, y, s] = this.spot(p.x, p.y, p.d), sheet = sheetOf(f.art), beast = TALL[f.art];
    f.size = (s * p.size * (beast ?? 1)) / sheet.height;
    const up = p.spec.pose === 'fly' ? 1e4 : 0; // so high that no shadow reaches the ground
    f.x = x; f.y = y + up + (up ? Math.sin(this.time * 2.6 + p.seed) * s * 0.05 : 0); f.lift = -up; f.face = p.face; f.alpha = p.alpha; f.dim = p.dim; f.dissolve = p.dissolve;
    f.leanTo = p.lean;
    const fog = this.fogOf(p.d); f.flash = [fog[0], fog[1], fog[2], fog[3]];
    const l = this.lightOn(p.x, p.y + 0.7, p.d), L = this.lk;
    const far = Math.hypot(l.dir[0], l.dir[1], 0.55), sun = l.key === L.key;
    this.look.ambient = L.amb.map((v, i) => v * 1.25 + l.key[i] * l.p * 0.12) as SceneLook['ambient'];
    this.look.key = l.key.map((v) => v * l.p * (sun ? 0.62 : 1)) as SceneLook['key']; this.look.keyAt = [l.dir[0] / far, l.dir[1] / far, 0.55 / far];
    this.look.bounce = L.fog.map((v) => v * 0.12) as SceneLook['bounce'];
    if (l.key !== L.key) { this.look.rim = [1.1 * l.p, 0.5 * l.p, 0.2 * l.p]; this.look.rimDir = [l.dir[0], Math.max(0.1, l.dir[1])]; } else { this.look.rim = L.rim; this.look.rimDir = L.rimDir; }
    this.drawFighter(f);
    this.toScene();
  }

  /** a thing rather than a person: a feather, a knife. Its size is its height, and `bow` turns it. */
  private drawProp(p: Player) { this.drawPlate({ id: p.spec.art.slice(6), x: p.x, y: p.y, d: p.d, h: p.size, dim: p.dim, alpha: p.alpha, blur: p.blur, flip: p.face < 0, turn: p.bow || p.lean ? p.bow + Math.sin(this.time * 1.9 + p.seed) * p.lean * 60 + 0.01 : 0 }); }

  private drawPlate(s: PlateSpec) {
    const pic = this.got.get(`plate-${s.id}`), gl = this.gl, L = this.lk; if (!pic) return;
    let x: number, y: number, h: number, d = s.d ?? 0;
    const asp = pic.w / pic.h;
    if (s.pin) { h = s.h * this.h; x = s.pin[0] * this.w - (this.view3.x - this.shot.cam.x) * this.U * 1.7; y = s.pin[1] * this.h + (this.view3.y - this.shot.cam.y) * this.U * 1.7; d = -1; const k = this.shot.cam.h / this.view3.h; x = this.w / 2 + (x - this.w / 2) * k ** 1.5; y = this.h / 2 + (y - this.h / 2) * k ** 1.5; h *= k ** 1.5; }
    else { const [px, py, u] = this.spot(s.x ?? 0, (s.y ?? 0) - (PLATE_LIFT[s.id] ?? 0) * s.h, d); h = s.h * u; x = px - (h * asp) / 2; y = py - h; }
    const w = h * asp;
    if (x > this.w || x + w < 0 || y > this.h || y + h < 0) return;
    if (!s.pin && ['lodge', 'cairn', 'logs', 'rocks'].includes(s.id)) this.blob(x + w / 2, y + h * 0.95, w * 0.52, h * 0.12, [0, 0, 0, 0.5]);
    const u = this.use('plate');
    this.bindTex(pic.tex, u.uTex);
    gl.uniform2f(u.uSize, pic.w, pic.h); gl.uniform1f(u.uFlip, s.flip ? -1 : 1); gl.uniform1f(u.uBlur, s.blur ?? (s.pin ? 0.55 : this.softOf(d))); gl.uniform1f(u.uTime, this.time); gl.uniform1f(u.uSeed, (s.x ?? s.h) * 7);
    gl.uniform1f(u.uSway, (s.sway ?? 0) * (this.calm ? 0 : 1)); gl.uniform1f(u.uAlpha, s.alpha ?? 1); gl.uniform1f(u.uDim, s.dim ?? (s.pin ? 0.25 : 1));
    gl.uniform3fv(u.uAmb, L.amb); gl.uniform3fv(u.uRim, L.rim); gl.uniform2fv(u.uRimDir, L.rimDir);
    const l = this.lightOn(s.x ?? 0, (s.y ?? 0) + s.h * 0.4, d); gl.uniform3fv(u.uKey, l.key); gl.uniform1f(u.uKeyP, l.p + this.bolt);
    gl.uniform4fv(u.uFog, s.pin ? [0, 0, 0, 0] : this.fogOf(d));
    if (s.turn) { const a = (s.turn * Math.PI) / 180, q = Math.hypot(w, h); gl.uniform4f(u.uTurn, Math.cos(a), Math.sin(a), q / h, q / h); this.quadAt(u, x + w / 2 - q / 2, y + h / 2 - q / 2, q, q); return; }
    gl.uniform4f(u.uTurn, 1, 0, 0, 0);
    this.quadAt(u, x, y, w, h);
  }

  /** the river: everything from the far edge down, or the piece of it in front of someone wading */
  private drawPool(far: number, p?: Player) {
    const gl = this.gl, L = this.lk, shore = this.spot(0, 0, far)[1], [x, y0, s] = p ? this.spot(p.x, 0, p.d) : [0, shore, 0], y = Math.min(y0, this.h);
    if (y >= this.h) return;
    const u = this.use('pool');
    gl.uniform1f(u.uTime, this.calm ? 2 : this.time); gl.uniform1f(u.uTop, y / this.h); gl.uniform1f(u.uHz, this.hz); gl.uniform1f(u.uStrip, p ? 1 : 0); gl.uniform1f(u.uShore, shore / this.h);
    const m = L.mist, t = L.tone, lit = 1 + this.bolt; gl.uniform3f(u.uSky, m[0] * 0.8 * lit, m[1] * 0.8 * lit, m[2] * 0.8 * lit); gl.uniform3f(u.uDeep, t[0] * 0.06, t[1] * 0.085, t[2] * 0.11); gl.uniform3fv(u.uSun, L.sun);
    const near = p ?? [...this.cast.values()].filter((q) => q.y < -0.1).sort((a, b) => a.d - b.d)[0];
    if (near) { const [rx, ry, rs] = p ? [x, y0, s] : this.spot(near.x, 0, near.d); gl.uniform3f(u.uRing, rx / this.w, ry / this.h, (rs * 0.5) / this.h); } else gl.uniform3f(u.uRing, 0, 0, 0);
    if (p) { const w = s * p.size * 1.5; gl.enable(gl.SCISSOR_TEST); const k = this.res; gl.scissor(Math.max(0, (x - w / 2) * k), 0, w * k, this.scene!.h); }
    this.quadAt(u, 0, y, this.w, this.h - y);
    gl.disable(gl.SCISSOR_TEST);
  }

  private drawFire(f: NonNullable<Shot['fire']>[number]) {
    const gl = this.gl, d = f.d ?? 0, [x, y, s] = this.spot(f.x, f.y ?? 0, d), h = s * f.s;
    if (!f.bare) this.drawPlate({ id: 'logs', x: f.x, y: f.y ?? 0, d, h: f.s * 0.36 });
    this.blob(x, y - h * 0.35, h * 1.9, h * 1.5, [1, 0.42, 0.12, 0.2 * this.flick]);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); // tongues that cross do not burn out to white
    const u = this.use('flame');
    for (const [k, o, seed] of [[1, 0, 0], [0.72, -0.17, 7], [0.62, 0.19, 13]]) {
      gl.uniform1f(u.uTime, this.calm ? 2 : this.time); gl.uniform1f(u.uSeed, seed); gl.uniform1f(u.uAlpha, 0.86);
      this.quadAt(u, x + o * h - h * k * 0.5, y - h * k * 1.12 - h * 0.08, h * k, h * k * 1.2);
    }
    this.over();
    if (!this.calm && Math.random() < 0.3) { const q = h / 26, R = Math.random; this.particles.add({ x: x + (R() - 0.5) * h * 0.5, y: y - h * (0.3 + R() * 0.6), vx: (R() - 0.4) * q * 6, vy: -q * (12 + R() * 18), size: q * (0.2 + R() * 0.4), kind: K.glow, life: 1.4 + R() * 2.2, color: [1, 0.5, 0.15], sway: q * 8 }); }
  }

  protected override draw() { this.compose(null); }

  private compose(to: Target | null) {
    const gl = this.gl, L = this.lk, S = this.scene!, c = this.view3, save = { ...c };
    // held by someone who breathes
    if (!this.calm) { const t = this.time, k = (this.shot.hand ?? 0.7) * c.h; c.x += (Math.sin(t * 0.47) + Math.sin(t * 1.13) * 0.4) * 0.0055 * k + this.sx / this.h * c.h; c.y += (Math.sin(t * 0.61 + 1) + Math.sin(t * 1.37) * 0.35) * 0.0042 * k + (this.cam.shake ** 2) * Math.cos(t * 83) * 0.018 * c.h; }
    this.frameUp();
    // sparks were thrown in the picture; keep them with the ground as the camera moves on
    const [ox, oy, os] = this.spot(0, 0);
    if (this.old && !to) { const [px, py, ps] = this.old, k = os / ps; for (const q of this.particles.live) { q.x = ox + (q.x - px) * k; q.y = oy + (q.y - py) * k; } }
    this.old = [ox, oy, os];
    this.gatherLights();
    this.toScene();
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.shot.clip) this.drawFootage(this.shot.clip); else this.drawSet();
    type Item = { d: number; run: () => void };
    const items: Item[] = [];
    for (const p of this.cast.values()) items.push({ d: p.d, run: () => (p.body ? this.drawBodyActor(p) : p.spec.art.startsWith('plate-') ? this.drawProp(p) : this.drawRig(p)) });
    for (const p of this.shot.plates ?? []) if (!p.pin) items.push({ d: p.d ?? 0, run: () => this.drawPlate(p) });
    for (const f of this.shot.fire ?? []) items.push({ d: (f.d ?? 0) - 0.01, run: () => this.drawFire(f) });
    const far = this.shot.pool;
    if (far !== undefined) { items.push({ d: far, run: () => this.drawPool(far) }); for (const p of this.cast.values()) if (p.y < -0.02) items.push({ d: p.d - 0.005, run: () => this.drawPool(far, p) }); }
    items.sort((a, b) => b.d - a.d).forEach((i) => i.run());
    this.drawParticles(false);
    this.drawParticles(true);
    if (!this.shot.clip && (this.shot.rain || this.shot.snow)) { const u = this.use('weather'); gl.uniform1f(u.uTime, this.calm ? 1 : this.time); gl.uniform1f(u.uRain, this.shot.rain ?? 0); gl.uniform1f(u.uSnow, this.shot.snow ?? 0); gl.uniform3f(u.uColor, L.rim[0] * 0.6 + 0.3, L.rim[1] * 0.6 + 0.3, L.rim[2] * 0.5 + 0.4); this.quadAt(u, 0, 0, this.w, this.h); }
    for (const p of this.shot.plates ?? []) if (p.pin) this.drawPlate(p);
    Object.assign(c, save);

    gl.disable(gl.BLEND);
    const glow = this.bloom(0.86);
    this.pass('film', to, S.tex, (u) => {
      this.bindTex(glow, u.uBloom, 1);
      const mixing = this.prevMix > 0.001 && this.prev && to !== this.prev;
      this.bindTex(mixing ? this.prev!.tex : glow, u.uPrev, 2);
      gl.uniform1f(u.uPrevMix, mixing ? smooth(0, 1, this.prevMix) : 0);
      gl.uniform1f(u.uMemory, this.shot.memory ?? 0); gl.uniform1f(u.uDesat, this.desat); gl.uniform1f(u.uVignette, L.vignette); gl.uniform1f(u.uTime, this.calm ? 0 : this.time); gl.uniform1f(u.uPunch, this.cam.punch); gl.uniform1f(u.uGrain, 0.026); gl.uniform1f(u.uStreak, 0.085);
      gl.uniform4f(u.uFlash, ...this.flash.c, this.flash.a); gl.uniform4f(u.uFade, ...this.fade.c, this.fade.a); gl.uniform3fv(u.uLift, L.lift); gl.uniform3fv(u.uGain, L.gain); gl.uniform2f(u.uStage, this.w, this.h);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND);
  }

  /** Stop filming but keep the camera: nothing is drawn until the next scene asks for it. */
  park() { this.parked = true; this.settle(); this.projector.clear(); if (this.reel) { this.gl.deleteTexture(this.reel.tex); this.reel = null; } this.cast.clear(); this.fighters.clear(); for (const t of new Set([...this.got.values()].map((v) => v.tex))) this.gl.deleteTexture(t); this.got.clear(); this.pics.clear(); for (const b of this.bodies.values()) void b.then((v) => { this.gl.deleteTexture(v.tex); this.gl.deleteBuffer(v.verts); }); this.bodies.clear(); this.fade.a = 1; this.speaking(null); }
  unpark() { this.parked = false; this.fade = { c: [0, 0, 0], a: 1 }; }
}
