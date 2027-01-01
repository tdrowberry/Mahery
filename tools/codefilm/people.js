// People and wolves, drawn from their bones. Nothing is stretched: a pose is where the hips, hands and feet are, and the joints follow.
import { shape, fill, poly, ribbon, disc, css, mix, lerp, clamp, TAU, noise, rnd, ss } from './engine.js';
const PEN = '#04060d';
/** two bones from a to b; side says which way the joint points */
export const joint = (a, b, l1, l2, side) => { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const m = (l1 + l2) * .999; if (d > m) { dx *= m / d; dy *= m / d; d = m; } const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * side; return [[a[0] + dx / d * k - dy / d * h, a[1] + dy / d * k + dx / d * h], [a[0] + dx, a[1] + dy]]; };
const inked = (c, pts, col, pen = 1.1, k = 1) => { c.beginPath(); shape(c, pts, true, k); c.fillStyle = css(col); c.fill(); if (pen) { c.lineWidth = pen; c.strokeStyle = PEN; c.lineJoin = 'round'; c.stroke(); } };
const limb = (c, a, j, b, w, col, pen) => { // two swelling bones and a round joint, outlined as one
  const bone = (p, q, x, y, z) => { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d / 2, ny = dx / d / 2, m = [lerp(p[0], q[0], .38), lerp(p[1], q[1], .38)]; return [[p[0] + nx * x, p[1] + ny * x], [m[0] + nx * y, m[1] + ny * y], [q[0] + nx * z, q[1] + ny * z], [q[0] - nx * z, q[1] - ny * z], [m[0] - nx * y, m[1] - ny * y], [p[0] - nx * x, p[1] - ny * x]]; };
  const disk = (x, y, r) => { const P = new Path2D(); P.arc(x, y, r, 0, TAU); return P; }, part = (q) => { const P = new Path2D(); shape(P, q, true, .8); return P; };
  const all = [part(bone(a, j, w[0], w[1], w[2])), part(bone(j, b, w[2], w[3], w[4])), disk(a[0], a[1], w[0] / 2), disk(j[0], j[1], w[2] / 2)];
  if (pen) { c.lineWidth = pen * 2; c.strokeStyle = PEN; c.lineJoin = 'round'; all.forEach((P) => c.stroke(P)); } c.fillStyle = css(col); all.forEach((P) => c.fill(P));
};
export const LOOKS = {
  orren: { skin: '#9a6a4c', cloth: '#3a3830', cape: '#46546e', capeTip: '#6d7f9f', hair: '#8d97a8', hairDark: '#4c5566', bead: '#3fd0c9', band: '#b3382f', ears: 1, feathers: 1, size: 1.04 },
  stranger: { skin: '#8f6246', cloth: '#4a4238', cape: '#6b4527', capeTip: '#9a6a3c', hair: '#15161f', hairDark: '#0c0d14', bead: '#c9a35b', band: '#6b4527', size: 1 },
  yorrun: { skin: '#84543b', cloth: '#3a2620', cape: '#2e2522', capeTip: '#5a463b', hair: '#c9c4ba', hairDark: '#857f76', bead: '#d9cdb2', band: '#7a1f1b', size: 1.16, wide: 1.28, fur: 1 },
  boy: { skin: '#a8745a', cloth: '#6a5238', hair: '#14151e', hairDark: '#0b0c13', bead: '#3fd0c9', band: '#b3382f', size: .88, wide: .84 },
};
LOOKS.foe = (i) => ({ ...LOOKS.stranger, cape: i % 2 ? '#5b3a22' : null, size: .95 + rnd(i) * .1 });
LOOKS.kin = (i) => ({ ...LOOKS.orren, hair: rnd(i) > .7 ? '#8d97a8' : '#171a24', hairDark: '#0d1018', cape: i % 2 ? '#46546e' : null, feathers: i % 3 === 0, size: .95 + rnd(i + 4) * .1 });

