// Cuts the high-resolution drawings into actors for the story scenes (src/film).
//
//   node tools/art/film-actors.mjs [id ...]
//
// Mahery wears a travelling cloak in the story and drops it to fight, so his drawings get one
// painted on here: hide over the back, a fur collar round the shoulders.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ART = path.join(ROOT, 'public/art'), OUT = path.join(ART, 'film');
const HEROES = ['bear', 'moose', 'boar', 'wolf', 'elk', 'mountainLion', 'bobcat', 'buffalo', 'eagle', 'platypus', 'falcon'];
const PAD = 70;

/** Which way each three-quarter drawing looks: 1 right, -1 left. */
const LOOKS = { snake: 1, bobcat: 1, buffalo: 1, elk: 1, moose: 1, mountainLion: 1, platypus: 1, wolf: 1 };

const LIST = [];
for (const a of HEROES) {
  LIST.push({ id: `mahery-${a}-front`, src: `mahery/${a}/front.png`, cloak: 'front', facing: 1 });
  LIST.push({ id: `mahery-${a}-back`, src: `mahery/${a}/right.png`, cloak: 'back', facing: -1 });
  LIST.push({ id: `${a}-front`, src: `companions/${a}/front.png`, facing: 1 });
  LIST.push({ id: `${a}-side`, src: `companions/${a}/right.png`, facing: LOOKS[a] ?? -1 });
}
for (const e of ['snake', 'spider', 'crocodile', 'vulture', 'raven']) {
  LIST.push({ id: `enemy-${e}-front`, src: `enemies/${e}/front.png`, facing: 1 });
  LIST.push({ id: `enemy-${e}-side`, src: `enemies/${e}/left.png`, facing: LOOKS[e] ?? -1 });
}
LIST.push({ id: 'man-front', src: 'mahery/default/front.png', facing: 1 });
LIST.push({ id: 'man-side', src: 'mahery/default/left.png', facing: 1 });
LIST.push({ id: 'father-front', src: 'mahery/default/front.png', facing: 1, cloak: 'front' });
// the walking man comes off a sheet with a white ground
LIST.push({ id: 'man-walk', sheet: '../../reference-art/mahery-default/unused-walking-alt.jpeg', box: [150, 60, 640, 1420], facing: 1 });
LIST.push({ id: 'man-stride', sheet: '../../reference-art/mahery-default/unused-walking-alt.jpeg', box: [1130, 60, 640, 1420], facing: 1 });
// Rill: the same drawing in a drifter's greys, without the feathers
LIST.push({ id: 'rill-side', src: 'mahery/default/right.png', facing: -1, drifter: true });
LIST.push({ id: 'rill-front', src: 'mahery/default/front.png', facing: 1, drifter: true });

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** Paper showing through between an arm and a body: big patches of pure white. */
function clearPaper(d, w, h, from = 0.17) {
  const seen = new Uint8Array(w * h), white = (i) => d[i * 4 + 3] > 8 && Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 243;
  for (let s = Math.floor(h * from) * w; s < w * h; s++) {
    if (seen[s] || !white(s)) continue;
    const stack = [s], blob = [];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop(); blob.push(i);
      for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j] && white(j)) { seen[j] = 1; stack.push(j); }
    }
    if (blob.length < 420) continue;
    for (const i of blob) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const j = i + dy * w + dx;
      if (j >= 0 && j < w * h && Math.min(d[j * 4], d[j * 4 + 1], d[j * 4 + 2]) > 150) d[j * 4 + 3] = 0;
    }
  }
}
/** Pull the edge in by a pixel and soften it, which takes the pale fringe of the cut-out with it. */
function trimEdge(d, w, h) {
  const a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!a[i]) continue;
    let low = 255, sum = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = a[i + dy * w + dx]; low = Math.min(low, v); sum += v; }
    const v = Math.round((low + (sum / 9) * 0.55) / 1.55);
    d[i * 4 + 3] = Math.min(a[i], low === 255 ? 255 : v * 0.8);
    if (low < 255) { const l = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); if (l > 150) for (let c = 0; c < 3; c++) d[i * 4 + c] *= 0.45; }
  }
}
function drift(d, w, h) {
  for (let i = 0; i < w * h; i++) {
    const y = Math.floor(i / w) / h;
    let [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = 0.3 * r + 0.59 * g + 0.11 * b;
    const hide = r > g && g > b && g / Math.max(1, r) > 0.68 && y > 0.36; // the tan of his leggings, not skin
    if (hide) { r = l * 0.82 + 8; g = l * 0.86 + 8; b = l * 0.9 + 10; }
    else if (y > 0.13) { r = r * 0.86 + l * 0.08; g = g * 0.88 + l * 0.06; b = b * 0.9 + l * 0.05; }
    void mx; void mn;
    d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b;
  }
}

function extent(d, w, h, y) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) { if (a < 0) a = x; b = x; } return [a, b]; }

