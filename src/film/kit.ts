import type { AnimalDef, DialogueLine } from '../data/types';
import { PLACES, type PlaceId } from './looks';
import type { Act, Cam, Direction, Him, Shot } from './types';

// The words scenes are written in: who says what, and over which piece of film.

export type Beat = DialogueLine & Direction;
export type Clan = 'snake' | 'spider' | 'crocodile' | 'vulture' | 'raven';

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
  return { look: 'film', clip, cam: cam(from), to: cam(end), ms: 9000, ease: 'out', hand: 0.4, ...rest };
};

/** Everything that changes with the animal. */
export function kit(a: AnimalDef) {
  const mind = (text: string, d: Direction = {}): Beat => ({ speaker: a.name, text, who: 'mate', voice: 'mind', ...d });
  const mah = (text: string, d: Direction = {}): Beat => ({ speaker: 'Mahery', text, who: 'me', ...d });
  /** the animal, filmed: out of the dark, by day, at a fire, or in the snow */
  const beast = (kind: 'dark' | 'day' | 'night' | 'snow', o: FilmExtra = {}): Shot => film(`m-${a.id}-${kind}`, o);
  /** Mahery himself, half man and half this animal: as the bond is made, the morning after it, or at a fire */
  const hero = (kind: 'bond' | 'dawn' | 'fire', o: FilmExtra = {}): Shot => film(`h-${a.id}-${kind}`, o);
  /** either of them close, in the country the scene happens in: see PLACES in looks.ts */
  const at = (who: 'h' | 'm', place: PlaceId, o: FilmExtra): Shot => film(`${who}-${a.id}-cut`, { look: PLACES[place].look, place, ...o });
  const heroAt = (place: PlaceId, o: FilmExtra = {}): Shot => at('h', place, o);
  const beastAt = (place: PlaceId, o: FilmExtra = {}): Shot => at('m', place, o);
  /** the same Mahery with his back to us, standing or sitting in a wide shot: middle of his head, top of his hair, height */
  const him = (pose: 'back' | 'sit', x: number, y: number, h: number, o: Partial<Him> = {}): Him => ({ art: `h-${a.id}-${pose}`, x, y, h, ...o });
  /** the animal's own voice */
  const call = (at = 0, v = 1): Act => ({ do: 'cue', cue: `call:${a.id}`, at, v });
  return { a, call, mind, mah, beast, hero, heroAt, beastAt, him, low: a.name.toLowerCase() };
}
export type Kit = ReturnType<typeof kit>;
