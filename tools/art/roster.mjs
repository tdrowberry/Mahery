// Every fighter the battle stage can draw, and which source strips make up its moves.
// `size` is the height (or, for long low bodies, the width) in atlas pixels of the idle pose.
const HEROES = ['bear', 'moose', 'boar', 'wolf', 'elk', 'mountainLion', 'bobcat', 'buffalo', 'eagle', 'platypus', 'falcon'];

const COMPANION_MOVES = {
  bear: ['bite-lunge', 'paw-swipe'], moose: ['front-hoof-stomp', 'antler-charge'], boar: ['bite', 'tusk-charge'],
  wolf: ['bite-lunge', 'pounce'], elk: ['front-hoof-strike', 'antler-charge'], mountainLion: ['paw-swipe', 'pounce'],
  bobcat: ['paw-swipe', 'pounce'], buffalo: ['head-toss', 'horn-charge'], eagle: ['beak-strike', 'talon-strike'],
  platypus: ['bill-jab', 'tail-slap'], falcon: ['beak-strike', 'talon-dive'],
};
const SWEEP = { snake: 'tail-sweep', spider: 'foreleg-sweep' };
const ANIMAL_MOVES = {
  snake: ['fang-strike', 'tail-lash'], spider: ['fang-lunge', 'foreleg-strike'], crocodile: ['bite-lunge', 'tail-sweep'],
  vulture: ['beak-strike', 'talon-strike'], raven: ['beak-strike', 'talon-strike'],
};

export const ROSTER = [];
for (const a of HEROES) {
  ROSTER.push({
    id: `mahery-${a}`, dir: 'hero-hybrids', facing: 1,
    anims: {
      idle: `hero-${a}-idle`, death: `hero-${a}-death`, bite: `${a}-bite`, claw: `${a}-claw-swipe`,
      headbutt: `${a}-headbutt`, sweep: `${a}-leg-sweep`, cast: `${a}-magic-cast-character`,
    },
  });
  const [m, s] = COMPANION_MOVES[a];
  ROSTER.push({
    id: a, dir: 'companion-animals', facing: 1,
    anims: { idle: `companion-${a}-idle`, death: `companion-${a}-death`, primary: `companion-${a}-${m}`, special: `companion-${a}-${s}` },
  });
}
for (const s of ['snake', 'spider', 'crocodile', 'vulture', 'raven']) {
  ROSTER.push({
    id: `enemy-${s}`, dir: 'humanoid-enemies', facing: -1,
    anims: {
      idle: `enemy-humanoid-${s}-idle`, death: `enemy-humanoid-${s}-death`, bite: `enemy-${s}-bite`, claw: `enemy-${s}-claw-swipe`,
      headbutt: `enemy-${s}-headbutt`, sweep: `enemy-${s}-${SWEEP[s] ?? 'leg-sweep'}`, cast: `enemy-${s}-magic-cast-character`,
    },
  });
  const [m, sp] = ANIMAL_MOVES[s];
  ROSTER.push({
    id: `beast-${s}`, dir: 'enemy-animals', facing: -1,
    anims: { idle: `enemy-animal-${s}-idle`, death: `enemy-animal-${s}-death`, primary: `enemy-animal-${s}-${m}`, special: `enemy-animal-${s}-${sp}` },
  });
}
