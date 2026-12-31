import { describe, expect, it } from 'vitest';
import {
  advance, aliveEnemies, BOND_FULL, canSwapNow, getStatus, hasStatus, isStaggered, playerBondStrike, playerSelectUnit, playerUseSkill, playerWait, turnOrder, type BattleState,
} from '../combat';
import { applyVariance, critChance, DAMAGE_VARIANCE, evasionChance, maxHealth, maxSpirit } from '../formulas';
import { planTurn } from '../planner';
import { createRng } from '../rng';
import { dummy, fight, flat, lost, strike, typically, until } from './helpers';

const FOE = 'dummy_0';
const mine = (s: BattleState) => flat(until(s, 'mahery'));
const windup = strike({ id: 'crush', name: 'Crush', windup: true, effects: [{ kind: 'damage', scaling: 'strength', multiplier: 3 }] });

describe('formulas', () => {
  it('turn attributes into Health, Spirit and chances, with sensible limits', () => {
    const a = { vitality: 10, strength: 12, instinct: 8, speed: 10 };
    expect(maxHealth(a)).toBe(100);
    expect(maxSpirit(a)).toBe(44);
    expect(critChance(500)).toBe(0.5);
    expect(evasionChance(500)).toBe(0.3);
    for (const roll of [0, 0.5, 0.999]) expect(Math.abs(applyVariance(100, roll) - 100)).toBeLessThanOrEqual(100 * DAMAGE_VARIANCE + 0.001);
  });
  it('luck is the same for the same seed', () => {
    const a = createRng(42), b = createRng(42);
    for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
  });
});

