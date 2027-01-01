import { paintOf } from '../components/Paint';
import type { AnimStyle, IconId, StatusId } from '../data/types';
import type { BattleEvent } from '../engine/events';
import { statusLabel, type BattleState, type Unit } from '../engine/combat';
import { getEnemy } from '../data/enemies';
import { useBattleView } from '../state/battleView';
import { sfx } from '../lib/sfx';
import { Fighter, type Sign } from './fighter';
import { K, type RGB } from './particles';
import { ease, type Stage } from './Stage';

// Turns one beat of combat into a performance. The rules engine has already decided everything;
// this reads the list of events in order and works out who runs where, when the blow lands, and
// what each result looks like.
//
// The shape of an attack: a short coil, a dash that is over almost before you see it, the drawing
// with the furthest reach held for a moment as everything stops, then a loose recovery home. The
// speed is in the contrast between those parts.

const C = {
  gold: [1, 0.82, 0.38], fire: [1, 0.5, 0.18], white: [1, 0.97, 0.9], blood: [0.95, 0.16, 0.12], venom: [0.45, 0.95, 0.25],
  heal: [0.42, 1, 0.5], ice: [0.55, 0.8, 1], spirit: [0.3, 0.62, 1], violet: [0.66, 0.36, 1], rot: [0.56, 0.62, 0.22], silk: [0.86, 0.9, 1],
  shadow: [0.3, 0.24, 0.55], bond: [1, 0.72, 0.28],
} satisfies Record<string, RGB>;

export type NumberTone = 'hurt' | 'deal' | 'crit' | 'heal' | 'spirit' | 'shield' | 'poison' | 'bleed' | 'miss' | 'note' | 'bad' | 'stagger';
export interface Overlay { number: (x: number, y: number, text: string, tone: NumberTone, big?: number) => void }

type Act = Extract<BattleEvent, { t: 'act' }>;

/** The light each bonded animal's spirit gives off when Mahery calls on it. */
const SOUL: Record<string, RGB> = {
  bear: [1, 0.62, 0.26], moose: [0.62, 0.92, 0.5], boar: [1, 0.36, 0.24], wolf: [0.5, 0.74, 1], elk: [0.46, 1, 0.56], platypus: [0.3, 0.95, 0.8],
  mountainLion: [1, 0.76, 0.3], bobcat: [0.72, 0.54, 1], buffalo: [0.95, 0.56, 0.3], eagle: [1, 0.88, 0.55], falcon: [0.55, 0.85, 1],
};

const NEGATIVE: StatusId[] = ['poison', 'bleed', 'weaken', 'speedDown', 'stun', 'marked', 'rot'];

/** Which drawing set suits a move, and what flies off it. */
interface Style { clip: string; way: 'melee' | 'shot' | 'field' | 'cast'; color: RGB; mark: 'slash' | 'claws' | 'bite' | 'blunt' | 'venom' | 'web' | 'curse' | 'feather' | 'drain' }

function styleFor(f: Fighter, skill: Act['skill']): Style {
  const human = !!f.sheet.anims.claw;
  const part = skill.id.split('.').pop() ?? '';
  const icon: IconId = skill.icon, anim: AnimStyle = skill.anim;
  const clip = (h: string, b: string) => (human ? h : b);
  const color: RGB = f.side === 'player' ? C.gold : icon === 'venom' ? C.venom : icon === 'skull' ? C.violet : C.fire;
  if (skill.target === 'self' || skill.target === 'ally' || skill.target === 'allAllies') return { clip: clip('cast', 'idle'), way: 'cast', color, mark: 'blunt' };
  if (anim === 'aoe' || (skill.target === 'allEnemies' && anim !== 'charge')) return { clip: clip(icon === 'charge' ? 'sweep' : 'cast', 'special'), way: 'field', color, mark: icon === 'venom' ? 'venom' : icon === 'web' ? 'web' : icon === 'feather' ? 'feather' : icon === 'skull' ? 'curse' : 'blunt' };
  if (anim === 'cast') return { clip: clip('cast', 'primary'), way: 'shot', color, mark: icon === 'web' ? 'web' : icon === 'skull' ? 'curse' : 'venom' };
  if (icon === 'web') return { clip: clip('cast', 'primary'), way: 'shot', color: C.silk, mark: 'web' };
  if (icon === 'venom' && /spit/i.test(skill.name)) return { clip: clip('cast', 'primary'), way: 'shot', color: C.venom, mark: 'venom' };
  if (part === 'foulWound') return { clip: clip('claw', 'special'), way: 'melee', color: C.venom, mark: 'claws' };
  if (icon === 'venom') return { clip: clip('bite', 'primary'), way: 'melee', color: C.venom, mark: 'venom' };
  if (icon === 'drain') return { clip: clip('bite', 'primary'), way: 'melee', color: C.blood, mark: 'drain' };
  if (icon === 'feather') return { clip: clip('claw', 'special'), way: 'melee', color, mark: 'feather' };
  if (part === 'hamstring' || part === 'harry' || /\b(sweep|roll|tail|lash)/i.test(skill.name)) return { clip: clip('sweep', 'special'), way: 'melee', color, mark: 'slash' };
  if (icon === 'pounce' || icon === 'shadow' || part === 'rendingClaw' || part === 'weaken' || /claw|talon|rake|tear/i.test(skill.name)) return { clip: clip('claw', 'special'), way: 'melee', color, mark: 'claws' };
  if (icon === 'power' || anim === 'charge' || anim === 'diveStrike') return { clip: clip('headbutt', 'special'), way: 'melee', color, mark: 'blunt' };
  if (/bite|fang|peck|nip|snap/i.test(skill.name) || part === 'bite') return { clip: clip('bite', 'primary'), way: 'melee', color, mark: 'bite' };
  return { clip: clip('claw', 'primary'), way: 'melee', color, mark: human ? 'claws' : 'bite' };
}

export class Director {
  private calloutKey = 0;
  constructor(readonly s: Stage, readonly ui: Overlay) {}

  private view = useBattleView.getState;
  private f(id: string) { return this.s.fighters.get(id); }
  private pan(f: Fighter) { return (f.x / this.s.w) * 1.4 - 0.7; }

  private say(title: string, tone: 'party' | 'enemy' | 'boss' | 'bond', line?: string) {
    this.view().set({ callout: { key: ++this.calloutKey, title, line, tone } });
  }
  hush() { this.view().set({ callout: null }); }

  private pop(f: Fighter, text: string, tone: NumberTone, big = 1, dy = 0) {
    const [x, y] = this.s.project(f.cx + (Math.random() - 0.5) * f.height * 0.16, f.midY - f.height * (0.2 + dy));
    this.ui.number(x, y, text, tone, big);
  }

  /** Play one beat. `state` is where the fight stands once it is over. */
  async play(state: BattleState): Promise<void> {
    const ev = this.order(state.events);
    let i = 0;
    while (i < ev.length) {
      const e = ev[i];
      if (e.t === 'act') {
        let j = i + 1;
        while (j < ev.length && !['act', 'skip', 'phase'].includes(ev[j].t)) j++;
        // Poison and mending at the end of a turn come after the fighter is back home.
        const own = ev.slice(i + 1, j).filter((x) => x.t !== 'end'); let over = ev.slice(i + 1, j).filter((x) => x.t === 'end'); // the fight is only won once he is back in his place
        const mate = ev[j];
        if (e.bond && mate?.t === 'act' && mate.bond) {
          let k = j + 1;
          while (k < ev.length && !['act', 'skip', 'phase'].includes(ev[k].t)) k++;
          const rest = ev.slice(j + 1, k); over = [...over, ...rest.filter((x) => x.t === 'end')];
          await this.together(e, own, mate, rest.filter((x) => x.t !== 'end'), state);
          i = k;
        } else {
          await this.act(e, own, state);
          i = j;
        }
        for (const x of over) await this.outcome(x, state, null);
      } else { await this.outcome(e, state, null); i++; }
    }
    this.hush();
  }

