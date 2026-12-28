import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame } from '../state/gameStore';
import { getAnimal } from '../data/animals';
import { CAMP_SCREENS, GUIDE, GUIDE_WAY, type GuideLook } from '../data/guideSteps';

interface View extends GuideLook { id: string; n: number; way: boolean }
interface Box { x: number; y: number; w: number; h: number }

const PAD = 9, GAP = 16, EDGE = 12;
const find = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; }) ?? null;

/** Which box to show now, if any. Reads the page, because some steps depend on what is on it. */
function lookNow(): View | null {
  const { save, screen, seeGuide } = useGame.getState();
  if (!save?.story.flags['guide:on']) return null;
  const flags = save.story.flags, animal = getAnimal(save.animalId).name;
  for (const [n, step] of GUIDE.entries()) {
    if (flags[`guide:${step.id}`]) continue;
    if (step.skip?.(save) || step.until?.(save)) { seeGuide(step.id, step.covers); return lookNow(); }
    if (step.screen === screen) {
      if (screen === 'battle' && !document.querySelector('.fight.ready.mine')) return null;
      const look = step.look(animal);
      return find(look.at) ? { ...look, id: step.id, n, way: false } : null;
    }
    const way = CAMP_SCREENS.includes(screen) && GUIDE_WAY[step.screen];
    return way && find(way.at) ? { ...way, id: `to-${step.screen}`, n, way: true } : null;
  }
  return null;
}

/** The tutorial for a new character: dims the screen, lights one thing, and says what it is for. */
export function Guide() {
  const on = useGame((s) => !!s.save?.story.flags['guide:on'] && s.screen !== 'title' && s.screen !== 'story');
  return on ? <Follow /> : null;
}

function Follow() {
  const seeGuide = useGame((s) => s.seeGuide), endGuide = useGame((s) => s.endGuide);
  const [view, setView] = useState<View | null>(null);
  const shade = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  const box = useRef<Box | null>(null), side = useRef('');

  useEffect(() => {
    let last = '';
    const check = () => { const v = lookNow(), key = v ? `${v.id}|${v.at}|${v.title}` : ''; if (key !== last) { last = key; setView(v); } };
    check();
    const timer = window.setInterval(check, 90), stop = useGame.subscribe(() => check());
    return () => { clearInterval(timer); stop(); };
  }, []);

  /** Puts the hole, the ring and the card where the target is; `k` is how far to move there. */
  const place = useCallback((v: View, k: number) => {
    const el = find(v.at), c = card.current;
    if (!el || !c || !shade.current || !ring.current) return;
    const W = window.innerWidth, H = window.innerHeight, r = el.getBoundingClientRect();
    const x0 = Math.max(4, r.left - PAD), y0 = Math.max(4, r.top - PAD), to: Box = { x: x0, y: y0, w: Math.min(W - 4, r.right + PAD) - x0, h: Math.min(H - 4, r.bottom + PAD) - y0 };
    const from = box.current ?? { x: to.x - 90, y: to.y - 90, w: to.w + 180, h: to.h + 180 };
    const b = box.current = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
    const l = b.x, t = b.y, R = b.x + b.w, B = b.y + b.h, px = (n: number) => `${n.toFixed(1)}px`;
    shade.current.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${px(l)} ${px(t)}, ${px(l)} ${px(B)}, ${px(R)} ${px(B)}, ${px(R)} ${px(t)}, ${px(l)} ${px(t)})`;
    Object.assign(ring.current.style, { transform: `translate(${px(l)}, ${px(t)})`, width: px(b.w), height: px(b.h) });

    // the card goes wherever there is room, and stays on that side until the next step
    const cw = c.offsetWidth, ch = c.offsetHeight, room = { below: H - (to.y + to.h) - ch, above: to.y - ch, right: W - (to.x + to.w) - cw, left: to.x - cw };
    if (!side.current) side.current = (['below', 'above', 'right', 'left'] as const).find((s) => room[s] >= GAP + EDGE) ?? 'over';
    const s = side.current, cx = l + b.w / 2, cy = t + b.h / 2, clamp = (n: number, max: number) => Math.min(Math.max(n, EDGE), Math.max(EDGE, max - EDGE));
    const left = s === 'right' ? R + GAP : s === 'left' ? l - GAP - cw : clamp(cx - cw / 2, W - cw), top = s === 'below' ? B + GAP : s === 'above' ? t - GAP - ch : s === 'over' ? H - ch - EDGE : clamp(cy - ch / 2, H - ch);
    c.style.transform = `translate(${px(left)}, ${px(top)})`;
    c.dataset.side = s;
    c.style.setProperty('--tip', px(s === 'below' || s === 'above' ? Math.min(Math.max(cx - left, 26), cw - 26) : Math.min(Math.max(cy - top, 26), ch - 26)));
  }, []);

  useLayoutEffect(() => {
    if (!view) { box.current = null; return; }
    side.current = '';
    const el = find(view.at), r = el?.getBoundingClientRect();
    if (el && r && (r.top < 0 || r.bottom > window.innerHeight)) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? 'start' : 'center' });
    place(view, box.current ? 0 : 0.0001);
    if (!view.act) next.current?.focus({ preventScroll: true });
    let id = 0, last = performance.now();
    const step = (now: number) => { place(view, 1 - Math.exp(-Math.min(60, now - last) / 85)); last = now; id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    // the screen can turn or change size, and then another side may have the room
    const again = () => { side.current = ''; };
    window.addEventListener('resize', again);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', again); };
  }, [view, place]);

  if (!view) return null;
  const step = GUIDE[view.n], last = view.n === GUIDE.length - 1;
  return (
    <div className={`guide ${view.act ? 'act' : 'block'}`} data-testid="guide" data-step={view.id}>
      <div className="guide-shade" ref={shade} />
      {!view.act && <div className="guide-hold" />}
      <div className="guide-ring" ref={ring} />
      <div className="guide-card" ref={card} role="dialog" aria-live="polite" aria-label={view.title}>
        <div className="guide-words" key={view.id + view.title}>
          <b>{view.title}</b>
          <p>{view.text}</p>
        </div>
        <div className="guide-foot">
          <button className="guide-skip" onClick={endGuide} data-testid="guide-skip">Skip tutorial</button>
          <span className="guide-bar" aria-hidden="true"><i style={{ width: `${((view.n + 0.5) / GUIDE.length) * 100}%` }} /></span>
          {view.act ? <span className="guide-do">Your turn</span> : <button ref={next} className="btn btn-primary btn-sm" onClick={() => seeGuide(step.id, step.covers)} data-testid="guide-next">{last ? 'Got it' : 'Next'}</button>}
        </div>
      </div>
    </div>
  );
}
