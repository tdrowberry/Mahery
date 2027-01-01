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

Eleven bonds, six chapters (27 fights), a story told in 28 filmed scenes (two of them endings), a guided tutorial that can be skipped, eighteen abilities for Mahery in four paths, a companion that fights by its own nature, gems, a trader, three save slots and three difficulties.

## How a fight works

- **You play one fighter per round**, Mahery or the companion. The other one thinks for itself; you tell it to attack, stay balanced or defend. Change who you are before either has moved, or from the next round.
- **Every enemy shows its next move** above its head: what kind, how heavy (one to three bars), and who it is for.
- **Damage lands in a range** (20% either way), and the game never works it out for you. An ability shows what it *usually* does; armor, shields, Weaken, marks and staggers move the real number, and the player has to read them. Tests hold the game to showing no exact figure.
- **Four ways to win.** Hunt drops one enemy, Wound lets them bleed and then tears it open, Stone outlasts them and hits with the shield, Wind breaks what they plan. Every animal does one ability in each path its own way, so all eleven play differently. Abilities feed each other, and some can go on a friend or an enemy.
- **The companion runs itself.** It attacks, heals, buffs and debuffs, is better at some than others, and learns as Mahery levels. Play as the animal and its seven abilities are on the bar.
- **They learn.** The same attack twice running does a quarter less.
- **Footing.** The pips under an enemy. Impact knocks them out; at zero it is Staggered: it loses its turn (and any blow it was winding up) and takes 50% more damage.
- **Heavy blows** are wound up for a turn in plain sight. Stagger the enemy, Brace, or have the companion Stand Together.
- **Conditions stack** three times. Weaken feeds Power Strike, conditions feed the Wolf, and so on.
- **The Bond** fills as both fighters act. When full, they strike together.
- **Roles** have their own colors, whatever the clan: strikers, poisoners, menders, guardians, trappers, thieves, beasts.

## How the story is told

The story is a film that is acted out while you watch it. From the bond on, Mahery, his animal and most of the people he meets are jointed figures cut from the same model sheets the fights are drawn from, so they cannot look different from one shot to the next. Most of the prologue and the memories, and Yorrun's son, are drawn into the footage. The film camera (`src/film`) stands them in painted country, lights them, and adds camera moves, dissolves, weather, sound and music cues. What is in the past (the prologue, memories) is a flat cartoon; from the bond on, everything is painted like the fights.

