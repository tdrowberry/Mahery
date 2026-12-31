import type { CSSProperties } from 'react';
import { clipOf, clipUrl, posterUrl } from './footage';
import { castUrl, rigOf, tallOf, type Actor } from './puppets';
import { marchAt, ridge } from './march';
import { asset } from '../lib/asset';
import type { Shot } from './types';

/** somebody in the picture, standing still: the parts of his sheet laid where they belong */
function Figure({ a, wide, pic }: { a: Actor; wide: number; pic?: string }) {
  // whoever is caught in the middle of a fight stands there instead, if there is a drawing of him standing
  const who = ({ oldChief: 'yorrun', 'enemy-snake': 'sessik', 'enemy-spider': 'vethra', 'enemy-crocodile': 'drevik', 'enemy-vulture': 'skarrow', 'enemy-raven': 'corvath' } as Record<string, string>)[a.who] ?? a.who;
  const view = a.view && rigOf(who, a.view) !== rigOf(who, 'f') ? a.view : 'f', rig = rigOf(who, view);
  if (!rig) return null;
  const last = (a.keys ?? []).reduce<{ x: number; y: number; h: number }>((s, k) => ({ x: k.x ?? s.x, y: k.y ?? s.y, h: k.h ?? s.h }), { x: a.x, y: a.y, h: a.h });
  const eyes = rig.eyes.length ? [rig.eyes.reduce((s, e) => s + e[0], 0) / rig.eyes.length, rig.eyes.reduce((s, e) => s + e[1], 0) / rig.eyes.length] : [rig.neck[0], rig.chin - rig.head * 0.5];
  const [px, py] = a.face ? eyes : [rig.neck[0], rig.h - 12], size = (last.h * 1000) / (a.face ? rig.head : tallOf(rig)), flip = a.look && rig.face && a.look !== rig.face ? -1 : 1;
  return (
    <g transform={`translate(${last.x * wide} ${last.y * 1000}) scale(${size * flip} ${size}) translate(${-px} ${-py})`} style={{ filter: `brightness(${0.8 * (1 - (a.dark ?? 0) * ((a.dark ?? 0) > 0.9 ? 1 : 0.8))})${a.soft ? ` blur(${a.soft * 9}px)` : ''}` }}>
      {rig.parts.map(([sx, sy, w, h, x, y], i) => <svg key={i} x={x} y={y} width={w} height={h} viewBox={`${sx} ${sy} ${w} ${h}`}><image href={pic ?? castUrl(who, view)} width={rig.sheet[0]} height={rig.sheet[1]} /></svg>)}
    </g>
  );
}

/** Without a camera: the film as it is, held on what the camera would have ended on. */
export function StillShot({ shot: { clip, to, cast, flip, march } }: { shot: Shot }) {
  const c = clipOf(clip), asp = c ? c.w / c.h : 2.25, W = `max(100cqw, ${asp * 100}cqh) / ${to.h}`, H = `max(${100 / asp}cqw, 100cqh) / ${to.h}`;
  const box: CSSProperties = { width: `calc(${W})`, height: `calc(${H})`, left: `clamp(100cqw - ${W}, 50cqw - ${to.x} * ${W}, 0px)`, top: `clamp(100cqh - ${H}, 50cqh - ${to.y} * ${H}, 0px)` };
  const turned = flip ? { transform: 'scaleX(-1)' } : undefined;
  return (
    <div className="film-still">
      <div style={box}>
        {c?.still ? <img src={posterUrl(clip)} alt="" style={{ height: '100%', left: 0, top: 0, ...turned }} /> : <video key={clip} src={clipUrl(clip)} poster={posterUrl(clip)} autoPlay muted playsInline loop={!!c?.loop} style={turned} />}
        {march && <svg viewBox={`0 0 ${asp * 1000} 1000`} aria-hidden="true">{marchAt(0, asp).filter(({ w }) => !w.bird).map(({ w, x, key }) => <Figure key={key} a={{ ...w.actor, x, y: ridge(x) + 0.004 }} wide={asp * 1000} pic={asset(`/art/cast/${w.pic.slice(5)}.webp`)} />)}</svg>}
        {cast && <svg viewBox={`0 0 ${asp * 1000} 1000`} aria-hidden="true">{cast.map((a, i) => <Figure key={i} a={a} wide={asp * 1000} />)}</svg>}
      </div>
    </div>
  );
}
