import { useAudioSettings } from '../state/audioStore';
import { onScreen, watchScreen } from './onScreen';

// Every sound effect in the game, made from oscillators and filtered noise as it plays. There are
// no sound files to download, and no two blows sound quite the same.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let room: ConvolverNode | null = null;
let noise: AudioBuffer | null = null;

/** The shared audio context, or null while sound is off or nobody is here to listen. */
export function audio(): AudioContext | null {
  const { sfxVolume, muted } = useAudioSettings.getState();
  if (muted || sfxVolume <= 0 || !onScreen() || typeof AudioContext === 'undefined') return null;
  if (!ctx) {
    ctx = new AudioContext();
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -16; squeeze.ratio.value = 5; squeeze.attack.value = 0.002; squeeze.release.value = 0.16;
    master = ctx.createGain();
    master.connect(squeeze).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a short outdoor tail
    const len = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < len; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.4; }
    room = ctx.createConvolver(); room.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.16;
    room.connect(wet).connect(master);
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => { /* waiting for a gesture */ });
  master!.gain.value = sfxVolume * 0.9;
  return ctx;
}

// whatever is still sounding stops where it is when the player leaves, and goes on when they are back
watchScreen((on) => { if (!on) void ctx?.suspend().catch(() => { /* already stopped */ }); else if (ctx) audio(); });

/** two seconds of white noise to filter into wind, water and fire */
export const noiseLoop = () => noise;
/** where long sounds join the mix: already under the effects volume */
export const mixBus = () => master;

const vary = (v: number, by = 0.08) => v * (1 + (Math.random() * 2 - 1) * by);

export function out(c: AudioContext, g: GainNode, pan = 0, wet = true) {
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
  g.connect(p).connect(master!);
  if (wet) p.connect(room!);
}
export function env(c: AudioContext, t: number, peak: number, attack: number, decay: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}
export interface Tone { f: number; to?: number; dur: number; peak: number; type?: OscillatorType; at?: number; attack?: number; pan?: number }
export function tone({ f, to, dur, peak, type = 'sine', at = 0, attack = 0.004, pan = 0 }: Tone) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = env(c, t, peak, attack, dur);
  o.type = type; o.frequency.setValueAtTime(vary(f, 0.03), t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + attack + dur);
  o.connect(g); out(c, g, pan); o.start(t); o.stop(t + attack + dur + 0.05);
}
export interface Hiss { f: number; to?: number; q?: number; dur: number; peak: number; kind?: BiquadFilterType; at?: number; attack?: number; pan?: number }
export function hiss({ f, to, q = 1, dur, peak, kind = 'bandpass', at = 0, attack = 0.004, pan = 0 }: Hiss) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = env(c, t, peak, attack, dur);
  s.buffer = noise; b.type = kind; b.Q.value = q;
  b.frequency.setValueAtTime(vary(f), t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, t + attack + dur);
  s.connect(b).connect(g); out(c, g, pan); s.start(t, Math.random()); s.stop(t + attack + dur + 0.05);
}

