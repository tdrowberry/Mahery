import type { CSSProperties } from 'react';
import { clipOf, clipUrl, cutOf, posterUrl } from './footage';
import { PLACES } from './looks';
import type { Shot } from './types';

/** Without a camera: the film as it is, held on what the camera would have ended on. */
export function StillShot({ shot: { clip, to, him, place, flip } }: { shot: Shot }) {
  const c = clipOf(clip), cut = him && cutOf(him.art), asp = c ? c.w / c.h : 2.25, W = `max(100cqw, ${asp * 100}cqh) / ${to.h}`, H = `max(${100 / asp}cqw, 100cqh) / ${to.h}`;
  const box: CSSProperties = { width: `calc(${W})`, height: `calc(${H})`, left: `clamp(100cqw - ${W}, 50cqw - ${to.x} * ${W}, 0px)`, top: `clamp(100cqh - ${H}, 50cqh - ${to.y} * ${H}, 0px)` };
  const tall = him && cut ? him.h / (1 - cut.crown) : 0, wide = cut ? (tall * cut.w) / cut.h / asp : 0;
  return (
    <div className="film-still">
      <div style={box}>
        {place ? <><img src={posterUrl(PLACES[place].pic)} alt="" style={{ height: '100%', left: 0, top: 0 }} /><img src={posterUrl(clip)} alt="" style={{ height: '100%', left: 0, top: 0, transform: flip ? 'scaleX(-1)' : undefined }} /></> : <video key={clip} src={clipUrl(clip)} poster={posterUrl(clip)} autoPlay muted playsInline loop={!!c?.loop} />}
        {him && cut && <img src={posterUrl(him.art)} alt="" style={{ height: `${tall * 100}%`, left: `${(him.x - cut.mid * wide) * 100}%`, top: `${(him.y - cut.crown * tall) * 100}%` }} />}
      </div>
    </div>
  );
}