  /** A leader's change of heart waits until whoever hit them has let go. */
  private order(ev: BattleEvent[]): BattleEvent[] {
    const out: BattleEvent[] = [], later: BattleEvent[] = [];
    let holding = false;
    for (const e of ev) {
      if (e.t === 'phase') holding = true;
      else if (e.t === 'act' || e.t === 'hit' || e.t === 'miss' || e.t === 'end') holding = false;
      if (e.t === 'end') { out.push(...later.splice(0)); }
      (holding ? later : out).push(e);
    }
    return [...out, ...later];
  }

  // ---------- actions ----------

  private async act(e: Act, results: BattleEvent[], state: BattleState) {
    const s = this.s;
    const f = this.f(e.unit);
    if (!f) return;
    const targets = e.targets.map((t) => this.f(t)).filter((t): t is Fighter => !!t);
    const st = styleFor(f, e.skill);
    this.silk = st.mark === 'web';
    this.say(e.skill.name, e.bond ? 'bond' : f.side === 'player' ? 'party' : 'enemy');
    f.setMood('idle');
    // Tail: whatever happens after the last thing this move caused (poison ticking and so on).
    let cut = results.length;
    while (cut > 0 && ['tick', 'status', 'heal', 'down', 'phase', 'summon', 'end'].includes(results[cut - 1].t) && results.slice(0, cut).some((r, k) => r.t === 'tick' && r.unit === e.unit && k >= cut - 1 - 3 && (r as { status: StatusId }).status !== 'resolve')) cut--;
    const during = results.slice(0, cut), after = results.slice(cut);
    const soul = this.callSpirit(f, e.skill.id);
    if (soul?.spirit) st.color = soul.spirit as RGB;
    if (e.windup) await this.windup(f, during, state);
    else if (e.skill.anim === 'dive') await this.leap(f, during, state, soul);
    else if (e.skill.anim === 'diveStrike') await this.dive(f, targets[0], during, state);
    else if (st.way === 'cast') await this.cast(f, targets, e, st, during, state, soul);
    else if (st.way === 'shot') await this.shot(f, targets[0], e, st, during, state);
    else if (st.way === 'field') await this.field(f, targets, st, during, state, soul);
    else await this.melee(f, targets, e, st, during, state, soul);
    if (soul) s.ghosts.delete(soul);
    for (const r of after) await this.outcome(r, state, null);
  }

  /** the last move was thrown silk, so what it leaves behind is a web */
  private silk = false;

  // ---------- the spirit of the bond ----------

  /** Mahery's signature move calls up the animal he is bonded to, as light. */
  private callSpirit(f: Fighter, skillId: string): Fighter | null {
    const mate = this.f('companion');
    if (f.id !== 'mahery' || !skillId.endsWith('.unique') || !mate?.body) return null;
    const g = new Fighter('spirit', mate.art, 'player');
    g.body = mate.body; g.face = f.face; g.alpha = 0;
    g.spirit = SOUL[mate.art] ?? C.bond;
    g.size = mate.size * Math.min(1.55, Math.max(1.12, (f.height * 1.15) / mate.height));
    g.x = f.x - f.face * f.height * 0.1; g.y = f.y - 2;
    this.s.ghosts.add(g);
    return g;
  }
  private spiritRises(g: Fighter, f: Fighter, ms: number) {
    const s = this.s, x0 = g.x, x1 = f.x - f.face * f.height * 0.3;
    s.dimTo = 0.5;
    sfx.roar(this.pan(f));
    s.fx.rise(f.x, f.y, f.height * 1.1, g.spirit as RGB, 18);
    void g.clip(g.sheet.anims.special ? 'special' : 'primary', [[1, ms * 0.8]]);
    return s.tween(ms, (k) => { g.alpha = 0.85 * k; g.x = x0 + (x1 - x0) * k; g.lift = -f.height * 0.16 * k; });
  }
  /** It runs on through whatever is in front of it, and is gone. */
  private spiritCharges(g: Fighter, toX: number, toY: number, ms = 330) {
    const s = this.s, x0 = g.x, y0 = g.y, l0 = g.lift, a = g.anim('special');
    g.front = true; g.trailOn = true; g.leanTo = Math.sign(toX - x0) * 0.14;
    if (g.runs) g.startRun(); else void g.clip('special', [[2, ms * 0.25], [Math.max(3, a.hit), ms * 0.25], [Math.min(5, a.hit + 1), ms * 0.5]]);
    return s.tween(ms, (k) => {
      g.x = x0 + (toX - x0) * k; g.y = y0 + (toY - y0) * k; g.lift = l0 * (1 - k) - Math.sin(k * Math.PI) * g.height * 0.1; g.alpha = 0.85 * (1 - Math.max(0, (k - 0.6) / 0.4));
      if (Math.random() < 0.5) s.fx.p.add({ x: g.x, y: g.midY + (Math.random() - 0.5) * g.height * 0.6, vx: (Math.random() - 0.5) * 80, vy: -60 * Math.random(), size: s.fx.u * 0.8, kind: K.glow, life: 0.6, color: g.spirit as RGB });
    }, ease.linear).then(() => { s.dimTo = 0; s.ghosts.delete(g); });
  }

  /** Split what a move did into its separate blows, so three strikes land as three strikes. */
  private blows(results: BattleEvent[]): BattleEvent[][] {
    const out: BattleEvent[][] = [];
    let redirect: BattleEvent[] = [];
    for (const r of results) {
      if (r.t === 'redirect') { redirect.push(r); continue; }
      if (r.t === 'hit' || r.t === 'miss') { out.push([...redirect, r]); redirect = []; } else if (out.length) out[out.length - 1].push(r);
      else out.push([r]);
    }
    if (redirect.length) out.push(redirect);
    return out;
  }

