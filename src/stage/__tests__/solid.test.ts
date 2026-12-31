import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ATLAS from '../../data/fighterAtlas.json';
import { buildVerts, GIVE, type Sheet } from '../fighter';

// Between two drawings the first is bent towards the second. Bent too far, a head is smeared across a shoulder.
describe('a fighter stays solid between two drawings', () => {
  it.each(Object.keys(ATLAS))('%s', (id) => {
    const sheet = (ATLAS as unknown as Record<string, Sheet>)[id], b = readFileSync(`public/art/fighters/${id}.bin`), { out, links, give } = buildVerts(sheet, new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)));
    for (const [k, m] of links) {
      let far = 0, n = 0; const share = give.get(k)!;
      for (let j = 0; j < m.ny; j++) for (let c = 1; c < m.nx; c++) { const o = m.offset / 2 + (j * m.nx + c) * 4, pull = (Math.hypot(out[o + 2] - out[o - 2], out[o + 3] - out[o - 1]) / 8 / sheet.cell) * share; n++; if (pull > GIVE * 1.02) far++; }
      expect(far / n).toBeLessThan(0.1);
    }
  });
});
