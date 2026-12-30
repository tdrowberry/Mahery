import { useEffect, useRef } from 'react';
import { useGame } from '../state/gameStore';
import { useAudioSettings } from '../state/audioStore';
import { useScore } from '../lib/score';
import { onScreen, watchScreen } from '../lib/onScreen';
import { asset } from '../lib/asset';

// Music follows zones rather than screens: the title has the main theme, fights have their own
// pool, and everything between fights shares the "camp" pool. Moving between screens of one zone
// never restarts a track. A story scene can ask for something else, or for silence (useScore), and
// every change is a crossfade. It is only ever heard while the game is on screen.
type Zone = 'title' | 'battle' | 'camp' | 'none';

const ZONE_TRACKS: Record<Zone, string[]> = {
  title: [asset('/audio/main-theme.mp3')],
  battle: [asset('/audio/fight-1.mp3'), asset('/audio/fight-2.mp3')],
  camp: [asset('/audio/camp-1.mp3'), asset('/audio/camp-2.mp3'), asset('/audio/camp-3.mp3')],
  none: [],
};
const zoneFor = (screen: string): Zone => (screen === 'title' ? 'title' : screen === 'battle' ? 'battle' : 'camp');

interface Deck { el: HTMLAudioElement; level: number; to: number; rate: number }
/** Browsers refuse sound until the page has been touched; every press tries again. */
const play = (d: Deck) => { if (onScreen() && d.to > 0 && d.el.paused) d.el.play().catch(() => { /* waiting for a gesture */ }); };

/** Pure audio, no UI of its own (see SettingsPanel for the controls). Rendered once at the root. */
export function MusicPlayer() {
  const screen = useGame((s) => s.screen);
  const asked = useScore((s) => s.music);
  const zone: Zone = asked === 'theme' ? 'title' : asked ?? zoneFor(screen);
  const decks = useRef<Deck[]>([]);

  useEffect(() => {
    const mine = decks.current;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.3, (now - last) / 1000), { volume, muted } = useAudioSettings.getState(), duck = useScore.getState().duck;
      last = now;
      // a phone's own media buttons can start a track again behind our back
      if (!onScreen()) { for (const d of mine) d.el.pause(); return; }
      for (const d of [...mine]) {
        d.level += Math.sign(d.to - d.level) * Math.min(Math.abs(d.to - d.level), dt * d.rate);
        const v = volume * d.level * (d.to > 0 ? duck : 1);
        d.el.volume = Math.min(1, Math.max(0, d.el.volume + (v - d.el.volume) * Math.min(1, dt * 5)));
        d.el.muted = muted;
        if (d.to === 0 && d.level <= 0.001) { d.el.pause(); d.el.removeAttribute('src'); mine.splice(mine.indexOf(d), 1); }
      }
    }, 50);
    const wake = () => mine.forEach(play), stop = watchScreen((on) => { if (on) wake(); else for (const d of mine) d.el.pause(); });
    const presses = ['pointerdown', 'click', 'keydown'] as const;
    for (const e of presses) document.addEventListener(e, wake);
    return () => { clearInterval(t); stop(); for (const e of presses) document.removeEventListener(e, wake); for (const d of mine) d.el.pause(); mine.length = 0; };
  }, []);

  useEffect(() => {
    const mine = decks.current;
    for (const d of mine) { d.to = 0; d.rate = zone === 'battle' ? 1.6 : 0.55; }
    const pool = ZONE_TRACKS[zone];
    if (!pool.length) return;
    const el = new Audio(pool[Math.floor(Math.random() * pool.length)]);
    el.loop = true; el.volume = 0;
    const deck: Deck = { el, level: 0, to: 1, rate: zone === 'battle' ? 2 : 0.5 };
    mine.push(deck);
    play(deck);
  }, [zone]);

  return null;
}
