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
npm run android:release  # signed bundle for Google Play; see docs/PLAY_STORE.md
```

## What is in it

Eleven bonds, six chapters (27 fights), a story told in 28 filmed scenes (two of them endings), a guided tutorial that can be skipped, abilities for Mahery and his companion, gems, a trader, three save slots and three difficulties.

## How a fight works

- **You play one fighter per round**, Mahery or the companion. The other one thinks for itself; you tell it to attack, stay balanced or defend. Change who you are before either has moved, or from the next round.
- **Every enemy shows its next move** above its head: what kind, how heavy (one to three bars), and who it is for.
- **Damage lands in a range** (20% either way), and the game never works it out for you. An ability shows what it *usually* does; armor, shields, Weaken, marks and staggers move the real number, and the player has to read them. Tests hold the game to showing no exact figure.
- **They learn.** The same attack twice running does a quarter less.
- **Footing.** The pips under an enemy. Impact knocks them out; at zero it is Staggered: it loses its turn (and any blow it was winding up) and takes 50% more damage.
- **Heavy blows** are wound up for a turn in plain sight. Stagger the enemy, Brace, or have the companion Stand Together.
- **Conditions stack** three times. Weaken feeds Power Strike, conditions feed the Wolf, and so on.
- **The Bond** fills as both fighters act. When full, they strike together.
- **Roles** have their own colors, whatever the clan: strikers, poisoners, menders, guardians, trappers, thieves, beasts.

## How the story is told

The story is a hand-drawn cartoon film: every shot is a short animated clip in `public/art/movie`, painted from the game's own characters. The film camera (`src/film`) plays them, and adds slow camera moves, dissolves, light, a little weather, and sound and music cues.

- A scene is a list of **beats** in `src/film/script`: a line (or a silence), the clip it is said over, and what is heard and seen with it. `src/film/types.ts` is the whole language.
- Each chapter opens and closes with a full scene; between fights there is at most a short moment.
- `opening.ts` is the prologue, `road.ts` chapters one to five, `home.ts` the last chapter and both endings, `after.ts` what became of everyone, `frames.ts` the shots behind menus.
- Lines that depend on the animal are in `src/data/roadVoices.ts` and `fireVoices.ts`.
- The title screen's **Scenes** list replays anything already seen. A browser without WebGL2 gets still pictures: each clip has its first frame beside it.
- `src/data/footage.json` lists every clip, whether it loops, and which part of the picture a tall phone should look at. Before the bond Mahery is a boy, and those clips serve everyone. After it he is half animal for good, so his close shots are drawn once for each of the eleven animals (`h-<animal>-bond`, `-dawn`, `-fire`; in a scene, `k.hero('fire')`), beside the animal's own (`m-<animal>-…`, `k.beast('night')`).
- Away from the fire, the two of them are filmed on their own (`h-<animal>-cut`, `m-<animal>-cut`: the picture on top, its outline underneath) and stood in the country the scene is in: `k.heroAt('gulch')`, `k.beastAt('river')`. `PLACES` in `src/film/looks.ts` holds the light of each country, and `at-<place>.webp` is the picture behind them.
- Looping clips are joined end to start, so that a long line does not show a jump. `tools/art/film-loops.py` does that, and `film-cuts.py` and `film-places.py` make the cut-out figures and the places. `film-ease.py` slows loops that ended in a snap of the head, `film-people.py` corrects who is in a picture (the clan's wolf ears, a young platypus Mahery, the leaders' eyes in the good ending), and `film-son.py` puts the same boy behind Yorrun in both shots of his son. `old-chief.py` makes Yorrun's battle sheet, and `battle-fire.py` the place he is fought in.
- In wide shots he has his back to us and is not part of the clip: the player's own Mahery (`h-<animal>-back.webp`, `-sit.webp`, measured in `src/data/cutouts.json`) is stood in front of it, lit to match, with `him: k.him('back', x, y, height, light)`.
- `npm test` checks every scene for all eleven animals: every clip exists with its first frame, and no line is too long to read.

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
| Silence when the game is not on screen | `src/lib/onScreen.ts` |
| Full screen on phones (iPhone: only from the Home Screen) | `src/lib/fullScreen.ts`, `public/manifest.webmanifest`, `MainActivity.java` |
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
