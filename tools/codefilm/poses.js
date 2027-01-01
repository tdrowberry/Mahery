// Where hips, hands and feet are in every drawing of a fight, for everyone on two legs (fig.js). Hands and feet are [near, far].
import { lerp } from './engine.js';
const G = { hip: [-20, -430], lean: .12, nod: -.02, hands: [[130, -610], [250, -715]], feet: [[-200, 0], [160, 0]], toes: [0, 0], elbows: [1, 1], knees: [-1, -1], grip: ['fist', 'fist'], wrist: [0, 0], face: { brow: .7, lids: 1 }, tail: 0 };
const P = (o) => ({ ...G, ...o, face: { ...G.face, ...(o.face || {}) } });
/** the drawing between two others */
export const between = (a, b, k) => { const v = (x, y) => Array.isArray(x) ? x.map((q, i) => v(q, y[i])) : typeof x === 'number' && typeof y === 'number' ? lerp(x, y, k) : k < .5 ? x : y, o = {}; for (const q in { ...a, ...b }) o[q] = q === 'face' ? { ...a.face, ...b.face, ...Object.fromEntries(Object.keys({ ...a.face, ...b.face }).map((f) => [f, lerp(a.face[f] || 0, b.face[f] || 0, k)])) } : a[q] === undefined ? b[q] : b[q] === undefined ? a[q] : v(a[q], b[q]); return o; };
const roar = { brow: 1, jaw: 1, lids: 1 }, hard = { brow: 1, lids: .8 }, pain = { brow: 1, lids: .25, jaw: .6 };
const idle = (d, h, t, lids = 1) => P({ hip: [-20 + d, -430 + h], lean: .12 + h * .0016, hands: [[130 + d * .7, -610 + h * 1.3], [250 + d * .8, -715 + h * 1.5]], tail: t, face: { lids } });
const LOW = { feet: [[-260, 0], [200, 0]], toes: [.18, 0] };
/** `next`: what must be different in the drawing on the way to the one after it, where a straight path would take a hand across the face */
export const POSES = {
  idle: [idle(0, 0, 0), idle(3, 6, .05), idle(6, 13, .1, .8), idle(7, 16, .06, .05), idle(4, 9, 0), idle(1, 2, -.04)],
  death: [
    P({ hip: [-50, -420], lean: -.16, nod: -.25, hands: [[40, -520], [200, -760]], grip: ['open', 'open'], face: pain }),
    P({ hip: [-60, -380], lean: .3, nod: .25, hands: [[150, -450], [190, -520]], face: pain }),
    P({ hip: [-60, -250], lean: .5, nod: .4, feet: [[-330, 0], [110, 0]], toes: [.9, 0], hands: [[170, -250], [300, -190]], grip: ['fist', 'open'], face: pain }),
    P({ hip: [-90, -190], lean: .95, nod: .25, feet: [[-400, -4], [-60, 0]], toes: [1.2, .3], hands: [[260, -30], [340, -30]], grip: ['flat', 'flat'], elbows: [1, 1], knees: [-1, -1], face: { brow: .6, lids: .2 }, tail: .5 }),
    P({ hip: [-110, -95], lean: 1.34, nod: .12, feet: [[-500, -6], [-420, -10]], toes: [1.45, 1.4], hands: [[330, -25], [420, -40]], grip: ['flat', 'flat'], elbows: [1, 1], face: { brow: .2, lids: 0 }, tail: .8 }),
    P({ hip: [-120, -72], lean: 1.48, nod: .1, feet: [[-570, -6], [-500, -12]], toes: [1.5, 1.5], hands: [[300, -22], [440, -32]], grip: ['flat', 'flat'], elbows: [1, 1], face: { brow: .1, lids: 0 }, tail: .9 })],
  bite: [
    P({ hip: [-60, -400], lean: .1, hands: [[40, -600], [140, -690]], grip: ['open', 'open'], face: hard }),
    P({ hip: [20, -360], lean: .55, nod: -.35, ...LOW, hands: [[180, -520], [330, -600]], grip: ['open', 'open'], face: { brow: 1, jaw: .5 } }),
    P({ hip: [90, -340], lean: .78, nod: -.55, feet: [[-330, 0], [240, 0]], toes: [.45, 0], hands: [[330, -430], [470, -560]], grip: ['open', 'open'], face: roar, tail: .35 }),
    P({ hip: [90, -345], lean: .82, nod: -.3, feet: [[-320, 0], [240, 0]], toes: [.4, 0], hands: [[330, -400], [440, -500]], grip: ['fist', 'fist'], face: { brow: 1, jaw: 0, lids: .5 }, tail: .2 }),
    P({ hip: [30, -380], lean: .45, nod: -.1, ...LOW, hands: [[180, -520], [300, -600]], face: hard }),
    P({ hip: [0, -415], lean: .22, hands: [[130, -610], [240, -690]], face: hard })],
  claw: [
    P({ hip: [-50, -410], lean: 0, hands: [[-40, -560], [240, -660]], grip: ['open', 'fist'], elbows: [1, 1], face: hard }),
    P({ hip: [-60, -400], lean: -.12, nod: .08, hands: [[-350, -800], [250, -620]], grip: ['open', 'open'], elbows: [-1, 1], wrist: [-.5, 0], face: { brow: 1, jaw: .4 } }),
    P({ hip: [20, -390], lean: .18, nod: -.05, ...LOW, hands: [[-190, -985], [200, -560]], grip: ['open', 'fist'], elbows: [-1, 1], wrist: [-.35, 0], face: roar, next: { hands: [[330, -760], [60, -540]], elbows: [1, 1] } }),
    P({ hip: [70, -365], lean: .42, nod: -.22, feet: [[-300, 0], [230, 0]], toes: [.35, 0], hands: [[460, -600], [-90, -560]], grip: ['open', 'open'], elbows: [1, 1], wrist: [.35, 0], face: roar, tail: .25 }),
    P({ hip: [70, -355], lean: .55, nod: -.3, feet: [[-300, 0], [230, 0]], toes: [.35, 0], hands: [[330, -310], [-60, -600]], grip: ['open', 'fist'], elbows: [1, 1], face: hard, tail: .15 }),
    P({ hip: [10, -405], lean: .28, hands: [[150, -540], [180, -660]], face: hard })],
  headbutt: [
    P({ hip: [-60, -390], lean: .05, nod: -.15, hands: [[30, -560], [150, -640]], face: hard }),
    P({ hip: [-90, -370], lean: -.2, nod: -.2, feet: [[-240, 0], [150, 0]], hands: [[-110, -520], [60, -560]], elbows: [1, 1], face: { brow: 1, lids: .6 } }),
    P({ hip: [20, -350], lean: .6, nod: .2, ...LOW, hands: [[-90, -480], [40, -430]], elbows: [1, 1], face: { brow: 1, lids: .5 } }),
    P({ hip: [110, -335], lean: .98, nod: .3, feet: [[-340, 0], [260, 0]], toes: [.5, 0], hands: [[-70, -480], [20, -400]], elbows: [1, 1], face: { brow: 1, lids: .3, jaw: .3 }, tail: .4 }),
    P({ hip: [80, -350], lean: .7, nod: .1, feet: [[-310, 0], [240, 0]], toes: [.35, 0], hands: [[60, -420], [160, -440]], face: hard, tail: .2 }),
    P({ hip: [10, -405], lean: .3, hands: [[130, -590], [240, -660]], face: hard })],
  sweep: [
    P({ hip: [-40, -330], lean: .3, feet: [[-230, 0], [150, 0]], hands: [[90, -520], [200, -560]], face: hard }),
    P({ hip: [-60, -235], lean: .1, nod: .05, feet: [[-180, 0], [180, -30]], toes: [.3, -.2], hands: [[-180, -330], [170, -500]], grip: ['flat', 'fist'], elbows: [1, 1], face: hard }),
    P({ hip: [-70, -225], lean: -.2, nod: .2, feet: [[-190, 0], [380, -45]], toes: [.3, -.35], hands: [[-290, -190], [130, -470]], grip: ['flat', 'fist'], elbows: [1, 1], face: roar, tail: -.1 }),
    P({ hip: [-50, -240], lean: 0, nod: .1, feet: [[-190, 0], [330, -20]], toes: [.3, -.2], hands: [[-230, -260], [150, -490]], grip: ['flat', 'fist'], elbows: [1, 1], face: hard }),
    P({ hip: [-40, -330], lean: .3, feet: [[-220, 0], [190, 0]], hands: [[60, -470], [190, -560]], face: hard }),
    P({ hip: [-20, -405], lean: .22, hands: [[120, -600], [230, -680]], face: hard })],
  cast: [
    P({ hip: [-30, -420], lean: .2, nod: .2, hands: [[120, -540], [180, -560]], grip: ['open', 'open'], face: { lids: .1, brow: .3 } }),
    P({ hip: [-50, -405], lean: .28, nod: .25, hands: [[60, -500], [130, -500]], grip: ['fist', 'fist'], face: { lids: .05, brow: .6 } }),
    P({ hip: [-20, -440], lean: -.08, nod: -.25, hands: [[-300, -900], [240, -960]], grip: ['open', 'open'], elbows: [-1, 1], face: { lids: .9, brow: .6, jaw: .5 } }),
    P({ hip: [-10, -450], lean: -.1, nod: -.35, hands: [[-235, -1020], [290, -990]], grip: ['open', 'open'], elbows: [-1, 1], face: roar, tail: -.25, next: { hands: [[215, -715], [330, -900]], elbows: [1, 1] } }),
    P({ hip: [-10, -440], lean: .05, nod: -.1, hands: [[240, -800], [320, -780]], grip: ['open', 'open'], face: { brow: .9, jaw: .2 } }),
    P({ hip: [-20, -430], lean: .12, hands: [[150, -680], [250, -720]], face: hard })],
  hurt: [P({ hip: [-50, -370], lean: .46, nod: -.1, feet: [[-230, 0], [150, 0]], hands: [[60, -450], [260, -560]], grip: ['flat', 'fist'], face: { brow: 1, lids: .55, jaw: .25 }, tail: .35 })],
  guard: [P({ hip: [-50, -380], lean: .22, nod: .1, feet: [[-250, 0], [160, 0]], hands: [[200, -760], [250, -650]], elbows: [1, 1], wrist: [-.5, .2], face: { brow: 1, lids: .6 } })],
  win: [P({ hip: [-10, -462], lean: -.1, nod: -.2, feet: [[-130, 0], [110, 0]], hands: [[-150, -480], [170, -1040]], elbows: [1, 1], grip: ['fist', 'fist'], face: { brow: .8, jaw: 1 }, tail: -.15 })],
};
export const ORDER = ['idle', 'death', 'bite', 'claw', 'headbutt', 'sweep', 'cast', 'hurt', 'guard', 'win'];
export const LIST = ORDER.flatMap((n) => POSES[n].map((p, i) => [n + i, p]));
