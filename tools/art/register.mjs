// Bends drawing A onto drawing B, so the renderer can carry a body from one key pose to the next.
//
// As-rigid-as-possible registration for hand-drawn poses (after Sykora, Dingliana & Collins,
// NPAR 2009): a lattice of small squares covers A; each lattice point is pushed to where its
// neighbourhood best matches B, then every square is pulled back towards a rigid copy of itself.
// Repeating that lets limbs swing and torsos lean without the drawing tearing. Where two poses
// are simply too different the lattice stays body-shaped, which is the failure we want.
//
// Images are premultiplied RGBA Float32 (0..1), W x H, already aligned at the root.

function half(img, w, h) {
  const W = w >> 1, H = h >> 1, out = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) {
    const p = (y * 2 * w + x * 2) * 4 + c;
    out[(y * W + x) * 4 + c] = 0.25 * (img[p] + img[p + 4] + img[p + w * 4] + img[p + w * 4 + 4]);
  }
  return { img: out, w: W, h: H };
}

/** Sum of absolute differences between A's patch at (ax,ay) and B's at (bx,by); empty space counts. */
function sad(A, B, w, h, ax, ay, bx, by, r, step, limit) {
  let s = 0;
  for (let j = -r; j <= r; j += step) {
    const ya = ay + j, yb = by + j, inA = ya >= 0 && ya < h, inB = yb >= 0 && yb < h;
    for (let i = -r; i <= r; i += step) {
      const xa = ax + i, xb = bx + i;
      const p = inA && xa >= 0 && xa < w ? (ya * w + xa) * 4 : -1, q = inB && xb >= 0 && xb < w ? (yb * w + xb) * 4 : -1;
      if (p < 0 && q < 0) continue;
      const a0 = p < 0 ? 0 : A[p], a1 = p < 0 ? 0 : A[p + 1], a2 = p < 0 ? 0 : A[p + 2], a3 = p < 0 ? 0 : A[p + 3];
      const b0 = q < 0 ? 0 : B[q], b1 = q < 0 ? 0 : B[q + 1], b2 = q < 0 ? 0 : B[q + 2], b3 = q < 0 ? 0 : B[q + 3];
      s += Math.abs(a0 - b0) + Math.abs(a1 - b1) + Math.abs(a2 - b2) + 0.7 * Math.abs(a3 - b3);
    }
    if (s > limit) return s;
  }
  return s;
}

/**
 * @param grid { x0, y0, nx, ny, step } lattice over A in pixels
 * @returns Float32Array of nx*ny*2 displaced positions (same pixel space)
 */
