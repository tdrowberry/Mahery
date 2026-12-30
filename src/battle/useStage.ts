import { useEffect, useRef, useState, type RefObject } from 'react';
import { useGame, resolveEncounter } from '../state/gameStore';
import { useAudioSettings } from '../state/audioStore';
import { useBattleView } from '../state/battleView';
import { isBattleOver, type BattleState } from '../engine/combat';
import { Director, type NumberTone } from '../stage/director';
import { Stage } from '../stage/Stage';
import { sceneFor } from '../stage/scenes';

// Joins the three parts of a fight: the rules (game store), the stage (canvas) and the HUD
// (battleView). One loop: play the newest beat, let the HUD catch up, then either ask the rules
// for the next beat or hand over to the player.

const VERBS = { t: 0 };

/** Numbers and words that jump off a fighter. Plain elements, removed when their animation ends. */
function popNumber(layer: HTMLElement, x: number, y: number, text: string, tone: NumberTone, big = 1) {
  const el = document.createElement('div');
  el.className = `pop pop-${tone}`;
  el.textContent = text;
  const drift = (VERBS.t = (VERBS.t + 1) % 5) - 2;
  el.style.cssText = `left:${x}px;top:${y}px;--k:${big.toFixed(2)};--dx:${drift * 9}px`;
  el.addEventListener('animationend', () => el.remove());
  layer.appendChild(el);
  while (layer.childElementCount > 24) layer.firstElementChild!.remove();
}

export interface StageHandle { ready: boolean; flat: boolean; stage: RefObject<Stage | null> }

/** `tags` holds one element per fighter; the stage keeps each of them over its fighter. */
export function useStage(host: RefObject<HTMLDivElement>, pops: RefObject<HTMLDivElement>, tags: RefObject<Record<string, HTMLElement | null>>, insets: () => { top: number; bottom: number }): StageHandle {
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const box = host.current!, first = useGame.getState().battle!;
    const view = useBattleView.getState();
    view.set({ busy: true, callout: null });
    view.sync(first);
    let gone = false;
    let wake: (() => void) | null = null;
    const stopStore = useGame.subscribe((s, p) => { if (s.battle !== p.battle) { wake?.(); wake = null; } });
    const changed = () => new Promise<void>((r) => { wake = r; });

    let s: Stage | null = null, d: Director | null = null;
    const canvas = document.createElement('canvas');
    canvas.className = 'stage-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    box.appendChild(canvas);
    try { s = new Stage(canvas); } catch { canvas.remove(); setFlat(true); }

    const settings = useAudioSettings.getState();
    if (s) { s.speed = settings.battleSpeed; s.calm = settings.calmMotion; }
    const stopSettings = useAudioSettings.subscribe((v) => { if (s) { s.speed = v.battleSpeed; s.calm = v.calmMotion; } });

    const latest = () => useGame.getState().battle;
    const measure = () => { if (!s) return; s.insets = insets(); s.resize(); const b = latest(); if (b && d) d.placeAll(b, !useBattleView.getState().busy); };
    const watch = new ResizeObserver(measure);
    watch.observe(box);

    const follow = () => {
      if (!s || !tags.current) return;
      for (const [id, el] of Object.entries(tags.current)) {
        const f = s.fighters.get(id);
        if (!el || !f) continue;
        const [x, y] = s.project(f.x, f.y + f.lift);
        const tall = f.height, wide = Math.max(70, (f.sheet.front + f.sheet.back) * f.size * 0.8);
        el.style.transform = `translate(${(x - wide / 2).toFixed(1)}px, ${(y - tall).toFixed(1)}px)`;
        el.style.width = `${wide.toFixed(0)}px`;
        el.style.height = `${tall.toFixed(0)}px`;
      }
    };

    const loop = async () => {
      let b: BattleState | null = first;
      if (s) {
        const chapter = resolveEncounter(useGame.getState().roamingEncounter, first.encounterId).chapter;
        d = new Director(s, { number: (x, y, t, tone, big) => { if (pops.current) popNumber(pops.current, x, y, t, tone, big); } });
        try {
          await Promise.all([s.setScene(sceneFor(first.encounterId, chapter)), ...Object.values(first.units).map((u) => s!.addFighter(u.id, u.art, u.side))]);
        } catch (e) {
          if (gone) return;
          console.warn('Battle art failed to load; showing still pictures.', e);
          s.dispose(); canvas.remove(); s = null; d = null; setFlat(true);
        }
        if (gone) return;
        if (s && d) { s.onFrame = follow; measure(); d.placeAll(first); d.settle(first); }
      }
      setReady(true);
      if (d) await d.enter(first);
      let played = first.beat;
      while (!gone) {
        b = latest();
        if (!b) return;
        if (b.beat !== played) {
          played = b.beat;
          if (b.events.length) {
            useBattleView.getState().set({ busy: true });
            if (d) await d.play(b); else await new Promise((r) => setTimeout(r, 450 / useAudioSettings.getState().battleSpeed));
          }
          if (gone) return;
          d?.settle(b);
          useBattleView.getState().sync(b);
        }
        if (b !== latest()) continue;
        if (b.phase === 'enemyTurn') { useGame.getState().battleAdvance(); continue; }
        useBattleView.getState().set({ busy: false });
        const next = changed();
        if (b !== latest()) continue;
        await next;
        if (isBattleOver(b) && !latest()) return;
      }
    };
    stage.current = s;
    if (import.meta.env.DEV) (window as unknown as { __stage: Stage | null }).__stage = s;
    void loop();
    return () => { gone = true; wake?.(); stopStore(); stopSettings(); watch.disconnect(); s?.dispose(); canvas.remove(); stage.current = null; };
    // The screen is keyed per battle, so this runs once for each fight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ready, flat, stage };
}
