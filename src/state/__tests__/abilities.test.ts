import { beforeEach, describe, expect, it } from 'vitest';
import { useGame } from '../gameStore';
import { createNewSave } from '../saveFormat';

describe('learning abilities', () => {
  beforeEach(() => { useGame.setState({ save: createNewSave('wolf') }); });
  const save = () => useGame.getState().save!;

  it('a new ability is carried into battle straight away', () => {
    expect(useGame.getState().unlockSkill('wolf.guardStance')).toBeNull();
    expect(useGame.getState().unlockSkill('wolf.weaken')).toBeNull();
    expect(save().mahery.actionBar.slice(0, 4)).toEqual(['wolf.basicStrike', 'wolf.guardStance', 'wolf.weaken', null]);
  });
  it('ranking up does not put back an ability the player took out, and a full bar is left alone', () => {
    useGame.getState().unlockSkill('wolf.guardStance');
    useGame.getState().setActionBarSlot(1, null);
    useGame.getState().unlockSkill('wolf.guardStance');
    expect(save().mahery.actionBar.includes('wolf.guardStance')).toBe(false);
    const full = ['a', 'b', 'c', 'd', 'e', 'f'];
    useGame.setState({ save: { ...save(), mahery: { ...save().mahery, abilityPoints: 2, actionBar: full } } });
    useGame.getState().unlockSkill('wolf.weaken');
    expect(save().mahery.actionBar).toEqual(full);
  });
});
