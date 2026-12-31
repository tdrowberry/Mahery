import { describe, expect, it } from 'vitest';
import { sharedSkillId } from '../../engine/skills';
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
  it.each([1, 2, 3, 4, 5, 6])('from version %i keep their progress and start on the intended difficulty', (version) => {
    const raw = old(version, version < 5 ? ['settings'] : [], version < 4 || version > 5 ? {} : { companion: { abilityPoints: 3, skillRanks: { 'bear.companion.bite': 2 }, actionBar: ['bear.companion.bite'] } });
    if (version < 3) delete raw.mahery.passives;
    const s = migrate(raw)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.settings).toEqual({ difficulty: 'hunter', stance: 'balanced' });
    expect([s.mahery.level, s.mahery.marks, s.story.clearedStages]).toEqual([9, 321, ['ch1-s1', 'ch1-s2']]);
    expect(s).not.toHaveProperty('companion');
  });
  it('begun before the animals were evened out get the new start and keep the points where they were put', () => {
    const s = JSON.parse(JSON.stringify(createNewSave('wolf')));
    s.version = 6; s.mahery.level = 4; s.mahery.attributePoints = 1;
    // the wolf used to start on 11, 13, 11, 10; five points spent since
    s.mahery.attributes = { vitality: 13, strength: 16, instinct: 11, speed: 10 };
    const fresh = createNewSave('wolf').mahery.attributes, m = migrate(s)!.mahery;
    expect(m.attributes).toEqual({ ...fresh, vitality: fresh.vitality + 2, strength: fresh.strength + 3 });
    expect(m.attributePoints).toBe(1);
  });
  it('whose points cannot be told apart get them all back to spend again', () => {
    const s = JSON.parse(JSON.stringify(createNewSave('wolf')));
    s.version = 6; s.mahery.level = 4; s.mahery.attributes = { vitality: 30, strength: 5, instinct: 11, speed: 10 };
    const m = migrate(s)!.mahery;
    expect(m.attributes).toEqual(createNewSave('wolf').mahery.attributes);
    expect(m.attributePoints).toBe(6);
  });
});
