import { describe, expect, it } from 'vitest';
import { companionSkillId, sharedSkillId } from '../../engine/skills';
import { totalAbilityPointsAtLevel } from '../../data/progression';
import { createNewSave, migrate, SAVE_VERSION } from '../saveFormat';

const old = (version: number, drop: string[], more: object = {}) => {
  const s = JSON.parse(JSON.stringify(createNewSave('bear')));
  for (const k of drop) delete s[k];
  s.mahery.level = 9; s.mahery.marks = 321; s.story.clearedStages = ['ch1-s1', 'ch1-s2'];
  return { ...s, ...more, version };
};

describe('saves', () => {
  it('come back as they were', () => {
    const save = createNewSave('wolf');
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.mahery.actionBar[0]).toBe(sharedSkillId('wolf', 'basicStrike'));
    expect(migrate(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });
  it('that make no sense are refused rather than half-loaded', () => {
    for (const bad of [null, 'junk', 7, {}, { version: 99 }, { version: SAVE_VERSION }]) expect(migrate(bad)).toBeNull();
  });
  it.each([1, 2, 3, 4])('from version %i keep their progress and start on the intended difficulty', (version) => {
    const raw = old(version, version < 4 ? ['settings', 'companion'] : ['settings']);
    if (version < 3) delete raw.mahery.passives;
    const s = migrate(raw)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.settings).toEqual({ difficulty: 'hunter', stance: 'balanced' });
    expect([s.mahery.level, s.mahery.marks, s.story.clearedStages]).toEqual([9, 321, ['ch1-s1', 'ch1-s2']]);
    expect(s.companion.actionBar).toHaveLength(6);
    if (version < 4) {
      expect(s.companion.abilityPoints).toBe(totalAbilityPointsAtLevel(9));
      expect(s.companion.skillRanks).toEqual({ [companionSkillId('bear', 'nudge')]: 1 });
    }
  });
});
