import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../state/gameStore';
import { useAudioSettings } from '../state/audioStore';
import { useUiStore } from '../state/uiStore';
import { ENEMIES } from '../data/enemies';
import { ANIMALS } from '../data/animals';
import { playCue, setBeds, useScore, wakeBeds } from '../lib/score';
import type { Beat } from '../film/kit';
import { StillShot } from '../film/StillShot';
import { useFilm } from '../film/useFilm';
import type { Card, Shot } from '../film/types';

// The projection room: plays a scene's beats on the film camera, one line at a time.

/** Long enough to read a line and to have watched the shot, but never long enough to wait. */
const readingTime = (b: Beat) => Math.max(b.hold ?? 0, b.text ? 1300 + b.text.length * 60 : b.card ? 3600 : 1800);

const FOES = new Set(Object.values(ENEMIES).map((e) => (e.title ? `${e.name} ${e.title}` : e.name)));
const BEASTS = new Set(Object.values(ANIMALS).map((a) => a.name));
const toneOf = (who: string) => (who === 'Mahery' ? 'me' : BEASTS.has(who) ? 'mate' : FOES.has(who) ? 'foe' : 'other');

function CardView({ card }: { card: Card }) {
  return (
    <div className={`film-card ${card.style ?? 'chapter'}`} role="heading" aria-level={1}>
      {card.over && <span>{card.over}</span>}
      <b>{card.title}</b>
      {card.sub && <em>{card.sub}</em>}
    </div>
  );
}

export function StoryScreen() {
  const dialogue = useGame((s) => s.dialogue);
  const advance = useGame((s) => s.advanceDialogue);
  const { autoStory: auto, setAutoStory } = useAudioSettings();
  const busy = useUiStore((s) => s.settingsOpen || s.termsOpen);
  const frame = useRef<HTMLDivElement>(null);
  const { film, flat } = useFilm(frame);
  const [ready, setReady] = useState<string | null>(null);
  const [awake, setAwake] = useState(true);
  const lines = dialogue?.lines, index = dialogue?.index ?? 0, scene = dialogue?.sceneId ?? '';
  const beat = lines?.[index];
  const last = !!lines && index === lines.length - 1;

  // everything is fetched before the first picture, so no cut ever waits
  const shots = useMemo(() => (lines ?? []).flatMap((b) => (b.shot ? [b.shot] : [])), [lines]);
  const extra = useMemo(() => (lines ?? []).flatMap((b) => (b.acts ?? []).flatMap((a) => (a.do === 'turn' && a.art ? [a.art] : []))), [lines]);
  useEffect(() => {
    if (flat) { setReady(scene); return; }
    if (!film) return;
    let gone = false;
    setReady(null);
    const t0 = performance.now();
    film.loadShots(shots, extra).catch((e) => console.warn('Some of the pictures did not load.', e)).then(() => { if (!gone) { film.keepOnly(shots, extra); setTimeout(() => { if (!gone) setReady(scene); }, Math.max(0, 500 - (performance.now() - t0))); } });
    return () => { gone = true; };
  }, [film, flat, shots, extra, scene]);

  // the current shot is the last one asked for, however the reader got here
  const shotNow = useMemo<Shot | undefined>(() => { for (let i = index; i >= 0; i--) if (lines?.[i]?.shot) return lines[i].shot; return undefined; }, [lines, index]);
  const shown = useRef<Shot | null>(null);
  const on = ready === scene;
  useEffect(() => {
    if (!on || !beat) return;
    if (beat.bed) setBeds(beat.bed);
    if (beat.music) useScore.getState().set({ music: beat.music });
    if (film) {
      film.settle();
      if (shotNow && shown.current !== shotNow) { film.show(shotNow); shown.current = shotNow; }
      film.act(beat.acts ?? [], playCue);
      film.speaking(beat.text ? beat.who ?? null : null, beat.voice === 'mind');
    } else for (const a of beat.acts ?? []) if (a.do === 'cue') playCue(a.cue, a.v);
    if (!film || !beat.text || beat.voice === 'over') return;
    const hush = setTimeout(() => film.speaking(null), Math.min(readingTime(beat) - 500, 400 + beat.text.length * 48));
    return () => clearTimeout(hush);
  }, [on, beat, film, shotNow]);
  useEffect(() => { useScore.getState().set({ duck: beat?.text && beat.voice !== 'over' ? 0.55 : 0.72 }); }, [beat]);
  useEffect(() => () => { setBeds({}); useScore.getState().set({ music: null, duck: 1 }); }, []);

  // it plays by itself, and waits whenever the player does something else
  const [spent, setSpent] = useState(0);
  useEffect(() => { setSpent(0); }, [beat]);
  const silent = !!beat && !beat.text;
  useEffect(() => {
    if (!on || !beat || busy || !(auto || silent)) return;
    const need = readingTime(beat);
    let t = 0, was = performance.now();
    const id = setInterval(() => { const now = performance.now(); if (!document.hidden) t += Math.min(300, now - was); was = now; setSpent(Math.min(1, t / need)); if (t >= need) { clearInterval(id); advance(); } }, 100);
    return () => clearInterval(id);
  }, [on, beat, busy, auto, silent, advance]);

  // the controls step back while nobody touches them
  useEffect(() => {
    let t = setTimeout(() => setAwake(false), 3200);
    const wake = () => { setAwake(true); clearTimeout(t); t = setTimeout(() => setAwake(false), 2600); };
    for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(e, wake);
    return () => { clearTimeout(t); for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.removeEventListener(e, wake); };
  }, []);

  const next = () => { wakeBeds(); if (on) advance(); };
  const skip = () => { if (dialogue) { useGame.setState({ dialogue: { ...dialogue, index: dialogue.lines.length - 1 } }); advance(); } };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (busy || e.target instanceof HTMLButtonElement) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); next(); } else if (e.key === 'Escape') skip(); else if (e.key === 'p') setAutoStory(!auto);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  if (!dialogue || !beat) return null;
  const over = beat.voice === 'over' || beat.speaker === 'Narrator';
  return (
    <div className={`film ${awake ? 'awake' : ''}`} onClick={next} data-testid="dialogue" data-ready={on}>
      <div className="film-frame" ref={frame}>
        {flat && shotNow && <StillShot shot={shotNow} who={beat.who} />}
        {on && beat.card && <CardView key={index} card={beat.card} />}
        {!on && <div className="film-wait" role="status"><span className="sr">Loading the scene</span></div>}
      </div>
      <div className="film-words" aria-live="polite">
        {on && beat.text && (
          <p key={index} className={over ? 'over' : beat.voice === 'mind' ? 'mind' : ''}>
            {!over && beat.speaker && <b className={`by-${toneOf(beat.speaker)}`}>{beat.speaker}</b>}
            <span>{beat.text}</span>
          </p>
        )}
      </div>
      <div className="film-bar" onClick={(e) => e.stopPropagation()}>
        <button className="film-btn" onClick={() => setAutoStory(!auto)} aria-pressed={auto} title={auto ? 'Scenes play by themselves' : 'Scenes wait for you'}>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">{auto ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" /> : <path d="M7 4.5 19 12 7 19.5z" />}</svg>
          {auto ? 'Pause' : 'Play'}
        </button>
        <span className="film-time" aria-hidden="true"><i style={{ width: `${((index + spent) / dialogue.lines.length) * 100}%` }} /></span>
        <button className="film-btn" onClick={next}>{last ? 'Continue' : 'Next'}</button>
        <button className="film-btn" onClick={skip}>Skip scene</button>
      </div>
    </div>
  );
}
