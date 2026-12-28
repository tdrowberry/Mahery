// Paints the battle backdrops from the photos in public/art/backgrounds, so the scenery sits in
// the same illustrated world as the fighters standing in it.
//
//   node tools/art/build-backdrops.mjs
//
// A Kuwahara filter turns photographic texture into flat dabs with firm edges, and a faint ink
// line goes round the big shapes. Chapters 5 and 6 reuse two photos, mirrored and repainted in a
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
const SRC = path.join(ROOT, 'public/art/backgrounds'), OUT = path.join(ROOT, 'public/art/backdrops');
const W = 1600, H = 873;

const SCENES = [
  { id: 'ch1', src: 'prairie-river-sunset', sat: 1.08 },
  { id: 'ch2', src: 'forest-stream', sat: 0.9, tone: [0.86, 1.0, 0.94], gamma: 1.12 },
  { id: 'ch3', src: 'mountain-river-valley', sat: 1.0, tone: [0.94, 1.0, 1.04] },
  { id: 'ch4', src: 'icy-tundra', sat: 0.92, tone: [1.0, 0.99, 1.0] },
  { id: 'ch5', src: 'forest-stream', flip: true, sat: 0.5, tone: [0.66, 0.74, 1.14], gamma: 1.26 },
  { id: 'ch6', src: 'mountain-river-valley', flip: true, sat: 0.85, tone: [1.28, 0.78, 0.58], gamma: 1.35 },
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

async function paint(s) {
  let img = s.big ? sharp(path.join(BIG, s.big)).extract({ left: s.crop[0], top: s.crop[1], width: s.crop[2], height: Math.floor((s.crop[2] * H) / W) }).resize(W, H) : sharp(path.join(SRC, `${s.src}.jpg`)).resize(W, H, { fit: 'cover' });
  if (s.flip) img = img.flop();
  const { data } = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let p = Float32Array.from(data, (v) => v / 255);
  p = kuwahara(p, 7);
  p = kuwahara(p, 4);
  // ink: where a soft copy is brighter than the picture itself
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = p[i * 3] * 0.3 + p[i * 3 + 1] * 0.59 + p[i * 3 + 2] * 0.11;
  const soft = await sharp(Buffer.from(Uint8Array.from(lum, (v) => v * 255)), { raw: { width: W, height: H, channels: 1 } }).blur(2.2).raw().toBuffer();
  const out = Buffer.alloc(W * H * 3), tone = s.tone ?? [1, 1, 1];
  const chans = soft.length / (W * H);
  for (let i = 0; i < W * H; i++) {
    const ink = 1 - Math.min(0.38, Math.max(0, soft[i * chans] / 255 - lum[i] - 0.012) * 4.2);
    const l = lum[i];
    for (let c = 0; c < 3; c++) {
      let v = (l + (p[i * 3 + c] - l) * (s.sat ?? 1)) * tone[c] * ink;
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
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 84 }).toFile(path.join(s.big ? FILM : OUT, `${s.id}.webp`));
}

if (isMainThread) {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(FILM, { recursive: true });
  const only = process.argv.slice(2);
  await Promise.all([...SCENES, ...SETS].filter((s) => !only.length || only.some((o) => s.id.includes(o))).map((s) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: s }).on('error', no).on('exit', ok))));
} else await paint(workerData);
