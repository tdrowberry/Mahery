# Prompt for Claude Code

The first version of this file asked Claude Code to build Mahery from nothing in three phases. That work is done, so this version is for changing the finished game.

Start Claude Code in the project folder, paste everything below the line, and put your request where it says to.

---

You are working on Mahery, a finished and playable turn-based RPG in the style of Sonny 2. It is built with React, TypeScript, Vite and Zustand, draws battles and story film with WebGL2, and is wrapped for Android with Capacitor. It has 11 animals to bond with, 6 chapters, 27 story fights, 28 story scenes and two endings. Improve what is there. Do not rebuild it.

**What I want:** [write the change here, and how you will know it is done]

**Read first**
- `README.md`: how to run it, how fights and story work, and where everything lives.
- `docs/GDD.md`: the design as built, with open questions and known problems at the end.
- `docs/STORY_AND_WORLD.md`, for story work. Its last section, "The story as it is filmed", wins over the notes above it.
- `docs/SKILLS_AND_CLASSES.md`, for each animal's looks and personality, and every ability with its names and numbers.

If a document and the code disagree, trust the code, tell me, and fix the document in the same change.

**Where to make changes**

| To change | Go to |
|---|---|
| Ability numbers | `src/data/sharedSkills.ts`, `companionSkills.ts`; the four each animal does its own way in `ownAbilities.ts`; signatures in `animals.ts` |
| What each companion is good at | `companionTalents` and `companionRole` in `src/data/animals.ts` |
| Ability pictures | `tools/art/icons/`, painted by `node tools/art/ability-icons.mjs` |
| Animals: names, flavor, battle lines | `src/data/animals.ts` |
| Passives; the companion's share of Mahery's stats | `src/data/passives.ts`, `companion.ts` |
| Enemies and how hard a chapter hits | `src/data/enemies.ts` (`CHAPTER` at the top) |
| Fights, their order and XP | `src/data/encounters.ts` |
| Levels, points, gems, prices | `src/data/progression.ts`, `gems.ts` |
| Combat rules and difficulty | `src/engine/combat.ts` |
| Story lines and shots | `src/film/script/` |
| Story lines that depend on the animal | `src/data/roadVoices.ts`, `fireVoices.ts`, `whyVoices.ts`; the prologue and chapter 1 in `animals.ts` |
| Words on the final choice, and the ending's note on the map | `src/screens/EndingScreen.tsx`, `HubScreen.tsx` |
| Words on the title and bond screens | `src/screens/TitleScreen.tsx`, `BondScreen.tsx` |
| Tutorial and battle tips | `src/data/guideSteps.ts`, `glossary.ts` |
| List of film clips | `src/data/footage.json` |
| The film's actors, and how a shot is written | `src/film/puppets.ts`, `kit.ts`; their pictures in `public/art/cast` |
| The light and picture of each place in the film | `src/film/looks.ts` |
| Screens | `src/screens/`, `src/battle/`, `src/styles/` |
| Saves | `src/state/saveFormat.ts` |

**Rules that keep the game whole**
- Put new numbers and story text in the files above, not in a screen. The few screens listed above are the only story exceptions.
- Shared abilities use one set of numbers for all 11 animals. Change the template, not one animal. Each animal does exactly four of them its own way, one in each path (`src/data/ownAbilities.ts`), and no two animals change the same ability the same way.
- The player never picks the companion's abilities. Its four talents must add up to 12.
- Every ability, enemy moves included, needs its own picture. Draw it in `tools/art/icons/` first, and add a new enemy to `CHAPTERS` in `tools/art/ability-icons.mjs`. Then run that tool with `node` (it needs Playwright) and check that it printed no "no picture for" line, because the tests do not catch an empty picture.
- If you change an ability, update its tables in `docs/SKILLS_AND_CLASSES.md`.
- Never show the exact damage a move will do before it is used. Showing the usual range is fine.
- An enemy must do what its badge says it will do.
- An ordinary bond leaves a person half human. A good animal can say "enough", even if the person does not listen. The gods forbid the kinds that never say it and eat the person, the face first. In this story only the Broken Pack carry those.
- "Decided by Tyler" in `docs/GDD.md` wins over the script where the two differ.
- The bond is for life. Mahery is an ordinary boy before it and half animal in every picture after it.
- A story line must be under 215 characters. A moving clip needs its `.mp4` and its first frame as `.webp`; a still one needs only the `.webp`. Every actor needs its picture in `public/art/cast`.
- In the film Mahery stands on the left and whoever is against him on the right.
- A new folder in `public/` only ships if it is added to `SHIPPED` in `vite.config.ts`.
- Old saves must keep working. If the save shape changes, raise `SAVE_VERSION` and extend `migrate()`.
- After `npm run art`, run `python3 tools/art/old-chief.py`, or Yorrun loses his fighter art, and `python3 tools/art/loincloth.py` once, for the half-bear and half-moose Mahery.
- Do not weaken or skip a test to make it pass.

**Check your work**
1. Run `npm test` and `npm run build`.
2. Play what you changed with `npm run dev`. In the browser console, `__fight('ch3-s5', 'wolf')` jumps to a fight, `await __auto('ch3-s5', 'wolf', 3)` plays it for you (it stops after 25 seconds, so raise the speed for a long fight), and `__scene('ch3.afterBoss', 'elk')` plays a scene.
3. For story or art, look at more than one animal, and at both a wide and a tall phone screen.
4. Update the README and `docs/` if they no longer match.

**Ask me before you**
- change the save format or the shape of the ability data
- change what happens in the story, an ending, or who a character is
- delete art, film or music
- add a paid service, a server, accounts or purchases
- publish anything, or touch signing keys

Tell me what you changed, what you checked, and anything you could not settle from the code.
