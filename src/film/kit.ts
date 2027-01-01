import type { AnimalDef, DialogueLine } from '../data/types';
import { PLACES, type PlaceId } from './looks';
import { rigOf, type Actor, type CastId, type Key, type ViewId } from './puppets';
import type { Act, Cam, Direction, ForeId, Shot } from './types';
import { atRest, breaths, glance, harden, POSES, slowBlink, soften, type Does } from './acting';

// The words scenes are written in: who says what, and over which piece of film.

export type Beat = DialogueLine & Direction;
export type Clan = 'snake' | 'spider' | 'crocodile' | 'vulture' | 'raven';

/** every picture of a line, in order */
export const picturesOf = (b: Beat): Shot[] => (b.shot ? [b.shot, ...(b.then ?? []).map((t) => t[1])] : []);
export const say = (speaker: string, text: string, d: Direction = {}): Beat => ({ speaker, text, ...d });
/** Mahery, looking back on it. */
export const tell = (text: string, d: Direction = {}): Beat => ({ speaker: 'Narrator', text, voice: 'over', ...d });
/** Nothing is said. */
export const hush = (hold: number, d: Direction): Beat => ({ speaker: '', text: '', hold, ...d });
export const cue = (c: Extract<Act, { do: 'cue' }>['cue'], at = 0, v = 1): Act => ({ do: 'cue', cue: c, at, v });

export type Frame = [number, number, number];
type FilmExtra = Partial<Omit<Shot, 'clip' | 'cam' | 'to'>> & { from?: Frame; end?: Frame };
/** A piece of drawn film. `from` and `end` are framings inside it: middle x, middle y, share of the height. */
export const film = (clip: string, o: FilmExtra = {}): Shot => {
  const { from = [0.5, 0.5, 1], end = [from[0], from[1], from[2] * 0.93], ...rest } = o, cam = ([x, y, h]: Frame): Cam => ({ x, y, h });
  return { look: 'film', clip, cam: cam(from), to: cam(end), ms: 9000, ease: 'out', ...rest };
};

