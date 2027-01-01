// Draws the five stones and the necklace of the menus (things.html). node tools/codefilm/things.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)('playwright'), here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, '../../public/art');
const srv = http.createServer((q, r) => { const f = path.join(here, path.basename(q.url)); if (!fs.existsSync(f) || !path.basename(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(f)); });
await new Promise((ok) => srv.listen(0, ok)); const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${srv.address().port}/things.html`); await p.waitForFunction(() => document.title === 'ok');
for (const id of ['green', 'red', 'purple', 'black', 'blue', 'band']) { const png = Buffer.from((await p.evaluate((i) => window.make(i), id)).split(',')[1], 'base64'); if (id === 'band') await sharp(png).webp({ quality: 92 }).toFile(`${out}/necklace-band.webp`); else await sharp(png).png({ compressionLevel: 9, palette: true }).toFile(`${out}/gems/${id}.png`); }
await b.close(); srv.close();
