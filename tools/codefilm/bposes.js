// How the animals move in a fight: how far hindquarters, shoulders and each foot are from standing (near fore, far fore, near hind, far hind).
const O = [0, 0], P = (o) => ({ back: O, fore: O, neck: 0, head: 0, feet: [O, O, O, O], toes: [0, 0, 0, 0], tail: 0, ...o, face: { brow: .4, lids: 1, ears: 1, jaw: 0, ...(o.face || {}) } });
const mad = { brow: 1, ears: .1, lids: .9 }, roar = { ...mad, jaw: 1 }, out = { brow: 0, lids: 0, ears: .2 };
const idle = (y, n, l = 1, tl = 0) => P({ back: [0, y * .5], fore: [0, y], neck: n, head: -n * .6, tail: tl, face: { lids: l, brow: .5 } });
const lie = (d, n, h, f, x = 0) => P({ back: [-10, d], fore: [20, d * 1.02], neck: n, head: h, feet: [[120 + x, 0], [170 + x, 0], [60, 0], [110, 0]], toes: [.9, .9, .5, .5], tail: .5, face: f, fold: Math.min(1, Math.max(0, x / 30)) });
export const MOVES = {
  idle: [idle(0, 0), idle(5, .03, 1, .05), idle(11, .07, .7, .09), idle(13, .09, .05, .06), idle(8, .05, 1, .0), idle(2, .01, 1, -.04)],
  death: [P({ back: [-30, 0], fore: [-60, -20], neck: -.3, head: -.2, face: { brow: 1, jaw: .7, lids: .3, ears: 0 } }), P({ back: [-20, 30], fore: [10, 110], neck: .35, head: .2, feet: [[70, 0], [110, 0], O, O], face: { brow: 1, lids: .4, ears: 0, jaw: .3 }, tail: .2 }), 0, 0, 0, 0],
  primary: [
    P({ back: [-50, 20], fore: [-70, 30], neck: .1, head: 0, face: mad }), P({ back: [-40, 50], fore: [-90, 70], neck: .28, head: -.2, face: { ...mad, jaw: .2 }, tail: -.1 }),
    P({ back: [60, 0], fore: [130, -50], neck: -.06, head: -.08, feet: [[200, -60], [250, -90], [-60, 0], [-20, 0]], toes: [-.4, -.5, .5, .5], face: roar, tail: .15 }),
    P({ back: [90, 20], fore: [190, 20], neck: .2, head: .05, feet: [[220, 0], [270, 0], [-50, 0], [0, 0]], toes: [0, 0, .5, .4], face: roar, tail: .25 }),
    P({ back: [70, 20], fore: [150, 40], neck: .26, head: .1, feet: [[190, 0], [230, 0], [-20, 0], [10, 0]], toes: [0, 0, .3, .3], face: { ...mad, jaw: .05 }, tail: .1 }), P({ back: [10, 10], fore: [20, 14], neck: .08, face: mad })],
  rear: [
    P({ back: [-20, 30], fore: [-40, 10], neck: -.05, face: mad }), P({ back: [-10, 50], fore: [-120, -170], neck: -.2, head: .35, feet: [[-20, -260], [60, -220], [10, 0], [50, 0]], toes: [-.5, -.5, 0, 0], face: { ...mad, jaw: .6 }, tail: .2 }),
    P({ back: [20, 30], fore: [-90, -250], neck: -.25, head: .6, feet: [[60, -480], [70, -300], [10, 0], [60, 0]], toes: [-1.1, -.6, 0, 0], face: roar, tail: .3 }),
    P({ back: [50, 30], fore: [70, -130], neck: 0, head: .25, feet: [[290, -230], [150, -180], [-20, 0], [40, 0]], toes: [-.9, -.3, .3, 0], face: roar, tail: .2 }),
    P({ back: [50, 30], fore: [130, 50], neck: .2, head: .1, feet: [[210, 0], [200, 0], [-20, 0], [20, 0]], face: { ...mad, jaw: .3 }, tail: .1 }), P({ back: [10, 10], fore: [20, 14], neck: .05, face: mad })],
  charge: [
    P({ back: [-30, 10], fore: [-50, 40], neck: .3, head: .1, feet: [[-60, -50], O, O, O], toes: [.7, 0, 0, 0], face: mad }), P({ back: [-50, 10], fore: [-60, 80], neck: .55, head: .2, feet: [[-20, 0], [20, 0], [-30, 0], [0, 0]], face: { ...mad, lids: .6 }, tail: .2 }),
    P({ back: [90, -40], fore: [150, 30], neck: .6, head: .3, feet: [[230, -70], [140, -30], [-120, -30], [-60, -60]], toes: [-.5, 0, .9, .9], face: mad, tail: .5 }),
    P({ back: [140, 0], fore: [220, 10], neck: .1, head: -.3, feet: [[200, 0], [260, 0], [20, 0], [60, 0]], toes: [0, 0, .5, .4], face: roar, tail: .5 }),
    P({ back: [90, 10], fore: [140, -10], neck: -.25, head: -.2, feet: [[130, 0], [190, 0], [10, 0], [30, 0]], face: { ...mad, jaw: .3 }, tail: .2 }), P({ back: [10, 6], fore: [20, 10], neck: .06, face: mad })],
};
/** every drawing of one animal, in the order the game keeps them */
export const movesOf = (s) => { const k = s.hS / 480, drop = Math.max(0, s.hS / k - Math.max(...s.bot.map((b) => b[1])) - 20), f = (q) => Math.min(drop, q * drop); const D = [MOVES.death[0], MOVES.death[1], lie(f(.55), .3, .1, { ...out, lids: .35, brow: .8 }, 14), lie(f(.85), .42, .1, { ...out, lids: .15, brow: .4 }, 28), lie(f(1), .74, -.25, out, 50), lie(f(1), .84, -.35, out, 60)]; const low = s.hS < 200 ? (p) => ({ ...p, fore: [p.fore[0] * 1.6, p.fore[1] * .55], back: [p.back[0] * 1.6, p.back[1] * .5], feet: p.feet.map(([x, y]) => [x * 1.6, y * .5]) }) : (p) => p; const sp = MOVES[s.special || 'charge']; return { idle: MOVES.idle.map(low), death: D.map(low), primary: MOVES.primary.map(low), special: sp.map(low) }; };
