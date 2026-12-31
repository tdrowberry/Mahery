import type { Effect, StatusId, TargetRule } from '../data/types';

// Plain-language text for skills, written from the numbers themselves so a tooltip can never
// disagree with what the skill does.

const pct = (n: number) => `${Math.round(n * 100)}%`;
const turns = (n: number) => `${n} turn${n === 1 ? '' : 's'}`;
const ATTR = { strength: 'Strength', instinct: 'Instinct', vitality: 'Vitality' } as const;

const STATUS_WORD: Partial<Record<StatusId, string>> = {
  poison: 'Poison', bleed: 'Bleed', weaken: 'Weaken', speedDown: 'Slow', marked: 'Mark', rot: 'Rot',
};

function who(target: TargetRule, enemySide: boolean) {
  switch (target) {
    case 'self': return 'yourself';
    case 'friend': return enemySide ? 'itself or an ally' : 'yourself or your ally';
    case 'anyone': return 'them';
    case 'ally': return enemySide ? 'an ally' : 'your ally';
    case 'allAllies': return 'all allies';
    case 'allEnemies': return enemySide ? 'both of you' : 'every enemy';
    default: return 'the target';
  }
}

/** Who a status lands on, where the ability itself is aimed at someone else. */
const onSelf = (e: Effect, target: TargetRule, enemySide: boolean) => !enemySide && e.kind === 'status' && e.target === 'self' && target !== 'self';

