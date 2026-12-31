// What each of Mahery's abilities and each companion move looks like. One picture per ability: the
// idea of it (a mark, a shield, an open wound) is drawn large enough to be told apart at the size of
// a thumb, and the animal's own painting, weapons and tracks make it that animal's.
/* global fig head at bg burst glow slash gash marks star cracks rocks drop splash streaks shield feather track skull heart leaf swirl ring waves reticle eye moon jaws arrow spear shards sparks water smoke flame vignette keep c between inked lin web */

/** how low the head sits, so antlers and horns stay in the picture */
const HEAD = { elk: { y: 92, h: 196 }, moose: { y: 98, h: 196 } };
const beast = (a, o = {}) => head(a, { ...HEAD[a], ...o });
const man = (a) => `mahery-${a}`;

/** each animal's own hide, so its shields are its own */
const HIDE = { bear: '#8a5a34', moose: '#7a6a4a', boar: '#6a4238', wolf: '#8c94a4', elk: '#d8a860', platypus: '#5a8a8a', mountainLion: '#e0a45a', bobcat: '#c87a4a', buffalo: '#5c4030', eagle: '#e8e2d0', falcon: '#6a88b4' };
/** and its own way of throwing its weight: pose, size, place, lean */
const BLOW = { wolf: ['bite', 200, 84, 116, 0], eagle: ['headbutt', 190, 92, 92, 0.75], falcon: ['headbutt', 170, 86, 104, 0.3], platypus: ['sweep', 176, 84, 112, 0], mountainLion: ['claw', 196, 74, 122, 0.15], bobcat: ['sweep', 190, 82, 112, 0.1] };

/** the platypus gives him a near-black pelt, which needs more light to read small */
const SKIN = { platypus: 'brightness(2) contrast(.95)' };
/** whom Hamstring brings down: someone else from the forbidden tribes each time */
const PREY = { bear: ['enemy-crocodile', 8, 176], moose: ['enemy-spider', 8, 170], boar: ['enemy-snake', 9, 176], wolf: ['enemy-vulture', 8, 178], elk: ['enemy-raven', 9, 160], platypus: ['beast-crocodile', 7, 120], mountainLion: ['enemy-raven', 8, 178], bobcat: ['beast-raven', 9, 160], buffalo: ['enemy-vulture', 9, 160], eagle: ['beast-snake', 8, 150], falcon: ['beast-vulture', 8, 170] };

/** the bones of the animal itself: what stands up behind the skull, and what sits on the front of it */
const OLD_BONE = () => lin(0, 0, 0, 120, '#f4ffd0', '#cfe08a', '#6f7a3c');
const mirrored = (fn) => { for (const m of [-1, 1]) keep(() => { c.translate(100, 0); c.scale(m, 1); fn(); }); };
const skullBone = (pts, w = 6) => inked(() => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); c.closePath(); }, OLD_BONE(), { w, line: '#16200a' });
const SKULL_TOP = {
  bear: () => inked(() => { c.beginPath(); c.arc(48, 50, 21, 0, 6.3); }, OLD_BONE(), { w: 7, line: '#16200a' }),
  moose: () => skullBone([20, 62, 50, 60, 54, 34, 48, 8, 66, 24, 72, 0, 80, 22, 92, 4, 94, 32, 104, 24, 98, 56, 74, 84, 22, 82]),
  elk: () => { skullBone([18, 64, 64, 50, 60, 0, 70, 0, 74, 4, 78, 62, 22, 80]); skullBone([48, 52, 40, 30, 34, 8, 52, 20, 58, 40]); skullBone([64, 48, 84, 40, 94, 18, 94, 46, 66, 60]); },
  boar: () => skullBone([34, 58, 40, 30, 66, 22, 68, 48, 50, 74]),
  wolf: () => skullBone([14, 58, 24, 26, 52, 0, 62, 34, 56, 78]),
  platypus: () => {},
  mountainLion: () => skullBone([26, 56, 34, 26, 62, 22, 70, 50, 54, 78]),
  bobcat: () => { skullBone([22, 58, 36, 26, 56, 16, 68, 46, 54, 78]); c.strokeStyle = '#16200a'; c.lineWidth = 7; c.lineCap = 'round'; for (const x of [58, 66]) { c.beginPath(); c.moveTo(56, 20); c.lineTo(x, 2); c.stroke(); } },
  buffalo: () => skullBone([34, 62, 92, 74, 84, 20, 110, 84, 40, 92]),
  eagle: () => {}, falcon: () => {},
};
const skullTop = (a) => mirrored(SKULL_TOP[a]);
const skullBeak = (l, hook) => inked(() => { c.beginPath(); c.moveTo(74, 116); c.quadraticCurveTo(100, 92, 126, 116); c.quadraticCurveTo(128, 150, 100 + hook, 116 + l); c.quadraticCurveTo(96, 150, 74, 116); c.closePath(); }, lin(0, 100, 0, 180, '#fff2a0', '#c8a83a', '#5a4a10'), { w: 6, line: '#16200a' });
const skullFace = (a) => {
  if (a === 'eagle') skullBeak(66, 4); else if (a === 'falcon') { skullBeak(44, -4); mirrored(() => { c.strokeStyle = '#2a3a10'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(36, 118); c.lineTo(32, 142); c.stroke(); }); }
  else if (a === 'platypus') inked(() => { c.beginPath(); c.ellipse(100, 146, 56, 24, 0, 0, 6.3); }, lin(0, 120, 0, 175, '#e8f0b0', '#7a8a3a', '#3a4a1a'), { w: 7, line: '#16200a' });
  else if (a === 'boar') mirrored(() => skullBone([14, 152, 50, 160, 46, 108, 66, 160, 18, 174]));
  else if (['bear', 'wolf', 'mountainLion', 'bobcat'].includes(a)) mirrored(() => skullBone([12, 152, 22, 154, 26, 152, 24, 172, 17, 188], 5));
};

