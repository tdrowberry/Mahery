import { STANCES, type AnimalId, type Attributes, type Difficulty, type Stance } from '../data/types';
import { getAnimal } from '../data/animals';
import { NECKLACE_SLOTS } from '../data/gems';
import {
  ACTION_BAR_SLOTS, ATTRIBUTE_POINTS_PER_LEVEL, BASE_ATTRIBUTES, STARTING_ABILITY_POINTS, STARTING_ATTRIBUTE_POINTS,
} from '../data/progression';
import { sharedSkillId } from '../engine/skills';

// Save file format. Bump SAVE_VERSION and extend migrate() when the shape changes.
// Battle state is never saved.

export const SAVE_VERSION = 7 as const;
export const SAVE_SLOTS = [1, 2, 3] as const;
export type SlotNumber = (typeof SAVE_SLOTS)[number];

interface SaveFileV1 {
  version: 1;
  savedAt: string;
  animalId: AnimalId;
  mahery: {
    level: number;
    xp: number;
    attributes: Attributes;
    abilityPoints: number;
    attributePoints: number;
    marks: number;
    skillRanks: Record<string, number>;
    actionBar: (string | null)[];
  };
  story: {
    chapter: number;
    stage: number;
    clearedStages: string[];
    flags: Record<string, boolean>;
  };
  inventory: {
    items: string[];
    equipment: Partial<Record<string, string | null>>;
  };
}

export interface SaveFileV2 {
  version: 2;
  savedAt: string;
  animalId: AnimalId;
  mahery: {
    level: number;
    xp: number;
    attributes: Attributes;               // raw allocated stats, before gem bonuses
    abilityPoints: number;
    attributePoints: number;
    marks: number;                        // trade currency, from victories and selling gems
    skillRanks: Record<string, number>;   // 'bear.basicStrike' -> 1..3, absent = locked
    actionBar: (string | null)[];         // length ACTION_BAR_SLOTS
  };
  story: {
    chapter: number;
    stage: number;
    clearedStages: string[];
    flags: Record<string, boolean>;
  };
  inventory: {
    items: string[];                    // owned, unequipped gem ids (duplicates allowed)
    necklace: (string | null)[];        // length NECKLACE_SLOTS, one gem id per slot or empty
  };
}

export interface SaveFileV3 {
  version: 3;
  savedAt: string;
  animalId: AnimalId;
  mahery: {
    level: number;
    xp: number;
    attributes: Attributes;               // raw allocated stats, before gem/passive bonuses
    abilityPoints: number;
    attributePoints: number;
    marks: number;                        // trade currency, from victories and selling gems
    skillRanks: Record<string, number>;   // 'bear.basicStrike' -> 1..3, absent = locked
    actionBar: (string | null)[];         // length ACTION_BAR_SLOTS
    passives: string[];                   // chosen passive ids, one per reached choice point
  };
  story: {
    chapter: number;
    stage: number;
    clearedStages: string[];
    flags: Record<string, boolean>;
  };
  inventory: {
    items: string[];                    // owned, unequipped gem ids (duplicates allowed)
    necklace: (string | null)[];        // length NECKLACE_SLOTS, one gem id per slot or empty
  };
}

export interface SaveFileV4 {
  version: 4;
  savedAt: string;
  animalId: AnimalId;
  mahery: {
    level: number;
    xp: number;
    attributes: Attributes;               // raw allocated stats, before gem/passive bonuses
    abilityPoints: number;
    attributePoints: number;
    marks: number;                        // trade currency, from victories and selling gems
    skillRanks: Record<string, number>;   // 'bear.basicStrike' -> 1..3, absent = locked
    actionBar: (string | null)[];         // length ACTION_BAR_SLOTS
    passives: string[];                   // chosen passive ids, one per reached choice point
  };
  /** The bonded animal's own tree, independent of Mahery's - same skill pool (it's the same
   * animal), separately unlocked and separately equipped, so the two fighters play differently
   * even though they draw from the same 12 moves. No attributes here on purpose: those still
   * scale automatically off Mahery's own (see COMPANION_RATIOS in data/companion.ts) - only
   * which moves it knows and which 6 it's actually carrying are the player's call. */
  companion: {
    abilityPoints: number;
    skillRanks: Record<string, number>;
    actionBar: (string | null)[];
  };
  story: {
    chapter: number;
    stage: number;
    clearedStages: string[];
    flags: Record<string, boolean>;
  };
  inventory: {
    items: string[];                    // owned, unequipped gem ids (duplicates allowed)
    necklace: (string | null)[];        // length NECKLACE_SLOTS, one gem id per slot or empty
  };
}

/** v5 adds how the player likes to fight: the difficulty, and how the fighter they are not playing leans. */
export interface SaveFileV5 extends Omit<SaveFileV4, 'version'> {
  version: 5;
  settings: { difficulty: Difficulty; stance: Stance };
}

