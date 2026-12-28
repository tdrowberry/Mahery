// Paints the battle backdrops from the full-size photos in reference-art, so the scenery sits in
// the same illustrated world as the fighters standing in it.
//
//   node tools/art/build-backdrops.mjs
//
// A small Kuwahara filter turns photographic texture into fine brush dabs, a share of the original
// drawing is laid back over them so grass stays grass, and a faint ink line goes round the big
// shapes. Next to each picture goes a small map of it: red says how far inside the sky a spot is,
// green where sky shows at all, blue where there is water, so the stage can make them move. Chapters 5 and 6 reuse two photos, mirrored and repainted in a
// different light, so all six places look like somewhere new.
//
// The story (src/film) goes closer: its sets are cut out of the full-size photos in reference-art
// and left in plain daylight, because the film lights them itself.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData } from 'node:worker_threads';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'public/art/backdrops');
let W = 2560, H = 1397;

// Outlines of the water in the photos, and how bright and how grey a spot inside them must be to count.
const STREAM = [[0.48, 0.57], [0.6, 0.58], [0.58, 0.72], [0.46, 0.79], [0.34, 0.84], [0.33, 1], [0, 1], [0, 0.88], [0.14, 0.82], [0.3, 0.74], [0.44, 0.66]];
const RIVER = [[0.42, 0.7], [0.54, 0.63], [0.58, 0.67], [0.57, 0.73], [0.7, 0.79], [0.85, 0.845], [1, 0.88], [1, 0.955], [0.8, 0.888], [0.64, 0.838], [0.5, 0.78], [0.42, 0.738]];
/** sky: the least brightness, how far down the picture it can reach, and how rough it may be */
const SCENES = [
  { id: 'ch1', src: 'prairie-river-sunset.jpg', sat: 1.08, sky: [0.5, 0.42, 1], water: [[0.5, 0.5], [0.77, 0.5], [0.7, 0.57], [0.66, 0.6], [0.68, 0.67], [0.74, 0.77], [0.88, 0.86], [1, 0.94], [1, 1], [0.72, 1], [0.7, 0.93], [0.6, 0.86], [0.54, 0.73], [0.62, 0.63], [0.54, 0.57]], wet: [0.42, 0.34] },
  { id: 'ch2', src: 'forest-stream.jpg', sat: 0.9, tone: [0.86, 1.0, 0.94], gamma: 1.12, sky: [0.6, 0.4], water: STREAM, wet: [0.22, 0.2] },
  { id: 'ch3', src: 'mountain-river-valley.jpg', sat: 1.0, tone: [0.94, 1.0, 1.04], sky: [0.42, 0.46], water: RIVER, wet: [0.3, 0.2] },
  { id: 'ch4', src: 'icy-tundra.png', frame: 0.935, sat: 0.92, tone: [1.0, 0.99, 1.0], sky: [0.05, 0.28] },
  { id: 'ch5', src: 'forest-stream.jpg', flip: true, sky: [0.6, 0.4], water: STREAM, wet: [0.22, 0.2], sat: 0.5, tone: [0.66, 0.74, 1.14], gamma: 1.26 },
  { id: 'ch6', src: 'mountain-river-valley.jpg', flip: true, sky: [0.42, 0.46], water: RIVER, wet: [0.3, 0.2], sat: 0.8, tone: [1.36, 0.88, 0.6], dusk: [0.72, 0.84, 1.14], gamma: 1.3 },
];
const BIG = path.join(ROOT, 'reference-art/backgrounds'), FILM = path.join(ROOT, 'public/art/film');
/** crop: left, top and width in the 2816 x 1536 original */
const SETS = [
  { id: 'set-oak', big: 'prairie-river-sunset.jpg', crop: [0, 0, 1500] },
  { id: 'set-bend', big: 'prairie-river-sunset.jpg', crop: [1240, 290, 1566] },
  { id: 'set-path', big: 'forest-stream.jpg', crop: [1500, 480, 1316] },
  { id: 'set-pool', big: 'forest-stream.jpg', crop: [90, 460, 1540] },
  { id: 'set-peak', big: 'mountain-river-valley.jpg', crop: [700, 0, 1700], seal: 0.8 },
  { id: 'set-meadow', big: 'mountain-river-valley.jpg', crop: [880, 470, 1930] },
  { id: 'set-floe', big: 'icy-tundra.png', crop: [500, 300, 1800] },
  { id: 'set-ridge', big: 'icy-tundra.png', crop: [420, 560, 1780] },
];

