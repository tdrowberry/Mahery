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
/** one pose of anyone, whether it is in the list or not */
export const paintPose = (c, who, p, t) => { if (FOLK[who]) figure(c, FOLK[who], p, t); else (BEASTS[who].draw || beast)(c, BEASTS[who], p, t); };
export const drawn = (c, who, name, t) => { const [, n, i] = name.match(/^(\D+)(\d+)$/); paintPose(c, who, posesOf(who)[n][+i], t); };