  private async melee(f: Fighter, targets: Fighter[], e: Act, st: Style, results: BattleEvent[], state: BattleState, soul: Fighter | null) {
    const s = this.s, fx = s.fx;
    const heavy = !!soul || !!e.heavy || !!e.bond || (e.skill.icon === 'power' && f.side === 'player');
    const struck = results.find((r) => r.t === 'hit' || r.t === 'miss') as { unit: string } | undefined;
    const all = targets.length > 1;
    const mark = (struck && !all && this.f(struck.unit)) || targets[0];
    if (!mark) return;
    const dir = Math.sign(mark.homeX - f.homeX) || f.face;
    f.face = dir > 0 ? 1 : -1;
    const a = f.anim(st.clip), hit = Math.max(2, a.hit);
    // Someone stepping in front gets there first.
    const step = results.find((r) => r.t === 'redirect') as { from: string; to: string } | undefined;
    const reach = a.front * f.size * 0.92 + mark.sheet.front * mark.size * 0.12;
    const gx = all ? s.w * (dir > 0 ? 0.56 : 0.44) : mark.homeX - dir * Math.max(reach, f.height * 0.3), gy = all ? mark.homeY : mark.homeY + 3;

    // coil
    f.leanTo = -dir * 0.09;
    if (heavy) { fx.gather(f.x, f.midY, st.color, 0.26, 14, 18); f.glowTo = [...st.color, 0.9]; }
    const coil = soul ? 430 : heavy ? 330 : 210;
    if (soul) void this.spiritRises(soul, f, coil * 0.85);
    void f.clip(st.clip, [[0, coil * 0.5], [1, coil * 0.5]]);
    await s.wait(coil);
    // dash
    const x0 = f.x, y0 = f.y, far = Math.abs(gx - x0) > f.height * 0.25;
    f.leanTo = dir * 0.17; f.trailOn = true; f.front = true;
    if (!all) this.aside(f, mark);
    sfx.whoosh(this.pan(f), heavy ? 1.3 : 1);
    if (far) fx.dust(x0, y0, dir, heavy ? 10 : 6);
    if (step) void this.stepIn(step, dir);
    // two running strides, reaching and gathering, and then the blow
    const butt = f.sheet.anims.headbutt?.at, strides = far && butt !== undefined && !soul, foot = far && f.runs, run = foot ? f.runMs(gx - x0) : strides ? 290 : far ? 190 : 100, last = f.anim(st.clip).at + (hit > 2 ? 2 : Math.max(0, hit - 1));
    if (foot) { f.startRun(); f.leanTo = dir * 0.04; f.trailOn = false; await s.tween(run, (k) => { f.x = x0 + (gx - x0) * k; f.y = y0 + (gy - y0) * k; }, ease.linear); void f.run([{ to: last, ms: 60 }]); await s.wait(heavy ? 90 : 60); }
    else {
    void f.run(strides ? [{ to: butt + 2, ms: 85 }, { to: butt + 1, ms: 75 }, { to: last, ms: 100 }] : [{ to: last, ms: run * 0.8 }]);
    await s.tween(run, (k) => { f.x = x0 + (gx - x0) * k; f.y = y0 + (gy - y0) * k; f.lift = -Math.abs(Math.sin(k * Math.PI * (strides && !heavy ? 2 : 1))) * f.height * (heavy ? 0.16 : 0.055); }, strides ? ease.linear : ease.in);
    }
    f.lift = 0; f.trailOn = false;
    // blow by blow, from closer
    const blows = this.blows(results);
    if (soul) void this.spiritCharges(soul, mark.homeX + dir * mark.height * 0.75, mark.homeY + 5);
    if (soul) await s.wait(95);
    if (blows.length === 0) await f.clip(st.clip, [[hit, 60]]);
    for (let b = 0; b < blows.length; b++) {
      if (b === 0 || !all) {
        // a flurry alternates: claw, kick, claw
        const other = f.sheet.anims.sweep && b % 2 === 1 ? 'sweep' : st.clip, at = Math.max(2, f.anim(other).hit);
        if (b > 0) { void f.clip(other, [[at - 1, 70]]); await s.wait(72); sfx.whoosh(this.pan(f), 0.7); }
        await f.clip(other, [[at, b > 0 ? 45 : 55]]);
        f.lean = dir * 0.2; f.leanTo = dir * 0.05;
        if (st.mark !== 'bite' && st.mark !== 'venom' && st.mark !== 'drain') fx.swipe(f.x + dir * f.height * 0.3, f.midY - f.height * 0.02, dir, f.height * (heavy ? 0.5 : 0.4), st.color, b % 2 ? -1.1 : 0);
      }
      await this.land(blows[b], f, dir, st, heavy, state);
      if (b < blows.length - 1) await s.wait(all ? 60 : 40);
    }
    // recover
    void f.clip(st.clip, [[Math.min(5, hit + 1), 110], [5, 110]]);
    await s.wait(heavy ? 330 : 240);
    f.leanTo = -dir * 0.05; f.glowTo = [...st.color, 0];
    const x1 = f.x, y1 = f.y;
    const beast = far && f.fourLegged, home = far && f.runs; // he turns and runs home
    if (home) { f.face *= -1; f.leanTo = 0; f.startRun(); } else if (beast) { f.face *= -1; f.trailOn = true; f.leanTo = 0; void f.clip(st.clip, [[2, 60], [1, 85], [2, 85], [Math.max(2, hit - 1), 60]]); } else void f.rest(); // an animal turns and runs home
    await s.tween(home ? f.runMs(x1 - f.homeX) * 0.9 : far ? 310 : 140, (k) => { f.x = x1 + (f.homeX - x1) * k; f.y = y1 + (f.homeY - y1) * k; f.lift = far && !home ? -Math.sin(k * Math.PI) * f.height * 0.1 : 0; }, home ? ease.linear : ease.inOut);
    if (home) { f.face *= -1; void f.rest(); } else if (beast) { f.face *= -1; f.trailOn = false; void f.rest(); }
    f.front = false; this.aside(); f.leanTo = 0; f.lift = 0; f.squashV -= 1.1; sfx.step(this.pan(f));
    if (far) fx.dust(f.x, f.y, -dir, 3);
    await s.wait(90);
  }

  /** Bond Strike: the light drops, they move as one, and cross through the target from both sides. */
  private async together(a: Act, aDid: BattleEvent[], b: Act, bDid: BattleEvent[], state: BattleState) {
    const s = this.s, fx = s.fx, one = this.f(a.unit), two = this.f(b.unit), t = this.f(a.targets[0]);
    if (!one || !two || !t) return;
    this.say(a.skill.name, 'bond');
    s.desatTo = 0.12; s.dimTo = 0.6;
    sfx.bond();
    for (const f of [one, two]) { f.glowTo = [...C.bond, 1]; fx.gather(f.x, f.midY, C.bond, 0.7, 20, 34); f.leanTo = -0.1; }
    const lead = one.sheet.anims.claw ? 'claw' : 'special', wing = two.sheet.anims.claw ? 'claw' : 'special';
    void one.clip(lead, [[1, 260], [1, 400]]);
    void two.clip(wing, [[1, 260], [1, 400]]);
    await s.wait(640);
    fx.shock((one.x + two.x) / 2, one.y, C.bond, 0.9);
    sfx.whoosh(0, 1.6);
    this.aside(one, two, t);
    for (const f of [one, two]) { f.glowTo = [...C.bond, 0.45]; f.front = true; f.trailOn = true; f.leanTo = 0.2; fx.dust(f.x, f.y, 1, 9); }
    // side by side at a run, and into the blow with the last step
    const both = one.runs && two.runs;
    if (both) { for (const f of [one, two]) { f.startRun(); f.leanTo = 0.04; f.trailOn = false; } } else { void one.clip(lead, [[2, 150]]); void two.clip(wing, [[2, 150]]); }
    const from = [one, two].map((f) => [f.x, f.y]);
    const reach = t.height * 0.34 + one.height * 0.12;
    await s.tween(both ? one.runMs(t.homeX - reach - one.x) : 190, (k) => {
      one.x = from[0][0] + (t.homeX - reach - from[0][0]) * k; one.y = from[0][1] + (t.homeY + 4 - from[0][1]) * k; one.lift = both ? 0 : -Math.sin(k * Math.PI) * one.height * 0.12;
      two.x = from[1][0] + (t.homeX - reach * 0.5 - from[1][0]) * k; two.y = from[1][1] + (t.homeY - 3 - from[1][1]) * k; two.lift = both ? 0 : -Math.sin(k * Math.PI) * two.height * 0.6;
    }, both ? ease.linear : ease.in);
    if (both) { void one.clip(lead, [[2, 60]]); void two.clip(wing, [[2, 60]]); await s.wait(60); }
    one.lift = two.lift = 0;
    void one.clip(lead, [[Math.max(3, one.anim(lead).hit), 40]]);
    await this.land(aDid, one, 1, { clip: '', way: 'melee', color: C.bond, mark: 'claws' }, true, state);
    await s.wait(70);
    // the companion goes straight through, and turns as he springs back
    void two.clip(wing, [[Math.max(3, two.anim(wing).hit), 40]]);
    void one.clip(lead, [[Math.max(3, one.anim(lead).hit), 170], [Math.min(5, one.anim(lead).hit + 1), 130], [5, 190]]);
    const x0 = two.x, far = Math.min(s.w * 0.95, t.homeX + t.height * 0.55);
    void s.tween(150, (k) => { two.x = x0 + (far - x0) * k; }, ease.out);
    const next = bDid.find((e) => e.t === 'hit') as { unit: string } | undefined, second = next && this.f(next.unit);
    this.aside(one, two, t, ...(second ? [second] : []));
    await s.wait(150);
    await this.land(bDid, two, 1, { clip: '', way: 'melee', color: C.bond, mark: 'slash' }, true, state);
    fx.shock(t.x, t.y, C.bond, 1.5); fx.embers(t.x, t.y, t.height, 26, C.bond);
    s.flashScreen([1, 0.9, 0.65], 0.3);
    await s.wait(380);
    s.desatTo = 0; s.dimTo = 0;
    for (const f of [one, two]) { f.trailOn = false; f.leanTo = 0; f.glowTo = [...C.bond, 0]; void f.rest(); }
    const back = [one, two].map((f) => [f.x, f.y]);
    two.face = -1;
    if (both) { one.face = -1; one.startRun(); }
    if (two.runs) two.startRun(); else if (two.fourLegged) void two.clip(wing, [[2, 60], [1, 90], [2, 90]]);
    await s.tween(two.runs ? 480 : 330, (k) => [one, two].forEach((f, i) => { f.x = back[i][0] + (f.homeX - back[i][0]) * k; f.y = back[i][1] + (f.homeY - back[i][1]) * k; f.lift = -Math.sin(k * Math.PI) * f.height * (both ? 0 : i ? 0.45 : 0.1); }), both ? ease.linear : ease.inOut);
    this.aside();
    if (both) void one.rest();
    void two.rest();
    for (const f of [one, two]) { f.front = false; f.lift = 0; f.face = 1; f.squashV -= 1.4; fx.dust(f.x, f.y, 1, 3); }
    await s.wait(120);
  }

