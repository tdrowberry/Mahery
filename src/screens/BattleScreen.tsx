import { paintId } from '../components/Paint';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { resolveEncounter, useGame } from '../state/gameStore';
import { useUiStore } from '../state/uiStore';
import { BATTLE_SPEEDS, useAudioSettings } from '../state/audioStore';
import { useBattleView } from '../state/battleView';
import { getAnimal } from '../data/animals';
import { inWordsOf, ROLE_INFO, TIPS } from '../data/glossary';
import type { ActiveSkill, Stance } from '../data/types';
import {
  aliveEnemies, BOND_FULL, canBondStrike, canSwapNow, checkSkillUsable, DIFFICULTY, hasStatus, isPartyId, needsTargetPick, turnOrder, usual, validTargets,
  type BattleState, type PartyId, type Unit, type UnitId,
} from '../engine/combat';
import { useStage } from '../battle/useStage';
import { EnemyPlate, IntentBadge, PartyPlate, Pips, Tip } from '../battle/bits';
import { AbilityIcon, BOND_ART } from '../components/AbilityIcon';
import { Portrait } from '../components/Portrait';
import { CombatLog } from '../components/CombatLog';
import { Still } from '../components/Sprite';
import { sfx } from '../lib/sfx';
import '../styles/battle.css';

const STANCES: { id: Stance; label: string; hint: string }[] = [
  { id: 'aggressive', label: 'Attack', hint: 'Goes for damage, and worries about the rest later.' },
  { id: 'balanced', label: 'Balanced', hint: 'Weighs hurting them against keeping you both standing.' },
  { id: 'support', label: 'Defense', hint: 'Heals, shields and weakens them first.' },
];
const BOND = 'bond';
type Armed = string | null;

const isAttack = (k: ActiveSkill) => k.target === 'enemy' || k.target === 'allEnemies' || k.target === 'anyone';
/** What to do next with a move that is in hand. */
const nextStep = (k: ActiveSkill, partner: string | null) =>
  k.target === 'enemy' ? 'Choose who to hit.' : k.target === 'anyone' ? 'Choose anyone: an enemy, or one of you two.'
    : k.target === 'friend' && partner ? `Press again to use it on yourself, or tap ${partner}.` : 'Press again to use it.';

/** What a move usually does. What it will do to *this* target, today, is for the player to judge. */
function usually(u: Unit, k: ActiveSkill | 'bond', lastOne: boolean): string {
  const n = usual(u, k, lastOne);
  return [n.high > 0 && `Usually ${n.low}–${n.high}${n.hits > 1 ? ` each, ${n.hits} times` : ''}`, n.heal > 0 && `Heals about ${n.heal}`, n.shield > 0 && `Shields about ${n.shield}`].filter(Boolean).join(' · ');
}

export function BattleScreen() {
  const battle = useGame((s) => s.battle);
  const run = useGame((s) => s.battleRun);
  return battle ? <Fight key={run} /> : null;
}