/** A hide cloak as SVG, in the pixel space of the padded drawing. Returns what goes behind and in front of the body. */
function cloak(kind, w, h, m, seed) {
  const R = rng(seed), { cx, neck, sh, half, hem } = m;
  const wide = half * (kind === 'back' ? 1.04 : 1.13), low = half * (kind === 'back' ? 1.36 : 1.5);
  const steps = 15, edge = [];
  for (let i = 0; i <= steps; i++) { const k = i / steps, x = cx + low - 2 * low * k; edge.push([x + (R() - 0.5) * 14, hem + Math.sin(k * 21) * 10 + (R() - 0.5) * 26]); }
  const arm = sh + 105, slope = (q) => `${cx + q * half * 0.62},${neck + (sh - neck) * 0.5} ${cx + q * wide * 0.97},${sh - 6} ${cx + q * wide},${arm}`;
  const shape = `M${cx - half * 0.24},${neck} C${slope(-1)} C${cx - wide * 1.05},${(sh + hem) / 2} ${cx - low * 0.93},${hem - 190} ${edge[steps][0]},${edge[steps][1]} L${edge.slice().reverse().map((p) => p.join(',')).join(' L')} C${cx + low * 0.93},${hem - 190} ${cx + wide * 1.05},${(sh + hem) / 2} ${cx + wide},${arm} C${cx + wide * 0.97},${sh - 6} ${cx + half * 0.62},${neck + (sh - neck) * 0.5} ${cx + half * 0.24},${neck} Z`;
  let folds = '', hatch = '', fringe = '', band = '';
  for (let i = 0; i < 13; i++) {
    const k = (i + 0.5 + (R() - 0.5) * 0.5) / 13, x0 = cx + (k - 0.5) * 2 * wide * 0.86, x1 = cx + (k - 0.5) * 2 * low * 0.97, y0 = sh - 20 + Math.abs(k - 0.5) * 90 + R() * 30, bow = (k - 0.5) * 36 + (R() - 0.5) * 30;
    folds += `<path d="M${x0},${y0} C${x0 + bow},${(y0 * 2 + hem) / 3} ${x1 - bow * 0.4},${(y0 + hem * 2) / 3} ${x1},${hem - 6}" stroke="#120904" stroke-opacity="${0.3 + R() * 0.32}" stroke-width="${7 + R() * 17}" fill="none"/>`;
    folds += `<path d="M${x0 + 16},${y0 + 14} C${x0 + bow + 17},${(y0 * 2 + hem) / 3} ${x1 - bow * 0.4 + 17},${(y0 + hem * 2) / 3} ${x1 + 15},${hem - 14}" stroke="#c08a58" stroke-opacity="${0.12 + R() * 0.16}" stroke-width="${5 + R() * 9}" fill="none"/>`;
  }
  for (let i = 0; i < 620; i++) { const y = sh + R() * (hem - sh), q = (y - sh) / (hem - sh), x = cx + (R() - 0.5) * 2 * (wide + (low - wide) * q) * 0.98, l = 9 + R() * 24; hatch += `<path d="M${x},${y} l${(x - cx) * 0.02 + (R() - 0.5) * 5},${l}" stroke="${R() < 0.6 ? '#1a0d06' : '#b98556'}" stroke-opacity="${0.12 + R() * 0.22}" stroke-width="${1 + R() * 1.8}"/>`; }
  for (let i = 0; i < 74; i++) { const k = i / 73, x = cx + low * 0.97 - 2 * low * 0.97 * k, y = hem - 8 + Math.sin(k * 21) * 10; fringe += `<path d="M${x},${y} q${(R() - 0.5) * 12},${22 + R() * 14} ${(R() - 0.5) * 18},${46 + R() * 26}" stroke="${R() < 0.5 ? '#3a2012' : '#5a3720'}" stroke-width="${4 + R() * 3}" fill="none" stroke-linecap="round"/>`; }
  for (const [dy, c, t] of [[-86, '#d8b27a', 5], [-70, '#8e2f1c', 13], [-54, '#d8b27a', 5]]) band += `<path d="M${cx - low * 0.99},${hem + dy} Q${cx},${hem + dy + 34} ${cx + low * 0.99},${hem + dy}" stroke="${c}" stroke-opacity=".62" stroke-width="${t}" fill="none"/>`;
  const body = `<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6b452b"/><stop offset=".45" stop-color="#4c2f1d"/><stop offset="1" stop-color="#2c1a10"/></linearGradient><linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".24" stop-color="#000" stop-opacity="0"/><stop offset=".76" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient><filter id="soft"><feGaussianBlur stdDeviation="3.2"/></filter><clipPath id="c"><path d="${shape}"/></clipPath></defs>${fringe}<path d="${shape}" fill="url(#g)" stroke="#140a05" stroke-width="6" stroke-linejoin="round"/><g clip-path="url(#c)"><g filter="url(#soft)">${folds}</g>${hatch}${band}<path d="${shape}" fill="url(#s)"/></g>`;
  // the collar: many short strokes of fur lying out from the neck
  let fur = '';
  const rows = 9, tones = ['#1d1815', '#332b25', '#54493f', '#7b6d5f', '#a59683', '#d3c6b1'];
  for (let r = 0; r < rows; r++) for (let i = 0; i < 330; i++) {
    const k = i / 329 * 2 - 1 + (R() - 0.5) * 0.02;
    if (kind === 'front' && Math.abs(k) < 0.27 + r * 0.012) continue; // open at the throat
    const x = cx + k * half * ((kind === 'back' ? 0.9 : 0.98) + r * 0.018) + (R() - 0.5) * 8, sag = kind === 'back' ? 10 : -8;
    const y = neck + 2 + r * 8 + Math.abs(k) ** 1.35 * (sh - neck) * (kind === 'back' ? 1.25 : 1.1) + (1 - k * k) * sag + (R() - 0.5) * 12;
    const len = 24 + R() * 34, ang = Math.PI / 2 - k * 0.75 + (R() - 0.5) * 0.62 + Math.sin(k * 23 + r) * 0.16;
    const t = tones[Math.min(5, Math.max(0, Math.floor((r / rows) * 1.6 + R() * R() * 5.2)))], wd = 1.3 + R() * 1.7;
    const nx = -Math.sin(ang) * wd, ny = Math.cos(ang) * wd, bx = (R() - 0.5) * 9, tx = x + Math.cos(ang) * len + bx, ty = y + Math.sin(ang) * len;
    fur += `<path d="M${(x - nx).toFixed(1)},${(y - ny).toFixed(1)} Q${((x + tx) / 2 - nx * 0.7 - bx * 0.4).toFixed(1)},${((y + ty) / 2).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} Q${((x + tx) / 2 + nx * 0.7 - bx * 0.4).toFixed(1)},${((y + ty) / 2).toFixed(1)} ${(x + nx).toFixed(1)},${(y + ny).toFixed(1)}Z" fill="${t}"/>`;
  }
  const svg = (inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inner}</svg>`);
  return { body: svg(body), fur: svg(fur) };
}

/** Belt and hide wrap, for the two drawings that have only fur. */
function wrap(w, h, cx, y, half) {
  const R = rng(5), hang = 250; let fr = '', fold = '';
  for (let i = 0; i < 9; i++) { const x = cx - 78 + i * 19 + R() * 6; fold += `<path d="M${x},${y + 26} q${(R() - 0.5) * 20},120 ${(x - cx) * 0.12},${hang - 40}" stroke="${i % 2 ? '#1f0f08' : '#8a4a2a'}" stroke-opacity=".5" stroke-width="${4 + R() * 6}" fill="none"/>`; }
  for (let i = 0; i < 26; i++) { const x = cx - 84 + i * 6.7; fr += `<path d="M${x},${y + hang - 26 - Math.abs(x - cx) * 0.35} l${(R() - 0.5) * 8},${26 + R() * 16}" stroke="#2f180d" stroke-width="4" stroke-linecap="round"/>`; }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6a3520"/><stop offset="1" stop-color="#3a1b10"/></linearGradient></defs>${fr}<path d="M${cx - 92},${y + 8} C${cx - 98},${y + 90} ${cx - 92},${y + 170} ${cx - 86},${y + hang - 46} Q${cx - 40},${y + hang - 14} ${cx + 4},${y + hang} Q${cx + 46},${y + hang - 18} ${cx + 88},${y + hang - 50} C${cx + 92},${y + 170} ${cx + 98},${y + 90} ${cx + 92},${y + 8} Z" fill="url(#g)" stroke="#160a05" stroke-width="6"/>${fold}<path d="M${cx - half},${y - 14} Q${cx},${y + 26} ${cx + half},${y - 14}" stroke="#160a05" stroke-width="32" fill="none"/><path d="M${cx - half},${y - 14} Q${cx},${y + 26} ${cx + half},${y - 14}" stroke="#5b3a22" stroke-width="22" fill="none"/><path d="M${cx - half},${y - 19} Q${cx},${y + 20} ${cx + half},${y - 19}" stroke="#a97a4c" stroke-opacity=".6" stroke-width="4" fill="none"/></svg>`);
}

