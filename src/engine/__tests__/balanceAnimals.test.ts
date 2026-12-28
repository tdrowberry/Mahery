import { describe, expect, it } from 'vitest';
import { ANIMAL_ORDER } from '../../data/animals';
import { ENCOUNTERS } from '../../data/encounters';
import { seedFor, simulateFight } from '../simulate';

describe('no animal is a trap', () => {
  it.each(ANIMAL_ORDER)('%s can carry a thoughtful player through the whole story', (animal) => {
    const won = ENCOUNTERS.flatMap((e, i) => [0, 1, 2].map((n) => simulateFight(e.id, animal, 'thoughtful', seedFor(animal, i * 3 + n)).won)).filter(Boolean);
    expect(won.length / (ENCOUNTERS.length * 3)).toBeGreaterThan(0.7);
  });
});
