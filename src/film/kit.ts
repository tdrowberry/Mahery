import META from '../data/filmActors.json';
import type { AnimalDef, AnimalId, DialogueLine } from '../data/types';
import { beastTall, TALL } from './sizes';
import type { Act, ActorSpec, Cam, Direction, PlateSpec, RGBA, Shot } from './types';

// The words scenes are written in: who is standing where, and the handful of framings that the
// story keeps coming back to.

export type Beat = DialogueLine & Direction;
type Extra = Partial<ActorSpec>;
type ShotExtra = Partial<Omit<Shot, 'look' | 'cam'>>;

const ART = META as unknown as Record<string, { w: number; h: number; foot: number; axis: number; facing: number; eyes?: number[] }>;
export const KIN: RGBA = [1.45, 0.72, 0.66, 0.42];
const GREY: RGBA = [0.92, 0.94, 1, 0.34];

/** Where someone's eyes are, in the world. */
export function eyesOf(s: ActorSpec): [number, number] {
  const id = s.art.replace('body:', ''), m = ART[id] ?? ART[`${id}-front`], size = s.size ?? 1;
  if (!m?.eyes) return [s.x, (s.y ?? 0) + 0.93 * size];
  const kind = id.split('-')[0], person = id.startsWith('mahery') || id.startsWith('enemy') || !TALL[kind];
  const unit = person ? size / 1330 : (beastTall(kind) * size) / (m.foot - 14);
  const ex = m.eyes.length > 2 ? (m.eyes[0] + m.eyes[2]) / 2 : m.eyes[0];
  return [s.x + (ex * m.w - m.axis) * unit * (s.face ?? 1) * m.facing, (s.y ?? 0) + (m.foot - m.eyes[1] * m.h) * unit];
}
/** A framing on someone's face. `side` leaves room on the left (-1) or right (1) of the picture. */
export function faceCam(s: ActorSpec, h = 0.5, side = 0, dy = 0): Cam { const [x, y] = eyesOf(s); return { x: x + side * h * 0.46, y: y - h * 0.1 + dy, h, w: h * 1.02 }; }

const HEAD: Record<AnimalId, number> = { bear: 0.5, moose: 0.86, boar: 0.42, wolf: 0.36, elk: 0.8, mountainLion: 0.34, bobcat: 0.27, buffalo: 0.62, eagle: 0.26, platypus: 0.24, falcon: 0.2 };
const FLIES = new Set<AnimalId>(['eagle', 'falcon']);

// ---------- people who do not depend on the bond ----------

export const boyMan = (x: number, o: Extra = {}): ActorSpec => ({ art: 'man-front', x, ...o });
export const father = (x: number, o: Extra = {}): ActorSpec => ({ art: 'father-front', x, size: 1.06, tint: GREY, age: 0.45, ...o });
/** The paint of whoever leads the clan. */
export const PAINT: RGBA = [0.78, 0.13, 0.07, 0.95];
export const yorrun = (x: number, o: Extra = {}): ActorSpec => ({ art: 'mahery-wolf-front', x, size: 1.12, tint: KIN, age: 1, mark: PAINT, ...o });
export const rill = (x: number, o: Extra = {}): ActorSpec => ({ art: 'rill-front', x, ...o });
export type Clan = 'snake' | 'spider' | 'crocodile' | 'vulture' | 'raven';
export const foe = (kind: Clan, x: number, o: Extra = {}): ActorSpec => ({ art: `enemy-${kind}-front`, x, ...o });
export const foeSide = (kind: Clan, x: number, o: Extra = {}): ActorSpec => ({ art: `enemy-${kind}-side`, x, ...o });
export const foeBody = (kind: Clan, x: number, o: Extra = {}): ActorSpec => ({ art: `body:enemy-${kind}`, x, face: -1, ...o });
const CROWD: AnimalId[] = ['bear', 'elk', 'buffalo', 'moose', 'boar', 'bobcat', 'platypus'];
/** The clan, as shapes against the light. */
export function clan(n: number, from: number, to: number, o: Extra = {}, back = false): Record<string, ActorSpec> {
  const out: Record<string, ActorSpec> = {};
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) : 0.5, art = `mahery-${CROWD[(i * 3 + 1) % CROWD.length]}-${back ? 'back' : 'front'}`;
    out[`clan${back ? 'b' : ''}${i}`] = { art, x: from + (to - from) * k + Math.sin(i * 7.3) * 0.09, d: (o.d ?? 1.2) + Math.sin(i * 4.1) * 0.35, size: 0.93 + (Math.sin(i * 2.7) + 1) * 0.06, face: i % 2 ? 1 : -1, dim: 0.16, tint: [1, 0.9, 0.86, 0.5], ...(o.dim !== undefined ? { dim: o.dim } : {}), ...(o.blur !== undefined ? { blur: o.blur } : {}), ...(o.alpha !== undefined ? { alpha: o.alpha } : {}) };
  }
  return out;
}

