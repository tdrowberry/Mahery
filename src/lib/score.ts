import { create } from 'zustand';
import type { AnimalId } from '../data/types';
import { watchScreen } from './onScreen';
import { audio, env, hiss, mixBus, noiseLoop, out, tone } from './sfx';

// The sound of the story: what is heard under a scene (beds), what lands on a cut (cues), and
// which music plays. Like the rest of the effects these are made as they play, not downloaded.

export type AmbientBed = 'fire' | 'wind' | 'night' | 'river' | 'rain' | 'storm' | 'wood' | 'crows' | 'drone' | 'heart';
export type CueName = 'boom' | 'riser' | 'howl' | 'whisper' | 'sting' | 'beat' | 'thunder' | 'fall' | 'bond' | 'blade' | 'steps' | 'splash' | 'breath' | 'drum' | 'wings' | 'crack' | 'spears' | 'hope' | 'title' | 'leaves' | 'silk' | 'roar' | 'grief' | `call:${AnimalId}`;

// ---------- music ----------

interface Score { music: 'theme' | 'camp' | 'none' | null; duck: number; set: (s: Partial<Pick<Score, 'music' | 'duck'>>) => void }
/** What the story asks of the music; null leaves it to the screen. */
export const useScore = create<Score>((set) => ({ music: null, duck: 1, set: (s) => set(s) }));

// ---------- beds ----------

interface Bed { gain: GainNode; stop: () => void }
const live = new Map<AmbientBed, Bed>();
let want: Partial<Record<AmbientBed, number>> = {};
let timer = 0;

function noiseThrough(c: AudioContext, to: AudioNode, kind: BiquadFilterType, f: number, q: number, level: number, wobble = 0, rate = 0.13) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseLoop(); s.loop = true; b.type = kind; b.frequency.value = f; b.Q.value = q; g.gain.value = level;
  s.connect(b).connect(g).connect(to); s.start(0, Math.random() * 1.8);
  const all: AudioScheduledSourceNode[] = [s];
  if (wobble) for (const [r, k, p] of [[rate, 1, g.gain], [rate * 2.7, 0.5, g.gain]] as const) { const o = c.createOscillator(), d = c.createGain(); o.frequency.value = r * (0.9 + Math.random() * 0.2); d.gain.value = level * wobble * k; o.connect(d).connect(p); o.start(); all.push(o); }
  return all;
}
function hum(c: AudioContext, to: AudioNode, f: number, level: number, type: OscillatorType = 'sine', detune = 0) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune; g.gain.value = level; o.connect(g).connect(to); o.start(); return [o] as AudioScheduledSourceNode[];
}
const BEDS: Record<AmbientBed, (c: AudioContext, g: AudioNode) => AudioScheduledSourceNode[]> = {
  fire: (c, g) => [...noiseThrough(c, g, 'lowpass', 190, 0.6, 0.5, 0.35, 0.7), ...noiseThrough(c, g, 'bandpass', 1300, 0.5, 0.045, 0.5, 1.7)],
  wind: (c, g) => [...noiseThrough(c, g, 'bandpass', 330, 0.8, 0.42, 0.55, 0.09), ...noiseThrough(c, g, 'bandpass', 820, 2.4, 0.09, 0.8, 0.14)],
  night: (c, g) => noiseThrough(c, g, 'lowpass', 260, 0.5, 0.14, 0.3, 0.06),
  river: (c, g) => [...noiseThrough(c, g, 'bandpass', 520, 0.5, 0.3, 0.18, 0.4), ...noiseThrough(c, g, 'bandpass', 2100, 0.7, 0.09, 0.35, 1.3), ...noiseThrough(c, g, 'lowpass', 150, 0.6, 0.4, 0.2, 0.2)],
  rain: (c, g) => [...noiseThrough(c, g, 'highpass', 2600, 0.4, 0.13, 0.12, 0.2), ...noiseThrough(c, g, 'bandpass', 900, 0.4, 0.13, 0.15, 0.15)],
  storm: (c, g) => [...noiseThrough(c, g, 'bandpass', 480, 2.2, 0.5, 0.7, 0.17), ...noiseThrough(c, g, 'bandpass', 1150, 5, 0.18, 0.9, 0.23), ...noiseThrough(c, g, 'lowpass', 140, 0.7, 0.6, 0.4, 0.1)],
  wood: (c, g) => [...noiseThrough(c, g, 'bandpass', 210, 0.7, 0.26, 0.5, 0.07), ...noiseThrough(c, g, 'highpass', 4200, 0.6, 0.012, 0.7, 0.3)],
  crows: (c, g) => noiseThrough(c, g, 'bandpass', 260, 0.7, 0.18, 0.5, 0.08),
  drone: (c, g) => [...hum(c, g, 55, 0.2), ...hum(c, g, 55, 0.13, 'triangle', 9), ...hum(c, g, 82.4, 0.075, 'sine', -5), ...hum(c, g, 58.3, 0.05, 'sine')],
  heart: () => [],
};

