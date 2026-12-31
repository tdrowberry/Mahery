import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepNewest, versionIn } from '../newest';

const page = (v: string) => `<script type="module" crossorigin src="/assets/index-${v}.js"></script>`;

describe('a game left open', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const open = (live: string, safe: () => boolean, kept: Record<string, string> = {}) => {
    vi.useFakeTimers();
    const reload = vi.fn();
    vi.stubGlobal('document', { scripts: [{ src: 'https://x/assets/index-AAA1.js' }] });
    vi.stubGlobal('window', {});
    vi.stubGlobal('location', { pathname: '/', reload });
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } });
    vi.stubGlobal('fetch', async () => ({ ok: true, text: async () => page(live) }));
    return { reload, stop: keepNewest(safe) };
  };
  it('reads the version from the page', () => { expect(versionIn(page('Bq_1-x'))).toBe('assets/index-Bq_1-x.js'); expect(versionIn('<p>')).toBeNull(); });
  it('stays put when it is the newest', async () => { const g = open('AAA1', () => true); await vi.advanceTimersByTimeAsync(20_000); expect(g.reload).not.toHaveBeenCalled(); g.stop(); });
  it('waits until nothing can be lost, then starts afresh once', async () => {
    let safe = false; const g = open('BBB2', () => safe);
    await vi.advanceTimersByTimeAsync(20_000); expect(g.reload).not.toHaveBeenCalled();
    safe = true; await vi.advanceTimersByTimeAsync(20_000); expect(g.reload).toHaveBeenCalledTimes(1); g.stop();
  });
});
