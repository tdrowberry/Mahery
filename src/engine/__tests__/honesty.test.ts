import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER } from '../../data/animals';
import { ENCOUNTERS } from '../../data/encounters';
import { getEnemy } from '../../data/enemies';
import { viewIntent } from '../ai';
import { advance, aliveEnemies, createBattle, hasStatus, intentTarget, isBattleOver, isStaggered, playerUseSkill, usual, validTargets, type BattleState } from '../combat';
import { createRng } from '../rng';
import { STAGE_LEVEL, takeTurn, typicalSetup } from '../simulate';
import { fight, flat, lost, until } from './helpers';

// The player is not told what a blow will come to, so what they are told has to be true: the move an
// enemy announces is the one it makes, at whom it said, and a move's usual band is where it lands
// when nothing is in play.

describe('what an enemy shows is what it does', () => {
  it.each([1, 2, 3, 4, 5, 6])('in every fight of chapter %i', (chapter) => {
    let hits = 0;
    for (const enc of ENCOUNTERS.filter((e) => e.chapter === chapter)) for (const seed of [3, 4]) {
      const rng = createRng(seed);
      let s: BattleState = flat(createBattle({ encounterId: enc.id, ...typicalSetup(ANIMAL_ORDER[(enc.stage * 3 + seed) % 11], STAGE_LEVEL[enc.id], chapter), enemies: enc.enemyIds.map(getEnemy), seed }));
      for (let i = 0; i < 160 && !isBattleOver(s); i++) {
        if (s.phase === 'playerTurn') { s = flat(takeTurn(s, 'careless', rng)); continue; }
        const before = s;
        s = flat(advance(s));
        const act = s.events.find((e) => e.t === 'act');
        if (act?.t !== 'act' || !before.enemyIds.includes(act.unit) || before.round !== s.round) continue;
        const u = before.units[act.unit], target = intentTarget(before, u), seen = viewIntent(u, target);
        expect(act.skill.id, `${enc.id} ${u.name}`).toBe(u.intent!.moveId);
        expect(isStaggered(u)).toBe(false);
        expect(Object.keys(seen), 'no number is given away').not.toContain('damage');
        if (seen.kind !== 'attack' && seen.kind !== 'heavy') continue;
        expect([1, 2, 3]).toContain(seen.power);
        const covered = target === 'mahery' && hasStatus(before.units.mahery, 'standTogether');
        const on = seen.all ? 'mahery' : covered ? 'companion' : target!;
        const struck = s.events.filter((e) => e.t === 'hit' && e.from === act.unit).map((e) => (e.t === 'hit' ? e.unit : ''));
        if (struck.length === 0 || before.units[on].health <= 0) continue;
        expect(struck, `${enc.id} ${u.name} ${seen.name}`).toContain(on);
        hits++;
      }
    }
    expect(hits).toBeGreaterThan(chapter === 6 ? 8 : 20);
  });
});

describe('the usual band of a move', () => {
  /** Everything about a move that depends on who it is used on or when, which the band leaves out. */
  const depends = (e: { kind: string; key?: string; execute?: unknown }) => !!e.execute || (e.kind === 'special' && e.key !== 'guaranteedCrit' && e.key !== 'lifesteal');
  it.each(ANIMAL_ORDER)('%s: a blow lands inside it when nothing is in play', (animal) => {
    let checked = 0;
    for (const who of ['mahery', 'companion'] as const) for (const seed of [5, 6, 7, 8]) {
      const s = flat(until(fight({ animal, rank: 2, seed, play: who }), who));
      if (s.units[who].statuses.length || s.units.dummy_0.statuses.length) continue;
      s.units[who].spirit = 99;
      for (const k of s.units[who].skills) {
        if (!k || (k.target !== 'enemy' && k.target !== 'allEnemies') || k.effects.some(depends)) continue;
        const [to] = validTargets(s, who, k.target, k), band = usual(s.units[who], k, aliveEnemies(s).length === 1);
        if (band.high === 0) continue;
        const after = playerUseSkill(s, k.id, to);
        const other = after.log.slice(s.log.length).filter((l) => /takes \d+ (bleed|poison) damage/.test(l.text)).reduce((n, l) => n + Number(/takes (\d+)/.exec(l.text)![1]), 0);
        const did = (lost(s, after, to) - other) / band.hits;
        expect(did, `${k.name}: says ${band.low}-${band.high}, did ${did}`).toBeGreaterThanOrEqual(band.low - 2);
        expect(did, `${k.name}: says ${band.low}-${band.high}, did ${did}`).toBeLessThanOrEqual(band.high + 2);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });
  it('does not move with what anyone is carrying: that is for the player to work out', () => {
    const s = flat(until(fight(), 'mahery')), k = s.units.mahery.skills.find((x) => x?.id === 'bear.powerStrike')!;
    const plain = usual(s.units.mahery, k);
    s.units.mahery.statuses.push({ id: 'strengthUp', remainingTurns: 3, magnitude: 0.5, sourceId: 'mahery', fresh: false });
    s.units.dummy_0.statuses.push({ id: 'guard', remainingTurns: 3, magnitude: 40, sourceId: 'dummy_0', fresh: false }, { id: 'weaken', remainingTurns: 3, magnitude: 0.5, stacks: 3, sourceId: 'mahery', fresh: false });
    expect(usual(s.units.mahery, k)).toEqual(plain);
    expect(plain.high / plain.low).toBeGreaterThan(1.4);
  });
});
