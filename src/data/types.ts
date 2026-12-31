// Shared types for all game data. UI components never hold skill numbers;
// everything flows from data/ through engine/.

export type Scaling = 'strength' | 'instinct' | 'vitality';
/** 'friend' is either of the pair, the caster included. 'anyone' is a friend or an enemy, and the move
 * does something different to each (see `on` in Effect). */
export type TargetRule = 'enemy' | 'allEnemies' | 'self' | 'ally' | 'allAllies' | 'friend' | 'anyone';
export type SharedKind =
  | 'basicStrike'
  | 'weaken' | 'markPrey' | 'instinctSurge' | 'powerStrike'
  | 'rendingClaw' | 'foulWound' | 'bloodFrenzy' | 'rupture'
  | 'guardStance' | 'secondWind' | 'slam' | 'rally'
  | 'quickStrike' | 'hamstring' | 'secondBreath' | 'unmake';

/** The companion's own moves (see data/companionSkills.ts). Nobody picks these: every companion has the
 * same ones under its own names, learns them as Mahery levels, and chooses between them itself. */
export type CompanionKind = 'nudge' | 'bite' | 'harry' | 'nuzzle' | 'rallyCry' | 'stand' | 'signature';

/** What a companion is good at, 1 to 5. They always add up to the same total. */
export type CompanionTalent = 'attack' | 'heal' | 'boost' | 'hinder';
export type CompanionRole = 'striker' | 'mender' | 'guardian' | 'tracker';

/** The player is one of the two fighters each round. The other acts on its own, leaning the way the
 * player asked it to. */
export type Stance = 'aggressive' | 'balanced' | 'support';
export const STANCES: readonly Stance[] = ['aggressive', 'balanced', 'support'];

/** How hard the enemies hit and how much they take. Chosen per save, changeable at any time. */
export type Difficulty = 'story' | 'hunter' | 'heroic';

export type AnimalId =
  | 'bear' | 'moose' | 'boar' | 'wolf' | 'elk' | 'platypus'
  | 'mountainLion' | 'bobcat' | 'buffalo' | 'eagle' | 'falcon';

/** Stick-figure drawings available in components/Sprite.tsx */
export type ArtId =
  | 'mahery' | 'mahery-bear' | 'mahery-moose' | 'mahery-boar' | 'mahery-wolf' | 'mahery-elk'
  | 'mahery-mountainLion' | 'mahery-bobcat' | 'mahery-buffalo' | 'mahery-eagle' | 'mahery-platypus' | 'mahery-falcon'
  | AnimalId | 'skulker' | 'sessik' | 'weaver' | 'vethra' | 'enemy-snake' | 'enemy-spider'
  | 'enemy-crocodile' | 'enemy-vulture' | 'enemy-raven' | 'clanWarrior' | 'oldChief'
  | 'beast-snake' | 'beast-spider' | 'beast-crocodile' | 'beast-vulture' | 'beast-raven';

/** What family a move belongs to: it decides the light and sparks the battle stage gives it, and the
 * plain line glyph. The painted picture of each ability is its own (see components/AbilityIcon.tsx). */
export type IconId =
  | 'slash' | 'shield' | 'roar' | 'heal' | 'guardAlly'
  | 'resolve' | 'charge' | 'rampage' | 'pack' | 'blessing' | 'venom'
  | 'pounce' | 'shadow' | 'stampede' | 'dive' | 'wind'
  | 'power' | 'weaken' | 'rally' | 'bond' | 'web' | 'drain' | 'feather' | 'skull' | 'summon';

/**
 * Attack animation style, played on the caster's sprite in components/Sprite.tsx.
 * 'strike' - quick lunge into the target (basic attacks).
 * 'charge' - a bigger leap-up-then-slam-down lunge (antler/tusk/pounce style unique skills).
 * 'cast'   - a pulse of light on the caster, no travel (self/ally buffs, heals, shields).
 * 'venom'  - a short lunge that leaves a toxin-tinted glow (poison moves).
 * 'aoe'    - an in-place stomp/shockwave (hits every enemy at once).
 * 'dive'   - a rise-up on cast (Skyfall Dive's leap). The payoff hit always animates as
 *            'diveStrike' instead, set directly by the engine, not chosen from skill data.
 */
export type AnimStyle = 'strike' | 'charge' | 'cast' | 'venom' | 'aoe' | 'dive' | 'diveStrike';

