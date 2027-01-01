// A sheet of figures to look at while drawing them: FILM=figs WHO=... node render.cjs
import { W, H } from './engine.js';
import { figure } from './fig.js';
import { FOLK } from './folk.js';
import { POSES } from './poses.js';
export const LENGTH = 1;
export const paint = (c, t) => { c.fillStyle = '#a9bd8c'; c.fillRect(0, 0, W, H); const L = (window.WHO || 'mahery-wolf:idle0,mahery-bear:idle0,mahery-wolf:claw2').split(','); L.forEach((s, i) => { const [w, p] = s.split(':'); c.save(); c.translate(W * (i + .45) / L.length, H - 30); const k = Math.min(.66, W / L.length / 720); c.scale(k, k); figure(c, FOLK[w], POSES[p], t); c.restore(); }); };
