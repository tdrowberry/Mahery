import type { RGB } from './types';

// How a shot is graded. The drawn film comes with its own light; these only lean it one way or
// another, and say what drifts through the air in front of it.

export interface Look { sat: number; tone: RGB; vignette: number; air: 'none' | 'embers' | 'feathers' | 'drift' | 'snow' }

export const LOOKS = {
  film: { sat: 1.04, tone: [1, 1, 1], vignette: 0.24, air: 'none' },
  filmNight: { sat: 1, tone: [1, 1, 1.02], vignette: 0.34, air: 'none' },
  filmFire: { sat: 1.04, tone: [1.02, 1, 0.98], vignette: 0.34, air: 'embers' },
  filmWood: { sat: 0.86, tone: [0.82, 0.94, 0.88], vignette: 0.36, air: 'drift' },
  filmRiver: { sat: 0.9, tone: [0.86, 0.96, 1.04], vignette: 0.3, air: 'none' },
  filmBlack: { sat: 0.82, tone: [0.8, 0.8, 1.08], vignette: 0.4, air: 'feathers' },
  // for the close shots of Mahery, which are drawn against an empty sky and are lent to every country
  filmSnow: { sat: 0.6, tone: [0.86, 0.95, 1.08], vignette: 0.3, air: 'snow' },
  filmMoon: { sat: 0.5, tone: [0.46, 0.6, 0.92], vignette: 0.44, air: 'snow' },
  filmCave: { sat: 0.76, tone: [0.56, 0.65, 0.7], vignette: 0.5, air: 'drift' },
  filmDusk: { sat: 0.92, tone: [0.98, 0.78, 0.92], vignette: 0.36, air: 'none' },
} satisfies Record<string, Look>;
export type LookId = keyof typeof LOOKS;