/** pose: hip [x,y], lean, curl, nod, feet [[x,y,toe],[..]], hands [[x,y],[..]], wind, mouth, lids, look, spear {at:[x,y], a, len} ; facing right */
export const person = (c, p, L, t = 0, o = {}) => {
  const S = L.size || 1, W = L.wide || 1, pen = o.pen ?? 1.1, far = (q) => mix(q, '#05070f', .42);
  c.save(); c.scale(S, S);
  const H = p.hip, a = p.lean || 0, b = a + (p.curl || 0), up = (q, l, r) => [q[0] + Math.sin(r) * l, q[1] - Math.cos(r) * l];
  const waist = up(H, 20, a), chest = up(waist, 28, b), neck = up(chest, 11, b), n = (p.nod ?? 0) + b * .25, head = up(neck, 15, n + .1);
  const ax = [Math.cos(b), Math.sin(b)], shF = [chest[0] + ax[0] * 7 * W, chest[1] + ax[1] * 7 * W + 1], shN = [chest[0] - ax[0] * 7 * W, chest[1] - ax[1] * 7 * W + 1];
  const wind = p.wind ?? 0, gust = (k, s = 1) => wind + noise(t * 2.1 * s + k, k) * (.1 + Math.abs(wind) * .4);
  const leg = (i, col, cl) => { const f = p.feet[i], an = [f[0], f[1] - 7], hp = [H[0] + (i ? -3.5 : 3.5), H[1] + 2], [k, e] = joint(hp, an, 45, 43, -1); limb(c, hp, k, e, [24 * W, 23 * W, 14.5, 16.5 * W, 8.5], col, pen); const r = f[2] || 0; c.save(); c.translate(e[0], e[1]); c.rotate(r); inked(c, [[-6, -8], [5, -8], [7, -1], [17, 4], [18, 7.5, 1], [-6, 7.5, 1], [-7.5, 2]], cl, pen, .8); c.restore(); c.save(); c.translate(e[0], e[1]); c.rotate(Math.atan2(k[0] - e[0], e[1] - k[1])); inked(c, [[-6.4, -20], [7, -20], [5.8, -2], [-5.6, -2]], cl, pen * .8, .4); c.restore(); };
  const arm = (i, col) => { const s = i ? shN : shF, h = p.hands[i], [k, e] = joint(s, h, 31, 29, p.elbows?.[i] ?? 1); limb(c, s, k, e, [15 * W, 15.5 * W, 10.5, 12 * W, 7.5], col, pen); const d = Math.atan2(e[1] - k[1], e[0] - k[0]); c.save(); c.translate(e[0], e[1]); c.rotate(d); inked(c, [[-9, -5.4], [-3, -4.6], [-3, 4.6], [-9, 5.4]], i ? L.band : far(L.band), pen * .7, .3); if (p.open?.[i]) { inked(c, [[-3, -4.5], [5, -4.5], [14, -3], [14.5, -.5], [7, 0], [13, 2], [12, 4.4], [4, 5], [-3, 4.5]], col, pen * .8, .8); inked(c, [[1, -4], [7, -9], [9, -7.6], [5, -3]], col, pen * .7, .8); } else inked(c, [[-3, -5], [4, -5.6], [7.6, -3], [7.6, 3.4], [4, 5.6], [-3, 5]], col, pen * .8, .8); c.restore(); return e; };
  const spear = () => { const q = p.spear; if (!q) return; c.save(); c.translate(q.at[0], q.at[1]); c.rotate(q.a); const l = q.len || 150, g = q.grip ?? .5; c.fillStyle = PEN; c.fillRect(-l * g - 1, -2.7, l + 2, 5.4); c.fillStyle = css('#6b4b31'); c.fillRect(-l * g, -1.8, l, 3.6); c.fillStyle = css('#a07a52'); c.fillRect(-l * g, -1.8, l, 1.1); const x = l * (1 - g); inked(c, [[x - 9, -3], [x, -3.4], [x, 3.4], [x - 9, 3]], L.band, pen * .7, .2); inked(c, [[x, -2, 1], [x + 6, -4.8], [x + 26, 0, 1], [x + 6, 4.8], [x, 2, 1]], '#93a3b8', pen, .7); poly(c, [[x + 1, -.3], [x + 6, -3.8], [x + 24, 0]], css('#e6eef8')); c.restore(); };
  // cape behind
  const cape = (back) => { if (!L.cape) return; const g = gust(3), l = L.fur ? 74 : 82, top = up(chest, 7, b), pts = [], tips = [], m = 9, x0 = top[0] - ax[0] * 15 * W, x1 = top[0] + ax[0] * (back ? 10 : 9) * W;
    const col = back ? mix(L.cape, '#05070f', .35) : L.cape; const at = (u, v) => { const sw = (g * v * v * 52) + Math.sin(t * 5 - v * 4 + u * 2) * v * v * (2 + Math.abs(wind) * 12), bx = lerp(x0, x1, u), by = lerp(chest[1] - 1, chest[1] - 3, u), dir = a * .5; return [bx + (u - .62) * v * 24 * W - Math.sin(dir) * l * v - sw, by + Math.cos(g * .9 * v) * l * v * (1 - Math.abs(g) * .22)]; };
    for (let i = 0; i <= m; i++) { const u = i / m, q = at(u, 1); tips.push([q[0] + (i % 2 ? 0 : 2), q[1] + (i % 2 ? 9 : 0), 1]); }
    inked(c, [at(0, 0), at(0, .3), at(0, .65), ...tips, at(1, .65), at(1, .3), at(1, 0), [top[0], top[1] - 3]], col, pen, .8);
    for (let r = 4; r >= 1; r--) for (let i = 0; i <= 6; i++) { const u = (i + (r % 2) * .5) / 6.5, v = r / 4.6, q = at(u, v), e = at(u, v + .2), w = 5.2 * W; inked(c, [[q[0] - w, q[1] - 3], [q[0] + w, q[1] - 3], [e[0] + w * .6, e[1] - 5], [e[0], e[1] + 2, 1], [e[0] - w * .6, e[1] - 5]], mix(col, L.capeTip, back ? .1 : .12 + .5 * rnd(i * 7 + r) * (1 - v * .5)), pen * .55, .8); } };
  const skirt = () => { const g = gust(8) * 9 + (p.swing || 0), y = H[1], w = 15 * W, l = 31; const f = []; for (let i = 0; i <= 8; i++) { const u = i / 8; f.push([H[0] + lerp(-w - 4, w + 5, u) - g * (1.1 - u * .3) - a * 14, y + l + (i % 2 ? 5 : 0) + noise(i * 3 + t * 2, 5) * 1.5, 1]); } inked(c, [[waist[0] - 11 * W, waist[1] + 10], ...f, [waist[0] + 12 * W, waist[1] + 10]], L.cloth, pen, .5); inked(c, [[H[0] - 2 - a * 4, y - 6], [H[0] + 10 - a * 4, y - 6], [H[0] + 11 - g * .9 - a * 14, y + l + 7], [H[0] + 2 - g * .9 - a * 14, y + l + 8]], mix(L.cloth, '#c9b48a', .28), pen * .7, .3); };
  if (p.cape !== 0) cape(true);
  if (!p.kneel) leg(0, far(L.skin), far(L.cloth)); else leg(0, far(L.skin), far(L.cloth));
  if (p.spearBehind) spear();
  arm(0, far(L.skin)); leg(1, L.skin, mix(L.cloth, '#000000', .15)); skirt();
  // body
  const dirN = [Math.cos(a), Math.sin(a)], P = (q, r, f, u) => [q[0] + Math.cos(r) * f + Math.sin(r) * u, q[1] + Math.sin(r) * f - Math.cos(r) * u];
  inked(c, [P(H, a, -12 * W, -2), P(waist, b, -12 * W, 0), P(chest, b, -15 * W, -4), P(chest, b, -11 * W, 7), P(chest, b, 4 * W, 8), P(chest, b, 15 * W, -6), P(waist, b, 13 * W, 4), P(H, a, 12 * W, -2)], mix(L.cloth, L.skin, L.cape ? .12 : .75), pen, .9);
  inked(c, [P(H, a, -13 * W, 1), P(H, a, 13.5 * W, 1), P(H, a, 13 * W, 8), P(H, a, -12.5 * W, 8)], L.band, pen * .8, .3);
  // head
  c.save(); c.translate(head[0], head[1]); c.rotate(n * .9); const hg = gust(12, 1.3) * 15, blow = (y) => -hg * clamp(y / 40, 0, 1.4);
  inked(c, [[-10, -9], [-13, 2], [-14 + blow(20), 20], [-13 + blow(34), 36], [-8 + blow(38), 41, 1], [-3 + blow(24), 24], [2, 12], [2, -6]], L.hairDark, pen, .9); // hair behind
  inked(c, [[-7, 6], [-7.5, 21], [6, 21], [4.5, 8]], mix(L.skin, '#0a0a14', .25), pen, .4);
  const m = p.mouth || 0; // profile: brow, nose, lips, chin
  inked(c, [[-4, -14], [5, -13.2], [9, -8], [9.2, -4.6], [8.5, -2.4, 1], [10.6, .6], [12.3, 3.2], [11.8, 5.1], [9.6, 5.6, 1], [10.6, 7.2], [10.1, 8.2, 1], [8.6, 8.5 + m * .4, 1], [10 - m * .6, 9.3 + m, 1], [9.2 - m, 11 + m * 1.1], [9.4 - m * 1.4, 13.6 + m * 1.3], [6.6 - m, 16 + m], [0, 13.4 + m * .3], [-6, 8], [-8, -4]], L.skin, pen, .75);
  const lid = p.lids ?? 1; if (!o.plain) { c.strokeStyle = PEN; c.lineCap = 'round'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(2.6, -3.9 + (p.brow || 0)); c.quadraticCurveTo(6, -5.4 + (p.brow || 0) * .5, 8.8, -3.4 - (p.brow || 0) * .6); c.stroke(); if (lid > .15) { c.fillStyle = '#e9eef4'; c.beginPath(); c.moveTo(3.8, -.8); c.quadraticCurveTo(6, -.8 - 2.2 * lid, 7.6, -.9); c.quadraticCurveTo(6, .4, 3.8, -.8); c.fill(); disc(c, 6.6, -1 - .2 * lid, .95 * Math.min(1, lid + .2), PEN); } c.lineWidth = .9; c.beginPath(); c.moveTo(3.2, -.9); c.quadraticCurveTo(6, -1 - 2.3 * lid, 7.9, -1); c.stroke(); c.lineWidth = .5; c.beginPath(); c.moveTo(7.6, 5.6); c.quadraticCurveTo(6.2, 8, 6.9, 10.4); c.moveTo(2, 2.6); c.quadraticCurveTo(5, 3.6, 6.2, 6); c.stroke(); }
  if (p.warpaint !== 0 && !o.plain && L === LOOKS.yorrun) poly(c, [[2, 1.5], [9, 1.2], [9.5, 3], [1.6, 3.6]], css('#7a1f1b'));
  inked(c, [[8.4, -9.6], [6.6, -15.4], [-1, -18.4], [-9.6, -14.6], [-13.4, -4], [-12.6, 8], [-10 + blow(16), 17], [-5.6 + blow(12), 12], [-4.4, 4], [-3, -2], [-1, -7], [4, -9.6]], L.hair, pen, .9);
  c.strokeStyle = css(mix(L.hair, L.hairDark, .8)); c.lineWidth = .7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(4 - i * 2.4, -15 - i * .4); c.quadraticCurveTo(-5 - i * 1.6, -13 + i * 1.5, -7 - i * 1.3, 6 + i * 2); c.stroke(); }
  if (L.ears) { inked(c, [[-9, -14], [-10.5, -25, 1], [-3, -18]], mix(L.hairDark, '#000000', .1), pen, .5); inked(c, [[-4, -16.5], [-3.4, -28.4, 1], [3.8, -16.6]], L.hair, pen, .5); inked(c, [[-2.4, -17], [-2.6, -24.4, 1], [1.4, -17]], '#5a4750', 0, .5); }
  for (const s of [0, 1]) { if (L.fur && s) continue; const bx = -4 - s * 3.5, g = -hg * (1 + s * .15), pts = [], ws = []; for (let i = 0; i <= 7; i++) { const v = i / 7; pts.push([bx + g * v * v * .9 + Math.sin(t * 3 + v * 3 + s) * v * 1.4, 6 + v * 31 * (1 - Math.abs(hg) * .012)]); ws.push(4.4 - v * 1 + (i % 2) * 1.1); } ribbon(c, pts, ws.map((v) => v + 1.6), PEN); ribbon(c, pts, ws, css(s ? L.hairDark : L.hair)); const e = pts[6], f = pts[7]; ribbon(c, [e, f], [4.6, 4.2], css(L.band)); }
  if (L.feathers) for (const s of [0, 1]) { c.save(); c.translate(-9, -6 + s * 4); c.rotate(2.35 + s * .35 + hg * .035); inked(c, [[0, -1, 1], [9, -4.6], [25, -4], [33, 0, 1], [25, 3.4], [9, 3.6], [0, 1, 1]], s ? '#3d4454' : '#c8d0dc', pen, .8); inked(c, [[22, -4], [33, 0, 1], [22, 3.4]], '#20242f', 0, .6); c.restore(); }
  if (L.fur) inked(c, [[-3, 9], [7, 11], [11, 15], [8, 26, 1], [5, 21], [1, 27, 1], [-3, 19]], L.hair, pen, .7);
  c.restore();
  for (let i = 0; i < 6; i++) { const u = i / 5 - .5, q = P(neck, b, u * 17 + 2, -4 - Math.cos(u * 3) * 5); disc(c, q[0], q[1], 2.3, PEN); disc(c, q[0], q[1], 1.6, css(L.bead)); }
  if (L.cape) { const q = []; for (let i = 0; i <= 10; i++) { const u = i / 10; q.push(P(chest, b, lerp(-19, 15, u) * W, (i % 2 ? -14 : -7) - Math.sin(u * 3.1) * -3, 0).concat(1)); } inked(c, [P(chest, b, -18 * W, 4), ...q, P(chest, b, 14 * W, 3), P(chest, b, 3 * W, 11), P(chest, b, -9 * W, 11)], mix(L.cape, L.capeTip, .3), pen, .5); for (let i = 0; i < 5; i++) { const u = (i + .5) / 5, q1 = P(chest, b, lerp(-16, 12, u) * W, 6), e = P(chest, b, lerp(-18, 13, u) * W, -9); inked(c, [[q1[0] - 4, q1[1]], [q1[0] + 4, q1[1]], [e[0] + 2.4, e[1] - 3], [e[0], e[1] + 3, 1], [e[0] - 2.4, e[1] - 3]], mix(L.cape, L.capeTip, .25 + rnd(i) * .5), pen * .6, .7); } }
  if (!p.spearBehind) spear();
  arm(1, L.skin);
  c.restore(); return { head: [head[0] * S, head[1] * S], chest: [chest[0] * S, chest[1] * S] };
};
const cyc = (x) => x - Math.floor(x);
/** running: the foot strikes, holds the ground as it passes under, then folds up behind and reaches */
export const run = (ph, stride = 62, o = {}) => {
  const foot = (u) => { u = cyc(u); if (u < .34) { const v = u / .34; return [lerp(stride * .5, -stride * .62, v), 0, v > .6 ? (v - .6) * 1.6 : 0]; } const v = (u - .34) / .66, x = lerp(-stride * .62, stride * .5, ss(0, 1, v)), y = -(Math.max(0, Math.sin(Math.min(1, v * 1.04) * Math.PI)) ** .8) * lerp(46, 20, v); return [x, Math.min(0, y), lerp(.9, -.25, v)]; };
  const bob = Math.sin(cyc(ph * 2) * TAU - .6) * 5, sw = Math.sin(ph * TAU);
  return { hip: [0, -87 + bob], lean: .34, curl: .06, nod: -.22, feet: [foot(ph), foot(ph + .5)], hands: [[16 - sw * 26, -112 + Math.abs(sw) * -6], [12 + sw * 26, -110 - Math.abs(sw) * 6]], elbows: [1, 1], wind: .9, swing: sw * 5, ...o };
};
export const walk = (ph, stride = 40, o = {}) => {
  const foot = (u) => { u = cyc(u); if (u < .6) { const v = u / .6; return [lerp(stride * .5, -stride * .5, v), 0, v > .75 ? (v - .75) * 1.8 : v < .12 ? -(.12 - v) * 2 : 0]; } const v = (u - .6) / .4; return [lerp(-stride * .5, stride * .5, ss(0, 1, v)), -Math.sin(v * Math.PI) * 9, lerp(.45, -.24, v)]; };
  const sw = Math.sin(ph * TAU);
  return { hip: [0, -94 + Math.cos(ph * TAU * 2) * 1.6], lean: .05, curl: .05, nod: .1, feet: [foot(ph), foot(ph + .5)], hands: [[4 - sw * 12, -84], [2 + sw * 12, -84]], wind: .25, swing: sw * 2, ...o };
};
/** a wolf at full run: gathered, then stretched, off the ground twice a stride */
export const wolf = (c, ph, t, o = {}) => {
  const g = Math.sin(ph * TAU), col = o.col || '#46506a', dark = mix(col, '#04060d', .5), pen = o.pen ?? 1.2, y = -58 - Math.cos(ph * TAU * 2) * 4, A = [-34 + g * -5, y + 2 + g * 3], B = [30 + g * 7, y - 2 - g * 2];
  const leg = (hx, hy, u, rear, cl) => { u = cyc(u); let x, yy; const s = 46; if (u < .3) { x = lerp(s * .75, -s * .8, u / .3); yy = 0; } else { const v = (u - .3) / .7; x = lerp(-s * .8, s * .75, ss(0, 1, v)); yy = -Math.sin(v * Math.PI) * 24; } const f = [hx + x, yy - 4], hp = [hx, hy]; if (rear) { const hock = [f[0] - 7 - (yy < 0 ? 5 : 0), f[1] - 17], [k, e] = joint(hp, hock, 27, 25, -1); limb(c, hp, k, e, [23, 20, 11, 8, 6], cl, pen); limb(c, e, [lerp(e[0], f[0], .5), lerp(e[1], f[1], .5)], f, [6, 5.6, 5, 5, 5.4], cl, pen); } else { const wr = [f[0] - 3, f[1] - 13], [k, e] = joint(hp, wr, 25, 25, 1); limb(c, hp, k, e, [18, 15, 9, 7.4, 6], cl, pen); limb(c, e, [lerp(e[0], f[0], .5), lerp(e[1], f[1], .5)], f, [6, 5.4, 5, 5, 5.4], cl, pen); } inked(c, [[f[0] - 4, f[1] - 2], [f[0] + 5, f[1] - 2], [f[0] + 9, f[1] + 3], [f[0] - 4, f[1] + 4]], cl, pen, .7); };
  leg(B[0] - 2, B[1] + 14, ph + .62, 0, dark); leg(A[0] + 4, A[1] + 10, ph + .12, 1, dark);
  const tl = []; for (let i = 0; i <= 5; i++) { const v = i / 5; tl.push([A[0] - 12 - v * 44, A[1] - 4 - Math.sin(v * 2) * 9 + Math.sin(t * 9 - v * 3) * v * 5]); } ribbon(c, tl, [9, 15, 18, 16, 10, 2].map((v) => v + 2), PEN); ribbon(c, tl, [8, 14, 17, 15, 9, 1], css(col));
  const sp = g * 7; inked(c, [[A[0] - 16, A[1] - 2], [A[0] - 4, A[1] - 15], [-4, y - 16 - sp], [B[0] - 4, B[1] - 20], [B[0] + 18, B[1] - 22], [B[0] + 22, B[1] - 2], [B[0] + 12, B[1] + 22], [6, y + 19 - sp * .6], [-16, y + 10 - sp], [A[0] - 4, A[1] + 18], [A[0] - 15, A[1] + 12]], col, pen, .9);
  c.save(); c.translate(B[0] + 20, B[1] - 17); c.rotate(-.12 + g * .08); for (let i = 0; i < 5; i++) inked(c, [[-20 + i * 5, -12 + i * 1.5], [-30 + i * 4, -4 + i * 6, 1], [-14 + i * 4, 2 + i * 4]], mix(col, '#9fb0cc', .15 + .1 * (i % 2)), pen * .6, .6);
  inked(c, [[-8, -12], [-7, -27, 1], [1, -14]], dark, pen, .5); inked(c, [[-10, -8], [2, -14], [12, -10], [27, -3], [29.5, 0], [27, 3.4], [12, 6], [2, 10], [-10, 8]], col, pen, .8); inked(c, [[10, 5], [25, 4.6], [22, 8.4], [8, 10]], mix(col, '#9fb0cc', .25), pen, .6); inked(c, [[-5, -11], [-2, -27, 1], [5, -12]], col, pen, .5); disc(c, 28, -1.4, 2, PEN); poly(c, [[9, -4.6], [14.4, -4], [11, -2.2]], css(o.eye || '#ffd76a')); c.restore();
  leg(B[0] + 2, B[1] + 12, ph + .5, 0, col); leg(A[0], A[1] + 8, ph, 1, col);
};
