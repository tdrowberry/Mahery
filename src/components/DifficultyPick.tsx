import type { Difficulty } from '../data/types';
import { DIFFICULTY } from '../engine/combat';

const ORDER: Difficulty[] = ['story', 'hunter', 'heroic'];

export function DifficultyPick({ value, onPick }: { value: Difficulty; onPick: (d: Difficulty) => void }) {
  return (
    <div className="pick" role="radiogroup" aria-label="Difficulty">
      <div className="pick-row">
        {ORDER.map((d) => (
          <button key={d} role="radio" aria-checked={value === d} className={value === d ? 'on' : ''} onClick={() => onPick(d)} data-testid={`difficulty-${d}`}>
            {DIFFICULTY[d].label} <small>({DIFFICULTY[d].plain})</small>
          </button>
        ))}
      </div>
      <p>{DIFFICULTY[value].blurb}</p>
    </div>
  );
}
