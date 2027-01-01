// A camp fire on nothing, two seconds that come round again: FILM=hearth, type png. move.py lays it into the painted places.
import { W, H, css, disc } from './engine.js';
import { flame, sparks } from './nature.js';
export const LENGTH = 3;
export const paint = (c, t) => { c.clearRect(0, 0, W, H); const q = Math.floor(t * 12 + .001) / 12 + 9, x = W / 2, y = H - 60, h = 420; for (const [dx, k, n, l] of [[-.2, .62, 1, -.1], [.2, .68, 2, .1], [0, 1, 3, 0], [-.08, .5, 4, .05], [.11, .46, 5, -.05]]) flame(c, x + dx * h, y, k * h, q, n * 3, l, 0); };
