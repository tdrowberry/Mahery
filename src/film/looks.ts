import type { RGB } from './types';

// How a shot is graded. The drawn film comes with its own light; these only lean it one way or
// another, and say what drifts through the air in front of it.

export interface Look { sat: number; tone: RGB; vignette: number; air: 'none' | 'embers' | 'feathers' | 'drift' | 'snow' }

export const LOOKS = {
  film: { sat: 1.04, tone: [1, 1, 1], vignette: 0.14, air: 'none' },
  filmNight: { sat: 1, tone: [1, 1, 1.02], vignette: 0.2, air: 'none' },
  /** eyes in the grass, and enough of the grass to know that it is there */
  dark: { sat: 1, tone: [1.75, 1.6, 1.4], vignette: 0.2, air: 'none' },
  /** a picture drawn at sunset, once the sun is gone */
  afterDark: { sat: 0.8, tone: [0.62, 0.7, 0.95], vignette: 0.14, air: 'none' },
  filmFire: { sat: 1.04, tone: [1.02, 1, 0.98], vignette: 0.2, air: 'embers' },
  filmWood: { sat: 1, tone: [0.97, 1, 0.97], vignette: 0.2, air: 'drift' },
  filmRiver: { sat: 1, tone: [0.97, 1, 1.02], vignette: 0.18, air: 'none' },
  filmBlack: { sat: 0.96, tone: [0.95, 0.94, 1.05], vignette: 0.22, air: 'feathers' },
  // what is in the air of a country, for the shots that are put together there (PLACES)
  inWood: { sat: 1, tone: [1, 1, 1], vignette: 0.18, air: 'drift' },
  inSnow: { sat: 1, tone: [1, 1, 1], vignette: 0.14, air: 'snow' },
  inFire: { sat: 1, tone: [1, 1, 1], vignette: 0.22, air: 'embers' },
  inBlack: { sat: 1, tone: [1, 1, 1], vignette: 0.2, air: 'feathers' },
} satisfies Record<string, Look>;
export type LookId = keyof typeof LOOKS;

/**
 * Where a close shot happens. Mahery and his animal are filmed once each, cut out of their picture
 * (`h-<animal>-cut`, `m-<animal>-cut`), and stood in front of the country they are in: the same rocks,
 * trees or tents as the wide shots around them, out of focus, with that country's light on them.
 */
