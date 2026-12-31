// Paints a picture for every ability in the game: Mahery's, his companion's, and every enemy's.
//   node tools/art/ability-icons.mjs [preview folder]      (needs playwright)
// Writes one sheet per animal and one per enemy chapter to public/art/abilities/, and which ability is
// where to src/data/abilityArt.json. The pictures are in icons/: brush.js holds the brushes, mahery.js
// Mahery and the animals, enemies.js the rest. Everything is cut from the game's own fight sheets and
// portraits, so nobody looks different here from how they look anywhere else.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const here = (p) => new URL(p, import.meta.url), root = here('../../').pathname, preview = process.argv[2];

const out = await build({
  stdin: { resolveDir: root, contents: "export { ANIMAL_ORDER, getAnimal } from './src/data/animals'; export { ENEMIES } from './src/data/enemies'; export { getAnimalSkills, getCompanionSkills } from './src/engine/skills';" },
  bundle: true, write: false, platform: 'node', format: 'cjs', define: { 'import.meta.env': '{"BASE_URL":"/"}' },
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, require);
const { ANIMAL_ORDER, getAnimal, ENEMIES, getAnimalSkills, getCompanionSkills } = mod.exports;

const CHAPTERS = { snake: ['adder', 'skulker', 'viperAmbusher', 'hollowSinger', 'sessik'], spider: ['broodling', 'webSkulker', 'widowStalker', 'silkMother', 'vethra'], crocodile: ['mudjaw', 'snapper', 'strangler', 'siltCaller', 'drevik'], vulture: ['carrionBird', 'picker', 'carrionStalker', 'boneCaller', 'skarrow'], raven: ['omenRaven', 'talon', 'shadowwing', 'whisperer', 'corvath'], clan: ['clanSpirit', 'clanWarrior', 'clanElder', 'yorrun'] };
const COLS = 6;
const sheets = Object.fromEntries(ANIMAL_ORDER.map((a) => {
  const d = getAnimal(a);
  return [a, [...getAnimalSkills(d).map((k) => ({ id: k.id, call: k.sharedKind ? ['MAHERY', k.sharedKind, a] : ['UNIQUE', a] })),
    ...getCompanionSkills(d).map((k) => ({ id: k.id, call: k.companionKind === 'signature' ? ['ROLE', d.companionRole, a] : ['COMPANION', k.companionKind, a] }))]];
}));
for (const [ch, ids] of Object.entries(CHAPTERS)) sheets[ch] = ids.flatMap((e) => ENEMIES[e].moves.map((m) => ({ id: m.id, call: ['ENEMY', m.id] })));
sheets.clan.push({ id: 'bondStrike', call: ['BOND'] });

const b = await chromium.launch(), p = await b.newPage();
p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log(String(e)));
await p.route('http://art.local/**', (r) => { const path = new URL(r.request().url()).pathname; return path === '/' ? r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }) : r.fulfill({ path: `${root}public${path}` }); });
await p.goto('http://art.local/');
const atlas = readFileSync(here('../../src/data/fighterAtlas.json'), 'utf8');
await p.addScriptTag({ content: `var ATLAS = ${atlas}, ART = {}, CLAN = 'mahery-wolf';` });
for (const f of ['brush', 'mahery', 'enemies']) await p.addScriptTag({ content: readFileSync(here(`icons/${f}.js`), 'utf8') });
await p.evaluate(() => Promise.all(Object.keys(ATLAS).flatMap((id) => [['f', 'fighters'], ['p', 'portraits']].map(async ([k, dir]) => { const im = new Image(); im.src = `/art/${dir}/${id}.webp`; await im.decode(); ART[`${k}:${id}`] = im; }))));

mkdirSync(here('../../public/art/abilities/'), { recursive: true });
const index = { cols: COLS, sheets: {} };
for (const [name, list] of Object.entries(sheets)) {
  const cell = ANIMAL_ORDER.includes(name) ? 128 : 104;
  const pic = await p.evaluate(({ list, cell, COLS, name }) => {
    const big = document.createElement('canvas'); big.width = cell * COLS; big.height = cell * Math.ceil(list.length / COLS);
    const g = big.getContext('2d'); g.imageSmoothingQuality = 'high';
    const kinds = { MAHERY, UNIQUE, ROLE, COMPANION, ENEMY, BOND };
    list.forEach(({ id, call }, i) => {
      const one = document.createElement('canvas'); one.width = one.height = 400;
      c = one.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(2, 2); c.beginPath(); c.rect(0, 0, 200, 200); c.clip();
      seed = [...(name + id)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 2147483647, 7) || 1;
      const [k, a, b] = call, draw = k === 'BOND' ? kinds.BOND : kinds[k][a];
      if (!draw) throw new Error(`no picture for ${id}`); // rather stop than ship an empty square
      draw(b); vignette();
      g.drawImage(one, (i % COLS) * cell, Math.floor(i / COLS) * cell, cell, cell);
    });
    return big.toDataURL('image/webp', 0.86);
  }, { list, cell, COLS, name });
  const data = Buffer.from(pic.split(',')[1], 'base64');
  writeFileSync(here(`../../public/art/abilities/${name}.webp`), data);
  if (preview) writeFileSync(`${preview}/${name}.webp`, data);
  index.sheets[name] = list.map((k) => k.id);
  console.log(name, list.length, `${Math.round(data.length / 1024)} KB`);
}
writeFileSync(here('../../src/data/abilityArt.json'), `${JSON.stringify(index)}\n`);
await b.close();