  /** While two of them are at it, the rest stand back in the shade. */
  private aside(...busy: Fighter[]) {
    for (const f of this.s.fighters.values()) f.asideTo = busy.length && !busy.includes(f) ? 1 : 0;
  }

  private async stepIn(r: { from: string; to: string }, dir: number) {
    const from = this.f(r.from), to = this.f(r.to), s = this.s;
    if (!from || !to) return;
    const x0 = to.x, y0 = to.y, gx = from.homeX - dir * from.height * 0.22, gy = from.homeY + 4;
    to.trailOn = true;
    await s.tween(120, (k) => { to.x = x0 + (gx - x0) * k; to.y = y0 + (gy - y0) * k; }, ease.out);
    to.trailOn = false;
    await s.wait(620);
    await s.tween(240, (k) => { to.x = gx + (to.homeX - gx) * k; to.y = gy + (to.homeY - gy) * k; });
  }

  /** The moment of contact and everything that comes of it. */
  private async land(events: BattleEvent[], from: Fighter, dir: number, st: Style, heavy: boolean, state: BattleState) {
    const s = this.s, fx = s.fx;
    for (const e of events) {
      if (e.t === 'hit') {
        const t = this.f(e.unit);
        if (!t) continue;
        const max = state.units[e.unit].maxHealth;
        const power = Math.min(1.7, 0.75 + (e.amount + e.absorbed) / max * 2.2 + (e.crit ? 0.35 : 0) + (heavy ? 0.4 : 0));
        const x = t.cx - dir * t.height * 0.1, y = t.midY - t.height * 0.02, pan = this.pan(t);
        const blocked = e.absorbed > 0 && e.amount < e.absorbed;
        t.health(e.health, max);
        // his shield takes it: he braces behind it
        if (blocked && t.mood === 'idle' && t.sheet.anims.guard) { const at = t.sheet.anims.guard.at; void t.run([{ to: at, ms: 50 }, { to: at, ms: 330 }, { to: t.stand, ms: 200 }]); }
        // the stop
        t.flash = [1, 0.95, 0.84, 0.3];
        from.flash = [1, 0.96, 0.85, 0.12];
        t.hitFrom(dir, blocked ? power * 0.4 : power);
        if (t.mood !== 'staggered' && t.mood !== 'charging' && !blocked) { const at = t.anim('death').at; void t.run([{ to: at + 1, ms: 45 }, { to: at + 1, ms: 150 }, { to: t.stand, ms: 170 }]); }
        if (e.absorbed > 0) { fx.ward(t.x, t.y, t.height, C.ice); sfx.block(pan); }
        if (st.mark === 'claws') { fx.claws(x, y, dir, st.color, power); sfx.claw(pan); }
        else if (st.mark === 'slash') fx.slash(x, y + t.height * 0.12, dir, st.color, power * 1.1, 0.25);
        else if (st.mark === 'bite') fx.jaws(x, y, st.color, power);
        else if (st.mark === 'venom') { if (st.way === 'melee') fx.jaws(x, y, C.venom, power); fx.splash(x, y, C.venom, 14); sfx.venom(pan); }
        else if (st.mark === 'web') fx.web(t.x, t.midY, t.height * 0.34);
        else if (st.mark === 'curse') fx.sink(t.x, t.y, t.height, C.violet);
        else if (st.mark === 'feather') { fx.feathers(x, y, [0.1, 0.1, 0.16], 7); fx.slash(x, y, dir, C.violet, power * 0.9, (Math.random() - 0.5) * 1.6); }
        else if (st.mark === 'drain') { fx.jaws(x, y, C.blood, power); this.siphon(t, from); }
        if (!blocked) fx.impact(x, y, dir, e.crit ? C.white : st.color, power);
        if (e.amount > 0 && st.mark !== 'web' && st.mark !== 'curse') { fx.blood(x, y, dir, Math.round(5 + power * 6)); if (power > 1) fx.stain(t.x + dir * t.height * 0.16, t.y); }
        sfx.hit(pan, Math.min(1.25, power * (blocked ? 0.5 : 0.85)));
        if (e.crit) { sfx.crit(pan); s.flashScreen([1, 0.95, 0.8], 0.22); }
        if (heavy || e.crit) fx.ringOut(x, y, st.color, power);
        if (heavy) { sfx.heavy(pan); fx.crack(t.x, t.y, 0.8); fx.debris(t.x, t.y, s.look.dark.map((v) => v * 3 + 0.12) as unknown as RGB, 12); fx.dust(t.x, t.y, 0, 9); }
        if (e.health <= 0) { s.slowmo(0.3, 380); }
        s.freeze(blocked ? 40 : 34 + power * 34 + (e.crit || heavy ? 60 : 0));
        this.view().patch(e.unit, { health: e.health, guard: e.guard });
        if (e.amount > 0) this.pop(t, String(e.amount), e.crit ? 'crit' : t.side === 'player' ? 'hurt' : 'deal', 0.85 + Math.min(0.75, (e.amount / max) * 2.6));
        if (e.absorbed > 0) this.pop(t, e.amount > 0 ? `${e.absorbed} blocked` : 'Blocked', 'shield', 0.75, 0.2);
        if (e.seen) this.pop(t, 'Seen it', 'note', 0.62, 0.36);
        await s.wait(16);
      } else if (e.t === 'miss') {
        const t = this.f(e.unit);
        if (!t) continue;
        sfx.miss(this.pan(t));
        this.pop(t, e.blur ? 'Shadow' : 'Dodged', 'miss', 0.9);
        t.trailOn = true;
        if (e.blur) { fx.feathers(t.x, t.midY, [0.08, 0.08, 0.13], 14); fx.p.add({ x: t.x, y: t.midY, size: t.height * 0.4, kind: K.smoke, life: 0.6, color: C.shadow, add: false, alpha: 0.7, grow: 60 }); }
        // a dodge has to be seen: a hop back out of reach, a beat there, and in again
        t.leanTo = dir * 0.2;
        void s.tween(430, (k) => { const out = k < 0.3 ? ease.out(k / 0.3) : k < 0.55 ? 1 : 1 - ease.inOut((k - 0.55) / 0.45); t.push = dir * out * t.height * 0.4; t.lift = k < 0.3 ? -Math.sin((k / 0.3) * Math.PI) * t.height * 0.07 : 0; if (k > 0.55) t.leanTo = 0; }, ease.linear).then(() => { t.trailOn = false; t.lift = 0; t.leanTo = 0; });
        await s.wait(40);
      } else await this.outcome(e, state, from);
    }
  }

