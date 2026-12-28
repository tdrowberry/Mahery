import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GUIDE, GUIDE_WAY } from '../../data/guideSteps';
import { TIPS } from '../../data/glossary';
import { useGame } from '../gameStore';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
const flags = () => useGame.getState().save!.story.flags;

describe('the tutorial for a new character', () => {
  beforeEach(() => { store.clear(); useGame.setState({ pendingSlot: 1 }); useGame.getState().chooseBond('wolf'); });

  it('is on for a new character, and off once every step is done', () => {
    expect(flags()['guide:on']).toBe(true);
    for (const step of GUIDE) { expect(flags()['guide:on']).toBe(true); useGame.getState().seeGuide(step.id, step.covers); }
    expect(flags()['guide:on']).toBeUndefined();
    expect(flags()['tip:intent']).toBe(true);
    expect(flags()['tip:windup']).toBeUndefined();
  });

  it('can be skipped, which also quiets the tips in fights, and asked for again', () => {
    useGame.getState().endGuide();
    expect(flags()['guide:on']).toBeUndefined();
    for (const id of Object.keys(TIPS)) expect(flags()[`tip:${id}`]).toBe(true);
    useGame.getState().restartGuide();
    expect(flags()).toEqual({ 'guide:on': true });
  });

  it('covers only real tips, and can point the way to every camp screen it uses', () => {
    for (const step of GUIDE) {
      for (const tip of step.covers ?? []) expect(TIPS[tip]).toBeDefined();
      if (step.screen !== 'battle') expect(GUIDE_WAY[step.screen]).toBeDefined();
    }
  });
});
