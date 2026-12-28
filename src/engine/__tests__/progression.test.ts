import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER, getAnimal } from '../../data/animals';
import { COMPANION_SKILL_COLUMNS } from '../../data/companionSkills';
import { ENCOUNTERS } from '../../data/encounters';
import { getEnemy } from '../../data/enemies';
import { shopLevelCap, shopPrice } from '../../data/gems';
import { gainXp, MAX_LEVEL, MAX_TOTAL_ABILITY_POINTS, totalAbilityPointsAtLevel, xpToNextLevel } from '../../data/progression';
import { SKILL_COLUMNS } from '../../data/sharedSkills';
import { checkUnlock, getAnimalSkills, getCompanionSkills } from '../skills';

const BEAR = getAnimalSkills(getAnimal('bear')), CUB = getCompanionSkills(getAnimal('bear'));

describe('growing stronger', () => {
  it('levels up and hands out points', () => {
    const r = gainXp({ level: 1, xp: 0, abilityPoints: 3, attributePoints: 0 }, 100);
    expect(r.levelsGained).toBe(1);
    expect(r.state).toEqual({ level: 2, xp: 0, abilityPoints: 4, attributePoints: 2 });
    expect(xpToNextLevel(2)).toBe(150);
  });
  it('the points of a whole run buy exactly the whole tree', () => {
    expect(totalAbilityPointsAtLevel(MAX_LEVEL)).toBe(MAX_TOTAL_ABILITY_POINTS);
  });
  it('both trees are straight columns with no forks', () => {
    for (const [defs, columns, root, prefix] of [[BEAR, SKILL_COLUMNS, 'basicStrike', 'bear'], [CUB, COMPANION_SKILL_COLUMNS, 'nudge', 'bear.companion']] as const) {
      for (const column of columns) column.forEach((kind, i) => {
        expect(defs.find((k) => k.sharedKind === kind)!.requires).toEqual([{ skillId: `${prefix}.${i ? column[i - 1] : root}`, rank: 1 }]);
      });
    }
  });
  it('finishing any one branch opens the signature move, for both fighters', () => {
    for (const [defs, columns, id, prefix] of [[BEAR, SKILL_COLUMNS, 'bear.unique', 'bear'], [CUB, COMPANION_SKILL_COLUMNS, 'bear.companion.signature', 'bear.companion']] as const) {
      const def = defs.find((k) => k.id === id)!;
      const none = checkUnlock(def, {}, 5, 5, 1, defs);
      expect(none.ok).toBe(false);
      expect(none.reason).toMatch(/^Finish any one branch first: .+ or .+\.$/);
      for (const column of columns) {
        const ranks = { [`${prefix}.${column[column.length - 1]}`]: 1 };
        expect(checkUnlock(def, ranks, 5, 5, 1, defs).ok).toBe(true);
        expect(checkUnlock(def, ranks, 1, 5, 1, defs).reason).toMatch(/level 2/);
      }
      expect(checkUnlock(def, { [id]: 5 }, 20, 9, 1, defs).ok).toBe(false);
    }
  });
  it('a player who heads straight for the signature move has it by level 3', () => {
    for (const animal of ANIMAL_ORDER) {
      const defs = getAnimalSkills(getAnimal(animal)), ranks: Record<string, number> = { [`${animal}.basicStrike`]: 1 };
      let points = totalAbilityPointsAtLevel(3);
      for (const kind of [...SKILL_COLUMNS[0], 'unique']) {
        const def = defs.find((k) => k.id === `${animal}.${kind}`)!;
        expect(checkUnlock(def, ranks, 3, points, 1, defs)).toMatchObject({ ok: true });
        ranks[def.id] = 1; points--;
      }
    }
  });
});

describe('the Trader', () => {
  it("the best stone on offer costs about what a chapter earns: a real choice, not pocket change", () => {
    for (let chapter = 1; chapter <= 4; chapter++) {
      const earned = ENCOUNTERS.filter((e) => e.chapter === chapter).reduce((n, e) => n + e.enemyIds.reduce((m, id) => m + (getEnemy(id).marksReward ?? 0), 0), 0);
      const ratio = shopPrice(shopLevelCap(chapter)) / earned;
      expect(ratio, `chapter ${chapter} earns ${earned}`).toBeGreaterThan(0.7);
      expect(ratio, `chapter ${chapter} earns ${earned}`).toBeLessThan(1.35);
    }
  });
});