/** v6 drops the companion's own points and action bar: it now learns and chooses its moves by itself
 * (see data/companionSkills.ts), so there is nothing about it to remember. */
export interface SaveFileV6 extends Omit<SaveFileV5, 'version' | 'companion'> {
  version: 6;
}

/** same shape; the animals' starting attributes were evened out */
export interface SaveFileV7 extends Omit<SaveFileV6, 'version'> {
  version: 7;
}

export type SaveFile = SaveFileV7;

export const slotKey = (slot: SlotNumber) => `mahery.save.${slot}`;

export function createNewSave(animalId: AnimalId): SaveFile {
  const animal = getAnimal(animalId);
  const attributes: Attributes = {
    vitality: BASE_ATTRIBUTES.vitality + animal.baseStatMods.vitality,
    strength: BASE_ATTRIBUTES.strength + animal.baseStatMods.strength,
    instinct: BASE_ATTRIBUTES.instinct + animal.baseStatMods.instinct,
    speed: BASE_ATTRIBUTES.speed + animal.baseStatMods.speed,
  };
  const basic = sharedSkillId(animalId, 'basicStrike');
  const actionBar: (string | null)[] = Array(ACTION_BAR_SLOTS).fill(null);
  actionBar[0] = basic;
  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    animalId,
    mahery: {
      level: 1,
      xp: 0,
      attributes,
      abilityPoints: STARTING_ABILITY_POINTS,
      attributePoints: STARTING_ATTRIBUTE_POINTS,
      marks: 0,
      skillRanks: { [basic]: 1 },
      actionBar,
      passives: [],
    },
    story: { chapter: 1, stage: 1, clearedStages: [], flags: {} },
    inventory: { items: [], necklace: Array(NECKLACE_SLOTS).fill(null) },
    settings: { difficulty: 'hunter', stance: 'balanced' },
  };
}

const ATTRS = ['vitality', 'strength', 'instinct', 'speed'] as const;

/** What each animal used to add to the starting attributes, for saves begun before they were evened out (version 7). */
const USED_TO_START: Record<AnimalId, number[][]> = {
  bear: [[3, 2, 0, -2]],
  moose: [[3, 2, -1, -1]],
  boar: [[0, 3, -1, 1], [1, 3, 0, 1]],
  wolf: [[1, 1, 1, 2], [4, 4, 1, 1]],
  elk: [[1, 1, 2, 0]],
  platypus: [[1, 0, 3, 1]],
  mountainLion: [[-1, 2, 0, 2], [0, 2, 0, 2]],
  bobcat: [[-1, 1, 1, 3], [1, 3, 1, 3]],
  buffalo: [[4, 1, -1, -2], [3, 1, -1, -2]],
  eagle: [[-1, 2, 1, 1], [1, 2, 1, 1]],
  falcon: [[0, 1, 1, 4]],
};

/**
 * Give an older save its animal's new start and leave the points the player spent where they put them.
 * If it can't be told which points those were, they are all handed back to spend again.
 */
function restart(animalId: AnimalId, m: SaveFileV6['mahery']): Pick<SaveFileV6['mahery'], 'attributes' | 'attributePoints'> {
  const now = getAnimal(animalId).baseStatMods;
  const earned = STARTING_ATTRIBUTE_POINTS + (m.level - 1) * ATTRIBUTE_POINTS_PER_LEVEL;
  const spent = [...(USED_TO_START[animalId] ?? []), ATTRS.map((k) => now[k])]
    .map((old) => ATTRS.map((k, i) => m.attributes[k] - BASE_ATTRIBUTES[k] - old[i]))
    .find((s) => s.every((n) => n >= 0) && s.reduce((a, b) => a + b, 0) === earned - m.attributePoints);
  const attributes = Object.fromEntries(ATTRS.map((k, i) => [k, BASE_ATTRIBUTES[k] + now[k] + (spent?.[i] ?? 0)])) as unknown as Attributes;
  return { attributes, attributePoints: spent ? m.attributePoints : earned };
}

