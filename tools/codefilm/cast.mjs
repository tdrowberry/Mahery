// The cast of the story scenes, drawn by stand.js, front.js, beast.js and extra.js: node tools/codefilm/cast.mjs [ids]
// Writes public/art/cast/<id>-<view>.webp and src/data/filmCast.json.
import { createServer } from 'vite'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), only = process.argv.slice(2), file = 'src/data/filmCast.json';
const server = await createServer({ configFile: false, root: '.', server: { port: 5233 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch(), cast = JSON.parse(fs.readFileSync(file, 'utf8')), lanes = 3; let bytes = 0;
const pages = await Promise.all(Array.from({ length: lanes }, async () => { const p = await browser.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('http://localhost:5233/tools/codefilm/cast.html'); await p.waitForFunction(() => document.title === 'ok'); return p; }));
const list = (await pages[0].evaluate(() => window.all)).filter(([id]) => !only.length || only.some((o) => id === o || (o.endsWith('*') && id.startsWith(o.slice(0, -1)))));
await Promise.all(pages.map(async (p) => { for (let n; (n = list.shift());) { const [id, v] = n, r = await p.evaluate(([a, b]) => window.make(a, b), [id, v]).catch((e) => { console.log(id, v, e.message.slice(0, 300)); return null; }); if (!r) continue; const b = Buffer.from(r.img, 'base64'); bytes += b.length; fs.writeFileSync(`public/art/cast/${id}-${v}.webp`, b); (cast[id] ??= {})[v] = r.rig; } }));
fs.writeFileSync(file, JSON.stringify(cast)); console.log((bytes / 1e6).toFixed(1), 'MB'); await browser.close(); await server.close();
