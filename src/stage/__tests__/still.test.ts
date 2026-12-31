import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Stage } from '../Stage';

describe('the picture in a fight', () => {
  it('stays where it is: only the fighters move', () => {
    const s = Object.create(Stage.prototype) as Stage; s.w = 1200; s.h = 700;
    expect(s.project(300, 420)).toEqual([300, 420]);
    for (const n of ['shake', 'punch', 'focus']) expect(n in s).toBe(false);
  });
  it('has nobody shiver, slide aside for others, or ripple the ground', () => {
    const src = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
    expect(src('../Stage.ts') + src('../fighter.ts') + src('../director.ts')).not.toMatch(/tremble|shiver|yieldX/);
    expect(src('../shaders.ts')).not.toMatch(/uWind/);
  });
  it('has no swaying camera in the story and no sliding picture behind the menus', () => {
    const src = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
    expect(src('../../film/Film.ts')).not.toMatch(/shot\.hand/);
    expect(src('../../styles/global.css')).not.toMatch(/@keyframes drift/);
  });
});