function crackle() { const c = audio(); if (!c) return; for (let i = 0; i < 1 + Math.random() * 3; i++) hiss({ f: 1800 + Math.random() * 3000, q: 2, dur: 0.012 + Math.random() * 0.03, peak: 0.05 + Math.random() * 0.12, at: Math.random() * 0.25, attack: 0.001, pan: Math.random() * 0.6 - 0.3 }); }
function cricket() { const f = 3900 + Math.random() * 500, pan = Math.random() * 1.4 - 0.7; for (let i = 0; i < 4 + Math.random() * 4; i++) tone({ f, dur: 0.022, peak: 0.011, at: i * 0.062, attack: 0.008, pan }); }
function crow(level = 1) { const pan = Math.random() * 1.4 - 0.7, n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { tone({ f: 640, to: 430, dur: 0.17, peak: 0.035 * level, type: 'sawtooth', at: i * 0.31, attack: 0.02, pan }); hiss({ f: 1500, to: 1000, q: 3, dur: 0.17, peak: 0.07 * level, at: i * 0.31, attack: 0.02, pan }); } }
function drip() { tone({ f: 900 + Math.random() * 900, to: 1900, dur: 0.05, peak: 0.022, pan: Math.random() * 1.4 - 0.7 }); }

let pulse = 0;
function tick() {
  if (!audio()) return;
  const R = Math.random, on = (b: AmbientBed) => want[b] ?? 0;
  if (R() < on('fire') * 0.55) crackle();
  if (R() < on('night') * 0.3) cricket();
  if (R() < on('crows') * 0.09) crow(on('crows'));
  if (R() < on('river') * 0.22) drip();
  if (R() < on('wood') * 0.035) tone({ f: 190, to: 150, dur: 0.5, peak: 0.03, type: 'triangle', attack: 0.15, pan: R() * 1.4 - 0.7 });
  if (on('heart') > 0 && (pulse = (pulse + 1) % 4) === 0) CUES.beat(on('heart'));
}

/** Set what is heard under the scene. Anything not named fades out. */
export function setBeds(next: Partial<Record<AmbientBed, number>>) {
  want = next;
  const c = audio(), bus = mixBus();
  if (!c || !bus) return;
  for (const [id, bed] of live) if (!next[id]) { live.delete(id); bed.gain.gain.cancelScheduledValues(c.currentTime); bed.gain.gain.setTargetAtTime(0, c.currentTime, 0.5); setTimeout(bed.stop, 2600); }
  for (const [id, level] of Object.entries(next) as [AmbientBed, number][]) {
    let b = live.get(id);
    if (!b) { const gain = c.createGain(); gain.gain.value = 0; gain.connect(bus); const src = BEDS[id](c, gain); b = { gain, stop: () => { for (const s of src) { try { s.stop(); } catch { /* already over */ } } gain.disconnect(); } }; live.set(id, b); }
    b.gain.gain.cancelScheduledValues(c.currentTime); b.gain.gain.setTargetAtTime(level * 0.62, c.currentTime, 0.7);
  }
  window.clearInterval(timer);
  if (Object.keys(next).length) timer = window.setInterval(tick, 260);
}
/** Browsers hold sound back until the first press; ask for the same scene again once it comes. */
export const wakeBeds = () => { if (Object.keys(want).length && !live.size) setBeds(want); };
// the scene may have changed while nobody was here
watchScreen((on) => { if (on && (live.size || Object.keys(want).length)) setBeds(want); });

// ---------- cues ----------

