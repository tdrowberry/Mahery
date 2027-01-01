// The picture of the two of them on the camp screen, one for each animal, filmed by the game's own camera.
//   npx vite --port 5173 & ; node tools/art/camp-pairs.mjs   (needs playwright; writes public/art/camp/<animal>.webp)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 700, height: 560 } })).newPage();
await p.goto('http://127.0.0.1:5173/'); await p.locator('input[type=checkbox]').click(); await p.getByRole('button', { name: /Accept/ }).click(); await p.waitForFunction(() => window.__scene);
for (const id of ['bear', 'moose', 'boar', 'wolf', 'elk', 'platypus', 'mountainLion', 'bobcat', 'buffalo', 'eagle', 'falcon']) {
  const pic = await p.evaluate(async (id) => {
    const { kit, at } = await import('/src/film/kit.ts'), { getAnimal } = await import('/src/data/animals.ts'), k = kit(getAnimal(id)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__scene('ch1.beforeStage1', id, 0); await wait(150); for (let i = 0; i < 200 && !document.querySelector('.film[data-ready="true"]'); i++) await wait(60);
    const big = k.tall > 0.9, h = big ? 0.6 : 0.76, bird = id === 'eagle' || id === 'falcon';
    const shot = at('c2a', 'gulchfire', [k.beside(bird ? 0.61 : big ? 0.625 : 0.62, h, { look: -1, y: 0.94, ...(bird && { light: [0.34, 0.27, 0.25] }) }), k.meAt(0.345, h, { look: -1, y: 0.97 })], { end: [0.5, 0.5, 1], hand: 0 });
    const cam = window.__cam; await cam.loadShots([shot]); cam.show(shot); await wait(80); for (let t = 0; t < 2600; t += 130) cam.frame(performance.now(), 130); cam.frame(performance.now(), 1);
    const c = document.createElement('canvas'); c.width = 560; c.height = 448; c.getContext('2d').drawImage(cam.canvas, 0, 0, 560, 448); return c.toDataURL('image/webp', 0.86);
  }, id);
  writeFileSync(new URL(`../../public/art/camp/${id}.webp`, import.meta.url), Buffer.from(pic.split(',')[1], 'base64')); console.log(id);
}
await b.close();
