import { useEffect, useState, type RefObject } from 'react';
import { useAudioSettings } from '../state/audioStore';
import { Film } from './Film';

// One camera for the whole game. Setting it up is slow, so it is kept between screens and handed
// from one to the next; while no screen holds it, it is parked and its pictures are let go.

let shared: Film | null = null, canvas: HTMLCanvasElement | null = null, broken = false, holder = 0;

function camera(): Film | null {
  if (broken) return null;
  if (!shared) {
    canvas = document.createElement('canvas');
    canvas.className = 'film-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    try { shared = new Film(canvas); } catch (e) { console.warn('No WebGL2: the story is shown as still pictures.', e); broken = true; return null; }
    if (import.meta.env.DEV) Object.assign(window, { __cam: shared });
  }
  return shared;
}

/** Point the camera into `host` for as long as the component lives. `flat` means there is no camera. */
export function useFilm(host: RefObject<HTMLElement>): { film: Film | null; flat: boolean } {
  const [film, setFilm] = useState<Film | null>(null);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    const box = host.current!, f = camera(), me = ++holder;
    if (!f || !canvas) { setFlat(true); return; }
    box.prepend(canvas);
    f.unpark();
    f.calm = useAudioSettings.getState().calmMotion;
    const stop = useAudioSettings.subscribe((v) => { f.calm = v.calmMotion; });
    const watch = new ResizeObserver(() => f.resize());
    watch.observe(box);
    f.resize();
    setFilm(f);
    return () => { stop(); watch.disconnect(); if (holder === me) { f.park(); canvas!.remove(); } };
  }, [host]);
  return { film, flat };
}
