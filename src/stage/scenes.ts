import { asset } from '../lib/asset';

type RGB = [number, number, number];

/** How each chapter's battlefield is lit, and what drifts through its air. */
export interface SceneLook {
  image: string;
  /** where the far ground meets the sky, 0 top to 1 bottom */
  horizon: number;
  /** how far the picture is lifted, so that everyone stands on open ground */
  rise?: number;
  /** an upright phone sees only a quarter of the picture: how far from its middle that quarter lies */
  side?: number;
  /** a fire in the picture: where it burns, and how tall a man would be beside it, as fractions */
  fire?: RGB;
  ambient: RGB; rim: RGB; rimBack: RGB; rimDir: [number, number];
  /** the light that models them, where it comes from (right, up, towards us), and what the ground throws back */
  key: RGB; keyAt: RGB; bounce: RGB;
  /** how long the shadows are, how strong the sun's rays, how soft the distance */
  shade: number; rays: number; soft: number;
  mist: RGB; sun: RGB; sunAt: [number, number]; shafts: number; wind: number;
  dim: number; blades: number; dark: RGB;
  lift: RGB; gain: RGB; vignette: number;
  air: 'pollen' | 'fireflies' | 'spray' | 'snow' | 'feathers' | 'embers';
}

const bg = (id: string) => asset(`/art/backdrops/${id}.webp`);

export const SCENES: Record<number, SceneLook> = {
  1: { image: bg('ch1'), side: 0.2, horizon: 0.4, key: [0.67, 0.58, 0.5], keyAt: [-0.52, 0.6, 0.61], bounce: [0.17, 0.14, 0.1], shade: 0.34, rays: 0.17, soft: 0.12, ambient: [1.06, 0.95, 0.86], rim: [0.9, 0.7, 0.47], rimBack: [0.28, 0.27, 0.38], rimDir: [0.35, 0.94], mist: [0.88, 0.73, 0.59], sun: [0.91, 0.67, 0.42], sunAt: [0.49, 0.2], shafts: 0.12, wind: 1.1, dim: 0.1, blades: 1, dark: [0.07, 0.055, 0.02], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'pollen' },
  2: { image: bg('ch2'), side: 0.19, horizon: 0.5, key: [0.55, 0.61, 0.53], keyAt: [0.2, 0.83, 0.52], bounce: [0.07, 0.1, 0.07], shade: 0.16, rays: 0.15, soft: 0.12, ambient: [0.88, 1, 0.92], rim: [0.69, 0.9, 0.73], rimBack: [0.16, 0.23, 0.28], rimDir: [-0.1, 1], mist: [0.72, 0.86, 0.8], sun: [0.74, 0.91, 0.68], sunAt: [0.62, 0.02], shafts: 0.26, wind: 0.6, dim: 0.1, blades: 0.9, dark: [0.012, 0.03, 0.018], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'fireflies' },
  3: { image: bg('ch3'), side: -0.24, horizon: 0.33, key: [0.67, 0.62, 0.59], keyAt: [-0.62, 0.56, 0.55], bounce: [0.09, 0.12, 0.09], shade: 0.3, rays: 0.12, soft: 0.12, ambient: [0.96, 1.01, 0.94], rim: [0.96, 0.87, 0.79], rimBack: [0.27, 0.34, 0.45], rimDir: [0.5, 0.86], mist: [0.8, 0.89, 0.84], sun: [0.8, 0.86, 0.8], sunAt: [0.5, 0.16], shafts: 0.10, wind: 0.9, dim: 0.1, blades: 1, dark: [0.02, 0.045, 0.022], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'spray' },
  4: { image: bg('ch4'), side: 0.3, horizon: 0.42, key: [0.66, 0.66, 0.68], keyAt: [0.64, 0.46, 0.61], bounce: [0.23, 0.26, 0.33], shade: 0.34, rays: 0.12, soft: 0.12, ambient: [0.93, 0.98, 1.07], rim: [0.86, 0.92, 1], rimBack: [0.31, 0.4, 0.67], rimDir: [-0.6, 0.8], mist: [0.65, 0.68, 0.81], sun: [0.86, 0.9, 1], sunAt: [0.9, 0.25], shafts: 0.04, wind: 0.2, dim: 0.1, blades: 0, dark: [0.1, 0.13, 0.22], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'snow' },
  5: { image: bg('ch5'), side: 0.19, horizon: 0.52, key: [0.51, 0.53, 0.7], keyAt: [-0.24, 0.82, 0.52], bounce: [0.06, 0.06, 0.11], shade: 0.15, rays: 0.15, soft: 0.12, ambient: [0.9, 0.86, 1.1], rim: [0.78, 0.78, 1.14], rimBack: [0.34, 0.23, 0.48], rimDir: [0.15, 1], mist: [0.64, 0.58, 0.88], sun: [0.48, 0.5, 0.86], sunAt: [0.36, 0.0], shafts: 0.28, wind: 0.7, dim: 0.1, blades: 0.9, dark: [0.012, 0.012, 0.035], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'feathers' },
  6: { image: bg('ch6'), side: 0.24, horizon: 0.45, key: [0.74, 0.59, 0.5], keyAt: [0.54, 0.56, 0.63], bounce: [0.11, 0.1, 0.12], shade: 0.32, rays: 0.17, soft: 0.12, ambient: [1.03, 0.92, 0.93], rim: [1.08, 0.67, 0.43], rimBack: [0.23, 0.27, 0.48], rimDir: [0.3, 0.95], mist: [0.65, 0.47, 0.46], sun: [0.88, 0.53, 0.32], sunAt: [0.38, 0.34], shafts: 0.14, wind: 1, dim: 0.1, blades: 1, dark: [0.022, 0.018, 0.028], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'embers' },
};

/** Yorrun is fought where the film finds him: at his fire, at night. */
export const CHIEFS_FIRE: SceneLook = { image: bg('ch6-fire'), fire: [0.5, 0.696, 0.12], horizon: 0.5, key: [0.76, 0.6, 0.49], keyAt: [0, 0.35, 0.94], bounce: [0.16, 0.11, 0.08], shade: 0.3, rays: 0.03, soft: 0.12, ambient: [1.02, 0.82, 0.76], rim: [1.12, 0.71, 0.43], rimBack: [0.27, 0.33, 0.57], rimDir: [0.4, 0.9], mist: [0.32, 0.21, 0.17], sun: [0.89, 0.57, 0.33], sunAt: [0.5, 0.52], shafts: 0.00, wind: 0.6, dim: 0.1, blades: 0, dark: [0.02, 0.014, 0.012], lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.16, air: 'embers' };

export const sceneFor = (encounterId: string, chapter: number): SceneLook => (encounterId === 'final-s2' ? CHIEFS_FIRE : SCENES[chapter] ?? SCENES[1]);
