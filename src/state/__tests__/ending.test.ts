import { describe, expect, it } from 'vitest';
import { awaitsEnding } from '../gameStore';
import { createNewSave } from '../saveFormat';

describe('the last choice', () => {
  const withFlags = (...flags: string[]) => {
    const save = createNewSave('elk');
    for (const f of flags) save.story.flags[f] = true;
    return save;
  };
  it('waits for a player who closed the game after beating Yorrun and before choosing', () => {
    expect(awaitsEnding(withFlags('seen:final.afterBoss'))).toBe(true);
  });
  it('is not asked early, or twice', () => {
    expect(awaitsEnding(withFlags())).toBe(false);
    expect(awaitsEnding(withFlags('seen:final.afterBoss', 'ending:kill'))).toBe(false);
    expect(awaitsEnding(withFlags('seen:final.afterBoss', 'ending:banish'))).toBe(false);
  });
});
