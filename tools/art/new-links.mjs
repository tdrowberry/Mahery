// Teaches the renderer how the drawings made by new-poses.py bend to and from the drawings they are played beside.
// Run right after it: node tools/art/new-links.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import sharp from 'sharp';
import { register } from './register.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'public/art/fighters'), FILE = path.join(ROOT, 'src/data/fighterAtlas.json'), WORK = 4;

async function build({ id, m }) {
  const at = (n, i = 0) => m.anims[n].at + i, has = new Set(m.links.map(([a, b]) => `${a}>${b}`));
  // a stance is stood in like the ordinary one: every blow starts from it, and he sways back to it when struck
  const stance = (S) => [[at('idle'), S], [S, at('death', 1)], ...['bite', 'claw', 'headbutt', 'sweep', 'cast'].flatMap((n) => [[S, at(n)], [at(n, 5), S]])];
  const want = [...stance(at('hurt')), ...stance(at('guard')), [at('hurt'), at('guard')], [at('idle'), at('win')], [at('hurt'), at('win')], [at('guard'), at('win')]].filter(([a, b]) => !has.has(`${a}>${b}`));
  if (!want.length) return { id, links: [], buf: Buffer.alloc(0) };
  const cw = Math.ceil((m.reach[2] * 2 + 80) / WORK), ch = Math.ceil((m.reach[0] + 120) / WORK), ox = Math.round(cw / 2), oy = ch - 12, sheet = sharp(path.join(DIR, `${id}.webp`)), cache = new Map();
  const pose = async (n) => {
    if (cache.has(n)) return cache.get(n);
    const [x, y, w, h, ax, ay] = m.poses[n], img = await sheet.clone().extract({ left: x, top: y, width: w, height: h }).ensureAlpha().raw().toBuffer(), small = new Float32Array(cw * ch * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = Math.floor(ox + (i - ax) / WORK), Y = Math.floor(oy + (j - ay) / WORK); if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue;
      const q = (j * w + i) * 4, o = (Y * cw + X) * 4, al = img[q + 3] / 255 / (WORK * WORK);
      small[o] += img[q] / 255 * al; small[o + 1] += img[q + 1] / 255 * al; small[o + 2] += img[q + 2] / 255 * al; small[o + 3] += al;
    }
    const nx = Math.ceil(w / m.cell) + 1, ny = Math.ceil(h / m.cell) + 1, r = { small, nx, ny, grid: { x0: ox - ax / WORK, y0: oy - ay / WORK, nx, ny, step: m.cell / WORK } };
    cache.set(n, r); return r;
  };
  const links = [], chunks = []; let offset = 0;
  for (const pair of want) for (const [a, b] of [pair, [pair[1], pair[0]]]) {
    const A = await pose(a), B = await pose(b), pos = register(A.small, B.small, cw, ch, A.grid, {}), d = new Int16Array(A.nx * A.ny * 2);
    for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) { const k = (j * A.nx + i) * 2; d[k] = Math.round((pos[k] - (A.grid.x0 + i * A.grid.step)) * WORK * 8); d[k + 1] = Math.round((pos[k + 1] - (A.grid.y0 + j * A.grid.step)) * WORK * 8); }
    chunks.push(Buffer.from(d.buffer)); links.push([a, b, offset]); offset += d.length;
  }
  return { id, links, buf: Buffer.concat(chunks) };
}

if (isMainThread) {
  const all = JSON.parse(readFileSync(FILE, 'utf8')), jobs = Object.keys(all).filter((id) => all[id].anims.hurt);
  await Promise.all(Array.from({ length: 4 }, () => new Promise((done, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url)), next = () => { const id = jobs.pop(); if (id) w.postMessage({ id, m: all[id] }); else { w.terminate(); done(); } };
    w.on('error', fail); w.on('message', ({ id, links, buf }) => {
      const f = path.join(DIR, `${id}.bin`), old = readFileSync(f), base = old.length / 2;
      if (links.length) { writeFileSync(f, Buffer.concat([old, Buffer.from(buf)])); all[id].links.push(...links.map(([a, b, o]) => [a, b, o + base])); }
      console.log(id, links.length, 'new bends'); next();
    }); next();
  })));
  writeFileSync(FILE, JSON.stringify(all));
} else parentPort.on('message', async (j) => parentPort.postMessage(await build(j)));