/** Upgrade any older save shape to the current one. Returns null for garbage. */
export function migrate(raw: unknown): SaveFile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as { version?: number };
  switch (r.version) {
    case 1: {
      // v1's gear was body-slot armor (headband/arm guards/...); v2 replaced it outright with
      // necklace gems, and the old item ids don't mean anything under the new system, so this
      // migration keeps everything about the run except the old bag/equipped gear, which is
      // dropped rather than mistranslated.
      const s = raw as SaveFileV1;
      if (!s.mahery || !s.story || !s.animalId) return null;
      s.mahery.marks ??= 0;
      s.story.flags ??= {};
      s.story.clearedStages ??= [];
      while (s.mahery.actionBar.length < ACTION_BAR_SLOTS) s.mahery.actionBar.push(null);
      // Carry it forward the rest of the way (v2 -> v3) instead of duplicating that logic here.
      return migrate({
        ...s,
        version: 2,
        inventory: { items: [], necklace: Array(NECKLACE_SLOTS).fill(null) },
      });
    }
    case 2: {
      // v2 had no passive perks at all - nothing to translate, everyone just starts with none
      // and can pick them up naturally as they reach the chain's choice points.
      const s = raw as SaveFileV2;
      if (!s.mahery || !s.story || !s.animalId) return null;
      s.inventory ??= { items: [], necklace: Array(NECKLACE_SLOTS).fill(null) };
      s.inventory.items ??= [];
      s.inventory.necklace ??= Array(NECKLACE_SLOTS).fill(null);
      while (s.inventory.necklace.length < NECKLACE_SLOTS) s.inventory.necklace.push(null);
      s.mahery.marks ??= 0;
      s.story.flags ??= {};
      s.story.clearedStages ??= [];
      while (s.mahery.actionBar.length < ACTION_BAR_SLOTS) s.mahery.actionBar.push(null);
      // Carry it forward the rest of the way (v3 -> v4) instead of duplicating that logic here.
      return migrate({ ...s, version: 3, mahery: { ...s.mahery, passives: [] } });
    }
    case 3: {
      const s = raw as SaveFileV3;
      if (!s.mahery || !s.story || !s.animalId) return null;
      s.inventory ??= { items: [], necklace: Array(NECKLACE_SLOTS).fill(null) };
      s.inventory.items ??= [];
      s.inventory.necklace ??= Array(NECKLACE_SLOTS).fill(null);
      while (s.inventory.necklace.length < NECKLACE_SLOTS) s.inventory.necklace.push(null);
      s.mahery.marks ??= 0;
      s.mahery.passives ??= [];
      s.story.flags ??= {};
      s.story.clearedStages ??= [];
      while (s.mahery.actionBar.length < ACTION_BAR_SLOTS) s.mahery.actionBar.push(null);
      // v4 gave the companion a tree of its own, and v6 took it away again: nothing to fill in.
      return migrate({ ...s, version: 4, companion: { abilityPoints: 0, skillRanks: {}, actionBar: [] } });
    }
    case 4:
      // The fights changed completely in v5, but nothing a player has earned did: everything carries
      // over, and an old save simply starts on the intended difficulty.
      return migrate({ ...(raw as SaveFileV4), version: 5, settings: { difficulty: 'hunter', stance: 'balanced' } });
    case 5: {
      // Mahery's abilities keep their ids, so every rank an old save has bought still counts, and the
      // new ones around them are simply there to learn.
      const { companion: _dropped, ...rest } = raw as SaveFileV5;
      return migrate({ ...rest, version: 6 });
    }
    case 6: {
      const s = raw as SaveFileV6;
      if (!s.mahery?.attributes || !s.animalId) return null;
      return migrate({ ...s, version: 7, mahery: { ...s.mahery, ...restart(s.animalId, s.mahery) } });
    }
    case 7: {
      const s = raw as SaveFileV7;
      s.settings ??= { difficulty: 'hunter', stance: 'balanced' };
      // the player used to be able to direct both fighters at once
      if (!STANCES.includes(s.settings.stance)) s.settings.stance = 'balanced';
      if (!s.mahery || !s.story || !s.animalId) return null;
      s.inventory ??= { items: [], necklace: Array(NECKLACE_SLOTS).fill(null) };
      s.inventory.items ??= [];
      s.inventory.necklace ??= Array(NECKLACE_SLOTS).fill(null);
      while (s.inventory.necklace.length < NECKLACE_SLOTS) s.inventory.necklace.push(null);
      s.mahery.marks ??= 0;
      s.mahery.passives ??= [];
      s.story.flags ??= {};
      s.story.clearedStages ??= [];
      while (s.mahery.actionBar.length < ACTION_BAR_SLOTS) s.mahery.actionBar.push(null);
      return s;
    }
    default:
      return null;
  }
}

const storage = (): Storage | null => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

export function loadSlot(slot: SlotNumber): SaveFile | null {
  const st = storage();
  if (!st) return null;
  const text = st.getItem(slotKey(slot));
  if (!text) return null;
  try { return migrate(JSON.parse(text)); } catch { return null; }
}

export function writeSlot(slot: SlotNumber, save: SaveFile): SaveFile {
  const stamped = { ...save, savedAt: new Date().toISOString() };
  storage()?.setItem(slotKey(slot), JSON.stringify(stamped));
  return stamped;
}

export function clearSlot(slot: SlotNumber) {
  storage()?.removeItem(slotKey(slot));
}

export function listSlots(): { slot: SlotNumber; save: SaveFile | null }[] {
  return SAVE_SLOTS.map((slot) => ({ slot, save: loadSlot(slot) }));
}
