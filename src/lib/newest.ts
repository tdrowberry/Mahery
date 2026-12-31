import { watchScreen } from './onScreen';

// A phone keeps a game open for days, and a page that is only woken up again goes on running the version
// it was opened with. So on coming back, and now and then, the game looks whether a newer one is out,
// and starts afresh with it where nothing is lost: at the title, or in camp on coming back to it.

const GAME = /assets\/index-[\w-]+\.js/;
type Shell = { Capacitor?: { isNativePlatform?: () => boolean } };
const TRIED = 'mahery.newest';

/** The version that a page is made of, or null if it does not say. */
export const versionIn = (html: string) => GAME.exec(html)?.[0] ?? null;

export function keepNewest(safe: (back: boolean) => boolean, every = 10 * 60_000): () => void {
  const mine = versionIn([...document.scripts].map((s) => s.src).join(' '));
  if (!mine || (window as Shell).Capacitor?.isNativePlatform?.()) return () => {};
  let next: string | null = null;
  const go = (back: boolean) => {
    if (!next || !safe(back)) return;
    try { if (sessionStorage.getItem(TRIED) === next) return; sessionStorage.setItem(TRIED, next); } catch { return; } // once for each version, never round and round
    location.reload();
  };
  const look = async (back: boolean) => {
    try { const r = await fetch(location.pathname, { cache: 'no-store' }), v = r.ok ? versionIn(await r.text()) : null; next = v && v !== mine ? v : null; go(back); } catch { /* no connection: play on */ }
  };
  void look(false);
  const stop = watchScreen((on) => { if (on) void look(true); }), a = setInterval(() => void look(false), every), b = setInterval(() => go(false), 3000);
  return () => { stop(); clearInterval(a); clearInterval(b); };
}
