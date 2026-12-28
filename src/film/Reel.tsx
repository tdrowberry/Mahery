import { useEffect, useRef, useState } from 'react';
import { playCue } from '../lib/score';
import { StillShot } from './StillShot';
import { useFilm } from './useFilm';
import type { Act, Shot } from './types';

// The camera behind a screen: one live shot, or a few of them going round, with the menu on top.

/** Phones held upright get their own framings: the picture above, the words below. */
export function useTall() {
  const [tall, setTall] = useState(() => matchMedia('(max-aspect-ratio: 9/10)').matches);
  useEffect(() => {
    const m = matchMedia('(max-aspect-ratio: 9/10)'), on = () => setTall(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return tall;
}

interface Props {
  /** keep the array itself stable: a new one is a new reel */
  shots: Shot[];
  /** what happens in front of the camera when a shot arrives */
  acts?: Act[];
  every?: number;
  className?: string;
}

export function Reel({ shots, acts, every = 11000, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const { film, flat } = useFilm(box);
  const [on, setOn] = useState(false), [at, setAt] = useState(0);

  useEffect(() => {
    if (!film) return;
    let gone = false, timer = 0, i = 0;
    const put = (s: Shot) => { film.show(s); if (acts) film.act(acts, playCue); setOn(true); };
    void (async () => {
      // the first picture as soon as it is there, the rest while it is being looked at
      await film.loadShots(shots.slice(0, 1)).catch(() => { /* shown with what did load */ });
      if (gone) return;
      put(shots[0]);
      if (shots.length < 2) { film.keepOnly(shots); return; }
      await film.loadShots(shots).catch(() => { /* same */ });
      if (gone) return;
      film.keepOnly(shots);
      timer = window.setInterval(() => { if (!document.hidden) put(shots[(i = (i + 1) % shots.length)]); }, every);
    })();
    return () => { gone = true; clearInterval(timer); };
  }, [film, shots, acts, every]);

  useEffect(() => {
    if (!flat) return;
    setOn(true); setAt(0);
    if (shots.length < 2) return;
    const t = setInterval(() => setAt((n) => (n + 1) % shots.length), every);
    return () => clearInterval(t);
  }, [flat, shots, every]);

  return (
    <div className={`reel ${on ? 'on' : ''} ${className}`} ref={box} aria-hidden="true">
      {flat && <StillShot shot={shots[at] ?? shots[0]} />}
    </div>
  );
}
