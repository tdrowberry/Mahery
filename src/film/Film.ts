import { ease, Stage } from '../stage/Stage';
import { dropTarget, imageTexture, loadBitmap, program, target, type Target } from '../stage/gl';
import { K } from '../stage/particles';
import { FULL_VS, QUAD_VS } from '../stage/shaders';
import { clipOf, posterUrl, Projector } from './footage';
import { LOOKS, PLACES, type Look, type Place, type PlaceId } from './looks';
import { bend, blink, chatter, gesture, type Rig, meshesOf, gaitOf, freshen, orderOf, poseAt, PUPPET_FS, PUPPET_VS, rigOf, tallOf, type Actor, type Key, type Now } from './puppets';
import { manFeet, STILL, type Gait, type Man } from './limbs';
import { Fighter, loadBody, loadMore, sheetId, type Body } from '../stage/fighter';

import { SCENES, type SceneLook } from '../stage/scenes';
import type { ArtId } from '../data/types';
import { FILM_POST_FS, FOOTAGE_FS } from './shaders';
import { bob, gridOf, level, marchAt, marchGait, marchPics, MAN, ridge, wingAt, type Walker } from './march';
import type { Act, Cam, RGB, Shot } from './types';

// The film camera. It shares the battle stage's clock, sparks and bloom, and looks at the drawn film
// through a lens that can move about inside the picture. Everything is graded, and joined to the next
// shot, on the way to the screen.

interface Pic { tex: WebGLTexture; w: number; h: number }
type Tween = { t: number; ms: number; e: (k: number) => number; fn: (k: number) => void };
const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const isBeast = (id: string) => /^(bear|moose|boar|elk|platypus|mountainLion|bobcat|buffalo|wolf|eagle|falcon)$/.test(id);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clipsOf = (shots: Shot[]) => shots.map((s) => s.clip);
/** every still picture a shot needs: its first frame, whoever stands in front of it, and the country behind it */
const picsOf = (shots: Shot[]) => shots.flatMap((s) => [s.clip, ...(s.march ? marchPics() : []), ...(s.fore ? [`cast:fore-${s.fore.what}-f`] : []), ...(s.cast ?? []).filter((a) => !a.moves).map((a) => `cast:${a.who}-${rigView(a)}`)]);
const rigView = (a: Actor) => (a.view && a.view !== 'f' && rigOf(a.who, a.view) !== rigOf(a.who, 'f') ? a.view : 'f');
/** whoever is drawn from the sheets of the fights stands in the same light as the rest of the picture */
const lightOf = (P: Place): SceneLook => { const by = (c: RGB, k: number) => c.map((v) => v * k) as RGB; return { ...SCENES[1], ambient: by(P.light, 1.12), key: by(P.light, 0.26), keyAt: [P.side * 0.5, 0.6, 0.6], bounce: [0, 0, 0], rim: by(P.rim, 1.1), rimBack: [0, 0, 0] }; };
/** those who are drawn grey have a colour of their own, close to and far away */
const SKIN: Record<string, [number, number, number, number]> = Object.fromEntries((['sessik', 'enemy-snake'] as const).map((id) => [id, [0.84, 1.08, 0.82, 0.42]]).concat((['vethra', 'enemy-spider'] as const).map((id) => [id, [0.98, 0.92, 1.12, 0.36]]) as never, [['oldChief', [1.0, 0.95, 0.88, 0.2]]] as never));
const LIGHT = Object.fromEntries(Object.entries(PLACES).map(([id, P]) => [id, lightOf(P)])) as Record<PlaceId, SceneLook>;

export class Film extends Stage {
  private shot: Shot | null = null;
  private lk: Look = LOOKS.film;
  private lens: Cam = { x: 0.5, y: 0.5, h: 1 };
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
  /** where the whole picture lies behind the part of it that shows: left, top, width, height */
  private frameMap = [0, 0, 1, 1];
  /** how far down the screen the film reaches, as a share of it */
  private low = 1;
  private old: [number, number, number] | null = null;
  private projector = new Projector();
  /** who is speaking (see Beat.who): his is the mouth that moves */
  voice: string | null = null;
  /** whoever this line belongs to, also when it is only thought: an upright phone shows that one */
  about: string | null = null;
  private aim: { shot: Shot; x: number } | null = null;
  private castAge = 0;
  /** where everyone was when the camera last moved over to a new framing, so that they go on from there */
  private before = new Map<string, Now>();
  private asked = new Map<string, Key[]>();
  private doubles = new Map<string, Fighter>();
  private skin: { vao: WebGLVertexArrayObject; at: WebGLBuffer; src: WebGLBuffer; index: WebGLBuffer } | null = null;
  /** the frame of film now on the screen, and which one it is */
  private reel: (Pic & { id: string; at: number }) | null = null;

  constructor(canvas: HTMLCanvasElement) { super(canvas); this.filmSetup(); }