export function register(A, B, w, h, grid, { travel = 1 } = {}) {
  const { x0, y0, nx, ny, step } = grid, n = nx * ny;
  const rest = new Float32Array(n * 2), pos = new Float32Array(n * 2);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 2;
    rest[k] = pos[k] = x0 + i * step; rest[k + 1] = pos[k + 1] = y0 + j * step;
  }
  // Squares that hold some of the body.
  const cells = [], used = new Uint8Array(n);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let hit = 0;
    for (let y = 0; y <= step && !hit; y++) for (let x = 0; x <= step; x++) {
      const X = Math.round(x0 + i * step + x), Y = Math.round(y0 + j * step + y);
      if (X >= 0 && Y >= 0 && X < w && Y < h && A[(Y * w + X) * 4 + 3] > 0.15) { hit = 1; break; }
    }
    if (hit) { const c = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i, (j + 1) * nx + i + 1]; cells.push(c); c.forEach((k) => { used[k] = 1; }); }
  }
  const acc = new Float32Array(n * 2), cnt = new Float32Array(n);
  const rigid = (rounds) => {
    for (let it = 0; it < rounds; it++) {
      acc.fill(0); cnt.fill(0);
      for (const c of cells) {
        let pcx = 0, pcy = 0, qcx = 0, qcy = 0;
        for (const k of c) { pcx += rest[k * 2]; pcy += rest[k * 2 + 1]; qcx += pos[k * 2]; qcy += pos[k * 2 + 1]; }
        pcx /= 4; pcy /= 4; qcx /= 4; qcy /= 4;
        let a = 0, b = 0;
        for (const k of c) {
          const px = rest[k * 2] - pcx, py = rest[k * 2 + 1] - pcy, qx = pos[k * 2] - qcx, qy = pos[k * 2 + 1] - qcy;
          a += px * qx + py * qy; b += px * qy - py * qx;
        }
        const l = Math.hypot(a, b) || 1; a /= l; b /= l;
        for (const k of c) {
          const px = rest[k * 2] - pcx, py = rest[k * 2 + 1] - pcy;
          acc[k * 2] += a * px - b * py + qcx; acc[k * 2 + 1] += b * px + a * py + qcy; cnt[k]++;
        }
      }
      for (let k = 0; k < n; k++) if (cnt[k]) { pos[k * 2] = acc[k * 2] / cnt[k]; pos[k * 2 + 1] = acc[k * 2 + 1] / cnt[k]; }
    }
  };
  const hA = half(A, w, h), hB = half(B, w, h);
  const push = (IA, IB, W, H, scale, R, r, sub, pull) => {
    const target = new Float32Array(pos);
    for (let k = 0; k < n; k++) {
      if (!used[k]) continue;
      const ax = Math.round(rest[k * 2] * scale), ay = Math.round(rest[k * 2 + 1] * scale);
      const cx = Math.round(pos[k * 2] * scale), cy = Math.round(pos[k * 2 + 1] * scale);
      const base = sad(IA, IB, W, H, ax, ay, cx, cy, r, sub, Infinity);
      let best = base, bx = cx, by = cy;
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        if (!i && !j) continue;
        const bias = 1 + 0.1 * Math.hypot(i, j) / R;
        const s = sad(IA, IB, W, H, ax, ay, cx + i, cy + j, r, sub, best / bias) * bias;
        if (s < best) { best = s; bx = cx + i; by = cy + j; }
      }
      if (best < base * 0.97) { target[k * 2] += (bx - cx) / scale * pull; target[k * 2 + 1] += (by - cy) / scale * pull; }
    }
    pos.set(target);
  };
  const big = Math.max(2, Math.round(8 * travel));
  for (let it = 0; it < 14; it++) { push(hA.img, hB.img, hA.w, hA.h, 0.5, Math.max(2, big - (it >> 1)), 6, 2, 0.8); rigid(it < 6 ? 40 : 14); }
  for (let it = 0; it < 5; it++) { push(A, B, w, h, 1, 3, 6, 2, 0.7); rigid(6 - it > 1 ? 6 - it : 1); }
  // Lattice points with no body under them follow their neighbours, so edges bend cleanly.
  const known = Uint8Array.from(used);
  for (let it = 0; it < nx + ny && known.includes(0); it++) {
    const add = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (known[k]) continue;
      let sx = 0, sy = 0, c = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const I = i + di, J = j + dj;
        if (I < 0 || J < 0 || I >= nx || J >= ny || !known[J * nx + I]) continue;
        const q = J * nx + I; sx += pos[q * 2] - rest[q * 2]; sy += pos[q * 2 + 1] - rest[q * 2 + 1]; c++;
      }
      if (c) add.push([k, sx / c, sy / c]);
    }
    for (const [k, dx, dy] of add) { pos[k * 2] = rest[k * 2] + dx; pos[k * 2 + 1] = rest[k * 2 + 1] + dy; known[k] = 1; }
  }
  return pos;
}

/** Software preview of the lattice warp, for contact sheets. t moves rest -> displaced. */
export function warp(A, w, h, grid, pos, t) {
  const out = new Float32Array(w * h * 4), { x0, y0, nx, ny, step } = grid;
  const P = (k) => { const i = k % nx, j = (k / nx) | 0, rx = x0 + i * step, ry = y0 + j * step; return [rx + (pos[k * 2] - rx) * t, ry + (pos[k * 2 + 1] - ry) * t, rx, ry]; };
  const tri = (a, b, c) => {
    const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(d) < 1e-6) return;
    const X0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), X1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const Y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), Y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
      const sx = Math.round(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])), sy = Math.round(a[3] + u * (b[3] - a[3]) + v * (c[3] - a[3]));
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const p = (sy * w + sx) * 4, q = (y * w + x) * 4;
      if (A[p + 3] > out[q + 3]) for (let k = 0; k < 4; k++) out[q + k] = A[p + k];
    }
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, a = P(k), b = P(k + 1), c = P(k + nx), d = P(k + nx + 1);
    tri(a, b, c); tri(b, d, c);
  }
  return out;
}