function voice(f: number, to: number, dur: number, peak: number, pan = 0, at = 0) { // a held, open sound: a horn, a howl, a choir far off
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, g = env(c, t, peak, dur * 0.35, dur * 0.65), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 1.6, t); lp.frequency.linearRampToValueAtTime(f * 3.6, t + dur * 0.4); lp.frequency.linearRampToValueAtTime(f * 1.4, t + dur);
  for (const d of [-7, 0, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(to, t + dur * 0.4); o.frequency.linearRampToValueAtTime(to * 0.985, t + dur); o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
  lp.connect(g); out(c, g, pan);
}
/** One throat: a buzz pushed through two resonances, with breath behind it and a tremble in it. */
function throat({ f, to = f, end = to, dur, v, open = 3, rough = 0, breath = 0.3, at = 0, attack = 0.12, pan = 0 }: { f: number; to?: number; end?: number; dur: number; v: number; open?: number; rough?: number; breath?: number; at?: number; attack?: number; pan?: number }) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, g = env(c, t, v, dur * attack, dur * (1 - attack)), mouth = c.createBiquadFilter(), nose = c.createBiquadFilter(), k = c.createGain();
  mouth.type = 'bandpass'; mouth.Q.value = 1.1; mouth.frequency.setValueAtTime(f * open * 0.7, t); mouth.frequency.linearRampToValueAtTime(to * open * 1.25, t + dur * 0.4); mouth.frequency.linearRampToValueAtTime(end * open * 0.7, t + dur);
  nose.type = 'lowpass'; nose.frequency.value = Math.min(7000, Math.max(f, to) * open * 1.6); k.gain.value = 1;
  for (const [d, type] of [[-9, 'sawtooth'], [8, 'sawtooth'], [-1200, 'triangle']] as const) { const o = c.createOscillator(); o.type = type; o.detune.value = d; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(to, t + dur * 0.35); o.frequency.linearRampToValueAtTime(end, t + dur); o.connect(mouth); o.start(t); o.stop(t + dur + 0.1); }
  if (rough) { const l = c.createOscillator(), d = c.createGain(); l.type = 'square'; l.frequency.value = rough; d.gain.value = 0.42; l.connect(d).connect(k.gain); l.start(t); l.stop(t + dur + 0.1); }
  mouth.connect(k).connect(nose).connect(g); out(c, g, pan);
  if (breath) hiss({ f: to * open * 1.6, to: end * open, q: 0.7, dur: dur * 0.8, attack: dur * attack, peak: v * breath * 0.4, at, pan });
}
const CALLS: Record<AnimalId, (v: number) => void> = {
  bear: (v) => { throat({ f: 62, to: 88, end: 54, dur: 1.5, v: 0.5 * v, open: 6, rough: 23, breath: 0.7 }); throat({ f: 48, dur: 0.6, v: 0.26 * v, open: 6, rough: 19, breath: 0.9, at: 1.35 }); },
  moose: (v) => { throat({ f: 96, to: 128, end: 88, dur: 1.9, v: 0.34 * v, open: 4, rough: 11, breath: 0.4, attack: 0.3 }); hiss({ f: 460, to: 240, q: 0.7, dur: 0.5, attack: 0.05, peak: 0.12 * v, at: 1.9 }); },
  boar: (v) => { for (const at of [0, 0.24, 0.42]) throat({ f: 84, to: 118, end: 70, dur: 0.2, v: 0.42 * v, open: 6, rough: 34, breath: 0.9, at }); throat({ f: 420, to: 760, end: 380, dur: 0.42, v: 0.13 * v, open: 3, rough: 41, breath: 0.4, at: 0.66 }); },
  wolf: (v) => { throat({ f: 300, to: 455, end: 330, dur: 2.7, v: 0.13 * v, open: 1.6, breath: 0.1, attack: 0.3 }); },
  elk: (v) => { throat({ f: 330, to: 1040, end: 1180, dur: 1.7, v: 0.1 * v, open: 1.3, breath: 0.12, attack: 0.25 }); for (const at of [1.85, 2.08, 2.3]) throat({ f: 150, end: 110, dur: 0.17, v: 0.2 * v, open: 5, rough: 30, breath: 0.8, at }); },
  platypus: (v) => { for (let i = 0; i < 6; i++) throat({ f: 190 + i * 8, end: 150, dur: 0.075, v: 0.17 * v, open: 6, rough: 52, breath: 0.6, at: i * 0.1 }); },
  mountainLion: (v) => { throat({ f: 74, to: 92, end: 64, dur: 1.2, v: 0.36 * v, open: 7, rough: 27, breath: 0.8 }); throat({ f: 380, to: 640, end: 260, dur: 1, v: 0.12 * v, open: 3.4, rough: 33, breath: 0.7, at: 0.8 }); },
  bobcat: (v) => { throat({ f: 420, to: 610, end: 350, dur: 0.75, v: 0.11 * v, open: 2.8, rough: 21, breath: 0.4 }); throat({ f: 96, end: 80, dur: 0.8, v: 0.18 * v, open: 6, rough: 25, breath: 0.8, at: 0.65 }); },
  buffalo: (v) => { throat({ f: 46, to: 58, end: 40, dur: 1.8, v: 0.55 * v, open: 7, rough: 13, breath: 0.6, attack: 0.25 }); hiss({ f: 380, to: 170, q: 0.7, dur: 0.6, attack: 0.05, peak: 0.16 * v, at: 1.75 }); },
  eagle: (v) => { for (let i = 0; i < 7; i++) throat({ f: 2350 - i * 120, to: 2700 - i * 130, end: 2000 - i * 110, dur: 0.13 - i * 0.004, v: 0.075 * v * (1 - i * 0.07), open: 1.1, breath: 0.1, at: i * 0.135, pan: 0.3 }); },
  falcon: (v) => { for (let i = 0; i < 6; i++) throat({ f: 1500, to: 2050, end: 1400, dur: 0.1, v: 0.085 * v, open: 1.4, rough: 60, breath: 0.35, at: i * 0.15, pan: 0.3 }); },
};
const CUES: Record<Exclude<CueName, `call:${string}`>, (v: number) => void> = {
  boom: (v) => { tone({ f: 62, to: 24, dur: 2.2, peak: 0.95 * v, attack: 0.006 }); tone({ f: 118, to: 36, dur: 0.6, peak: 0.5 * v }); hiss({ f: 260, to: 50, dur: 1.5, peak: 0.55 * v, kind: 'lowpass' }); hiss({ f: 2200, to: 500, q: 0.6, dur: 0.12, peak: 0.12 * v }); },
  riser: (v) => { hiss({ f: 220, to: 3600, q: 2, dur: 0.12, attack: 1.7, peak: 0.2 * v }); tone({ f: 70, to: 150, dur: 0.12, attack: 1.7, peak: 0.24 * v, type: 'sawtooth' }); },
  howl: (v) => { voice(330, 495, 2.6, 0.075 * v, -0.4); voice(262, 392, 2.9, 0.045 * v, 0.5, 0.9); },
  whisper: (v) => { for (let i = 0; i < 6; i++) hiss({ f: 2600 + Math.random() * 2600, q: 3, dur: 0.13, peak: 0.055 * v, at: i * 0.15 + Math.random() * 0.06, attack: 0.05, pan: Math.random() * 1.6 - 0.8 }); },
  sting: (v) => { voice(147, 147, 2.6, 0.12 * v); voice(156, 155, 2.4, 0.075 * v, 0.3); tone({ f: 49, to: 41, dur: 2, peak: 0.45 * v, attack: 0.05 }); },
  beat: (v) => { tone({ f: 58, to: 34, dur: 0.17, peak: 0.6 * v }); tone({ f: 52, to: 32, dur: 0.2, peak: 0.42 * v, at: 0.24 }); },
  thunder: (v) => { hiss({ f: 900, to: 90, q: 0.5, dur: 0.5, peak: 0.42 * v }); for (let i = 0; i < 5; i++) hiss({ f: 170 - i * 18, to: 42, dur: 1.5, peak: 0.5 * v * (1 - i * 0.14), kind: 'lowpass', at: 0.18 + i * 0.38 + Math.random() * 0.2, attack: 0.1, pan: Math.random() - 0.5 }); },
  fall: (v) => { tone({ f: 110, to: 36, dur: 0.4, peak: 0.55 * v }); hiss({ f: 380, to: 90, dur: 0.35, peak: 0.42 * v, kind: 'lowpass' }); },
  bond: (v) => { [98, 147, 196, 294, 392].forEach((f, i) => tone({ f, dur: 2.4, peak: 0.07 * v, type: 'triangle', at: i * 0.16, attack: 0.5 })); tone({ f: 49, to: 65, dur: 2.2, peak: 0.42 * v, attack: 0.5 }); hiss({ f: 500, to: 3200, q: 1.2, dur: 1, attack: 0.8, peak: 0.06 * v }); },
  blade: (v) => { hiss({ f: 3200, to: 6400, q: 5, dur: 0.55, peak: 0.13 * v, attack: 0.07 }); for (const f of [2480, 3710]) tone({ f, dur: 1.1, peak: 0.028 * v, at: 0.08, attack: 0.02 }); },
  steps: (v) => { for (let i = 0; i < 4; i++) { hiss({ f: 320, to: 110, dur: 0.1, peak: 0.22 * v, kind: 'lowpass', at: i * 0.44 }); hiss({ f: 2400, q: 0.8, dur: 0.06, peak: 0.025 * v, at: i * 0.44 + 0.03, attack: 0.015 }); } },
  splash: (v) => { hiss({ f: 1100, to: 340, q: 0.6, dur: 0.75, peak: 0.42 * v, attack: 0.02 }); hiss({ f: 3400, to: 1500, q: 0.8, dur: 0.5, peak: 0.12 * v, at: 0.06 }); tone({ f: 130, to: 50, dur: 0.35, peak: 0.42 * v }); },
  breath: (v) => { hiss({ f: 700, to: 1300, q: 1.2, dur: 0.35, attack: 0.45, peak: 0.075 * v }); hiss({ f: 1000, to: 460, q: 1.2, dur: 0.75, attack: 0.2, peak: 0.06 * v, at: 1 }); },
  drum: (v) => { for (const [at, p] of [[0, 1], [0.5, 0.5], [0.75, 0.62], [1.5, 1]]) { tone({ f: 88, to: 48, dur: 0.42, peak: 0.62 * v * p, at }); hiss({ f: 300, dur: 0.07, peak: 0.16 * v * p, at, kind: 'lowpass' }); } },
  wings: (v) => { for (let i = 0; i < 5; i++) hiss({ f: 380, to: 900, q: 0.8, dur: 0.1, attack: 0.05, peak: 0.24 * v * (1 - i * 0.12), at: i * 0.15, pan: -0.5 + i * 0.25 }); },
  crack: (v) => { hiss({ f: 2600, to: 420, q: 1, dur: 0.24, peak: 0.42 * v }); tone({ f: 240, to: 52, dur: 0.7, peak: 0.42 * v }); for (let i = 0; i < 5; i++) hiss({ f: 3400 - i * 300, q: 4, dur: 0.03, peak: 0.13 * v, at: 0.1 + Math.random() * 0.7 }); },
  spears: (v) => { for (let i = 0; i < 3; i++) { hiss({ f: 2000, to: 900, q: 1.5, dur: 0.07, peak: 0.16 * v, at: i * 0.07, pan: i * 0.5 - 0.5 }); tone({ f: 400, to: 270, dur: 0.08, peak: 0.13 * v, type: 'triangle', at: i * 0.07 + 0.02, pan: i * 0.5 - 0.5 }); } },
  hope: (v) => { [196, 247, 294, 392, 494].forEach((f, i) => tone({ f, dur: 2.4, peak: 0.055 * v, at: i * 0.2, attack: 0.35 })); tone({ f: 98, dur: 2.6, peak: 0.16 * v, attack: 0.5 }); },
  title: (v) => { CUES.boom(v); voice(98, 98, 4.2, 0.13 * v); voice(147, 147, 4.4, 0.09 * v, -0.4, 0.1); voice(196, 196, 4.4, 0.06 * v, 0.4, 0.2); [392, 587, 784].forEach((f, i) => tone({ f, dur: 3, peak: 0.03 * v, at: 0.5 + i * 0.28, attack: 0.5 })); },
  leaves: (v) => hiss({ f: 2600, to: 1700, q: 0.7, dur: 0.9, attack: 0.3, peak: 0.075 * v }),
  silk: (v) => { for (let i = 0; i < 7; i++) tone({ f: 1500 + Math.random() * 1700, to: 1200, dur: 0.3, peak: 0.013 * v, at: Math.random() * 0.8, pan: Math.random() * 1.6 - 0.8 }); hiss({ f: 5200, q: 2, dur: 0.6, attack: 0.3, peak: 0.02 * v }); },
  roar: (v) => { voice(66, 104, 1.5, 0.34 * v); hiss({ f: 520, to: 200, q: 0.7, dur: 1.1, attack: 0.16, peak: 0.24 * v }); },
  grief: (v) => { voice(196, 185, 3.4, 0.06 * v, -0.2); voice(233, 220, 3.6, 0.045 * v, 0.3, 0.5); tone({ f: 49, dur: 3, peak: 0.22 * v, attack: 0.8 }); },
};
export const playCue = (name: string, v = 1) => (name.startsWith('call:') ? CALLS[name.slice(5) as AnimalId] : CUES[name as keyof typeof CUES])?.(v);
