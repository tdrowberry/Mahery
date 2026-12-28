import { asset } from '../lib/asset';
import { clipUrl, posterUrl } from './footage';
import { LOOKS } from './looks';
import type { Shot } from './types';

/** Without a camera: the film as it is, or the painting and whoever is speaking. */
export function StillShot({ shot, who }: { shot: Shot; who?: string }) {
  if (shot.clip) return <div className="film-still"><video key={shot.clip} className="reeled" src={clipUrl(shot.clip)} poster={posterUrl(shot.clip)} autoPlay muted playsInline loop /></div>;
  const cast = Object.entries(shot.cast ?? {}).filter(([k, c]) => !/^(body:|plate-)/.test(c.art) && (c.dim ?? 1) > 0.4 && (!who || k === who || k === 'me')).slice(0, 2);
  return (
    <div className="film-still">
      <img src={LOOKS[shot.look].image} alt="" className="place" />
      {cast.map(([k, c]) => <img key={k} src={asset(`/art/film/${c.art}.webp`)} alt="" className="one" style={{ left: `${50 + c.x * 22}%` }} />)}
    </div>
  );
}