/** whom he singles out, and whom he wears down: never the same as in the other pictures of that animal */
const HUNTED = { bear: 'enemy-snake', moose: 'beast-crocodile', boar: 'enemy-raven', wolf: 'beast-snake', elk: 'enemy-crocodile', platypus: 'beast-spider', mountainLion: 'beast-vulture', bobcat: 'enemy-spider', buffalo: 'beast-raven', eagle: 'enemy-vulture', falcon: 'enemy-crocodile' };
const WORN = { bear: ['enemy-vulture', 9], moose: ['enemy-raven', 9], boar: ['enemy-crocodile', 9], wolf: ['enemy-spider', 9], elk: ['enemy-snake', 8], platypus: ['enemy-raven', 8], mountainLion: ['enemy-crocodile', 8], bobcat: ['enemy-snake', 9], buffalo: ['enemy-spider', 10], eagle: ['enemy-raven', 9], falcon: ['enemy-spider', 8] };

const MAHERY = {
  basicStrike: (a) => { bg('#c98f4e', '#3a2010', { x: 130, y: 70, rays: 9, ray: '#ffe9b8' }); fig(man(a), at(man(a), 'claw'), { x: 62, y: 146, h: 244, tint: SKIN[a] }); marks(a, '#ffd66a', { x: 148, y: 98, r: 60 }); },
  weaken: (a) => { bg('#8a62b4', '#22123a', { rays: 7, ray: '#d9b8ff' }); track(a, 58, 66, 58, '#6a3aa0', { line: '#2a1246', glowC: '#c89aff' }); const [who, pose] = WORN[a]; fig(who, pose, { x: 112, y: 104, h: 160, rim: '#e0c0ff', rimW: 6, tint: 'saturate(.5) brightness(1.15)' }); spear(4, 190, 170, 150, { broken: true, w: 15 }); arrow(160, 62, 38, '#b277ff'); },
  markPrey: (a) => { bg('#6a1a14', '#0e0505'); smoke(100, 120, 90, '#a3261a', 8, 0.25); head(HUNTED[a], { x: 100, y: 104, h: 148, tint: 'red', rim: '#ffb060', rimW: 4 }); reticle(100, 100, 74, '#ff5a30'); track(a, 170, 170, 20, '#ffb060'); },
  instinctSurge: (a) => { bg('#ffd66a', '#8a3c08', { rays: 14, ray: '#fff6c8' }); beast(a, { rim: '#fff0a0', rimW: 12, tint: 'gold' }); glow(100, 20, 60, '#fff3b0', 0.5); },
  powerStrike: (a) => { const [pose, h, x, y, rot] = BLOW[a] ?? ['headbutt', 178, 82, 124, 0]; bg('#ff8a30', '#4a0f06', { x: 140, y: 80 }); star(140, 84, 84, 9, '#ffb030'); if (rot > 0.2) streaks(12, '#ffe0a0', { rot: rot + 0.35 }); fig(man(a), at(man(a), pose), { x, y, h, rot, rim: '#5a1404', rimW: 5, tint: SKIN[a] }); if (a === 'wolf') jaws('#fff6e0', { top: 6, bottom: 194, l: 34 }); else if (rot <= 0.2) rocks(5, 140, 100, 80, '#c0703a'); },
  rendingClaw: (a) => { bg('#c9a27a', '#5a2a1c', { grain: 120 }); marks(a, '#d8201a', { wound: true, r: 84 }); for (const [x, y, r] of [[58, 178, 8], [104, 184, 10], [142, 172, 7]]) drop(x, y, r, '#c4161a'); },
  foulWound: (a) => { bg('#6c8c22', '#101a06', { rays: 8, ray: '#c8ff6a' }); smoke(100, 60, 96, '#9ad63a', 10, 0.3); skullTop(a); skull(100, 104, 66, '#cfe08a', '#8aff2a'); skullFace(a); for (const [x, y, r] of [[36, 160, 13], [66, 184, 9], [140, 184, 10], [168, 156, 14]]) drop(x, y, r, '#8fd62e'); },
  bloodFrenzy: (a) => { bg('#7a0f12', '#140203'); moon(140, 62, 48, '#ff7a5a', '#a3121a'); head(man(a), { x: 88, y: 112, tint: 'red', rim: '#ff2a1a', rimW: 6 }); splash(100, 100, 98, 11, '#d3161a'); },
  rupture: (a) => { bg('#ff5a3a', '#3a0408', { rays: 16, ray: '#ffd0a0' }); splash(100, 100, 96, 16, '#e01a1e'); glow(120, 84, 90, '#ffd070', 0.9); for (const m of [-1, 1]) keep(() => { c.translate(120 + m * 20, 84 - m * 6); c.rotate(m * 0.22); c.translate(-100, -100); c.beginPath(); c.moveTo(100, -40); for (let i = 0; i < 9; i++) c.lineTo(100 + (i % 2 ? 11 : -11), 14 + i * 22); c.lineTo(100, 240); c.lineTo(m < 0 ? -80 : 280, 240); c.lineTo(m < 0 ? -80 : 280, -40); c.closePath(); c.clip(); heart(100, 98, 66, '#ff6a4a', '#7a0612', '#ffb060'); }); fig(man(a), at(man(a), 'bite'), { x: 66, y: 134, h: 158, rim: '#3a0408', rimW: 6, tint: SKIN[a] }); },
  guardStance: (a) => { bg('#7d8c94', '#1c262c', { rays: 8, ray: '#e4f2ff' }); shield(100, 94, 68, { spikes: 12, hide: HIDE[a] }); beast(a, { x: 98, y: a === 'elk' || a === 'moose' ? 88 : 94, h: 104, rim: '#2a1408', rimW: 4 }); },
  secondWind: (a) => { bg('#8fd66a', '#14391c', { y: 60, rays: 10, ray: '#f0ffc8' }); fig(man(a), a === 'platypus' ? 8 : 9, { x: 100, y: 112, h: 156, rim: '#dcff9a', rimW: 10, tint: SKIN[a] }); for (const [x, y, l, r] of [[26, 150, 50, -0.5], [176, 146, 54, 0.6], [48, 74, 34, -0.9], [160, 60, 38, 0.9]]) leaf(x, y, l, r); },
  slam: (a) => { bg('#c8a26a', '#2a1a10', { y: 150, rays: 9, ray: '#ffe0a0' }); star(100, 150, 96, 11, '#ff9a2a'); rocks(13, 100, 170, 110, '#94836a'); cracks(100, 176, 110, 9, '#2a1206', 7); fig(man(a), at(man(a), 'headbutt'), { x: 66, y: 104, h: 150, tint: SKIN[a] }); keep(() => { c.translate(132, 96); c.rotate(0.25); c.scale(0.78, 1); shield(0, 0, 62, { feathers: false, hide: HIDE[a], spikes: 8 }); track(a, 0, 0, 38, '#f6e6c0', { line: '#2a1208' }); }); },
  rally: (a) => { bg('#ffc26a', '#5a2410', { y: 130, rays: 18, ray: '#fff0b8' }); head(man(a), { x: 52, y: 92, h: 128, rim: '#fff0b0' }); beast(a, { x: 146, y: 122, h: 124, flip: true, rim: '#fff0b0' }); flame(98, 196, 62); },
  quickStrike: (a) => { bg('#7adfe6', '#0c3a4a', { x: 160, y: 80 }); const p = at(man(a), 'sweep', -1); for (const [x, al] of [[34, 0.22], [60, 0.42]]) fig(man(a), p, { x, y: 112, h: 190, tint: 'blue', alpha: al }); streaks(16, '#e8ffff'); fig(man(a), p, { x: 104, y: 112, h: 190, rim: '#e0ffff', tint: SKIN[a] }); streaks(7, '#e8ffff', { a: 0.6 }); },
  hamstring: (a) => { bg('#7ac8d8', '#123a4a', { x: 130, y: 60 }); const [who, pose, h] = PREY[a]; fig(who, pose, { x: 100, y: 88, h, rim: '#e0fbff', rimW: 5 }); slash(0, 118, 200, 160, 30, '#8af0ff', 0.24); star(100, 168, 30, 8, '#8af0ff'); },
  secondBreath: (a) => { bg('#a8dcf4', '#1c3f6a', { x: 150, y: 90 }); head(man(a), { x: 66, y: 112, h: 176, tint: 'cold' }); swirl(148, 112, 46, '#8ad6ff', { turns: 1.7, w: 13 }); swirl(164, 48, 24, '#c8f0ff', { turns: 1.3, w: 8, dir: -1 }); },
  unmake: (a) => { bg('#c8f4ec', '#1c2f5a', { rays: 14, ray: '#ffffff' }); shards(100, 100, 78, 98, 12, '#eafffb', '#3a86a8'); for (const m of [-1, 1]) keep(() => { c.translate(100 + m * 18, 100 + m * 8); c.rotate(m * 0.24); c.beginPath(); c.moveTo(0, -140); c.lineTo(9, -40); c.lineTo(-9, -8); c.lineTo(10, 28); c.lineTo(0, 140); c.lineTo(m * 160, 140); c.lineTo(m * 160, -140); c.closePath(); c.clip(); shield(0, 0, 66, { feathers: false, hide: m < 0 ? '#6ab0d8' : '#7ac860', rimC: m < 0 ? '#2a5a8a' : '#2a6a34' }); track(a, 0, 0, 46, '#f4ffff', { line: m < 0 ? '#1c3f6a' : '#1c4a20' }); }); leaf(170, 178, 48, 0.5); leaf(184, 50, 36, 0.9); slash(112, 4, 88, 196, 12, '#8af0ff', 0.05); },
};