export interface Place {
  /** the picture behind (public/art/movie/at-<place>.webp, made by tools/art/film-places.py) */
  pic: string;
  look: keyof typeof LOOKS;
  /** the light over the whole of them, along the edge that faces it, and which side it comes from (-1 left, 0 above, 1 right) */
  light: RGB; rim: RGB; side: number;
  /** how much of their own colour is left */
  sat: number;
  /** the air between them and us */
  haze: RGB;
  /** how strongly one side of a face is lit, how much mist or dust lies on the ground, and how much light falls through from above */
  key: number; mist: number; shaft: number;
}
const MIST: Record<string, number> = { gulch: 0.3, wood: 0.5, river: 0.55, ice: 0.4, icenight: 0.35, black: 0.45, ridge: 0.3, valley: 0.15, camp: 0.22, dawn: 0.3, grass: 0.3, riverfire: 0.3, blackfire: 0.25, campfire: 0.18, cave: 0.3 };
const SHAFT: Record<string, number> = { sunwood: 0.55, morning: 0.3, cave: 0.3, wood: 0.14, deep: 0.3 };
const place = (pic: string, look: Place['look'], light: RGB, rim: RGB, haze: RGB, sat = 1, side = 0): Place => ({ pic: `at-${pic}`, look, light, rim, haze, sat, side, key: /fire$|^tree$/.test(pic) ? 1 : 0.5, mist: MIST[pic] ?? 0, shaft: SHAFT[pic] ?? 0 });
export const PLACES = {
  gulch: place('gulch', 'film', [1.02, 0.92, 0.84], [0.5, 0.32, 0.12], [0.86, 0.5, 0.3], 1.0),
  cave: place('cave', 'inWood', [0.9, 0.96, 0.98], [0.32, 0.36, 0.26], [0.12, 0.17, 0.2], 0.94, -1),
  wood: place('wood', 'inWood', [0.88, 0.98, 0.95], [0.2, 0.28, 0.25], [0.5, 0.62, 0.58], 0.94),
  sunwood: place('sunwood', 'inWood', [0.98, 0.89, 0.75], [0.55, 0.44, 0.18], [0.7, 0.52, 0.2], 0.95),
  river: place('river', 'film', [0.9, 0.98, 0.96], [0.16, 0.22, 0.21], [0.36, 0.44, 0.42], 0.94),
  /** the river he learned to swim in */
  swim: place('swim', 'film', [1.0, 0.91, 0.75], [0.7, 0.52, 0.16], [0.86, 0.66, 0.24], 1.0),
  ice: place('ice', 'inSnow', [0.9, 0.96, 1.02], [0.16, 0.2, 0.24], [0.74, 0.82, 0.9], 0.94),
  icenight: place('icenight', 'inSnow', [0.69, 0.79, 0.98], [0.14, 0.24, 0.42], [0.04, 0.14, 0.34], 0.94),
  black: place('black', 'inBlack', [0.8, 0.77, 0.98], [0.26, 0.22, 0.42], [0.36, 0.3, 0.56], 0.94),
  ridge: place('ridge', 'film', [0.93, 0.8, 0.98], [0.48, 0.24, 0.4], [0.34, 0.16, 0.42], 0.94),
  valley: place('valley', 'film', [0.98, 0.88, 0.8], [0.5, 0.36, 0.16], [0.74, 0.54, 0.4], 0.98),
  morning: place('morning', 'film', [0.98, 0.95, 0.88], [0.46, 0.44, 0.26], [0.56, 0.66, 0.6], 0.95),
  camp: place('camp', 'film', [0.98, 0.87, 0.93], [0.42, 0.28, 0.18], [0.42, 0.32, 0.42], 0.94),
  gulchfire: place('gulchfire', 'inFire', [0.98, 0.79, 0.68], [0.8, 0.42, 0.14], [0.05, 0.07, 0.16], 0.94, -1),
  /** the river's bank at night; and the camp when that night is over */
  riverfire: place('riverfire', 'inFire', [0.98, 0.81, 0.72], [0.78, 0.42, 0.15], [0.03, 0.08, 0.13], 0.94, -1),
  dawn: place('dawn', 'film', [0.98, 0.89, 0.85], [0.5, 0.36, 0.24], [0.6, 0.46, 0.46], 0.94),
  icefire: place('icefire', 'inSnow', [0.98, 0.8, 0.72], [0.76, 0.42, 0.16], [0.04, 0.1, 0.26], 0.94, -1),
  campfire: place('campfire', 'inFire', [0.98, 0.78, 0.66], [0.85, 0.44, 0.14], [0.1, 0.07, 0.12], 0.94, -1),
  /** the grass he lay down in, before and after the sun came up; the river in the storm; a lone tree, years later; and the bottom of Drevik's river */
  grass: place('grass', 'filmNight', [0.72, 0.79, 0.98], [0.2, 0.28, 0.44], [0.05, 0.14, 0.34], 0.94),
  storm: place('storm', 'filmNight', [0.76, 0.84, 0.98], [0.3, 0.4, 0.55], [0.05, 0.1, 0.2], 0.94),
  tree: place('tree', 'inFire', [0.98, 0.8, 0.71], [0.8, 0.44, 0.16], [0.03, 0.09, 0.2], 0.94),
  deep: place('deep', 'inWood', [0.69, 0.98, 0.82], [0.3, 0.6, 0.4], [0.03, 0.2, 0.12], 0.94),
  blackfire: place('blackfire', 'inFire', [0.98, 0.77, 0.68], [0.8, 0.42, 0.16], [0.03, 0.05, 0.12], 0.94),
} satisfies Record<string, Place>;
export type PlaceId = keyof typeof PLACES;
