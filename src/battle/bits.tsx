import { paintId } from '../components/Paint';
import type { ReactNode } from 'react';
import { ROLE_INFO, STATUS_INFO } from '../data/glossary';
import type { IconId } from '../data/types';
import { statusLabel, type BattleState, type Unit } from '../engine/combat';
import { viewIntent, type IntentKind, type IntentView } from '../engine/ai';
import { intentTarget } from '../engine/combat';
import { useBattleView, type ShownUnit } from '../state/battleView';
import { AbilityIcon, hasAbilityArt } from '../components/AbilityIcon';
import { Glyph } from '../components/Icon';
import { StatusGlyph } from '../components/StatusGlyph';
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
            <StatusGlyph id={st.id} />
            {st.stacks && st.stacks > 1 ? <i>{st.stacks}</i> : lasting ? <i>{st.remainingTurns}</i> : null}
          </Tip>
        );
      })}
    </span>
  );
}

const Bar = ({ kind, now, max, extra = 0 }: { kind: string; now: number; max: number; extra?: number }) => (
  <span className={`bar ${kind}`}>
    <span className="ghost" style={{ width: `${(100 * Math.max(0, now)) / max}%` }} />
    <span className="fill" style={{ width: `${(100 * Math.max(0, now)) / max}%` }} />
    {extra > 0 && <span className="guard" style={{ width: `${Math.min(100, (100 * extra) / max)}%` }} />}
    <span className="num">{Math.round(now)}<small>/{max}</small>{extra > 0 && <b>+{extra}</b>}</span>
  </span>
);

export function Pips({ left, max }: { left: number; max: number }) {
  return <span className="pips" aria-label={`Footing ${left} of ${max}`}>{Array.from({ length: max }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}</span>;
}

export function PartyPlate({ unit, acting, yours }: { unit: Unit; acting: boolean; yours: boolean }) {
  const v = useBattleView((s) => s.units[unit.id]);
  if (!v) return null;
  return (
    <div className={`plate party ${acting ? 'acting' : ''} ${v.down ? 'down' : ''} ${v.health / unit.maxHealth < 0.3 && !v.down ? 'danger' : ''}`} data-testid={`hud-${unit.id}`}>
      <Portrait art={unit.art} side="player" size={52} />
      <div className="plate-body">
        <div className="plate-name">{unit.name}{yours && <i className="yours">You</i>}</div>
        <Bar kind="hp" now={v.health} max={unit.maxHealth} extra={v.guard} />
        <Bar kind="sp" now={v.spirit} max={unit.maxSpirit} />
        <StatusRow shown={v} side="down" />
      </div>
    </div>
  );
}

export function EnemyPlate({ unit, acting, onClick }: { unit: Unit; acting: boolean; onClick: () => void }) {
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
        <Bar kind="hp" now={v.health} max={unit.maxHealth} extra={v.guard} />
        <div className="plate-foot"><StatusRow shown={v} side="down" /><Pips left={v.footing} max={v.maxFooting} /></div>
      </div>
      <Portrait art={unit.art} paint={paintId(unit)} side="enemy" size={unit.isBoss ? 58 : 42} />
    </div>
  );
}

const WEIGHT = { 1: 'A light hit', 2: 'A solid hit', 3: 'A crushing hit' } as const;
const INTENT_ICON: Record<IntentKind, IconId> = { attack: 'slash', heavy: 'power', windup: 'charge', curse: 'skull', heal: 'heal', guard: 'shield', buff: 'roar', summon: 'summon', staggered: 'rampage', unsure: 'wind' };
const INTENT_WORD: Record<IntentKind, string> = { attack: 'Attack', heavy: 'Heavy blow, now', windup: 'Winding up: lands the turn after', curse: 'Hinder', heal: 'Heal', guard: 'Defend', buff: 'Strengthen', summon: 'Call for help', staggered: 'Staggered', unsure: 'Unsure' };

export function IntentBadge({ battle, unit }: { battle: BattleState; unit: Unit }) {
  const targetId = intentTarget(battle, unit);
  const v: IntentView = viewIntent(unit, targetId);
  const target = v.targetId ? battle.units[v.targetId] : undefined;
  // Someone may already be standing in the way.
  const covered = target?.id === 'mahery' && !v.all && target.statuses.some((s) => s.id === 'standTogether') && battle.units.companion.health > 0;
  const seen = covered ? battle.units.companion : target;
  const pictured = !!v.id && hasAbilityArt(v.id);
  return (
    <Tip side="down" className={`intent intent-${v.kind}`} tip={<><b>{v.name}</b><em>{INTENT_WORD[v.kind]}{v.all ? ' · both of you' : seen ? ` · ${seen.name}` : ''}</em>{v.power && <em>{WEIGHT[v.power]}</em>}{v.summary}</>}>
      {pictured ? <span className="intent-art"><AbilityIcon id={v.id!} />{v.kind !== 'attack' && <Glyph icon={INTENT_ICON[v.kind]} />}</span> : <Glyph icon={INTENT_ICON[v.kind]} />}
      {v.power && <span className="intent-n" aria-label={WEIGHT[v.power]}>{Array.from({ length: v.power }, (_, i) => <i key={i} />)}{v.hits && v.hits > 1 ? <small>×{v.hits}</small> : null}</span>}
      {v.all ? <span className="intent-all">all</span> : seen && seen.id !== unit.id ? <Portrait art={seen.art} paint={paintId(seen)} side={seen.side} size={22} /> : null}
    </Tip>
  );
}