  private siphon(t: Fighter, to: Fighter) {
    const { s } = this, n = 14;
    for (let i = 0; i < n; i++) {
      const life = 0.45 + Math.random() * 0.3, x = t.x + (Math.random() - 0.5) * t.height * 0.3, y = t.midY + (Math.random() - 0.5) * t.height * 0.3;
      s.particles.add({ x, y, vx: (to.x - x) / life, vy: (to.midY - y) / life, size: s.fx.u * 0.7, stretch: 2.6, kind: K.spark, life, color: C.blood, align: true, delay: i * 0.018 });
    }
  }

  private async shot(f: Fighter, t: Fighter | undefined, e: Act, st: Style, results: BattleEvent[], state: BattleState) {
    if (!t) return;
    const s = this.s, fx = s.fx;
    const struck = results.find((r) => r.t === 'hit' || r.t === 'miss') as { unit: string } | undefined;
    const mark = (struck && this.f(struck.unit)) || t;
    const dir = Math.sign(mark.homeX - f.homeX) || f.face, a = f.anim(st.clip);
    const hx = f.x + dir * a.front * f.size * 0.62, hy = f.y - f.height * 0.7;
    const color = st.mark === 'web' ? C.silk : st.mark === 'curse' ? C.violet : st.color;
    f.leanTo = -dir * 0.06;
    fx.gather(hx, hy, color, 0.42, 9, 22);
    f.glowTo = [...color, 0.45];
    void f.clip(st.clip, [[1, 170], [2, 170]]);
    await s.wait(400);
    f.leanTo = dir * 0.12;
    void f.clip(st.clip, [[Math.max(3, a.hit), 70]]);
    sfx.shoot(this.pan(f));
    fx.p.add({ x: hx, y: hy, size: fx.u * 6, grow: fx.u * 18, kind: K.burst, life: 0.2, color });
    await s.wait(40);
    // the bolt, with its light streaming out behind
    const tx = mark.cx - dir * mark.height * 0.08, ty = mark.midY, ang = Math.atan2(ty - hy, tx - hx);
    let lx = hx, ly = hy;
    await s.tween(190, (k) => {
      const x = hx + (tx - hx) * k, y = hy + (ty - hy) * k - Math.sin(k * Math.PI) * f.height * 0.05;
      const d = Math.hypot(x - lx, y - ly);
      if (d > fx.u * 0.6) {
        fx.p.add({ x: (x + lx) / 2, y: (y + ly) / 2, size: fx.u * 1.5, stretch: Math.max(1.5, d / fx.u / 1.1), rot: ang, kind: K.beam, life: 0.26, color, grow: -fx.u * 3 });
        fx.p.add({ x, y, size: fx.u * 3, kind: K.glow, life: 0.1, color });
        fx.p.add({ x, y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90, size: fx.u * 0.5, kind: K.glow, life: 0.4, color });
        lx = x; ly = y;
      }
    }, ease.in);
    for (const b of this.blows(results)) { await this.land(b, f, dir, { ...st, color }, !!e.heavy, state); await s.wait(60); }
    f.leanTo = 0; f.glowTo = [...color, 0];
    void f.clip(st.clip, [[5, 160]]).then(() => f.rest());
    await s.wait(300);
  }

  /** Something that hits the whole of the other side. */
  private async field(f: Fighter, targets: Fighter[], st: Style, results: BattleEvent[], state: BattleState, soul: Fighter | null) {
    const s = this.s, fx = s.fx, a = f.anim(st.clip);
    const dir = Math.sign((targets[0]?.homeX ?? s.w / 2) - f.homeX) || f.face;
    const cx = targets.reduce((n, t) => n + t.homeX, 0) / Math.max(1, targets.length), cy = Math.max(...targets.map((t) => t.homeY));
    const color = st.mark === 'venom' ? C.venom : st.mark === 'web' ? C.silk : st.mark === 'curse' ? C.violet : st.mark === 'feather' ? C.violet : st.color;
    f.leanTo = -dir * 0.08; f.glowTo = [...color, 0.7];
    fx.gather(f.x, f.midY, color, 0.45, 18, 30);
    void f.clip(st.clip, [[1, 220], [2, 220]]);
    if (soul) void this.spiritRises(soul, f, 400);
    if (st.mark === 'blunt') sfx.charge(); else sfx.curse();
    await s.wait(440);
    if (st.mark === 'blunt') {
      const x0 = f.x, y0 = f.y, gx = f.homeX + (cx - f.homeX) * 0.6;
      f.trailOn = true;
      sfx.whoosh(this.pan(f), 1.3);
      await s.tween(230, (k) => { f.x = x0 + (gx - x0) * k; f.y = y0 + (cy - y0) * k; f.lift = -Math.sin(Math.min(1, k * 1.02) * Math.PI) * f.height * 0.62; }, ease.linear);
      f.trailOn = false; f.lift = 0; f.squashV -= 4;
      if (soul) void this.spiritCharges(soul, s.w * 1.05, cy + 5, 520);
      void f.clip(st.clip, [[Math.max(3, a.hit), 40]]);
      sfx.heavy(this.pan(f));
      fx.shock(f.x, f.y, color, 1.2); fx.crack(f.x, f.y, 1.25); fx.debris(f.x, f.y, s.look.dark.map((v) => v * 3 + 0.14) as unknown as RGB, 22); fx.dust(f.x, f.y, 1, 9); fx.dust(f.x, f.y, -1, 9);
      s.freeze(80);
    } else {
      f.leanTo = dir * 0.1;
      void f.clip(st.clip, [[Math.max(3, a.hit), 90]]);
      sfx.shoot(this.pan(f));
      const n = st.mark === 'web' ? 0 : 26;
      for (let i = 0; i < n; i++) {
        const life = 0.26 + Math.random() * 0.22, y = f.midY + (Math.random() - 0.5) * f.height * 0.5, tx = cx + (Math.random() - 0.5) * s.w * 0.24, ty = cy - f.height * Math.random() * 0.9;
        fx.p.add({ x: f.x + dir * f.height * 0.2, y, vx: (tx - f.x) / life, vy: (ty - y) / life, size: fx.u * (st.mark === 'feather' ? 1.8 : 1.1), stretch: st.mark === 'feather' ? 1.8 : 5, kind: st.mark === 'feather' ? K.feather : K.spark, life, color: st.mark === 'feather' ? [0.12, 0.1, 0.2] : color, align: true, delay: Math.random() * 0.1, add: st.mark !== 'feather' });
      }
      if (st.mark === 'web') fx.net(f.x + dir * f.height * 0.3, f.midY - f.height * 0.1, cx, cy - f.height * 0.5, f.height * 0.85, 0.32);
      await s.wait(st.mark === 'web' ? 310 : 250);
    }
    for (const b of this.blows(results)) { await this.land(b, f, dir, { ...st, color, mark: st.mark === 'blunt' ? 'slash' : st.mark }, false, state); await s.wait(75); }
    f.leanTo = 0; f.glowTo = [...color, 0];
    void f.clip(st.clip, [[5, 150]]).then(() => f.rest());
    await s.wait(170);
    if (Math.abs(f.x - f.homeX) > 4) {
      const x1 = f.x, y1 = f.y;
      await s.tween(270, (k) => { f.x = x1 + (f.homeX - x1) * k; f.y = y1 + (f.homeY - y1) * k; f.lift = -Math.sin(k * Math.PI) * f.height * 0.14; });
      f.lift = 0; f.squashV -= 1.2;
    }
    await s.wait(120);
  }