const UNIQUE = {
  bear: () => { bg('#f0b050', '#3a1808', { rays: 10, ray: '#ffe8a0' }); ring(100, 100, 88, '#ffcf60', 8); fig('bear', 7, { x: 86, y: 104, h: 176, rim: '#ffd970', rimW: 10 }); for (const [y, r] of [[40, 3.5], [92, 3.14], [150, 2.8]]) keep(() => { c.translate(196, y); c.rotate(r); inked(() => { c.beginPath(); c.moveTo(0, -9); c.lineTo(44, 0); c.lineTo(0, 9); c.closePath(); }, '#ffe9b0', { w: 4 }); }); },
  moose: () => { bg('#a9763e', '#24120a', { x: 160, y: 120 }); streaks(16, '#ffe4b0'); star(168, 118, 60, 8, '#ffb84a'); fig('moose', 22, { x: 88, y: 108, h: 168 }); rocks(7, 140, 170, 80, '#8a5a34'); spear(120, 24, 192, 70, { broken: true, w: 7 }); },
  boar: () => { bg('#d83a1a', '#240604', { rays: 13, ray: '#ffb070' }); head('boar', { tint: 'red', rim: '#ff8a2a', rimW: 12, x: 88, y: 112 }); for (const x of [18, 60, 182]) flame(x, 204, 70); },
  wolf: () => { bg('#8fa4c4', '#101828', { y: 60 }); moon(100, 66, 56); head('wolf', { x: 34, y: 134, h: 124, tint: 'dim', rim: '#c8dcff', rimW: 4 }); head('wolf', { x: 160, y: 134, h: 124, flip: true, tint: 'dim', rim: '#c8dcff', rimW: 4 }); head('wolf', { x: 98, y: 126, h: 156, rim: '#f0f6ff', rimW: 8 }); },
  elk: () => { bg('#ffe9a8', '#5a7a2a', { y: 70, rays: 20, ray: '#ffffff' }); ring(100, 78, 66, '#fff6c8', 5); fig('elk', 0, { x: 104, y: 112, h: 180, tint: 'gold', rim: '#fffbe0', rimW: 12 }); for (const [x, y, r] of [[22, 176, -0.5], [46, 190, 0.2], [178, 178, 0.6], [156, 194, -0.2]]) leaf(x, y, 40, r); },
  platypus: () => { bg('#7a3fa8', '#170a26', { rays: 7, ray: '#d8a0ff' }); fig('platypus', 8, { x: 78, y: 80, h: 128, rim: '#d8a0ff' }); inked(() => { c.beginPath(); c.moveTo(96, 96); c.bezierCurveTo(150, 90, 184, 130, 178, 190); c.bezierCurveTo(160, 146, 132, 128, 92, 128); c.closePath(); }, lin(90, 90, 180, 190, '#fff6da', '#c8a878', '#6a4a7a'), { w: 7, glowC: '#c070ff' }); drop(178, 186, 12, '#b44aff'); drop(146, 178, 8, '#c86aff'); drop(118, 164, 6, '#b44aff'); },
  mountainLion: () => { bg('#ffc060', '#2a1606', { x: 40, y: 40 }); keep(() => { c.fillStyle = '#1c1208'; for (let i = 0; i < 26; i++) { const x = i * 8.4, h = between(40, 96); c.beginPath(); c.moveTo(x - 6, 205); c.quadraticCurveTo(x, 200 - h * 0.6, x + between(-14, 14), 200 - h); c.quadraticCurveTo(x + 6, 200 - h * 0.5, x + 8, 205); c.fill(); } }); fig('mountainLion', 20, { x: 104, y: 86, h: 150, rot: 0.1, rim: '#fff0b0', rimW: 8 }); marks('mountainLion', '#ffe9a0', { x: 160, y: 150, r: 38 }); },
  bobcat: () => { bg('#4a4a8a', '#08081a'); smoke(100, 100, 100, '#2a2a5a', 12, 0.5); head('bobcat', { tint: 'dark', rim: '#8a8aff', rimW: 5, x: 88 }); eye(120, 66, 22, '#ffe14a'); marks('bobcat', '#b8b0ff', { x: 128, y: 146, r: 44 }); },
  buffalo: () => { bg('#d8a860', '#3a1e0c', { y: 140 }); smoke(100, 170, 100, '#e8c890', 11, 0.4); fig('buffalo', 21, { x: 42, y: 78, h: 88, tint: 'dim' }); fig('buffalo', 20, { x: 164, y: 74, h: 88, tint: 'dim' }); fig('buffalo', 21, { x: 104, y: 122, h: 130, rim: '#ffe0a0', rimW: 6 }); rocks(9, 100, 190, 96, '#8a6238'); },
  eagle: () => { bg('#fff0a8', '#2f6ab0', { x: 100, y: 20, rays: 16, ray: '#ffffff' }); streaks(16, '#ffffff', { rot: 1.35, y0: 0, y1: 200 }); fig('eagle', 20, { x: 100, y: 100, h: 188, rot: 0.35, rim: '#ffffff', rimW: 8 }); },
  falcon: () => { bg('#c8f0f4', '#2a5a7a', { x: 170, y: 170 }); swirl(100, 104, 96, '#8ae0f0', { turns: 2, w: 16 }); fig('falcon', 18, { x: 100, y: 100, h: 118, rim: '#ffffff', rimW: 8 }); streaks(12, '#ffffff', { rot: 0.55 }); },
};

