// Is the game being looked at? A closed tab, another tab, another app or a locked phone all count as
// away, and nothing may be heard from there.

let away = typeof document !== 'undefined' && document.hidden;
const told = new Set<(on: boolean) => void>();
const tell = (gone: boolean) => { if (gone === away) return; away = gone; for (const f of told) f(!away); };

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => tell(document.hidden));
  // some phones put a page away without saying that it was hidden first
  window.addEventListener('pagehide', () => tell(true));
  window.addEventListener('pageshow', () => tell(document.hidden));
}

export const onScreen = () => !away;
/** Be told when the player leaves and when they come back. Returns the way to stop listening. */
export function watchScreen(f: (on: boolean) => void): () => void { told.add(f); return () => { told.delete(f); }; }