  private async cast(f: Fighter, targets: Fighter[], e: Act, st: Style, results: BattleEvent[], state: BattleState, soul: Fighter | null) {
    const s = this.s, fx = s.fx, icon = e.skill.icon;
    let color: RGB = icon === 'heal' || icon === 'blessing' || icon === 'rally' ? C.heal : icon === 'shield' || icon === 'guardAlly' || icon === 'resolve' ? C.ice : icon === 'wind' ? C.spirit : icon === 'feather' ? C.shadow : icon === 'summon' || icon === 'skull' ? C.violet : icon === 'roar' ? C.fire : C.gold;
    const human = st.clip !== 'idle';
    if (soul?.spirit) color = soul.spirit as RGB;
    f.glowTo = [...color, 0.75];
    fx.gather(f.x, f.midY, color, 0.32, 12, 18);
    // a roar is roared and a guard is taken up; everything else is thrown from the hands
    const A = f.sheet.anims, stance = icon === 'roar' ? A.win : icon === 'shield' || icon === 'guardAlly' || icon === 'resolve' ? A.guard : undefined;
    if (stance) { void f.run([{ to: stance.at, ms: 170 }, { to: stance.at, ms: 420 }]); if (icon === 'roar') f.leanV -= f.face * 0.8; }
    else if (human) void f.clip(st.clip, [[1, 130], [2, 130], [3, 120]]);
    else { f.squashV += 1.6; f.leanV += f.face * -1; }
    if (icon === 'roar' || icon === 'summon') { sfx.roar(this.pan(f)); }
    await s.wait(330);
    if (soul) {
      // it stands over him for a breath, then settles into him
      await this.spiritRises(soul, f, 300);
      await s.wait(260);
      const x0 = soul.x, l0 = soul.lift, z = soul.size;
      await s.tween(190, (k) => { soul.x = x0 + (f.x - x0) * k; soul.lift = l0 * (1 - k); soul.size = z * (1 - 0.3 * k); soul.alpha = 0.85 * (1 - k * 0.8); }, ease.in);
      s.ghosts.delete(soul); s.dimTo = 0; f.flash = [...(soul.spirit as RGB), 0.8]; fx.shock(f.x, f.y, soul.spirit as RGB, 0.7);
    }
    if (!human) f.squashV -= 2.4;
    if (icon === 'roar') { fx.shock(f.x, f.midY, color, 0.8, true); }
    for (const t of targets) if (t !== f) this.beam(f, t, color);
    if (targets.some((t) => t !== f)) await s.wait(140);
    const kinds = new Set(results.map((r) => r.t));
    if (!kinds.has('heal') && !kinds.has('shield')) for (const t of targets) fx.rise(t.x, t.y, t.height, color, 20);
    if (!kinds.has('heal') && !kinds.has('shield') && icon !== 'roar') sfx.buff();
    for (const r of results) await this.outcome(r, state, f);
    await s.wait(260);
    f.glowTo = [...color, 0];
    if (stance) void f.rest(); else if (human) void f.clip(st.clip, [[5, 150]]).then(() => f.rest());
    await s.wait(170);
  }
  private beam(f: Fighter, t: Fighter, color: RGB) {
    const { s } = this;
    for (let i = 0; i < 16; i++) {
      const life = 0.24 + Math.random() * 0.16, x = f.x, y = f.midY + (Math.random() - 0.5) * f.height * 0.3;
      s.particles.add({ x, y, vx: (t.x - x) / life, vy: (t.midY - y) / life, size: s.fx.u * 0.7, stretch: 4, kind: K.spark, life, color, align: true, delay: i * 0.008 });
    }
  }

  private async windup(f: Fighter, results: BattleEvent[], state: BattleState) {
    const s = this.s, fx = s.fx;
    sfx.charge(); sfx.roar(this.pan(f));
    f.setMood('charging');
    f.leanTo = -f.face * 0.1;
    f.glowTo = [...C.fire, 1];
    fx.gather(f.x, f.midY, C.fire, 0.8, 22, 44);
    fx.dust(f.x, f.y, 1, 5); fx.dust(f.x, f.y, -1, 5);
    for (const r of results) await this.outcome(r, state, f);
    await s.wait(760);
    fx.shock(f.x, f.y, C.fire, 0.6);
    this.pop(f, 'Winding up', 'bad', 0.85);
    await s.wait(260);
  }

  private async leap(f: Fighter, results: BattleEvent[], state: BattleState, soul: Fighter | null) {
    const s = this.s, fx = s.fx;
    if (soul) { await this.spiritRises(soul, f, 380); }
    void f.clip(f.sheet.anims.headbutt ? 'headbutt' : 'special', [[1, 200]]);
    f.squashV -= 3;
    await s.wait(230);
    fx.dust(f.x, f.y, 1, 9); fx.dust(f.x, f.y, -1, 9); fx.feathers(f.x, f.midY, [0.75, 0.7, 0.6], 12);
    sfx.whoosh(0, 1.5);
    f.trailOn = true;
    const l0 = soul?.lift ?? 0;
    await s.tween(300, (k) => { f.lift = -k * s.h; if (soul) soul.lift = l0 - k * s.h; }, ease.in);
    f.trailOn = false; f.hidden = true;
    if (soul) { s.ghosts.delete(soul); s.dimTo = 0; }
    for (const r of results) await this.outcome(r, state, f);
    await s.wait(150);
  }
  private async dive(f: Fighter, t: Fighter | undefined, results: BattleEvent[], state: BattleState) {
    if (!t) return;
    const s = this.s, fx = s.fx, dir = Math.sign(t.homeX - f.homeX) || 1;
    fx.p.add({ x: t.x, y: t.y, size: fx.u * 10, grow: -fx.u * 14, kind: K.ring, life: 0.5, color: C.gold });
    await s.wait(330);
    f.hidden = false; f.trailOn = true;
    sfx.whoosh(this.pan(t), 1.6);
    void f.clip(f.sheet.anims.headbutt ? 'headbutt' : 'special', [[3, 60]]);
    const x0 = t.x - dir * s.w * 0.25, gx = t.x - dir * f.height * 0.3;
    f.y = t.homeY + 3; f.leanTo = dir * 0.3;
    await s.tween(170, (k) => { f.x = x0 + (gx - x0) * k; f.lift = -(1 - k) * s.h * 0.9; }, ease.in);
    f.trailOn = false; f.lift = 0; f.squashV -= 4; f.leanTo = 0;
    fx.shock(t.x, t.y, C.gold, 1.1);
    for (const b of this.blows(results)) await this.land(b, f, dir, { clip: '', way: 'melee', color: C.gold, mark: 'claws' }, true, state);
    await s.wait(260);
    void f.rest();
    const x1 = f.x, y1 = f.y;
    await s.tween(300, (k) => { f.x = x1 + (f.homeX - x1) * k; f.y = y1 + (f.homeY - y1) * k; f.lift = -Math.sin(k * Math.PI) * f.height * 0.2; });
    f.lift = 0;
    await s.wait(100);
  }

  // ---------- everything else that can happen ----------

