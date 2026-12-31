import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import art from '../../data/abilityArt.json';
import { ANIMAL_ORDER, getAnimal } from '../../data/animals';
import { COMPANION_KINDS, COMPANION_LEARNS, companionRankAt, TALENT_TOTAL, talentOf } from '../../data/companionSkills';
import { ENEMIES } from '../../data/enemies';
import { PATHS, SHARED_SKILLS } from '../../data/sharedSkills';
import { getStatus, hasStatus, playerUseSkill, playerWait, type BattleState, type UnitId } from '../combat';
import type { AnimalId, StatusId } from '../../data/types';
import { companionGrowth, getAnimalSkills, getCompanionSkills, resolveCompanionSkills } from '../skills';
import { BUILDS, seedFor, simulateFight } from '../simulate';
import { dummy, fight, flat, lost, strike, typically, until } from './helpers';

const FOE = 'dummy_0';
const mine = (s: BattleState) => { const t = flat(until(s, 'mahery')); t.units.mahery.spirit = 99; return t; };
const give = (s: BattleState, id: UnitId, status: StatusId, magnitude: number, more: object = {}) => {
  s.units[id].statuses.push({ id: status, remainingTurns: 3, magnitude, sourceId: id, fresh: false, ...more });
  return s;
};

describe('every ability looks like itself', () => {
  const ids = Object.values(art.sheets).flat();
  it('has a picture, and only one', () => {
    const wanted = [
      ...ANIMAL_ORDER.flatMap((a) => [...getAnimalSkills(getAnimal(a)), ...getCompanionSkills(getAnimal(a))].map((k) => k.id)),
      ...Object.values(ENEMIES).flatMap((e) => e.moves.map((k) => k.id)), 'bondStrike',
    ];
    for (const id of wanted) expect(ids, id).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('every sheet is there, and no two are the same file', () => {
    const files = Object.keys(art.sheets).map((s) => createHash('sha1').update(readFileSync(`public/art/abilities/${s}.webp`)).digest('hex'));
    expect(new Set(files).size).toBe(files.length);
  });
  it('no animal has two abilities with one name, its companion included', () => {
    for (const a of ANIMAL_ORDER) {
      const names = [...getAnimalSkills(getAnimal(a)), ...getCompanionSkills(getAnimal(a))].map((k) => k.name.toLowerCase());
      expect(new Set(names).size, a).toBe(names.length);
    }
  });
});

describe('the companion', () => {
  it('attacks, heals, buffs and debuffs, whichever animal it is', () => {
    for (const a of ANIMAL_ORDER) {
      const animal = getAnimal(a), all = new Set(COMPANION_KINDS.map((k) => talentOf(animal, k)));
      expect([...all].sort()).toEqual(['attack', 'boost', 'heal', 'hinder']);
    }
  });
  it('is never simply better than another, and no two are the same', () => {
    const seen = ANIMAL_ORDER.map((a) => getAnimal(a).companionTalents);
    for (const t of seen) expect(Object.values(t).reduce((n, x) => n + x, 0)).toBe(TALENT_TOTAL);
    expect(new Set(seen.map((t, i) => JSON.stringify(t) + getAnimal(ANIMAL_ORDER[i]).companionRole)).size).toBeGreaterThan(8);
  });
  it('heals more the better it is at healing, and hits harder the better it is at attacking', () => {
    const worth = (a: (typeof ANIMAL_ORDER)[number], kind: string, effect: string) => {
      const e = getCompanionSkills(getAnimal(a)).find((k) => k.companionKind === kind)!.ranks[0].effects.find((x) => x.kind === effect)!;
      return (e as { multiplier: number }).multiplier;
    };
    for (const a of ANIMAL_ORDER) for (const b of ANIMAL_ORDER) {
      const s = getAnimal(a).companionTalents, t = getAnimal(b).companionTalents;
      if (s.heal > t.heal) expect(worth(a, 'nuzzle', 'heal')).toBeGreaterThan(worth(b, 'nuzzle', 'heal'));
      if (s.attack > t.attack) expect(worth(a, 'bite', 'damage')).toBeGreaterThan(worth(b, 'bite', 'damage'));
    }
  });
  it('learns by itself as Mahery levels', () => {
    const wolf = getAnimal('wolf');
    expect(resolveCompanionSkills(wolf, 1)).toHaveLength(Object.values(COMPANION_LEARNS).filter((l) => l === 1).length);
    expect(resolveCompanionSkills(wolf, 20)).toHaveLength(7);
    expect(resolveCompanionSkills(wolf, 20).every((k) => k.rank === 3)).toBe(true);
    expect(companionGrowth(wolf, 6, 8)).toMatchObject({ learned: [{ companionKind: 'signature' }], stronger: true });
    expect(companionGrowth(wolf, 8, 9)).toEqual({ learned: [], stronger: false });
    expect(companionRankAt(7)).toBe(1);
  });
  it('is on the bar when the player plays as the animal', () => {
    const s = until(fight({ animal: 'elk', play: 'companion' }), 'companion');
    expect(s.units.companion.skills.map((k) => k!.id)).toEqual(COMPANION_KINDS.map((k) => `elk.companion.${k}`));
    expect(playerUseSkill(s, 'elk.companion.nudge', FOE).lastError).toBeNull();
  });
});

describe('abilities that can be used more than one way', () => {
  it('a guard can go on yourself or on your companion', () => {
    const s = mine(fight());
    expect(hasStatus(playerUseSkill(s, 'bear.guardStance', 'mahery').units.mahery, 'guard')).toBe(true);
    expect(hasStatus(playerUseSkill(s, 'bear.guardStance', 'companion').units.companion, 'guard')).toBe(true);
    expect(playerUseSkill(s, 'bear.guardStance', FOE).lastError).toBeTruthy();
  });
  it('Unmake strips an enemy, or cleans and heals a friend', () => {
    const s = give(give(mine(fight()), FOE, 'thorns', 0.3), 'companion', 'poison', 5);
    s.units.companion.health = 30;
    const at = playerUseSkill(s, 'bear.unmake', FOE), help = playerUseSkill(s, 'bear.unmake', 'companion');
    expect(hasStatus(at.units[FOE], 'thorns')).toBe(false);
    expect(lost(s, at, FOE)).toBeGreaterThan(0);
    expect(hasStatus(help.units.companion, 'poison')).toBe(false);
    expect(help.units.companion.health).toBeGreaterThan(30);
  });
  it('Rupture turns every wound left on them into damage at once, and uses them up', () => {
    const s = mine(fight()), plain = lost(s, playerUseSkill(s, 'bear.rupture', FOE), FOE);
    const cut = give(mine(fight()), FOE, 'bleed', 10, { stacks: 2 }), after = playerUseSkill(cut, 'bear.rupture', FOE);
    expect(lost(cut, after, FOE)).toBeGreaterThan(plain + 25);
    expect(hasStatus(after.units[FOE], 'bleed')).toBe(false);
  });
  it('Weaken, Bleed and Poison can each be stacked by Mahery alone', () => {
    for (const [kind, status] of [['weaken', 'weaken'], ['rendingClaw', 'bleed'], ['foulWound', 'poison']] as const) {
      let s = mine(fight({ solo: true, enemies: [dummy({ health: 9000 })] })), most = 0;
      for (let i = 0; i < 8; i++) {
        s.units.mahery.spirit = 99; s.units.mahery.health = s.units.mahery.maxHealth;
        const did = playerUseSkill(s, `bear.${kind}`, FOE);
        s = did.lastError ? playerWait(s) : did;
        most = Math.max(most, getStatus(s.units[FOE], status)?.stacks ?? 0);
        s = mine(s);
      }
      expect(most, kind).toBeGreaterThanOrEqual(2);
    }
  });
  it('every animal has its own version of one ability in each path, unlike anyone else’s', () => {
    const seen = new Map<string, string>();
    for (const a of ANIMAL_ORDER) {
      const own = getAnimalSkills(getAnimal(a)).filter((k) => k.ownTouch);
      expect(PATHS.map((p) => own.filter((k) => p.kinds.includes(k.sharedKind!)).length), a).toEqual([1, 1, 1, 1]);
      for (const k of own) for (const [r, rank] of k.ranks.entries()) {
        const say = `${a} ${k.sharedKind} rank ${r + 1}`;
        const is = (x: typeof rank) => JSON.stringify([x.summary, x.impact, x.cooldown]);
        expect(is(rank), say).not.toBe(is(SHARED_SKILLS[k.sharedKind!].ranks[r]));
        expect(seen.get(k.sharedKind + is(rank)), say).toBeUndefined();
        seen.set(k.sharedKind + is(rank), a);
      }
    }
  });
  it('boosts from two abilities add up, to 60% at most', () => {
    const after = (already: number) => {
      const s = mine(fight({ solo: true, animal: 'boar', enemies: [dummy({ health: 9000 })] }));
      if (already) give(s, 'mahery', 'strengthUp', already);
      return getStatus(playerUseSkill(s, 'boar.instinctSurge', 'mahery').units.mahery, 'strengthUp')!.magnitude;
    };
    expect(after(0.1)).toBeCloseTo(after(0) + 0.1);
    expect(after(0.5)).toBeCloseTo(0.6);
  });
  it('a slam spends the shield and hits harder for it', () => {
    const bare = typically(mine(fight()), 'bear.slam', FOE), s = give(mine(fight()), 'mahery', 'guard', 40);
    expect(typically(s, 'bear.slam', FOE)).toBeGreaterThan(bare + 20);
    expect(hasStatus(playerUseSkill(s, 'bear.slam', FOE).units.mahery, 'guard')).toBe(false);
  });
});

describe('what the enemies answer with', () => {
  it('thorns throw blows back, but not while staggered and never as a killing blow', () => {
    const s = give(mine(fight()), FOE, 'thorns', 0.5), hit = playerUseSkill(s, 'bear.basicStrike', FOE);
    expect(lost(s, hit, 'mahery')).toBeGreaterThan(0);
    const down = give(give(mine(fight()), FOE, 'thorns', 0.5), FOE, 'staggered', 1);
    expect(lost(down, playerUseSkill(down, 'bear.basicStrike', FOE), 'mahery')).toBe(0);
    s.units.mahery.health = 1;
    expect(playerUseSkill(s, 'bear.basicStrike', FOE).units.mahery.health).toBe(1);
  });
  it('someone who will not fall stays at 1 Health until it is stripped', () => {
    const s = give(mine(fight()), FOE, 'undying', 1);
    s.units[FOE].health = 3;
    expect(playerUseSkill(s, 'bear.powerStrike', FOE).units[FOE].health).toBe(1);
    s.units[FOE].health = 3;
    expect(playerUseSkill(s, 'bear.unmake', FOE).units[FOE].health).toBe(0);
  });
  it('a frenzy feeds on every blow it lands', () => {
    const s = give(mine(fight({ solo: true, enemies: [dummy({ moves: [strike({ effects: [{ kind: 'damage', scaling: 'strength', multiplier: 2 }] })] })] })), FOE, 'frenzy', 0.5);
    s.units[FOE].health = 500;
    expect(until(playerWait(s), 'mahery').units[FOE].health).toBeGreaterThan(500);
    expect(getStatus(s.units[FOE], 'frenzy')!.magnitude).toBe(0.5);
  });
});

describe('more than one way to win', () => {
  it('has four paths that share nothing', () => {
    expect(PATHS.map((p) => p.kinds.length)).toEqual([4, 4, 4, 4]);
    expect(new Set(PATHS.flatMap((p) => p.kinds)).size).toBe(16);
  });
  // every way of building Mahery has to be able to beat every leader, with some animal and some care
  it.each(BUILDS)('a %s build can beat every leader', (build) => {
    for (const boss of ['ch1-s5', 'ch2-s5', 'ch3-s5', 'ch4-s5', 'ch5-s5', 'final-s2']) {
      const won = ANIMAL_ORDER.filter((a) => simulateFight(boss, a, 'thoughtful', seedFor(a, 1), { build }).won).length;
      expect(won, `${build} at ${boss}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('what each animal does its own way', () => {
  const OTHER = 'dummy_1';
  const three = () => [dummy({ health: 9000 }), dummy({ health: 9000 }), dummy({ health: 9000 })];
  const ready = (animal: AnimalId, enemies = three()) => {
    const s = mine(fight({ animal, enemies, attrs: { speed: 0 } }));
    s.units.mahery.spirit = 99;
    return flat(s);
  };
  const on = (s: BattleState, id: UnitId, st: StatusId) => hasStatus(s.units[id], st);

  it('one sweep of the moose makes every enemy bleed, and the eagle marks them all', () => {
    const swept = playerUseSkill(ready('moose'), 'moose.rendingClaw', 'dummy_0');
    expect(swept.enemyIds.every((id) => on(swept, id, 'bleed'))).toBe(true);
    const seen = playerUseSkill(ready('eagle'), 'eagle.markPrey', 'dummy_0');
    expect(seen.enemyIds.every((id) => on(seen, id, 'marked'))).toBe(true);
  });
  it('the elk lifts both fighters, the eagle shields both', () => {
    const up = playerUseSkill(ready('elk'), 'elk.instinctSurge', 'mahery'), under = playerUseSkill(ready('eagle'), 'eagle.guardStance', 'mahery');
    for (const id of ['mahery', 'companion'] as const) { expect(on(up, id, 'strengthUp')).toBe(true); expect(on(under, id, 'guard')).toBe(true); }
  });
  it('the buffalo shakes every wind-up at once', () => {
    const s = ready('buffalo'), foot = s.units[OTHER].footing;
    for (const id of s.enemyIds) s.units[id].charged = { moveId: 'fang', targetId: 'mahery' } as never;
    const after = playerUseSkill(s, 'buffalo.hamstring', 'dummy_0');
    for (const id of after.enemyIds) expect(foot - after.units[id].footing).toBeGreaterThanOrEqual(4);
  });
  it('the bear breaks a leg that is already slow, and only then', () => {
    const once = ready('bear'), foot = once.units.dummy_0.footing, slowed = ready('bear');
    slowed.units.dummy_0.statuses.push({ id: 'speedDown', remainingTurns: 3, magnitude: 0.3, sourceId: 'mahery', fresh: false });
    const lostIn = (s: BattleState) => foot - playerUseSkill(s, 'bear.hamstring', 'dummy_0').units.dummy_0.footing;
    expect(lostIn(slowed) - lostIn(once)).toBe(3);
  });
  it('the bobcat hides as she marks, and the bobcat and falcon keep their turn where others end it', () => {
    const s = playerUseSkill(ready('bobcat'), 'bobcat.markPrey', 'dummy_0');
    expect([on(s, 'mahery', 'blur'), on(s, 'dummy_0', 'marked')]).toEqual([true, true]);
    expect(playerUseSkill(s, 'bobcat.secondWind', 'mahery').currentActor).toBe('mahery');
    const f = playerUseSkill(ready('falcon'), 'falcon.weaken', 'dummy_0');
    expect([f.phase, f.currentActor]).toEqual(['playerTurn', 'mahery']);
  });
  it('the buffalo hits with his shield, the moose goes through theirs', () => {
    const s = ready('buffalo'), bare = typically(s, 'buffalo.powerStrike', 'dummy_0');
    s.units.mahery.statuses.push({ id: 'guard', remainingTurns: 2, magnitude: 40, sourceId: 'mahery', fresh: false });
    expect(typically(s, 'buffalo.powerStrike', 'dummy_0')).toBeGreaterThan(bare + 12);
    const m = ready('moose');
    m.units.dummy_0.statuses.push({ id: 'guard', remainingTurns: 2, magnitude: 40, sourceId: 'dummy_0', fresh: false });
    const after = playerUseSkill(m, 'moose.powerStrike', 'dummy_0');
    expect(getStatus(after.units.dummy_0, 'guard')?.magnitude).toBe(40);
  });
  it('the wolf calls and the companion strikes; the platypus passes the poison on', () => {
    const w = playerUseSkill(ready('wolf'), 'wolf.rally', 'companion');
    expect(w.events.some((e) => e.t === 'hit' && e.from === 'companion')).toBe(true);
    const p = ready('platypus');
    p.units.mahery.statuses.push({ id: 'poison', remainingTurns: 3, magnitude: 12, stacks: 2, sourceId: 'dummy_0', fresh: false });
    const after = playerUseSkill(p, 'platypus.secondWind', 'mahery');
    expect(on(after, 'mahery', 'poison')).toBe(false);
    expect(getStatus(after.units.dummy_0, 'poison')).toMatchObject({ stacks: 2, magnitude: 12 });
  });
  it('the buffalo turns healing he has no room for into a shield, the bear turns a spare shield into Health', () => {
    const b = playerUseSkill(ready('buffalo'), 'buffalo.secondWind', 'mahery');
    expect(getStatus(b.units.mahery, 'guard')!.magnitude).toBeGreaterThan(10);
    let s = ready('bear', [dummy({ moves: [strike({ target: 'self', effects: [] })] })]);
    s.units.mahery.health = 20;
    s = playerUseSkill(s, 'bear.guardStance', 'mahery');
    for (let i = 0; i < 4 && on(s, 'mahery', 'guard'); i++) s = playerWait(mine(s));
    expect(s.units.mahery.health).toBeGreaterThan(20);
  });
  it('the tailwind makes everything else ready a turn sooner', () => {
    const s = ready('falcon');
    s.units.mahery.cooldowns['falcon.powerStrike'] = 2;
    expect(playerUseSkill(s, 'falcon.quickStrike', 'mahery').units.mahery.cooldowns['falcon.powerStrike']).toBe(1);
  });
  it('one landed cut out of several is enough to leave the wound', () => {
    let landed = 0;
    for (let seed = 1; seed < 160; seed++) {
      const s = mine(fight({ animal: 'falcon', seed, enemies: [dummy({ health: 9000, attributes: { vitality: 10, strength: 10, instinct: 10, speed: 60 } })] }));
      s.units.dummy_0.evasionBonus = 0.1;
      const after = playerUseSkill(s, 'falcon.rendingClaw', 'dummy_0');
      const hits = after.events.filter((e) => e.t === 'hit' && e.unit === 'dummy_0').length;
      expect(on(after, 'dummy_0', 'bleed')).toBe(hits > 0);
      if (hits > 0 && hits < 3) landed++;
    }
    expect(landed).toBeGreaterThan(5);
  });
  it('a blow for everyone falls harder on the last one standing', () => {
    // the same fifty rolls each way, so only the number of enemies differs
    const lost = (n: number) => {
      let sum = 0;
      for (let seed = 1; seed <= 50; seed++) {
        const s = ready('moose', Array.from({ length: n }, () => dummy({ health: 9000 })));
        s.rngState = seed;
        sum += s.units.dummy_0.health - playerUseSkill(s, 'moose.rendingClaw', 'dummy_0').units.dummy_0.health;
      }
      return sum;
    };
    expect(lost(1)).toBeGreaterThan(lost(2) * 1.2);
  });
  it("the moose's shield goes on top of the one already up", () => {
    const s = ready('moose');
    s.units.mahery.statuses.push({ id: 'guard', remainingTurns: 3, magnitude: 40, stacks: 1, sourceId: 'companion', fresh: false });
    const k = s.units.mahery.skills.find((x) => x?.effects.some((e) => e.kind === 'shield' && e.adds))!;
    expect(getStatus(playerUseSkill(s, k.id, 'mahery').units.mahery, 'guard')!.magnitude).toBeGreaterThan(41);
  });
  it('a weak dose of poison adds only itself to a strong one', () => {
    const s = ready('platypus');
    s.units.dummy_0.statuses.push({ id: 'poison', remainingTurns: 3, magnitude: 100, stacks: 1, sourceId: 'mahery', fresh: false });
    const after = getStatus(playerUseSkill(s, 'platypus.weaken', 'dummy_0').units.dummy_0, 'poison')!;
    expect(after.stacks).toBe(2);
    expect(after.magnitude).toBeGreaterThan(100);
    expect(after.magnitude).toBeLessThan(125);
  });
});