export type StatusId =
  | 'guard'         // magnitude = shield points remaining
  | 'strengthUp'    // magnitude = fraction, 0.2 = +20%
  | 'instinctUp'    // magnitude = fraction
  | 'speedUp'       // magnitude = fraction
  | 'speedDown'     // magnitude = fraction removed
  | 'poison'        // magnitude = damage per tick
  | 'bleed'         // magnitude = damage per tick (physical)
  | 'weaken'        // magnitude = fraction of Strength removed
  | 'stun'          // skip the next turn
  | 'airborne'      // Eagle: hard to hit while the dive is pending
  | 'resolve'       // magnitude = damage reduction fraction, extra = reflect fraction
  | 'standTogether' // on Mahery: hits aimed at him strike the companion instead
  | 'charging'      // winding up a heavy attack that lands on this unit's next turn
  | 'staggered'     // lost its footing: skips its next turn and takes far more damage until then
  | 'marked'        // magnitude = extra damage taken, as a fraction
  | 'rot'           // magnitude = fraction of healing lost
  | 'regen'         // magnitude = Health back at the end of each turn
  | 'blur'          // magnitude = how many single-target hits will miss outright
  | 'protect'       // an enemy standing in front of its allies: it takes hits meant for them
  | 'armor'         // magnitude = damage reduction fraction; gone while staggered
  | 'thorns'        // magnitude = share of each blow thrown back at whoever struck
  | 'frenzy'        // magnitude = share of damage dealt that heals, extra = extra damage taken meanwhile
  | 'undying'       // cannot fall below 1 Health
  | 'brace';        // set for the next blow: a heavy attack that lands here jars the attacker

export interface Attributes {
  vitality: number;
  strength: number;
  instinct: number;
  speed: number;
}

/**
 * Keys for the `special` escape hatch, handled in engine/combat.ts.
 * Each is one unique-skill mechanic that plain effects can't express.
 */
export type SpecialKey =
  | 'splashBehind'     // also hit the enemy standing behind the target (params.multiplier)
  | 'stunChance'       // chance to stun the target (params.chance, params.duration)
  | 'rampage'          // damage rises with the caster's missing Health (params.base, params.bonus)
  | 'packInstinct'     // damage rises per negative effect on the target (params.base, params.perDebuff)
  | 'herdBlessing'     // buff the companion, or self-buff + shield when solo (params.magnitude, duration, shieldMult)
  | 'ambush'           // bonus damage in round 1, execute bonus on wounded targets (params.multiplier, openingBonus, executeThreshold, executeBonus)
  | 'guaranteedCrit'   // damage that always crits (params.multiplier)
  | 'skyfall'          // leap now, strike at the start of your next turn (params.multiplier, ignoreGuardPct)
  | 'allyStrikes'      // the companion strikes a marked enemy, or the most wounded, at once (params.multiplier)
  | 'hasten'           // the caster's other abilities are ready sooner (params.turns)
  | 'extraAction'      // the caster acts again this turn
  | 'lifesteal'        // deal damage to the target and heal the caster by a fraction of it (params.multiplier, drainPct)
  | 'telegraph';       // wind up now, strike at the start of the caster's next turn for bonus damage - unless staggered first (params.multiplier, ignoreGuardPct, breakThresholdPct)