describe('turns', () => {
  it('go fastest first, and Mahery and the companion both act every round', () => {
    const s = fight({ enemies: [dummy({ id: 'quick', attributes: { vitality: 5, strength: 1, instinct: 1, speed: 30 } }), dummy()] });
    expect(turnOrder(s)).toEqual(['quick_0', 'mahery', 'companion', 'dummy_1']);
    const acted: string[] = [];
    let t = s;
    while (t.round < 2) {
      t = t.phase === 'playerTurn' ? playerWait(t) : advance(t);
      if (t.round < 2 && t.currentActor && acted[acted.length - 1] !== t.currentActor) acted.push(t.currentActor);
    }
    expect(acted).toEqual(['quick_0', 'mahery', 'companion', 'dummy_1']);
  });
  it('move one beat at a time, and never change the state they were given', () => {
    const s = fight();
    const before = JSON.stringify(s);
    const next = advance(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(next.beat).toBe(s.beat + 1);
    const cast = playerUseSkill(until(s, 'mahery'), 'bear.basicStrike', FOE);
    expect(cast.events[0]).toMatchObject({ t: 'act', unit: 'mahery' });
  });
  it('planning a turn does not touch the real fight', () => {
    const s = until(fight({ enemies: [dummy(), dummy()] }), 'mahery');
    const before = JSON.stringify(s);
    planTurn(s, 'mahery');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('waiting gives back some Spirit', () => {
    const s = mine(fight());
    s.units.mahery.spirit = 10;
    expect(playerWait(s).units.mahery.spirit).toBe(17);
  });
});

describe('what is allowed', () => {
  it('refuses a move without the Spirit, still cooling down, aimed at nobody, or not equipped', () => {
    let s = mine(fight());
    s.units.mahery.spirit = 0;
    expect(playerUseSkill(s, 'bear.powerStrike', FOE).lastError).toMatch(/Not enough Spirit/);
    s.units.mahery.spirit = 40;
    expect(playerUseSkill(s, 'bear.powerStrike', 'mahery').lastError).toMatch(/no one that move can reach/);
    expect(playerUseSkill(s, 'moose.unique', FOE).lastError).toMatch(/not equipped/);
    s = mine(playerUseSkill(s, 'bear.powerStrike', FOE));
    expect(playerUseSkill(s, 'bear.powerStrike', FOE).lastError).toMatch(/ready in 2 turns/);
    s = mine(playerWait(s));
    s = mine(playerWait(s));
    expect(playerUseSkill(s, 'bear.powerStrike', FOE).lastError).toBeNull();
  });
  it('a refused move costs nothing and keeps the turn', () => {
    const s = mine(fight());
    const no = playerUseSkill(s, 'bear.powerStrike', 'mahery');
    expect([no.phase, no.currentActor, no.units.mahery.spirit]).toEqual(['playerTurn', 'mahery', s.units.mahery.spirit]);
  });
  it('a free move leaves the turn open', () => {
    const s = playerUseSkill(mine(fight()), 'bear.quickStrike');
    expect([s.phase, s.currentActor]).toEqual(['playerTurn', 'mahery']);
  });
});

describe('conditions', () => {
  const give = (s: BattleState, on: string, id: 'poison' | 'marked' | 'rot' | 'blur' | 'regen' | 'speedDown', magnitude: number) => {
    s.units[on].statuses.push({ id, remainingTurns: 3, magnitude, sourceId: FOE, fresh: false, stacks: id === 'poison' ? 1 : undefined });
    return s;
  };
  it('Bleed hurts every turn and stacks three times, no more', () => {
    let s = mine(fight({ solo: true }));
    for (let i = 0; i < 5; i++) {
      s.units.mahery.cooldowns = {}; s.units.mahery.spirit = 40; s.units[FOE].statuses.forEach((x) => { x.remainingTurns = 5; });
      s = mine(playerUseSkill(s, 'bear.rendingClaw', FOE));
    }
    const bleed = getStatus(s.units[FOE], 'bleed')!;
    expect(bleed.stacks).toBe(3);
    expect(bleed.magnitude).toBeCloseTo(15);
  });
  it('Weaken lowers the damage an enemy does', () => {
    const s = mine(fight());
    const weak = playerUseSkill(s, 'bear.weaken', FOE);
    expect(getStatus(weak.units[FOE], 'weaken')!.magnitude).toBeCloseTo(0.18);
  });
  it('Power Strike hits harder for every stack of Weaken', () => {
    const s = mine(fight());
    const plain = typically(s, 'bear.powerStrike', FOE);
    s.units[FOE].statuses.push({ id: 'weaken', remainingTurns: 3, magnitude: 0.5, stacks: 3, sourceId: 'mahery', fresh: false });
    expect(typically(s, 'bear.powerStrike', FOE) / plain).toBeCloseTo(1 + 3 * 0.34, 1);
  });
  it('a shield takes the damage first', () => {
    const s = mine(fight());
    s.units[FOE].statuses.push({ id: 'guard', remainingTurns: 3, magnitude: 15, sourceId: FOE, fresh: false });
    const hit = playerUseSkill(s, 'bear.basicStrike', FOE);
    expect(hit.units[FOE].health).toBeGreaterThanOrEqual(1000 - 10);
    expect(hasStatus(hit.units[FOE], 'guard')).toBe(false);
  });
  it('Marked raises damage taken; Blur makes single hits miss and is used up', () => {
    const plain = typically(mine(fight()), 'bear.basicStrike', FOE);
    expect(typically(give(mine(fight()), FOE, 'marked', 0.5), 'bear.basicStrike', FOE) / plain).toBeCloseTo(1.5, 1);
    const before = give(mine(fight()), FOE, 'blur', 1), blurred = playerUseSkill(before, 'bear.basicStrike', FOE);
    expect(lost(before, blurred, FOE)).toBe(0);
    expect(hasStatus(blurred.units[FOE], 'blur')).toBe(false);
  });
  it('Rot cuts healing, and Second Wind clears Poison', () => {
    const hurt = (rot: boolean) => {
      const s = mine(fight());
      s.units.mahery.health = 20;
      give(s, 'mahery', 'poison', 9);
      if (rot) give(s, 'mahery', 'rot', 0.5);
      return playerUseSkill(s, 'bear.secondWind');
    };
    expect(hurt(false).units.mahery.health).toBe(40);
    expect(hurt(true).units.mahery.health).toBe(30);
    expect(hasStatus(hurt(false).units.mahery, 'poison')).toBe(false);
  });
});

describe('footing', () => {
  it('comes off with Impact, and at zero the enemy is Staggered: it loses its turn and takes half as much again', () => {
    let s = mine(fight({ solo: true, enemies: [dummy({ footing: 2 })] }));
    const plain = typically(s, 'bear.basicStrike', FOE);
    s = playerUseSkill(s, 'bear.powerStrike', FOE);
    expect(isStaggered(s.units[FOE])).toBe(true);
    expect(typically(s, 'bear.basicStrike', FOE) / plain).toBeCloseTo(1.5, 1);
    const hp = [s.units.mahery.health, s.units.companion.health];
    s = until(s, 'mahery');
    expect([s.units.mahery.health, s.units.companion.health]).toEqual(hp);
    expect([isStaggered(s.units[FOE]), s.units[FOE].footing]).toEqual([false, 2]);
  });
  it('a stagger breaks a blow that was being wound up', () => {
    let s = mine(fight({ enemies: [dummy({ footing: 4, moves: [windup] })] }));
    s = mine(playerWait(s));
    expect(hasStatus(s.units[FOE], 'charging')).toBe(true);
    s = playerUseSkill(s, 'bear.hamstring', FOE);
    expect(s.events.find((e) => e.t === 'stagger')).toMatchObject({ unit: FOE, cancelled: 'Crush' });
    expect(s.units[FOE].charged).toBeUndefined();
  });
  it('bracing for a heavy blow softens it and throws the attacker off balance', () => {
    const take = (brace: boolean) => {
      let s = mine(fight({ solo: true, enemies: [dummy({ moves: [windup] })] }));
      s = mine(playerWait(s));
      s.units[FOE].charged!.targetId = 'mahery'; s.units[FOE].intent!.targetId = 'mahery';
      s = brace ? playerUseSkill(s, 'bear.guardStance') : playerWait(s);
      const after = mine(s);
      const hit = [s, after].flatMap((x) => x.log).filter((l) => /Dummy hits Mahery/.test(l.text)).pop()!.text;
      return { footing: after.units[FOE].footing, hit, lost: s.units.mahery.health - after.units.mahery.health };
    };
    const open = take(false), ready = take(true);
    expect(ready.lost).toBeLessThan(open.lost * 0.5);
    expect(open.footing - ready.footing).toBe(3);
  });
  it('a leader is harder to break each time, and beasts do not get tougher footing on Heroic', () => {
    let s = mine(fight({ enemies: [dummy({ isBoss: true, footing: 2 })] }));
    s = mine(playerUseSkill(s, 'bear.powerStrike', FOE));
    expect(s.units[FOE].maxFooting).toBe(3);
    expect(fight({ difficulty: 'heroic', enemies: [dummy({ role: 'beast', footing: 3 }), dummy({ footing: 3 })] }).units).toMatchObject({ dummy_0: { maxFooting: 3 }, dummy_1: { maxFooting: 4 } });
  });
});

describe('standing in front', () => {
  it('Stand Together: the companion takes the hit meant for Mahery, and whatever comes with it', () => {
    const bite = strike({ effects: [{ kind: 'damage', scaling: 'strength', multiplier: 1 }, { kind: 'status', status: 'poison', duration: 3, magnitude: 4, target: 'target' }] });
    let s = flat(until(fight({ play: 'companion', enemies: [dummy({ moves: [bite] })] }), 'companion'));
    const id = s.units.companion.skills.find((k) => k?.effects.some((e) => e.kind === 'status' && e.status === 'standTogether'))!.id;
    s.units[FOE].intent = { moveId: 'fang', targetId: 'mahery' };
    const hp = s.units.mahery.health;
    s = playerUseSkill(s, id); // costs no turn
    s = playerWait(s);
    while (!s.events.some((e) => e.t === 'hit')) s = advance(s);
    expect(s.units.mahery.health).toBe(hp);
    expect(hasStatus(s.units.companion, 'poison')).toBe(true);
    expect(hasStatus(s.units.mahery, 'poison')).toBe(false);
  });
  it('a Guarding enemy takes single hits for the others until it is staggered, but not blows that hit everyone', () => {
    const s = mine(fight({ animal: 'buffalo', enemies: [dummy({ id: 'wall' }), dummy({ id: 'soft' })] }));
    s.units.wall_0.statuses.push({ id: 'protect', remainingTurns: 9, magnitude: 1, sourceId: 'wall_0', fresh: false });
    const single = playerUseSkill(s, 'buffalo.basicStrike', 'soft_1');
    expect(lost(s, single, 'soft_1')).toBe(0);
    expect(lost(s, single, 'wall_0')).toBeGreaterThan(0);
    const area = playerUseSkill(s, 'buffalo.unique', 'soft_1');
    expect(lost(s, area, 'soft_1')).toBeGreaterThan(0);
  });
});

describe('the Bond', () => {
  it('fills by fighting, strikes with both fighters at once, and starts over', () => {
    let s = mine(fight());
    expect(playerBondStrike(s, FOE).lastError).toMatch(/not full/);
    expect(playerUseSkill(s, 'bear.basicStrike', FOE).bond).toBeGreaterThan(0);
    s.bond = BOND_FULL;
    const hit = playerBondStrike(s, FOE);
    expect(hit.bond).toBe(0);
    expect(hit.events.filter((e) => e.t === 'act').map((e) => e.t === 'act' && e.unit)).toEqual(['mahery', 'companion']);
    expect(s.units[FOE].footing - hit.units[FOE].footing).toBe(6);
    s.units.companion.health = 0;
    expect(playerBondStrike(s, FOE).lastError).toMatch(/is down/);
  });
});

describe('falling and rising', () => {
  it('the fight goes on without the companion, Rally brings it back, and losing Mahery ends it', () => {
    let s = mine(fight());
    s.units.companion.health = 0;
    s = mine(playerWait(s));
    expect(s.phase).toBe('playerTurn');
    s = playerUseSkill(s, 'bear.rally', 'companion');
    expect(s.units.companion.health).toBeGreaterThan(0);
    s = mine(s);
    s.units.mahery.health = 1;
    s.units[FOE].intent = { moveId: 'fang', targetId: 'mahery' };
    s.units.companion.health = 0;
    expect(until(playerWait(s)).phase).toBe('defeat');
  });
  it('winning needs every enemy down', () => {
    let s = mine(fight({ enemies: [dummy({ health: 1 }), dummy({ health: 1 })] }));
    s = playerUseSkill(s, 'bear.basicStrike', 'dummy_0');
    expect(aliveEnemies(s)).toHaveLength(1);
    s = playerUseSkill(until(s), s.units.companion.skills[0]!.id, 'dummy_1');
    expect(s.phase).toBe('victory');
  });
  it('a leader changes its ways partway down, shaking off what was put on it', () => {
    const s = mine(fight({ enemies: [dummy({ isBoss: true, health: 100, moves: [strike(), strike({ id: 'rage' })], pattern: ['fang'], phases: [{ atPct: 0.9, name: 'Fury', line: 'Enough.', effects: [{ kind: 'status', status: 'strengthUp', duration: 9, magnitude: 0.5 }], pattern: ['rage'] }] })] }));
    const hit = playerUseSkill(s, 'bear.basicStrike', FOE);
    expect(hit.events.find((e) => e.t === 'phase')).toMatchObject({ unit: FOE, name: 'Fury', line: 'Enough.' });
    expect(hit.units[FOE].intent?.moveId).toBe('rage');
    expect(hasStatus(hit.units[FOE], 'strengthUp')).toBe(true);
  });
});

describe('playing one of the two', () => {
  const doer = (s: BattleState) => s.events.find((e) => e.t === 'act');
  it('you only ever have one of them in a round, and the other acts by itself', () => {
    for (const play of ['mahery', 'companion'] as const) {
      const other = play === 'mahery' ? 'companion' : 'mahery';
      let s = fight({ play }), mineTurns = 0;
      const alone = new Set<string>();
      while (s.round < 5) {
        if (s.phase === 'playerTurn') { expect(s.currentActor).toBe(play); mineTurns++; s = playerWait(s); continue; }
        s = advance(s);
        const a = doer(s);
        if (a?.t === 'act' && !s.enemyIds.includes(a.unit)) alone.add(a.unit);
      }
      expect(mineTurns).toBe(4);
      expect([...alone]).toEqual([other]);
    }
  });
  it('changing before either has moved hands over this round; afterwards it waits for the next', () => {
    let s = until(fight(), 'mahery');
    expect(canSwapNow(s)).toBe(true);
    s = playerSelectUnit(s, 'companion');
    expect([s.activeId, s.phase]).toEqual(['companion', 'enemyTurn']);
    const seen: string[] = [];
    s = until(s, 'companion', (_, b) => { const a = doer(b); if (a?.t === 'act') seen.push(a.unit); });
    expect(seen).toEqual(['mahery']);
    // Mahery has already moved, so he cannot be taken over now
    expect(canSwapNow(s)).toBe(false);
    s = playerSelectUnit(s, 'mahery');
    expect([s.activeId, s.nextId, s.currentActor, s.phase]).toEqual(['companion', 'mahery', 'companion', 'playerTurn']);
    s = until(playerWait(s));
    expect([s.round, s.currentActor]).toEqual([2, 'mahery']);
  });
  it('a free move counts as moving', () => {
    const s = playerUseSkill(mine(fight()), 'bear.quickStrike');
    expect([s.phase, canSwapNow(s)]).toEqual(['playerTurn', false]);
  });
  it('if the one you are playing falls, you are Mahery again', () => {
    let s = until(fight({ play: 'companion' }), 'companion');
    s.units.companion.health = 0;
    expect(playerSelectUnit(s, 'companion').lastError).toMatch(/is down/);
    s = until({ ...s, phase: 'enemyTurn', currentActor: null });
    expect([s.currentActor, s.activeId]).toEqual(['mahery', 'mahery']);
  });
  it('the stance changes what the other one does, and it does not always do the same thing', () => {
    const did = (stance: 'aggressive' | 'balanced' | 'support') => {
      const kinds: Record<string, number> = {};
      let attacks = 0, total = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const s = fight({ stance, seed, animal: 'wolf' });
        s.units.mahery.health *= 0.6; s.units.companion.health *= 0.7;
        until(playerWait(until(s, 'mahery')), 'mahery', (_, b) => {
          const a = doer(b);
          if (a?.t !== 'act' || a.unit !== 'companion') return;
          total++; kinds[a.skill.id] = (kinds[a.skill.id] ?? 0) + 1;
          if (b.events.some((e) => e.t === 'hit' && e.from === 'companion')) attacks++;
        });
      }
      return { share: attacks / total, kinds: Object.keys(kinds).length };
    };
    const attack = did('aggressive'), defence = did('support');
    expect(attack.share).toBeGreaterThan(defence.share + 0.3);
    expect(attack.kinds).toBeGreaterThan(1);
    expect(defence.kinds).toBeGreaterThan(1);
  });
});

describe('the same attack twice running', () => {
  it('does a quarter less, until something else comes between', () => {
    let s = mine(fight());
    const plain = typically(s, 'bear.basicStrike', FOE);
    s = playerUseSkill(s, 'bear.basicStrike', FOE);
    expect(s.events.find((e) => e.t === 'hit')).not.toMatchObject({ seen: true });
    s = mine(s);
    s.units[FOE].statuses = []; s.units.mahery.statuses = [];
    expect(typically(s, 'bear.basicStrike', FOE) / plain).toBeCloseTo(0.75, 1);
    expect(playerUseSkill(s, 'bear.basicStrike', FOE).events.find((e) => e.t === 'hit')).toMatchObject({ seen: true });
    s = mine(playerWait(s));
    s.units[FOE].statuses = []; s.units.mahery.statuses = [];
    expect(typically(s, 'bear.basicStrike', FOE) / plain).toBeCloseTo(1, 1);
  });
});