  private async outcome(e: BattleEvent, state: BattleState, by: Fighter | null): Promise<void> {
    const s = this.s, fx = s.fx, v = this.view();
    const f = 'unit' in e ? this.f(e.unit) : undefined;
    switch (e.t) {
      case 'hit': case 'miss': if (f) await this.land([e], by ?? f, by ? Math.sign(f.homeX - by.homeX) || 1 : 1, { clip: '', way: 'melee', color: C.gold, mark: 'blunt' }, false, state); break;
      case 'tick': {
        if (!f) break;
        const tone = e.status === 'poison' ? 'poison' : e.status === 'bleed' ? 'bleed' : 'deal';
        if (e.status === 'poison') { fx.splash(f.x, f.midY, C.venom, 9); f.flash = [0.4, 0.95, 0.3, 0.5]; sfx.venom(this.pan(f)); }
        else if (e.burst) { fx.blood(f.x, f.midY, f.face * -1, 26); fx.shock(f.x, f.midY, C.blood, 0.6); f.flash = [1, 0.1, 0.1, 0.9]; sfx.hit(this.pan(f), 0.9); }
        else if (e.status === 'bleed') { fx.blood(f.x, f.midY, f.face * -1, 9); f.flash = [0.9, 0.1, 0.1, 0.55]; sfx.hit(this.pan(f), 0.4); }
        else { fx.impact(f.x, f.midY, f.face * -1, C.ice, 0.5); f.flash = [0.7, 0.85, 1, 0.6]; sfx.block(this.pan(f)); }
        f.hitFrom(-f.face, 0.25);
        v.patch(e.unit, { health: e.health }); f.health(e.health, state.units[e.unit].maxHealth);
        this.pop(f, String(e.amount), tone, e.burst ? 1.15 : 0.8);
        await s.wait(240);
        break;
      }
      case 'heal':
        if (!f || e.amount <= 0) break;
        v.patch(e.unit, { health: e.health }); f.health(e.health, state.units[e.unit].maxHealth);
        fx.rise(f.x, f.y, f.height, C.heal, 26); f.flash = [0.6, 1, 0.65, 0.35]; sfx.heal();
        this.pop(f, `+${e.amount}`, 'heal', 0.95);
        await s.wait(150);
        break;
      case 'spirit':
        if (!f) break;
        v.patch(e.unit, { spirit: e.spirit });
        this.pop(f, `${e.amount > 0 ? '+' : ''}${e.amount} Spirit`, e.amount > 0 ? 'spirit' : 'bad', 0.7, 0.22);
        if (e.amount < 0 && by) this.siphon(f, by);
        break;
      case 'shield':
        if (!f) break;
        v.patch(e.unit, { guard: e.guard });
        fx.ward(f.x, f.y, f.height, C.ice); sfx.shield();
        if (f.mood === 'idle' && f !== by && f.sheet.anims.guard) { const at = f.sheet.anims.guard.at; void f.run([{ to: at, ms: 160 }, { to: at, ms: 420 }, { to: f.stand, ms: 220 }]); }
        this.pop(f, `+${e.amount} Shield`, 'shield', 0.75);
        await s.wait(140);
        break;
      case 'status': {
        if (!f) break;
        v.setStatus(e.unit, e.id, e.on, state);
        this.mood(f, e.id, e.on);
        if (!e.on) break;
        if (['guard', 'charging', 'staggered', 'airborne'].includes(e.id)) break;
        const bad = NEGATIVE.includes(e.id);
        this.pop(f, `${statusLabel(e.id)}${e.stacks && e.stacks > 1 ? ` ×${e.stacks}` : ''}`, bad ? 'bad' : 'note', 0.66, 0.34);
        if (e.id === 'speedDown') { if (this.silk) fx.web(f.x, f.y - f.height * 0.16, f.height * 0.2); else fx.drag(f.x, f.y, f.height, C.ice); }
        else if (e.id === 'marked') { fx.p.add({ x: f.x, y: f.midY - f.height * 0.5, size: fx.u * 9, grow: -fx.u * 8, kind: K.dash, life: 0.6, color: C.blood, spin: 3 }); sfx.curse(); }
        else if (e.id === 'rot' || e.id === 'weaken') fx.sink(f.x, f.y, f.height, e.id === 'rot' ? C.rot : C.violet, 9);
        else if (e.id === 'stun') { this.pop(f, 'Loses a turn', 'bad', 0.7, 0.5); sfx.stagger(this.pan(f)); if (this.silk) fx.web(f.x, f.midY, f.height * 0.4); else fx.drag(f.x, f.y, f.height, C.gold); }
        else if (e.id === 'protect' || e.id === 'standTogether') { fx.ward(f.x, f.y, f.height, C.gold); }
        else if (e.id === 'blur') fx.feathers(f.x, f.midY, [0.08, 0.08, 0.14], 16);
        await s.wait(70);
        break;
      }
      case 'footing':
        if (!f) break;
        v.patch(e.unit, { footing: e.left, maxFooting: e.max });
        break;
      case 'stagger':
        if (!f) break;
        v.patch(e.unit, { footing: 0 });
        v.setStatus(e.unit, 'charging', false, state);
        v.setStatus(e.unit, 'staggered', true, state);
        f.leanTo = 0; f.glowTo = [...C.white, 0];
        f.setMood('staggered');
        fx.shock(f.x, f.midY, C.gold, 0.8, true); fx.debris(f.x, f.y, [0.85, 0.75, 0.5], 14, 0.8);
        fx.p.add({ x: f.x, y: f.midY, size: fx.u * 8, grow: fx.u * 34, kind: K.burst, life: 0.26, color: C.fire, alpha: 0.5 });
        sfx.stagger(this.pan(f)); s.freeze(110);
        this.pop(f, e.cancelled ? 'BROKEN' : 'STAGGERED', 'stagger', 1.05, 0.3);
        if (e.cancelled) this.pop(f, `${e.cancelled} stopped`, 'note', 0.72, 0.52);
        await s.wait(200);
        break;
      case 'skip':
        if (!f) break;
        if (e.reason === 'wait') { fx.rise(f.x, f.y, f.height, C.spirit, 8); this.pop(f, 'Waits', 'note', 0.7); await s.wait(190); }
        else {
          this.pop(f, e.reason === 'stun' ? 'Cannot move' : 'Recovers', 'note', 0.8);
          await s.wait(330);
          if (e.reason === 'stagger') { f.setMood('idle'); v.patch(e.unit, { footing: state.units[e.unit].footing, maxFooting: state.units[e.unit].maxFooting }); f.squashV += 1.5; sfx.step(this.pan(f)); }
          await s.wait(180);
        }
        break;
      case 'phase':
        if (!f) break;
        await s.wait(240);
        v.setStatus(e.unit, 'staggered', false, state);
        f.setMood('idle'); f.glowTo = [...C.fire, 1];
        this.say(e.name, 'boss', e.line && `“${e.line}”`);
        sfx.roar(this.pan(f)); s.flashScreen([0, 0, 0], 0.55); s.desatTo = 0.45;
        fx.gather(f.x, f.midY, C.fire, 0.7, 26, 50);
        if (f.sheet.anims.cast) void f.clip('cast', [[1, 200], [2, 250], [3, 300], [3, 700], [5, 200]]).then(() => f.rest());
        await s.wait(780);
        s.desatTo = 0; // the colour comes back with the fire
        fx.shock(f.x, f.midY, C.fire, 1.2, true); fx.fire(f.x, f.y, f.height, 14); fx.crack(f.x, f.y, 1.2);
        await s.wait(900);
        f.glowTo = [...C.fire, 0.28];
        break;
      case 'summon': {
        const u = state.units[e.unit];
        const g = f ?? (await s.addFighter(e.unit, u.art, 'enemy'));
        this.dress(g, u);
        g.hidden = false; g.alpha = 0; g.dissolve = 0;
        this.placeAll(state, false);
        g.x = g.homeX + g.height * 0.6; g.y = g.homeY;
        fx.dust(g.homeX, g.homeY, 1, 9); fx.p.add({ x: g.homeX, y: g.homeY - g.height * 0.4, size: g.height * 0.5, kind: K.smoke, life: 0.8, color: C.shadow, add: false, alpha: 0.7, grow: 70 });
        sfx.whoosh(this.pan(g));
        const x0 = g.x;
        await s.tween(330, (k) => { g.alpha = k; g.x = x0 + (g.homeX - x0) * k; g.lift = -Math.sin(k * Math.PI) * g.height * 0.24; }, ease.out);
        g.lift = 0; g.squashV -= 2;
        await s.wait(60);
        break;
      }
      case 'down': if (f) { v.patch(e.unit, { health: 0, guard: 0, statuses: [], down: true }); void this.fall(f); await s.wait(260); } break;
      case 'revive':
        if (!f) break;
        v.patch(e.unit, { health: e.health, down: false });
        f.dim = 1; f.health(e.health, state.units[e.unit].maxHealth);
        f.mood = 'idle';
        fx.rise(f.x, f.y, f.height, C.heal, 40); sfx.heal();
        void f.clip('death', [[4, 130], [3, 130], [2, 130], [1, 130], [0, 130]]).then(() => f.rest());
        this.pop(f, 'Back up', 'heal', 1);
        await s.wait(620);
        break;
      case 'bond': v.set({ bond: e.value }); break;
      case 'end':
        await s.wait(e.victory ? 620 : 900);
        s.desatTo = e.victory ? 0 : 0.8;
        if (e.victory) { sfx.victory(); for (const id of ['mahery', 'companion']) { const p = this.f(id); if (p && p.mood !== 'down') { fx.rise(p.x, p.y, p.height, C.gold, 26); const won = p.sheet.anims.win ? p.clip('win', [[0, 200], [0, 1000]]) : p.clip('special', [[1, 200], [1, 650]]); if (p.sheet.anims.win) p.leanV -= p.face * 1.2; void won.then(() => p.rest()); p.glowTo = [...C.gold, 0.5]; sfx.roar(this.pan(p)); } } } else sfx.defeat();
        await s.wait(420);
        break;
      default: break;
    }
  }