- A scene is a list of **beats** in `src/film/script`: a line (or a silence), the clip it is said over, and what is heard and seen with it. `src/film/types.ts` is the whole language.
- Each chapter opens and closes with a full scene; between fights there is at most a short moment.
- `opening.ts` is the prologue, `road.ts` chapters one to five, `home.ts` the last chapter and both endings, `after.ts` what became of everyone, `frames.ts` the shots behind menus.
- Lines that depend on the animal are in `src/data/roadVoices.ts`, `fireVoices.ts` and `whyVoices.ts`.
- Behind the title, every animal and then its bonded human walk over a hill in a line that never ends (`src/film/march.ts`). The hill and the small pictures are made by `tools/art/film-march.py`; the hill's edge is one formula, kept the same in both files and checked by a test. The picture itself never moves there, only the walkers do; do not add camera sway or a push in.
- The title screen's **Scenes** list replays anything already seen. A browser without WebGL2 gets still pictures: each clip has its first frame beside it.
- **The actors** (`src/film/puppets.ts`, pictures in `public/art/cast`, joints in `src/data/filmCast.json`): they breathe, blink, look, frown, talk, walk and reach. `tools/art/film-cast.py` cuts them from the sheets. Then, in this order and once each: `film-beasts.py` (the animals from the side, with jointed legs, neck and tail: the `s` view, for standing, walking and running), `film-thumbs.py` (gives the near hand its thumb back, and paints the thigh behind it) and `film-legs.py` (cuts people's legs at hip, knee and ankle: `limbs`). `src/film/limbs.ts` does the walking: a foot stays where it is put down. Never fake a breath or a step by stretching or tilting a whole drawing, and judge movement while it plays, not from stills. For falling, kneeling and striking, a figure is taken from the fights' own sheets instead (`double(...)`). `tools/art/film-hands.py` models the close hands, `tools/art/loincloth.py` dresses the bear's and the moose's Mahery in the fights (run it once after `npm run art`), `tools/art/fight-legs.py` keeps the fur on Mahery's shins in every fighting pose (once, after that), `tools/art/new-poses.py` and then `tools/art/new-links.mjs` draw the wounded stance, the braced guard and the roar of victory (once, last of all; they join the body of one drawing to the legs of another at the belt), and `tools/art/camp-pairs.mjs` films the picture on the camp screen.
- **The pen** (`tools/art/film-ink.py`): the painted figures live in `tools/art/painted`, and the game gets inked, flat-shaded copies of them in `public/art/cast`, so that they belong in front of the drawn country. A tool that changes a figure must change the painted one and then ink it again. `--fights` does the same for the fight sheets, the standing pictures and the portraits (painted ones in `tools/art/painted/fights`, inked ones in `public/art/fighters`, `stills` and `portraits`), and the film uses those same fight sheets. Afterwards run `camp-pairs.mjs` and `ability-icons.mjs`, which are made from them. The platypus came as a photograph, so `film-platypus.py` draws him anew instead of inking him.
- **One style**: everything in the game is the same flat, inked cartoon. `tools/art/battle-places.py` makes the battlegrounds from the film's own pictures of each country, with the small maps that tell the stage where sky and water are. No photographs, and nothing painted without the pen.
- **The acting** (`src/film/acting.ts`): what a face does in its own time (`glance`, `soften`, `harden`, `slowBlink`, `pricks`, `snarl`...), and which of its fight drawings each animal uses to stand, buckle, kneel, lie down and get up (`k.does`). A line can hold several pictures: `then: [[ms, shot], ...]` cuts inside it, which is how a listener gets to react. `k.talk` is an animal speaking and then Mahery hearing it; `k.spent` is an animal out of breath. Nobody is ever shown up close without doing something, and a test checks that.
- **The older film, acting**: `tools/art/film-redraw.py <clip>` cuts the people in a clip at the joints and moves them (the storm, the spear, the clan's fire, the hill, the boy in the grass, the eyes, young Yorrun, the son at the tent). It reads `tools/art/footage/before-<clip>.mp4`, never the finished clip, so it can be run again. `tools/art/film-drawn.py` draws Yorrun's son for his close shots.
- **Writing a shot** (`src/film/kit.ts`): `on('river', [k.me(0.32), k.mate(0.72)])` is people close to us with the country out of focus behind them; `at('c3a', 'river', [k.beside(0.24, 0.5), k.meAt(0.42, 0.5)])` is people standing in it; `k.past(...)` and `k.facing(...)` are the two sides of a conversation. Mahery is always on the left and whoever is against him on the right. `keys` moves somebody during the shot.
- **The country**: `PLACES` in `src/film/looks.ts` holds the light of each place, and `at-<place>.webp` is the picture behind close shots (`tools/art/film-places.py`). `tools/art/film-sets.py` takes people out of old footage so that the actors can stand there; `tools/art/footage` holds footage that only the tools still need. `tools/art/film-paint.py` paints over the last flat cartoon footage of the present, `tools/art/film-guests.py` repaints two people in the old footage who were wearing the wrong tribe, and `tools/art/necklace.py` draws the necklace of the menu.
- `src/data/footage.json` lists every clip, whether it loops, and which part of the picture a tall phone should look at. Where people are filmed in front of it, a phone follows whoever speaks instead (`whom` in `Film.ts`). Looping clips are joined end to start by `tools/art/film-loops.py`.
- **Small art tools**, each with its own note at the top: `film-hands.py` then `film-blade.py` (hands, grips, the knife), `film-winter.py` (snow and ice), `film-grass.py` (mends the grass by the sunrise path, after `film-sets.py`), `film-fore.py` (what grows near the lens), `film-ledge.py` (a cliff edge and a snow bank to stand behind), `film-asleep.py` (the boy asleep), `film-faces.py` (small faces that smiled, or were afraid, at the wrong moment), `film-gentle.py` (Rill as people first meet him; run it after `film-cast.py`). Footage as it was before a change is in `tools/art/footage`.
- `old-chief.py` makes Yorrun's battle sheet, and `battle-fire.py` the place he is fought in.
- `npm test` checks every scene for all eleven animals: every clip and every actor exists, only that player's own Mahery is ever seen, and no line is too long to read.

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
| Ability pictures | `public/art/abilities`, `src/components/AbilityIcon.tsx`, painted by `tools/art/ability-icons.mjs` |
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

## Films made by code

Two tools make film without any drawn or filmed source. Nothing of this is in the game yet.

- `tools/film3d/forest.py` builds a forest in Blender (`pip install bpy`) and films the wolf's run through it. `python forest.py <out> <from> <to> [every] [scale%] [samples]`; `SHOT=fire` and `SHOT=dark` make the still places behind the close shots. The world is painted in brush strokes and has no ink line; only what lives is inked. It also writes `track.json`, where Mahery and his fire belong in every picture. About 12 seconds a picture at 86% and 5 samples on four cores.
- **How the game's own art is made now** (run from the repository):
  1. Places: `tools/film3d/world.py`, `places.py` and `sky.py` build and paint each country; `game.py <pictures> <hearth> <out> [names]` turns them into the game's backgrounds, and `move.py` into moving backgrounds, one folder of `0001.jpg` and on for each place, 24 a second.
  2. People and animals: `tools/codefilm/fig.js` (bodies), `folk.js`, `beasts.js`, `stand.js`, `front.js`, `extra.js`. `node tools/codefilm/cast.mjs [ids...]` draws the story's cast into `public/art/cast`; `sheets.mjs` draws the fighters, then `more.mjs` (after it, every time) draws their run, their breathing and blinking, and the drawing half way through each move (poses in `more.js`).
  3. Shots with people acting in them: `tools/codefilm/shots.js`. `node tools/codefilm/shots.mjs <backgrounds> look <out> [ids...]` shows a few pictures of each; `make` writes the clips and `src/data/footage.json`.
     The camp scene of each animal (`camp-*`) and the chapter pictures (`reel-*`) are shots too.
  4. Ability icons are cut from the fighters: run `tools/art/ability-icons.mjs <preview folder>` after `sheets.mjs`. Stones and necklace: `node tools/codefilm/things.mjs`.
- `tools/codefilm` draws people and animals on a canvas: `face.js` (Mahery close), `seated.js` (Mahery from behind), `wolf.js` (the wolf, front on), `people.js` (whole figures). `FILM=night ART=/run=<dir>,/fire=<dir>,/dark=<dir> node tools/codefilm/render.cjs <out> <from s> <to s> <step s>` writes the pictures, `sound_night.py` the sound.

How it should look: hair-thin lines, one shade with a hard edge and one rim of light, a nose that is hardly there, no lip color, one main color in each scene, people drawn twelve times a second over a camera that moves at twenty-four.
