import { asset } from '../lib/asset';
import type { RGB } from './types';

// Every place in the story at the hour it is filmed. The paintings are all in daylight; what is
// written here turns them into night, rain, dusk or a white-out, and says how that light falls on
// the people standing in it.

export interface Look {
  image: string;
  /** where the far ground meets the sky in the painting, 0 top to 1 bottom */
  horizon: number;
  sat: number; gamma: number; tone: RGB; sky: RGB;
  stars: number; mist: RGB; mistA: number; wind: number; shafts: number; water: number;
  /** x and y in the painting, and how strongly it blooms */
  sun: RGB; sunAt: [number, number]; sunGlow: number;
  moon: [number, number, number];
  amb: RGB; key: RGB; keyDir: [number, number]; keyP: number; rim: RGB; rimDir: [number, number]; back: RGB;
  fog: RGB; fogD: number;
  lift: RGB; gain: RGB; vignette: number;
  air: 'none' | 'pollen' | 'fireflies' | 'embers' | 'ash' | 'feathers' | 'drift';
}
const bg = (id: string) => asset(id.startsWith('set-') ? `/art/film/${id}.webp` : `/art/backdrops/${id}.webp`);

const DAY: Omit<Look, 'image' | 'horizon'> = {
  sat: 1, gamma: 1.05, tone: [1, 1, 1], sky: [1, 1, 1], stars: 0, mist: [0.9, 0.8, 0.7], mistA: 0.35, wind: 1, shafts: 0.25, water: 0.6,
  sun: [1, 0.7, 0.4], sunAt: [0.4, 0.3], sunGlow: 0.25, moon: [0, 0, 0],
  amb: [0.62, 0.58, 0.58], key: [1, 0.82, 0.6], keyDir: [0.5, 0.6], keyP: 1, rim: [1, 0.72, 0.42], rimDir: [0.4, 0.9], back: [0.2, 0.22, 0.34],
  fog: [0.8, 0.66, 0.52], fogD: 0.05, lift: [0.01, 0.006, 0.014], gain: [1.02, 1, 0.98], vignette: 0.42, air: 'pollen',
};
const NIGHT: Partial<Look> = {
  sat: 0.5, gamma: 1.5, tone: [0.24, 0.31, 0.5], sky: [0.075, 0.115, 0.22], stars: 0.9, mist: [0.16, 0.21, 0.36], mistA: 0.4, wind: 0.8, shafts: 0, water: 0.4,
  sun: [0.45, 0.55, 0.9], sunGlow: 0, amb: [0.2, 0.25, 0.4], key: [0.5, 0.62, 1], keyDir: [-0.5, 0.7], keyP: 0.6, rim: [0.45, 0.6, 1.05], rimDir: [-0.5, 0.86], back: [0.1, 0.12, 0.24],
  fog: [0.07, 0.1, 0.2], fogD: 0.12, lift: [0.004, 0.007, 0.022], gain: [1.05, 1.05, 1.1], vignette: 0.6, air: 'none',
};
const look = (image: string, horizon: number, ...o: Partial<Look>[]): Look => Object.assign({ image: bg(image), horizon }, DAY, ...o) as Look;

