import { expect, it } from 'vitest';
import { ANIMAL_ORDER } from '../../data/animals';
import { ENCOUNTERS } from '../../data/encounters';
import { BUILDS, seedFor, simulateFight } from '../simulate';

// Every animal is meant to be as strong as every other, so the choice is about how you like to fight.
// Bosses on Hunter and Heroic, with every build. This plays 180 fights each, so luck alone moves a figure
// by a few points; over 1,440 boss fights each they all won between 56% and 65%.
it('no animal is stronger or weaker than the rest', () => {
  const bosses = ENCOUNTERS.filter((e) => e.isBoss);
  const rate = ANIMAL_ORDER.map((animal) => {
    let won = 0, fights = 0;
    for (const e of bosses) for (const build of BUILDS) for (const difficulty of ['hunter', 'heroic'] as const) for (let i = 0; i < 3; i++) {
      fights++;
      if (simulateFight(e.id, animal, 'thoughtful', seedFor(animal, i), { build, difficulty }).won) won++;
    }
    return won / fights;
  });
  const middle = rate.reduce((a, b) => a + b, 0) / rate.length;
  const say = ANIMAL_ORDER.map((a, i) => `${a} ${rate[i].toFixed(2)}`).join(', ');
  for (const r of rate) expect(Math.abs(r - middle), say).toBeLessThan(0.13);
}, 300000);
