// Anyone in the game, in any of their drawings.
import { figure } from './fig.js';
import { FOLK } from './folk.js';
import { POSES } from './poses.js';
import { beast } from './beast.js';
import { BEASTS } from './beasts.js';
import { movesOf } from './bposes.js';
const memo = new Map();
export const posesOf = (who) => { if (!memo.has(who)) memo.set(who, FOLK[who] ? POSES : BEASTS[who].moves || movesOf(BEASTS[who])); return memo.get(who); };
export const namesOf = (who) => Object.entries(posesOf(who)).flatMap(([n, l]) => l.map((_, i) => n + i));
export const drawn = (c, who, name, t) => { const [, n, i] = name.match(/^(\D+)(\d+)$/), p = posesOf(who)[n][+i]; if (FOLK[who]) figure(c, FOLK[who], p, t); else (BEASTS[who].draw || beast)(c, BEASTS[who], p, t); };