type EffectBody =
  | {
      kind: 'damage'; scaling: Scaling; multiplier: number; ignoreGuardPct?: number;
      /** rewards setting the target up first: `multiplier` is a bonus fraction added per stack
       * of `status` the target carries (Weaken/Bleed stack up to 3 - see STACKABLE_CAP in
       * engine/combat.ts); a status that doesn't stack just counts as 1 when present. */
      bonusVsStatus?: { status: StatusId; multiplier: number };
      /** for a blow that hits everyone: the multiplier when only one enemy is left to take it */
      alone?: number;
      /** number of separate hits, each for `multiplier` */
      hits?: number;
      /** extra damage against a target under this fraction of its Health */
      execute?: { belowPct: number; bonus: number };
      /** share of the damage dealt that comes back to the caster as Health */
      drainPct?: number;
      /** spend the caster's own shield: this share of it is added to the blow */
      spendGuardPct?: number;
    }
  /** `overflow`: what a full Health bar cannot take is added to the shield instead */
  | { kind: 'heal'; scaling: Scaling; multiplier: number; overflow?: boolean }
  | { kind: 'restoreSpirit'; amount: number }
  /** `feeds`: this share of whatever is left when it runs out becomes Health */
  | { kind: 'shield'; scaling: Scaling; multiplier: number; duration: number; feeds?: number; /** goes on top of the shield already there */ adds?: boolean }
  | {
      kind: 'status';
      status: StatusId;
      duration: number;
      magnitude: number;
      extra?: number;
      /** poison and speedDown default to the target; buffs default to the caster */
      target?: 'self' | 'target';
      /** for one that reaches everyone: the magnitude when only one enemy is left */
      alone?: number;
      /** once for every hit of the blow before it that landed */
      perHit?: boolean;
      /** scale magnitude by an attribute of the caster (used by poison and bleed) */
      scaling?: Scaling;
    }
  | { kind: 'cleanse'; only?: StatusId[]; /** what is cleared lands on an enemy */ pass?: boolean } // remove negative statuses (all of them, or just these)
  /** every Bleed and Poison on the target does all of its remaining damage at once, times this */
  | { kind: 'rupture'; multiplier: number }
  | { kind: 'purge' }                       // strip shields and buffs from the target
  | { kind: 'stealSpirit'; amount: number }
  | { kind: 'stunIf'; status: StatusId }    // the target loses its next turn, but only if already set up
  | { kind: 'interrupt'; impact: number }   // extra Impact against an enemy that is winding up
  | { kind: 'summon'; enemyId: string; count: number }
  | { kind: 'revive'; pct: number }         // a downed ally stands back up
  | { kind: 'bond'; amount: number }        // fill the Bond gauge
  | { kind: 'special'; key: SpecialKey; params?: Record<string, number> };

/** `on` splits a move that can be aimed at anyone: this part is only for foes, or only for friends. */
export type Effect = EffectBody & { on?: 'foe' | 'friend' };

export interface RankDef {
  spiritCost: number;
  cooldown: number; // turns of the caster before reuse, 0 = none
  effects: Effect[];
  summary: string;  // tooltip line for this rank
  /** how much Footing each hit knocks out of an enemy (see engine/combat.ts) */
  impact?: number;
  /** does not end the turn */
  free?: boolean;
}

export interface SkillDef {
  id: string;   // 'bear.basicStrike', 'bear.unique', 'companion.standTogether'
  name: string;
  flavor: string;
  icon: IconId;
  anim: AnimStyle;
  kind: 'shared' | 'unique' | 'companion';
  /** which of Mahery's shared abilities, or of the companion's, this is */
  sharedKind?: SharedKind;
  /** what only this animal's version of it does */
  ownTouch?: string;
  companionKind?: CompanionKind;
  target: TargetRule;
  /** shared skills are always exactly 3 (MAX_RANK); a unique skill can go further - see maxRank */
  ranks: RankDef[];
  /** highest rank this skill can reach; defaults to progression.ts's MAX_RANK (3) when absent.
   * Every animal's signature skill sets this to 5 via the `unique()` helper in animals.ts - the
   * capstone keeps paying off longer than the shared skills around it. */
  maxRank?: number;
  requires?: { skillId: string; rank: number }[];
  /** one of `requires` is enough */
  requiresAny?: boolean;
  minLevel?: number;
}

/** A skill resolved to one rank, ready for the combat engine. */
export interface ActiveSkill {
  id: string;
  /** how good the companion using it is at this kind of thing, 1 to 5: it reaches for what it does well */
  talent?: number;
  name: string;
  icon: IconId;
  anim: AnimStyle;
  target: TargetRule;
  spiritCost: number;
  cooldown: number;
  effects: Effect[];
  summary: string;
  rank: number;
  impact?: number;
  free?: boolean;
}

export interface SharedSkillTemplate {
  sharedKind: SharedKind;
  icon: IconId;
  anim: AnimStyle;
  target: TargetRule;
  ranks: [RankDef, RankDef, RankDef];
  requires?: { skillId: string; rank: number }[];
  /** one of `requires` is enough */
  requiresAny?: boolean;
  minLevel?: number;
}

export interface VoiceLines {
  prologue: string[];
  beforeStage1: string[];
  afterStage1: string[];
  beforeBoss: string[];
  afterBoss: string[];
  onSwapIn: string[];
  onLowHealth: string[];
  onVictory: string[];
  onDefeat: string[];
}

