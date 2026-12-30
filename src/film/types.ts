// The language story scenes are written in. A scene is a list of beats; a beat is one line (or a
// silence), the piece of film it is said over, and what else happens while it is said.

import type { AmbientBed, CueName } from '../lib/score';
import type { LookId, PlaceId } from './looks';
import type { Actor, Key } from './puppets';

export type RGB = [number, number, number];
/** A framing inside the picture: x and y are the middle of the view, 0 to 1, and h is how much of its height shows. */
export interface Cam { x: number; y: number; h: number }
/** Mahery, standing in a wide shot with his back to us. He is a different half-animal for every player, so
 * he is not part of the film: he is cut out, and put in front of it (or over the man who was drawn there). */
export interface Him {
  /** which cut-out (see data/cutouts.json) */
  art: string;
  /** the middle of his head, the top of his hair, and how tall he is from there to the ground, in the picture */
  x: number; y: number; h: number;
  /** the light he stands in, and the light that catches his edges */
  light?: RGB; rim?: RGB;
  /** above 0 he is nearer than the rest, and grows faster as the camera moves in */
  near?: number;
}
export interface Shot {
  /** which piece of drawn film (see footage.ts) */
  clip: string;
  him?: Him;
  /** the clip is a figure on its own, and this is the country it is stood in (see PLACES in looks.ts) */
  place?: PlaceId;
  /** who is in the shot, furthest away first (see puppets.ts), and the light they stand in */
  cast?: Actor[]; lit?: PlaceId;
  /** how much the country behind them moves with the camera: 1 when they stand on it, less when they are close to us */
  depth?: number; /** out of focus behind them, 0 to 1 */ blur?: number;
  /** what an upright phone should look at, where that is not the same for every use of the clip */
  at?: [number, number];
  look: LookId;
  /** where the camera starts, where it travels to, and how long it takes */
  cam: Cam; to: Cam; ms: number; ease: 'in' | 'inOut' | 'out';
  /** how the picture arrives */
  /** 'glide': still on the same picture, so the camera moves over to the new framing; from anywhere else it dissolves */
  via?: 'cut' | 'dissolve' | 'black' | 'white' | 'glide'; viaMs?: number;
  /** how unsteady the camera is held */
  hand?: number;
  /** 1 is a memory: faded, soft at the edges, burnt with light */
  memory?: number; desat?: number;
  flip?: boolean;
}

export type Act = { at?: number } & (
  | { do: 'light'; x: number; y: number; n?: number; color?: RGB }
  | { do: 'shake'; v: number }
  | { do: 'flash'; v: number; color?: RGB }
  | { do: 'fade'; v: number; ms: number; color?: RGB }
  | { do: 'cue'; cue: CueName; v?: number }
  /** one of the cast does something: see Key */
  | { do: 'pose'; who: string; key: Key }
);

export interface Card { over?: string; title: string; sub?: string; style?: 'chapter' | 'title' | 'end' | 'fate' | 'thanks'; /** the picture only fills its left half */ half?: boolean }

export interface Direction {
  /** which member of the cast is speaking */
  who?: string;
  shot?: Shot;
  acts?: Act[];
  card?: Card;
  /** how long a silent beat lasts, or the least time a spoken one stays, in ms */
  hold?: number;
  /** what is heard under the scene from here on */
  bed?: Partial<Record<AmbientBed, number>>;
  music?: 'theme' | 'camp' | 'none';
  /** the line is thought or remembered rather than said */
  voice?: 'over' | 'mind';
}