  /** Statuses that change how a fighter stands. */
  private mood(f: Fighter, id: StatusId, on: boolean) {
    if (id === 'staggered' && !on && f.mood === 'staggered') f.setMood('idle');
    if (id === 'charging' && !on && f.mood === 'charging') { f.setMood('idle'); f.leanTo = 0; f.glowTo = [...C.fire, 0]; }
  }

  private async fall(f: Fighter) {
    const s = this.s, fx = s.fx;
    f.mood = 'down'; f.leanTo = 0; f.glowTo = [1, 1, 1, 0];
    sfx.down(this.pan(f));
    await f.clip('death', [[1, 90], [2, 140], [3, 140], [4, 130], [5, 150]]);
    if (f.mood !== 'down') return;
    fx.dust(f.x, f.y, 1, 6); fx.dust(f.x, f.y, -1, 6);
    if (f.side === 'player') { f.dim = 0.62; return; }
    await s.wait(260);
    fx.embers(f.x, f.y, f.height * 0.7, 34);
    await s.tween(900, (k) => { f.dissolve = k; }, ease.linear);
    f.hidden = true;
  }

  /** Put everyone where they belong and in the right stance, with nothing playing. */
  placeAll(state: BattleState, move = true) {
    this.s.place(Object.values(state.units).filter((u) => u.side === 'player' || u.health > 0).map((u) => ({
      id: u.id, side: u.side, slot: u.slot, scale: u.scale, beast: u.kind === 'companion' || u.role === 'beast',
    })), move);
  }
  settle(state: BattleState) {
    for (const u of Object.values(state.units)) {
      const f = this.f(u.id);
      if (!f) continue;
      const air = u.statuses.some((x) => x.id === 'airborne');
      if (u.health <= 0) { if (f.mood !== 'down') void this.fall(f); continue; }
      f.hidden = air;
      this.dress(f, u);
      this.showSigns(f, u); f.health(u.health, u.maxHealth);
      f.alpha = 1; f.dissolve = 0;
      if (u.statuses.some((x) => x.id === 'staggered')) f.setMood('staggered');
      else if (u.charged) { f.setMood('charging'); f.leanTo = -f.face * 0.1; f.glowTo = [...C.fire, 0.85]; }
      else f.setMood('idle');
      if (f.mood === 'idle') { f.x = f.homeX; f.y = f.homeY; f.lift = air ? f.lift : 0; }
      f.face = f.side === 'player' ? 1 : -1;
    }
  }

  private showSigns(f: Fighter, u: Unit) {
    const has = (id: StatusId) => u.statuses.some((x) => x.id === id);
    f.signs = new Set<Sign>([has('poison') && 'poison', has('bleed') && 'bleed', has('regen') && 'regen', has('blur') && 'blur', has('rot') && 'rot', has('marked') && 'marked', has('strengthUp') && 'strong', (has('guard') || has('brace')) && 'guard'].filter((x): x is Sign => !!x));
  }

  private dress(f: Fighter, u: Unit) {
    if (u.side === 'player') return;
    f.tint = paintOf(u);
    if ((u.corrupted || u.isBoss) && !u.charged) { const c: RGB = u.corrupted ? C.blood : C.violet; f.glowTo = [...c, 0.22]; }
  }

  /** The opening: both sides come in from the edges. */
  async enter(state: BattleState) {
    const s = this.s;
    this.placeAll(state);
    const all = [...s.fighters.values()];
    for (const f of all) { f.x = f.homeX + (f.side === 'player' ? -1 : 1) * s.w * 0.34; f.alpha = 0; }
    // give the running drawings a moment to arrive, but never keep a fight waiting for them
    await Promise.race([Promise.all(all.map((f) => f.body?.soon)), new Promise((r) => setTimeout(r, 1200))]);
    await Promise.all(all.map(async (f, i) => {
      await s.wait(120 + i * 95);
      const x0 = f.x;
      f.leanTo = (f.side === 'player' ? 1 : -1) * 0.12; f.trailOn = true;
      sfx.whoosh(this.pan(f), 0.6);
      if (f.runs) {
        f.trailOn = false; f.leanTo = 0; f.startRun();
        await s.tween(f.runMs(f.homeX - x0) * 1.15, (k) => { f.x = x0 + (f.homeX - x0) * k; f.alpha = Math.min(1, k * 4); }, ease.linear);
        void f.rest();
      } else await s.tween(420, (k) => { f.x = x0 + (f.homeX - x0) * k; f.alpha = Math.min(1, k * 2); f.lift = -Math.abs(Math.sin(k * Math.PI * 2)) * f.height * 0.05; }, ease.out);
      f.trailOn = false; f.leanTo = 0; f.lift = 0; f.squashV -= 1.8;
      s.fx.dust(f.x, f.y, f.side === 'player' ? 1 : -1, 5); sfx.step(this.pan(f));
    }));
    await s.wait(180);
    const boss = Object.values(state.units).find((u) => u.isBoss), f = boss && this.f(boss.id);
    if (boss && f) await this.introduce(boss, f);
  }

  /** A leader gets a moment to themselves before the fight begins. */
  private async introduce(u: Unit, f: Fighter) {
    const s = this.s, fx = s.fx, tone: RGB = u.corrupted ? C.blood : C.fire;
    s.dimTo = 0.45;
    this.say(u.name, 'boss', u.defId ? getEnemy(u.defId).description : undefined);
    if (f.sheet.anims.cast) void f.clip('cast', [[1, 260], [2, 260], [3, 260]]);
    fx.gather(f.x, f.midY, tone, 0.6, 24, 40); f.glowTo = [...tone, 1];
    await s.wait(700);
    sfx.roar(this.pan(f));
    fx.shock(f.x, f.y, tone, 1.5); fx.dust(f.x, f.y, 1, 9); fx.dust(f.x, f.y, -1, 9);
    await s.wait(1500);
    this.hush(); s.dimTo = 0; void f.rest(); this.dress(f, u);
    await s.wait(260);
  }
}
