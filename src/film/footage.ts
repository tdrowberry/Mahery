import CUTS from '../data/cutouts.json';
import CLIPS from '../data/footage.json';
import { asset } from '../lib/asset';

// Footage: the drawn film itself. Each clip is a short silent mp4 in public/art/movie with its first
// frame beside it as a picture, so a shot can start the moment it is cut to and the film takes over
// from the same frame as soon as it can play.

export interface Clip {
  w: number; h: number; ms: number;
  /** what an upright phone should look at, as fractions of the picture */
  at: [number, number];
  /** it comes round to its own beginning, so it may run for as long as the line lasts */
  loop?: boolean;
  /** a painted place that does not move by itself */
  still?: boolean;
}
/** 'at-…' is a place out of focus, 'bd-…' the ground a fight happens on, 'set-…' a place of the film with nobody in it */
const STILL: Record<string, Clip> = { at: { w: 1152, h: 512, ms: 0, at: [0.5, 0.5], still: true }, bd: { w: 2560, h: 1397, ms: 0, at: [0.5, 0.5], still: true }, set: { w: 1152, h: 512, ms: 0, at: [0.5, 0.5], still: true } };
export const clipOf = (id: string): Clip | undefined => (CLIPS as unknown as Record<string, Clip>)[id] ?? STILL[id.split('-')[0]];
/** A figure cut out of its picture: its size, the middle of its head, and the top of its hair, as fractions. */
export interface Cut { w: number; h: number; mid: number; crown: number }
export const cutOf = (id: string): Cut | undefined => (CUTS as Record<string, Cut>)[id];
export const clipUrl = (id: string) => asset(`/art/movie/${id}.mp4`);
export const posterUrl = (id: string) => asset(id.startsWith('bd-') ? `/art/backdrops/${id.slice(3)}.webp` : id.startsWith('cast:') ? `/art/cast/${id.slice(5)}.webp` : `/art/movie/${id}.webp`);

/** The projector: keeps the clip on screen running and has the next one threaded and waiting. */
export class Projector {
  private files = new Map<string, Promise<string>>();
  private reels = new Map<string, HTMLVideoElement>();
  private order: string[] = [];
  running: string | null = null;
  still = false;

  /** Fetch a clip whole: a phone on a poor line must not stop in the middle of a shot. */
  fetch(id: string): Promise<string> {
    let p = this.files.get(id);
    if (!p) {
      p = fetch(clipUrl(id)).then(async (r) => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return URL.createObjectURL(await r.blob()); });
      this.files.set(id, p);
      p.catch(() => this.files.delete(id));
    }
    return p;
  }
  /** the order the clips will be wanted in */
  schedule(ids: string[]) { this.order = ids.filter((i) => !clipOf(i)?.still); }

  private thread(id: string): HTMLVideoElement {
    let v = this.reels.get(id);
    if (!v) {
      v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.loop = !!clipOf(id)?.loop; v.disablePictureInPicture = true;
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      this.reels.set(id, v);
      const mine = v;
      void this.fetch(id).then((url) => { if (this.reels.get(id) !== mine) return; mine.src = url; mine.load(); if (this.running === id) this.roll(mine); }, () => { /* the first frame stands in for it */ });
    }
    return v;
  }
  private roll(v: HTMLVideoElement) { if (this.still) return; v.play().catch(() => { /* battery savers forbid it: the first frame stays */ }); }

  run(id: string) {
    if (clipOf(id)?.still) { if (this.running) this.reels.get(this.running)?.pause(); this.running = null; return; }
    const onward = this.running === id; // the next line on the same picture: closer in, but time has not stopped
    if (this.running && !onward) this.reels.get(this.running)?.pause();
    this.running = id;
    const v = this.thread(id);
    if (v.readyState > 0 && !onward) v.currentTime = 0;
    if (v.src) this.roll(v);
    // the next two are threaded now; everything else is let go, since phones only have so many projectors
    const i = this.order.indexOf(id), next = i < 0 ? [] : this.order.slice(i + 1).filter((n) => n !== id).slice(0, 2);
    for (const n of next) this.thread(n);
    for (const [k, r] of [...this.reels]) if (k !== id && !next.includes(k)) this.drop(k, r);
  }
  stop() { if (this.running) this.reels.get(this.running)?.pause(); this.running = null; }
  /** the running clip, once it has a picture to give */
  get frame(): HTMLVideoElement | null { const v = this.running ? this.reels.get(this.running) : undefined; return v && v.readyState >= 2 && v.currentTime > 0 ? v : null; }

  private drop(id: string, v: HTMLVideoElement) { v.pause(); v.removeAttribute('src'); v.load(); this.reels.delete(id); }
  keepOnly(ids: Set<string>) {
    for (const [k, v] of [...this.reels]) if (!ids.has(k)) this.drop(k, v);
    for (const [k, p] of [...this.files]) if (!ids.has(k)) { this.files.delete(k); void p.then((u) => URL.revokeObjectURL(u), () => { /* never came */ }); }
  }
  clear() { this.stop(); this.keepOnly(new Set()); this.order = []; }
}