function Fight() {
  const battle = useGame((s) => s.battle);
  const roaming = useGame((s) => s.roamingEncounter);
  const animalId = useGame((s) => s.save?.animalId ?? 'bear');
  const flags = useGame((s) => s.save?.story.flags);
  const { battleUseSkill, battleBond, battleWait, battleSetStance, battlePlayAs, retryBattle, leaveBattle, finishBattle, seeTip, setDifficulty } = useGame.getState();
  const openSettings = useUiStore((s) => s.openSettings);
  const busy = useBattleView((s) => s.busy);
  const bond = useBattleView((s) => s.bond);
  const callout = useBattleView((s) => s.callout);
  const speed = useAudioSettings((s) => s.battleSpeed);
  const setSpeed = useAudioSettings((s) => s.setBattleSpeed);
  const [armed, setArmed] = useState<Armed>(null);
  const [hovered, setHovered] = useState<Armed>(null);
  const [ring, setRing] = useState<UnitId | null>(null);
  const [pointed, setPointed] = useState<UnitId | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const host = useRef<HTMLDivElement>(null), pops = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null);
  const tags = useRef<Record<string, HTMLElement | null>>({});
  const insets = useCallback(() => ({ top: (top.current?.offsetHeight ?? 0) * 0.62, bottom: dock.current?.offsetHeight ?? 0 }), []);
  const { ready, flat, stage } = useStage(host, pops, tags, insets);

  const last = useRef<BattleState>(battle!);
  if (battle) last.current = battle;
  const b = battle ?? last.current;
  const enc = resolveEncounter(roaming, b.encounterId);
  const actor = b.phase === 'playerTurn' && b.currentActor && isPartyId(b.currentActor) ? b.units[b.currentActor] : null;
  const mine = !!actor && !busy;
  const over = !busy && (b.phase === 'victory' || b.phase === 'defeat');
  const foes = aliveEnemies(b);

  const reset = useCallback(() => { setArmed(null); setHovered(null); setRing(null); }, []);
  useEffect(() => { reset(); }, [b.beat, reset]);
  useLayoutEffect(() => {
    if (!mine) return;
    // once now, and once more when the stage has finished moving everyone into place
    let settle = 0;
    const tidy = () => { stackBadges(Object.values(tags.current)); clearTimeout(settle); settle = window.setTimeout(() => stackBadges(Object.values(tags.current)), 260); };
    tidy();
    window.addEventListener('resize', tidy);
    return () => { clearTimeout(settle); window.removeEventListener('resize', tidy); };
  }, [mine, b.beat]);
  useEffect(() => { if (mine) sfx.turn(); }, [mine, actor?.id, b.round]);

  const skillOf = (id: Armed): ActiveSkill | null => actor?.skills.find((k) => k?.id === id) ?? null;
  const bondProblem = canBondStrike(b);
  const problemWith = (id: string) => (id === BOND ? bondProblem : actor ? (skillOf(id) ? checkSkillUsable(b, actor.id, skillOf(id)!) : 'Empty slot') : 'Not your turn.');
  const targetsOf = (id: Armed): UnitId[] => (id === BOND ? foes.map((u) => u.id) : actor && skillOf(id) ? validTargets(b, actor.id, skillOf(id)!.target, skillOf(id)!) : []);

  const fire = useCallback((id: string, target: UnitId) => {
    sfx.select();
    reset();
    useBattleView.getState().set({ busy: true });
    if (id === BOND) battleBond(target); else battleUseSkill(id, target);
  }, [battleBond, battleUseSkill, reset]);

  /** First press picks the move and shows what it would do; the second, or a target, sets it off. */
  const press = (id: string) => {
    if (!mine) return;
    const why = problemWith(id);
    if (why) { sfx.deny(); setArmed(null); setHovered(id); return; }
    setRing(null);
    const t = targetsOf(id);
    if (armed === id) { const k = skillOf(id); if (t.length === 1 || (k && k.target !== 'enemy' && k.target !== 'anyone')) fire(id, k?.target === 'friend' && t.includes(actor!.id) ? actor!.id : t[0]); else { sfx.tick(); setArmed(null); } return; }
    sfx.tick();
    setArmed(id);
  };
  const touch = (id: UnitId) => {
    if (!mine) return;
    if (armed) { if (targetsOf(armed).includes(id)) { fire(armed, id); return; } sfx.deny(); setArmed(null); return; }
    sfx.tick();
    setRing((r) => (r === id ? null : id));
  };
  const partner = b.units[b.activeId === 'mahery' ? 'companion' : 'mahery'];
  /** One of the pair is yours each round. If neither has moved yet the change is made on the spot. */
  const playAs = (id: PartyId) => {
    if (!mine || b.units[id].health <= 0 || id === b.nextId) return;
    sfx.tick();
    reset();
    if (id !== b.activeId && canSwapNow(b)) useBattleView.getState().set({ busy: true });
    battlePlayAs(id);
  };
  const wait = () => { if (mine) { sfx.tick(); reset(); useBattleView.getState().set({ busy: true }); battleWait(); } };

  // Keyboard: 1-7 for moves, B for the Bond Strike, W to wait, Q to change fighters, Escape to step back.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.key === 'Escape') { if (armed || ring) reset(); return; }
    if (!mine || leaving || document.querySelector('.guide.block') || (e.target as HTMLElement)?.closest?.('input, .settings-panel')) return;
    if (/^[1-9]$/.test(e.key)) { const k = actor!.skills[Number(e.key) - 1]; if (k) press(k.id); } else if (e.key === 'b' || e.key === 'B') press(BOND);
    else if (e.key === 'w' || e.key === 'W') wait();
    else if (e.key === 'q' || e.key === 'Q') playAs(b.nextId === 'mahery' ? 'companion' : 'mahery');
  };
  useEffect(() => { const on = (e: KeyboardEvent) => keys.current(e); window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, []);

  const looking = armed ?? hovered;
  const info = looking === BOND ? null : skillOf(looking);
  // Light up whoever is acting, whoever can be chosen, and whoever the pointer is on.
  const aimedIds = armed ? targetsOf(armed) : [];
  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    for (const f of s.fighters.values()) {
      const aimed = mine && aimedIds.includes(f.id), over = mine && (pointed === f.id || ring === f.id), acting = mine && actor?.id === f.id;
      f.mark = aimed || over ? { color: f.side === 'enemy' ? [1, 0.5, 0.32] : [0.6, 1, 0.5], power: over ? 1 : 0.6 } : null;
      f.ringTo = acting ? [1, 0.8, 0.42, 0.95] : aimed ? (f.side === 'enemy' ? [1, 0.42, 0.28, 0.75] : [0.5, 0.95, 0.42, 0.75]) : [1, 0.8, 0.42, 0];
    }
  });

  // One piece of advice at a time, the first time it matters.
  const tip = useMemo(() => {
    if (!mine || !flags || flags['guide:on']) return null;
    const seen = (id: string) => flags[`tip:${id}`];
    const m = b.units.mahery;
    const want: [string, boolean][] = [
      ['partner', b.units.companion.health > 0], ['range', true], ['intent', true], ['seen', !!actor?.stale], ['windup', foes.some((u) => !!u.charged)], ['footing', b.round >= 2 || foes.some((u) => u.footing < u.maxFooting)],
      ['bond', bond >= BOND_FULL], ['guardian', foes.length > 1 && foes.some((u) => hasStatus(u, 'protect'))], ['mender', foes.some((u) => u.role === 'mender')],
      ['slow', hasStatus(m, 'speedDown') || hasStatus(b.units.companion, 'speedDown')], ['poison', (m.statuses.find((s) => s.id === 'poison')?.stacks ?? 0) >= 2],
      ['thorny', foes.some((u) => hasStatus(u, 'thorns'))], ['undying', foes.some((u) => hasStatus(u, 'undying'))],
      ['weaken', foes.some((u) => hasStatus(u, 'weaken'))], ['paths', b.round >= 3], ['low', b.units.companion.health <= 0],
    ];
    return want.find(([id, on]) => on && !seen(id))?.[0] ?? null;
  }, [mine, flags, b, bond, foes, actor]);

  const order = useMemo(() => {
    const now = b.currentActor ? [b.currentActor] : [];
    const rest = b.queue.filter((id) => b.units[id]?.health > 0 && !now.includes(id));
    const next = turnOrder(b);
    return { now: [...now, ...rest].filter((id) => b.units[id]?.health > 0), next: next.slice(0, Math.max(0, 8 - now.length - rest.length)) };
  }, [b]);

  const ringUnit = ring ? b.units[ring] : null;
  const ringSkills = ringUnit && actor ? actor.skills.filter((k): k is ActiveSkill => !!k && validTargets(b, actor.id, k.target, k).includes(ringUnit.id)) : [];
  const ringBond = !!ringUnit && ringUnit.side === 'enemy' && !bondProblem;

  return (
    <div className={`fight ${ready ? 'ready' : ''} ${mine ? 'mine' : ''} ${armed ? 'aiming' : ''}`} data-testid="battle">
      <div className="stage" ref={host} onClick={() => { if (armed || ring) reset(); }} />
      {!ready && <div className="stage-loading"><span>{enc.name}</span></div>}

      {/* a clear button over every fighter, moved by the stage each frame */}
      <div className={`tags ${flat ? 'flat' : ''}`}>
        {Object.values(b.units).filter((u) => u.side === 'player' || u.health > 0 || busy).map((u) => {
          const aimed = !!armed && targetsOf(armed).includes(u.id);
          return (
            <div key={u.id} className={`tag ${u.side} ${aimed ? 'aimed' : ''} ${ring === u.id ? 'ringed' : ''} ${actor?.id === u.id && mine ? 'acting' : ''} ${armed && !aimed ? 'faded' : ''}`} ref={(el) => { tags.current[u.id] = el; }}
              style={flat ? ({ left: u.side === 'player' ? (u.id === 'mahery' ? '24%' : '8%') : `${56 + (u.slot % 3) * 14}%`, bottom: u.slot % 2 ? '30%' : '20%' } as CSSProperties) : undefined}>
              {flat && u.health > 0 && <Still art={u.art} paint={paintId(u)} side={u.side} />}
              {u.health > 0 && <button className="tag-hit" aria-label={`${u.name}, ${u.health} of ${u.maxHealth} Health`} disabled={!mine} onClick={() => touch(u.id)} onPointerEnter={() => setPointed(u.id)} onPointerLeave={() => setPointed(null)} onFocus={() => setPointed(u.id)} onBlur={() => setPointed(null)} data-testid={`target-${u.id}`} />}
              {u.side === 'enemy' && u.health > 0 && (
                <div className="tag-top">
                  {mine && <IntentBadge battle={b} unit={u} />}
                </div>
              )}
              {u.side === 'enemy' && u.health > 0 && <Footing id={u.id} />}
            </div>
          );
        })}
      </div>
      <div className="pops" ref={pops} aria-hidden="true" />

      <div className="hud-top" ref={top}>
        <div className="plates">
          <PartyPlate unit={b.units.mahery} acting={b.currentActor === 'mahery'} yours={b.activeId === 'mahery'} />
          <PartyPlate unit={b.units.companion} acting={b.currentActor === 'companion'} yours={b.activeId === 'companion'} />
        </div>
        <div className="order" aria-label="Turn order">
          <div className="order-round">Round {Math.max(1, b.round)}</div>
          <div className="order-row">
            {order.now.map((id, i) => <Tip key={`n${id}`} side="down" className={i === 0 ? 'now' : ''} tip={<><b>{b.units[id].name}</b>{i === 0 ? 'Acting now.' : 'Still to act this round.'}</>}><Portrait art={b.units[id].art} paint={paintId(b.units[id])} side={b.units[id].side} size={i === 0 ? 40 : 30} /></Tip>)}
            <span className="order-gap" />
            {order.next.map((id) => <span key={`x${id}`} className="later"><Portrait art={b.units[id].art} paint={paintId(b.units[id])} side={b.units[id].side} size={24} /></span>)}
          </div>
        </div>
        <div className="plates right">
          {b.enemyIds.map((id) => <EnemyPlate key={id} unit={b.units[id]} acting={b.currentActor === id} onClick={() => touch(id)} />)}
        </div>
      </div>

      {callout && <div key={callout.key} className={`callout ${callout.tone}`}><b>{callout.title}</b>{callout.line && <span>{callout.line}</span>}</div>}

      {/* the ring of moves around whoever was clicked */}
      {mine && ringUnit && actor && (
        <Ring anchor={tags.current[ringUnit.id]}>
          {[...ringSkills.map((k) => k.id), ...(ringBond ? [BOND] : [])].map((id, i, all) => {
            const k = skillOf(id), why = problemWith(id), a = -Math.PI / 2 + ((i - (all.length - 1) / 2) * Math.PI * 1.36) / Math.max(4, all.length - 1);
            return (
              <button key={id} className={`ring-btn ${why ? 'off' : ''} ${id === BOND ? 'bond' : ''}`} style={{ '--x': Math.cos(a).toFixed(3), '--y': Math.sin(a).toFixed(3), '--i': i } as CSSProperties}
                onMouseEnter={() => setHovered(id)} onFocus={() => setHovered(id)} onMouseLeave={() => setHovered(null)} aria-label={k?.name ?? 'Bond Strike'}
                onClick={() => { if (why) { sfx.deny(); return; } fire(id, id === BOND || needsTargetPick(k!) ? ringUnit.id : targetsOf(id)[0]); }} data-testid={`ring-${id}`}>
                <AbilityIcon id={k?.id ?? BOND_ART} />{k && k.spiritCost > 0 && <i>{k.spiritCost}</i>}
              </button>
            );
          })}
          {ringUnit.side === 'enemy' && !hovered && <div className="ring-info"><b>{ringUnit.name}</b><em>{ROLE_INFO[ringUnit.role ?? 'striker'].label}</em>{ROLE_INFO[ringUnit.role ?? 'striker'].text}</div>}
        </Ring>
      )}

      <div className="dock" ref={dock}>
        <div className="dock-info" aria-live="polite">
          {info ? (
            <><b>{info.name}</b><span className="meta">{[info.spiritCost ? `${info.spiritCost} Spirit` : 'Free', info.cooldown && `${info.cooldown} turn cooldown`, isAttack(info) && info.impact && `${info.impact} Impact`, info.free && 'keeps your turn'].filter(Boolean).map((x) => String(x).replace(/ /g, '\u00a0')).join(' · ')}</span>{actor && usually(actor, info, foes.length === 1) && <span className="usual">{usually(actor, info, foes.length === 1)}</span>}<p>{info.summary}</p>
              {problemWith(info.id) ? <em className="why">{problemWith(info.id)}</em> : armed && <em>{nextStep(info, partner.health > 0 ? partner.name : null)}</em>}{actor && isAttack(info) && actor.lastMoves[0] === info.id && <em className="why">They have just seen this one. It will do less.</em>}</>
          ) : looking === BOND ? (
            <><b>Bond Strike</b><span className="meta">Uses the whole Bond gauge</span><p>Mahery and {b.units.companion.name} strike together for 220% Strength each, ignoring half of any shield, with 6 Impact between them.</p>{bondProblem ? <em className="why">{bondProblem}</em> : armed && <em>Choose who to hit.</em>}</>
          ) : mine && actor ? <><b>{actor.name}'s turn</b><p className="quiet">Pick a move, or tap a fighter to see what reaches them. Check what they are carrying first.</p></> : <p className="quiet">{over ? '' : 'Watch what they do.'}</p>}
        </div>
        <div className="dock-row">
          <button className={`bond-orb ${bond >= BOND_FULL ? 'full' : ''} ${armed === BOND ? 'armed' : ''}`} style={{ '--p': `${bond}%` } as CSSProperties} onClick={() => press(BOND)} onMouseEnter={() => setHovered(BOND)} onMouseLeave={() => setHovered(null)} disabled={!mine} aria-label={`Bond Strike, gauge ${Math.round(bond)} of 100`} data-testid="bond-btn">
            <AbilityIcon id={BOND_ART} /><span>{bond >= BOND_FULL ? 'Ready' : `${Math.round(bond)}%`}</span>
          </button>
          <div className={`skillbar ${actor?.id ?? ''}`}>
            {(actor ?? b.units[b.activeId]).skills.map((k, i) => {
              if (!k) return <span key={i} className="skillbar-slot empty" aria-hidden="true" />;
              const owner = actor ?? b.units[b.activeId], cd = owner.cooldowns[k.id] ?? 0, why = actor ? checkSkillUsable(b, actor.id, k) : null;
              return (
                <button key={k.id} className={`skillbar-slot ${armed === k.id ? 'armed' : ''} ${why ? 'off' : ''}`} onClick={() => press(k.id)} onMouseEnter={() => setHovered(k.id)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(k.id)} onBlur={() => setHovered(null)} aria-disabled={!mine || !!why} aria-label={`${k.name}${why ? `. ${why}` : ''}`} data-testid={`skill-${k.id}`}>
                  <AbilityIcon id={k.id} />
                  <span className="slot-name">{k.name}</span>
                  {k.spiritCost > 0 && <i className="cost">{k.spiritCost}</i>}
                  <i className="key">{i + 1}</i>
                  {cd > 0 && <span className="cd">{cd}</span>}
                </button>
              );
            })}
          </div>
          <div className="dock-side">
            <button className="side-btn wide" onClick={wait} disabled={!mine} title="End this turn and recover 4 Spirit (W)" data-testid="skip-turn-btn">Wait</button>
            <button className="side-btn" onClick={() => setSpeed(BATTLE_SPEEDS[(BATTLE_SPEEDS.findIndex((s) => s === speed) + 1) % BATTLE_SPEEDS.length])} title="Battle speed" aria-label={`Battle speed ${speed}`}>{speed}×</button>
            <button className={`side-btn ${showLog ? 'on' : ''}`} onClick={() => setShowLog((v) => !v)} title="Combat log" aria-label="Combat log">☰</button>
            <button className="side-btn" onClick={openSettings} title="Settings" aria-label="Settings" data-testid="battle-settings-btn">⚙</button>
            <button className="side-btn" onClick={() => setLeaving(true)} title="Leave the fight" aria-label="Leave the fight" data-testid="home-exit-btn">✕</button>
          </div>
        </div>
        <div className="command">
          <div className="stance" role="radiogroup" aria-label="Who you are playing">
            <span>You are</span>
            {(['mahery', 'companion'] as const).map((id) => (
              <button key={id} role="radio" aria-checked={b.nextId === id} className={b.nextId === id ? (b.activeId === id ? 'on' : 'on next') : ''} disabled={!mine || b.units[id].health <= 0} onClick={() => playAs(id)} data-testid={`play-${id}`}
                title={b.nextId === id ? (b.activeId === id ? `You are playing ${b.units[id].name}` : 'From the next round') : canSwapNow(b) ? 'Change now (Q)' : 'Change from the next round (Q)'}>{b.units[id].name}{b.nextId === id && b.activeId !== id && <i>next round</i>}</button>
            ))}
          </div>
          {partner.health > 0 && (
            <div className="stance lean" role="radiogroup" aria-label={`How ${partner.name} should fight`}>
              <span>{partner.name} should</span>
              {STANCES.map((st) => <button key={st.id} role="radio" aria-checked={b.allyStance === st.id} className={b.allyStance === st.id ? 'on' : ''} title={st.hint} disabled={!mine} onClick={() => { sfx.tick(); battleSetStance(st.id); }} data-testid={`stance-${st.id}`}>{st.label}</button>)}
            </div>
          )}
        </div>
      </div>

      {tip && <div className="coach" key={tip}><b>{TIPS[tip].title}</b><p>{inWordsOf(getAnimal(animalId), TIPS[tip].text)}</p><button onClick={() => { sfx.tick(); seeTip(tip); }} data-testid="tip-ok">Got it</button></div>}
      {showLog && <div className="log-drawer"><CombatLog entries={b.log} /></div>}

      {over && battle && (
        <div className={`verdict ${b.phase}`}>
          <div className="verdict-box">
            <h2>{b.phase === 'victory' ? 'Victory' : 'Mahery falls'}</h2>
            {b.phase === 'victory' ? (
              <><p>{enc.name}, won in {b.round} {b.round === 1 ? 'round' : 'rounds'}.</p><button className="btn btn-primary" onClick={finishBattle} data-testid="continue-btn" autoFocus>Continue</button></>
            ) : (
              <>
                <p>{inWordsOf(getAnimal(animalId), advice(b))}</p>
                <div className="verdict-row"><button className="btn btn-primary" onClick={retryBattle} data-testid="retry-btn" autoFocus>Try again</button><button className="btn" onClick={leaveBattle}>Back to camp</button></div>
                {b.difficulty !== 'story' && <button className="linkish" onClick={() => { setDifficulty(b.difficulty === 'heroic' ? 'hunter' : 'story'); retryBattle(); }}>Try again on {DIFFICULTY[b.difficulty === 'heroic' ? 'hunter' : 'story'].label}</button>}
              </>
            )}
          </div>
        </div>
      )}
      {leaving && (
        <div className="verdict" onClick={() => setLeaving(false)}>
          <div className="verdict-box" onClick={(e) => e.stopPropagation()}>
            <h2>Leave this fight?</h2><p>You go back to camp. Nothing from this fight is kept.</p>
            <div className="verdict-row"><button className="btn btn-primary" onClick={leaveBattle} data-testid="confirm-exit-btn">Leave</button><button className="btn" onClick={() => setLeaving(false)}>Keep fighting</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function Footing({ id }: { id: UnitId }) {
  const v = useBattleView((s) => s.units[id]);
  if (!v || v.down) return null;
  return <div className="tag-foot"><Pips left={v.footing} max={v.maxFooting} /></div>;
}

/** Keeps the ring centred on a fighter and inside the screen. */
function Ring({ anchor, children }: { anchor: HTMLElement | null; children: React.ReactNode }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect(), pad = 118;
    setAt({ x: Math.min(innerWidth - pad, Math.max(pad, r.left + r.width / 2)), y: Math.min(innerHeight - pad - 60, Math.max(pad + 30, r.top + r.height * 0.5)) });
  }, [anchor]);
  return at && <div className="moves-ring" style={{ left: at.x, top: at.y }}>{children}</div>;
}

/** What to try next time, from how this one was lost. */
function advice(b: BattleState): string {
  const foes = aliveEnemies(b), m = b.units.mahery;
  if (foes.some((u) => u.role === 'mender') && foes.length > 1) return 'Their mender was still standing. Bring it down first, or stagger it on the turn it means to heal.';
  if (b.bond >= BOND_FULL) return 'The Bond was full when you fell. A Bond Strike can stagger almost anything and end a fight early.';
  if (foes.some((u) => u.role === 'guardian') && foes.length > 1) return 'The guardian soaked up your attacks. Break its Footing to strip its armor and get at the others.';
  if ((m.statuses.find((s) => s.id === 'poison')?.stacks ?? 0) >= 2) return 'Poison did much of the work. {secondWind} clears every stack at once.';
  if (b.units.companion.health <= 0) return 'You were fighting alone. {rally} can bring your companion back, and shields keep it from falling at all.';
  if (foes.some((u) => u.isBoss)) return 'Leaders repeat a pattern. Save your hardest hits to break them on the turn they wind up.';
  return 'Watch the badges above them. Stagger, brace against or redirect the biggest hit each round, and take the rest.';
}

/** Badges over enemies step aside for each other and for the health plates, by the shortest way. */
function stackBadges(tags: (HTMLElement | null)[]) {
  const tops = tags.flatMap((t) => { const el = t?.querySelector<HTMLElement>('.tag-top'); return el?.firstElementChild ? [el] : []; });
  for (const el of tops) el.style.setProperty('--up', '0px');
  const taken = [...document.querySelectorAll('.plates .plate')].map((p) => p.getBoundingClientRect() as { left: number; right: number; top: number; bottom: number });
  const boxes = tops.map((el) => ({ el, r: el.getBoundingClientRect() })).sort((p, q) => q.r.bottom - p.r.bottom);
  for (const { el, r } of boxes) {
    const near = taken.filter((o) => r.left < o.right + 4 && r.right + 4 > o.left);
    const free = (up: number) => r.top - up >= 2 && near.every((o) => r.top - up >= o.bottom + 3 || r.bottom - up <= o.top - 3);
    const ways = [0, ...near.flatMap((o) => [r.bottom - o.top + 4, r.top - o.bottom - 4])].filter(free);
    const up = ways.sort((p, q) => Math.abs(p) - Math.abs(q))[0] ?? 0;
    taken.push({ left: r.left, right: r.right, top: r.top - up, bottom: r.bottom - up });
    el.style.setProperty('--up', `${up.toFixed(0)}px`);
  }
}
