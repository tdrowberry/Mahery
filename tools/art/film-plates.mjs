// Draws the props and foreground pieces of the story scenes: trees to look past, tents, a fire to
// sit at, bones, webs. Ink over flat colour, like the characters, in plain daylight; the film
// lights them, and throws the near ones out of focus.
//
//   node tools/art/film-plates.mjs [name ...]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const OUT = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), 'public/art/film');
let seed = 1;
const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const r = (a, b) => a + R() * (b - a), n = (v) => v.toFixed(1);
const line = (d, c, w, o = 1, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="${n(w)}" stroke-opacity="${o.toFixed(2)}" fill="none" stroke-linecap="round" ${extra}/>`;
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

/** A tapering limb drawn as a filled shape along a bent spine. */
function limb(pts, w0, w1, fill, ink = 4) {
  const L = [], Rr = [];
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], q = Math.hypot(bx - ax, by - ay) || 1;
    const w = (w0 + (w1 - w0) * (i / (pts.length - 1))) / 2 * r(0.9, 1.1), nx = -(by - ay) / q * w, ny = (bx - ax) / q * w;
    L.push([x + nx, y + ny]); Rr.unshift([x - nx, y - ny]);
  });
  return `<path d="M${[...L, ...Rr].map((p) => p.map(n).join(',')).join(' L')}Z" fill="${fill}" stroke="#0d0906" stroke-width="${ink}" stroke-linejoin="round"/>`;
}
function spine(x, y, ang, len, steps, wander) { const p = [[x, y]]; for (let i = 0; i < steps; i++) { ang += r(-wander, wander); x += Math.cos(ang) * len / steps; y += Math.sin(ang) * len / steps; p.push([x, y]); } return { p, ang }; }
function stone(x, y, rx, ry, base = '#7d776d') {
  const N = 11, pts = [], id = 's' + Math.floor(R() * 1e9);
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.283, q = r(0.86, 1.1); pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
  const d = `M${pts.map((p) => p.map(n).join(',')).join(' L')}Z`;
  let h = ''; for (let i = 0; i < 26; i++) h += line(`M${n(x + r(-rx, rx * 0.8))},${n(y + r(-ry * 0.1, ry))} l${n(r(6, rx * 0.3))},${n(r(-3, 9))}`, '#15110c', r(1.5, 3), 0.35);
  for (let i = 0; i < 9; i++) h += line(`M${n(x + r(-rx * 0.7, rx * 0.5))},${n(y - r(ry * 0.35, ry * 0.85))} l${n(r(8, rx * 0.3))},${n(r(-2, 4))}`, '#e9dfcb', r(2, 4), 0.28);
  return `<defs><linearGradient id="${id}" x1="0" x2=".3" y1="0" y2="1"><stop offset="0" stop-color="${mix(base, '#ffffff', 0.22)}"/><stop offset="1" stop-color="${mix(base, '#0c0a08', 0.62)}"/></linearGradient><clipPath id="c${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#${id})" stroke="#0d0906" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#c${id})">${h}</g>`;
}
function feather(x, y, ang, len, w) {
  const id = 'f' + Math.floor(R() * 1e9);
  let b = '';
  for (let i = 0; i < 46; i++) { const k = i / 46, yy = -len * (0.16 + 0.84 * k), ww = w * Math.sin(Math.min(1, k * 1.5 + 0.12) * 2.2) * (1 - k * 0.35); for (const s of [-1, 1]) b += line(`M0,${n(yy)} q${n(s * ww * 0.5)},${n(-6)} ${n(s * ww)},${n(-len * 0.075)}`, k > 0.66 ? '#2d1a12' : k > 0.6 ? '#6b4a37' : '#efe7da', len / 62, 0.96); }
  return `<g transform="translate(${n(x)},${n(y)}) rotate(${n(ang)})" id="${id}"><path d="M0,${n(-len * 0.12)} C${n(w * 1.15)},${n(-len * 0.4)} ${n(w * 0.9)},${n(-len * 0.88)} 0,${n(-len * 1.02)} C${n(-w * 0.9)},${n(-len * 0.88)} ${n(-w * 1.15)},${n(-len * 0.4)} 0,${n(-len * 0.12)}Z" fill="#d9cdbb" stroke="#160e09" stroke-width="${n(len / 70)}"/>${b}${line(`M0,0 L0,${n(-len * 0.98)}`, '#7b6350', len / 55)}<rect x="${n(-len / 38)}" y="${n(-len * 0.17)}" width="${n(len / 19)}" height="${n(len * 0.1)}" fill="#8e2f1c" stroke="#160e09" stroke-width="2"/></g>`;
}

