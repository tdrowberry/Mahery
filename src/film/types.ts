// The language story scenes are written in. A scene is a list of beats; a beat is one line (or a
// silence), what the camera does while it is said, and what happens in front of it.
//
// Distances are in people: 1 is the height of a man. x runs left to right with 0 in the middle, y
// up from the ground, d away from the camera (negative is nearer than the actors).

import type { AmbientBed, CueName } from '../lib/score';
import type { LookId } from './looks';

export type RGB = [number, number, number];
export type RGBA = [number, number, number, number];
export type Pose = 'fly' | 'guard' | 'reel' | 'stoop' | 'kneel' | 'fall' | 'down';

export interface ActorSpec {
  /** a drawing in public/art/film ('enemy-snake-side'), or 'body:' and a fighter that can move ('body:enemy-snake') */
  art: string;
  x: number; y?: number; d?: number;
  /** size against the usual size of this character */
  size?: number;
  /** 1 looks right */
  face?: 1 | -1;
  /** 0 is a silhouette; below 0 only the light in the eyes is left */
  dim?: number;
  /** 0 as drawn, 1 an old face: grey hair and lines (drawings seen from the front) */
  age?: number;
  /** paint across the eyes: colour and strength (drawings seen from the front) */
  mark?: RGBA;
  blur?: number; alpha?: number; tint?: RGBA; pose?: Pose;
  /** light in the eyes */
  glow?: number; glowColor?: RGB;
  lean?: number;
  /** head tilt and lowering, in degrees: positive bows it */
  bow?: number;
}
export interface PlateSpec {
  id: string;
  x?: number; y?: number; d?: number;
  /** height, in people */
  h: number;
  /** fixed to the frame instead of the ground: left/top corner as fractions of the picture; h is then a fraction of its height */
  pin?: [number, number];
  flip?: boolean; blur?: number; dim?: number; sway?: number; alpha?: number; turn?: number;
}
export interface Cam {
  x: number; y: number;
  /** how much height the picture takes in, in people */
  h: number;
  /** width that must stay in view on narrow screens */
  w?: number;
}
export interface Shot {
  look: LookId;
  /** footage: the shot is a piece of drawn film (see footage.ts). `cam` is then measured in the
   * picture itself: x and y are the middle of the view, 0 to 1, and h is how much of its height shows */
  clip?: string;
  cam: Cam;
  /** where the camera travels to, and how long it takes */
  to?: Cam; ms?: number; ease?: 'linear' | 'inOut' | 'out' | 'in';
  cast?: Record<string, ActorSpec>;
  plates?: PlateSpec[];
  fire?: { x: number; d?: number; s: number; y?: number; bare?: boolean }[];
  /** where the horizon sits on the screen, 0 top to 1 bottom: low for a big sky */
  hz?: number;
  /** the foreground is under water, out to this far away */
  pool?: number;
  /** which part of the painting is behind them, 0 left to 1 right, and how much closer it is brought */
  look2?: number; near?: number;
  /** extra wind in hair and cloaks */
  wind?: number;
  /** how the picture arrives */
  via?: 'cut' | 'dissolve' | 'black' | 'white'; viaMs?: number;
  /** softness of the background, 0 to 1; worked out from the framing if left alone */
  soft?: number;
  /** how unsteady the camera is held */
  hand?: number;
  /** the focus starts on whoever is nearest and finds the one who is speaking */
  rack?: boolean;
  memory?: number; rain?: number; snow?: number; desat?: number;
  flip?: boolean;
}

export type Act = { at?: number } & (
  | { do: 'move'; who: string; x?: number; y?: number; d?: number; ms: number; walk?: boolean }
  | { do: 'pose'; who: string; pose: Pose; ms?: number }
  | { do: 'clip'; who: string; clip: 'roar' | 'strike' | 'cast' | 'reel' }
  | { do: 'turn'; who: string; art?: string; face?: 1 | -1 }
  | { do: 'glow' | 'dim' | 'alpha' | 'dissolve' | 'bow' | 'lean' | 'blur'; who: string; v: number; ms?: number }
  | { do: 'fx'; fx: 'dust' | 'feathers' | 'embers' | 'burst' | 'splash' | 'leaves' | 'light' | 'ash'; x: number; y?: number; n?: number; color?: RGB }
  | { do: 'shake'; v: number }
  | { do: 'flash'; v: number; color?: RGB }
  | { do: 'fade'; v: number; ms: number; color?: RGB }
  | { do: 'cam'; to: Cam; ms: number; ease?: Shot['ease'] }
  | { do: 'desat'; v: number }
  | { do: 'cue'; cue: CueName; v?: number }
);

export interface Card { over?: string; title: string; sub?: string; style?: 'chapter' | 'title' | 'end' | 'fate' | 'thanks' }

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