function kuwahara(src, r) {
  const out = new Float32Array(src.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let sw = 0, sr = 0, sg = 0, sb = 0;
    for (let q = 0; q < 8; q++) {
      const a = (q * Math.PI) / 4, cx = Math.cos(a), cy = Math.sin(a);
      let n = 0, R = 0, G = 0, B = 0, L2 = 0, L1 = 0;
      for (let d = 1; d <= r; d++) for (let k = -1; k <= 1; k++) {
        const px = Math.min(W - 1, Math.max(0, Math.round(x + cx * d - cy * k * d * 0.4)));
        const py = Math.min(H - 1, Math.max(0, Math.round(y + cy * d + cx * k * d * 0.4)));
        const i = (py * W + px) * 3, l = src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11;
        R += src[i]; G += src[i + 1]; B += src[i + 2]; L1 += l; L2 += l * l; n++;
      }
      const v = Math.max(0, L2 / n - (L1 / n) ** 2), w = 1 / (1 + (v * 900) ** 4);
      sw += w; sr += (w * R) / n; sg += (w * G) / n; sb += (w * B) / n;
    }
    const o = (y * W + x) * 3;
    if (sw < 1e-9) { out[o] = src[o]; out[o + 1] = src[o + 1]; out[o + 2] = src[o + 2]; } else { out[o] = sr / sw; out[o + 1] = sg / sw; out[o + 2] = sb / sw; }
  }
  return out;
}

/** Where the sky and the water are. */
async function mapOf(s, raw) {
  const w = 640, h = Math.round((w * H) / W), k = W / w, sky = new Uint8Array(w * h), wet = Buffer.alloc(w * h), lum = new Float32Array(w * h), grey = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (Math.floor(y * k) * W + Math.floor(x * k)) * 3, r = raw[i], g = raw[i + 1], b = raw[i + 2];
    lum[y * w + x] = r * 0.3 + g * 0.59 + b * 0.11; grey[y * w + x] = Math.max(r, g, b) - Math.min(r, g, b);
  }
  // rock and leaves are rough where the sky is smooth
  const rough = new Float32Array(w * h);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { let a = 9, b = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const l = lum[(y + j) * w + x + i]; a = Math.min(a, l); b = Math.max(b, l); } rough[y * w + x] = b - a; }
  const todo = [], low = Math.round(h * s.sky[1]), open_ = (i) => lum[i] > s.sky[0] && rough[i] < (s.sky[2] ?? 0.075);
  for (let x = 0; x < w; x++) for (let y = 0; y < 3; y++) if (open_(y * w + x)) { sky[y * w + x] = 1; todo.push(y * w + x); }
  while (todo.length) { const i = todo.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < low * w && !sky[j] && open_(j)) { sky[j] = 1; todo.push(j); } }
  if (s.water) {
    const pts = s.water.map(([x, y]) => [(s.flip ? 1 - x : x) * w, y * h]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let on = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) on = !on; }
      if (on && lum[y * w + x] > s.wet[0] && grey[y * w + x] < s.wet[1]) wet[y * w + x] = 255;
    }
  }
  const soft = async (buf, r) => { const { data, info } = await sharp(buf, { raw: { width: w, height: h, channels: 1 } }).blur(r).raw().toBuffer({ resolveWithObject: true }); return (i) => data[i * info.channels]; };
  const full = Buffer.from(Uint8Array.from(sky, (v) => v * 255)), edge = await soft(full, 9), open = await soft(full, 0.8), river = await soft(wet, 1.2);
  const out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) { out[i * 3] = Math.max(0, Math.min(255, (edge(i) - 128) * 2)); out[i * 3 + 1] = open(i); out[i * 3 + 2] = river(i); }
  await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 88 }).toFile(path.join(OUT, `${s.id}-map.webp`));
}

