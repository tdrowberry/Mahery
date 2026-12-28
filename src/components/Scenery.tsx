import { SCENES } from '../stage/scenes';

/** The painted country behind every menu: the place the story has reached, slowly drifting. */
export function Scenery({ chapter, shade = 0.55 }: { chapter: number; shade?: number }) {
  const look = SCENES[chapter] ?? SCENES[1];
  return (
    <div className="scenery" style={{ ['--shade' as string]: shade }} aria-hidden="true">
      <img key={look.image} src={look.image} alt="" draggable={false} />
    </div>
  );
}
