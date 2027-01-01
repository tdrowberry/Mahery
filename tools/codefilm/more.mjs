// Draws the run and the in-between drawings of every fighter (more.js): node tools/codefilm/more.mjs [only these ...]
// Run it after sheets.mjs. Writes public/art/fighters/<id>-more.webp and the "more" part of src/data/fighterAtlas.json.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, '../..'), OUT = process.env.OUT || path.join(ROOT, 'public/art/fighters'), FILE = path.join(ROOT, 'src/data/fighterAtlas.json'), PAD = 4, SMALL = .75;
const atlas = JSON.parse(fs.readFileSync(FILE, 'utf8')), ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(atlas), { chromium } = createRequire(import.meta.url)('playwright');
const srv = http.createServer((q, r) => { const f = path.join(here, path.basename(q.url.split('?')[0]) || 'sheets.html'); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(f)); }); await new Promise((d) => srv.listen(0, d));
const b = await chromium.launch(), todo = [...ids];
await Promise.all([0, 1, 2].map(async () => {
  const pg = await b.newPage(); pg.on('pageerror', (e) => console.log(String(e))); await pg.goto(`http://localhost:${srv.address().port}/sheets.html`); await pg.waitForFunction(() => window.ready);
  for (let id; (id = todo.shift());) {
    const two = /^(mahery|enemy)-|Chief/.test(id), left = atlas[id].facing < 0; let K = .56; if (!two) { const p = await pg.evaluate(([w, l]) => { const r = window.draw(w, 'idle0', .5, l); return [r.w, r.h]; }, [id, left]); K = .5 * 588 / Math.max(...p); }
    const plan = await pg.evaluate((w) => window.plan(w), id), poses = []; for (let i = 0; i < plan.n + plan.still.length * (plan.still[0].length - 1) + plan.mid.length; i++) poses.push(await pg.evaluate(([w, i, K, l]) => window.draw(w, i, K, l), [id, i, K * SMALL, left]));
    let W = 2048, H; for (; ; W += 256) { const shelves = []; H = PAD; for (const p of [...poses].sort((x, y) => y.h - x.h)) { let s = shelves.find((q) => q.x + p.w + PAD <= W); if (!s) { s = { y: H, x: PAD }; shelves.push(s); H += p.h + PAD; } p.x = s.x; p.y = s.y; s.x += p.w + PAD; } H = Math.ceil(H / 4) * 4; if (H <= Math.max(W, 2560) && H <= 4096) break; }
    await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(poses.map((p) => ({ input: Buffer.from(p.png, 'base64'), left: p.x, top: p.y }))).webp({ quality: 82, alphaQuality: 90, effort: 4 }).toFile(path.join(OUT, `${id}-more.webp`));
    atlas[id].more = { w: W, h: H, scale: SMALL, run: plan.n, still: plan.still, stride: Math.round(plan.stride * K), poses: poses.map((p) => [p.x, p.y, p.w, p.h, p.ax, p.ay]), mid: plan.mid }; console.log(id, W, H, poses.length);
  }
})); await b.close(); srv.close(); fs.writeFileSync(FILE, JSON.stringify(atlas));
