// Builds everything the battle stage needs to draw the cast:
//   tools/art/painted/fights/fighters/<id>.webp   one texture with every whole pose of that fighter
//   public/art/fighters/<id>.bin    how each pose bends into the next (Int16, 1/8 px)
//   tools/art/painted/fights/stills/<id>.webp     one clean standing picture, for menus
//   tools/art/painted/fights/portraits/<id>.webp  head shot, for health bars and the turn order
//   src/data/fighterAtlas.json      where everything is
// Run with:  npm run art        (or: node tools/art/build-fighters.mjs bear enemy-snake)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { ROSTER } from './roster.mjs';
import { extractPoses } from './poses.mjs';
import { register } from './register.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const LIB = path.join(ROOT, 'reference-art/animation-library');
const OUT = path.join(ROOT, 'public/art'), PAINTED = path.join(ROOT, 'tools/art/painted/fights'); // the painted pictures; film-ink.py --fights makes the game's out of them
const ATLAS_W = 3072;
const PAD = 4;
const K = 1.25;        // how finely everything is drawn: the drawings themselves run out at about 1.4
const CELL = 28 * K;   // lattice spacing in atlas pixels
const WORK = 4 * K;    // registration runs on copies this many times smaller
const BODY_PX = 430 * K; // standing height of a two-legged fighter in the atlas
const BEAST_PX = 470 * K; // longest side of a four-legged or winged one

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const area = (p) => { let n = 0; for (let i = 3; i < p.data.length; i += 4) if (p.data[i] > 100) n++; return n; };

function rootX(p, wholeBody) {
  let sx = 0, n = 0;
  const from = wholeBody ? 0 : Math.floor(p.h * 0.62);
  for (let y = from; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.data[(y * p.w + x) * 4 + 3] > 100) { sx += x; n++; }
  return sx / n;
}