export interface AnimalDef {
  id: AnimalId;
  name: string;
  tagline: string;      // one line for the bond choice screen
  playstyle: string;    // e.g. "Tank, sustain"
  physicalTraits: string;
  personality: string;
  color: string;   // accent color used to tint the figure
  art: ArtId;      // the companion's drawing
  baseStatMods: Attributes;
  sharedSkillFlavor: Record<SharedKind, { name: string; flavor: string }>;
  uniqueSkill: SkillDef;
  /** This animal's names for the moves every companion has. */
  companionSkillFlavor: Record<CompanionKind, { name: string; flavor: string }>;
  companionRole: CompanionRole;
  companionTalents: Record<CompanionTalent, number>;
  voice: VoiceLines;
}

export interface AiRule {
  healthBelowPct?: number;        // use only when own health is below this fraction
  allyHealthBelowPct?: number;    // use only when some other enemy is below this fraction
  hasAllies?: boolean;            // use only while another enemy is standing
  fewerThanAllies?: number;       // use only while fewer than this many other enemies stand
  targetLacksStatus?: StatusId;   // only against someone who does not have this status
  targetHasStatus?: StatusId;     // only against someone who does
  selfLacksStatus?: StatusId;
  oncePerBattle?: boolean;
  /** taken ahead of everything else whenever its conditions hold */
  priority?: boolean;
}

export interface EnemyMove extends ActiveSkill {
  weight: number;
  ai?: AiRule;
  /** spends one turn winding up in plain sight, then lands on the next */
  windup?: boolean;
}

/** What a fighter is for. Shown on the battlefield, so the player knows who to deal with first. */
export type EnemyRole = 'striker' | 'poisoner' | 'mender' | 'guardian' | 'trapper' | 'thief' | 'beast' | 'boss';

/** A boss changes its ways as it is worn down. */
export interface BossPhase {
  atPct: number;
  name: string;
  line: string;
  /** applied to the boss as the phase begins */
  effects: Effect[];
  /** move ids, used in order and repeated */
  pattern: string[];
}

export interface LootDrop {
  itemId: string;
  chance: number; // 0..1
}

export interface EnemyDef {
  id: string;
  name: string;
  title?: string;
  description: string;
  color: string;
  art: ArtId;
  attributes: Attributes;
  /** Health, when it should not simply follow from Vitality */
  health?: number;
  /** how much Impact it takes to stagger (see engine/combat.ts) */
  footing?: number;
  role?: EnemyRole;
  /** permanent damage reduction that only a stagger strips away */
  armor?: number;
  evasionBonus?: number; // flat fraction added to evasion
  isBoss: boolean;
  moves: EnemyMove[];
  /** move ids, used in order and repeated: a rhythm the player can learn */
  pattern?: string[];
  phases?: BossPhase[];
  /** size on the battlefield next to a normal fighter of its kind */
  scale?: number;
  loot?: LootDrop[];
  /** a gem id guaranteed on the first clear of this fight, on top of the chance-based `loot`
   * roll - bosses hand you something for beating them specifically, not just a lottery ticket. */
  guaranteedLoot?: string;
  marksReward?: number; // trade marks dropped alongside XP
  /** One of Yorrun's own: wears the clan's red paint, and glows red when it winds up. They are
   * drawn as people of the wolf, whatever animal the player chose, as they are in the film. */
  corrupted?: boolean;
}

export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface EncounterDef {
  id: string;
  chapter: number;
  stage: number;
  name: string;
  subtitle: string;
  enemyIds: string[];
  xpReward: number;
  isBoss: boolean;
  /** scene ids from data/story.ts, resolved against the bonded animal's voice at runtime */
  sceneBefore?: string;
  sceneAfter?: string;
  /** a generated, repeatable off-road fight - not part of the story: no clearedStages entry,
   * no chapter advancement, no scenes. See engine/encounters.ts createRoamingEncounter. */
  isRoaming?: boolean;
}

// ---------- Gems ----------

/** What a gem does: boosts one raw attribute, or 'guard' - a passive % reduction on damage
 * Mahery takes, stacking with (and applied after) any in-battle shield/Resolve reduction. */
export type GemKind = 'vitality' | 'strength' | 'instinct' | 'speed' | 'guard';

export interface GemDef {
  id: string;
  name: string;
  flavor: string;
  kind: GemKind;
  /** 1-5: how far this stone has been cut/refined. Higher levels are strictly better and rarer. */
  level: number;
  /** flat attribute points for vitality/strength/instinct/speed kinds; a 0..1 fraction for guard. */
  bonus: number;
  sellValue: number;
}
