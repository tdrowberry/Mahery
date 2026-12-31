import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

// The local game reads public/ directly, so a folder left out of SHIPPED in vite.config.ts is
// only missed once the game is live. This compares what the code loads with what a build holds.
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? files(path.join(dir, d.name)) : /\.tsx?$/.test(d.name) && !/\.test\./.test(d.name) ? [path.join(dir, d.name)] : []);

describe('the built game', () => {
  const shipped = [...readFileSync('vite.config.ts', 'utf8').match(/SHIPPED = \[(.*?)\]/s)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const used = new Set(files('src').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/[`'"]\/((?:art|audio)\/[\w./-]+)/g)].map((m) => m[1])));

  it('holds every picture and sound folder that the code loads', () => {
    expect(used.size).toBeGreaterThan(8);
    expect([...used].filter((u) => !shipped.some((s) => u === s || u.startsWith(`${s}/`)))).toEqual([]);
  });

  it('lists only things that exist', () => {
    for (const s of shipped) expect(statSync(path.join('public', s))).toBeTruthy();
  });
});
