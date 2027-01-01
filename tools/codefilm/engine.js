// Draws a film out of nothing but numbers: seek(t) paints the picture at t seconds, always the same one.
export const W = 1728, H = 768, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const out3 = (t) => 1 - (1 - clamp(t)) ** 3, in3 = (t) => clamp(t) ** 3, io = (t) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
/** lands, goes a little past, and settles */
export const spring = (t, f = 2.2, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(TAU * f * t);
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, k = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(rnd(i + k * 57.3), rnd(i + 1 + k * 57.3), u) * 2 - 1; };
export const fbm = (x, k = 0) => noise(x, k) * .55 + noise(x * 2.1, k + 1) * .28 + noise(x * 4.3, k + 2) * .17;
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = typeof a === 'string' ? hex(a) : a, q = typeof b === 'string' ? hex(b) : b; return p.map((v, i) => lerp(v, q[i], clamp(t))); };
export const css = (c, a = 1) => { const p = typeof c === 'string' ? hex(c) : c; return `rgba(${p.map((v) => Math.round(v)).join(',')},${a})`; };
/** keys: [[t, value or [values], ease], ...] */
export const key = (t, ks) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, x] = ks[i - 1], [b, y, e = io] = ks[i], k = e((t - a) / (b - a)); return Array.isArray(x) ? x.map((v, j) => lerp(v, y[j], k)) : lerp(x, y, k); }
  return ks[ks.length - 1][1];
};
export const sheet = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };

/** a smooth closed shape through points; a point with a third value of 1 is a sharp corner */
export const shape = (c, p, close = true, k = .5) => {
  const n = p.length, at = (i) => close ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), kb = b[2] ? 0 : k / 3, kd = d[2] ? 0 : k / 3;
    c.bezierCurveTo(b[0] + (d[0] - a[0]) * kb, b[1] + (d[1] - a[1]) * kb, d[0] - (e[0] - b[0]) * kd, d[1] - (e[1] - b[1]) * kd, d[0], d[1]);
  }
  if (close) c.closePath();
};
export const fill = (c, p, col, k = 1) => { c.beginPath(); shape(c, p, true, k); c.fillStyle = col; c.fill(); };
export const poly = (c, p, col) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = col; c.fill(); };
/** a stroke that swells and thins: points, and the width at each */
export const ribbon = (c, p, w, col, smooth = .5) => {
  const l = [], r = [];
  for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, n = w[i] / 2; l.push([p[i][0] - dy / d * n, p[i][1] + dx / d * n]); r.unshift([p[i][0] + dy / d * n, p[i][1] - dx / d * n]); }
  fill(c, [...l, ...r], col, smooth);
};
export const disc = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); };
export const glow = (c, x, y, r, col, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(.25, css(col, a * .5)); g.addColorStop(.6, css(col, a * .12)); g.addColorStop(1, css(col, 0)); const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = o; };
export const sky = (c, stops) => { const g = c.createLinearGradient(0, 0, 0, H); stops.forEach(([p, col]) => g.addColorStop(p, css(col))); c.fillStyle = g; c.fillRect(0, 0, W, H); };

/** A camera in a deep world. Things stand at a distance z; the camera looks along z from cam.z. */
export const camera = (c, cam) => ({
  at(z, draw) {
    const d = z - (cam.z || 0); if (d < .04) return;
    const s = (cam.f || 900) / d; c.save(); c.translate(W / 2, H / 2); c.rotate(cam.roll || 0); c.scale(s, s); c.translate(-(cam.x || 0), -(cam.y || 0)); draw(d, s); c.restore();
  },
});

const A = sheet(), B = sheet(), K = sheet();
/** Draws something by itself and then lights it: light: [dx, dy, colour, strength] leaves a bright edge towards (dx, dy); shade: the same for a dark side */
export const lit = (c, draw, { light = [], shade = [], tone = null, alpha = 1, blur = 0 } = {}) => {
  A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'source-over'; A.globalAlpha = 1; A.clearRect(0, 0, W, H); A.setTransform(c.getTransform()); draw(A);
  A.setTransform(1, 0, 0, 1, 0, 0); if (tone) { A.globalCompositeOperation = 'source-atop'; A.fillStyle = css(tone[0], tone[1]); A.fillRect(0, 0, W, H); }
  K.setTransform(1, 0, 0, 1, 0, 0); K.globalCompositeOperation = 'copy'; K.drawImage(A.canvas, 0, 0);
  for (const [list, op] of [[shade, 'multiply'], [light, 'source-over']]) for (const [dx, dy, col, s = 1, soft = 0] of list) {
    B.globalCompositeOperation = 'copy'; B.filter = 'none'; B.drawImage(K.canvas, 0, 0); B.globalCompositeOperation = 'source-in'; B.fillStyle = css(col); B.fillRect(0, 0, W, H);
    B.globalCompositeOperation = 'destination-out'; if (soft) B.filter = `blur(${soft}px)`; B.drawImage(K.canvas, -dx, -dy); B.filter = 'none';
    A.globalCompositeOperation = op === 'multiply' ? 'source-atop' : 'source-atop'; A.globalAlpha = s; A.drawImage(B.canvas, 0, 0); A.globalAlpha = 1;
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; if (blur) c.filter = `blur(${blur}px)`; c.drawImage(A.canvas, 0, 0); c.restore();
};

// ---------- the lens: bloom, grain, falling light at the edges ----------
const S1 = sheet(W / 4, H / 4), S2 = sheet(W / 4, H / 4); let grains = null;
export const finish = (c, t, { bloom = .55, grain = .07, vignette = .5, tint = null, cut = 150 } = {}) => {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  S1.filter = 'none'; S1.globalCompositeOperation = 'copy'; S1.drawImage(c.canvas, 0, 0, W / 4, H / 4); S1.globalCompositeOperation = 'difference'; S1.fillStyle = `rgb(0,0,0)`;
  S1.globalCompositeOperation = 'color-burn'; S1.fillStyle = `rgb(${cut},${cut},${cut})`; S1.fillRect(0, 0, W / 4, H / 4);
  c.globalCompositeOperation = 'screen';
  for (const [b, a] of [[4, .5], [14, .5], [38, .45]]) { S2.globalCompositeOperation = 'copy'; S2.filter = `blur(${b}px)`; S2.drawImage(S1.canvas, 0, 0); S2.filter = 'none'; c.globalAlpha = a * bloom; c.drawImage(S2.canvas, 0, 0, W, H); }
  if (!grains) { grains = sheet(512, 512); const d = grains.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = 128 + (rnd(i) - .5) * 150 + (rnd(i * 3.7) - .5) * 60; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } grains.putImageData(d, 0, 0); }
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = grain * 2.2; const f = Math.floor(t * 24); c.translate(-rnd(f) * 400, -rnd(f + 9) * 400); c.fillStyle = c.createPattern(grains.canvas, 'repeat'); c.fillRect(0, 0, W + 600, H + 600); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 1; const g = c.createRadialGradient(W / 2, H * .48, H * .35, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, css([255 * (1 - vignette), 255 * (1 - vignette), 255 * (1 - vignette * .9)])); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (tint) { c.globalCompositeOperation = 'soft-light'; c.fillStyle = css(tint[0], tint[1]); c.fillRect(0, 0, W, H); }
  c.restore();
};
