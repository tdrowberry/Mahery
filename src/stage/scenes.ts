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
  1: { image: bg('ch1'), side: 0.2, horizon: 0.4, key: [0.67, 0.58, 0.5], keyAt: [-0.52, 0.6, 0.61], bounce: [0.17, 0.14, 0.1], shade: 0.34, rays: 0.55, soft: 0.5, ambient: [1.02, 0.98, 0.94], rim: [0.9, 0.7, 0.47], rimBack: [0.28, 0.27, 0.38], rimDir: [0.35, 0.94], mist: [0.88, 0.73, 0.59], sun: [0.91, 0.67, 0.42], sunAt: [0.49, 0.2], shafts: 0.35, wind: 1.1, dim: 0.55, blades: 1, dark: [0.07, 0.055, 0.02], lift: [0.018, 0.008, 0.016], gain: [1.03, 1, 0.96], vignette: 0.5, air: 'pollen' },
  2: { image: bg('ch2'), side: 0.19, horizon: 0.5, key: [0.55, 0.61, 0.53], keyAt: [0.2, 0.83, 0.52], bounce: [0.07, 0.1, 0.07], shade: 0.16, rays: 0.5, soft: 0.45, ambient: [0.94, 0.98, 0.96], rim: [0.69, 0.9, 0.73], rimBack: [0.16, 0.23, 0.28], rimDir: [-0.1, 1], mist: [0.46, 0.56, 0.51], sun: [0.74, 0.91, 0.68], sunAt: [0.62, 0.02], shafts: 0.75, wind: 0.6, dim: 0.35, blades: 0.9, dark: [0.012, 0.03, 0.018], lift: [0, 0.012, 0.01], gain: [1.02, 1.05, 1], vignette: 0.55, air: 'fireflies' },
  3: { image: bg('ch3'), side: -0.24, horizon: 0.44, key: [0.67, 0.62, 0.59], keyAt: [-0.62, 0.56, 0.55], bounce: [0.09, 0.12, 0.09], shade: 0.3, rays: 0.4, soft: 0.5, ambient: [1.0, 1.0, 1.01], rim: [0.96, 0.87, 0.79], rimBack: [0.27, 0.34, 0.45], rimDir: [0.5, 0.86], mist: [0.5, 0.56, 0.54], sun: [0.8, 0.86, 0.8], sunAt: [0.5, 0.16], shafts: 0.3, wind: 0.9, dim: 0.5, blades: 1, dark: [0.02, 0.045, 0.022], lift: [0.004, 0.008, 0.02], gain: [1, 1, 1.02], vignette: 0.48, air: 'spray' },
  4: { image: bg('ch4'), side: 0.3, horizon: 0.42, key: [0.66, 0.66, 0.68], keyAt: [0.64, 0.46, 0.61], bounce: [0.23, 0.26, 0.33], shade: 0.34, rays: 0.4, soft: 0.4, ambient: [0.96, 0.97, 1.03], rim: [0.86, 0.92, 1], rimBack: [0.31, 0.4, 0.67], rimDir: [-0.6, 0.8], mist: [0.65, 0.68, 0.81], sun: [0.86, 0.9, 1], sunAt: [0.9, 0.25], shafts: 0.12, wind: 0.2, dim: 0.42, blades: 0, dark: [0.1, 0.13, 0.22], lift: [0.004, 0.008, 0.026], gain: [1, 1, 1.03], vignette: 0.52, air: 'snow' },
  5: { image: bg('ch5'), side: 0.19, horizon: 0.52, key: [0.51, 0.53, 0.7], keyAt: [-0.24, 0.82, 0.52], bounce: [0.06, 0.06, 0.11], shade: 0.15, rays: 0.5, soft: 0.45, ambient: [1.13, 1.13, 1.22], rim: [0.78, 0.78, 1.14], rimBack: [0.34, 0.23, 0.48], rimDir: [0.15, 1], mist: [0.25, 0.26, 0.4], sun: [0.48, 0.5, 0.86], sunAt: [0.36, 0.0], shafts: 0.8, wind: 0.7, dim: 0.2, blades: 0.9, dark: [0.012, 0.012, 0.035], lift: [0.012, 0.01, 0.034], gain: [1.12, 1.12, 1.16], vignette: 0.6, air: 'feathers' },
  6: { image: bg('ch6'), side: 0.24, horizon: 0.45, key: [0.74, 0.59, 0.5], keyAt: [0.54, 0.56, 0.63], bounce: [0.11, 0.1, 0.12], shade: 0.32, rays: 0.55, soft: 0.5, ambient: [0.95, 0.95, 1.01], rim: [1.08, 0.67, 0.43], rimBack: [0.23, 0.27, 0.48], rimDir: [0.3, 0.95], mist: [0.65, 0.47, 0.46], sun: [0.88, 0.53, 0.32], sunAt: [0.38, 0.34], shafts: 0.4, wind: 1, dim: 0.42, blades: 1, dark: [0.022, 0.018, 0.028], lift: [0.012, 0.006, 0.018], gain: [1.04, 1, 0.99], vignette: 0.58, air: 'embers' },
};

/** Yorrun is fought where the film finds him: at his fire, at night. */
export const CHIEFS_FIRE: SceneLook = { image: bg('ch6-fire'), rise: 0.04, horizon: 0.58, key: [0.76, 0.6, 0.49], keyAt: [0, 0.35, 0.94], bounce: [0.16, 0.11, 0.08], shade: 0.3, rays: 0.1, soft: 0.35, ambient: [0.85, 0.82, 0.91], rim: [1.12, 0.71, 0.43], rimBack: [0.27, 0.33, 0.57], rimDir: [0.4, 0.9], mist: [0.32, 0.21, 0.17], sun: [0.89, 0.57, 0.33], sunAt: [0.5, 0.52], shafts: 0, wind: 0.6, dim: 0.35, blades: 0, dark: [0.02, 0.014, 0.012], lift: [0.008, 0.005, 0.016], gain: [1.04, 1, 0.98], vignette: 0.55, air: 'embers' };

export const sceneFor = (encounterId: string, chapter: number): SceneLook => (encounterId === 'final-s2' ? CHIEFS_FIRE : SCENES[chapter] ?? SCENES[1]);
