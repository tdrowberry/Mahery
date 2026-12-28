import { paintId } from '../components/Paint';
import type { ReactNode } from 'react';
import { ROLE_INFO, STATUS_INFO } from '../data/glossary';
import type { IconId } from '../data/types';
import { statusLabel, type BattleState, type Estimate, type Unit } from '../engine/combat';
import { viewIntent, type IntentKind, type IntentView } from '../engine/ai';
import { intentTarget } from '../engine/combat';
import { useBattleView, type ShownUnit } from '../state/battleView';
import { Glyph } from '../components/Icon';
import { Portrait } from '../components/Portrait';

export function Tip({ children, tip, className = '', side = 'up' }: { children: ReactNode; tip: ReactNode; className?: string; side?: 'up' | 'down' }) {
  return <span className={`has-tip ${className}`} tabIndex={0}>{children}<span className={`tip tip-${side}`} role="tooltip">{tip}</span></span>;
}

export function StatusRow({ shown, side }: { shown: ShownUnit; side: 'up' | 'down' }) {
  return (
    <span className="statuses">
      {shown.statuses.map((st) => {
        const info = STATUS_INFO[st.id];
        const lasting = !['staggered', 'charging', 'blur', 'standTogether', 'protect', 'airborne', 'brace'].includes(st.id) && st.remainingTurns < 50;
        return (
          <Tip key={st.id} side={side} className={`status ${info.good ? 'good' : 'bad'}`} tip={<><b>{statusLabel(st.id)}{st.stacks && st.stacks > 1 ? ` ×${st.stacks}` : ''}</b>{info.text(st.magnitude)}{lasting && <em>{st.remainingTurns} turn{st.remainingTurns === 1 ? '' : 's'} left</em>}</>}>
            <Glyph icon={info.icon} />
            {st.stacks && st.stacks > 1 ? <i>{st.stacks}</i> : lasting ? <i>{st.remainingTurns}</i> : null}
          </Tip>
        );
      })}
    </span>
  );
}

/** `loss` marks the part of the bar the aimed move would take away. */
const Bar = ({ kind, now, max, extra = 0, loss = 0 }: { kind: string; now: number; max: number; extra?: number; loss?: number }) => (
  <span className={`bar ${kind}`}>
    <span className="ghost" style={{ width: `${(100 * Math.max(0, now)) / max}%` }} />
    <span className="fill" style={{ width: `${(100 * Math.max(0, now)) / max}%` }} />
    {loss > 0 && <span className="loss" style={{ left: `${(100 * Math.max(0, now - loss)) / max}%`, width: `${(100 * Math.min(now, loss)) / max}%` }} />}
    {extra > 0 && <span className="guard" style={{ width: `${Math.min(100, (100 * extra) / max)}%` }} />}
    <span className="num">{Math.round(now)}<small>/{max}</small>{extra > 0 && <b>+{extra}</b>}</span>
  </span>
);

/** `taken` marks the pips the aimed move would knock out. */
export function Pips({ left, max, taken = 0 }: { left: number; max: number; taken?: number }) {
  return <span className="pips" aria-label={`Footing ${left} of ${max}`}>{Array.from({ length: max }, (_, i) => <i key={i} className={i < left ? (i >= left - taken ? 'on going' : 'on') : ''} />)}</span>;
}

export function PartyPlate({ unit, acting }: { unit: Unit; acting: boolean }) {
  const v = useBattleView((s) => s.units[unit.id]);
  if (!v) return null;
  return (
    <div className={`plate party ${acting ? 'acting' : ''} ${v.down ? 'down' : ''} ${v.health / unit.maxHealth < 0.3 && !v.down ? 'danger' : ''}`} data-testid={`hud-${unit.id}`}>
      <Portrait art={unit.art} side="player" size={52} />
      <div className="plate-body">
        <div className="plate-name">{unit.name}</div>
        <Bar kind="hp" now={v.health} max={unit.maxHealth} extra={v.guard} />
        <Bar kind="sp" now={v.spirit} max={unit.maxSpirit} />
        <StatusRow shown={v} side="down" />
      </div>
    </div>
  );
}

export function EnemyPlate({ unit, acting, onClick, est }: { unit: Unit; acting: boolean; onClick: () => void; est?: Estimate }) {
  const v = useBattleView((s) => s.units[unit.id]);
  if (!v || v.down) return null;
  const role = ROLE_INFO[unit.role ?? 'striker'];
  return (
    <div className={`plate enemy ${unit.isBoss ? 'boss' : ''} ${acting ? 'acting' : ''}`} data-testid={`hud-${unit.id}`} onClick={onClick}>
      <div className="plate-body">
        <div className="plate-name">
          <Tip side="down" className="role" tip={<><b>{role.label}</b>{role.text}{unit.armor > 0 && <em>Armor: takes {Math.round(unit.armor * 100)}% less damage until staggered.</em>}</>}>{role.label}</Tip>
          {unit.name}
        </div>
        <Bar kind="hp" now={v.health} max={unit.maxHealth} extra={v.guard} loss={est ? Math.max(0, est.damage - v.guard) : 0} />
        <div className="plate-foot"><StatusRow shown={v} side="down" /><Pips left={v.footing} max={v.maxFooting} taken={est?.impact} /></div>
      </div>
      <Portrait art={unit.art} paint={paintId(unit)} side="enemy" size={unit.isBoss ? 58 : 42} />
    </div>
  );
}

const INTENT_ICON: Record<IntentKind, IconId> = { attack: 'slash', heavy: 'power', windup: 'charge', curse: 'skull', heal: 'heal', guard: 'shield', buff: 'roar', summon: 'summon', staggered: 'rampage', unsure: 'wind' };
const INTENT_WORD: Record<IntentKind, string> = { attack: 'Attack', heavy: 'Heavy blow, now', windup: 'Winding up: lands the turn after', curse: 'Hinder', heal: 'Heal', guard: 'Defend', buff: 'Strengthen', summon: 'Call for help', staggered: 'Staggered', unsure: 'Unsure' };

export function IntentBadge({ battle, unit }: { battle: BattleState; unit: Unit }) {
  const targetId = intentTarget(battle, unit);
  const v: IntentView = viewIntent(battle, unit, targetId);
  const target = v.targetId ? battle.units[v.targetId] : undefined;
  // Someone may already be standing in the way.
  const covered = target?.id === 'mahery' && !v.all && target.statuses.some((s) => s.id === 'standTogether') && battle.units.companion.health > 0;
  const seen = covered ? battle.units.companion : target;
  return (
    <Tip side="down" className={`intent intent-${v.kind} ${v.lethal ? 'lethal' : ''}`} tip={<><b>{v.name}</b><em>{INTENT_WORD[v.kind]}{v.all ? ' · both of you' : seen ? ` · ${seen.name}` : ''}</em>{v.summary}{v.lethal && <strong>This would bring {seen ? seen.name : 'someone'} down.</strong>}</>}>
      <Glyph icon={INTENT_ICON[v.kind]} />
      {v.damage !== undefined && <span className="intent-n">{v.damage}{v.hits && v.hits > 1 ? <small>×{v.hits}</small> : null}</span>}
      {v.all ? <span className="intent-all">all</span> : seen && seen.id !== unit.id ? <Portrait art={seen.art} paint={paintId(seen)} side={seen.side} size={22} /> : null}
    </Tip>
  );
}