export const LOOKS = {
  // ---- the fire the story is told at, and the road before it ----
  tellingFire: look('set-oak', 0.86, NIGHT, { sky: [0.1, 0.12, 0.27], tone: [0.16, 0.17, 0.26], amb: [0.12, 0.13, 0.22], keyP: 0.2, air: 'embers' }),
  tellingDawn: look('set-oak', 0.86, { gamma: 1.2, sat: 0.9, tone: [0.75, 0.68, 0.72], sky: [1.02, 0.86, 0.84], mist: [0.95, 0.72, 0.62], mistA: 0.75, sun: [1, 0.62, 0.36], sunAt: [0.72, 0.8], sunGlow: 0.5, shafts: 0.35, amb: [0.42, 0.38, 0.46], key: [1, 0.66, 0.42], keyP: 0.8, rim: [1.2, 0.7, 0.4], rimDir: [0.8, 0.5] }),
  title: look('set-peak', 0.84, { gamma: 1.3, sat: 1.02, tone: [0.7, 0.6, 0.7], sky: [1.02, 0.74, 0.72], mist: [0.98, 0.66, 0.5], mistA: 1, sun: [1, 0.56, 0.3], sunAt: [0.24, 0.6], sunGlow: 0.6, shafts: 0.12, amb: [0.2, 0.17, 0.23], key: [1, 0.55, 0.3], keyP: 0.5, keyDir: [-0.7, 0.4], rim: [1.35, 0.68, 0.34], rimDir: [-0.7, 0.7], fog: [0.7, 0.42, 0.36], fogD: 0.03, vignette: 0.55, air: 'embers' }),
  roadDusk: look('set-bend', 0.38, { gamma: 1.3, tone: [0.82, 0.62, 0.6], sky: [1, 0.72, 0.62], mist: [0.86, 0.5, 0.42], mistA: 0.6, sun: [1, 0.48, 0.24], sunAt: [0.3, 0.32], sunGlow: 0.35, shafts: 0.1, amb: [0.34, 0.27, 0.32], key: [1, 0.5, 0.28], keyP: 0.8, keyDir: [-0.6, 0.4], rim: [1.2, 0.56, 0.28], rimDir: [-0.6, 0.8], fog: [0.6, 0.34, 0.3] }),
  roadNight: look('set-oak', 0.86, NIGHT, { moon: [0.76, 0.2, 0.034], stars: 1.1, air: 'fireflies' }),
  bonding: look('set-path', 0.5, NIGHT, { sat: 0.55, gamma: 1.35, tone: [0.34, 0.44, 0.7], sky: [0.22, 0.32, 0.6], stars: 0, mist: [0.34, 0.46, 0.74], mistA: 1.15, shafts: 0.9, sun: [0.55, 0.72, 1.1], sunAt: [0.34, 0.02], sunGlow: 0.22, amb: [0.44, 0.5, 0.68], key: [1, 0.86, 0.72], keyP: 0.75, keyDir: [0.6, 0.5], rim: [0.66, 0.88, 1.5], rimDir: [-0.35, 0.95], fog: [0.2, 0.28, 0.5], fogD: 0.1, vignette: 0.6, air: 'fireflies' }),
  roadDawn: look('set-bend', 0.38, { gamma: 1.2, tone: [0.9, 0.8, 0.8], sky: [0.94, 0.84, 0.84], mist: [1, 0.86, 0.72], mistA: 0.9, sun: [1, 0.76, 0.5], sunAt: [0.35, 0.3], sunGlow: 0.3, shafts: 0.12 }),
  // ---- the clan, then and now ----
  clanNight: look('ch6', 0.52, NIGHT, { sky: [0.14, 0.1, 0.2], tone: [0.26, 0.2, 0.28], amb: [0.13, 0.11, 0.18], rim: [0.6, 0.4, 0.5], keyP: 0.2, stars: 0.6, mist: [0.24, 0.14, 0.18], fog: [0.1, 0.06, 0.09], air: 'embers' }),
  clanRain: look('set-bend', 0.38, { sat: 0.35, gamma: 1.55, tone: [0.44, 0.5, 0.58], sky: [0.5, 0.56, 0.64], mist: [0.42, 0.47, 0.54], mistA: 1, sunGlow: 0, shafts: 0, water: 0, amb: [0.36, 0.41, 0.5], key: [0.62, 0.72, 0.86], keyP: 0.55, keyDir: [0.2, 0.9], rim: [0.66, 0.78, 0.95], rimDir: [0.2, 1], back: [0.2, 0.24, 0.32], fog: [0.34, 0.39, 0.46], fogD: 0.14, lift: [0.004, 0.008, 0.016], gain: [1, 1.02, 1.05], vignette: 0.55, air: 'none' }),
  camp: look('ch6', 0.52, { sat: 0.9, gamma: 1.18, tone: [0.92, 0.83, 0.82], sky: [0.98, 0.8, 0.7], mist: [0.78, 0.5, 0.42], mistA: 0.55, sun: [1, 0.42, 0.16], sunAt: [0.72, 0.3], sunGlow: 0.35, shafts: 0.3, amb: [0.46, 0.36, 0.36], key: [1, 0.58, 0.34], keyDir: [0.7, 0.4], rim: [1.2, 0.54, 0.24], rimDir: [0.6, 0.8], fog: [0.6, 0.28, 0.2], vignette: 0.52, air: 'embers' }),
  campNight: look('ch6', 0.52, NIGHT, { sky: [0.2, 0.1, 0.14], tone: [0.3, 0.2, 0.22], amb: [0.21, 0.16, 0.2], key: [1, 0.5, 0.24], keyP: 0.7, rim: [0.9, 0.44, 0.26], rimDir: [0.4, 0.9], stars: 0.55, mist: [0.36, 0.15, 0.13], fog: [0.13, 0.06, 0.07], air: 'embers' }),
  // ---- chapter one: the gulch ----
  gulch: look('ch1', 0.4, { gamma: 1.12, tone: [1, 0.86, 0.72], sun: [1, 0.66, 0.3], sunAt: [0.34, 0.28], mist: [0.95, 0.72, 0.5] }),
  gulchLow: look('set-bend', 0.38, { gamma: 1.2, tone: [1, 0.78, 0.58], sky: [1.04, 0.82, 0.62], sun: [1, 0.6, 0.26], sunAt: [0.62, 0.26], sunGlow: 0.4, rimDir: [0.7, 0.6] }),
  hollow: look('ch1', 0.4, { gamma: 1.36, sat: 0.92, tone: [0.92, 0.7, 0.54], sky: [1, 0.72, 0.5], sunAt: [0.34, 0.28], sunGlow: 0.35, mistA: 0.55, amb: [0.42, 0.36, 0.38], keyP: 1.1, key: [1, 0.72, 0.42] }),
  gulchNight: look('ch1', 0.4, NIGHT, { sat: 0.6, tone: [0.42, 0.45, 0.64], sky: [0.12, 0.16, 0.32], amb: [0.24, 0.26, 0.4], keyP: 0.25, stars: 1, moon: [0.7, 0.12, 0.03], air: 'embers' }),
  // ---- chapter two: the web ----
  webNight: look('ch2', 0.5, NIGHT, { sat: 0.5, gamma: 1.5, tone: [0.32, 0.5, 0.52], sky: [0.14, 0.24, 0.28], stars: 0, mist: [0.24, 0.37, 0.37], mistA: 0.9, amb: [0.22, 0.31, 0.34], keyP: 0.25, rim: [0.4, 0.7, 0.72], fog: [0.07, 0.12, 0.13], air: 'embers' }),
  webWood: look('ch2', 0.5, { sat: 0.7, gamma: 1.3, tone: [0.72, 0.86, 0.8], mist: [0.5, 0.62, 0.56], mistA: 0.95, wind: 0.4, shafts: 0.7, sun: [0.74, 0.95, 0.72], sunAt: [0.62, 0.02], sunGlow: 0.1, amb: [0.42, 0.5, 0.48], key: [0.76, 0.95, 0.82], keyP: 0.75, keyDir: [0.2, 0.9], rim: [0.66, 0.95, 0.76], rimDir: [0.1, 1], back: [0.12, 0.2, 0.24], fog: [0.36, 0.46, 0.42], fogD: 0.14, lift: [0, 0.01, 0.01], vignette: 0.55, air: 'drift' }),
  webHollow: look('set-pool', 0.48, { sat: 0.55, gamma: 1.6, tone: [0.56, 0.68, 0.72], mist: [0.36, 0.45, 0.46], mistA: 0.9, wind: 0.25, shafts: 0.4, sun: [0.7, 0.86, 0.9], sunAt: [0.5, 0], sunGlow: 0.05, amb: [0.28, 0.34, 0.38], key: [0.66, 0.84, 0.92], keyP: 0.75, keyDir: [0.1, 1], rim: [0.62, 0.84, 0.94], rimDir: [0.1, 1], back: [0.12, 0.14, 0.24], fog: [0.2, 0.26, 0.28], fogD: 0.18, lift: [0.002, 0.008, 0.014], vignette: 0.64, air: 'drift' }),
  webLight: look('set-path', 0.5, { sat: 1, gamma: 1.05, tone: [1.02, 1, 0.84], mist: [0.86, 0.9, 0.7], mistA: 0.6, wind: 0.8, shafts: 1.15, sun: [1, 0.92, 0.62], sunAt: [0.28, 0.02], sunGlow: 0.3, amb: [0.52, 0.55, 0.48], key: [1, 0.94, 0.7], keyDir: [-0.4, 0.8], rim: [1, 0.95, 0.66], rimDir: [-0.4, 0.9], fog: [0.6, 0.64, 0.46], fogD: 0.09, vignette: 0.45, air: 'pollen' }),
  // ---- chapter three: the river ----
  river: look('ch3', 0.5, { gamma: 1.12, tone: [0.94, 0.95, 1], mist: [0.78, 0.78, 0.84], mistA: 0.95, water: 1.1, sun: [1, 0.82, 0.74], sunAt: [0.12, 0.22], amb: [0.54, 0.57, 0.62], key: [1, 0.9, 0.82], keyDir: [-0.6, 0.6], rim: [1, 0.86, 0.76], rimDir: [-0.6, 0.8], back: [0.24, 0.34, 0.5], fog: [0.62, 0.64, 0.7], fogD: 0.1, lift: [0.002, 0.008, 0.02], gain: [1, 1, 1.02] }),
  riverDeep: look('set-meadow', 0.38, { sat: 0.62, gamma: 1.5, tone: [0.6, 0.72, 0.8], sky: [0.66, 0.7, 0.78], mist: [0.5, 0.58, 0.64], mistA: 1.15, water: 1.3, sun: [0.8, 0.9, 1], sunAt: [0.3, 0.1], sunGlow: 0.08, shafts: 0.1, amb: [0.34, 0.4, 0.48], key: [0.76, 0.88, 1], keyP: 0.75, keyDir: [-0.3, 0.8], rim: [0.72, 0.86, 1], rimDir: [-0.4, 0.9], back: [0.16, 0.24, 0.34], fog: [0.38, 0.45, 0.52], fogD: 0.14, lift: [0, 0.008, 0.02], vignette: 0.56, air: 'none' }),
  farBank: look('set-meadow', 0.38, { gamma: 1.05, tone: [1, 0.95, 0.9], mist: [0.96, 0.88, 0.8], mistA: 0.7, water: 1.4, sun: [1, 0.8, 0.56], sunAt: [0.22, 0.1], sunGlow: 0.35, shafts: 0.35, rimDir: [-0.5, 0.8] }),
  riverNight: look('ch3', 0.5, NIGHT, { tone: [0.36, 0.44, 0.66], sky: [0.12, 0.16, 0.33], amb: [0.23, 0.26, 0.4], keyP: 0.25, stars: 1.15, water: 1, mist: [0.2, 0.26, 0.42], mistA: 0.9, air: 'embers' }),
  riverbed: look('set-pool', 0.48, { sat: 0.5, gamma: 1.5, tone: [0.44, 0.9, 0.92], sky: [0.3, 0.7, 0.74], mist: [0.18, 0.46, 0.48], mistA: 0.5, wind: 1.6, shafts: 1.5, water: 0, sun: [0.55, 1, 0.95], sunAt: [0.46, 0], sunGlow: 0.25, amb: [0.24, 0.44, 0.46], key: [0.6, 1, 0.94], keyP: 0.6, keyDir: [0.1, 1], rim: [0.5, 0.95, 0.9], rimDir: [0.1, 1], back: [0.05, 0.16, 0.2], fog: [0.08, 0.27, 0.3], fogD: 0.2, lift: [0, 0.014, 0.018], gain: [0.96, 1.04, 1.04], vignette: 0.75, air: 'drift' }),
  // ---- chapter four: the ice ----
  ice: look('ch4', 0.3, { sat: 0.72, gamma: 1.05, tone: [0.9, 0.94, 1.02], mist: [0.72, 0.78, 0.92], mistA: 0.8, water: 0, wind: 0.2, shafts: 0.05, sun: [1, 0.68, 0.6], sunAt: [0.9, 0.22], sunGlow: 0.2, amb: [0.5, 0.56, 0.7], key: [1, 0.82, 0.78], keyDir: [0.7, 0.4], rim: [1, 0.72, 0.68], rimDir: [0.6, 0.8], back: [0.26, 0.38, 0.72], fog: [0.62, 0.7, 0.86], fogD: 0.12, lift: [0.002, 0.008, 0.026], gain: [1, 1, 1.03], vignette: 0.48, air: 'none' }),
  iceStorm: look('set-floe', 0.14, { sat: 0.4, gamma: 1.2, tone: [0.76, 0.84, 0.96], sky: [0.7, 0.74, 0.84], mist: [0.74, 0.8, 0.92], mistA: 1.7, water: 0, wind: 0.2, shafts: 0, sunGlow: 0, amb: [0.48, 0.55, 0.7], key: [0.84, 0.9, 1], keyP: 0.5, keyDir: [0.3, 0.9], rim: [0.8, 0.9, 1.1], rimDir: [0.4, 0.9], back: [0.24, 0.32, 0.56], fog: [0.68, 0.75, 0.88], fogD: 0.26, lift: [0.004, 0.01, 0.028], gain: [1, 1.01, 1.04], vignette: 0.5, air: 'none' }),
  iceNight: look('set-ridge', 0.06, NIGHT, { gamma: 1.35, tone: [0.4, 0.5, 0.8], water: 0, wind: 0.1, amb: [0.26, 0.33, 0.55], key: [0.6, 0.74, 1.1], keyP: 0.8, rim: [0.6, 0.78, 1.25], fog: [0.2, 0.27, 0.46], fogD: 0.14, mist: [0.3, 0.38, 0.6], mistA: 0.7 }),
  iceNightFire: look('ch4', 0.3, NIGHT, { gamma: 1.3, tone: [0.38, 0.48, 0.78], sky: [0.14, 0.2, 0.4], water: 0, wind: 0.1, stars: 1, amb: [0.26, 0.31, 0.5], keyP: 0.3, rim: [0.5, 0.66, 1.1], fog: [0.14, 0.19, 0.34], mist: [0.24, 0.31, 0.52], mistA: 0.7, air: 'embers' }),
  // ---- chapter five: the black canopy ----
  blackWood: look('ch5', 0.52, { sat: 0.7, gamma: 1.2, tone: [0.78, 0.8, 1.1], mist: [0.24, 0.26, 0.48], mistA: 0.9, wind: 0.6, shafts: 0.7, sun: [0.5, 0.55, 1], sunAt: [0.36, 0], sunGlow: 0.06, amb: [0.36, 0.38, 0.56], key: [0.66, 0.72, 1.15], keyP: 0.8, keyDir: [-0.2, 1], rim: [0.72, 0.76, 1.3], rimDir: [-0.2, 1], back: [0.24, 0.14, 0.38], fog: [0.14, 0.15, 0.3], fogD: 0.18, lift: [0.008, 0.008, 0.03], gain: [1.08, 1.08, 1.14], vignette: 0.62, air: 'feathers' }),
  perch: look('set-peak', 0.84, NIGHT, { gamma: 1.35, tone: [0.28, 0.32, 0.56], sky: [0.16, 0.2, 0.42], moon: [0.45, 0.17, 0.075], stars: 0.8, mist: [0.24, 0.28, 0.5], mistA: 0.9, amb: [0.24, 0.27, 0.46], key: [0.7, 0.78, 1.15], keyP: 0.9, keyDir: [0.5, 0.7], rim: [0.75, 0.88, 1.4], rimDir: [0.5, 0.86], fog: [0.13, 0.16, 0.32], air: 'feathers' }),
  blackFire: look('ch5', 0.52, NIGHT, { sat: 0.5, gamma: 1.3, tone: [0.46, 0.46, 0.8], sky: [0.2, 0.21, 0.44], stars: 0, mist: [0.18, 0.18, 0.38], mistA: 0.9, amb: [0.22, 0.21, 0.35], keyP: 0.25, rim: [0.5, 0.52, 0.98], fog: [0.06, 0.06, 0.14], fogD: 0.1, vignette: 0.66, air: 'embers' }),
  blackDawn: look('ch5', 0.52, { sat: 0.8, gamma: 1.2, tone: [0.9, 0.8, 0.9], mist: [0.7, 0.56, 0.6], mistA: 1, wind: 0.5, shafts: 1.1, sun: [1, 0.72, 0.52], sunAt: [0.4, 0.05], sunGlow: 0.2, amb: [0.42, 0.38, 0.46], key: [1, 0.76, 0.56], rim: [1, 0.72, 0.5], fog: [0.4, 0.33, 0.38], fogD: 0.12, vignette: 0.6, air: 'ash' }),
  // ---- the new fire ----
  newFire: look('set-meadow', 0.38, NIGHT, { sky: [0.14, 0.17, 0.32], tone: [0.26, 0.3, 0.4], amb: [0.16, 0.17, 0.26], keyP: 0.25, stars: 0.8, water: 0.9, air: 'embers' }),
  newMorning: look('set-meadow', 0.38, { gamma: 1.1, tone: [1, 0.92, 0.86], mist: [1, 0.86, 0.74], mistA: 1, water: 1.3, sun: [1, 0.74, 0.46], sunAt: [0.2, 0.08], sunGlow: 0.45, shafts: 0.5, rimDir: [-0.6, 0.7], keyDir: [-0.6, 0.5] }),
  // ---- nowhere at all ----
  // ---- drawn film comes with its own light; these only lean it one way or another ----
  film: look('set-oak', 0.86, { sat: 1.04, tone: [1, 1, 1], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.24, air: 'none' }),
  filmNight: look('set-oak', 0.86, { sat: 1, tone: [1, 1, 1.02], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.34, air: 'none' }),
  filmFire: look('set-oak', 0.86, { sat: 1.04, tone: [1.02, 1, 0.98], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.34, air: 'embers' }),
  filmWood: look('set-oak', 0.86, { sat: 0.86, tone: [0.82, 0.94, 0.88], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.36, air: 'drift' }),
  filmRiver: look('set-oak', 0.86, { sat: 0.9, tone: [0.86, 0.96, 1.04], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.3, air: 'none' }),
  filmBlack: look('set-oak', 0.86, { sat: 0.82, tone: [0.8, 0.8, 1.08], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.4, air: 'feathers' }),
  void: look('set-oak', 0.86, NIGHT, { gamma: 3, tone: [0.01, 0.008, 0.012], sky: [0.008, 0.007, 0.012], stars: 0, mistA: 0, amb: [0.62, 0.52, 0.46], key: [1, 0.7, 0.44], keyP: 0.5, rim: [1, 0.7, 0.46], vignette: 0.5, air: 'none' }),
  black: look('set-oak', 0.86, NIGHT, { gamma: 3, tone: [0.012, 0.01, 0.014], sky: [0.008, 0.007, 0.012], stars: 0, mistA: 0, amb: [0.06, 0.05, 0.07], key: [1, 0.6, 0.3], keyP: 0.1, rim: [0.34, 0.22, 0.16], rimDir: [0.3, 1], back: [0.06, 0.05, 0.09], fog: [0.01, 0.008, 0.012], vignette: 0.4, air: 'none' }),
} satisfies Record<string, Look>;
export type LookId = keyof typeof LOOKS;