async function buildFighter(f) {
  const beast = !f.id.startsWith('mahery-') && !f.id.startsWith('enemy-');
  const names = Object.keys(f.anims);
  const strips = {};
  for (const a of names) strips[a] = (await extractPoses(path.join(LIB, f.dir, 'individual-frames', f.anims[a]))).poses;

  const idleArea = median(strips.idle.map(area)), idleH = median(strips.idle.map((p) => p.h)), idleW = median(strips.idle.map((p) => p.w));
  const base = beast ? BEAST_PX / Math.max(idleH, idleW) : BODY_PX / idleH;
  const poses = [];
  const index = {};
  const report = [];
  for (const a of names) {
    const ps = strips[a];
    // The strips were drawn at different sizes. Two-legged moves start from the idle stance, so
    // match its height; four-legged ones start crouched, so match how much body there is instead.
    const byArea = Math.sqrt(idleArea / median(ps.slice(0, 4).map(area)));
    const byHeight = idleH / ((ps[0].h + (a === 'death' ? ps[0].h : ps[5].h)) / 2);
    let k = a === 'idle' ? 1 : beast ? byArea : Math.min(byHeight, byArea * 1.12);
    if (!beast && a !== 'idle') k = Math.max(k, byArea * 0.94);
    report.push(`${a}:${k.toFixed(2)}(a${byArea.toFixed(2)} h${byHeight.toFixed(2)})`);
    const s = base * k;
    const ground = a === 'idle' ? null : Math.max(ps[0].y + ps[0].h, a === 'death' ? 0 : ps[5].y + ps[5].h);
    index[a] = [];
    for (const p of ps) {
      const w = Math.max(1, Math.round(p.w * s)), h = Math.max(1, Math.round(p.h * s));
      const img = await sharp(Buffer.from(p.data.buffer, p.data.byteOffset, p.data.byteLength), { raw: { width: p.w, height: p.h, channels: 4 } })
        .resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).sharpen({ sigma: 0.8, m1: 0.6, m2: 1.1 }).raw().toBuffer();
      const rx = beast ? rootX(p, true) * 0.5 + rootX(p, false) * 0.5 : rootX(p, false);
      const g = a === 'idle' ? p.y + p.h : a === 'death' ? Math.max(ground, p.y + p.h) : ground;
      index[a].push(poses.length);
      poses.push({ anim: a, img, w, h, ax: rx * s, ay: (g - p.y) * s });
    }
  }
  const idle0 = index.idle[0];

  // --- pack ---
  const order = poses.map((_, i) => i).sort((i, j) => poses[j].h - poses[i].h);
  const shelves = [];
  let H = PAD;
  for (const i of order) {
    const p = poses[i];
    let sh = shelves.find((q) => q.h >= p.h && q.x + p.w + PAD <= ATLAS_W);
    if (!sh) { sh = { y: H, h: p.h, x: PAD }; shelves.push(sh); H += p.h + PAD; }
    p.x = sh.x; p.y = sh.y; sh.x += p.w + PAD;
  }
  H = Math.ceil(H / 4) * 4;
  const atlas = Buffer.alloc(ATLAS_W * H * 4);
  for (const p of poses) for (let y = 0; y < p.h; y++) p.img.copy(atlas, ((p.y + y) * ATLAS_W + p.x) * 4, y * p.w * 4, (y + 1) * p.w * 4);
  await sharp(atlas, { raw: { width: ATLAS_W, height: H, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toFile(path.join(PAINTED, 'fighters', `${f.id}.webp`));

  // --- registration, on a shared small canvas with every root at the same spot ---
  const ext = poses.reduce((e, p) => ({ l: Math.max(e.l, p.ax), r: Math.max(e.r, p.w - p.ax), t: Math.max(e.t, p.ay), b: Math.max(e.b, p.h - p.ay) }), { l: 0, r: 0, t: 0, b: 0 });
  const cw = Math.ceil((ext.l + ext.r) / WORK / 2) * 2 + 16, ch = Math.ceil((ext.t + ext.b) / WORK / 2) * 2 + 16;
  const ox = Math.round(ext.l / WORK) + 8, oy = Math.round(ext.t / WORK) + 8;
  for (const p of poses) {
    const f32 = new Float32Array(cw * ch * 4);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const X = Math.floor((x - p.ax) / WORK + ox), Y = Math.floor((y - p.ay) / WORK + oy);
      if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue;
      const q = (y * p.w + x) * 4, al = p.img[q + 3] / 255 / (WORK * WORK), o = (Y * cw + X) * 4;
      f32[o] += p.img[q] / 255 * al; f32[o + 1] += p.img[q + 1] / 255 * al; f32[o + 2] += p.img[q + 2] / 255 * al; f32[o + 3] += al;
    }
    p.small = f32;
    p.nx = Math.ceil(p.w / CELL) + 1; p.ny = Math.ceil(p.h / CELL) + 1;
    p.grid = { x0: ox - p.ax / WORK, y0: oy - p.ay / WORK, nx: p.nx, ny: p.ny, step: CELL / WORK };
  }
  const links = [];
  const chunks = [];
  let offset = 0;
  const link = (a, b, small) => {
    for (const [from, to] of [[a, b], [b, a]]) {
      const A = poses[from], B = poses[to];
      const pos = register(A.small, B.small, cw, ch, A.grid, { travel: small ? 0.3 : 1 });
      const d = new Int16Array(A.nx * A.ny * 2);
      for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) {
        const k = (j * A.nx + i) * 2;
        d[k] = Math.round((pos[k] - (A.grid.x0 + i * A.grid.step)) * WORK * 8);
        d[k + 1] = Math.round((pos[k + 1] - (A.grid.y0 + j * A.grid.step)) * WORK * 8);
      }
      chunks.push(Buffer.from(d.buffer)); links.push([from, to, offset]); offset += d.length;
    }
  };
  for (const a of names) {
    const ix = index[a];
    for (let i = 0; i < 5; i++) link(ix[i], ix[i + 1], a === 'idle');
    if (a === 'idle') link(ix[5], ix[0], true);
    else { link(idle0, ix[0], false); if (a === 'death') link(ix[1], idle0, false); else link(ix[5], idle0, false); }
  }
  writeFileSync(path.join(OUT, 'fighters', `${f.id}.bin`), Buffer.concat(chunks));

  // --- menu pictures ---
  const st = strips.idle[0];
  const stBuf = Buffer.from(st.data.buffer, st.data.byteOffset, st.data.byteLength);
  await sharp(stBuf, { raw: { width: st.w, height: st.h, channels: 4 } }).webp({ quality: 88, alphaQuality: 95 }).toFile(path.join(PAINTED, 'stills', `${f.id}.webp`));
  const box = headBox(st, f, beast);
  await sharp(stBuf, { raw: { width: st.w, height: st.h, channels: 4 } })
    .extend({ top: 200, bottom: 200, left: 200, right: 200, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png().toBuffer()
    .then((b) => sharp(b).extract({ left: Math.max(0, box.x + 200), top: Math.max(0, box.y + 200), width: box.s, height: box.s }).resize(160, 160).webp({ quality: 88 }).toFile(path.join(PAINTED, 'portraits', `${f.id}.webp`)));

  const reach = {};
  for (const a of names) {
    const fr = index[a].map((i) => (f.facing > 0 ? poses[i].w - poses[i].ax : poses[i].ax));
    reach[a] = { hit: fr.indexOf(Math.max(...fr.slice(1, 5))), front: Math.round(Math.max(...fr.slice(1, 5))) };
  }
  const i0 = poses[idle0];
  return {
    id: f.id,
    report: `${f.id} ${ATLAS_W}x${H} ${report.join(' ')} hits ${names.map((a) => `${a}@${reach[a].hit}`).join(',')}`,
    meta: {
      facing: f.facing, w: ATLAS_W, h: H, cell: CELL,
      // the size of a person here, and how far any pose reaches from the spot it stands on: up, down, to either side
      unit: Math.round(431 * K), reach: [ext.t, ext.b, Math.max(ext.l, ext.r)].map(Math.ceil),
      height: i0.h, front: Math.round(f.facing > 0 ? i0.w - i0.ax : i0.ax), back: Math.round(f.facing > 0 ? i0.ax : i0.w - i0.ax),
      poses: poses.map((p) => [p.x, p.y, p.w, p.h, Math.round(p.ax), Math.round(p.ay)]),
      anims: Object.fromEntries(names.map((a) => [a, { at: index[a][0], hit: reach[a].hit, front: reach[a].front }])),
      links,
    },
  };
}

/** Faces the rule below cannot find: left, top and size, in body widths, heights and heights. */
const FACE = {
  'beast-spider': [0.09, 0.03, 0.62], 'beast-crocodile': [-0.02, 0.13, 0.8], platypus: [0.7, -0.03, 0.8],
};

/** Where the face is: top of the body for people, the leading end for animals. */
function headBox(p, f, beast) {
  const known = FACE[f.id];
  if (known) return { x: Math.round(known[0] * p.w), y: Math.round(known[1] * p.h), s: Math.round(known[2] * p.h) };
  const on = (x, y) => p.data[(y * p.w + x) * 4 + 3] > 100;
  if (!beast) {
    const s = Math.round(p.h * 0.36);
    let sx = 0, n = 0, top = p.h;
    for (let y = 0; y < p.h * 0.16; y++) for (let x = 0; x < p.w; x++) if (on(x, y)) { sx += x; n++; top = Math.min(top, y); }
    return { x: Math.round(sx / n - s / 2 + f.facing * s * 0.08), y: Math.round(top - s * 0.06), s };
  }
  const s = Math.round(Math.min(p.w, p.h) * 0.62);
  let top = p.h, sum = 0, n = 0;
  const x0 = f.facing > 0 ? Math.round(p.w * 0.72) : 0, x1 = f.facing > 0 ? p.w : Math.round(p.w * 0.28);
  for (let y = 0; y < p.h; y++) for (let x = x0; x < x1; x++) if (on(x, y)) { top = Math.min(top, y); sum += y; n++; }
  const cy = Math.min(top + s * 0.45, sum / n);
  return { x: f.facing > 0 ? p.w - Math.round(s * 0.92) : -Math.round(s * 0.08), y: Math.round(cy - s / 2), s };
}

if (isMainThread) {
  for (const d of ['fighters', 'stills', 'portraits']) for (const to of [OUT, PAINTED]) mkdirSync(path.join(to, d), { recursive: true });
  const want = process.argv.slice(2);
  const jobs = ROSTER.filter((r) => !want.length || want.includes(r.id));
  const file = path.join(ROOT, 'src/data/fighterAtlas.json');
  const all = existsSync(file) && want.length ? JSON.parse(readFileSync(file, 'utf8')) : {};
  await Promise.all(Array.from({ length: Math.min(8, jobs.length) }, () => new Promise((done, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: 1 });
    const next = () => { const j = jobs.pop(); if (j) w.postMessage(j); else { w.terminate(); done(); } };
    w.on('message', (m) => { all[m.id] = m.meta; console.log(m.report); next(); });
    w.on('error', fail); next();
  })));
  writeFileSync(file, JSON.stringify(Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]))));
} else if (workerData) {
  parentPort.on('message', async (f) => parentPort.postMessage(await buildFighter(f)));
}