/** how much of somebody is in the picture: the length of the head, and where the eyes are */
const SIZE = { close: [0.84, 0.47], near: [0.64, 0.44], mid: [0.48, 0.42], loose: [0.34, 0.37] } as const;
export type Size = keyof typeof SIZE;
type Part = Partial<Actor>;
/** somebody, filmed by the face. Whoever is on the left looks to the right, and the other way round. */
export const face = (who: CastId, x: number, size: Size = 'near', o: Part = {}): Actor => ({ who, view: 'q', x, y: SIZE[size][1], h: SIZE[size][0], face: true, look: x < 0.5 ? 1 : -1, ...o });
/** somebody, from head to foot: h is how tall he is, and y is where his feet are */
export const stand = (who: CastId, x: number, h = 0.7, o: Part = {}): Actor => ({ who, view: 'q', x, y: 0.95, h, look: x < 0.5 ? 1 : -1, ...o });
/** somebody in the middle of a fight, or at the end of one: [clip, frame, ms] from the fight's own sheets */
export const double = (who: CastId, x: number, h: number, moves: NonNullable<Actor['moves']>, o: Part = {}): Actor => ({ who, x, y: 0.95, h, look: x < 0.5 ? 1 : -1, moves, ...o });
/** a hand, very close: x and y are the middle of its palm, and h is its length. 'open' is held out from the left, palm up; 'reach' comes from the right to take it */
export const hand = (who: CastId, x: number, y: number, kind: 'open' | 'reach' = 'open', o: Part = {}): Actor => ({ who: `hand-${who}`, view: kind === 'open' ? 'f' : 'q', x, y, h: HAND, face: true, look: 1, ...o });
const HAND = 0.6;
/** `from` holds out his hand, `to` takes it, and they hold on */
export const gripped = (from: string, to: string, { come = 1300, meet = 2700, y = 0.52, light }: { come?: number; meet?: number; y?: number; light?: Actor['light'] } = {}): Actor[] => ([
  hand(from, 0.3, y + 0.05, 'open', { keys: [{ x: 0.5, y: y + 0.03, at: 0, ms: 1500 }, { alpha: 0, at: meet, ms: 16 }] }),
  hand(to, 1.2, y - 0.14, 'reach', { keys: [{ x: 0.9, y: y - 0.12, at: come, ms: 500 }, { x: 0.52, y: y - 0.03, at: come + 500, ms: meet - come - 420 }, { alpha: 0, at: meet, ms: 16 }] }),
  { who: `clasp-${from}-${to}`, view: 'f', x: 0.5, y, h: HAND, face: true, look: 1, alpha: 0, keys: [{ alpha: 1, at: meet, ms: 16 }, { h: HAND * 0.965, at: meet + 30, ms: 110 }, { h: HAND, at: meet + 240, ms: 420 }, { y: y - 0.05, at: meet + 700, ms: 1100 }] },
] satisfies Actor[]).map((h) => (light ? { ...h, light } : h));
export const thing = (id: 'food' | 'purse', x: number, y: number, h: number, o: Part = {}): Actor => ({ who: id, view: 'f', x, y, h, face: true, ...o });
/** what grows, or stands, near the lens in each country */
const NEARBY: Partial<Record<PlaceId, ForeId>> = { gulch: 'rocks', gulchfire: 'rocks', cave: 'rocks', wood: 'bare', sunwood: 'bare', river: 'reeds', riverfire: 'reeds', ice: 'drift', icenight: 'drift', icefire: 'drift', black: 'bare', blackfire: 'bare', ridge: 'rocks', valley: 'grass', morning: 'grass', camp: 'lodge', campfire: 'lodge', dawn: 'lodge', grass: 'grass', tree: 'boughs', deep: 'reeds' };
/** on the side that nobody is standing on, if there is one; not over a hand, or where somebody's shoulder is in the way already */
const foreOf = (place: PlaceId, cast: Actor[]): Shot['fore'] => {
  const what = NEARBY[place]; if (!what || cast.some((a) => /^(hand|clasp|hold|knife)-/.test(a.who))) return null;
  const at = cast.map((a) => (a.x + (a.keys ?? []).reduce((x, k) => k.x ?? x, a.x)) / 2), left = Math.min(...at, 1), right = 1 - Math.max(...at, 0);
  return Math.max(left, right) < 0.24 ? null : { what, side: left >= right ? -1 : 1 };
};
/** people close to us, with the country out of focus behind them */
export const on = (place: PlaceId, cast: Actor[], o: FilmExtra = {}): Shot => film(`at-${place}`, { look: PLACES[place].look, lit: place, cast: cast.map((a) => (a.face && !a.keys && !a.moves && (a.soft ?? 0) < 0.45 && a.view !== 'b' && rigOf(a.who, a.view ?? 'f')?.eyes.length ? { ...a, keys: atRest(a) } : a)), depth: 0.45, fore: foreOf(place, cast), ...o });
/** people standing in a country, all of it in focus */
export const at = (clip: string, lit: PlaceId, cast: Actor[], o: FilmExtra = {}): Shot => film(clip, { look: PLACES[lit].look, lit, cast, depth: 1, fore: foreOf(lit, cast), ...o });

/** the lesser ones of each tribe are painted over their chief's drawing, the same as in the fights */
export const TINT = { skulker: [0.82, 1.32, 0.66, 0.42], weaver: [1.08, 0.86, 1.5, 0.42], snapper: [1.28, 1.1, 0.74, 0.4], talon: [1.5, 0.86, 0.64, 0.25], clan: [1.36, 0.78, 0.7, 0.3] } satisfies Record<string, [number, number, number, number]>;

/** one of the many, not their chief: a shape further off in the dark, painted another colour, with only the eyes lit */
export const lesser = (who: CastId, x: number, o: Part = {}): Actor => face(who, x, 'mid', { h: 0.4, dark: 0.7, glow: [0.9, 0.12, 0.05], ...o });

