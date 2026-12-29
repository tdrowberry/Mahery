import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../state/gameStore';
import { useUiStore } from '../state/uiStore';
import { listSlots, type SlotNumber } from '../state/saveFormat';
import { ANIMAL_ORDER, getAnimal, heroArtId } from '../data/animals';
import { hasSeen, REELS } from '../data/sceneList';
import { AI_BLURB } from '../data/terms';
import { asset } from '../lib/asset';
import { DIFFICULTY } from '../engine/combat';
import { Portrait } from '../components/Portrait';
import { playCue, setBeds, wakeBeds } from '../lib/score';
import { kit, type Clan } from '../film/kit';
import { Reel, useTall } from '../film/Reel';
import { titleReel } from '../film/script/frames';

const NUMBER = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const CLANS: Clan[] = ['snake', 'spider', 'crocodile', 'vulture', 'raven'];
const where = (chapter: number) => (chapter > 6 ? 'Story complete' : `Chapter ${NUMBER[chapter]}`);

/** The curtain only goes up once: coming back from a game lands on the menu. */
let raised = false;
/** Someone who watched a scene from the list goes back to the list. */
let watching = false;

export function TitleScreen() {
  const newGame = useGame((s) => s.newGame);
  const continueGame = useGame((s) => s.continueGame);
  const deleteSave = useGame((s) => s.deleteSave);
  const watchScene = useGame((s) => s.watchScene);
  const { openTerms, openSettings, settingsOpen, termsOpen } = useUiStore();
  const [open, setOpen] = useState(raised);
  const [view, setView] = useState<'main' | 'saves' | 'full' | 'scenes'>(watching ? 'scenes' : 'main');
  const [confirmDelete, setConfirmDelete] = useState<SlotNumber | null>(null);
  const [, refresh] = useState(0);
  const menu = useRef<HTMLDivElement>(null);
  const tall = useTall();
  const slots = listSlots();
  const used = slots.filter((s) => s.save), latest = [...used].sort((a, b) => +new Date(b.save!.savedAt) - +new Date(a.save!.savedAt))[0];
  const empty = slots.find((s) => !s.save);
  /** the newest game that has got as far as a scene, if there is one */
  const seenIn = (id: string) => [...used].sort((a, b) => +new Date(b.save!.savedAt) - +new Date(a.save!.savedAt)).find((s) => hasSeen(s.save!, id))?.slot;
  useEffect(() => { watching = false; }, []);

  const [bond] = useState(() => latest?.save?.animalId ?? ANIMAL_ORDER[Math.floor(Math.random() * ANIMAL_ORDER.length)]);
  const [enemy] = useState(() => CLANS[Math.floor(Math.random() * CLANS.length)]);
  const reel = useMemo(() => titleReel(kit(getAnimal(bond)), tall, enemy), [bond, tall, enemy]);

  const raise = () => { if (raised) return; raised = true; wakeBeds(); playCue('title', 0.9); setOpen(true); };
  useEffect(() => { if (open) setBeds({ wind: 0.4, fire: 0.25 }); return () => setBeds({}); }, [open]);
  // never start on a Delete button: pressing Enter twice would lose a save
  useEffect(() => { if (open) menu.current?.querySelector<HTMLElement>(view === 'saves' ? '.btn-primary, .title-empty' : view === 'full' ? '.title-saves > .btn' : 'button')?.focus({ preventScroll: true }); }, [open, view]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (settingsOpen || termsOpen) return;
      if (!open) { if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key !== 'Tab') { e.preventDefault(); raise(); } return; }
      if (e.key === 'Escape') { setView('main'); return; }
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!step || !menu.current) return;
      e.preventDefault();
      const all = [...menu.current.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement);
      all[(at + step + all.length) % all.length]?.focus();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  return (
    <div className={`title ${open ? 'open' : ''} ${view === 'scenes' ? 'list' : ''}`} onClick={open ? undefined : raise}>
      <Reel shots={reel} />
      <header className="title-name">
        <h1>Mahery</h1>
        <p>Mercy killed my father.</p>
      </header>
      {!open && <button className="title-press" data-testid="title-begin">{matchMedia('(pointer: coarse)').matches ? 'Touch to begin' : 'Press any key'}</button>}
      {open && view === 'main' && (
        <nav className="title-menu" ref={menu} aria-label="Main menu">
          {latest?.save && <button onClick={() => continueGame(latest.slot)} data-testid="title-continue">Continue<small>{getAnimal(latest.save.animalId).name}-bonded, level {latest.save.mahery.level}. {where(latest.save.story.chapter)}</small></button>}
          <button onClick={() => (empty ? newGame(empty.slot) : setView('full'))} data-testid="title-new">New Game</button>
          {used.length > 0 && <button onClick={() => setView('saves')} data-testid="title-load">Load Game</button>}
          {used.length > 0 && <button onClick={() => setView('scenes')} data-testid="title-scenes">Scenes</button>}
          <button onClick={openSettings} data-testid="title-settings">Settings</button>
        </nav>
      )}
      {open && view === 'scenes' && (
        <section className="title-reels" ref={menu} aria-label="Scenes">
          <header><h2>Scenes</h2><button className="btn btn-quiet" onClick={() => setView('main')}>Back</button></header>
          <div className="reels">
            {REELS.map((r) => {
              const list = r.scenes.map((s) => ({ ...s, slot: seenIn(s.id) })), any = list.some((s) => s.slot);
              return (
                <article key={r.over} className={any ? '' : 'shut'}>
                  <img src={asset(r.image)} alt="" draggable={false} loading="lazy" />
                  <small>{r.over}</small>
                  <h3>{any ? r.name : 'Not reached yet'}</h3>
                  {any && <ul>{list.map((s) => <li key={s.id}>{s.slot ? <button onClick={() => { watching = true; watchScene(s.slot!, s.id); }} data-testid={`scene-${s.id}`}>{s.name}</button> : <span aria-label="Not seen yet">· · ·</span>}</li>)}</ul>}
                </article>
              );
            })}
          </div>
        </section>
      )}
      {open && (view === 'saves' || view === 'full') && (
        <section className="title-saves" ref={menu} aria-label="Saved games">
          <h2>{view === 'full' ? 'Every save is in use' : 'Load Game'}</h2>
          {view === 'full' && <p>Delete one to start a new story in its place.</p>}
          {slots.map(({ slot, save }) => (
            <div key={slot} className="title-slot" data-testid={`slot-${slot}`}>
              {save ? (
                <>
                  <Portrait art={heroArtId(save.animalId)} side="player" size={52} />
                  <div className="title-who"><b>{getAnimal(save.animalId).name}-bonded</b><span>Level {save.mahery.level}, {where(save.story.chapter)}</span><i>{DIFFICULTY[save.settings.difficulty].label}, {new Date(save.savedAt).toLocaleDateString()}</i></div>
                  {confirmDelete === slot
                    ? <button className="btn btn-danger btn-sm" onClick={() => { deleteSave(slot); setConfirmDelete(null); refresh((n) => n + 1); }}>Delete for good</button>
                    : <button className="btn btn-quiet btn-sm" onClick={() => setConfirmDelete(slot)} aria-label={`Delete save ${slot}`}>Delete</button>}
                  <button className="btn btn-primary btn-sm" onClick={() => continueGame(slot)}>Continue</button>
                </>
              ) : <button className="title-empty" onClick={() => newGame(slot)}><b>New Game</b><span>Save {slot} is empty</span></button>}
            </div>
          ))}
          <button className="btn btn-quiet" onClick={() => { setView('main'); setConfirmDelete(null); }}>Back</button>
        </section>
      )}
      <footer className="title-foot" onClick={(e) => e.stopPropagation()}>
        <span>{AI_BLURB}</span>
        <button className="link-btn" onClick={openTerms} data-testid="title-terms-link">Terms &amp; Conditions</button>
      </footer>
    </div>
  );
}