export const sfx = {
  tick: () => tone({ f: 1500, to: 1100, dur: 0.04, peak: 0.05, type: 'triangle' }),
  select: () => { tone({ f: 620, dur: 0.07, peak: 0.08, type: 'triangle' }); tone({ f: 930, dur: 0.09, peak: 0.06, type: 'triangle', at: 0.045 }); },
  deny: () => { tone({ f: 190, to: 140, dur: 0.12, peak: 0.12, type: 'square' }); },
  turn: () => { tone({ f: 523, dur: 0.22, peak: 0.05 }); tone({ f: 784, dur: 0.3, peak: 0.045, at: 0.07 }); },
  whoosh: (pan = 0, power = 1) => hiss({ f: 420, to: 1900, q: 1.6, dur: 0.17, peak: 0.22 * power, attack: 0.06, pan }),
  step: (pan = 0) => hiss({ f: 260, to: 120, dur: 0.09, peak: 0.16, kind: 'lowpass', pan }),
  hit: (pan = 0, power = 1) => {
    tone({ f: 170 * (1.1 - power * 0.12), to: 44, dur: 0.17 + power * 0.06, peak: 0.55 * power, pan });
    hiss({ f: 1500, to: 380, q: 0.8, dur: 0.09, peak: 0.5 * power, pan });
    hiss({ f: 3800, q: 0.7, dur: 0.035, peak: 0.22 * power, kind: 'highpass', pan });
  },
  claw: (pan = 0) => { for (let i = 0; i < 3; i++) hiss({ f: 3300 - i * 420, to: 1300, q: 3, dur: 0.09, peak: 0.22, at: i * 0.026, pan }); },
  crit: (pan = 0) => { tone({ f: 96, to: 30, dur: 0.5, peak: 0.85, pan }); hiss({ f: 900, to: 160, q: 0.6, dur: 0.3, peak: 0.55, pan }); tone({ f: 1250, to: 420, dur: 0.16, peak: 0.12, type: 'sawtooth', pan }); },
  heavy: (pan = 0) => { tone({ f: 74, to: 26, dur: 0.75, peak: 0.95, pan }); hiss({ f: 420, to: 70, dur: 0.6, peak: 0.6, kind: 'lowpass', pan }); },
  block: (pan = 0) => { for (const f of [540, 813, 1290]) tone({ f, dur: 0.22, peak: 0.1, type: 'triangle', pan }); hiss({ f: 2400, q: 4, dur: 0.07, peak: 0.2, pan }); },
  miss: (pan = 0) => hiss({ f: 900, to: 2600, q: 2, dur: 0.18, peak: 0.13, attack: 0.05, pan }),
  stagger: (pan = 0) => {
    for (const f of [1740, 2310, 3120, 3990]) tone({ f: vary(f), dur: 0.32, peak: 0.07, type: 'triangle', pan });
    hiss({ f: 2900, to: 700, q: 0.8, dur: 0.32, peak: 0.42, pan }); tone({ f: 130, to: 36, dur: 0.55, peak: 0.7, pan });
  },
  heal: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.5, peak: 0.07, at: i * 0.065, attack: 0.02 })),
  buff: () => { [294, 440, 587].forEach((f, i) => tone({ f, dur: 0.45, peak: 0.08, type: 'triangle', at: i * 0.05, attack: 0.02 })); hiss({ f: 500, to: 3000, q: 1.2, dur: 0.4, peak: 0.07, attack: 0.1 }); },
  shield: () => { tone({ f: 330, to: 495, dur: 0.4, peak: 0.1, type: 'triangle', attack: 0.03 }); tone({ f: 990, dur: 0.5, peak: 0.05, at: 0.06 }); },
  curse: () => { tone({ f: 220, to: 104, dur: 0.6, peak: 0.13, type: 'sawtooth', attack: 0.05 }); tone({ f: 233, to: 98, dur: 0.6, peak: 0.1, type: 'sawtooth', attack: 0.05 }); hiss({ f: 700, to: 250, q: 2, dur: 0.5, peak: 0.1, attack: 0.1 }); },
  charge: () => { tone({ f: 70, to: 230, dur: 0.85, peak: 0.2, type: 'sawtooth', attack: 0.3 }); hiss({ f: 200, to: 1700, q: 2, dur: 0.8, peak: 0.13, attack: 0.4 }); },
  shoot: (pan = 0) => { tone({ f: 880, to: 170, dur: 0.24, peak: 0.16, type: 'sawtooth', pan }); hiss({ f: 1900, to: 500, dur: 0.24, peak: 0.24, pan }); },
  venom: (pan = 0) => { hiss({ f: 2600, to: 800, q: 6, dur: 0.3, peak: 0.3, pan }); tone({ f: 340, to: 120, dur: 0.2, peak: 0.13, pan }); },
  roar: (pan = 0) => {
    const c = audio(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), depth = c.createGain(), f = c.createBiquadFilter(), g = env(c, t, 0.42, 0.12, 0.95);
    o.type = o2.type = 'sawtooth'; o.frequency.setValueAtTime(74, t); o.frequency.linearRampToValueAtTime(118, t + 0.25); o.frequency.exponentialRampToValueAtTime(52, t + 1.05);
    o2.frequency.setValueAtTime(111, t); o2.frequency.exponentialRampToValueAtTime(70, t + 1.05);
    lfo.frequency.value = 27; depth.gain.value = 17; lfo.connect(depth); depth.connect(o.frequency); depth.connect(o2.frequency);
    f.type = 'lowpass'; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(1250, t + 0.3); f.frequency.exponentialRampToValueAtTime(260, t + 1.05);
    o.connect(f); o2.connect(f); f.connect(g); out(c, g, pan);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + 1.2); }
    hiss({ f: 600, to: 200, q: 0.7, dur: 0.9, peak: 0.24, attack: 0.12, pan });
  },
  down: (pan = 0) => { tone({ f: 120, to: 32, dur: 0.6, peak: 0.6, at: 0.22, pan }); hiss({ f: 300, to: 90, dur: 0.4, peak: 0.4, kind: 'lowpass', at: 0.22, pan }); },
  bond: () => { [196, 294, 392, 587, 784].forEach((f, i) => tone({ f, dur: 0.9, peak: 0.09, type: 'triangle', at: i * 0.045, attack: 0.03 })); tone({ f: 65, to: 98, dur: 0.9, peak: 0.4, attack: 0.1 }); },
  victory: () => [392, 523, 659, 784, 1047].forEach((f, i) => { tone({ f, dur: 0.9, peak: 0.1, type: 'triangle', at: i * 0.13, attack: 0.015 }); tone({ f: f / 2, dur: 0.9, peak: 0.07, at: i * 0.13 }); }),
  defeat: () => [330, 294, 247, 165].forEach((f, i) => tone({ f, dur: 1.1, peak: 0.12, type: 'triangle', at: i * 0.26, attack: 0.03 })),
  level: () => [523, 784, 1047, 1319, 1568].forEach((f, i) => tone({ f, dur: 0.6, peak: 0.08, at: i * 0.08, attack: 0.01 })),
  coin: () => { tone({ f: 1320, dur: 0.12, peak: 0.07, type: 'triangle' }); tone({ f: 1980, dur: 0.24, peak: 0.07, type: 'triangle', at: 0.06 }); },
};
