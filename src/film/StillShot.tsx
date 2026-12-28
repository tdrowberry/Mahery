import { clipOf, clipUrl, posterUrl } from './footage';
import type { Shot } from './types';

/** Without a camera: the film as it is. */
export const StillShot = ({ shot: { clip } }: { shot: Shot }) => <div className="film-still"><video key={clip} src={clipUrl(clip)} poster={posterUrl(clip)} autoPlay muted playsInline loop={!!clipOf(clip)?.loop} /></div>;