function one(e: Effect, target: TargetRule, enemySide: boolean): string {
  const t = who(target, enemySide);
  switch (e.kind) {
    case 'damage': {
      const times = e.hits && e.hits > 1 ? ` ${e.hits} times` : '';
      const all = target === 'allEnemies' ? ` to ${t}` : '';
      let s = `Deal ${pct(e.multiplier)} ${ATTR[e.scaling]} damage${all}${times}${e.alone ? ` (${pct(e.alone)} if only one is left)` : ''}`;
      if (e.bonusVsStatus) {
        const word = { weaken: 'per stack of Weaken', bleed: 'per stack of Bleed', poison: 'per stack of Poison', staggered: 'if the target is Staggered', speedDown: 'if the target is Slowed', marked: 'if the target is Marked' }[e.bonusVsStatus.status as string] ?? `against ${e.bonusVsStatus.status}`;
        s += `, +${pct(e.multiplier * e.bonusVsStatus.multiplier)} ${word}`;
      }
      if (e.execute) s += `, +${pct(e.multiplier * e.execute.bonus)} under ${pct(e.execute.belowPct)} Health`;
      if (e.ignoreGuardPct) s += e.ignoreGuardPct >= 1 ? ', ignoring shields' : `, ignoring ${pct(e.ignoreGuardPct)} of shields`;
      if (e.spendGuardPct) s += `, plus ${pct(e.spendGuardPct)} of the shield you are holding, which is spent`;
      if (e.drainPct) s += `, and drain ${pct(e.drainPct)} of it as Health`;
      return s;
    }
    case 'heal': return `heal ${t} for ${pct(e.multiplier)} ${ATTR[e.scaling]}${e.overflow ? '. What a full Health bar cannot take is added to the shield for 2 turns' : ''}`;
    case 'restoreSpirit': return `restore ${e.amount} Spirit${target === 'friend' ? ' to whoever is healed' : ''}`;
    case 'shield': return `give ${t} a shield of ${pct(e.multiplier)} ${ATTR[e.scaling]} for ${turns(e.duration)}${e.adds ? ', on top of the one already up' : ''}${e.feeds ? `. ${e.feeds < 1 ? `${pct(e.feeds)} of what` : 'Whatever'} is left of it then becomes Health` : ''}`;
    case 'cleanse': return e.only ? `clear ${e.only.map((s) => STATUS_WORD[s] ?? s).join(' and ')}` : e.pass ? 'clear every negative effect and put it on the first enemy' : 'clear every negative effect';
    case 'rupture': return `every Bleed and Poison on it does all its remaining damage at once, times ${e.multiplier}`;
    case 'purge': return 'strip its shield and buffs';
    case 'stealSpirit': return `steal ${e.amount} Spirit`;
    case 'stunIf': return !enemySide ? `+3 Impact if the target was already ${e.status === 'speedDown' ? 'Slowed' : e.status}` : `Stun a target that is already ${e.status === 'speedDown' ? 'Slowed' : 'marked by it'}`;
    case 'interrupt': return `+${e.impact} Impact against an enemy winding up`;
    case 'summon': return `call ${e.count === 1 ? 'another fighter' : `${e.count} more fighters`}`;
    case 'revive': return `a fallen ally stands back up at ${pct(e.pct)} Health`;
    case 'bond': return `+${e.amount} Bond`;
    case 'status': {
      const over = ` for ${turns(e.duration)}`;
      switch (e.status) {
        case 'poison': case 'bleed':
          return `${STATUS_WORD[e.status]} for ${pct(e.magnitude)} ${ATTR[e.scaling ?? 'strength']} a turn over ${turns(e.duration)} (stacks 3 times${e.perHit ? ', one stack for each hit that lands' : ''})`;
        case 'weaken': return `Weaken: ${pct(e.magnitude)} less Strength${over} (stacks 3 times)`;
        case 'speedDown': return `Slow: ${pct(e.magnitude)} less Speed and no dodging${over}`;
        case 'marked': return `Mark: ${target === 'self' ? 'you take' : target === 'allEnemies' ? 'every enemy takes' : 'the target takes'} ${pct(e.magnitude)} more damage${over}${e.alone ? ` (${pct(e.alone)} if only one is left)` : ''}`;
        case 'rot': return `Rot: healing is cut by ${pct(e.magnitude)}${over}`;
        case 'strengthUp': return `+${pct(e.magnitude)} Strength${over}`;
        case 'instinctUp': return `+${pct(e.magnitude)} Instinct${over}`;
        case 'speedUp': return `+${pct(e.magnitude)} Speed${over}`;
        case 'regen': return `regain ${pct(e.magnitude)} ${ATTR[e.scaling ?? 'instinct']} a turn${over}`;
        case 'blur': return `Blur: the next ${e.magnitude === 1 ? 'single hit misses' : `${e.magnitude} single hits miss`}`;
        case 'protect': return `stand in front of allies and take hits meant for them${over}`;
        case 'brace': return 'Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact';
        case 'thorns': return `throw ${pct(e.magnitude)} of each blow back${over}`;
        case 'frenzy': return `your attacks heal you for ${pct(e.magnitude)} of their damage${over}${e.extra ? `, but you take ${pct(e.extra)} more` : ''}`;
        case 'undying': return `cannot fall below 1 Health${over}`;
        case 'armor': return `take ${pct(e.magnitude)} less damage${over}, until staggered`;
        case 'standTogether': return 'every single-target hit aimed at Mahery strikes the companion instead, until its next turn';
        case 'resolve': return `take ${pct(e.magnitude)} less damage and reflect ${pct(e.extra ?? 0)} of it${over}`;
        case 'stun': return 'Stun the target';
        default: return `${e.status}${over}`;
      }
    }
    case 'special': {
      const p = e.params ?? {};
      switch (e.key) {
        case 'rampage': return `deal ${pct(p.base ?? 1)} Strength damage, plus up to ${pct(p.bonus ?? 1.5)} more the lower your Health`;
        case 'guaranteedCrit': return `deal ${pct(p.multiplier ?? 1.2)} Strength damage, always critical`;
        case 'splashBehind': return `deal ${pct(p.multiplier ?? 0.5)} Strength damage to another enemy${p.alone ? `, or ${pct(p.alone)} more to this one if it is alone` : ''}`;
        case 'allyStrikes': return `your companion then strikes the Marked or most wounded enemy for ${pct(p.multiplier ?? 1)} of its Strength`;
        case 'hasten': return `your other abilities are ready ${turns(p.turns ?? 1)} sooner`;
        default: return '';
      }
    }
  }
}

export function describe(effects: Effect[], target: TargetRule, opts: { free?: boolean; windup?: boolean; enemySide?: boolean } = {}): string {
  const say = (list: Effect[]) => {
    const parts = list.map((e) => { const s = one(e, target, !!opts.enemySide); return s && onSelf(e, target, !!opts.enemySide) ? `on yourself: ${s}` : s; }).filter(Boolean);
    return parts.length ? parts.map((p) => p[0].toUpperCase() + p.slice(1)).join('. ') + '.' : '';
  };
  let s = target === 'anyone' ? `On an enemy: ${say(effects.filter((e) => e.on !== 'friend'))} On a friend: ${say(effects.filter((e) => e.on !== 'foe'))}` : say(effects);
  if (target === 'allAllies' && effects.every((e) => e.kind === 'status')) s = `You and your ally: ${s}`;
  if (opts.windup) s = `Winds up for a turn, then: ${s[0].toLowerCase()}${s.slice(1)}`;
  if (opts.free) s += ' Does not end the turn.';
  return s;
}
