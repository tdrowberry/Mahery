// Where the eyes and mouths are, so that actors in the story can blink, speak and catch the light.
//
//   node tools/art/film-faces.mjs      (after film-actors.mjs)
//
// Read off the drawings by eye, in hundredths of a square crop: for people the 290 pixels round
// the head (see `box`), for animals the whole picture. Saved as fractions of the finished image.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), META = path.join(ROOT, 'src/data/filmActors.json');
const meta = JSON.parse(readFileSync(META, 'utf8'));

// eyes: x1, y1, x2, y2 (the second may be missing) · size: half-width, half-height · mouth: x, y, half-width, chin
const PEOPLE = {
  'mahery-bear-front': [[48.2, 42.8, 70.7, 42.8], [5, 2.2], [59, 67, 11, 83]], 'mahery-moose-front': [[48.5, 38.5, 71, 38.5], [5, 2.2], [60, 62.7, 10, 79]],
  'mahery-boar-front': [[46, 41.5, 68, 41.5], [4.6, 2], null], 'mahery-wolf-front': [[37, 28.8, 59.6, 28.8], [4.8, 2.4], [48.5, 50.8, 9, 65]],
  'mahery-elk-front': [[46.2, 43.6, 68, 43.6], [4.6, 2], [57.5, 65, 10, 79]], 'mahery-mountainLion-front': [[47.5, 35.5, 70.3, 35.5], [5, 2.4], [59, 58.8, 9, 75]],
  'mahery-bobcat-front': [[46.8, 42.4, 67.8, 42.4], [4.6, 2], [57.5, 63, 9, 77]], 'mahery-buffalo-front': [[46, 41.2, 67.2, 41.2], [4.4, 2], [57, 63, 11, 78]],
  'mahery-eagle-front': [[45, 35.4, 68, 35.4], [4.6, 2.1], [57, 57, 10, 70]], 'mahery-platypus-front': [[38.7, 39.8, 60, 39.8], [4.8, 2.2], [49.5, 61.5, 9, 75]],
  'mahery-falcon-front': [[38, 24, 60.5, 24], [4.8, 2.4], [49.5, 46.2, 9, 61]], 'man-front': [[61, 46.8, 81, 46.8], [4.4, 2.1], [71.5, 70.5, 9, 83]],
  'rill-front': [[61, 46.8, 81, 46.8], [4.4, 2.1], [71.5, 70.5, 9, 83]],
  'man-side': [[81, 46, 97.7, 46.2], [4.6, 2.1], [89, 68, 8, 83]], 'rill-side': [[20, 46, 2.3, 46.2], [4.6, 2.1], [11, 68, 8, 83]],
  'man-walk': [[85.7, 52.6], [4.2, 2.1], null],
  'enemy-snake-front': [[38.5, 40.2, 62, 40.2], [5.6, 2.9], [50, 62.7, 10, 77]], 'enemy-spider-front': [[39, 40, 61, 40], [5.2, 3], [50, 61.2, 7, 76]],
  'enemy-crocodile-front': [[36, 25.6, 64, 25.6], [4.6, 2.6], [50, 59.5, 15, 70]], 'enemy-vulture-front': [[36.2, 22, 65, 22], [4.6, 3], null], 'enemy-raven-front': [[35.5, 22, 65.5, 22], [4.6, 3.2], null],
  'enemy-snake-side': [[60.7, 37.7, 82, 38], [5.4, 2.9], [70.7, 59.3, 8, 74]], 'enemy-spider-side': [[37.7, 35.9, 19, 37], [5, 3], [28.7, 57.6, 7, 73]],
  'enemy-crocodile-side': [[33, 22.1], [4.6, 2.5], [20, 49, 22, 64]], 'enemy-vulture-side': [[21, 17.6], [4.4, 3], null], 'enemy-raven-side': [[21, 17.6], [4.4, 3.2], null],
};
const BEASTS = {
  'bear-front': [[25, 26.1, 37, 26.1], [1.5, 1.2]], 'bear-side': [[20.3, 25.1], [1.6, 1.3]], 'moose-front': [[31.4, 34.6, 42.6, 34.6], [1.1, 1.3]], 'moose-side': [[61.8, 30.6], [1.7, 1.4]],
  'boar-front': [[20.5, 25.6, 34.5, 25.6], [1.8, 1.4]], 'boar-side': [[27.6, 24.8], [1.9, 1.5]], 'wolf-front': [[17, 23.8, 27.5, 23.8], [1.9, 1.3]], 'wolf-side': [[75.3, 24, 82.2, 24], [1.8, 1.3]],
  'elk-front': [[24.6, 40.6, 33.3, 40.6], [1, 1.2]], 'elk-side': [[62.2, 38.2], [1.6, 1.3]], 'mountainLion-front': [[15.5, 21, 26, 21], [1.9, 1.3]], 'mountainLion-side': [[81.7, 21.7, 89.6, 21.5], [1.8, 1.4]],
  'bobcat-front': [[15.8, 24.9, 26.2, 24.9], [2, 1.5]], 'bobcat-side': [[74.5, 26.2, 81.7, 26.2], [1.9, 1.5]], 'buffalo-front': [[16.1, 32.8, 33.8, 32.8], [1.4, 1.4]], 'buffalo-side': [[70.1, 34.8], [1.8, 1.6]],
  'eagle-front': [[28.5, 12.3, 37.8, 12.3], [1.8, 1.3]], 'eagle-side': [[17, 10.3], [1.8, 1.5]], 'platypus-front': [[40.7, 41.4, 61.7, 41.4], [1.8, 1.7]], 'platypus-side': [[74.2, 19.6], [1.4, 1.2]],
  'falcon-front': [[27, 12.7, 38.7, 12.7], [2.3, 2]], 'falcon-side': [[16.3, 11], [2.3, 2]],
};

