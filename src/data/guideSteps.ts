import type { SaveFile } from '../state/saveFormat';
import type { Screen } from '../state/gameStore';
import { ACTION_BAR_SLOTS } from './progression';

/**
 * The first few minutes with a new character. A lit box moves from one thing to the next and says
 * what each is for in a line or two. Where the player should learn by doing, there is no Next
 * button: the step ends when they have done it.
 *
 * Finished steps are kept as `guide:<id>` in the save, so closing the game halfway loses nothing.
 */
export interface GuideLook { at: string; title: string; text: string; act?: boolean }
export interface GuideStep {
  id: string;
  screen: Screen;
  look: (animal: string) => GuideLook;
  /** true once the player has done it */
  until?: (save: SaveFile) => boolean;
  /** nothing to show here, for this save */
  skip?: (save: SaveFile) => boolean;
  /** tips the fight would otherwise give later, now already covered */
  covers?: string[];
}

const see = (sel: string) => !!document.querySelector(sel);
/** an ability is in hand, so when the turn passes the player has used it */
let aimed = false;
/** He starts with one rank of one ability, so anything past that is a point the player has spent. */
const learned = (s: SaveFile) => Object.values(s.mahery.skillRanks).reduce((a, r) => a + r, 0) > 1;

export const GUIDE: GuideStep[] = [
  { id: 'road', screen: 'hub', look: () => ({ at: '.map', title: 'The road', text: 'Every mark on the map is a fight. Win one, and the next one opens.' }) },
  {
    id: 'learn', screen: 'skills', skip: (s) => learned(s) || s.mahery.abilityPoints < 1, until: learned,
    look: () => see('[data-testid=unlock-btn]:not(:disabled)')
      ? { at: '.char-detail', title: 'Learn it', text: 'This tells you what it does and how much Spirit it costs. Press the button to spend 1 Ability Point on it.', act: true }
      : { at: '.tree-box', title: 'Your abilities', text: 'Four ways to fight, one in each column. The glowing ones are open now. Pick one.', act: true },
  },
  { id: 'carry', screen: 'skills', look: () => ({ at: '.ring', title: 'What you fight with', text: `The abilities in this ring go into battle with you, up to ${ACTION_BAR_SLOTS}. A new one is added for you.` }) },
  { id: 'attributes', screen: 'skills', skip: (s) => s.mahery.attributePoints < 1, look: () => ({ at: '.attr-panel', title: 'Get stronger', text: 'Press a + to spend Attribute Points. Strength hits harder, Vitality gives you more Health.' }) },
  { id: 'mate', screen: 'skills', look: (a) => ({ at: '[data-testid=tab-companion]', title: `Your ${a.toLowerCase()}`, text: `The ${a.toLowerCase()} fights next to you. It uses its own abilities by itself and learns new ones as you level up. See what it can do in here.` }) },
  { id: 'necklace', screen: 'inventory', look: () => ({ at: '.necklace-display', title: 'Your necklace', text: 'It holds five stones. Every stone you wear makes you stronger in every fight: more Health, more Strength and so on. Enemies drop stones, and the Trader sells them.' }) },
  { id: 'fight', screen: 'hub', until: (s) => s.story.clearedStages.length > 0 || see('.fight'), look: () => ({ at: '[data-testid=fight-btn]', title: 'Ready', text: 'That is all you need. Start your first fight.', act: true }) },
  { id: 'intent', screen: 'battle', covers: ['intent'], look: () => ({ at: '.tag.enemy .intent', title: 'What it will do next', text: 'This badge is the enemy’s next move: what it is, how heavy it is, and who it is going for.' }) },
  { id: 'footing', screen: 'battle', covers: ['footing'], look: () => ({ at: '.tag.enemy .tag-foot', title: 'Its footing', text: 'Your hits knock these out. When they are all gone, the enemy loses its turn and takes 50% more damage.' }) },
  { id: 'you', screen: 'battle', look: (a) => ({ at: '.plates:not(.right)', title: `You and your ${a.toLowerCase()}`, text: 'The top bar is Health. The blue bar is Spirit: abilities cost Spirit, and it comes back a little every turn.' }) },
  {
    id: 'strike', screen: 'battle', until: () => aimed && see('.fight:not(.mine)'),
    look: () => (aimed = see('.fight.aiming .tag.aimed'))
      ? { at: '.tag.aimed .tag-hit', title: 'Now choose who', text: 'Tap here to do it. How much it does depends on you, on its shields and armor, and on a little luck.', act: true }
      : { at: '.skillbar', title: 'Your abilities in battle', text: 'Tap one to pick it up.', act: true },
  },
  { id: 'partner', screen: 'battle', covers: ['partner'], look: (a) => ({ at: '.command', title: 'You play one of the two', text: `Each round you are Mahery or the ${a.toLowerCase()}. The other one thinks for itself: tell it to attack, stay balanced or defend.` }) },
  { id: 'bond', screen: 'battle', covers: ['bond'], look: (a) => ({ at: '.bond-orb', title: 'Bond Strike', text: `Fighting fills this up. When it is full, you and your ${a.toLowerCase()} can hit together, very hard.` }) },
];

/** What the box says when the next step is on another screen. */
export const GUIDE_WAY: Partial<Record<Screen, GuideLook>> = {
  hub: { at: '[data-testid=ms-world]', title: 'Back to the road', text: 'Tap here to go back to the map.', act: true },
  skills: { at: '[data-testid=ms-skills]', title: 'Abilities are here', text: 'This is where you learn new abilities. Tap to open it.', act: true },
  inventory: { at: '[data-testid=ms-items]', title: 'Your necklace is here', text: 'Tap to open it.', act: true },
};
export const CAMP_SCREENS: Screen[] = ['hub', 'skills', 'inventory', 'shop'];
