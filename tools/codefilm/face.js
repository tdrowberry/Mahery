// Mahery at sixteen, close, drawn line by line so that every feature can act. Units: the face is about 960 wide.
import { shape, fill as flat, ribbon, disc, glow, css, mix, lerp, clamp, ss, noise, rnd, TAU } from './engine.js';
const INK = '#1e1312', fill = (c, p, col, k = 1) => flat(c, p, col, k * .55);
const two = (c, pts, light, dark, cut) => { c.save(); c.beginPath(); shape(c, pts, true, .55); c.clip(); c.fillStyle = css(light); c.fillRect(-2000, -2000, 5000, 5000); c.fillStyle = css(dark); c.beginPath(); shape(c, cut, true, .55); c.fill(); c.restore(); };
const line = (c, pts, w, col = INK) => ribbon(c, pts, pts.map((_, i) => { const u = i / (pts.length - 1); return w * .5 * (.35 + .75 * Math.sin(Math.PI * clamp(u * .9 + .08))); }), typeof col === 'string' ? col : css(col));
/** a: yaw (-1..1), tilt, nod, brow (-1 raised and worried, 1 angry), lids 0..1.25, gaze [x,y], mouth open 0..1, smile -1..1, breath 0..1, wet 0..1, wind, fire flicker */
export const boy = (c, a, t) => {
  const y = a.yaw || 0, f = a.fire ?? 1, br = a.breath || 0, L = { skin: mix('#c98d62', '#d69b6c', f), dark: '#96634c', deep: '#7a4b3e', hair: '#2b2220', hairl: '#57463c', warm: '#c0522c', hide: mix('#b98a54', '#c99860', f), hided: '#7a5638' };
  const px = (x, d = 1) => x + y * 92 * d, wv = (k) => noise(t * 1.5 + k, k) * .5 + (a.wind || 0);
  // body
  c.save(); c.translate((a.tilt || 0) * -120 + y * 26, -br * 9 - 74 + (a.nod || 0) * 10); c.rotate((a.tilt || 0) * -.35); c.scale(1.2, 1); 
  const bodyP = [[-560, 1500], [-520, 1210], [-330, 1120], [-120, 1060], [140, 1060], [350, 1120], [560, 1215], [610, 1500]];
  two(c, bodyP, L.hide, L.hided, [[-800, 900], [20, 1040], [60, 1180], [-60, 1320], [30, 1600], [-900, 1600]]); line(c, bodyP.slice(0, 4), 11); line(c, bodyP.slice(4), 11);
  for (let i = 0; i < 15; i++) { const s = i < 7 ? -1 : 1, u = (i % 7.5) / 7, x = s * lerp(330, 560, u), yy = lerp(1122, 1225, u); ribbon(c, [[x, yy], [x + s * 30 + wv(i) * 16, yy + 46], [x + s * 42 + wv(i) * 34, yy + 105]], [13, 11, 3], css(s < 0 ? L.hided : mix(L.hide, L.hided, .3))); line(c, [[x + 7, yy], [x + s * 30 + 8 + wv(i) * 16, yy + 46], [x + s * 42 + wv(i) * 34, yy + 105]], 4); }
  c.restore();
  // the hair behind
  const sway = (k, v) => wv(k) * 60 * v * v;
  const back = [[px(-430, .3), 120], [-470, 430], [-480 + sway(1, .7), 760], [-440 + sway(1, 1), 1060, 1], [-390 + sway(2, 1), 1010], [-300 + sway(2, 1.05), 1130, 1], [-200, 980], [0, 900], [210, 980], [310 + sway(3, 1.05), 1140, 1], [380 + sway(3, 1), 1020], [440 + sway(4, 1), 1070, 1], [480 + sway(4, .7), 760], [470, 430], [px(430, .3), 120], [0, -110]]; fill(c, back, css(L.hair), 1);
  for (const [q, rot, len] of [[0, 2.45, 420], [1, 2.12, 380]]) { c.save(); c.translate(-430 - y * 60, 190 + q * 50); c.rotate(rot + wv(50 + q) * .07); const F = [[0, -8], [60, -42], [len * .7, -50], [len, 0, 1], [len * .74, 44], [70, 40], [0, 8]]; fill(c, F, css(q ? '#a89c8a' : '#ece2ce')); fill(c, [[len * .62, -60], [len + 10, -10], [len + 10, 10], [len * .66, 60], [len * .58, 0]], '#3a2c26'); line(c, [[0, 0], [len * .5, -4], [len * .96, 0]], 7); line(c, F.slice(0, 4), 8); line(c, F.slice(3), 8); for (const u of [.3, .48, .66]) line(c, [[len * u, 40], [len * (u - .05), 14]], 6); c.restore(); }
  // neck
  const nk = [[-190, 700], [-200, 960], [-300, 1090], [0, 1190], [300, 1090], [205, 960], [190, 700]]; two(c, nk, L.skin, L.deep, [[-400, 600], [330, 600], [250, 860], [90, 960], [40, 1250], [-400, 1250]]); line(c, [[-196, 880], [-204, 980], [-290, 1085]], 8); line(c, [[200, 880], [208, 980], [290, 1085]], 8); line(c, [[40, 1120], [70, 1075], [150, 1035]], 5); line(c, [[-20, 1120], [-55, 1080], [-130, 1040]], 5);
  for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, x = u * 292, yy = 1172 - u * u * 105 - br * 8; if (Math.abs(u) < .1) continue; disc(c, x, yy, 25, INK); disc(c, x, yy, 20.5, css(mix('#1c5f6c', '#3fc4b8', u > -.1 ? f : .15))); disc(c, x + 6, yy - 7, 6, css('#d8fff6', u > -.1 ? .9 : .35)); } fill(c, [[-21, 1158], [21, 1158], [17, 1210], [3, 1262, 1], [-15, 1212]], INK, .8); fill(c, [[-13, 1163], [14, 1163], [11, 1208], [2, 1248, 1], [-9, 1208]], '#f0e2c4', .8);
  c.save(); c.translate(0, 860); c.rotate((a.tilt || 0)); c.translate(0, -860 + (a.nod || 0) * 26);
  // ears
  for (const s of [-1, 1]) { const ex = s * 388 - y * 40, pe = [[ex - s * 20, 330], [ex + s * 34, 300], [ex + s * 58, 360], [ex + s * 40, 470], [ex + s * 6, 530], [ex - s * 24, 500]]; fill(c, pe, css(s < 0 ? L.deep : L.skin)); line(c, pe.slice(1), 9); line(c, [[ex + s * 30, 345], [ex + s * 14, 400], [ex + s * 24, 450]], 6); }
  // face: wide at the cheek, firm at the jaw, a small chin
  const o = a.mouth || 0, jaw = o * 46, face = [[-372, 60], [-398, 290], [-384, 450], [-344, 610], [-258 + y * 22, 744 + jaw * .6], [-98 + y * 52, 862 + jaw], [98 + y * 52, 862 + jaw], [258 + y * 22, 744 + jaw * .6], [344, 610], [384, 450], [398, 290], [372, 60], [0, -60]];
  const nx = px(0, 1.25), term = [[-700, -200], [px(-215), -200], [px(-190), 120], [px(-235), 260], [px(-215), 420], [px(-250), 560], [px(-175), 700], [px(-70), 780], [px(-20), 900], [-700, 1000]];
  two(c, face, L.skin, L.dark, term);
  c.save(); c.beginPath(); shape(c, face, true, .55); c.clip(); // cheek and brow planes
  fill(c, [[430, 200], [386, 300], [352, 460], [296, 600], [196, 740], [110, 860], [500, 900], [700, 400]], css(mix('#f2c48e', '#fbd9a6', f), .95)); fill(c, [[-600, -90], [600, -90], [420, 260], [330, 150], [180, 40], [0, 10], [-180, 40], [-330, 150], [-420, 260]], css(L.dark)); c.restore();
  line(c, [[-400, 250], [-384, 450], [-344, 610], [-258 + y * 22, 744 + jaw * .6], [-98 + y * 52, 862 + jaw], [98 + y * 52, 862 + jaw], [258 + y * 22, 744 + jaw * .6], [344, 610], [384, 450], [400, 250]], 13);
  // eyes
  const b = a.brow || 0, lid = a.lids ?? 1, g = a.gaze || [0, 0];
  for (const s of [-1, 1]) {
    const ex = px(s * 190, 1), w = (s * y > 0 ? 112 - 26 * Math.abs(y) : 112), ey = 300, sh = s < 0, X = (u) => ex + s * u * w, H = lid * 66; // u: -1 at the nose, 1 at the temple
    const top = [[X(-1), ey + 22], [X(-.72), ey - 6 - H * .42], [X(-.25), ey - H * .9], [X(.25), ey - H], [X(.7), ey - H * .66], [X(1.02), ey - 8]], low = [[X(1.02), ey - 8], [X(.72), ey + 30], [X(.1), ey + 44], [X(-.5), ey + 40], [X(-1), ey + 22]];
    fill(c, [[X(-1.15), ey + 6], [X(-.6), ey - 74], [X(.3), ey - 98], [X(1.15), ey - 40], [X(.9), ey + 6], [X(0), ey + 10]], css(L.dark, sh ? .5 : .55));
    c.save(); c.beginPath(); shape(c, [...top, ...low.slice(1, -1)], true, .55); c.clip(); c.fillStyle = css(sh ? '#cdbfae' : '#fbf3e4'); c.fillRect(ex - 200, ey - 200, 400, 400);
    const ix = ex + g[0] * 40 + y * 14, iy = ey - 6 + g[1] * 22, r = 55; disc(c, ix, iy, r + 5, INK); disc(c, ix, iy, r, css(sh ? '#3a2016' : '#4f2a17')); fill(c, [[ix - 42, iy + 4], [ix - 20, iy + 36], [ix + 16, iy + 41], [ix + 43, iy + 8], [ix + 20, iy + 20], [ix - 16, iy + 20]], css(sh ? '#7a4a2c' : '#b06c34')); disc(c, ix, iy, 25 - f * 2, '#07040a'); 
    fill(c, [[ex - 200, ey - 120], [ex + 200, ey - 120], [X(1), ey - H * .5], [X(.25), ey - H * .62], [X(-.7), ey - H * .12]], css('#3a241c', .38));
    disc(c, ix + 19, iy - 21, 14, '#fff'); disc(c, ix - 17, iy + 20, 7, css('#ffffff', .75)); if (a.wet) { ribbon(c, [[X(-.8), ey + 30], [X(0), ey + 42 - a.wet * 6], [X(.85), ey + 24]], [3, 13 * a.wet, 3], css('#eaf2ff', .85)); disc(c, ix + 30, iy + 12, 5 * a.wet, '#fff'); } c.restore();
    ribbon(c, top, [3, 8, 12, 14, 13, 5], INK); ribbon(c, [[X(.7), ey - H * .66], [X(1.06), ey - 12], [X(1.16), ey - 12]], [16, 12, 1], INK); ribbon(c, low, [4, 4, 3, 2, 1], INK);
    line(c, [[X(-.75), ey - 30 - H * .5], [X(-.1), ey - 38 - H * .78], [X(.75), ey - 30 - H * .6]], 6); line(c, [[X(-.7), ey + 66], [X(-.2), ey + 74], [X(.35), ey + 66]], 4.5, css(INK, .6));
    // brow: inner end drops in anger, lifts in worry
    const bi = ey - 92 + b * 34 - (lid - 1) * 40, bm = ey - 140 - Math.max(0, -b) * 14 + Math.max(0, b) * 14 - (lid - 1) * 50, bo = ey - 92 - b * 18 - (lid - 1) * 26; ribbon(c, [[X(-1.16), bi + 6], [X(-.8), bi - 12], [X(-.1), (bi + bm) / 2 - 12], [X(.5), bm + 6], [X(1.1), bo - 10], [X(1.42), bo + 24]], [14, 36, 37, 31, 19, 2], css('#221816'));
  }
  if (b > .15) for (const s of [-1, 1]) line(c, [[nx * .8 + s * 30, 120], [nx * .8 + s * (22 - b * 6), 175], [nx * .8 + s * 34, 238]], 7 * b, css(INK, .9)); if (b < -.2) for (const [q, w] of [[96, 90], [62, 70]]) line(c, [[nx * .7 - w, q + 8], [nx * .7, q - 6], [nx * .7 + w, q + 8]], 5 * -b, css(INK, .5));
  // nose: hardly there, as cartoon noses are
  fill(c, [[nx - 8, 430], [nx - 40, 520], [nx - 34, 548], [nx + 4, 560], [nx + 34, 546], [nx + 8, 532], [nx - 8, 500]], css(L.dark, .95)); line(c, [[nx - 50, 516], [nx - 62, 540], [nx - 46, 556]], 8); line(c, [[nx + 46, 518], [nx + 58, 540], [nx + 42, 556]], 8); line(c, [[nx - 30, 556], [nx, 566], [nx + 28, 556]], 8); fill(c, [[nx + 6, 478], [nx + 20, 496], [nx + 16, 518], [nx + 2, 508]], css('#fbdcae', .9 * f));
  // mouth
  const mx = px(0, 1.05), m = a.smile || 0, mw = 98 - o * 16, my = 672 + o * 8, cn = -m * 20; if (o > .04) { const mo = [[mx - mw, my + cn], [mx - 38, my - 7], [mx, my - 4], [mx + 38, my - 7], [mx + mw, my + cn], [mx + 46, my + 12 + o * 62], [mx, my + 16 + o * 74], [mx - 46, my + 12 + o * 62]]; fill(c, mo, '#2a0f18', 1); c.save(); c.beginPath(); shape(c, mo, true, .55); c.clip(); fill(c, [[mx - 86, my - 20], [mx + 86, my - 20], [mx + 72, my + 7 + o * 12], [mx, my + 12 + o * 14], [mx - 72, my + 7 + o * 12]], '#efe2d6'); fill(c, [[mx - 60, my + 46 + o * 40], [mx, my + 26 + o * 40], [mx + 60, my + 46 + o * 40], [mx, my + 130]], '#a8484a'); c.restore(); line(c, mo.slice(4).concat([mo[0]]), 6); }
  ribbon(c, [[mx - mw - 8, my + cn + 3], [mx - mw + 16, my + cn * .8], [mx - 40, my - 3], [mx, my + 1], [mx + 40, my - 3], [mx + mw - 16, my + cn * .8], [mx + mw + 8, my + cn + 3]], [2, 7, 6, 6, 6, 7, 2], INK);
  const ly = my + 42 + o * 66; line(c, [[mx - 26, ly], [mx, ly + 6], [mx + 26, ly]], 7, css(INK, .75));
  if (a.tear) { const u = a.tear, q = (v) => [px(s0(v)), lerp(345, 690, v)], s0 = (v) => 250 + Math.sin(v * 2.4) * 26; ribbon(c, [q(0), q(u * .5), q(u)], [4, 8, 13], css('#ffe9cc', .75)); const e = q(u); disc(c, e[0], e[1], 12, css('#fff3dd', .95)); }
  // hair in front: parted in the middle, heavy, in locks with a cold shine
  const H1 = (s) => { const k = s < 0 ? 5 : 8, S = (v) => sway(k, v), p = [[px(4, .8), -66], [px(s * 120, .7), -20], [px(s * 250, .6), 70], [s * 330 - y * 20, 210], [s * 372 - y * 30, 360], [s * 382 + S(.5), 520], [s * 350 + S(.7), 700], [s * 300 + S(1), 960, 1], [s * 372 + S(.95), 860], [s * 352 + S(1.05), 1090, 1], [s * 432 + S(.95), 930], [s * 446 + S(1.05), 1060, 1], [s * 492 + S(.8), 780], [s * 500 + S(.5), 520], [s * 488, 250], [s * 424, 40], [s * 300, -120], [s * 90, -190], [px(0, .6), -150]]; fill(c, p, css(L.hair), .9); c.save(); c.beginPath(); shape(c, p, true, .5); c.clip();
    fill(c, [[s * 150, -130], [s * 330, -40], [s * 440, 120], [s * 470, 240], [s * 410, 150], [s * 300, 20], [s * 180, -60]], css(s > 0 ? mix('#5a4438', '#7d5a42', f) : L.hairl)); for (let i = 0; i < 7; i++) { const q = i / 7; ribbon(c, [[px(s * (30 + q * 60), .7), -120], [s * (200 + q * 120), 10 + q * 10], [s * (350 + q * 110), 220], [s * (390 + q * 110) + S(.5), 480], [s * (350 + q * 150) + S(.9), 900]], [1, 5, 7, 6, 1], css(i % 3 ? (s > 0 ? mix('#5a4438', '#8f6a4c', f * .8) : '#5d4a3e') : '#171110', .8)); } ribbon(c, [[s * 490, 260], [s * 494 + S(.5), 540], [s * 470 + S(.9), 860]], [1, 16, 1], css(s > 0 ? mix('#b98a58', '#e8bc80', f) : '#8a7460', .9)); c.restore(); line(c, [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7]], 8); };
  H1(-1); H1(1);
  c.restore();
};
