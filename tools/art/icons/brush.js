// The brushes the ability pictures are painted with. Runs in a browser page; everything works in a
// 200 by 200 square. See ../ability-icons.mjs.
/* global ART, ATLAS */
let c = null;
const S = 200, TAU = Math.PI * 2;
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const between = (a, b) => a + (b - a) * rnd();
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const keep = (fn) => { c.save(); fn(); c.restore(); };
const add = (fn) => keep(() => { c.globalCompositeOperation = 'lighter'; fn(); });

// ---------- Ground ----------
function bg(a, b, { x = 100, y = 90, rays = 0, ray = '#ffffff', grain = 60 } = {}) {
  const g = c.createRadialGradient(x, y, 6, x, y, 165);
  g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  for (let i = 0; i < grain; i++) { // loose strokes, so it reads as paint rather than a gradient
    const px = between(-10, 210), py = between(-10, 210), l = between(18, 60), t = Math.atan2(py - y, px - x) + 1.57 + between(-0.3, 0.3);
    keep(() => { c.translate(px, py); c.rotate(t); c.globalAlpha = between(0.02, 0.07); c.fillStyle = rnd() > 0.5 ? '#ffffff' : '#000000'; c.beginPath(); c.ellipse(0, 0, l, between(2, 7), 0, 0, TAU); c.fill(); });
  }
  if (rays) burst(x, y, 24, 200, rays, ray, 0.3);
}
function vignette(k = 0.4) {
  const g = c.createRadialGradient(100, 100, 70, 100, 100, 148);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(5,3,2,${k})`);
  c.fillStyle = g; c.fillRect(0, 0, S, S);
}
function burst(x, y, r0, r1, n, color, alpha = 0.5) {
  add(() => {
    const g = c.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; const o = rnd() * TAU;
    for (let i = 0; i < n; i++) { const a = o + (i / n) * TAU + between(-0.05, 0.05), w = (TAU / n) * between(0.15, 0.36); c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1); c.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1); c.fill(); }
  });
}
const glow = (x, y, r, color, a = 0.8) => add(() => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); });

// ---------- The painted cast ----------
const TINT = {
  red: 'sepia(1) saturate(5) hue-rotate(-38deg) brightness(.8)', green: 'sepia(1) saturate(3.4) hue-rotate(58deg) brightness(.85)', blue: 'sepia(1) saturate(3) hue-rotate(160deg) brightness(.9)',
  violet: 'sepia(1) saturate(3) hue-rotate(215deg) brightness(.8)', gold: 'sepia(.7) saturate(2.4) brightness(1.2)', dark: 'brightness(.13)', dim: 'brightness(.5)', warm: 'brightness(1.18) saturate(1.2)', cold: 'saturate(.7) brightness(1.05) hue-rotate(-8deg)', plain: 'brightness(1.12) contrast(1.06)',
};
function put(img, sx, sy, sw, sh, { x = 100, y = 100, h = 180, rot = 0, flip = false, rim = null, rimW = 7, tint = 'plain', alpha = 1 }) {
  keep(() => {
    const w = (h * sw) / sh;
    c.translate(x, y); c.rotate(rot); if (flip) c.scale(-1, 1);
    c.globalAlpha = alpha;
    c.filter = `${TINT[tint] ?? tint} ${rim ? `drop-shadow(0 0 ${rimW}px ${rim}) drop-shadow(0 0 2px ${rim})` : 'drop-shadow(0 3px 5px rgba(0,0,0,.7))'}`;
    c.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  });
}
/** a whole pose from a fight sheet; `h` is how tall it stands, as long as all of it, head to tail, stays in the picture */
const fig = (art, pose, o = {}) => { const p = ATLAS[art].poses[pose], wide = o.wide ?? 206; put(ART[`f:${art}`], p[0], p[1], p[2], p[3], { ...o, h: Math.min(o.h ?? 180, (wide * p[3]) / p[2]) }); };
/** the pose at the moment a blow lands */
const at = (art, anim, off = 0) => { const a = ATLAS[art].anims[anim]; return a.at + Math.max(0, Math.min(5, a.hit + off)); };
/** the painted head */
const head = (art, o = {}) => put(soft(art), 0, 0, 320, 320, { h: 190, x: 100, y: 106, ...o });
/** the portrait with the edges it was cut at fading out, so a small one never shows a straight cut */
const SOFT = {};
function soft(art) {
  if (SOFT[art]) return SOFT[art];
  const k = document.createElement('canvas'); k.width = k.height = 320;
  const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(ART[`p:${art}`], 0, 0, 320, 320);
  g.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1] of [[0, 316, 0, /elk|moose/.test(art) ? 284 : 240], [4, 0, 44, 0], [316, 0, 280, 0], [0, 2, 0, 18]]) { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 320, 320); }
  return (SOFT[art] = k);
}

// ---------- Blows ----------
/** a blade of light: thin at both ends, bright in the middle */
function slash(x1, y1, x2, y2, w, color, bend = 0.18, core = '#fffdf2') {
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend, nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny);
  const shape = (k) => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx + (nx / L) * w * k, my + (ny / L) * w * k, x2, y2); c.quadraticCurveTo(mx - (nx / L) * w * k, my - (ny / L) * w * k, x1, y1); };
  keep(() => { c.shadowColor = color; c.shadowBlur = 14; c.fillStyle = color; shape(1.25); c.fill(); c.shadowBlur = 0; c.fillStyle = core; shape(0.55); c.fill(); });
}
/** an open wound: dark edges, red inside */
function gash(x1, y1, x2, y2, w, inside = '#e0281c', bend = 0.1) {
  slash(x1, y1, x2, y2, w * 1.5, '#1b0403', bend, '#3d0906'); slash(x1, y1, x2, y2, w * 0.85, inside, bend, '#ff9a6a');
}
/** what this animal's weapons leave behind */
const WEAPON = { bear: ['claw', 4, 15], moose: ['gore', 3, 15], boar: ['tusk', 2, 17], wolf: ['fang', 4, 13], elk: ['gore', 4, 9], platypus: ['spur', 1, 18], mountainLion: ['claw', 4, 10], bobcat: ['claw', 5, 7], buffalo: ['tusk', 2, 24], eagle: ['talon', 3, 13], falcon: ['stoop', 3, 10] };
function marks(animal, color, { x = 100, y = 100, r = 78, wound = false } = {}) {
  const [kind, n, w] = WEAPON[animal], cut = (a, b, d, e, bend = 0.12) => (wound ? gash(x + a, y + b, x + d, y + e, w, color, bend) : slash(x + a, y + b, x + d, y + e, w, color, bend));
  const k = r / 78;
  if (kind === 'claw') for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * (124 / n) * k, l = 1 - Math.abs(i - (n - 1) / 2) * 0.12; cut(o + 34 * k, -76 * k * l, o - 34 * k, 78 * k * l); }
  else if (kind === 'fang') for (const m of [-1, 1]) for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 40 * k, l = i % 3 ? 44 : 66; cut(o, m * (14 + (i % 3 ? 14 : 0)) * k, o * 1.12, m * (14 + l + 10) * k, m * o * 0.002); }
  else if (kind === 'stoop') { for (let i = 0; i < n; i++) { const o = (i - 1) * 30 * k; cut(o - 62 * k, -72 * k + Math.abs(o) * 0.3, o + 40 * k, 62 * k, -0.1); } cut(74 * k, -56 * k, -58 * k, 66 * k, 0.14); }
  else if (kind === 'gore') for (const m of [-1, 1]) for (let i = 0; i < n; i++) { const o = i / n; cut(m * (10 + o * 30) * k, (74 - o * 30) * k, m * (22 + o * 78) * k, (-80 + o * 74) * k, m * 0.16); }
  else if (kind === 'tusk') { cut(-62 * k, -66 * k, -8 * k, 72 * k, 0.3); cut(62 * k, -66 * k, 8 * k, 72 * k, -0.3); }
  else if (kind === 'spur') { cut(-70 * k, -62 * k, 44 * k, 56 * k, 0.32); for (let i = 0; i < 5; i++) drop(x + between(10, 66) * k, y + between(28, 82) * k, between(5, 10), wound ? '#7ad13a' : color); }
  else { for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.72; cut(Math.cos(a) * 82 * k, Math.sin(a) * 82 * k + 8 * k, Math.cos(a) * 10 * k, Math.sin(a) * 6 * k + 12 * k, (i - 1) * 0.16); } cut(4 * k, 84 * k, 0, 24 * k, 0.12); }
}
function star(x, y, r, n, color, core = '#fff6d8') {
  const path = (k) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - 0.2, l = (i % 2 ? 0.36 : i % 4 ? 0.74 : 1) * r * k; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } c.closePath(); };
  keep(() => { c.shadowColor = color; c.shadowBlur = 18; c.fillStyle = color; path(1); c.fill(); c.fillStyle = core; path(0.62); c.fill(); });
}
function cracks(x, y, r, n, color, w = 5) {
  keep(() => { c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'miter'; c.shadowColor = color; c.shadowBlur = 8;
    for (let i = 0; i < n; i++) { let a = (i / n) * TAU + between(-0.2, 0.2), px = x, py = y; for (let s = 0; s < 4; s++) { const l = (r / 4) * between(0.8, 1.2), nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; c.lineWidth = w * (1 - s / 4.4); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny; a += between(-0.6, 0.6); } } });
}
function rocks(n, x, y, r, color = '#6a5a4a') {
  for (let i = 0; i < n; i++) { const a = -Math.PI * between(0.08, 0.92), l = r * between(0.5, 1.05), s = between(6, 15), px = x + Math.cos(a) * l, py = y + Math.sin(a) * l;
    keep(() => { c.translate(px, py); c.rotate(rnd() * 6); const pts = Array.from({ length: 7 }, (_, q) => { const t = (q / 7) * TAU + between(-0.25, 0.25), d = s * between(0.7, 1.2); return [Math.cos(t) * d, Math.sin(t) * d * 0.8]; });
      inked(() => { c.beginPath(); pts.forEach((q) => c.lineTo(...q)); c.closePath(); }, lin(-s, -s, s, s, '#f0dcb8', color, '#2a1c12'), { w: 3.5 }); }); }
}
const poly = (x, y, r, n) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.3; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
function drop(x, y, r, color, rot = 0) {
  keep(() => { c.translate(x, y); c.rotate(rot); const g = c.createRadialGradient(-r * 0.3, r * 0.1, r * 0.1, 0, 0, r * 1.7); g.addColorStop(0, '#fff'); g.addColorStop(0.18, color); g.addColorStop(1, '#0a0302');
    c.beginPath(); c.moveTo(0, -r * 1.9); c.bezierCurveTo(r * 0.5, -r * 0.8, r, -r * 0.2, r, r * 0.25); c.arc(0, r * 0.25, r, 0, Math.PI); c.bezierCurveTo(-r, -r * 0.2, -r * 0.5, -r * 0.8, 0, -r * 1.9); c.fillStyle = g; c.strokeStyle = 'rgba(12,3,2,.85)'; c.lineWidth = Math.max(2, r * 0.16); c.fill(); c.stroke(); });
}
const splash = (x, y, r, n, color) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, l = r * between(0.45, 1.05); drop(x + Math.cos(a) * l, y + Math.sin(a) * l, between(3, 9), color, a - Math.PI / 2 + Math.PI); } };
/** streaks of speed */
function streaks(n, color, { y0 = 20, y1 = 180, rot = 0, a = 0.75 } = {}) {
  add(() => { c.translate(100, 100); c.rotate(rot); c.translate(-100, -100); for (let i = 0; i < n; i++) { const y = between(y0, y1), x = between(-30, 80), l = between(60, 150), g = c.createLinearGradient(x, 0, x + l, 0); g.addColorStop(0, rgba(color, 0)); g.addColorStop(1, rgba(color, a)); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - between(1, 4)); c.lineTo(x + l, y + between(1, 4)); c.fill(); } });
}

// ---------- Shapes ----------
const inked = (path, fill, { line = '#120a06', w = 6, shine = 0, blur = 0, glowC = null } = {}) => keep(() => { if (glowC) { c.shadowColor = glowC; c.shadowBlur = blur || 16; } path(); c.lineWidth = w; c.lineJoin = 'round'; c.strokeStyle = line; c.stroke(); c.fillStyle = fill; c.fill(); if (shine) { c.shadowBlur = 0; path(); c.clip(); c.globalAlpha = shine; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(70, 50, 90, 46, -0.5, 0, TAU); c.fill(); } });
const lin = (x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
/** a hide shield with feathers, the clan's own */
function shield(x, y, r, { hide = '#c79a62', rimC = '#5a2f1a', feathers = true, spikes = 0, spikeC = '#e9dcc0' } = {}) {
  if (feathers) for (const [dx, a] of [[-0.62, 0.35], [-0.25, 0.12], [0.2, -0.1], [0.6, -0.34]]) feather(x + dx * r, y + r * 1.02, r * 0.95, a + Math.PI, '#e8dcc4', '#7c1f16');
  for (let i = 0; i < spikes; i++) { const a = (i / spikes) * TAU; keep(() => { c.translate(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94); c.rotate(a); inked(() => { c.beginPath(); c.moveTo(0, -r * 0.14); c.lineTo(r * 0.42, 0); c.lineTo(0, r * 0.14); c.closePath(); }, spikeC, { w: 4 }); }); }
  inked(() => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, rimC, { w: 7 });
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 2, x, y, r); g.addColorStop(0, '#fbe6bd'); g.addColorStop(0.45, hide); g.addColorStop(1, '#4a2b16');
  keep(() => { c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.fill(); c.strokeStyle = 'rgba(70,30,14,.7)'; c.lineWidth = 3; c.setLineDash([5, 6]); c.beginPath(); c.arc(x, y, r * 0.76, 0, TAU); c.stroke(); });
}
function feather(x, y, l, rot, color = '#efe6d2', tip = '#2a1a12') {
  keep(() => { c.translate(x, y); c.rotate(rot); const path = () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.24, -l * 0.25, l * 0.2, -l * 0.8, 0, -l); c.bezierCurveTo(-l * 0.18, -l * 0.8, -l * 0.2, -l * 0.25, 0, 0); };
    inked(path, lin(0, 0, 0, -l, color, color, tip), { w: 4 }); c.strokeStyle = 'rgba(30,18,10,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, l * 0.12); c.lineTo(0, -l * 0.9); c.stroke();
    for (const k of [0.3, 0.55]) { c.beginPath(); c.moveTo(0, -l * k); c.lineTo(l * 0.15, -l * (k + 0.12)); c.stroke(); } });
}
/** the animal's footprint */
const FOOT = { bear: 'paw5', wolf: 'paw', mountainLion: 'paw', bobcat: 'paw', platypus: 'web', moose: 'hoof', elk: 'hoof', boar: 'hoof', buffalo: 'hoof', eagle: 'bird', falcon: 'bird' };
function track(animal, x, y, s, color, { rot = 0, line = '#160b06', glowC = null } = {}) {
  const kind = FOOT[animal], wide = { moose: 1, elk: 0.82, boar: 0.9, buffalo: 1.25 }[animal] ?? 1;
  keep(() => { c.translate(x, y); c.rotate(rot); const k = s / 50; c.scale(k, k);
    const o = { line, w: 6, glowC, blur: 22 }, e = (a, b, w, h, r = 0) => inked(() => { c.beginPath(); c.ellipse(a, b, w, h, r, 0, TAU); }, color, o);
    if (kind === 'hoof') for (const m of [-1, 1]) inked(() => { c.beginPath(); c.moveTo(m * 4 * wide, 34); c.bezierCurveTo(m * 34 * wide, 40, m * 36 * wide, -8, m * 9 * wide, -44); c.bezierCurveTo(m * 2, -20, m * 3, 8, m * 4 * wide, 34); }, color, o);
    else if (kind === 'bird') { for (const [a, l] of [[-0.75, 48], [0, 56], [0.75, 48], [Math.PI, 30]]) keep(() => { c.rotate(a); inked(() => { c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(-8, -l * 0.6, 0, -l); c.quadraticCurveTo(8, -l * 0.6, 6, 4); c.closePath(); }, color, o); }); e(0, 0, 10, 10); }
    else if (kind === 'web') inked(() => { c.beginPath(); c.moveTo(-10, 42); c.lineTo(-50, -8); c.quadraticCurveTo(-28, 0, -30, -36); c.quadraticCurveTo(-12, -12, 0, -52); c.quadraticCurveTo(12, -12, 30, -36); c.quadraticCurveTo(28, 0, 50, -8); c.lineTo(10, 42); c.closePath(); }, color, o);
    else { const five = kind === 'paw5'; inked(() => { c.beginPath(); if (five) c.ellipse(0, 18, 34, 20, 0, 0, TAU); else { c.moveTo(0, -6); c.bezierCurveTo(18, -6, 32, 18, 26, 30); c.bezierCurveTo(18, 40, 8, 30, 0, 32); c.bezierCurveTo(-8, 30, -18, 40, -26, 30); c.bezierCurveTo(-32, 18, -18, -6, 0, -6); } }, color, o);
      for (const [a, b] of five ? [[-36, -10], [-19, -24], [0, -29], [19, -24], [36, -10]] : [[-32, -8], [-12, -28], [12, -28], [32, -8]]) { e(a, b, five ? 8 : 9, five ? 9 : 12, a * 0.01); if (five || animal === 'wolf') inked(() => { c.beginPath(); c.moveTo(a * 1.06 - 4, b - 13); c.lineTo(a * 1.18, b - 29); c.lineTo(a * 1.06 + 4, b - 13); c.closePath(); }, color, { line, w: 4 }); } }
  });
}
function skull(x, y, s, color = '#e8e0c8', eyes = '#ff4a2a') {
  keep(() => { c.translate(x, y); c.scale(s / 50, s / 50);
    inked(() => { c.beginPath(); c.moveTo(-20, 44); c.lineTo(-22, 22); c.bezierCurveTo(-56, 12, -48, -48, 0, -48); c.bezierCurveTo(48, -48, 56, 12, 22, 22); c.lineTo(20, 44); c.closePath(); }, lin(-40, -40, 30, 50, '#fffbe9', color, '#6f654c'), { w: 7 });
    for (const m of [-1, 1]) { inked(() => { c.beginPath(); c.ellipse(m * 19, -4, 12, 14, m * 0.3, 0, TAU); }, '#130a08', { w: 1 }); glow(m * 19, -3, 13, eyes, 1); }
    c.fillStyle = '#130a08'; c.beginPath(); c.moveTo(0, 8); c.lineTo(6, 20); c.lineTo(-6, 20); c.fill(); c.strokeStyle = '#130a08'; c.lineWidth = 3; for (const a of [-11, 0, 11]) { c.beginPath(); c.moveTo(a, 28); c.lineTo(a, 43); c.stroke(); } });
}
function heart(x, y, s, a = '#ff8a6a', b = '#a3121c', glowC = '#ff5a4a') {
  keep(() => { c.translate(x, y); c.scale(s / 50, s / 50); const p = () => { c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(-70, -2, -44, -54, 0, -22); c.bezierCurveTo(44, -54, 70, -2, 0, 46); }; inked(p, lin(-30, -40, 20, 50, a, b), { w: 7, glowC, blur: 24 }); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-20, -18, 11, 6, -0.7, 0, TAU); c.fill(); });
}
function leaf(x, y, l, rot, a = '#c6f07a', b = '#2f7a2c') {
  keep(() => { c.translate(x, y); c.rotate(rot); inked(() => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.42, -l * 0.25, l * 0.34, -l * 0.75, 0, -l); c.bezierCurveTo(-l * 0.34, -l * 0.75, -l * 0.42, -l * 0.25, 0, 0); }, lin(0, -l, 0, 0, a, b), { w: 4 }); c.strokeStyle = 'rgba(20,50,12,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, l * 0.15); c.lineTo(0, -l * 0.85); c.stroke(); });
}
function swirl(x, y, r, color, { turns = 1.6, w = 11, dir = 1, start = 0, core = '#ffffff' } = {}) {
  const line = (k, col) => { c.strokeStyle = col; c.lineCap = 'round'; let px, py; for (let i = 0; i <= 70; i++) { const t = i / 70, a = start + dir * t * turns * TAU, l = r * (0.12 + 0.88 * t), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l * 0.86; if (i) { c.lineWidth = w * k * Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.08)); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); } px = nx; py = ny; } };
  keep(() => { c.shadowColor = color; c.shadowBlur = 12; line(1, color); c.shadowBlur = 0; line(0.4, core); });
}
const ring = (x, y, r, color, w = 6, a = 1) => keep(() => { c.globalAlpha = a; c.shadowColor = color; c.shadowBlur = 14; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); });
/** sound rolling out of a mouth */
const waves = (x, y, color, { n = 3, r = 34, gap = 22, dir = 0, spread = 0.75, w = 9 } = {}) => { for (let i = 0; i < n; i++) keep(() => { c.shadowColor = color; c.shadowBlur = 12; c.lineCap = 'round'; for (const [k, col] of [[1, color], [0.4, '#fffbe8']]) { c.strokeStyle = col; c.lineWidth = w * k * (1 + i * 0.18); c.beginPath(); c.arc(x, y, r + i * gap, dir - spread, dir + spread); c.stroke(); } }); };
function reticle(x, y, r, color) {
  ring(x, y, r, color, 7); ring(x, y, r * 0.72, color, 3, 0.7);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; keep(() => { c.translate(x, y); c.rotate(a); inked(() => { c.beginPath(); c.moveTo(r * 0.72, 0); c.lineTo(r * 1.32, -9); c.lineTo(r * 1.32, 9); c.closePath(); }, color, { w: 4, glowC: color }); }); }
}
function eye(x, y, s, iris = '#ffcf3a', slit = true) {
  keep(() => { c.translate(x, y); c.scale(s / 50, s / 50); const lid = () => { c.beginPath(); c.moveTo(-52, 4); c.quadraticCurveTo(-8, -46, 52, -6); c.quadraticCurveTo(8, 34, -52, 4); }; inked(lid, '#120a08', { w: 8, glowC: iris, blur: 26 }); lid(); c.clip(); const g = c.createRadialGradient(0, -6, 2, 0, -6, 30); g.addColorStop(0, '#fffbd8'); g.addColorStop(0.5, iris); g.addColorStop(1, '#5a1a06'); c.fillStyle = g; c.beginPath(); c.arc(0, -6, 27, 0, TAU); c.fill(); c.fillStyle = '#070303'; c.beginPath(); c.ellipse(0, -6, slit ? 6 : 12, slit ? 24 : 12, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(9, -15, 4, 0, TAU); c.fill(); });
}
const moon = (x, y, r, a = '#fff6dc', b = '#d9b98a') => { glow(x, y, r * 1.9, a, 0.55); keep(() => { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 0.16; c.fillStyle = '#2a1408'; for (const [dx, dy, k] of [[-0.3, 0.2, 0.22], [0.35, -0.25, 0.16], [0.2, 0.42, 0.13]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, k * r, 0, TAU); c.fill(); } }); };
function web(x, y, r, color = '#e9e6f4', n = 8, w = 3.4) {
  keep(() => { c.strokeStyle = color; c.shadowColor = color; c.shadowBlur = 8; c.lineCap = 'round'; const p = (i, l) => [x + Math.cos((i / n) * TAU + 0.2) * l, y + Math.sin((i / n) * TAU + 0.2) * l]; for (let i = 0; i < n; i++) { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(...p(i, r)); c.stroke(); for (const k of [0.28, 0.52, 0.78]) { const a = p(i, r * k), b = p(i + 1, r * k), m = p(i + 0.5, r * k * 0.74); c.lineWidth = w * 0.8; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...m, ...b); c.stroke(); } } });
}
/** a jaw full of teeth closing from above and below */
function jaws(color = '#fff4dc', { top = 34, bottom = 170, n = 5, l = 46, gum = '#5a0f12' } = {}) {
  for (const up of [true, false]) { const y = up ? top : bottom, d = up ? 1 : -1; keep(() => { c.fillStyle = gum; c.fillRect(-5, up ? -5 : y - 2, 210, up ? y + 7 : 210 - y); });
    for (let i = 0; i < n; i++) { const w = 200 / n, x = i * w, k = i === 0 || i === n - 1 ? 1.35 : i === (n - 1) / 2 ? 0.7 : 0.9; inked(() => { c.beginPath(); c.moveTo(x + 2, y); c.quadraticCurveTo(x + w * 0.38, y + d * l * k * 0.6, x + w / 2, y + d * l * k); c.quadraticCurveTo(x + w * 0.62, y + d * l * k * 0.6, x + w - 2, y); c.closePath(); }, lin(0, y, 0, y + d * l * k, '#b79a6c', color), { w: 4 }); } }
}
function arrow(x, y, s, color, rot = 0) { keep(() => { c.translate(x, y); c.rotate(rot); c.scale(s / 50, s / 50); inked(() => { c.beginPath(); c.moveTo(0, 46); c.lineTo(-38, 4); c.lineTo(-15, 4); c.lineTo(-15, -44); c.lineTo(15, -44); c.lineTo(15, 4); c.lineTo(38, 4); c.closePath(); }, lin(0, -44, 0, 46, '#ffffff', color), { w: 7, glowC: color }); }); }
function spear(x1, y1, x2, y2, { head: hc = '#dfe4ea', shaft = '#8a5a30', broken = false, w = 9 } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  keep(() => { c.translate(x1, y1); c.rotate(a);
    const bar = (f, t) => inked(() => { c.beginPath(); c.rect(f, -w / 2, t - f, w); }, lin(0, -w, 0, w, '#d79a5c', shaft, '#3c2110'), { w: 5 });
    if (broken) { bar(0, L * 0.42); c.translate(L * 0.5, 10); c.rotate(0.5); bar(0, L * 0.3); c.translate(-L * 0.4, 0); } else bar(0, L * 0.76);
    inked(() => { const h = L * 0.76; c.beginPath(); c.moveTo(h - 4, -w * 1.5); c.lineTo(L, 0); c.lineTo(h - 4, w * 1.5); c.lineTo(h + 6, 0); c.closePath(); }, lin(0, -w, 0, w, '#ffffff', hc, '#6b737c'), { w: 5 });
    inked(() => { c.beginPath(); c.rect((broken ? 0.68 : 0.68) * L, -w * 0.9, L * 0.08, w * 1.8); }, '#a3261a', { w: 3 }); });
}
/** shards flying away from a broken thing */
function shards(x, y, r0, r1, n, a, b) {
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU + between(-0.2, 0.2), l = between(r0, r1), s = between(12, 26); keep(() => { c.translate(x + Math.cos(t) * l, y + Math.sin(t) * l); c.rotate(t + between(-0.5, 0.5)); inked(() => { c.beginPath(); c.moveTo(-s, -s * 0.42); c.lineTo(s, -s * 0.12); c.lineTo(s * 0.4, s * 0.5); c.lineTo(-s * 0.7, s * 0.36); c.closePath(); }, lin(-s, -s, s, s, a, b), { w: 4, glowC: a, blur: 10 }); }); }
}
const sparks = (n, color, x = 100, y = 100, r = 95) => add(() => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, l = Math.sqrt(rnd()) * r, s = between(1.5, 4.5); c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 8; c.beginPath(); c.arc(x + Math.cos(a) * l, y + Math.sin(a) * l, s, 0, TAU); c.fill(); } });
function water(y, color = '#4f8f9a', n = 3, crest = '#dff6f2') {
  for (let i = 0; i < n; i++) keep(() => { const b = y + i * 24; c.fillStyle = lin(0, b - 12, 0, b + 60, crest, color, '#10262a'); c.globalAlpha = 0.86; c.beginPath(); c.moveTo(-5, 210); c.lineTo(-5, b); for (let x = -5; x <= 205; x += 35) c.quadraticCurveTo(x + 17 + (i % 2) * 8, b - 20 + (i % 2) * 6, x + 35, b); c.lineTo(205, 210); c.fill(); });
}
const smoke = (x, y, r, color, n = 9, a = 0.4) => { for (let i = 0; i < n; i++) { const t = (i / n) * TAU, l = r * between(0.3, 0.85), k = r * between(0.35, 0.6); keep(() => { const px = x + Math.cos(t) * l, py = y + Math.sin(t) * l, g = c.createRadialGradient(px - k * 0.3, py - k * 0.3, 1, px, py, k); g.addColorStop(0, rgba(color, a * 1.6 > 1 ? 1 : a * 1.6)); g.addColorStop(0.6, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); c.fillStyle = g; c.fillRect(px - k, py - k, k * 2, k * 2); }); } };
function flame(x, y, s, a = '#fff2a8', b = '#ff7a1a', d = '#a3150a') {
  for (const [k, col, h] of [[1, d, 1], [0.74, b, 0.86], [0.44, a, 0.62]]) keep(() => { c.translate(x, y); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; const w = s * 0.5 * k, t = s * 1.3 * h; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w * 1.6, -t * 0.1, -w * 0.9, -t * 0.5, -w * 0.35, -t * 0.66); c.quadraticCurveTo(-w * 0.2, -t * 0.5, w * 0.05, -t); c.bezierCurveTo(w * 0.5, -t * 0.66, w * 1.6, -t * 0.4, 0, 0); c.fill(); });
}
