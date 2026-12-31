import type { AnimalDef, EnemyRole, SharedKind, StatusId } from './types';

// Short, plain explanations for everything a badge can say.

export const STATUS_INFO: Record<StatusId, { good: boolean; text: (n: number) => string }> = {
  guard: { good: true, text: (n) => `Soaks up the next ${Math.round(n)} damage. Only the larger of two shields counts.` },
  strengthUp: { good: true, text: (n) => `${pc(n)} more Strength. Boosts add up, to 60% at most.` },
  instinctUp: { good: true, text: (n) => `${pc(n)} more Instinct: stronger healing.` },
  speedUp: { good: true, text: (n) => `${pc(n)} more Speed: acts sooner, dodges and crits more.` },
  speedDown: { good: false, text: (n) => `${pc(n)} less Speed and cannot dodge. Some enemies punish this.` },
  poison: { good: false, text: (n) => `Loses ${Math.round(n)} Health at the end of each turn. Stacks 3 times.` },
  bleed: { good: false, text: (n) => `Loses ${Math.round(n)} Health at the end of each turn. Stacks 3 times.` },
  weaken: { good: false, text: (n) => `${pc(n)} less Strength. Stacks 3 times, and some blows hit harder for each.` },
  stun: { good: false, text: () => 'Loses its next turn.' },
  airborne: { good: true, text: () => 'Out of reach until the dive lands.' },
  resolve: { good: true, text: (n) => `Takes ${pc(n)} less damage and throws part of it back.` },
  standTogether: { good: true, text: () => 'The companion takes single hits meant for Mahery.' },
  charging: { good: false, text: () => 'Winding up. Stagger it, brace, or have someone else take it.' },
  staggered: { good: false, text: () => 'Loses its next turn and takes 50% more damage until then.' },
  marked: { good: false, text: (n) => `Takes ${pc(n)} more damage.` },
  rot: { good: false, text: (n) => `Healing is cut by ${pc(n)}.` },
  regen: { good: true, text: (n) => `Recovers ${Math.round(n)} Health each turn.` },
  blur: { good: true, text: (n) => `The next ${n === 1 ? 'single hit misses' : `${n} single hits miss`}. Attacks on everyone and Bond Strike ignore it.` },
  protect: { good: true, text: () => 'Takes single hits meant for its allies. Stagger it to get past.' },
  armor: { good: true, text: (n) => `Takes ${pc(n)} less damage until it is staggered.` },
  brace: { good: true, text: () => 'If a heavy attack lands on you, it hurts less and the attacker loses 3 Footing.' },
  thorns: { good: true, text: (n) => `Throws ${pc(n)} of every blow back at whoever struck.` },
  frenzy: { good: true, text: (n) => `Heals for ${pc(n)} of the damage it deals, and takes more damage meanwhile.` },
  undying: { good: true, text: () => 'Cannot fall below 1 Health. Strip it, or wait it out.' },
};
function pc(n: number) { return `${Math.round(n * 100)}%`; }

export const ROLE_INFO: Record<EnemyRole, { label: string; text: string }> = {
  beast: { label: 'Beast', text: 'Fragile and easy to stagger. Dangerous in numbers.' },
  striker: { label: 'Striker', text: 'Hits hard, and winds up to hit harder. Break it before the big one lands.' },
  poisoner: { label: 'Poisoner', text: 'Wears you down over time. Clear the poison or end the fight quickly.' },
  trapper: { label: 'Trapper', text: 'Slows you first, then takes your turn away. Clear the Slow in between.' },
  guardian: { label: 'Guardian', text: 'Armored, and steps in front of others. A stagger strips both.' },
  mender: { label: 'Mender', text: 'Heals and strengthens the rest. Usually the one to drop first.' },
  thief: { label: 'Thief', text: 'Takes your Spirit or your shields. Spend them before it can.' },
  boss: { label: 'Leader', text: 'Fights in a set pattern and changes as it weakens. Learn the order.' },
};

/** Shown once each, the first time they matter. */
export const TIPS: Record<string, { title: string; text: string }> = {
  partner: { title: 'You are one of the two', text: 'Each round you play Mahery or his companion, never both. The other one thinks for itself. Tell it to attack, stay balanced or defend, and change who you are at the bottom of the screen.' },
  range: { title: 'Read before you hit', text: 'A move shows what it usually does. Armor, shields and Weaken on you bring that down. Marks, staggers and Strength Up push it up. Look at the icons on both sides and judge it yourself.' },
  seen: { title: 'They saw that coming', text: 'The same attack twice in a row does a quarter less. Put something else in between.' },
  intent: { title: 'They show their hand', text: 'The badge above each enemy is its next move: what it is, how heavy, and who it is for. Plan around it.' },
  footing: { title: 'Break their footing', text: 'The pips under an enemy are its Footing. Your hits knock them out by their Impact. At zero it is Staggered: it loses its turn and takes 50% more damage.' },
  windup: { title: 'A heavy blow is coming', text: 'This enemy strikes next turn, very hard. Stagger it to stop it, raise a Brace, or have your companion stand in front.' },
  weaken: { title: 'Set up, then cash in', text: 'Weaken stacks three times, and {powerStrike} hits harder for every stack. Two smaller moves first often beat one big one.' },
  bond: { title: 'The Bond is full', text: 'Mahery and his companion can strike as one: huge damage and Impact, ignoring half of any shield. Save it for the moment that matters.' },
  guardian: { title: 'It stands in the way', text: 'A Guarding enemy takes hits meant for the others. Stagger it, or use something that hits everyone.' },
  slow: { title: 'You are Slowed', text: 'Slowed fighters cannot dodge, and spiders take the turn of anyone still caught. Cleanse it, or be ready.' },
  mender: { title: 'Someone is healing them', text: 'Menders undo your work. Bring them down first, or stagger them on the turn they mean to heal.' },
  poison: { title: 'Poison builds up', text: 'Poison and Bleed stack. {secondWind} clears both, so use it when they have stacked, not at the first drop.' },
  paths: { title: 'More than one way to win', text: 'Hunt drops one enemy fast. Wound lets them bleed and then tears it open. Stone outlasts them. Wind breaks what they plan. Mix two of them, and read what the enemy hates.' },
  thorny: { title: 'It throws blows back', text: 'Thorns return part of every blow. Let Bleed and Poison do the work, strip them, or stagger it first.' },
  undying: { title: 'It will not fall', text: 'Nothing takes it below 1 Health until this wears off. Strip it, or guard and wait it out.' },
  low: { title: 'Close call', text: 'A downed companion can be brought back with {rally}. If Mahery falls, the fight is over.' },
};

/** The same words with this animal's own names for the abilities in {braces}. */
export const inWordsOf = (animal: AnimalDef, text: string) => text.replace(/\{(\w+)\}/g, (_, k: SharedKind) => animal.sharedSkillFlavor[k].name);