const COMPANION = {
  nudge: (a) => { bg('#9ab06a', '#22300f', { x: 140, y: 80 }); star(162, 90, 52, 9, '#ffd860'); fig(a, at(a, 'primary'), { x: 88, y: 108, h: a === 'platypus' ? 104 : 150, rim: '#fff0b0', rimW: 4 }); },
  bite: (a) => { bg('#8a1c16', '#1a0403'); const bird = a === 'eagle' || a === 'falcon', horn = ['moose', 'elk', 'buffalo'].includes(a); beast(a, { x: 92, y: 108, h: 172, rim: '#ff8a5a', rimW: 5 }); if (bird || horn || a === 'platypus') { star(158, 148, 60, 10, '#ff7a1a', '#ffd23a'); cracks(158, 148, 40, 7, '#5a0a04', 7); } else jaws('#fff6e0', { top: 14, bottom: 188, l: 44 }); },
  harry: (a) => { bg('#7a6ab0', '#1a1030', { x: 60 }); swirl(100, 108, 98, '#b89aff', { turns: 1.35, w: 12, start: 2 }); fig(WORN[a][0], WORN[a][1], { x: 148, y: 116, h: 128, tint: 'saturate(.5)', rim: '#2a1246' }); fig(a, at(a, 'special', -1), { x: 62, y: 118, h: a === 'platypus' ? 78 : 104, rim: '#e0c0ff' }); arrow(156, 44, 32, '#c8a0ff'); },
  nuzzle: (a) => { bg('#c8f0a0', '#1c5a34', { rays: 9, ray: '#ffffff' }); beast(a, { x: 84, y: 114, h: 164, rim: '#eaffc8' }); heart(154, 60, 38, '#ffc0a0', '#d83a3a', '#ffe0c0'); leaf(170, 170, 44, 0.5); leaf(142, 184, 36, -0.4); },
  rallyCry: (a) => { bg('#ffb04a', '#5a1c08', { x: 130, y: 70 }); const p = { bear: 7, boar: 16, buffalo: 16, wolf: 15, eagle: 16, falcon: 14, elk: 13, moose: 14, platypus: 7, mountainLion: 13, bobcat: 13 }[a]; if (a === 'wolf') beast(a, { x: 84, y: 118, h: 160, rot: -0.75, rim: '#ffe9a0' }); else fig(a, p, { x: 72, y: 124, h: a === 'platypus' ? 118 : 166 }); waves(108, 78, '#fff0a0', { dir: -0.35, r: 40, gap: 24 }); },
  stand: (a) => { bg('#5a8ac0', '#0f1c38', { rays: 8, ray: '#c8e4ff' }); fig(man(a), 0, { x: 54, y: 116, h: 150, tint: 'dim' }); fig(a, 0, { x: 122, y: 128, h: a === 'platypus' ? 76 : 128, rim: '#dff0ff' }); keep(() => { c.shadowColor = '#a8dcff'; c.shadowBlur = 18; c.strokeStyle = '#eaf8ff'; c.lineWidth = 9; c.beginPath(); c.arc(84, 140, 106, -1.25, 0.5); c.stroke(); }); },
};
const ROLE = {
  striker: (a) => { bg('#ffd04a', '#6a1404', { x: 150, y: 110, rays: 12, ray: '#fff0b0' }); star(152, 116, 66, 11, '#ff7a1a'); fig(a, at(a, 'special'), { x: 90, y: 92, h: { eagle: 170, falcon: 170, boar: 124, mountainLion: 108 }[a] ?? 130, rot: a === 'falcon' ? 0 : 0.12, rim: '#fff0a0', rimW: 9 }); marks(a, '#fff6d8', { x: 156, y: 130, r: 42 }); },
  mender: (a) => { bg('#fff6c8', '#2a8a5a', { rays: 18, ray: '#ffffff' }); for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283; leaf(100 + Math.cos(t) * 66, 104 + Math.sin(t) * 66, 38, t + 1.57, '#e0ff9a', '#3f9a3c'); } beast(a, { x: 98, y: 104, h: 128, rim: '#ffffff', rimW: 12 }); },
  guardian: (a) => { bg('#8ab0d8', '#14243c', { rays: 10, ray: '#ffffff' }); inked(() => { c.beginPath(); c.moveTo(100, 12); c.lineTo(182, 40); c.lineTo(176, 116); c.quadraticCurveTo(156, 168, 100, 194); c.quadraticCurveTo(44, 168, 24, 116); c.lineTo(18, 40); c.closePath(); }, lin(20, 10, 180, 190, '#f4fbff', '#7d9ab8', '#26384e'), { w: 9, glowC: '#dff0ff' }); beast(a, { x: 98, y: 104, h: 136 }); },
  tracker: (a) => { const night = a === 'bobcat'; bg(night ? '#4a5a9a' : '#c8662a', night ? '#080a1e' : '#1c0a14', { x: 100, y: 60 }); if (night) { eye(58, 46, 30, '#ffe14a'); eye(142, 46, 30, '#ffe14a'); } else moon(100, 58, 44, '#ffe0a0', '#e07a3a'); for (const [x, y, s, r] of [[22, 182, 13, 0.4], [54, 164, 14, 0.7], [40, 128, 12, 0.5]]) track(a, x, y, s, '#ffb060', { rot: r }); fig(a, at(a, 'special', -1), { x: 112, y: 118, h: 116, rim: '#ffd08a', rimW: 7 }); reticle(152, 118, 28, '#ff4a2a'); },
};