async function build(a) {
  let img = a.sheet
    ? sharp(path.join(ART, a.sheet)).extract({ left: a.box[0], top: a.box[1], width: a.box[2], height: a.box[3] }).ensureAlpha()
    : sharp(path.join(ART, a.src)).ensureAlpha();
  let { data: d, info: { width: w, height: h } } = await img.raw().toBuffer({ resolveWithObject: true });
  if (a.sheet) { // knock out the paper by flooding in from the edge
    const seen = new Uint8Array(w * h), st = [];
    for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
    while (st.length) { const i = st.pop(); if (i < 0 || i >= w * h || seen[i] || Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 222) continue; seen[i] = 1; d[i * 4 + 3] = 0; st.push(i - 1, i + 1, i - w, i + w); }
  }
  clearPaper(d, w, h, a.id.startsWith('platypus') ? 0.5 : /^(eagle|falcon)/.test(a.id) ? 0.74 : 0.17);
  if (a.id.startsWith('platypus')) for (let i = Math.floor(h * 0.84) * w; i < w * h; i++) { const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; if (Math.min(r, g, b) > 140 && Math.max(r, g, b) - Math.min(r, g, b) < 26) d[i * 4 + 3] = 0; }
  if (a.drifter) drift(d, w, h);
  trimEdge(d, w, h);
  let left = w, right = 0, top = h, bottom = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  const wide = a.cloak ? 210 : PAD, W = right - left + 1 + wide * 2, H = bottom - top + 1 + PAD + 14;
  const cut = await sharp(d, { raw: { width: w, height: h, channels: 4 } }).extract({ left, top, width: right - left + 1, height: bottom - top + 1 }).png().toBuffer();
  const layers = [];
  const place = { input: cut, left: wide, top: PAD };
  if (a.cloak) {
    const { data: q } = await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } }).composite([place]).raw().toBuffer({ resolveWithObject: true });
    // The crown of the head without antlers or feathers: measure down from the shoulders instead.
    const tall = 1330, base = H - 14, at = (f) => Math.round(base - tall * (1 - f));
    const [l, r] = extent(q, W, H, at(0.225));
    const cx = (l + r) / 2, half = Math.min(270, (r - l) / 2);
    const m = { cx, half, neck: at(a.cloak === 'back' ? 0.118 : 0.128), sh: at(0.19), hem: at(0.8) };
    const c = cloak(a.cloak, W, H, m, a.id.length * 7919 + a.id.charCodeAt(7) * 131);
    if (a.cloak === 'front') {
      layers.push({ input: c.body, left: 0, top: 0 }, place);
      if (/bear|moose/.test(a.id)) { const [bl, br] = a.id.includes('bear') ? [cx - 128, cx + 128] : [cx - 118, cx + 118]; layers.push({ input: wrap(W, H, cx, at(0.475), (br - bl) / 2), left: 0, top: 0 }); }
      layers.push({ input: c.fur, left: 0, top: 0 });
    }
    else {
      // hair and feathers fall over the collar: keep what the drawing has above the shoulders on top
      const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${at(0.158)}" fill="url(#f)"/></svg>`);
      const head = await sharp(await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } }).composite([place]).png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
      layers.push(place, { input: c.body, left: 0, top: 0 }, { input: c.fur, left: 0, top: 0 }, { input: head, left: 0, top: 0 });
    }
  } else layers.push(place);
  const out = await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } }).composite(layers).png().toBuffer();
  await sharp(out).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(OUT, `${a.id}.webp`));
  return [a.id, { w: W, h: H, foot: H - 14, axis: Math.round((wide + (right - left + 1) / 2)), facing: a.facing }];
}

mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2), META = path.join(ROOT, 'src/data/filmActors.json');
const meta = existsSync(META) ? JSON.parse(readFileSync(META, 'utf8')) : {};
for (const [id, m] of await Promise.all(LIST.filter((a) => !only.length || only.some((o) => a.id.includes(o))).map(build))) meta[id] = { ...meta[id], ...m };
writeFileSync(META, JSON.stringify(meta, null, 0).replace(/\},"/g, '},\n"') + '\n');
console.log(Object.keys(meta).length, 'actors');