const PLATES = {
  trunk() {
    const W = 520, H = 1500; let s = '', bark = '';
    const L = [], Q = [];
    for (let i = 0; i <= 14; i++) { const k = i / 14, flare = 1 + Math.max(0, k - 0.78) * 2.6; L.push([W / 2 - 128 * flare + r(-13, 13), k * H]); Q.unshift([W / 2 + 122 * flare + r(-13, 13), k * H]); }
    const d = `M${[...L, ...Q].map((p) => p.map(n).join(',')).join(' L')}Z`;
    for (let i = 0; i < 420; i++) { const x = W / 2 + r(-170, 170), y = r(-20, H), l = r(40, 190); bark += line(`M${n(x)},${n(y)} q${n(r(-12, 12))},${n(l / 2)} ${n((x - W / 2) * 0.06 + r(-8, 8))},${n(l)}`, R() < 0.66 ? '#120b07' : '#93775a', r(2, 8), r(0.25, 0.7)); }
    for (let i = 0; i < 900; i++) { const y = H - r(0, 1) ** 1.7 * H * 0.8, x = W / 2 + r(-150, 150) - 40; bark += line(`M${n(x)},${n(y)} l${n(r(-7, 7))},${n(r(5, 15))}`, R() < 0.5 ? '#56682f' : '#2e3f1c', r(2, 6), r(0.3, 0.8)); }
    s += `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#1c130d"/><stop offset=".38" stop-color="#5d4632"/><stop offset=".62" stop-color="#4a3626"/><stop offset="1" stop-color="#140d08"/></linearGradient><clipPath id="c"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#g)" stroke="#0d0906" stroke-width="8"/><g clip-path="url(#c)">${bark}</g>`;
    return [W, H, s];
  },
  bough() {
    const W = 1300, H = 640; let s = '', leaves = '';
    const grow = (x, y, a, len, w, depth) => { const { p, ang } = spine(x, y, a, len, 6, 0.16); s += limb(p, w, w * 0.45, '#2c2016', 3); p.forEach(([lx, ly], i) => { if (i > 1 && depth) grow(lx, ly, ang + r(-1, 1) * 0.9 + 0.25, len * r(0.32, 0.5), w * 0.42, depth - 1); if (depth < 2 && i > 0) for (let k = 0; k < 5; k++) { const A = r(0, 6.28), q = r(20, 44), c = mix('#24361a', '#7d8a3a', R() ** 2); leaves += `<path transform="translate(${n(lx + r(-34, 34))},${n(ly + r(-30, 40))}) rotate(${n(A * 57)})" d="M0,0 C${n(q * 0.3)},${n(-q * 0.42)} ${n(q * 0.8)},${n(-q * 0.36)} ${n(q)},0 C${n(q * 0.8)},${n(q * 0.36)} ${n(q * 0.3)},${n(q * 0.42)} 0,0Z" fill="${c}" stroke="#0c1208" stroke-width="2"/>`; } }); };
    grow(-40, 40, 0.22, 1180, 74, 2); grow(-40, 0, 0.55, 620, 40, 1);
    return [W, H, s + leaves];
  },
  pine() {
    const W = 1200, H = 620; let s = '';
    const twig = (x, y, a, len, w, depth) => { const { p, ang } = spine(x, y, a, len, 8, 0.09); p.forEach(([lx, ly], i) => { if (i && depth) for (const q of [-1, 1]) twig(lx, ly, ang + q * r(0.5, 0.85), len * r(0.24, 0.36) * (1.15 - i / 11), w * 0.4, depth - 1); if (!depth || i > 4) for (let k = 0; k < 15; k++) { const A = ang + (k % 2 ? 1 : -1) * r(0.35, 0.95), l = r(20, 46); s += line(`M${n(lx + r(-14, 14))},${n(ly + r(-6, 6))} l${n(Math.cos(A) * l)},${n(Math.sin(A) * l)}`, mix('#13200f', '#4d6b35', R() ** 1.6), r(2, 3.6)); } }); s += limb(p, w, w * 0.4, '#2a1d14', 2); };
    twig(-30, 120, 0.12, 1120, 34, 2);
    return [W, H, s];
  },
  reeds() {
    const W = 900, H = 1000; let s = '';
    for (let i = 0; i < 74; i++) { const x = r(30, W - 30), h = r(0.35, 0.96) * H, b = r(-120, 120), c = mix('#3c4a1e', '#a8a052', R()); s += `<path d="M${n(x - 7)},${H} Q${n(x + b * 0.2)},${n(H - h * 0.6)} ${n(x + b)},${n(H - h)} Q${n(x + b * 0.2 + 13)},${n(H - h * 0.58)} ${n(x + 8)},${H}Z" fill="${c}" stroke="#12160a" stroke-width="2.4"/>`; if (i % 6 === 0) { const X = x + b * 0.45, Y = H - h * 0.92; s += line(`M${n(x)},${H} Q${n(x + b * 0.15)},${n(H - h * 0.5)} ${n(X)},${n(Y)}`, '#6b6a34', 6) + `<rect x="${n(X - 12)}" y="${n(Y - 20)}" width="24" height="118" rx="12" fill="#5a3218" stroke="#160c06" stroke-width="3"/>` + line(`M${n(X)},${n(Y - 20)} l0,-46`, '#8b7a45', 4); } }
    return [W, H, s];
  },
  web() {
    const W = 1000, H = 1000, c = [470, 430]; let s = '';
    const N = 19, A = Array.from({ length: N }, (_, i) => (i / N) * 6.283 + r(-0.09, 0.09)), len = A.map(() => r(420, 700));
    A.forEach((a, i) => { s += line(`M${c} L${n(c[0] + Math.cos(a) * len[i])},${n(c[1] + Math.sin(a) * len[i])}`, '#eef2f6', 2.6, 0.75); });
    for (let q = 1; q < 21; q++) { const rad = q * q * 0.72 + q * 11; let d = ''; A.forEach((a, i) => { if (rad > len[i] * 0.93 || R() < 0.05) { d += ''; return; } const b = A[(i + 1) % N], ra = rad * r(0.96, 1.04), rb = rad * r(0.96, 1.04), m = (a + (b < a ? b + 6.283 : b)) / 2; d += `M${n(c[0] + Math.cos(a) * ra)},${n(c[1] + Math.sin(a) * ra)} Q${n(c[0] + Math.cos(m) * rad * 0.86)},${n(c[1] + Math.sin(m) * rad * 0.86 + 7)} ${n(c[0] + Math.cos(b) * rb)},${n(c[1] + Math.sin(b) * rb)} `; if (R() < 0.35) s += `<circle cx="${n(c[0] + Math.cos(m) * rad * 0.9)}" cy="${n(c[1] + Math.sin(m) * rad * 0.9 + 6)}" r="${n(r(2, 5))}" fill="#fff" fill-opacity=".8"/>`; }); s += line(d, '#f4f7fa', 1.8, 0.62); }
    for (let i = 0; i < 26; i++) { const x = r(60, 940), y = r(200, 700); s += line(`M${n(x)},${n(y)} q${n(r(-20, 20))},${n(r(60, 120))} ${n(r(-14, 14))},${n(r(140, 300))}`, '#dfe5ea', r(1.5, 6), r(0.1, 0.32)); }
    return [W, H, s];
  },
  skins() {
    const W = 700, H = 1050; let s = '';
    const main = spine(-20, 90, 0.12, 760, 9, 0.13); s += limb(main.p, 34, 9, '#3b2a1d');
    main.p.forEach(([x, y], i) => { for (let k = 0; k < 3; k++) { const a = r(-1.4, 1.5); s += limb(spine(x + r(-20, 20), y, a, r(50, 130), 3, 0.3).p, 9, 1, '#3b2a1d', 2); s += `<path d="M${n(x + r(-30, 30))},${n(y)} l${n(r(-10, 10))},${n(-r(24, 44))} l8,${n(r(24, 40))}Z" fill="#4c3626" stroke="#0d0906" stroke-width="2"/>`; } void i; });
    for (const [q, len] of [[2, 620], [4, 830], [6, 520], [7, 380]]) {
      const [x, y] = main.p[q], pts = Array.from({ length: 12 }, (_, i) => [x + Math.sin(i * 0.7 + q) * 26 + i * 2, y + (i / 11) * len]);
      s += `<g opacity=".93">${limb(pts, 30, 46, '#c9bb9a', 3)}</g>`;
      for (let i = 0; i < 11; i++) for (let k = -2; k <= 2; k++) { const [px, py] = pts[i]; s += line(`M${n(px + k * 7)},${n(py + 6)} l6,${n(len / 34)} l6,${n(-len / 34)}`, i % 3 === 0 ? '#2d2620' : '#8d7f62', 2.4, 0.7); }
      s += line(`M${pts.map(([px, py]) => `${n(px - 9)},${n(py)}`).join(' L')}`, '#fff6df', 4, 0.5);
    }
    return [W, H, s];
  },
  deadtree() {
    const W = 1100, H = 1500; let s = '';
    const grow = (x, y, a, len, w, d) => { const { p, ang } = spine(x, y, a, len, 6, 0.15); s += limb(p, w, w * 0.56, mix('#3e3833', '#6d6459', R() * 0.6), d > 3 ? 6 : 3); const [ex, ey] = p[p.length - 1]; if (d > 3) for (let i = 0; i < 70; i++) { const q = p[Math.floor(r(0, 6))]; s += line(`M${n(q[0] + r(-w / 2.4, w / 2.4))},${n(q[1])} l${n(r(-8, 8))},${n(-r(30, 90))}`, '#130f0c', r(2, 5), 0.5); } if (!d) return; const m = d > 3 ? 3 : 2; for (let i = 0; i < m; i++) grow(ex, ey, ang + (i - (m - 1) / 2) * r(0.55, 0.95) + r(-0.2, 0.2), len * r(0.62, 0.84), w * 0.56, d - 1); if (d > 1) { const q = p[3]; grow(q[0], q[1], ang + (R() < 0.5 ? -1 : 1) * r(0.7, 1.2), len * 0.5, w * 0.36, d - 2); } };
    grow(540, H + 20, -1.6, 470, 118, 5);
    return [W, H, s];
  },
  lodge() {
    const W = 1000, H = 1020; let s = '', q = '';
    for (const [x, dx] of [[430, -70], [470, -28], [520, 24], [560, 66], [500, 5]]) s += limb([[x, 210], [x + dx * 0.6, 100], [x + dx * 1.25, 6]], 17, 11, '#5d4630', 4);
    const d = 'M500,150 C420,420 250,760 90,1010 Q500,1050 910,1010 C750,760 580,420 500,150Z';
    for (let i = 0; i < 15; i++) { const k = i / 14, x = 90 + k * 820; q += line(`M500,150 Q${n(500 + (x - 500) * 0.42)},${n(560)} ${n(x)},1015`, i % 2 ? '#1c120b' : '#f3dfb8', r(4, 13), i % 2 ? 0.28 : 0.16); }
    for (let i = 0; i < 260; i++) { const y = r(260, 1000), w = (y - 150) * 0.47; q += line(`M${n(500 + r(-w, w))},${n(y)} l${n(r(-5, 5))},${n(r(8, 34))}`, '#2b1b10', r(1.4, 3.4), 0.3); }
    const band = (y, c, w) => { const k = (y - 150) * 0.478; q += line(`M${n(500 - k)},${y} Q500,${n(y + 34)} ${n(500 + k)},${y}`, c, w, 0.72); };
    band(800, '#8e2f1c', 26); band(840, '#2a211b', 10); band(770, '#2a211b', 8);
    for (let i = 0; i < 13; i++) { const x = 230 + i * 45; q += `<path d="M${x},${n(905 + Math.sin(i * 0.52) * 12)} l22,-40 l22,40Z" fill="#33251b" fill-opacity=".72"/>`; }
    s += `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#6a5136"/><stop offset=".45" stop-color="#cbb083"/><stop offset="1" stop-color="#57412a"/></linearGradient><radialGradient id="w" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#ffd98a"/><stop offset=".5" stop-color="#f08a30"/><stop offset="1" stop-color="#6d2a0c"/></radialGradient><clipPath id="c"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#g)" stroke="#0d0906" stroke-width="8"/><g clip-path="url(#c)">${q}</g><path d="M500,560 C440,700 408,860 396,1022 L604,1022 C592,860 560,700 500,560Z" fill="url(#w)" stroke="#150c06" stroke-width="8"/><path d="M500,560 C470,700 452,850 446,1022 L396,1022 C408,860 440,700 500,560Z" fill="#7a5f3f" stroke="#150c06" stroke-width="6"/>`;
    return [W, H, s];
  },
  logs() {
    const W = 760, H = 270; let s = '';
    for (const [x, y] of [[200, 128], [330, 108], [450, 110], [570, 132]]) s += stone(x, y, 60, 38, '#6c665e');
    for (const [a, b, c, d] of [[190, 200, 560, 110], [580, 204, 200, 118], [300, 214, 470, 84]]) { s += limb([[a, b], [(a + c) / 2, (b + d) / 2 - 8], [c, d]], 46, 36, '#2c1c12', 5); for (let i = 0; i < 12; i++) { const k = R(); s += line(`M${n(a + (c - a) * k)},${n(b + (d - b) * k + r(-12, 12))} l${n((c - a) * 0.09)},${n((d - b) * 0.09)}`, R() < 0.35 ? '#ff7a1e' : '#0b0604', r(2, 6), 0.8); } }
    for (const [x, y, q] of [[80, 188, 72], [215, 218, 70], [360, 226, 74], [505, 222, 68], [650, 194, 76]]) s += stone(x, y, q, 44, '#77716a');
    return [W, H, s];
  },
  spear() {
    const W = 260, H = 1500; let s = limb([[132, H], [128, 900], [133, 190]], 21, 17, '#7a5a38', 5);
    for (let i = 0; i < 60; i++) s += line(`M${n(130 + r(-6, 6))},${n(r(230, H))} l${n(r(-2, 2))},${n(r(20, 60))}`, '#2a1a0e', 2, 0.5);
    s += '<path d="M132,10 L166,150 L142,214 L122,214 L98,150Z" fill="#7f8588" stroke="#0d0906" stroke-width="6"/><path d="M132,14 L132,210 L122,214 L98,150Z" fill="#4c5357"/>';
    s += '<rect x="112" y="204" width="42" height="74" fill="#8e2f1c" stroke="#0d0906" stroke-width="4"/>' + feather(120, 270, 200, 210, 24) + feather(142, 270, 166, 236, 25) + feather(132, 274, 183, 190, 22);
    return [W, H, s];
  },
  cairn() {
    const W = 700, H = 660; let s = '';
    const rows = [[120, 580, 100], [270, 592, 108], [430, 590, 104], [575, 580, 96], [195, 490, 92], [345, 494, 98], [495, 490, 92], [270, 404, 80], [415, 404, 82], [345, 326, 72]];
    for (const [x, y, q] of rows) s += stone(x, y, q, q * 0.56, mix('#7d776d', '#5b6470', R() * 0.6));
    s += feather(352, 300, 9, 280, 34);
    return [W, H, s];
  },
  rocks() {
    const W = 1400, H = 560; let s = '';
    for (const [x, y, a, b] of [[230, 430, 260, 190], [620, 470, 240, 130], [980, 400, 300, 230], [1270, 490, 190, 120]]) s += stone(x, y, a, b, '#6f675c');
    return [W, H, s];
  },
  grass() {
    const W = 1500, H = 620; let s = '';
    for (let i = 0; i < 460; i++) { const x = 130 + r(0, W - 260), h = r(0.25, 0.95) * H * (0.6 + 0.4 * Math.sin(x / 190) ** 2) * Math.min(1, 0.22 + Math.min(x - 130, W - 130 - x) / 260), b = r(-70, 110), w = r(4, 10), c = mix(mix('#3d4018', '#b99a4a', R()), '#1c1c0c', R() * 0.4); s += `<path d="M${n(x - w)},${H} Q${n(x + b * 0.2)},${n(H - h * 0.55)} ${n(x + b)},${n(H - h)} Q${n(x + b * 0.3 + w)},${n(H - h * 0.5)} ${n(x + w)},${H}Z" fill="${c}"/>`; if (i % 5 === 0) for (let k = 0; k < 8; k++) s += line(`M${n(x + b - k * b * 0.035)},${n(H - h + k * 11)} l${n(k % 2 ? 9 : -9)},-13`, '#d8bd74', 4, 0.9); }
    return [W, H, s];
  },
  feather() { return [260, 760, feather(130, 748, 0, 700, 84)]; },
  knife() {
    const W = 860, H = 260; let s = '<path d="M330,96 C520,70 720,84 836,150 C700,176 500,178 330,166Z" fill="#a9b1b4" stroke="#0d0906" stroke-width="7"/><path d="M330,132 C520,122 700,128 836,150 C700,176 500,178 330,166Z" fill="#6b7478"/><path d="M345,104 C520,82 690,92 800,138" stroke="#fff" stroke-opacity=".6" stroke-width="5" fill="none"/>';
    s += limb([[36, 142], [180, 126], [338, 131]], 62, 56, '#6b4426', 7);
    for (let i = 0; i < 17; i++) s += line(`M${70 + i * 15},${n(102 + r(-3, 3))} l${n(r(3, 11))},58`, i % 3 ? '#c99a62' : '#8e2f1c', 8, 0.9);
    return [W, H, s];
  },
  waterskin() {
    const W = 620, H = 760, body = 'M262,210 C214,262 96,330 84,476 C74,616 176,700 308,702 C446,704 540,612 528,470 C518,338 410,262 366,210Z'; let s = '', q = '';
    s += line('M280,196 C120,150 40,60 96,-20', '#0d0906', 26) + line('M280,196 C120,150 40,60 96,-20', '#6d4526', 17) + line('M350,196 C500,150 584,70 540,-20', '#0d0906', 26) + line('M350,196 C500,150 584,70 540,-20', '#6d4526', 17);
    for (let i = 0; i < 340; i++) { const x = r(90, 530), y = r(230, 700); q += line(`M${n(x)},${n(y)} q${n((308 - x) * 0.05)},${n(r(8, 20))} ${n((308 - x) * 0.04)},${n(r(18, 46))}`, R() < 0.6 ? '#2a170b' : '#e0b283', r(1.4, 3.4), r(0.15, 0.4)); }
    for (const [x, w] of [[210, 60], [300, 20], [396, -50]]) q += line(`M${x + w * 0.4},236 C${x},340 ${x - w * 0.5},470 ${x - w * 0.2},620`, '#1f1108', 7, 0.4);
    q += '<path d="M528,470 C540,612 446,704 308,702 C230,700 160,668 120,612 C260,690 440,640 470,470 C482,390 440,300 380,226 C440,280 520,350 528,470Z" fill="#1a0d06" fill-opacity=".62"/><path d="M150,470 C150,390 200,330 256,290" stroke="#f6d6a4" stroke-width="16" stroke-opacity=".34" fill="none" stroke-linecap="round"/>';
    s += `<defs><linearGradient id="g" x1="0" x2="1" y2=".5"><stop offset="0" stop-color="#a87648"/><stop offset="1" stop-color="#5d381d"/></linearGradient><clipPath id="c"><path d="${body}"/></clipPath></defs><path d="${body}" fill="url(#g)" stroke="#0d0906" stroke-width="9" stroke-linejoin="round"/><g clip-path="url(#c)">${q}</g>`;
    for (let i = 0; i < 15; i++) { const y = 252 + i * 30, x = 316 + Math.sin(i * 0.34) * 22; s += line(`M${n(x - 13)},${y} L${n(x + 13)},${y + 11}`, '#e9cf9d', 6, 0.9); } s += line('M314,236 C346,380 344,520 316,696', '#1c0f07', 5, 0.8);
    s += '<path d="M248,214 C270,236 356,236 380,214 L366,132 L262,132Z" fill="#7a4d2a" stroke="#0d0906" stroke-width="8"/>'; for (let i = 0; i < 5; i++) s += line(`M${252 + i},${168 + i * 11} L${376 - i},${166 + i * 11}`, i % 2 ? '#8e2f1c' : '#d9b77d', 9);
    s += '<path d="M272,132 L278,70 C300,58 334,58 350,70 L356,132Z" fill="#c9a26a" stroke="#0d0906" stroke-width="8"/>' + line('M292,122 L296,78', '#f7e3b6', 8, 0.6);
    // the fire-striker on its thong
    s += line('M372,206 C430,250 452,300 448,372', '#2f1c10', 9) + '<path d="M412,372 L486,366 L494,476 C470,498 430,500 408,482Z" fill="#8d9396" stroke="#0d0906" stroke-width="7"/><path d="M452,369 L486,366 L494,476 L456,494Z" fill="#4d5458"/>';
    return [W, H, s];
  },
  // the two at the storyteller's fire, seen from the side with the fire in front of them
  elder() {
    const W = 1000, H = 1040, robe = 'M132,1032 C120,820 150,600 236,452 C280,384 350,350 420,352 C500,356 552,408 590,486 C640,560 760,640 800,760 C822,840 826,960 822,1032Z'; let s = '', q = '';
    s += line('M676,668 C760,690 860,760 986,884', '#0d0906', 20) + line('M676,668 C760,690 860,760 986,884', '#5a3c22', 13) + line('M960,860 L988,886', '#ff9a3c', 13);
    for (let i = 0; i < 26; i++) { const k = i / 25; q += line(`M${n(300 + k * 260)},${n(380 + Math.abs(k - 0.5) * 60)} C${n(230 + k * 420)},${n(600)} ${n(170 + k * 560)},${n(820)} ${n(140 + k * 680)},1036`, i % 2 ? '#100a06' : '#6b4b30', r(5, 14), i % 2 ? 0.55 : 0.3); }
    for (let i = 0; i < 9; i++) q += `<path d="M${150 + i * 74},${n(946 - Math.sin(i / 8 * 3.1) * 8)} l28,-34 l28,34Z" fill="#8e2f1c" fill-opacity=".6"/>`;
    s += `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#15100c"/><stop offset=".55" stop-color="#3b2a1d"/><stop offset="1" stop-color="#8a5a34"/></linearGradient><linearGradient id="k" x1="0" x2="1"><stop offset="0" stop-color="#3a2013"/><stop offset="1" stop-color="#d08a56"/></linearGradient><clipPath id="c"><path d="${robe}"/></clipPath></defs>`;
    // hair down the back, then the robe over it
    for (let i = 0; i < 70; i++) s += line(`M${n(352 + r(-36, 60))},${n(r(120, 200))} C${n(300 + r(-40, 30))},${n(280)} ${n(280 + r(-40, 40))},${n(380)} ${n(262 + r(-40, 60))},${n(r(460, 640))}`, mix('#4b4743', '#b9b3ab', R()), r(4, 9), 0.95);
    s += feather(330, 176, -128, 250, 26) + feather(326, 206, -152, 230, 24);
    s += '<path d="M372,150 C366,250 376,330 366,380 L500,400 C500,350 500,320 496,300Z" fill="url(#k)" stroke="#0d0906" stroke-width="6"/>';
    // the head, in profile
    s += '<path d="M380,268 C336,216 336,120 410,92 C470,70 522,92 534,138 L540,156 L534,170 L566,222 C570,232 560,238 546,236 L550,250 L541,258 L548,270 L534,282 C540,304 532,322 510,324 C476,326 446,312 430,300 Z" fill="url(#k)" stroke="#0d0906" stroke-width="7" stroke-linejoin="round"/><path d="M500,164 C512,158 524,160 532,166 M506,178 C514,174 522,176 528,180" stroke="#140b06" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M540,238 C520,246 512,262 508,284 M476,176 C466,186 462,200 466,212 M474,120 C492,114 510,116 524,124 M478,136 C494,130 510,132 526,140" stroke="#1d0f07" stroke-width="5" fill="none" stroke-opacity=".75" stroke-linecap="round"/>';
    for (let i = 0; i < 90; i++) { const k = R(), x = 402 + k * 96; s += line(`M${n(x)},${n(92 + (1 - Math.sin(k * 2.4 + 0.5)) * 34 + r(-5, 8))} C${n(x - 60)},${n(120 + r(0, 30))} ${n(376 + r(-26, 26))},${n(210)} ${n(360 + r(-30, 40))},${n(r(270, 390))}`, mix('#57524d', '#d2ccc3', R()), r(3, 7), 0.92); }
    s += line('M352,152 C400,132 470,122 534,142', '#8e2f1c', 15) + line('M352,146 C400,126 470,116 532,136', '#e2b063', 4, 0.8);
    s += `<path d="${robe}" fill="url(#g)" stroke="#0d0906" stroke-width="9"/><g clip-path="url(#c)">${q}</g>`;
    for (let i = 0; i < 170; i++) { const k = i / 169, x = 226 + k * 350, y = 470 - Math.sin(k * 3.1) * 118 + k * 30; s += line(`M${n(x)},${n(y)} l${n(r(-26, 22))},${n(r(26, 62))}`, mix('#2a2320', '#a59a8a', R()), r(4, 9), 0.95); }
    s += '<path d="M600,640 C640,628 690,634 716,662 C726,676 716,696 694,700 C660,704 624,694 604,680Z" fill="url(#k)" stroke="#0d0906" stroke-width="6"/>' + line('M688,664 L716,672 M682,680 L708,688', '#2a160b', 4, 0.8);
    s += line('M590,490 C642,562 762,642 802,762 C822,840 826,950 822,1030', '#ffb066', 9, 0.85) + line('M534,140 L540,156 L534,170 L566,222 M550,250 L541,258 L548,270 L534,282', '#ffc98a', 6, 0.9);
    return [W, H, s];
  },
  boy() {
    const W = 860, H = 900, robe = 'M96,892 C92,690 130,520 216,430 C262,384 330,372 384,392 C440,414 470,452 500,500 C560,470 640,486 676,560 C712,640 730,800 740,892Z'; let s = '', q = '';
    for (let i = 0; i < 20; i++) { const k = i / 19; q += line(`M${n(250 + k * 200)},${n(400)} C${n(190 + k * 360)},${n(560)} ${n(130 + k * 520)},${n(720)} ${n(106 + k * 630)},896`, i % 2 ? '#0d0906' : '#5d4a38', r(5, 13), i % 2 ? 0.5 : 0.3); }
    s += `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#110d0b"/><stop offset=".6" stop-color="#33281f"/><stop offset="1" stop-color="#80573a"/></linearGradient><linearGradient id="k" x1="0" x2="1"><stop offset="0" stop-color="#341d12"/><stop offset="1" stop-color="#d59462"/></linearGradient><clipPath id="c"><path d="${robe}"/></clipPath></defs>`;
    s += '<path d="M282,300 L280,420 L400,430 L394,330Z" fill="url(#k)" stroke="#0d0906" stroke-width="6"/>';
    s += '<path d="M286,300 C236,250 232,140 306,106 C376,78 436,104 450,160 L454,186 L450,198 L472,240 C474,250 464,256 454,254 L456,266 L449,272 L454,284 L442,296 C444,320 430,334 408,334 C372,334 340,320 322,306Z" fill="url(#k)" stroke="#0d0906" stroke-width="7" stroke-linejoin="round"/><path d="M416,196 C428,190 438,192 446,198 M424,210 C430,207 438,208 444,212" stroke="#140b06" stroke-width="7" fill="none" stroke-linecap="round"/>';
    for (let i = 0; i < 130; i++) { const k = R(), x = 300 + k * 128; s += line(`M${n(x)},${n(104 + (1 - Math.sin(k * 2.2 + 0.6)) * 40 + r(-8, 8))} C${n(x - 70)},${n(130 + r(0, 34))} ${n(270 + r(-34, 40))},${n(230)} ${n(258 + r(-44, 60))},${n(r(300, 430))}`, mix('#0b0908', '#4a3a30', R()), r(4, 8), 0.95); }
    s += `<path d="${robe}" fill="url(#g)" stroke="#0d0906" stroke-width="9"/><g clip-path="url(#c)">${q}</g>`;
    s += line('M226,436 C270,396 340,388 392,408 C430,424 456,452 474,486', '#6a5038', 26) + line('M226,436 C270,396 340,388 392,408 C430,424 456,452 474,486', '#241a12', 5, 0.7);
    s += line('M500,500 C560,470 642,488 678,562 C714,640 732,800 742,890', '#ffb066', 8, 0.8) + line('M450,160 L454,186 L450,198 L472,240 M456,266 L449,272 L454,284', '#ffc98a', 6, 0.85);
    return [W, H, s];
  },
  // the same boy, years before, in a doorway with a blanket round him
  child() {
    const W = 560, H = 1040, wrap = 'M150,1034 C140,820 118,640 128,520 C134,432 190,392 280,390 C370,392 426,432 432,520 C442,640 420,820 410,1034Z'; let s = '', q = '';
    for (let i = 0; i < 18; i++) { const k = i / 17; q += line(`M${n(190 + k * 180)},${n(400)} C${n(150 + k * 260)},${n(600)} ${n(150 + k * 250)},${n(840)} ${n(152 + k * 256)},1040`, i % 2 ? '#0e0906' : '#a98a60', r(5, 12), i % 2 ? 0.5 : 0.22); }
    q += line('M110,900 C220,924 340,924 450,900', '#8e2f1c', 30, 0.8) + line('M110,940 C220,964 340,964 450,940', '#1d1410', 12, 0.8) + line('M282,400 C300,560 268,760 292,1036', '#0d0906', 12, 0.9);
    s += `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#9a7448"/><stop offset=".5" stop-color="#5e452e"/><stop offset="1" stop-color="#241910"/></linearGradient><linearGradient id="k" x1="0" x2="1"><stop offset="0" stop-color="#d7925e"/><stop offset=".55" stop-color="#94593a"/><stop offset="1" stop-color="#341c10"/></linearGradient><clipPath id="c"><path d="${wrap}"/></clipPath></defs>`;
    for (let i = 0; i < 90; i++) { const q0 = i % 2 ? 1 : -1; s += line(`M${n(280 + q0 * r(10, 80))},${n(r(130, 170))} C${n(280 + q0 * r(110, 140))},${n(230)} ${n(280 + q0 * r(104, 136))},${n(330)} ${n(280 + q0 * r(70, 126))},${n(r(380, 500))}`, mix('#0a0807', '#3d2d24', R()), r(5, 10), 0.95); }
    s += '<path d="M240,340 L238,410 L324,410 L320,340Z" fill="#7a4a2e" stroke="#0d0906" stroke-width="5"/>';
    s += '<path d="M280,116 C356,116 384,180 378,250 C372,318 326,368 280,370 C234,368 188,318 182,250 C176,180 204,116 280,116Z" fill="url(#k)" stroke="#0d0906" stroke-width="6"/>';
    for (const x of [234, 326]) s += `<path d="M${x - 25},248 C${x - 12},232 ${x + 12},232 ${x + 25},248 C${x + 12},260 ${x - 12},260 ${x - 25},248Z" fill="#f3e6d4" stroke="#140b06" stroke-width="5"/><circle cx="${x}" cy="247" r="11.5" fill="#1a0e07"/><circle cx="${x - 5}" cy="242" r="4.4" fill="#ffe9c0"/>` + line(`M${x - 28},${x < 280 ? 224 : 216} Q${x},207 ${x + 28},${x < 280 ? 216 : 224}`, '#160c07', 8);
    s += line('M278,252 C274,276 268,288 272,296 C280,302 290,300 294,294', '#2a150a', 5, 0.8) + line('M258,326 C272,320 290,320 304,326', '#2a120a', 6.5, 0.95) + line('M268,338 C276,342 286,342 294,338', '#5d2f1c', 4, 0.6);
    for (let i = 0; i < 110; i++) { const k = R() * 2 - 1; s += line(`M${n(280 + k * 16)},${n(106 + r(0, 12))} C${n(280 + k * 90)},${n(112 + r(0, 14))} ${n(280 + k * 118)},${n(170)} ${n(280 + Math.sign(k) * (100 + Math.abs(k) * 28))},${n(r(230, 340))}`, mix('#0a0807', '#40302a', R()), r(4, 8), 0.95); }
    s += `<path d="${wrap}" fill="url(#g)" stroke="#0d0906" stroke-width="8"/><g clip-path="url(#c)">${q}</g>` + line('M140,500 C160,430 212,404 282,404 C352,404 404,430 422,500', '#c0a072', 24) + line('M140,500 C160,430 212,404 282,404 C352,404 404,430 422,500', '#33241a', 5, 0.6);
    return [W, H, s];
  },
  // somebody tied up in a tree, or so it looks
  bundle() {
    const W = 460, H = 1080, body = 'M230,150 C330,170 372,300 366,470 C360,700 316,900 236,1000 C150,900 100,700 96,470 C92,300 132,170 230,150Z'; let s = '', q = '';
    s += line('M226,-20 C236,50 222,100 230,170', '#dfe5ea', 9, 0.85) + line('M250,-20 C236,60 246,110 236,170', '#aab4bb', 6, 0.7);
    for (let i = 0; i < 90; i++) { const y = 160 + i * 9.4 + r(-9, 9), k = Math.sin(((y - 150) / 850) * 3.14) * 140, t = r(-34, 34); q += line('M' + n(230 - k) + ',' + n(y + t) + ' Q230,' + n(y + 34 - t * 0.3) + ' ' + n(230 + k) + ',' + n(y - t), R() < 0.3 ? '#4d555b' : mix('#9aa4aa', '#f3f6f8', R()), r(1.6, 6.5), r(0.35, 0.85)); }
    s += '<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#8f999f"/><stop offset=".35" stop-color="#cfd6da"/><stop offset="1" stop-color="#20272b"/></linearGradient><clipPath id="c"><path d="' + body + '"/></clipPath></defs><path d="' + body + '" fill="url(#g)" stroke="#11171a" stroke-width="7"/><g clip-path="url(#c)">' + q + '</g>';
    for (let i = 0; i < 30; i++) { const y = r(200, 960), side = R() < 0.5 ? -1 : 1; s += line('M' + n(230 + side * r(60, 130)) + ',' + n(y) + ' q' + n(side * r(20, 60)) + ',' + n(r(20, 90)) + ' ' + n(side * r(6, 50)) + ',' + n(r(60, 200)), '#e3e8ec', r(1.4, 3.4), r(0.2, 0.55)); }
    return [W, H + 1200, line('M226,-10 C236,300 222,700 228,1190', '#dfe5ea', 9, 0.85) + line('M250,-10 C234,400 248,800 236,1190', '#aab4bb', 6, 0.7) + '<g transform="translate(0,1200)">' + s + '</g>'];
  },
  coat() {
    const W = 900, H = 980, body = 'M330,120 C390,96 510,96 570,120 L690,190 C760,330 800,480 838,640 L746,690 C716,590 690,520 652,440 C656,600 690,780 716,930 C560,968 340,968 184,930 C210,780 244,600 248,440 C210,520 184,590 154,690 L62,640 C100,480 140,330 210,190Z'; let s = '', q = '';
    for (let i = 0; i < 620; i++) { const x = r(60, 840), y = r(110, 950); q += line('M' + n(x) + ',' + n(y) + ' q' + n((x - 450) * 0.02 + r(-5, 5)) + ',' + n(r(8, 24)) + ' ' + n((x - 450) * 0.04 + r(-7, 7)) + ',' + n(r(18, 50)), R() < 0.55 ? '#1b110a' : mix('#7a5a3c', '#c9a87c', R()), r(1.6, 4), r(0.16, 0.5)); }
    for (const [a, b, c] of [[300, 260, 236], [610, 640, 670], [380, 370, 352], [530, 540, 560]]) q += line('M' + a + ',200 C' + b + ',420 ' + b + ',640 ' + c + ',940', '#120a05', 13, 0.5);
    q += '<path d="M450,130 C470,380 440,660 468,960 L720,960 L850,640 L690,190 L570,120Z" fill="#0c0604" fill-opacity=".3"/>';
    s += '<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#8b6440"/><stop offset="1" stop-color="#4a301b"/></linearGradient><clipPath id="c"><path d="' + body + '"/></clipPath></defs><path d="' + body + '" fill="url(#g)" stroke="#0d0906" stroke-width="9" stroke-linejoin="round"/><g clip-path="url(#c)">' + q + '</g>';
    s += '<path d="M340,126 C380,190 420,216 450,220 C480,216 520,190 560,126 C520,100 380,100 340,126Z" fill="#170d07" stroke="#0d0906" stroke-width="6"/>' + line('M450,220 C458,460 446,700 462,950', '#0d0906', 8);
    for (let i = 0; i < 6; i++) { const y = 290 + i * 92; s += line('M420,' + y + ' L486,' + (y + 8), '#d8bd8c', 9) + '<circle cx="' + (486) + '" cy="' + (y + 8) + '" r="9" fill="#8e2f1c" stroke="#0d0906" stroke-width="3"/>'; }
    for (let i = 0; i < 130; i++) { const x = 334 + i * 1.8, y = 118 - Math.sin((i / 130) * 3.14) * 24; s += line('M' + n(x) + ',' + n(y + 14) + ' l' + n(r(-18, 18)) + ',' + n(-r(16, 46)), mix('#2c2018', '#b6a288', R()), r(3, 7), 0.95); }
    for (let i = 0; i < 46; i++) { const x = 192 + i * 11.4; s += line('M' + n(x) + ',' + n(938 + Math.sin((i / 46) * 3.14) * 22) + ' l' + n(r(-4, 4)) + ',' + n(r(16, 34)), '#a5835a', 4, 0.9); }
    for (let i = 0; i < 24; i++) { const x = r(120, 780), y = r(140, 760); s += line('M' + n(x) + ',' + n(y) + ' q' + n(r(-30, 30)) + ',' + n(r(40, 90)) + ' ' + n(r(-20, 20)) + ',' + n(r(90, 240)), '#eef2f4', r(1.4, 4), r(0.2, 0.5)); }
    return [W, H, s];
  },
  boot() {
    const W = 760, H = 560, body = 'M96,30 C150,14 250,12 306,28 C312,130 322,220 340,300 C420,344 560,360 660,420 C706,450 716,500 690,528 C500,540 260,540 104,528 C84,470 104,400 104,320 C104,220 90,130 96,30Z'; let s = '', q = '';
    for (let i = 0; i < 260; i++) { const x = r(90, 700), y = r(30, 530); q += line('M' + n(x) + ',' + n(y) + ' l' + n(r(-10, 16)) + ',' + n(r(6, 26)), R() < 0.6 ? '#150d08' : '#a8875e', r(1.6, 4), r(0.2, 0.5)); }
    for (let i = 0; i < 90; i++) { const x = r(90, 700); q += line('M' + n(x) + ',' + n(r(420, 540)) + ' l' + n(r(-8, 8)) + ',-' + n(r(10, 40)), mix('#2f4a2a', '#7e9a4c', R()), r(3, 8), 0.8); }
    s += '<defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#96714a"/><stop offset="1" stop-color="#3c281a"/></linearGradient><clipPath id="c"><path d="' + body + '"/></clipPath></defs><path d="' + body + '" fill="url(#g)" stroke="#0d0906" stroke-width="9" stroke-linejoin="round"/><g clip-path="url(#c)">' + q + '<path d="M96,30 C150,14 250,12 306,28 L308,66 C240,52 160,54 98,72Z" fill="#1b1009"/></g>';
    for (let i = 0; i < 6; i++) s += line('M' + n(210 + i * 4) + ',' + (110 + i * 42) + ' L' + n(330 + i * 4) + ',' + (124 + i * 38), '#d3b583', 9, 0.9);
    s += line('M104,506 C260,520 500,520 694,506', '#120b07', 16) + line('M340,300 C420,344 560,360 660,420', '#e2c08c', 6, 0.5);
    return [W, H, s];
  },
  // a place to sit, with a name cut into it by people who had only heard it said
  seat() {
    const W = 1500, H = 620; let s = '', q = '';
    const top = 'M70,150 C240,96 520,110 760,104 C1000,96 1260,92 1430,150 L1440,336 C1200,380 980,372 750,380 C520,388 260,378 60,340Z';
    for (const x of [230, 1180]) s += '<path d="M' + (x - 70) + ',330 L' + (x - 96) + ',600 L' + (x + 104) + ',600 L' + (x + 80) + ',330Z" fill="#3a281a" stroke="#0d0906" stroke-width="9"/>';
    for (let i = 0; i < 210; i++) { const x = r(60, 1300), y = r(110, 370); q += line('M' + n(x) + ',' + n(y) + ' q' + n(r(60, 160)) + ',' + n(r(-9, 9)) + ' ' + n(r(120, 320)) + ',' + n(r(-6, 10)), R() < 0.6 ? '#2a190e' : '#d9b383', r(1.6, 5), r(0.18, 0.5)); }
    for (const [x, y] of [[190, 236], [1318, 210]]) for (let i = 0; i < 6; i++) q += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (12 + i * 14) + '" ry="' + (7 + i * 8) + '" fill="none" stroke="#24150b" stroke-width="5" stroke-opacity=".6"/>';
    s += '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b78a59"/><stop offset=".55" stop-color="#8a6039"/><stop offset="1" stop-color="#3f2815"/></linearGradient><clipPath id="c"><path d="' + top + '"/></clipPath></defs><path d="' + top + '" fill="url(#g)" stroke="#0d0906" stroke-width="10" stroke-linejoin="round"/><g clip-path="url(#c)">' + q + '</g>';
    const L = { M: 'M0,130 L10,0 L52,84 L92,4 L104,132', A: 'M0,132 L46,2 L94,130 M18,88 L78,84', H: 'M4,0 L0,132 M84,4 L88,130 M2,70 L88,62', E: 'M78,6 L6,2 L0,130 L82,126 M4,66 L62,62', R: 'M2,132 L4,4 L66,12 L76,46 L8,72 L84,132', Y: 'M0,2 L42,66 L92,0 M42,66 L36,134' };
    let x = 390; for (const [i, c] of [...'MAHERY'].entries()) { const y = 172 + [0, 9, -6, 5, -3, 10][i]; for (const [dx, dy, col, w, o] of [[4, 5, '#f0cd98', 9, 0.75], [0, 0, '#1a0d05', 15, 1]]) s += '<path transform="translate(' + (x + dx) + ',' + (y + dy) + ') rotate(' + [-3, 2, -1, 3, -2, 2][i] + ')" d="' + L[c] + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-opacity="' + o + '" stroke-linecap="round" stroke-linejoin="round"/>'; x += 122; }
    return [W, H, s];
  },
  // something large, a long way up, that has seen you
  soar() {
    const W = 1500, H = 560; let s = '';
    const feather = (x, y, a, l, w) => { const c = Math.cos(a), q = Math.sin(a), tx = x + c * l, ty = y + q * l; return '<path d="M' + n(x - q * w) + ',' + n(y + c * w) + ' Q' + n(x + c * l * 0.6 - q * w * 1.1) + ',' + n(y + q * l * 0.6 + c * w * 1.1) + ' ' + n(tx) + ',' + n(ty) + ' Q' + n(x + c * l * 0.5 + q * w) + ',' + n(y + q * l * 0.5 - c * w) + ' ' + n(x + q * w) + ',' + n(y - c * w) + 'Z" fill="#0a0a10"/>'; };
    for (const k of [-1, 1]) {
      const X = (v) => 750 + k * v, P = (v, y) => X(v) + ',' + y;
      s += '<path d="M' + P(20, 268) + ' C' + P(150, 214) + ' ' + P(270, 150) + ' ' + P(430, 118) + ' C' + P(500, 104) + ' ' + P(560, 106) + ' ' + P(604, 122) + ' L' + P(588, 178) + ' C' + P(480, 214) + ' ' + P(380, 268) + ' ' + P(286, 322) + ' C' + P(190, 356) + ' ' + P(100, 356) + ' ' + P(20, 346) + 'Z" fill="#0a0a10"/>';
      for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.17; s += feather(X(592 - i * 13), 132 + i * 9, k > 0 ? a : Math.PI - a, 150 - Math.abs(i - 2.4) * 11, 10); }
      for (let i = 0; i < 13; i++) { const v = 510 - i * 36, a = 1.05 + i * 0.035; s += feather(X(v), 170 + i * 13, k > 0 ? a : Math.PI - a, 74 + (i % 3) * 7, 17); }
    }
    s += '<path d="M716,250 C724,214 776,214 784,250 L796,350 C786,404 770,430 750,436 C730,430 714,404 704,350Z" fill="#0a0a10"/><path d="M728,236 C722,196 734,176 752,174 C776,176 782,196 774,236Z" fill="#0a0a10"/><path d="M738,184 C744,158 752,146 766,152 C764,166 766,176 764,190Z" fill="#0a0a10"/>';
    for (let i = -3; i <= 3; i++) s += feather(750 + i * 10, 400, Math.PI / 2 - i * 0.16, 116 - Math.abs(i) * 7, 15);
    return [W, H, s];
  },
  // one for every spring
  stones() {
    const W = 1420, H = 420; let s = '';
    for (const [x, y, q] of [[150, 330, 76], [310, 350, 84], [480, 326, 70], [636, 352, 80], [800, 334, 74], [962, 354, 82], [1120, 332, 72], [1262, 352, 66], [560, 262, 58]]) s += stone(x, y, q, q * 0.62, mix('#efe9dc', '#cfc7b8', R()));
    return [W, H, s];
  },
};

mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2), sizes = {};
await Promise.all(Object.entries(PLATES).filter(([k]) => !only.length || only.includes(k)).map(async ([k, draw], i) => {
  seed = 977 * (i + 3);
  const [w, h, s] = draw();
  sizes[k] = [w, h];
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`)).webp({ quality: 82, alphaQuality: 88 }).toFile(path.join(OUT, `plate-${k}.webp`));
}));
console.log(JSON.stringify(sizes));