  private filmSetup() {
    const gl = this.gl;
    Object.assign(this.prog, { footage: program(gl, QUAD_VS, FOOTAGE_FS), film: program(gl, FULL_VS, FILM_POST_FS), puppet: program(gl, PUPPET_VS, PUPPET_FS) });
    this.skin = { vao: gl.createVertexArray()!, at: gl.createBuffer()!, src: gl.createBuffer()!, index: gl.createBuffer()! };
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  protected override rebuild() {
    this.forget(); this.prev = null; this.reel = null; this.doubles.clear(); this.pics.clear(); this.got.clear();
    this.setup(); this.filmSetup(); this.resize();
    if (this.shot) void this.load(picsOf([this.shot])).catch(() => { /* the film itself will do */ });
  }

  // the lens does the placing, so the stage's own camera stays out of it
  protected override get zoom() { return 1; }
  protected override get cx() { return this.w / 2; }
  protected override get cy() { return this.h / 2; }

  // ---------- pictures ----------

  /** the first frame of a clip, which stands in until the film itself is running */
  private pic(id: string): Promise<Pic> {
    let p = this.pics.get(id);
    if (!p) {
      p = loadBitmap(posterUrl(id), 1).then((img) => { const t = { tex: imageTexture(this.gl, img, true), w: img.width, h: img.height }; img.close(); return t; });
      this.pics.set(id, p);
      p.then((t) => this.got.set(id, t), () => this.pics.delete(id));
    }
    return p;
  }
  /** the ones that have arrived: after a cut they are there in the very first frame, without waiting for a promise */
  private here = new WeakMap<Promise<Body>, Body>();
  override body(art: ArtId) {
    const id: string = sheetId(art); let p = this.bodies.get(id);
    if (!p) { const q = loadBody(this.gl, art, this.shrink); p = q; this.bodies.set(id, p); q.then((b) => { this.here.set(q, b); b.soon = loadMore(this.gl, art, this.shrink).then((m) => { b.more = m; if (this.bodies.get(id) !== q) this.drop(b); }).catch(() => undefined); }, () => undefined); p.catch(() => this.bodies.delete(id)); }
    return p;
  }
  private async load(ids: string[]) { await Promise.all([...new Set(ids)].map((id) => this.pic(id))); }
  /** Fetch every first frame, and the first pieces of film; the rest of the film comes in while those play. */
  async loadShots(shots: Shot[]) {
    const clips = clipsOf(shots);
    this.projector.still = !!this.calm;
    this.projector.schedule(clips);
    const moving = clips.filter((c) => !clipOf(c)?.still), opening = this.calm ? [] : moving.slice(0, 2).map((c) => this.projector.fetch(c).catch(() => ''));
    await Promise.all([this.load(picsOf(shots)), ...opening, ...shots.flatMap((s) => (s.cast ?? []).filter((a) => a.moves).map((a) => this.body(a.who as ArtId).catch(() => null)))]);
    if (!this.calm) void (async () => { for (const c of moving.slice(2)) await this.projector.fetch(c).catch(() => ''); })();
  }
  /** the breaths, runs and in-between drawings of somebody who is not needed any more */
  private drop(b: Body) { if (b.more) { this.gl.deleteTexture(b.more.tex); this.gl.deleteBuffer(b.more.verts); b.more = undefined; } }
  /** Let go of pictures that these shots do not need: phones have little memory to spare. */
  keepOnly(shots: Shot[]) {
    const all = this.shot ? [...shots, this.shot] : shots, keep = new Set(picsOf(all));
    this.projector.keepOnly(new Set(clipsOf(all)));
    const bodies = new Set(all.flatMap((s) => (s.cast ?? []).filter((a) => a.moves).map((a): string => sheetId(a.who as ArtId))));
    for (const [id, p] of [...this.bodies]) if (!bodies.has(id)) { this.bodies.delete(id); void p.then((b) => { this.gl.deleteTexture(b.tex); this.gl.deleteBuffer(b.verts); this.drop(b); }, () => { /* it never came */ }); }
    for (const [id, t] of [...this.got]) if (!keep.has(id)) { this.gl.deleteTexture(t.tex); this.got.delete(id); this.pics.delete(id); }
  }

  // ---------- the lens ----------

  /** where a picture of this shape lies when the lens looks at x, y and sees h of its height */
  private lay(x: number, y: number, h: number, asp: number, tall: number): number[] {
    const { w } = this, H = Math.max(tall, w / asp) / Math.max(0.05, h), W = H * asp;
    return [clamp(w / 2 - x * W, w - W, 0), clamp(tall / 2 - y * H, tall - H, 0), W, H];
  }
  /** An upright phone sees a third of the picture. Who is it about? Whoever speaks; or everybody, if they stand close enough together; or else the largest of them. */
  private whom(shot: Shot, seen: number): number | null {
    const all = (shot.cast ?? []).filter((a) => !/^(fore-|food$|purse$)/.test(a.who) && (a.soft ?? 0) < 0.45 && !a.only).map((a) => ({ a, now: this.nowOf(a) })).filter((c) => c.now.alpha > 0.4);
    if (!all.length) return null;
    const beast = isBeast, his = all.find(({ a }) => a.who === this.about || (this.about === 'mate' && beast(a.who)));
    if (his) return his.now.x;
    const xs = all.map((c) => c.now.x), lo = Math.min(...xs), hi = Math.max(...xs); if (hi - lo < seen * 0.55) return (lo + hi) / 2;
    const size = (c: (typeof all)[number]) => c.now.h * (c.a.who.startsWith('mahery') ? 1.4 : beast(c.a.who) ? 0.8 : 1);
    return all.reduce((m, c) => (size(c) > size(m) ? c : m)).now.x;
  }
  private frameUp() {
    const film = this.shot && clipOf(this.shot.clip); if (!film) return;
    // behind a menu on an upright phone it keeps to the top, and the words have the dark underneath
    const v = this.lens, { w, h } = this, tall = this.shot!.full ? h : Math.min(h, w * 1.2), asp = film.w / film.h, at = this.shot!.at ?? film.at;
    this.low = tall / h;
    // a picture cut down to a phone's shape is cut around whoever it is about
    const k = clamp((1.7 - w / tall) / 0.5, 0, 1), who = k > 0 && !this.shot!.at ? this.whom(this.shot!, (w / tall / asp) * v.h) : null;
    if (who === null) this.aim = null; else if (this.aim?.shot !== this.shot) this.aim = { shot: this.shot!, x: who }; else this.aim.x += (who - this.aim.x) * 0.06;
    const x = mix(v.x, this.aim ? this.aim.x : at[0] + (this.shot!.at ? 0 : (v.x - 0.5) * 0.35), k);
    // an animal on all fours is wider than a phone: step back from it as far as the picture goes
    const one = k > 0 ? (this.shot!.cast ?? []).filter((a) => a.moves && !a.face) : [], wide = one.length === 1 && isBeast(one[0].who) && one[0].h > 0.5 ? clamp((this.nowOf(one[0]).h * 1.6) / (w / tall), v.h, 1) : v.h;
    this.frameMap = this.lay(x, mix(v.y, 0.5, wide > v.h ? (wide - v.h) / Math.max(0.01, 1 - v.h) : 0), mix(v.h, wide, k), asp, tall);
  }
  /** a place in the picture, on the screen, and how large things are there */
  private spot(x: number, y: number): [number, number, number] { const [mx, my, W, H] = this.frameMap; return [mx + x * W, my + y * H, H * 0.5]; }

  // ---------- shots ----------

  /** the cuts that are still to come inside this line */
  private cuts: { at: number; shot: Shot }[] = [];
  private lineAge = 0;
  cutTo(list: [number, Shot][]) { this.lineAge = 0; this.cuts = list.map(([at, shot]) => ({ at, shot })); }
  /** Cut, or dissolve, to a new shot. Its first frame must already be loaded. */
  show(shot: Shot) {
    if (shot.via === 'glide' && this.shot?.clip === shot.clip && !this.calm) { this.recast(shot, true); this.shot = shot; this.lk = LOOKS[shot.look]; this.dolly(shot.to, shot.viaMs ?? 1400, 'inOut'); return; }
    this.recast(shot, false);
    const via = shot.via === 'glide' ? 'dissolve' : shot.via ?? 'cut', ms = shot.viaMs ?? (via === 'dissolve' ? 900 : 700);
    if (via === 'dissolve' && this.scene && this.got.size && !this.calm) {
      if (!this.prev || this.prev.w !== this.canvas.width || this.prev.h !== this.canvas.height) { dropTarget(this.gl, this.prev); this.prev = target(this.gl, this.canvas.width, this.canvas.height); }
      this.compose(this.prev);
      this.prevMix = 1; this.prevRate = 1000 / ms;
    } else this.prevMix = 0;
    if (via === 'black' || via === 'white') { this.fade = { c: via === 'black' ? [0, 0, 0] : [1, 1, 1], a: 1 }; } else if (via === 'cut') this.fade.a = 0;
    this.shot = shot; this.lk = LOOKS[shot.look];
    this.projector.run(shot.clip);
    this.moves = []; this.queued = []; this.shotAge = 0; this.old = null;
    if (this.fade.a > 0) { const from = this.fade.a; this.fadeTo(0, ms, this.fade.c, from); }
    this.particles.live.length = 0;
    this.desat = this.desatTo = shot.desat ?? 0;
    this.lens = { ...shot.cam };
    this.camMove = null;
    if (!this.calm) this.dolly(shot.to, shot.ms, shot.ease);
    this.frameUp();
  }
  private recast(shot: Shot, on: boolean) {
    this.before.clear();
    if (on) for (const a of this.shot?.cast ?? []) this.before.set(a.who, this.nowOf(a));
    this.asked.clear(); this.castAge = 0;
    if (!on) this.doubles.clear();
    for (const a of shot.cast ?? []) if (a.moves && !this.doubles.has(a.who)) {
      const f = new Fighter(a.who, a.who as ArtId, 'player'); this.doubles.set(a.who, f); f.mood = 'down'; f.drawn = true;
      const at = (m: [string, number, number]) => f.anim(m[0]).at + m[1];
      f.a = f.b = at(a.moves[0]); f.t = 1; f.body = this.here.get(this.body(f.art)) ?? null; void this.attach(f).then(() => { if (a.moves!.length > 1) void f.run(a.moves!.slice(1).map((m) => ({ to: at(m), ms: m[2] }))); });
    }
  }
  /** what one of the cast is doing at this moment */
  private nowOf(a: Actor): Now {
    const more = this.asked.get(a.who), now = poseAt(more ? { ...a, keys: [...(a.keys ?? []), ...more] } : a, this.calm ? 1e6 : this.castAge), was = this.before.get(a.who);
    if (was && this.castAge < 900) { const k = smooth(0, 900, this.castAge); for (const n of Object.keys(now) as (keyof Now)[]) { const v = now[n], w = was[n]; if (typeof v === 'number') (now[n] as number) = mix(w as number, v, k); else (now[n] as number[]) = v.map((q, i) => mix((w as number[])[i], q, k)); } }
    return now;
  }
  private dolly(b: Cam, ms: number, e: Shot['ease']) {
    const a = { ...this.lens };
    // sizes change by ratio, so that a push feels even all the way in
    this.camMove = { t: 0, ms: Math.max(1, ms), e: e === 'inOut' ? ease.inOut : e === 'in' ? (k) => k * k : (k) => 1 - (1 - k) ** 2, fn: (k) => { this.lens = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), h: a.h * (b.h / a.h) ** k }; } };
  }

  // ---------- what happens in a shot ----------

  private fadeTo(a: number, ms: number, c: RGB = this.fade.c, from = this.fade.a) { this.fade.c = c; this.moves.push({ t: 0, ms: Math.max(1, ms), e: ease.linear, fn: (k) => { this.fade.a = mix(from, a, k); } }); }

  /** Finish whatever is still going on: the next beat may not wait for it. */
  settle() {
    this.cuts = [];
    for (const q of this.queued) q.run();
    this.queued = [];
    for (const m of this.moves) m.fn(1);
    this.moves = [];
  }
  act(list: Act[], cue: (name: string, v: number) => void) {
    for (const a of list) { const run = () => this.perform(a, cue); if (a.at) this.queued.push({ at: this.shotAge + a.at, run }); else run(); }
  }
  private perform(a: Act, cue: (name: string, v: number) => void) {
    switch (a.do) {
      case 'flash': this.flashScreen(a.color ?? [1, 1, 1], a.v); if (!a.color) this.bolt = a.v; break;
      case 'fade': this.fadeTo(a.v, a.ms, a.color); break;
      case 'cue': cue(a.cue, a.v ?? 1); break;
      case 'pose': { const l = this.asked.get(a.who) ?? []; l.push({ ...a.key, at: this.castAge + (a.key.at ?? 0) }); this.asked.set(a.who, l); break; }
      case 'dust': { const [x, y, s] = this.spot(a.x, a.y); this.cloud(a, x, y, s * 2); break; }
      case 'puff': { // out of the mouth, wherever the head is just now
        const who = this.shot?.cast?.find((c) => c.face && !c.moves && (a.who ? c.who === a.who : isBeast(c.who))), rig = who && rigOf(who.who, rigView(who)), m = rig?.mouth; if (!who || !rig || !m || this.calm) break;
        const now = this.nowOf(who), flip = who.look && rig.face && who.look !== rig.face ? -1 : 1, ex = rig.eyes.reduce((s, e) => s + e[0], 0) / rig.eyes.length, ey = rig.eyes.reduce((s, e) => s + e[1], 0) / rig.eyes.length, size = now.h / rig.head, [, , mw, mh] = this.frameMap, k = Math.min(20, now.head) * (Math.PI / 180) * 0.8, dx = (Number(m[2]) - ex) * flip, dy = Number(m[3]) - ey, d = who.look ?? 1;
        const [x, y, s] = this.spot(now.x + ((dx * Math.cos(k) - dy * Math.sin(k) * d) * size * mh) / mw + d * 0.01, now.y + (dy * Math.cos(k) + dx * Math.sin(k) * d) * size); this.cloud({ ...a, dir: d }, x, y, s * 2); break; }
      case 'light': { const [x, y, s] = this.spot(a.x, a.y); this.fx.u = s / 30; this.fx.rise(x, y, s, a.color ?? [1, 0.8, 0.5], a.n ?? 12); break; }
    }
  }

  /** a cloud, as the pen draws it. It is thrown out fast, slows at once, and hangs there until it wears away. */
  private cloud(a: Extract<Act, { do: 'dust' | 'puff' }> & { dir?: 1 | -1 }, x: number, y: number, H: number) {
    const P = PLACES[this.shot?.lit ?? 'gulch'], R = Math.random, s = (a.s ?? (a.do === 'dust' ? 0.1 : 0.03)) * H, p = this.particles; if (this.calm) return;
    if (a.do === 'puff') { const d = a.dir ?? 1; for (let i = 0; i < 3; i++) p.add({ x: x + d * i * s * 0.5, y: y + i * s * 0.1, vx: d * s * (3.2 - i * 0.7), vy: s * (0.7 - R() * 0.5), size: s * (0.5 + 0.2 * i), grow: s * 0.8, drag: 2.4, kind: K.cloud, life: 0.95 + 0.15 * i, delay: i * 0.05, color: [0.93, 0.93, 0.95], alpha: 0.5, add: false, fadeIn: 0.1, rot: R() * 0.6 }); return; }
const c = (a.color ?? P.haze.map((v, i) => Math.min(1, (v * 0.25 + 0.62) * P.light[i]))) as RGB, n = a.n ?? 1;
    for (let i = 0; i < n * 4; i++) { const k = [-1, 1, -0.45, 0.5][i % 4], far = Math.abs(k); p.add({ x: x + k * s * 0.9, y: y - s * 0.25, vx: k * s * (4.5 + R()), vy: -s * (0.35 + (1 - far) * 1.3), gravity: s * 0.35, size: s * (far > 0.9 ? 0.75 : 1.05) * (0.85 + R() * 0.3), stretch: 1.35, grow: s * 0.55, drag: 3.6, kind: K.cloud, life: (far > 0.9 ? 0.95 : 0.7) + R() * 0.25, delay: far > 0.9 ? 0 : 0.03, color: c, alpha: 0.96, add: false, rot: R() * 0.3 }); }
  }

  // ---------- time ----------

  protected override loop = (now: number) => { if (this.dead) return; this.raf = requestAnimationFrame(this.loop); if (!this.parked) { this.keepUp(now); this.frame(now); } };
  override frame(now: number, force?: number) { if (!this.parked) super.frame(now, force); }

  protected override step(ms: number) {
    super.step(ms);
    const dt = ms / 1000;
    this.shotAge += ms; this.castAge += ms; this.lineAge += ms;
    while (this.cuts.length && this.lineAge >= this.cuts[0].at) { // what was still to happen happens all the same, over the new picture
      const wait = this.queued.map((q) => ({ ...q, at: q.at - this.shotAge })); this.show(this.cuts.shift()!.shot); this.queued = wait;
    }
    for (const f of this.doubles.values()) f.step(dt, this.time);
    if (this.queued.length) { const due = this.queued.filter((q) => q.at <= this.shotAge); if (due.length) { this.queued = this.queued.filter((q) => q.at > this.shotAge); due.forEach((q) => q.run()); } }
    const run = (m: Tween) => { m.t += ms; const k = Math.min(1, m.t / m.ms); m.fn(m.e(k)); return k < 1; };
    if (this.moves.length) { const now = this.moves; this.moves = []; const left = now.filter(run); this.moves = [...left, ...this.moves]; }
    if (this.camMove && !run(this.camMove)) this.camMove = null;
    if (this.prevMix > 0) this.prevMix = Math.max(0, this.prevMix - dt * this.prevRate);
    this.bolt *= Math.exp(-dt * 5);
  }
  protected override showSigns() { /* nobody is wounded in a story */ }

  protected override air(dt: number) {
    const kind = this.lk.air;
    if (this.calm || kind === 'none' || this.w < 2) return;
    this.airClock += dt;
    if (this.airClock < { embers: 0.1, feathers: 0.6, drift: 0.2, snow: 0.035 }[kind]) return;
    this.airClock = 0;
    const { w, h, particles: p } = this, u = h / 60, R = Math.random, x = R() * w, near = R() < 0.12 ? 3.4 : 1;
    if (kind === 'embers') p.add({ x, y: h * (0.6 + R() * 0.45), vx: u * (R() * 4 - 1), vy: -u * (3 + R() * 7), size: u * (0.12 + R() * 0.24) * near, kind: K.glow, life: 4, color: [1, 0.45, 0.12], alpha: 0.85 / near, sway: u * 4, fadeIn: 0.12 });
    else if (kind === 'feathers') p.add({ x, y: -u * 2, vx: -u * 2 * R(), vy: u * (3 + R() * 3), size: u * (0.7 + R() * 0.8) * near, stretch: 1.6, spin: R() * 2 - 1, rot: R() * 6, kind: K.feather, life: 14, color: [0.05, 0.05, 0.1], alpha: 0.9, sway: u * 6, add: false, fadeIn: 0.05 });
    else if (kind === 'snow') p.add({ x: x * 1.4 - w * 0.4, y: -u, vx: u * (5 + R() * 6), vy: u * (7 + R() * 8), size: u * (0.14 + R() * 0.2) * near, kind: K.glow, life: 9, color: [0.92, 0.96, 1], alpha: 0.8 / near, sway: u * 3, add: false, fadeIn: 0.02 });
    else p.add({ x, y: h * R(), vx: u * (0.4 + R()), vy: u * R() * 0.5, size: u * (0.16 + R() * 0.3) * near, kind: K.glow, life: 7, color: [0.8, 0.86, 0.84], alpha: 0.3 / near, sway: u * 2, fadeIn: 0.3 });
  }

  // ---------- drawing ----------

  /** the running piece of film, or its first frame until it runs */
  private frameOf(id: string): Pic | undefined {
    const gl = this.gl, v = this.projector.running === id ? this.projector.frame : null;
    if (v && !(this.reel?.id === id && this.reel.at === v.currentTime && this.reel.w === v.videoWidth)) {
      const tex = this.reel?.tex ?? gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, v);
      for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, q);
      this.reel = { tex, id, at: v.currentTime, w: v.videoWidth, h: v.videoHeight };
    }
    return this.reel?.id === id ? this.reel : this.got.get(id);
  }
  private drawFootage(shot: Shot) {
    const pic = this.frameOf(shot.clip), v = this.lens, d = shot.depth ?? 1, c = clipOf(shot.clip);
    if (pic) this.drawPicture(pic, d < 1 && c ? this.lay(mix(0.5, v.x, 0.35 + d * 0.65), mix(0.5, v.y, 0.35 + d * 0.65), 1 - (1 - v.h) * d, c.w / c.h, this.low * this.h) : this.frameMap, shot.flip, shot.blur);
  }

  /** the actors, furthest away first */
  private drawCast(shot: Shot) {
    for (const [i, a] of (shot.cast ?? []).entries()) {
      const now = this.nowOf(a); if (now.alpha < 0.01) continue;
      if (a.moves) this.drawDouble(a, now, shot); else this.drawPuppet(a, now, shot, i);
      // feet sink into snow, and into long grass
      if (!a.face && (shot.lit === 'ice' || shot.lit === 'icenight')) { const [mx, my, mw, mh] = this.frameMap, r = now.h * mh * 0.2, c: RGB = shot.lit === 'ice' ? [0.86, 0.9, 0.95] : [0.42, 0.55, 0.85]; this.blob(mx + now.x * mw, my + (now.y + 0.012) * mh, r, r * 0.13, [...c, 0.95 * now.alpha]); this.blob(mx + now.x * mw - r * 0.3, my + (now.y + 0.004) * mh, r * 0.6, r * 0.1, [...c, 0.8 * now.alpha]); }
    }
  }
  /** What stands between them and us. It is placed on the screen, and moves further than they do when the camera moves, because it is nearer. */
  private drawFore(shot: Shot) {
    const f = shot.fore; if (!f || this.w < this.low * this.h * 1.35) return; // a phone has no room for it beside a face
    const map = this.frameMap, v = this.lens, from = shot.cam, tall = this.low * this.h, near = Math.max(1, (from.h / v.h) ** 1.7), h = ({ grass: 0.62, reeds: 0.82, bare: 1.12, boughs: 0.8, rocks: 0.6, lodge: 1.12, drift: 0.5 })[f.what] * near;
    const wide = (h * tall) / this.w, drift = (v.x - from.x) * (this.w > tall ? 1.5 : 0.8), top = f.what === 'boughs', full = h >= 1;
    const x = f.side < 0 ? wide * 0.5 - 0.02 - (near - 1) * 0.3 - Math.max(0, drift) : 1 - wide * 0.5 + 0.02 + (near - 1) * 0.3 + Math.max(0, -drift), y = top ? h * 0.5 - 0.03 - Math.max(0, v.y - from.y) : full ? 0.5 : 1 - h * 0.5 + 0.03 + Math.max(0, from.y - v.y) * 1.4;
    this.frameMap = [0, 0, this.w, tall]; const snow = f.what === 'drift', a: Actor = { who: `fore-${f.what}`, view: 'f', x, y, h, face: true, look: f.side < 0 ? 1 : -1, soft: 0.5, dark: snow ? 0.12 : 0.62, roll: this.calm ? 0 : Math.sin(this.time * 0.8) * (snow || f.what === 'rocks' || f.what === 'lodge' ? 0 : 0.9) };
    this.drawPuppet(a, poseAt(a, 0), shot, 40); this.frameMap = map;
  }
  /** where a runner was in the picture before this one */
  private ran = new WeakMap<Fighter, number>();
  private drawDouble(a: Actor, now: Now, shot: Shot) {
    const f = this.doubles.get(a.who); if (!f?.body) return;
    const [mx, my, mw, mh] = this.frameMap, look = this.look, P = PLACES[shot.lit ?? 'gulch'], n = LIGHT[shot.lit ?? 'gulch'];
    if (a.runs && f.runs) { const was = this.ran.get(f) ?? now.x, goes = Math.abs(now.x - was) > 1e-5; this.ran.set(f, now.x); if (goes && !f.running) f.startRun(); else if (!goes && f.running) void f.rest(); }
    f.x = mx + now.x * mw; f.y = my + now.y * mh; f.size = (now.h * mh) / f.sheet.height; f.face = a.look ?? 1; f.alpha = now.alpha; f.vx = f.vy = 0; f.dim = this.flicker(shot) * (1 + this.bolt * 0.9) * (1 - now.dark * 0.9); f.tint = a.tint ?? SKIN[a.who] ?? [1, 1, 1, (1 - P.sat) * 0.9];
    if ((a.shadow ?? 1) > 0) { const s = (a.shadow ?? 1) * 0.5 * now.alpha, half = ((f.sheet.front + f.sheet.back) / 2) * f.size; this.blob(f.x, f.y - f.height * 0.01, half * 1.25, half * 0.2, [0, 0, 0, s]); this.blob(f.x, f.y - f.height * 0.012, half * 0.85, half * 0.1, [0, 0, 0, s]); }
    this.look = n; this.drawFighter(f); this.look = look;
    this.toScene(); this.over();
  }
  /** Everybody who is on the hill just now, on their own feet. */
  private drawMarch(shot: Shot) {
    const [, , mw, mh] = this.frameMap, t = this.calm ? 0 : this.castAge;
    for (const { w, x, steps, key } of marchAt(t, mw / mh)) {
      const a = w.actor, y = ridge(x); if (w.bird) { this.drawWings(w, x, y, key, shot); continue; }
      const rig = rigOf(a.who, a.view!)!, size = (a.h * mh) / tallOf(rig);
      this.drawPuppet(a, { ...poseAt(a, 0), x, y: y + 0.004 }, shot, key, { pic: w.pic, gait: this.calm ? STILL : marchGait(w, x, steps, rig, size, mw, mh) });
    }
  }
  private wings = new Map<string, ReturnType<typeof gridOf>>();
  /** a bird of the line: the far wing, the body, and the wing on our side */
  private drawWings({ bird: b, pic: id }: Walker, x: number, y: number, key: number, shot: Shot) {
    const pic = this.got.get(id), S = this.skin; if (!b || !pic || !S) return;
    const gl = this.gl, P = PLACES[shot.lit ?? 'gulch'], [mx, my, mw, mh] = this.frameMap, man = mh * MAN, size = (b.size * man) / b.h, t = this.calm ? 0.2 : this.time + key;
    let grid = this.wings.get(id); if (!grid) this.wings.set(id, grid = gridOf(b.w, b.h, 24));
    const u = this.use('puppet'); this.over(); this.tex(pic.tex, u.uTex);
    // its breast is where a neck would be, and it rides a little on every beat
    gl.uniform4f(u.uPlace, mx + x * mw - b.root[2] * size, my + y * mh - (b.up + (this.calm ? 0 : bob(b, t))) * man - b.root[3] * size, size, size); gl.uniform2f(u.uStage, this.w, this.h); gl.uniform2f(u.uSheet, b.w * 2, b.h); gl.uniform2f(u.uFig, b.w, b.h);
    gl.uniform3f(u.uLight, ...P.light); gl.uniform3f(u.uRim, ...P.rim); gl.uniform3f(u.uHaze, ...P.haze); gl.uniform4f(u.uTint, 1, 1, 1, 0); gl.uniform1f(u.uDark, 0.93); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uLow, this.low); gl.uniform1f(u.uHead, 228); gl.uniform1f(u.uDir, 1); gl.uniform1f(u.uSpan, b.w); gl.uniform1f(u.uSat, 1);
    for (const n of ['uSide', 'uSoft', 'uAge', 'uMild', 'uGlowOn', 'uFace', 'uJaw', 'uLids', 'uBrow', 'uKey', 'uMidX', 'uChin']) gl.uniform1f(u[n], 0);
    gl.bindVertexArray(S.vao);
    for (const part of [2, 0, 1]) this.mesh(level(b, part ? wingAt(b, grid.src, t, part === 2) : grid.src.slice()), grid.src, grid.index, u, [part ? b.w : 0, 0, b.w, b.h, 0, 0]);
    gl.bindVertexArray(null);
  }
  /** one bent piece of a drawing: where its points are now, and where they are on the drawing */
  private mesh(at: Float32Array, src: Float32Array, index: Uint16Array, u: Record<string, WebGLUniformLocation>, box: number[]) {
    const gl = this.gl, S = this.skin!;
    gl.bindBuffer(gl.ARRAY_BUFFER, S.at); gl.bufferData(gl.ARRAY_BUFFER, at, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.src); gl.bufferData(gl.ARRAY_BUFFER, src, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.DYNAMIC_DRAW);
    gl.uniform4f(u.uBox, box[0], box[1], box[2], box[3]); gl.uniform2f(u.uOff, box[4], box[5]);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
  }
  private drawPuppet(a: Actor, now: Now, shot: Shot, order: number, as?: { pic: string; gait: Gait }) {
    const view = rigView(a), rig = rigOf(a.who, view), pic = this.got.get(as?.pic ?? `cast:${a.who}-${view}`), S = this.skin; if (!rig || !pic || !S) return;
    const gl = this.gl, P = PLACES[shot.lit ?? 'gulch'], [mx, my, mw, mh] = this.frameMap, b = (1 + this.bolt * 0.9) * this.flicker(shot), t = this.calm ? 0 : this.time, seed = order * 1.37 + a.who.length * 0.31;
    const flip = a.look && rig.face && a.look !== rig.face ? -1 : 1, still = !!this.calm;
    // a face is placed by its eyes, and a standing figure by its feet
    const eye = rig.eyes.length ? [rig.eyes.reduce((s, e) => s + e[0], 0) / rig.eyes.length, rig.eyes.reduce((s, e) => s + e[1], 0) / rig.eyes.length] : [rig.neck[0], rig.chin - rig.head * 0.5];
    const [px, py] = a.face ? eye : [rig.neck[0], rig.h - 12], size = (now.h * mh) / (a.face ? rig.head : tallOf(rig));
    const X = mx + now.x * mw - px * size * flip, Y = my + now.y * mh - py * size;
    if (!a.face && view !== 'b' && (a.shadow ?? 1) > 0 || (!a.face && view === 'b')) { const s = (a.shadow ?? 1) * 0.5, r = size * (rig.legs.length || rig.arms.length ? 250 : rig.w * 0.42); const sx = mx + now.x * mw + (rig.beast ? rig.w * 0.47 - rig.neck[0] : rig.limbs ? (rig.limbs[0][3][0] + rig.limbs[1][3][0]) / 2 - rig.neck[0] : 0) * size * flip; this.blob(sx, my + now.y * mh, r, r * (rig.beast ? 0.15 : 0.2), [0, 0, 0, s]); const under = (x: number, y: number, k = 1, wide = 0.4) => this.blob(X + x * size * flip, Y + (y - 6) * size, r * wide, r * wide * 0.19, [0, 0, 0, s * 1.3 * k]);
      const walk = still ? STILL : gaitOf(a, this.castAge, mw / mh, rig.beast ? 1500 : 1180);
      if (rig.beast && !walk.on) for (const L of rig.beast.legs) { if (L) under((L[3][0] + L[4][0]) / 2, L[4][1], 0.8, 0.26); }
      else if (!rig.limbs && view === 'b' && rig.w > 500) for (const k of [-1, 1]) under(rig.neck[0] + k * rig.h * 0.105, rig.h - 8);
      else if (!rig.limbs || !rig.face) this.blob(sx, my + now.y * mh, r * 0.62, r * 0.11, [0, 0, 0, s]);
      // and a dark place under each foot, which fades as the foot comes up
      if (rig.limbs && rig.face) manFeet(rig as unknown as Man, walk).forEach((q, i) => { const [ank, toe] = rig.limbs![i].slice(2), up = Math.max(0, 1 - q.lift / (rig.h * 0.03)); this.blob(X + ((ank[0] + toe[0]) / 2 + q.centre + q.dx * (rig.face || 1)) * size * flip, Y + (toe[1] + q.down - 6) * size, r * 0.4, r * 0.075, [0, 0, 0, s * 1.3 * up]); }); }
    const u = this.use('puppet'); this.over(); this.tex(pic.tex, u.uTex);
    const light = a.light ?? P.light, rim = a.rim ?? P.rim, talk = !still && !!this.voice && this.voice === (a.as ?? a.who);
    if (!still && rig.eyes.length) now = this.alive(now, t + seed * 5, talk, a, rig);
    gl.uniform4f(u.uPlace, X, Y, size * flip, size); gl.uniform2f(u.uStage, this.w, this.h); gl.uniform2f(u.uSheet, rig.sheet[0], rig.sheet[1]); gl.uniform2f(u.uFig, rig.w, rig.h);
    gl.uniform3f(u.uLight, light[0] * b, light[1] * b, light[2] * b); gl.uniform3f(u.uRim, rim[0], rim[1], rim[2]); gl.uniform3f(u.uHaze, ...P.haze); gl.uniform1f(u.uSat, P.sat); { // what lights a place is in the middle of it, so whoever is on the left of it is lit from the right, and the other way round
      const side = a.side ?? (P.side && P.key < 1 ? P.side : clamp((0.5 - now.x) * 7, -1, 1)); gl.uniform1f(u.uSide, side * flip); gl.uniform1f(u.uKey, a.who.startsWith('fore-') ? 0 : P.key); gl.uniform1f(u.uMidX, rig.eyes.length ? eye[0] : view === 'b' ? rig.neck[0] : rig.w / 2); gl.uniform1f(u.uSpan, rig.eyes.length && a.face ? rig.head * 0.62 : rig.w * 0.42); gl.uniform1f(u.uMild, a.mild ?? 0); }
     gl.uniform1f(u.uLow, this.low);
    gl.uniform3f(u.uGlow, ...(a.glow ?? [0, 0, 0])); gl.uniform1f(u.uGlowOn, a.glow ? 0.75 + 0.25 * Math.sin(t * 2.1) : 0); gl.uniform1f(u.uDark, now.dark); gl.uniform1f(u.uSoft, now.soft); gl.uniform1f(u.uAlpha, now.alpha); gl.uniform4f(u.uTint, ...(a.tint ?? SKIN[a.who] ?? [1, 1, 1, 0])); gl.uniform1f(u.uAge, a.age ?? 0);
    const eyes = new Float32Array(8); rig.eyes.slice(0, 2).forEach((e, i) => eyes.set(e, i * 4)); gl.uniform4fv(u.uEye, eyes); gl.uniform1i(u.uEyes, Math.min(2, rig.eyes.length));
    const soft = view === 'q' && (now.tender > 0.01 || Math.abs(now.ears) > 0.01) ? rig.tender : undefined; gl.uniform1i(u.uPulls, soft?.length ?? 0); // the gentle face: one drawing, let down at the mouth and laid back at the ears
    if (soft) { const v = new Float32Array(12), k = now.tender * rig.head, back = (now.tender - now.ears * (now.ears > 0 ? 0.4 : 1)) * rig.head; soft.forEach((p, i) => v.set(i ? [p[0], p[1], -(rig.face || 1) * back * 0.055, back * 0.075] : [p[0], p[1], 0, k * (a.who === 'bear' ? 0.07 : 0.034)], i * 4)); gl.uniform4fv(u.uPull, v); }
    const m = rig.mouth; gl.uniform1i(u.uMouthKind, !m ? 0 : m[4] !== 'h' ? 1 : a.who === 'drevik' ? 3 : 2); if (m) { const l = m[0] as number, r = m[2] as number, k = m[4] === 'h' || l < r; gl.uniform4f(u.uMouth, (k ? l : r), (k ? m[1] : m[3]) as number, (k ? r : l), (k ? m[3] : m[1]) as number); }
    gl.uniform1f(u.uChin, rig.chin); gl.uniform1f(u.uHead, rig.eyes.length ? rig.head : 228); gl.uniform1f(u.uDir, rig.face || 1); gl.uniform1f(u.uBrow, now.brow * (rig.eyes.length === 1 && now.brow > 0 && a.who.startsWith('mahery') ? (a.who === 'mahery-eagle' ? 0.95 : 1.9) : 1)); gl.uniform1f(u.uSmile, now.smile); gl.uniform1f(u.uCalm, a.who === 'oldflat' ? 0 : 1);
    gl.uniform1f(u.uLids, Math.max(now.lids, still ? 0 : blink(t, seed))); gl.uniform1f(u.uJaw, Math.max(now.jaw, talk ? chatter(t + seed) * 0.8 : 0)); gl.uniform2f(u.uGaze, now.gaze[0] * flip, now.gaze[1]);
    const parts = meshesOf(rig);
    const gait = as ? as.gait : still ? undefined : gaitOf(a, this.castAge, mw / mh, rig.beast ? 1500 : 1180);
    gl.bindVertexArray(S.vao); freshen(rig);
    for (const n of orderOf(rig)) {
      const part = parts[n]; if (!part || (a.only && !a.only.includes(n > 2 && !rig.beast ? 0 : n))) continue;
      const at = bend(rig, part, now, t, seed, still, gait);
      gl.uniform1f(u.uFace, n === 0 && rig.eyes.length ? 1 : 0); this.mesh(at, part.src, part.index, u, part.box);
    }
    gl.bindVertexArray(null);
  }
  private mist(shot: Shot | null): [number, number, number, number] { const P = shot?.lit ? PLACES[shot.lit] : null; return P ? [...P.haze, P.mist] : [0, 0, 0, 0]; }
  /** firelight is never still */
  private flicker(shot: Shot) { const t = this.time; return this.calm || !shot.lit || PLACES[shot.lit].key < 1 ? 1 : 1 + 0.06 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.035 * Math.sin(t * 17.3); }
  private saying = new WeakMap<Actor, [number, number]>();
  /** Nobody holds quite still: eyes shift, and a head goes with what it is saying. */
  private alive(now: Now, t: number, talk: boolean, a: Actor, rig: Rig): Now {
    const at = (n: number, s: number) => { const q = Math.sin(n * 12.9 + s * 78.2) * 43758.5; return (q - Math.floor(q)) * 2 - 1; }, n = Math.floor(t / 1.9), k = smooth(0, 0.07, t / 1.9 - n), dart = (s: number) => mix(at(n - 1, s), at(n, s), k) * 0.13;
    // the body comes into what it says, and settles again after it, rather than starting and stopping with the voice
    const was = this.saying.get(a) ?? [0, this.time], say = was[0] + ((talk ? 1 : 0) - was[0]) * Math.min(1, Math.max(0, this.time - was[1]) * 4.5); this.saying.set(a, [say, this.time]);
    const word = Math.floor(t / 1.15), hit = t / 1.15 - word, stress = smooth(0, 0.16, hit) * (1 - smooth(0.24, 0.85, hit)) * (0.45 + 0.55 * Math.abs(at(word, 5))), nod = say * (Math.sin(t * 1.3) * 1.6 + Math.sin(t * 2.9 + 1) * 0.7 + stress * 3.2 * Math.sign(at(word, 6) + 0.45));
    let { near, far } = now; const quiet = (v: number[]) => v.every((d) => Math.abs(d) < 0.5);
    // and the hands say it too: one gesture, held a moment, and then perhaps the other hand
    if (say > 0.01 && rig.arms.length && !a.only && !now.walk && quiet(near) && quiet(far)) { const g = gesture(t, say), v = rig.face ? 1 : 0.55; near = g.near.map((d) => d * v); far = g.far.map((d) => d * v); }
    // an ear turns to something only it can hear
    const wake = Math.floor(t / 2.7), flick = isBeast(a.who) && at(wake, 9) > 0.1 ? Math.sin(Math.min(1, ((t / 2.7 - wake) * 2.7) / 0.34) * Math.PI) * -0.75 : 0;
    return { ...now, ears: now.ears + flick, near, far, lean: now.lean + say * Math.sin(t * 1.15) * 0.9, head: now.head + nod, brow: now.brow + say * stress * 0.38, smile: now.smile + say * (0.16 * Math.sin(t * 6.1) + 0.1 * Math.sin(t * 9.7 + 2)), gaze: [now.gaze[0] + dart(1), now.gaze[1] + dart(2) * 0.6] };
  }
  private drawPicture(pic: Pic, [mx, my, mw, mh]: number[], flip?: boolean, blur = 0) {
    const gl = this.gl, L = this.lk, u = this.use('footage'), b = 1 + this.bolt * 0.9;
    this.tex(pic.tex, u.uTex);
    gl.uniform2f(u.uSize, pic.w, pic.h); gl.uniform4f(u.uMap, mx / this.w, my / this.h, mw / this.w, mh / this.h); gl.uniform1f(u.uFlip, flip ? -1 : 1);
    gl.uniform3f(u.uTone, L.tone[0] * b, L.tone[1] * b, L.tone[2] * b); gl.uniform1f(u.uSat, L.sat); gl.uniform1f(u.uCrisp, 0.55); gl.uniform1f(u.uBlur, blur); gl.uniform1f(u.uLow, this.low); gl.uniform1f(u.uTime, this.calm ? 0 : this.time); gl.uniform4f(u.uMist, ...this.mist(this.shot)); gl.uniform1f(u.uShaft, this.shot?.lit ? PLACES[this.shot.lit].shaft : 0);
    gl.uniform4f(u.uView, this.w / 2, this.h / 2, 1, 0); gl.uniform2f(u.uStage, this.w, this.h); gl.uniform4f(u.uRect, 0, 0, this.w, this.h);
    if (u.uSkew) gl.uniform2f(u.uSkew, 0, 0);
    this.rect();
  }


  protected override draw() { this.compose(null); }

  private compose(to: Target | null) {
    const gl = this.gl, L = this.lk, S = this.scene!, shot = this.shot, c = this.lens, save = { ...c };
    // held by someone who breathes
    this.frameUp();
    // sparks were thrown in the picture; keep them with it as the camera moves on
    const [ox, oy, os] = this.spot(0, 0);
    if (this.old && !to) { const [px, py, ps] = this.old, k = os / ps; for (const q of this.particles.live) { q.x = ox + (q.x - px) * k; q.y = oy + (q.y - py) * k; } }
    this.old = [ox, oy, os];
    this.toScene();
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (shot) { this.drawFootage(shot); if (shot.march) this.drawMarch(shot); this.drawCast(shot); }
    this.drawParticles(false);
    this.drawParticles(true);
    if (shot) this.drawFore(shot);
    Object.assign(c, save);

    gl.disable(gl.BLEND);
    const glow = this.bloom(0.86);
    this.pass('film', to, S.tex, (u) => {
      this.tex(glow, u.uBloom, 1);
      const mixing = this.prevMix > 0.001 && this.prev && to !== this.prev;
      this.tex(mixing ? this.prev!.tex : glow, u.uPrev, 2);
      gl.uniform1f(u.uPrevMix, mixing ? smooth(0, 1, this.prevMix) : 0);
      gl.uniform1f(u.uMemory, shot?.memory ?? 0); gl.uniform4f(u.uMist, ...this.mist(shot));
      { const k = this.calm || !shot ? 0 : smooth(0, shot.ms, this.shotAge), r = shot?.roll ?? 0; gl.uniform1f(u.uRoll, mix(r, shot?.rollTo ?? r, k) * Math.PI / 180); } gl.uniform1f(u.uDesat, this.desat); gl.uniform1f(u.uVignette, L.vignette); gl.uniform1f(u.uTime, this.calm ? 0 : this.time); gl.uniform1f(u.uGrain, 0.026); gl.uniform1f(u.uStreak, 0.085);
      gl.uniform4f(u.uFlash, ...this.flash.c, this.flash.a); gl.uniform4f(u.uFade, ...this.fade.c, this.fade.a); gl.uniform2f(u.uStage, this.w, this.h);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND);
  }

  /** Stop filming but keep the camera: nothing is drawn until the next scene asks for it. */
  park() {
    this.parked = true; this.settle(); this.projector.clear(); this.shot = null;
    if (this.reel) { this.gl.deleteTexture(this.reel.tex); this.reel = null; }
    for (const t of this.got.values()) this.gl.deleteTexture(t.tex);
    this.got.clear(); this.pics.clear(); this.fade.a = 1;
  }
  unpark() { this.parked = false; this.fade = { c: [0, 0, 0], a: 1 }; }
}
