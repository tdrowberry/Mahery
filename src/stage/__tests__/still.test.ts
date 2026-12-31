import { describe, expect, it } from 'vitest';
import { Stage } from '../Stage';

describe('the picture in a fight', () => {
  it('stays where it is: only the fighters move', () => {
    const s = Object.create(Stage.prototype) as Stage; s.w = 1200; s.h = 700;
    expect(s.project(300, 420)).toEqual([300, 420]);
    for (const n of ['shake', 'punch', 'focus']) expect(n in s).toBe(false);
  });
});
