// Recovers whole poses from the source strips. The individual frames were cut on a fixed
// 362px grid, so any limb that reached past the grid line was sliced off and left behind in the
// neighbouring frame. Here the strip is stitched back together and cut around the bodies.
import sharp from 'sharp';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const CELL_W = 362;
const ALPHA = 40;

export async function loadStrip(dir) {
  const files = readdirSync(dir).filter((f) => /png$/i.test(f)).sort();
  const parts = await Promise.all(files.map((f) => sharp(path.join(dir, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  const w = parts[0].info.width, h = parts[0].info.height, W = w * parts.length;
  const px = new Uint8Array(W * h * 4);
  parts.forEach((p, i) => {
    for (let y = 0; y < h; y++) px.set(p.data.subarray(y * w * 4, (y + 1) * w * 4), (y * W + i * w) * 4);
  });
  return { px, W, H: h, n: parts.length };
}

/** Lowest-alpha top-to-bottom seam near column cx: where two overlapping bodies are cut apart. */
function seam(px, W, H, cx, reach) {
  const x0 = Math.max(1, cx - reach), x1 = Math.min(W - 2, cx + reach), w = x1 - x0 + 1;
  const cost = new Float32Array(w * H), from = new Int8Array(w * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const a = px[(y * W + x + x0) * 4 + 3] / 255;
    const here = a * 10 + Math.abs(x + x0 - cx) * 0.002;
    if (!y) { cost[x] = here; continue; }
    let best = Infinity, step = 0;
    for (let d = -2; d <= 2; d++) {
      const nx = x + d;
      if (nx < 0 || nx >= w) continue;
      const c = cost[(y - 1) * w + nx] + Math.abs(d) * 0.01;
      if (c < best) { best = c; step = d; }
    }
    cost[y * w + x] = best + here; from[y * w + x] = step;
  }
  let x = 0;
  for (let i = 1; i < w; i++) if (cost[(H - 1) * w + i] < cost[(H - 1) * w + x]) x = i;
  const out = new Int32Array(H);
  for (let y = H - 1; y >= 0; y--) { out[y] = x + x0; x += from[y * w + x]; }
  return out;
}

function components(mask, W, H) {
  const lab = new Int32Array(W * H), stack = [], list = [];
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p] || lab[p]) continue;
    const id = list.length + 1;
    const c = { id, area: 0, x0: W, x1: 0, y0: H, y1: 0, sx: 0 };
    lab[p] = id; stack.push(p);
    while (stack.length) {
      const q = stack.pop(), x = q % W, y = (q / W) | 0;
      c.area++; c.sx += x;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x > 0 && mask[q - 1] && !lab[q - 1]) { lab[q - 1] = id; stack.push(q - 1); }
      if (x < W - 1 && mask[q + 1] && !lab[q + 1]) { lab[q + 1] = id; stack.push(q + 1); }
      if (y > 0 && mask[q - W] && !lab[q - W]) { lab[q - W] = id; stack.push(q - W); }
      if (y < H - 1 && mask[q + W] && !lab[q + W]) { lab[q + W] = id; stack.push(q + W); }
    }
    list.push(c);
  }
  return { lab, list };
}

/** Returns one RGBA cut-out per pose, with its position in the strip. */
export async function extractPoses(dir) {
  if (!existsSync(dir)) throw new Error(`missing strip ${dir}`);
  const { px, W, H, n } = await loadStrip(dir);
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] > ALPHA ? 1 : 0;
  let { lab, list } = components(mask, W, H);
  let split = false;
  // A body wider than its neighbours' centre lines is really two that touch: cut along a seam.
  for (let i = 1; i < n; i++) {
    const cx = i * CELL_W;
    const cL = cx - CELL_W / 2, cR = cx + CELL_W / 2;
    const joined = list.some((c) => c.area > 4000 && c.x0 < cL + 20 && c.x1 > cR - 20);
    if (!joined) continue;
    split = true;
    const s = seam(px, W, H, cx, 130);
    for (let y = 0; y < H; y++) { mask[y * W + s[y]] = 0; mask[y * W + s[y] + 1] = 0; }
  }
  if (split) ({ lab, list } = components(mask, W, H));

  const bodies = [...list].sort((a, b) => b.area - a.area);
  const owners = Array.from({ length: n }, () => null);
  for (const c of bodies) {
    const cell = Math.min(n - 1, Math.max(0, Math.floor(c.sx / c.area / CELL_W)));
    if (!owners[cell] && c.area > 4000) owners[cell] = c;
  }
  owners.forEach((o, i) => { if (!o) throw new Error(`${path.basename(dir)}: no body for pose ${i + 1}`); });
  const ownerOf = new Int32Array(list.length + 1).fill(-1);
  owners.forEach((o, i) => { ownerOf[o.id] = i; });
  for (const c of list) {
    if (ownerOf[c.id] >= 0 || c.area < 12) continue;
    let best = -1, bestD = Infinity;
    owners.forEach((o, i) => {
      const dx = Math.max(0, o.x0 - c.x1, c.x0 - o.x1), dy = Math.max(0, o.y0 - c.y1, c.y0 - o.y1);
      const mid = Math.abs((c.x0 + c.x1) / 2 - (o.x0 + o.x1) / 2) * 0.05;
      const d = Math.hypot(dx, dy) + mid;
      if (d < bestD) { bestD = d; best = i; }
    });
    if (bestD < 90) ownerOf[c.id] = best;
  }
  const boxes = owners.map(() => ({ x0: W, y0: H, x1: 0, y1: 0 }));
  for (const c of list) {
    const o = ownerOf[c.id];
    if (o < 0) continue;
    const b = boxes[o];
    b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1); b.y0 = Math.min(b.y0, c.y0); b.y1 = Math.max(b.y1, c.y1);
  }
  return {
    split,
    H,
    poses: boxes.map((b, i) => {
      const x0 = Math.max(0, b.x0 - 2), y0 = Math.max(0, b.y0 - 2), x1 = Math.min(W - 1, b.x1 + 2), y1 = Math.min(H - 1, b.y1 + 2);
      const w = x1 - x0 + 1, h = y1 - y0 + 1, data = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = (y + y0) * W + x + x0;
        // Keep the soft edge: a faint pixel belongs to whichever body it touches.
        let o = lab[p] ? ownerOf[lab[p]] : -2;
        if (o === -2 && px[p * 4 + 3] > 0) {
          for (let d = 1; d <= 2 && o === -2; d++) for (const q of [p - d, p + d, p - d * W, p + d * W]) if (lab[q] && ownerOf[lab[q]] === i) { o = i; break; }
        }
        if (o === i) data.set(px.subarray(p * 4, p * 4 + 4), (y * w + x) * 4);
      }
      return { data, w, h, x: x0, y: y0, cell: i, clippedTop: b.y0 <= 1, clippedBottom: b.y1 >= H - 2 };
    }),
  };
}
