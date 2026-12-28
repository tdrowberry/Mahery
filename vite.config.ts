/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { cpSync } from 'node:fs';
import path from 'node:path';

// GitHub Pages serves this project repo from a subpath matching the repo
// name: https://tdrowberry.github.io/Mahery/. The deploy workflow sets
// GH_PAGES_BASE; local dev/build/preview default to "/" so they're unaffected.
const base = process.env.GH_PAGES_BASE || '/';

// public/ also holds the original drawings every fighter is built from (about 400 MB, read by
// tools/art). Only what the game itself loads goes into a build; add new folders here.
const SHIPPED = ['icon.png', 'audio', 'art/fighters', 'art/film', 'art/stills', 'art/portraits', 'art/backdrops', 'art/gems', 'art/necklace-band.png'];

function shipOnlyWhatIsUsed(): Plugin {
  let out = '';
  return {
    name: 'ship-only-what-is-used', apply: 'build',
    configResolved: (c) => { out = path.resolve(c.root, c.build.outDir); },
    closeBundle: () => { for (const p of SHIPPED) cpSync(path.join('public', p), path.join(out, p), { recursive: true }); },
  };
}

export default defineConfig({
  base,
  plugins: [react(), shipOnlyWhatIsUsed()],
  build: { copyPublicDir: false, chunkSizeWarningLimit: 700 },
  server: { port: 5173, strictPort: true },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