/** how tall each animal stands beside a man, and how large its head is filmed beside his */
const BESIDE: Record<string, [stand: number, head: number]> = {
  bear: [0.8, 0.8], moose: [1.3, 0.7], boar: [0.6, 0.78], elk: [1.2, 0.68], platypus: [0.24, 0.78], mountainLion: [0.62, 0.74], bobcat: [0.46, 0.74], buffalo: [0.98, 0.84], wolf: [0.62, 0.76], eagle: [0.44, 0.78], falcon: [0.36, 0.76],
};

/** The camera tips over when he gives in to his anger, and is level when he does not. */
const tipped = (him: Part): { roll?: number; rollTo?: number } => ((him.brow ?? 0) <= -0.7 ? { roll: 1, rollTo: 5 } : {});

/** Everything that changes with the animal. */
export function kit(a: AnimalDef) {
  const mind = (text: string, d: Direction = {}): Beat => ({ speaker: a.name, text, who: 'mate', voice: 'mind', ...d });
  const mah = (text: string, d: Direction = {}): Beat => ({ speaker: 'Mahery', text, who: ME, ...d });
  const ME = `mahery-${a.id}`, [tall, big] = BESIDE[a.id], bird = a.id === 'eagle' || a.id === 'falcon', antlers = a.id === 'elk' || a.id === 'moose';
  /** Mahery, half man and half this animal, close */
  const me = (x: number, size: Size = 'near', o: Part = {}): Actor => face(ME, x, size, o);
  /** the animal, close */
  const mate = (x: number, size: Size = 'near', o: Part = {}): Actor => ({ ...face(a.id, x, size), h: SIZE[size][0] * big, y: SIZE[size][1] + (a.id === 'platypus' ? 0.13 : 0.05), ...o }); // the platypus is filmed low, so that its feet stay out of a close shot
  /** the animal beside a man who is `h` tall. */
  const beside = (x: number, h = 0.7, o: Part = {}): Actor => (bird ? double(a.id, x, h * tall, [['idle', 0, 1]], o) : stand(a.id, x, h * tall, { view: 's', ...o }));
  /** its gentle face: for grief, and for saying enough */
  const kind: Part = { tender: 1, lids: 0.3, head: 6, brow: 0.7 };
  const meAt = (x: number, h = 0.7, o: Part = {}): Actor => stand(ME, x, h, o);
  const meDoes = (x: number, h: number, moves: NonNullable<Actor['moves']>, o: Part = {}): Actor => double(ME, x, h, moves, o);
  /** on his knees (the platypus's Mahery only ever drops into a crouch) */
  const kneels = (x: number, h = 0.7, o: Part = {}): Actor => meDoes(x, h, [['death', a.id === 'platypus' || a.id === 'moose' ? 2 : 3, 1]], o);
  /** the animal, acting: one drawing after another, [what, ms to get there] (see acting.ts) */
  const does = (x: number, h: number, steps: [Does, number][], o: Part = {}): Actor => double(a.id, x, h * tall, steps.map(([d, ms]) => { const n = POSES[a.id][d]; return [(['idle', 'death', 'primary', 'special'] as const)[Math.floor(n / 6)], n % 6, ms]; }), { look: 1, ...o });
  /** the animal, down and unable to stand */
  const fallen = (x: number, h = 0.7, o: Part = {}): Actor => double(a.id, x, h * tall, [['death', 5, 1]], o);
  const myHand = (x: number, y: number, kind: 'open' | 'reach' = 'open', o: Part = {}): Actor => hand(ME, x, y, kind, o);
  /** the two of them walk away from us, into the picture */
  const away = (clip: string, lit: PlaceId, [x0, y0, h0]: Frame, [x1, y1, h1]: Frame, o: FilmExtra & { stop?: number } = {}): Shot => {
    const { stop = 9000, ...rest } = o, ms = 9000, part = Math.min(1, stop / ms), to = (a: number, b: number) => a + (b - a) * part, gap = (h: number) => h * (antlers ? 0.62 : 0.5);
    return at(clip, lit, [bird ? double(a.id, x0 + gap(h0) * 1.1, h0 * tall * 1.2, [0, 1, 2, 3, 4, 5].flatMap((n): [string, number, number][] => [['special', 0, n * 1240 + 1], ['special', 1, n * 1240 + 420], ['special', 3, n * 1240 + 800]]), { look: 1, y: y0 - h0 * 0.8, shadow: 0, keys: [{ x: x1 + gap(h1) * 1.1, y: y1 - h1 * 0.8, h: h1 * tall * 1.2, at: 0, ms }] }) : stand(a.id, x0 + gap(h0), h0 * tall, { view: 's', look: 1, y: y0 - 0.015, keys: [{ x: x1 + gap(h1), y: y1 - 0.01, h: h1 * tall, walk: 1, at: 0, ms }] }),
      meAt(x0, h0, { view: 'b', y: y0, keys: [{ x: to(x0, x1), y: to(y0, y1), h: to(h0, h1), walk: 1, at: 0, ms: Math.min(stop, ms) }, ...(stop < ms ? [{ walk: 0, at: stop, ms: 250 }] : [])] })], { ms: 8600, ...rest });
  };
  /** out over open snow, with a bank of it between us and their feet */
  const cross = (clip: string, lit: PlaceId, [x0, y0, h0]: Frame, [x1, y1, h1]: Frame, o: FilmExtra = {}): Shot => {
    const go = (dx: number, k: number): Actor['keys'] => [{ x: x1 + dx * h1, y: y1, h: h1 * k, walk: 1, at: 0, ms: 8800 }], gap = antlers ? 0.66 : 0.54;
    return at(clip, lit, [{ ...beside(x0 + gap * h0, h0, { look: 1, y: y0, shadow: 0 }), keys: bird ? [{ x: x1 + gap * h1, y: y1, h: h1 * tall, at: 0, ms: 8800 }] : go(gap, tall) } as Actor, meAt(x0, h0, { view: 'b', y: y0, shadow: 0, keys: go(0, 1) }), { who: 'fore-bank', view: 'f', x: 0.5, y: 0.955, h: 0.29, face: true, look: 1 }], { ms: 8600, fore: null, ...o });
  };
  /** he goes on foot, and it goes beside him: small in the country, both of them the same way */
  const travel = (clip: string, lit: PlaceId, o: FilmExtra & { h?: number; y?: number; x?: number; far?: number; ms?: number } = {}): Shot => {
    const { h = 0.4, y = 0.95, x = 0.26, far = 0.26, ...rest } = o, ms = 7600, fly = [0, 1, 2, 3, 4, 5].flatMap((n): [string, number, number][] => [['special', 0, n * 1240 + 1], ['special', 1, n * 1240 + 420], ['special', 3, n * 1240 + 800]]), to = (from: number) => [{ x: from + far, walk: 1, at: 0, ms }];
    return at(clip, lit, [bird ? double(a.id, x + 0.15, h * tall * 1.2, fly, { look: 1, y: y - h * 0.8, shadow: 0, keys: [{ x: x + 0.17 + far, at: 0, ms }] }) : stand(a.id, x + 0.17, h * tall, { view: 's', look: 1, y: Math.min(y - 0.02, 1 + h * tall * 0.42), keys: to(x + 0.17) }), meAt(x, h, { look: 1, y, keys: to(x) })], { ms: ms + 600, ...rest });
  };
  /** the two of them at full speed, side by side, in at the left and out at the right */
  const race = (clip: string, lit: PlaceId, o: FilmExtra & { h?: number; y?: number } = {}): Shot => {
    const { h = 0.54, y = 0.96, ...rest } = o, ms = 3900, runner = (x: number, at: number) => ({ look: 1 as const, runs: true, keys: [{ x: x + 1.55, at, ms }] });
    return at(clip, lit, [does(-0.1, h * 0.9, [['stand', 1]], { y: y - 0.05, ...runner(-0.1, 0) }), meDoes(-0.26, h, [['idle', 0, 1]], { y, ...runner(-0.26, 0) })], { ms: ms + 300, ...rest });
  };
  /** nearer, while the two of them walk: cut at the knee, so that it is all shoulders, heads and weight */
  const stride = (clip: string, lit: PlaceId, o: FilmExtra = {}): Shot => travel(clip, lit, { h: antlers ? 0.8 : 0.95, y: antlers ? 1.24 : 1.42, x: 0.16, far: 0.24, from: [0.42, 0.52, 0.94], end: [0.5, 0.5, 0.94], ms: 5200, ...o });
  /** the animal large and dark at our shoulder, and him beyond it */
  const loom = (place: PlaceId, him: Part = {}, o: FilmExtra & { it?: Part } = {}): Shot => { const { it, ...rest } = o; return on(place, antlers ? [me(0.52, 'mid', { look: 1, ...him })] : [me(0.64, 'mid', { look: 1, ...him }), mate(0.2, 'close', { look: 1, soft: 0.45, dark: 0.32, y: 0.62, ...it })], { end: [0.52, 0.48, 0.88], ...rest }); };
  /** past his shoulder, at the animal */
  const heard = (place: PlaceId, it: Part = {}, o: FilmExtra = {}): Shot => past(place, mate(0.62, 'near', it), o);
  /** nobody else in the picture */
  const alone = (place: PlaceId, it: Part = {}, o: FilmExtra = {}): Shot => on(place, [mate(antlers || bird ? 0.56 : 0.54, 'near', it)], { from: [0.52, 0.48, 0.98], end: [0.52, 0.47, 0.84], ...o });
  /** lying down beside a fire, at rest */
  const lying = (x: number, h = 0.7, o: Part = {}): Actor => double(a.id, x, h * tall, [['death', bird ? 0 : 5, 1]], o);
  /** where its front feet come down, when it stands at x: for the dust */
  const foot = (x: number, h = 0.7) => x + h * tall * 0.15;
  /** it speaks to him without a sound, and then we see what that does to his face */
  const talk = (place: PlaceId, it: Key[] = [], him: Key[] = [], o: { cut?: number; it?: Part; him?: Part; shot?: FilmExtra; d?: Direction } = {}): Direction => ({
    shot: alone(place, { keys: it, ...o.it }, { ms: 4600, ...o.shot }), then: [[o.cut ?? 2700, on(place, antlers ? [me(0.44, 'near', { keys: him, ...o.him })] : [mate(0.9, 'close', { soft: 0.6, dark: 0.4, look: -1 }), me(0.36, 'near', { keys: him, ...o.him })], { from: [0.44, 0.47, 0.92], end: [0.42, 0.46, 0.8], ms: 4200 })]], ...o.d,
  });
  /** It has given more than it had. Its eye, and its breath; it goes down on its knees behind him; he sees it, and puts that away; and it gets up and follows him, because he is going. */
  const spent = (clip: string, place: PlaceId): Direction => {
    const h = antlers ? 0.44 : a.id === 'buffalo' ? 0.56 : 0.64, w = h * tall, low = Math.max(0.5, Math.min(0.86, w * 1.5 + 0.16)), y = 0.94, puff = (at: number): Act => ({ do: 'puff', s: 0.045, at });
    return {
      hold: 13600,
      shot: on(place, [mate(antlers || bird ? 0.5 : 0.48, 'close', { look: 1, pant: 1, lids: 0.35, ears: -0.7, gaze: [0.2, 0.5], keys: [0, 1, 2].flatMap((n) => [{ head: -3, at: n * 1100, ms: 430 }, { head: 12, at: n * 1100 + 460, ms: 560 }]).concat([{ lids: 1, at: 2100, ms: 420 }, { lids: 0.5, at: 2900, ms: 300 }] as never) })], { from: [0.54, 0.47, 0.84], end: [0.54, 0.48, 0.68], ms: 3600 }),
      then: [
        [3300, at(clip, place, [does(0.36, h, [['up', 1], ...breaths(1, 1000), ['buckle', 420], ['kneel', 380]], { y }), meAt(0.6, 0.6, { look: 1, y: 0.96, keys: [{ x: 0.82, walk: 1, at: 0, ms: 2300 }, { walk: 0, at: 2300, ms: 200 }] })], { from: [0.52, 1 - low * 0.52, Math.max(0.78, low)], end: [0.5, 1 - low * 0.5, Math.max(0.72, low * 0.94)], ms: 4200 })],
        [6900, on(place, [mate(0.14, 'near', { look: 1, soft: 0.8, dark: 0.25, y: 0.72, lids: 0.6, head: 8 }), me(0.58, 'near', { look: 1, brow: -0.7, keys: [...glance(300, -0.95, 0.15), ...soften(800), ...slowBlink(2050, 200), ...harden(2900)] })], { from: [0.55, 0.46, 0.84], end: [0.56, 0.45, 0.72], ms: 4000 })],
        [10600, at(clip, place, [does(0.34, h, [['kneel', 1], ['kneel', 350], ['buckle', 480], ['stand', 460], ['up', 420]], { y }), meAt(0.72, 0.6, { look: 1, y: 0.96, keys: [{ x: 1.14, walk: 1, at: 200, ms: 3200 }] })], { from: [0.44, 1 - low * 0.5, Math.max(0.7, low * 0.94)], end: [0.48, 1 - low * 0.52, Math.max(0.78, low)], ms: 3400 })],
      ],
      acts: [puff(560), puff(1660), cue('breath', 300, 0.9), cue('breath', 1500, 0.9), cue('fall', 5200, 0.8), { do: 'dust', x: foot(0.36, h), y, s: 0.05 + w * 0.05, at: 5230 }, cue('breath', 7000, 0.6), { do: 'dust', x: foot(0.34, h), y, s: 0.035, at: 11500 }, cue('steps', 11000, 0.5)],
    };
  };
  /** the two of them together, he on the left and it on the right, or the other way about */
  const two = (place: PlaceId, o: FilmExtra & { him?: Part; it?: Part; size?: Size; swap?: boolean } = {}): Shot => {
    const { him, it, size = antlers ? 'mid' : 'near', swap, ...rest } = o;
    return on(place, [mate(swap ? (antlers ? 0.2 : 0.28) : antlers ? 0.8 : 0.72, size, it), me(swap ? 0.68 : antlers ? 0.26 : 0.32, size, him)], rest);
  };
  /** side by side, its head at his shoulder */
  const close2 = (place: PlaceId, him: Part = {}, o: FilmExtra = {}): Shot => on(place, antlers ? [me(0.66, 'mid', { look: 1, ...him }), mate(0.28, 'mid', { look: 1, ...kind })] : [me(0.67, 'near', { look: 1, ...him }), mate(bird ? 0.15 : a.id === 'boar' ? 0.17 : 0.2, 'near', { look: 1, gaze: [0.4, 0.2], ...kind })], o);
  /** the back of his head, close to us; antlers that near would hide whoever is there, so then he is left out */
  const nape = (x: number, o: Part = {}): Actor[] => (antlers ? [] : [me(x, 'close', { view: 'b', look: 1, soft: 0.7, dark: 0.4, ...o })]);
  /** past his shoulder, at somebody on the right */
  const past = (place: PlaceId, who: Actor, o: FilmExtra = {}): Shot => on(place, [who, ...nape(0.09)], o);
  /** and the answer: past somebody's shoulder on the right, at him */
  const facing = (place: PlaceId, other: CastId, him: Part = {}, o: FilmExtra & { size?: Size } = {}): Shot => { const { size = 'near', ...rest } = o, hot = tipped(him); return on(place, [me(rigOf(other, 'b') === rigOf(other, 'f') ? 0.44 : 0.36, size, him), ...(rigOf(other, 'b') === rigOf(other, 'f') ? [] : [face(other, 0.92, 'close', { view: 'b', look: -1, soft: 0.7, dark: 0.45 })])], { ...hot, ...rest }); };
  /** the animal's own voice */
  const call = (at = 0, v = 1): Act => ({ do: 'cue', cue: `call:${a.id}`, at, v });
  return { a, ME, antlers, call, mind, mah, me, mate, meAt, meDoes, does, foot, talk, spent, race, bird, big, kneels, beside, fallen, lying, travel, stride, away, cross, alone, kind, loom, close2, heard, myHand, two, nape, past, facing, tall, low: a.name.toLowerCase() };
}
export type Kit = ReturnType<typeof kit>;
export type { ViewId };
