// Heads, turned three quarters to the right, drawn for the figures in fig.js. 0,0 is where the neck goes in; a head is about 190 tall.
import { shape, disc, css, mix, lerp, clamp, noise } from './engine.js';
import { INK, mass, line } from './fig.js';
import { fur } from './wolf.js';
const P2 = (p, k = .5) => { const q = new Path2D(); shape(q, p, true, k); return q; };
/** f: brow -1..1, lids 0..1.2, jaw 0..1, gaze -1..1, smile. */
export const human = (c, f, t, o) => {
  const b = f.brow ?? .6, lid = f.lids ?? 1, j = (f.jaw || 0) * 26, g = f.gaze || 0, m = f.smile || 0, S = o.skin, D = o.skinD, wv = (k) => noise(t * 1.4 + k, k) * 10 + (f.wind || 0) * 30;
  if (o.hairBack) o.hairBack(c, t, wv, f);
  const face = [[-46, -60], [-52, -120], [-20, -178], [36, -184], [72, -160], [80, -126], [84, -106], [82, -84], [80, -56 + j * .3], [72, -26 + j], [48, -4 + j], [18, -6 + j * .7], [-20, -26]];
  mass(c, [[face, S, D]], [[[-90, -200], [-6, -200], [2, -120], [-14, -66], [14, -32], [30, 10 + j], [-90, 20]], [[-10, -200], [110, -200], [90, -146], [40, -150], [0, -132]]], 6.5); // hair throws its shade on the brow
  // an ear
  mass(c, [[o.ear || [[-28, -112], [-44, -104], [-42, -78], [-26, -64], [-16, -84]], S, D]], [[[-60, -60], [-20, -60], [-30, -90], [-60, -90]]], 5); line(c, [[-34, -98], [-26, -88], [-30, -76]], 3);
  // eyes: the near one, and what shows of the far one
  for (const [x, w, far] of [[24, 23, 0], [69, 12, 1]]) { const y = -94, h = 11 * lid, top = [[x - w, y + 4], [x - w * .4, y - h], [x + w * .45, y - h * .95], [x + w, y + 1]], low = [[x + w * .5, y + 8], [x - w * .3, y + 9]], eye = [...top, ...low]; if (lid > .12) { c.save(); c.clip(P2(eye, .5)); c.fillStyle = '#f6eddc'; c.fillRect(x - 40, y - 40, 80, 80); const ix = x + 3 + g * 8 - far * 2; disc(c, ix, y, 9.4, INK); disc(c, ix, y, 8.2, o.iris || '#6a3a1e'); disc(c, ix, y + .5, 4, '#0c0708'); disc(c, ix + 3, y - 3.6, 2.5, '#fff'); c.fillStyle = css('#2a1614', .35); c.fillRect(x - 40, y - 40, 80, 40 - h * .45); c.restore(); } line(c, top, 6.5); line(c, [[x - w * .5, y + 9 * Math.max(.3, lid)], [x + w * .1, y + 10], [x + w * .6, y + 8]], 2.6, css(INK, .7));
    const by = y - 22 - (b < 0 ? -b * 7 : 0), inn = far ? x - w : x + w, out = far ? x + w : x - w; line(c, [[out - (far ? -2 : 6), by + 4 + b * -2], [lerp(out, inn, .5), by - 6 + b * 3], [inn + (far ? -2 : 3), by + b * 9]], 11, o.hair || '#241a18'); }
  // nose, mouth, cheek
  line(c, [[56, -92], [62, -72], [66, -62], [56, -57]], 4); line(c, [[44, -62], [40, -56], [45, -52]], 3.4, css(INK, .7)); if (o.paint) o.paint(c, j);
  if (j > 3) { c.fillStyle = INK; c.fill(P2([[34, -36], [56, -40], [72, -36], [68, -28 + j * .8], [50, -24 + j], [36, -28 + j * .7]], .5)); c.fillStyle = '#f2e8da'; c.fill(P2([[38, -35], [56, -38], [69, -35], [66, -29], [40, -28]], .4)); c.fillStyle = '#a8484a'; c.fill(P2([[42, -26 + j * .7], [54, -30 + j * .7], [64, -27 + j * .6], [52, -24 + j * .9]], .5)); if (o.fangs) for (const x of [42, 63]) { c.fillStyle = '#fff'; c.fill(P2([[x - 4, -34], [x + 4, -35], [x, -18, 1]], .4)); } } else { line(c, [[34, -34 - m * 6], [52, -37 + m * 2], [72, -36 - m * 4]], 4.6); line(c, [[46, -24], [55, -22], [63, -25]], 3, css(INK, .55)); }
  if (o.hairFront) o.hairFront(c, t, wv, f);
};
const lock = (c, p, col, dark, hi) => { mass(c, [[p, col, dark]], [], 6, .5); };
/** long black hair, parted, with two feathers: the boy he was */
export const longHair = { hair: '#2a2124',
  hairBack: (c, t, wv) => { const a = wv(1), b = wv(2); mass(c, [[[[20, -200], [-40, -196], [-84, -150], [-96, -80], [-104 + a * .4, -10], [-128 + a, 70], [-112 + a, 132, 1], [-94 + a, 96], [-78 + b, 150, 1], [-58 + b, 90], [-34 + b, 120, 1], [-20, 30], [0, -60]], '#2a2124', '#1a1418']], [[[-140, 0], [-60, -20], [-30, 40], [-40, 160], [-160, 160]]], 6, .45); for (const [x, k] of [[-70, 3], [-50, 4]]) line(c, [[x, -140], [x - 20, -60], [x - 24 + wv(k) * .6, 40]], 5, '#5d4a48'); },
  hairFront: (c, t, wv) => { mass(c, [[[[46, -196], [70, -178], [84, -150], [60, -160], [28, -158], [4, -130], [-14, -104], [-22, -60], [-26 + wv(5) * .4, 20], [-40 + wv(5), 92, 1], [-58 + wv(5) * .6, 30], [-74, -60], [-78, -130], [-40, -190], [6, -206]], '#2a2124', '#1a1418']], [], 6, .5); line(c, [[40, -184], [-10, -160], [-40, -110], [-46, -40]], 6, '#6b5552'); line(c, [[20, -192], [-34, -164], [-58, -110], [-60, -50]], 4, '#4a3a3c'); } };
export const feathers = (c, x, y, a, n = 2, cols = ['#efe6d4', '#8c3b2a']) => { for (let i = 0; i < n; i++) { c.save(); c.translate(x, y + i * 8); c.rotate(a + i * .28); mass(c, [[[[0, -5], [30, -15], [90, -19], [124, 0, 1], [92, 17], [32, 13], [0, 5]], cols[0], '#b3a591']], [[[0, 2], [124, 2], [124, 30], [0, 30]]], 5); c.fillStyle = cols[1]; c.fill(P2([[88, -17], [124, 0, 1], [90, 15], [82, 0]], .5)); line(c, [[0, 0], [60, -1], [118, 0]], 3); c.restore(); } };
