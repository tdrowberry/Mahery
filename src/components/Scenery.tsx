import { asset } from '../lib/asset';

const COUNTRY = ['gulch', 'wood', 'river', 'ice', 'black', 'camp'];

/** The country behind every menu: the place the story has reached, as it is painted in the film and out of focus. */
export function Scenery({ chapter, shade = 0.55 }: { chapter: number; shade?: number }) {
  const pic = asset(`/art/movie/at-${COUNTRY[chapter - 1] ?? COUNTRY[0]}.webp`);
  return (
    <div className="scenery" style={{ ['--shade' as string]: shade }} aria-hidden="true">
      <img key={pic} src={pic} alt="" draggable={false} />
    </div>
  );
}
