// The language story scenes are written in. A scene is a list of beats; a beat is one line (or a
// silence), the piece of film it is said over, and what else happens while it is said.

import type { AmbientBed, CueName } from '../lib/score';
import type { LookId, PlaceId } from './looks';
import type { Actor, Key } from './puppets';

export type RGB = [number, number, number];
/** A framing inside the picture: x and y are the middle of the view, 0 to 1, and h is how much of its height shows. */
export interface Cam { x: number; y: number; h: number }
export interface Shot {
  /** which piece of drawn film (see footage.ts) */
  clip: string;
  /** who is in the shot, furthest away first (see puppets.ts), and the light they stand in */
  cast?: Actor[]; lit?: PlaceId;
  /** the endless line walks over the hill (see march.ts) */ march?: boolean;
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
  /** 1 is a memory: faded, soft at the edges, burnt with light */
  memory?: number; desat?: number;
  flip?: boolean;
  /** the camera is not level: degrees, and where it tips to by the end of the shot */ roll?: number; rollTo?: number;
  /** something dark, near the lens, along one edge of the picture (see Film.drawFore): -1 on the left, 1 on the right */
  /** on an upright phone it fills the screen, instead of keeping to the top of it */
  full?: boolean;
  fore?: { what: ForeId; side: -1 | 1 } | null;
}
/** tools/art/film-fore.py */
export type ForeId = 'grass' | 'reeds' | 'bare' | 'boughs' | 'rocks' | 'lodge' | 'drift';

export type Act = { at?: number } & (
  | { do: 'light'; x: number; y: number; n?: number; color?: RGB }
  /** drawn clouds: dust thrown up where something heavy comes down (x, y on the ground), or breath leaving a mouth; s is its size in the picture, and dir the way it goes */
  | { do: 'dust'; x: number; y: number; s?: number; n?: number; color?: RGB }
  | { do: 'puff'; /** out of whose mouth; the animal's if nobody is named */ who?: string; s?: number }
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
  /** the cuts inside the line: this long after it begins, in ms, the picture changes to this */
  then?: [number, Shot][];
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
