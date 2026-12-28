# Mahery

Browser turn-based RPG in the style of Sonny 2. Design docs live in `docs/`.

## Run

Double-click `Start Mahery.bat`. It installs dependencies the first time, starts the dev server, and opens the title screen (save slots live there). Or from a terminal:

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # combat rules, saves, content checks, and simulated fights for every chapter
npm run build    # production build to dist/ (only the art the game loads; see vite.config.ts)
npm run art      # rebuild the battle and story art from the drawings in public/art
```

## What is in it

Eleven bonds, six chapters (27 fights), a story told in 28 filmed scenes (two of them endings), abilities for Mahery and his companion, gems, a trader, three save slots and three difficulties.

## How a fight works

- **Every enemy shows its next move** above its head: how hard it hits, and who. The numbers are exact to within 5%, and tests hold the game to that.
- **Footing.** The pips under an enemy. Impact knocks them out; at zero it is Staggered: it loses its turn (and any blow it was winding up) and takes 50% more damage.
- **Heavy blows** are wound up for a turn in plain sight. Stagger the enemy, Brace, or have the companion Stand Together.
- **Conditions stack** three times. Weaken feeds Power Strike, conditions feed the Wolf, and so on.
- **The Bond** fills as both fighters act. When full, they strike together.
- **Roles** have their own colors, whatever the clan: strikers, poisoners, menders, guardians, trappers, thieves, beasts.

## How the story is told

Scenes are played by a film camera (`src/film`), not shown as text boxes. It shares the battle stage's bodies and light, and adds a lens that can go anywhere, weather, fires, focus, blinking and speaking faces, and its own sound and music cues.

- A scene is a list of **beats** in `src/film/script`: a line (or a silence), the shot it is said over, and what happens in front of the camera. `src/film/types.ts` is the whole language.
- `opening.ts` is the prologue, `road.ts` chapters one to five, `camps.ts` the night by the fire in the middle of each of them, `home.ts` the last chapter and both endings, `after.ts` what became of everyone, `frames.ts` the shots behind menus.
- Lines that depend on the animal are in `src/data/roadVoices.ts` and `campVoices.ts`.
- The title screen's **Scenes** list replays anything already seen. A browser without WebGL2 gets still pictures.
- `npm test` checks every scene for all eleven animals: every picture exists, everyone told to act is in the shot, and no line is too long to read.

## Where things live

| Area | Path |
|---|---|
| Types (skill schema, animals, enemies) | `src/data/types.ts` |
| Skill numbers, one template for all animals | `src/data/sharedSkills.ts`, `companionSkills.ts` |
| Animals (names, flavor, signature move, voice) | `src/data/animals.ts` |
| Enemies, encounters, story, progression, gems | `src/data/*.ts` |
| Combat rules (pure, seeded RNG) | `src/engine/combat.ts`, `formulas.ts`, `skills.ts` |
| Enemy choices and what their badge shows | `src/engine/ai.ts` |
| Simulated players used to balance the game | `src/engine/planner.ts`, `simulate.ts` |
| Battle stage: WebGL renderer, animation, effects | `src/stage/` (`director.ts` turns battle events into movement) |
| Story camera, scenes and script | `src/film/`, `src/film/script/` |
| Story music, ambience and cues, made in code | `src/lib/score.ts` |
| Battle screen and HUD | `src/screens/BattleScreen.tsx`, `src/battle/` |
| Menus | `src/screens/*.tsx`, `src/styles/global.css` |
| Title, story, bond and ending screens | `src/screens/*.tsx`, `src/styles/film.css` |
| Sound effects, made in code | `src/lib/sfx.ts` |
| Save format + migration | `src/state/saveFormat.ts` |
| Game store (Zustand) | `src/state/gameStore.ts` |
| Art tools: poses, backdrops, portraits, film actors and props | `tools/art/` |

## Changing the balance

Enemy health and damage per chapter sit in `CHAPTER` at the top of `src/data/enemies.ts`; difficulty multipliers are in `src/engine/combat.ts`. After a change run `npm test`: the `balance*` tests play every fight with a thoughtful player, a careless one, and one who only uses the basic attack, and fail if thinking stops paying off.

## Playtesting from the console

Dev builds load `src/dev.ts`:

```js
__fight('ch3-s5', 'wolf')              // jump into any fight
await __auto('ch3-s5', 'wolf', 3)      // watch it played, at 3x speed
__scene('ch3.afterBoss', 'elk', 4)     // play a story scene from its fifth line
__mahery.getState()                    // the store
```