const S = 290;
async function box(id) {
  const m = meta[id], { data, info } = await sharp(path.join(ROOT, `public/art/film/${id}.webp`)).raw().toBuffer({ resolveWithObject: true });
  const base = m.h - 14, row = Math.round(base - 1330 * 0.875);
  let a = -1, b = -1;
  for (let x = 0; x < m.w; x++) if (data[(row * m.w + x) * info.channels + 3] > 120) { if (a < 0) a = x; b = x; }
  return { x: Math.max(0, Math.round((a + b) / 2 - S / 2)), y: Math.max(0, base - 1330 - 20), s: S };
}
const round = (v) => Math.round(v * 1e5) / 1e5;
function put(id, [eyes, size, mouth], b) {
  const m = meta[id], X = (v) => round((b.x + (v / 100) * b.s) / m.w), Y = (v) => round((b.y + (v / 100) * b.s) / m.h);
  m.eyes = eyes.map((v, i) => (i % 2 ? Y(v) : X(v)));
  m.lid = [round((size[0] / 100) * b.s / m.w), round((size[1] / 100) * b.s / m.h)];
  if (mouth) m.mouth = [X(mouth[0]), Y(mouth[1]), round((mouth[2] / 100) * b.s / m.w), Y(mouth[3])]; else delete m.mouth;
}
// the collar's fur reaches the edge of the crop on cloaked drawings, so boxes are read from a saved list where they have been measured
const BOXES = JSON.parse(readFileSync(path.join(ROOT, 'tools/art/film-boxes.json'), 'utf8'));
for (const [id, v] of Object.entries(PEOPLE)) put(id, v, BOXES[id] ?? (BOXES[id] = await box(id)));
for (const [id, v] of Object.entries(BEASTS)) put(id, v, { x: 0, y: 0, s: Math.max(meta[id].w, meta[id].h) });
const man = meta['man-front'], f = meta['father-front'], dx = 140;
f.eyes = man.eyes.map((v, i) => (i % 2 ? v * man.h / f.h : (v * man.w + dx) / f.w));
f.lid = [man.lid[0] * man.w / f.w, man.lid[1] * man.h / f.h];
f.mouth = [(man.mouth[0] * man.w + dx) / f.w, man.mouth[1] * man.h / f.h, man.mouth[2] * man.w / f.w, man.mouth[3] * man.h / f.h];
writeFileSync(META, JSON.stringify(meta, null, 0).replace(/\},"/g, '},\n"') + '\n');