export const say = (speaker: string, text: string, d: Direction = {}): Beat => ({ speaker, text, ...d });
/** Mahery, looking back on it. */
export const tell = (text: string, d: Direction = {}): Beat => ({ speaker: 'Narrator', text, voice: 'over', ...d });
/** Nothing is said. */
export const hush = (hold: number, d: Direction): Beat => ({ speaker: '', text: '', hold, ...d });
export const cue = (c: Extract<Act, { do: 'cue' }>['cue'], at = 0, v = 1): Act => ({ do: 'cue', cue: c, at, v });
export const shot = (look: Shot['look'], cam: Cam, o: ShotExtra = {}): Shot => ({ look, cam, ...o });
type FilmExtra = ShotExtra & { from?: [number, number, number]; end?: [number, number, number]; look?: Shot['look'] };
/** A piece of drawn film. `from` and `to` are framings inside it: middle x, middle y, share of the height. */
export const film = (clip: string, o: FilmExtra = {}): Shot => {
  const { from = [0.5, 0.5, 1], end = [from[0], from[1], from[2] * 0.93], look = 'film', ...rest } = o, cam = ([x, y, h]: [number, number, number]): Cam => ({ x, y, h });
  return { look, clip, cam: cam(from), to: cam(end), ms: 9000, ease: 'out', hand: 0.4, ...rest };
};
export const pin = (id: string, h: number, at: [number, number], o: Partial<PlateSpec> = {}): PlateSpec => ({ id, h, pin: at, ...o });

/** Long grass close to the lens, along the bottom of the picture. */
export const grass = (dim = 0.15, h = 0.42, sway = 1): PlateSpec[] => {
  // clumps are 2.4 times as wide as they are high; the picture is up to 2.1 times
  const step = h * 0.78, n = Math.ceil(1.24 / step) + 1;
  return Array.from({ length: n }, (_, i) => { const tall = h * (0.92 + (i % 3) * 0.09); return pin('grass', tall, [-0.2 + i * step, 1.03 - tall], { dim, sway, flip: i % 2 === 1, blur: 0.28 }); });
};

/** nothing here for a bird to sit in */
const TREELESS = /^(ice|hollow|perch|riverbed)/;

/** Everything that changes with the animal. */
export function kit(a: AnimalDef) {
  const bird = FLIES.has(a.id), tall = beastTall(a.id), head = HEAD[a.id];
  const me = (x: number, o: Extra = {}): ActorSpec => ({ art: `mahery-${a.id}-front`, x, ...o });
  const back = (x: number, o: Extra = {}): ActorSpec => ({ art: `mahery-${a.id}-back`, x, ...o });
  const meBody = (x: number, o: Extra = {}): ActorSpec => ({ art: `body:mahery-${a.id}`, x, face: 1, ...o });
  const mate = (x: number, o: Extra = {}): ActorSpec => ({ art: `${a.id}-side`, x, y: bird ? 0.66 : 0, ...o });
  const mateFront = (x: number, o: Extra = {}): ActorSpec => ({ art: `${a.id}-front`, x, y: bird ? 0.66 : 0, ...o });
  /** a bird is drawn on its perch: up close it gets a tree, further off it stands on the ground */
  const make = (look: Shot['look'], cam: Cam, o: ShotExtra = {}): Shot => {
    const plates = [...(o.plates ?? [])];
    if (bird && cam.h > 1.3 && o.cast) o = { ...o, cast: Object.fromEntries(Object.entries(o.cast).map(([key, s]) => [key, s.art.startsWith(`${a.id}-`) ? { ...s, art: `body:${a.id}`, y: 0 } : s])) };
    if (bird && !TREELESS.test(look)) for (const s of Object.values(o.cast ?? {})) if (s.art.startsWith(`${a.id}-`)) { const f = s.face ?? 1; plates.push({ id: 'trunk', x: s.x - f * 0.36 * (s.size ?? 1), d: (s.d ?? 0) + 0.02, h: 3.4, dim: s.dim }); }
    return { look, cam, ...o, plates };
  };
  const mateCam = (s: ActorSpec, k = 1, side = 0): Cam => faceCam(s, head * k * (s.size ?? 1), side);
  const mind = (text: string, d: Direction = {}): Beat => ({ speaker: a.name, text, who: 'mate', voice: 'mind', ...d });
  const mah = (text: string, d: Direction = {}): Beat => ({ speaker: 'Mahery', text, who: 'me', ...d });
  /** the animal, filmed: out of the dark, by day, at a fire, in the snow, or walking beside him */
  const beast = (kind: 'dark' | 'day' | 'night' | 'snow' | 'walk', o: FilmExtra = {}): Shot => film(`m-${a.id}-${kind}`, o);
  /** the animal's own voice */
  const call = (at = 0, v = 1): Act => ({ do: 'cue', cue: `call:${a.id}`, at, v });
  return { a, bird, tall, call, me, back, meBody, mate, mateFront, make, mateCam, mind, mah, beast, low: a.name.toLowerCase() };
}
export type Kit = ReturnType<typeof kit>;
