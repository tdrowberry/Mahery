import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER } from '../../data/animals';
import { ENCOUNTERS } from '../../data/encounters';
import { getEnemy } from '../../data/enemies';
import { viewIntent } from '../ai';
import { advance, createBattle, estimate, guardOf, hasStatus, intentTarget, isBattleOver, isStaggered, playerUseSkill, validTargets, type BattleState } from '../combat';
import { createRng } from '../rng';
import { STAGE_LEVEL, takeTurn, typicalSetup } from '../simulate';
import { dummy, fight, flat, lost, until } from './helpers';

// The whole game rests on the player being able to trust what is on screen. These check that the
// badge over every enemy, and the numbers shown while aiming, are what really happens.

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
        const u = before.units[act.unit], target = intentTarget(before, u), seen = viewIntent(before, u, target);
        expect(act.skill.id, `${enc.id} ${u.name}`).toBe(u.intent!.moveId);
        expect(isStaggered(u)).toBe(false);
        if (seen.kind !== 'attack' && seen.kind !== 'heavy') continue;
        const covered = target === 'mahery' && hasStatus(before.units.mahery, 'standTogether');
        const on = seen.all ? 'mahery' : covered ? 'companion' : target!;
        const hit = s.events.find((e) => e.t === 'hit' && e.unit === on && e.from === act.unit);
        if (hit?.t !== 'hit' || (before.units[on].health <= 0)) continue;
        // damage swings 5% either way; allow for rounding
        const real = hit.amount + hit.absorbed;
        if (guardOf(before.units[on]) && hit.health === 0) continue;
        expect(Math.abs(real - seen.damage!), `${enc.id} ${u.name} ${seen.name}: showed ${seen.damage}, did ${real}`).toBeLessThanOrEqual(seen.damage! * 0.05 + 2);
        hits++;
      }
    }
    expect(hits).toBeGreaterThan(chapter === 6 ? 8 : 20);
  });
});

describe('what aiming shows is what lands', () => {
  it.each(ANIMAL_ORDER)('%s', (animal) => {
    for (const who of ['mahery', 'companion'] as const) {
      const s = flat(until(fight({ animal, rank: 2 }), who));
      s.units[who].spirit = 99;
      s.units.mahery.health = 60;
      for (const k of s.units[who].skills) {
        if (!k || (k.target !== 'enemy' && k.target !== 'allEnemies')) continue;
        const [to] = validTargets(s, who, k.target, k), est = estimate(s, who, k, to);
        let after = playerUseSkill(s, k.id, to);
        if (k.effects.some((e) => e.kind === 'special' && e.key === 'skyfall')) after = until(after, who);
        const other = after.log.slice(s.log.length).filter((l) => /takes \d+ (bleed|poison) damage/.test(l.text)).reduce((n, l) => n + Number(/takes (\d+)/.exec(l.text)![1]), 0);
        expect(Math.abs(lost(s, after, to) - other - est.damage), `${k.name}: showed ${est.damage}, did ${lost(s, after, to)}`).toBeLessThanOrEqual(est.damage * 0.05 + 2);
        expect(s.units[to].footing - after.units[to].footing, `${k.name} impact`).toBe(est.impact);
      }
    }
  });
  it('says so when a blow will break or finish someone', () => {
    const s = flat(until(fight({ enemies: [dummy({ health: 20, footing: 9 })] }), 'mahery'));
    const est = estimate(s, 'mahery', s.units.mahery.skills.find((k) => k?.id === 'bear.powerStrike')!, 'dummy_0');
    expect([est.kills, est.breaks]).toEqual([true, false]);
    expect(playerUseSkill(s, 'bear.powerStrike', 'dummy_0').phase).toBe('victory');
  });
});