async function paint(s) {
  if (s.big) { W = 1920; H = 1048; }
  let img = s.big ? sharp(path.join(BIG, s.big)).extract({ left: s.crop[0], top: s.crop[1], width: s.crop[2], height: Math.floor((s.crop[2] * H) / W) }).resize(W, H) : sharp(await sharp(path.join(BIG, s.src)).resize(Math.round(W / (s.frame ?? 1)), Math.round(H / (s.frame ?? 1)), { fit: 'cover' }).removeAlpha().png().toBuffer()).extract({ left: 0, top: 0, width: W, height: H });
  if (s.flip) img = img.flop();
  const { data } = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const raw = Float32Array.from(data, (v) => v / 255);
  const dabs = kuwahara(raw, 4), p = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) p[i] = dabs[i] + (raw[i] - dabs[i]) * 0.42;
  // ink: where a soft copy is brighter than the picture itself
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = p[i * 3] * 0.3 + p[i * 3 + 1] * 0.59 + p[i * 3 + 2] * 0.11;
  const soft = await sharp(Buffer.from(Uint8Array.from(lum, (v) => v * 255)), { raw: { width: W, height: H, channels: 1 } }).blur(2.6).raw().toBuffer();
  const out = Buffer.alloc(W * H * 3), tone = s.tone ?? [1, 1, 1];
  const chans = soft.length / (W * H);
  for (let i = 0; i < W * H; i++) {
    const ink = 1 - Math.min(0.38, Math.max(0, soft[i * chans] / 255 - lum[i] - 0.012) * 4.2);
    const l = lum[i];
    // dusk: what the shadows are painted with, when it is not what the light is painted with
    const lightness = s.dusk ? Math.min(1, Math.max(0, (l - 0.16) / 0.42)) : 1, k = lightness * lightness * (3 - 2 * lightness);
    for (let c = 0; c < 3; c++) {
      let v = (l + (p[i * 3 + c] - l) * (s.sat ?? 1)) * (s.dusk ? s.dusk[c] + (tone[c] - s.dusk[c]) * k : tone[c]) * ink;
      v = Math.pow(Math.max(0, v), s.gamma ?? 1.04);
      out[i * 3 + c] = Math.min(255, Math.round(v * 255));
    }
  }
  if (s.seal) {
    // the film finds the sky by its brightness. Snow and bare rock are as bright, so anything that
    // light which the open sky does not reach is brought down to the rock around it.
    const n = W * Math.round(H * s.seal), lit = new Float32Array(W * H), sky = new Uint8Array(W * H), todo = [];
    for (let i = 0; i < W * H; i++) lit[i] = (out[i * 3] * 0.3 + out[i * 3 + 1] * 0.59 + out[i * 3 + 2] * 0.11) / 255;
    for (let x = 0; x < W; x++) if (lit[x] > 0.42) { sky[x] = 1; todo.push(x); }
    while (todo.length) { const i = todo.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !sky[j] && lit[j] > 0.42) { sky[j] = 1; todo.push(j); } }
    for (let i = 0; i < n; i++) if (!sky[i] && lit[i] > 0.34) { const k = (0.34 + (lit[i] - 0.34) * 0.1) / lit[i]; for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(out[i * 3 + c] * k); }
  }
  if (s.sky) await mapOf(s, raw);
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(s.big ? FILM : OUT, `${s.id}.webp`));
}

if (isMainThread) {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(FILM, { recursive: true });
  const only = process.argv.slice(2);
  await Promise.all([...SCENES, ...SETS].filter((s) => !only.length || only.some((o) => s.id.includes(o))).map((s) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: s }).on('error', no).on('exit', ok))));
} else await paint(workerData);
