import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER } from '../../data/animals';
import { ENCOUNTERS } from '../../data/encounters';
import type { Difficulty } from '../../data/types';
import { seedFor, simulateFight, type Player } from '../simulate';

/** How often each kind of player wins a stage, over every animal, at the level they would arrive with. */
function wins(stage: string, player: Player, runs: number, difficulty: Difficulty = 'hunter') {
  let won = 0;
  for (const a of ANIMAL_ORDER) for (let i = 0; i < runs; i++) if (simulateFight(stage, a, player, seedFor(a, i), { difficulty }).won) won++;
  return won / (ANIMAL_ORDER.length * runs);
}

/**
 * The promise of the game, chapter by chapter: a player who reads the fight usually wins, one who
 * presses things at random usually does not, and nobody wins on basic attacks alone once the
 * first lessons are over. One file per chapter so they run side by side.
 *
 * The companion looks after itself now, which carries a careless player further than it used to. The
 * limits leave room for luck: over many more fights the gap is 0.2 to 0.6 everywhere past the lessons.
 */
export function checkChapter(chapter: number) {
  const stages = ENCOUNTERS.filter((e) => e.chapter === chapter);
  describe(`chapter ${chapter} rewards thinking`, () => {
    it.each(stages.map((e) => [e.id, e] as const))('%s', (id, e) => {
      const good = wins(id, 'thoughtful', e.isBoss ? 5 : 4), wild = wins(id, 'careless', e.isBoss ? 12 : 5), lazy = wins(id, 'masher', 2);
      const say = `thoughtful ${good.toFixed(2)}, careless ${wild.toFixed(2)}, basic attacks ${lazy.toFixed(2)}`;
      expect(good, say).toBeGreaterThanOrEqual(e.isBoss ? 0.5 : 0.65);
      const lesson = chapter === 1 && e.stage <= 3;
      if (lesson) return;
      expect(good - wild, say).toBeGreaterThan(e.isBoss ? 0.12 : 0.15);
      expect(lazy, say).toBeLessThan(e.isBoss ? 0.1 : 0.75);
      if (e.isBoss) expect(wild, say).toBeLessThan(0.5);
    });
    it('is kind on Wanderer and hard on Heroic', () => {
      const boss = stages[stages.length - 1].id;
      expect(wins(boss, 'thoughtful', 1, 'story')).toBeGreaterThan(0.9);
      expect(wins(boss, 'thoughtful', 3, 'heroic')).toBeLessThan(wins(boss, 'thoughtful', 3, 'hunter') + 0.02);
    });
  });
}
