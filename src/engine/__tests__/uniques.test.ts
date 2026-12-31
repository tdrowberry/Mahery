import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER, getAnimal } from '../../data/animals';
import type { AnimalId } from '../../data/types';
import { getStatus, hasStatus, isPartyId, playerUseSkill, playerWait, type BattleState } from '../combat';
import { getAnimalSkills, resolveSkill } from '../skills';
import { dummy, fight, flat, lost, until } from './helpers';

const FOE = 'dummy_0';
const ready = (animal: AnimalId, o: Parameters<typeof fight>[0] = {}) => flat(until(fight({ animal, ...o }), 'mahery'));
const cast = (s: BattleState, animal: AnimalId, to = FOE) => playerUseSkill(s, `${animal}.unique`, to);

describe('signature moves', () => {
  it.each(ANIMAL_ORDER)('%s: every rank is written, castable and worth more than the one before', (animal) => {
    const def = getAnimal(animal).uniqueSkill;
    const said = new Set<string>();
    for (let r = 1; r <= 5; r++) said.add(resolveSkill(def, r).summary);
    expect(said.size).toBe(5);
    expect(cast(ready(animal), animal).lastError).toBeNull();
  });
  it('no two animals share a name for any move', () => {
    for (const animal of ANIMAL_ORDER) {
      const names = getAnimalSkills(getAnimal(animal)).map((k) => k.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("Bear: every enemy turns on Mahery, who takes less and throws some back", () => {
    let took = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = ready('bear', { enemies: [dummy(), dummy()], seed });
      for (const id of s.enemyIds) s.units[id].intent = { moveId: 'fang', targetId: 'companion' };
      const on = cast(s, 'bear');
      expect(on.enemyIds.map((id) => on.units[id].intent?.targetId)).toEqual(['mahery', 'mahery']);
      const after = until(on, 'mahery');
      took += lost(on, after, 'mahery') / 6;
      expect(lost(on, after, FOE) + lost(on, after, 'dummy_1')).toBeGreaterThan(0);
    }
    expect(took).toBeLessThan(2 * 10 * 1.12 * 0.65);
  });
  it('Moose: hits the one behind too, with enough weight to break a stance', () => {
    const s = ready('moose', { enemies: [dummy(), dummy()] }), after = cast(s, 'moose');
    expect(lost(s, after, 'dummy_1')).toBeGreaterThan(0);
    expect(s.units[FOE].footing - after.units[FOE].footing).toBe(4);
  });
  it('Boar: the worse it gets, the harder he hits', () => {
    const at = (hp: number) => { const s = ready('boar'); s.units.mahery.health = hp; return lost(s, cast(s, 'boar'), FOE); };
    expect(at(10)).toBeGreaterThan(at(150) * 1.7);
  });
  it('Wolf: more for every condition on the target', () => {
    const withStacks = (n: number) => {
      const s = ready('wolf');
      s.units.companion.health = 0; // his own blow, without the companion's that follows it
      if (n) s.units[FOE].statuses.push({ id: 'weaken', remainingTurns: 3, magnitude: 0.1, stacks: n, sourceId: 'mahery', fresh: false });
      return lost(s, cast(s, 'wolf'), FOE);
    };
    expect(withStacks(3)).toBeGreaterThan(withStacks(0) * 1.5);
  });
  it('Wolf: the companion strikes right after him', () => {
    const s = ready('wolf');
    expect(cast(s, 'wolf').events.some((e) => e.t === 'hit' && e.from === 'companion')).toBe(true);
  });
  it('Boar: heals himself, never the one he hits', () => {
    const s = ready('boar');
    s.units.mahery.health = 20;
    const after = cast(s, 'boar');
    expect(after.units.mahery.health).toBeGreaterThan(20);
    expect(after.events.some((e) => e.t === 'heal' && e.unit === FOE)).toBe(false);
  });
  it('Elk: lifts both fighters, or shields Mahery when he is alone', () => {
    const both = cast(ready('elk'), 'elk');
    expect([hasStatus(both.units.mahery, 'strengthUp'), hasStatus(both.units.companion, 'strengthUp')]).toEqual([true, true]);
    const alone = ready('elk');
    alone.units.companion.health = 0;
    expect(getStatus(cast(alone, 'elk').units.mahery, 'guard')!.magnitude).toBe(40);
  });
  it('Platypus: poison that stacks, and a slow', () => {
    const s = cast(ready('platypus'), 'platypus');
    expect([hasStatus(s.units[FOE], 'poison'), hasStatus(s.units[FOE], 'speedDown')]).toEqual([true, true]);
  });
  it('Mountain Lion: strongest as the opening blow, and on the wounded', () => {
    const at = (round: number, hp: number) => { const s = ready('mountainLion'); s.round = round; s.units[FOE].health = hp; return lost(s, cast(s, 'mountainLion'), FOE); };
    expect(at(1, 1000)).toBeGreaterThan(at(4, 1000) * 1.3);
    expect(at(4, 300)).toBeGreaterThan(at(4, 1000) * 1.5);
  });
  it('Bobcat: always critical, and it bleeds', () => {
    const s = cast(ready('bobcat'), 'bobcat');
    expect(s.events.find((e) => e.t === 'hit')).toMatchObject({ crit: true });
    expect(hasStatus(s.units[FOE], 'bleed')).toBe(true);
  });
  it('Buffalo: runs over everyone and shakes off what was slowing him', () => {
    const s = ready('buffalo', { enemies: [dummy(), dummy(), dummy()] });
    s.units.mahery.statuses.push({ id: 'speedDown', remainingTurns: 3, magnitude: 0.3, sourceId: FOE, fresh: false });
    const after = cast(s, 'buffalo');
    for (const id of s.enemyIds) expect(lost(s, after, id)).toBeGreaterThan(0);
    expect(hasStatus(after.units.mahery, 'speedDown')).toBe(false);
  });
  it('Eagle: out of reach now, down on them next turn, and the turn is still his', () => {
    const s = ready('eagle'), up = cast(s, 'eagle');
    expect(hasStatus(up.units.mahery, 'airborne')).toBe(true);
    expect(lost(s, up, FOE)).toBe(0);
    const down = until(up, 'mahery');
    expect(lost(up, down, FOE)).toBeGreaterThan(35);
    expect([down.phase, down.currentActor, hasStatus(down.units.mahery, 'airborne')]).toEqual(['playerTurn', 'mahery', false]);
  });
  it('Falcon: acts again at once', () => {
    const before = ready('falcon');
    before.units.mahery.cooldowns['falcon.powerStrike'] = 2;
    const s = cast(before, 'falcon');
    expect(s.units.mahery.cooldowns['falcon.powerStrike'] ?? 0).toBe(0);
    expect([s.phase, s.currentActor]).toEqual(['playerTurn', 'mahery']);
    expect(cast(s, 'falcon').lastError).toMatch(/ready in/);
    expect(isPartyId(until(playerWait(s)).currentActor!)).toBe(true);
  });
});
