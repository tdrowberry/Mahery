# Mahery: Game Design Document

This describes the game as it is built. The numbers were read from the code on 30 December 2026; where this page and the code disagree, the code is right and this page needs fixing. Each section names the file that settles it. Story facts Tyler has settled are under [Decided by Tyler](#decided-by-tyler), and anything still open is under [Questions for Tyler](#questions-for-tyler).

Related: [STORY_AND_WORLD.md](STORY_AND_WORLD.md) (story; its last section is what was filmed), [SKILLS_AND_CLASSES.md](SKILLS_AND_CLASSES.md) (the eleven animals; its skill tables are the first plan, and [Abilities](#abilities) below replaces them), [CLAUDE_CODE_PROMPT.md](CLAUDE_CODE_PROMPT.md) (how to brief Claude Code for more work), [README](../README.md) (how to run it).

## The game in short

Mahery is a single-player, turn-based RPG in the style of Sonny 2. It runs in the browser and is wrapped as an Android app. The story is a hand-drawn cartoon film played between fights.

Mahery's father is killed by his own chief for sparing an enemy. Mahery is driven out, bonds for life with a wild animal, and seven years later fights his way home to kill the chief. At the end he decides whether to.

| What | How much |
|---|---|
| Animals to bond with | 11 |
| Chapters | 6 (five of 5 fights, a last one of 2) |
| Story fights | 27, six of them bosses |
| Enemies | 29, including the bosses |
| Story scenes | 28, two of them endings |
| Abilities | 12 for Mahery and 12 for the companion, plus Stand Together |
| Save slots | 3 |
| Difficulties | 3 |

## Core loop

1. Pick a fight on the chapter map. The first visit to some fights plays a scene before it.
2. Fight.
3. Collect XP, Marks and sometimes a gem. Some first wins play a scene after.
4. Spend points on abilities and attributes, set the action bars, change gems, visit the Trader.
5. Take the next fight. Beating the boss opens the next chapter.

Cleared fights can be replayed. **The Hunt** is a random fight off the road against two or three ordinary enemies from this chapter or earlier ones, for Marks, a little XP and the odd gem. It never moves the story.

## Combat

Source: `src/engine/combat.ts`, `formulas.ts`, `ai.ts`, `planner.ts`.

### Turns and the pair

- Everyone alive acts once a round, highest Speed first. On a tie the party goes first, Mahery before the companion.
- **The player is one of the pair each round**, Mahery or the companion. The other acts on its own, leaning the way it was told: attack, stay balanced or defend.
- Changing who you are happens at once if neither has moved this round, and otherwise from the next round.
- The fight is won when every enemy is down, and lost when Mahery falls. A downed companion can be brought back with Rally.
- After a defeat nothing earned is lost. The player gets advice on what went wrong, and can try again, try again one difficulty lower, or go back to camp. A fight can also be left at any time.
- Waiting ends the turn and gives 4 Spirit, on top of the usual 3 each turn.

### Attributes and formulas

| Attribute | What it does |
|---|---|
| Vitality | Max Health = 50 + 5 × Vitality. Sizes shields. |
| Strength | Damage |
| Instinct | Max Spirit = 20 + 3 × Instinct. Sizes healing and the Platypus's poison. |
| Speed | Turn order. Critical chance = 5% + 0.5% a point, up to 50%. Dodge chance = 0.5% a point, up to 30%. |

- Everyone starts from Vitality 10, Strength 12, Instinct 10, Speed 8, changed by the animal.
- A hit lands within 20% of its usual strength either way. A critical hit does 1.5 times as much.
- Abilities show what they *usually* do. The game never works out the exact result beforehand, and tests hold it to that. The damage done is shown after the hit.

### What makes it more than trading blows

- **Intent.** Every enemy shows its next move: what kind, how heavy (one to three bars) and who it is for.
- **They learn.** The same attack twice running from one fighter does a quarter less.
- **Footing.** Impact knocks out the pips under an enemy. At zero it is Staggered: its move is cancelled, it loses its next turn, and it takes 50% more damage until then. A stagger also strips armor and guarding. A boss gains one more pip each time it recovers.
- **Heavy blows** take a turn to wind up, in plain sight, and cannot be dodged. Stagger the enemy to stop one, be Braced for it by an ability such as Guard Stance (30% less damage, and the attacker loses 3 Footing), or use Stand Together so the companion takes it.
- **Conditions.** Poison, Bleed and Weaken stack three times. Anyone Slowed cannot dodge. Many moves on both sides pay off a condition set up earlier.
- **The Bond.** A gauge from 0 to 100 that fills as the two fight. Full, it buys a Bond Strike: both hit for 220% of their Strength, cannot miss, and ignore half of any shield. It needs both of them standing and takes the acting fighter's turn.

### The companion

- It takes its stats from Mahery's, gems included: 80% of his Health, Spirit and Vitality, 75% of his Strength, 90% of his Instinct, and the same Speed.
- It has its own abilities, points and action bar, leaning towards healing and support.
- It always has **Stand Together**, which costs no Spirit, turn or slot and has a 3-turn cooldown: single hits aimed at Mahery strike the companion until its next turn.

### Difficulty

Chosen at the bond and changeable at any time. It takes effect from the next fight.

| Name | Enemy Health | Enemy damage | Enemy Footing |
|---|---|---|---|
| Wanderer | 75% | 65% | 1 less, never below 2 |
| Hunter (the intended fight) | 100% | 102% | as designed |
| Heroic | 115% | 114% | 1 more, except beasts |

## The eleven animals

Source: `src/data/animals.ts`. The animal changes the starting attributes, one signature ability, the names of all the others, the companion, its voice, and how Mahery looks after the bond. The choice is permanent for that save.

| Animal | Plays as | Vit | Str | Ins | Spd | Signature | At rank 1 |
|---|---|---|---|---|---|---|---|
| Bear | Tank, sustain | +3 | +2 | 0 | −2 | Hibernator's Resolve | For 2 turns every enemy turns on you; take 40% less damage and return 25% |
| Moose | Bruiser, control | +3 | +2 | −1 | −1 | Antler Charge | 140% Strength, 70% to another enemy behind, 4 Impact |
| Boar | Glass cannon | 0 | +3 | −1 | +1 | Reckless Rampage | 110% Strength, up to 140% more the lower your Health |
| Wolf | Debuff synergy | +1 | +1 | +1 | +2 | Pack Instinct | 125% Strength, +30% for each condition or stack on the target, up to 5 |
| Elk | Support | +1 | +1 | +2 | 0 | Herd's Blessing | Both gain 25% Strength and Speed for 3 turns, and 10 Bond |
| Platypus | Control, poison | +1 | 0 | +3 | +1 | Venom Spur | 70% Strength, Poison for 4 turns, Slow by 30% for 2 |
| Mountain Lion | Burst | −1 | +2 | 0 | +2 | Ambush Pounce | 150% Strength; +50% in round 1, +70% under 35% Health |
| Bobcat | Crit, bleed | −1 | +1 | +1 | +3 | Shadow Stalk | 120% Strength, always critical, and Bleed for 3 turns |
| Buffalo | Tank, AOE | +4 | +1 | −1 | −2 | Unstoppable Stampede | 90% Strength to all, 2 Impact each, clears conditions and heals |
| Eagle | Delayed burst | −1 | +2 | +1 | +1 | Skyfall Dive | Leap away; next turn 220% Strength, ignoring half of shields, 4 Impact |
| Falcon | Tempo | 0 | +1 | +1 | +4 | Wind Sprint | Act again this turn, with 20% Speed and 10% Strength for 2 turns |

## Abilities

Source: `src/data/sharedSkills.ts`, `companionSkills.ts`, `passives.ts`, `progression.ts`, `src/engine/skills.ts`.

Each fighter has eleven shared abilities and one signature. Shared abilities have the same numbers for every animal and only change name and flavor, so they are balanced once. The names below are the shared kinds in the code; players see each animal's own names.

| Fighter | Free at the start | Attacks | Healing and block | Buffs and debuffs |
|---|---|---|---|---|
| Mahery | Basic Strike | Weaken → Rending Claw → Power Strike | Guard Stance → Second Wind → Second Breath → Rally | Instinct Surge → Quick Strike → Hamstring |
| Companion | Nudge | Bite → Pounce | Nuzzle → Shield Ally → Lick → Share → Calm | Rally Cry → Quicken → Harry |

- Columns are learned in order. Rank 1 of one opens the next.
- Rank 1 of the last ability in **any one** column opens the signature, from level 2.
- Shared abilities have 3 ranks and signatures have 5. Every rank costs 1 Ability Point.
- The companion's signature has the same numbers for every animal: it clears Mahery's conditions, heals him, shields him and braces him.
- Each fighter carries up to **6** abilities into a fight. A newly learned one goes into the first empty slot.

**Passives** (Mahery only). Finishing a column lets the player pick one of two, for good unless they reset.

| Finished with | Choose one |
|---|---|
| Power Strike | Iron Hide: 8% more max Health, or Quick Breath: 15% lower Spirit costs |
| Hamstring | Hunter's Edge: 8% more critical chance, or Thick Scales: 6% less damage taken |
| Rally | Light Foot: 8% more dodge, or Deep Well: 2 more Spirit a turn |

## Progression

Source: `src/data/progression.ts`, `gems.ts`, `encounters.ts`.

- The highest level is 20. Going from one level to the next costs 100 XP, plus 50 for each level already gained.
- Mahery and the companion each start with 3 Ability Points and gain the same amount per level: 1 at levels 2 to 4, and 2 from level 5. That comes to 38 by level 20. A full tree costs 37, because the first ability starts at rank 1 for free.
- Mahery gains 2 Attribute Points a level. The companion has none of its own.
- Winning every story fight once gives 10,080 XP and level 20 needs 10,450, so reaching the top takes one replay of a late fight, or about three Hunts.
- Resetting a tree costs 40 + 15 × level in Marks. Mahery's reset returns his Attribute Points and passives too.

**Gems** are the only equipment: five sockets on a necklace.

| Level | Vitality, Strength, Instinct or Speed | Guard (less damage taken) | Trader's price | Sells for |
|---|---|---|---|---|
| 1 Chipped | +1 | 2% | 25 | 6 |
| 2 Set | +3 | 4% | 90 | 14 |
| 3 Deep | +6 | 7% | 150 | 28 |
| 4 Flawless | +10 | 11% | 220 | 50 |
| 5 Radiant | +15 | 16% | 300 | 85 |

- Gems drop by chance, and each boss gives a set one the first time it is beaten.
- The Trader stocks gems up to one level above the chapter reached, so everything from chapter 4.
- Damage reduction from Guard gems and Thick Scales together stops at 50%.

## Chapters and enemies

Source: `src/data/encounters.ts`, `enemies.ts`. Every boss follows a set order of moves and changes it as it weakens.

| Chapter | Enemies | The idea of its fights | Boss |
|---|---|---|---|
| 1 The Shed Skin | Snake | Poison that stacks, and strikers who feed on it | Sessik the Coiled |
| 2 What the Spider Keeps | Spider | Webs that slow you, then moves that catch the slowed | Vethra the Weaver |
| 3 The River's Share | Crocodile | Armor that only a stagger strips, and guards for the rest | Drevik the Drowned |
| 4 White Ground | Vulture | Healing cut, Spirit stolen, the wounded finished off | Skarrow the Unburied |
| 5 The Black Canopy | Raven | Marks, dodges and flurries; they tear down what you put up | Corvath the Unbound |
| 6 The Open Hand | Mahery's old clan | All of it, from people who know how he fights | Yorrun the Old Chief |

Enemies have roles. Strikers, poisoners, menders, guardians, trappers and thieves each have their own color. Beasts and the Broken Pack's leaders keep their natural colors, as does Yorrun. The rest of chapter 6 is tinted red. At most four enemies stand at once, counting those called in mid-fight.

Yorrun's bond is with a direwolf, which was killed when he was young. His fighter art is the half-wolf Mahery repainted with white hair and gray fur. He is fought at his fire, at night. His clan are drawn as wolf people whatever animal the player chose, and the spirits he calls in are wolves. The clan are tinted red; Yorrun is not.

## Story

Source: `src/film/script/`, with the animal's lines in `src/data/animals.ts`, `roadVoices.ts`, `fireVoices.ts` and `whyVoices.ts`. This follows the script as remade on 31 December 2026. The fuller account is "The story as it is filmed" in [STORY_AND_WORLD.md](STORY_AND_WORLD.md).

- **The world.** Sometimes a person and an animal are both ready for each other. Both feel it, and it draws them together. The bond is for life, and it leaves half of the person human. What hurts one, both feel, and losing the animal is like losing a wife or a husband.
- **The rule of the bond is "enough".** A good animal lends its strength, goes without what it lends, and can say "enough". The person can refuse to listen. The gods have **forbidden** the kinds that never say it: they eat the person, and the face goes first. The five Mahery meets are snake, spider, crocodile, vulture and raven.
- **The night.** Mahery is sixteen. His father Orren, bonded to a wolf like most of the clan, beats a warrior from another good tribe, sees an honorable man, and lets him go. Chief Yorrun, Orren's best friend, kills him for it in front of Mahery and drives Mahery out. The fire drowns the end of Orren's last words: "Do not hate him for this, Mahery. He is..."
- **The bond.** Something follows Mahery into the grass, and on the third night it bonds with him. He is half that animal from then on. He swears to go back and kill Yorrun.
- **The road.** Seven years later he starts home. The only road is held by the Broken Pack, five tribes with forbidden bonds. Each has an evil leader, and Corvath of the ravens leads them all. Mahery beats all five and lets them live.
- **Sessik** is let go out of contempt, and asks why a chief who never spared anyone left Mahery breathing. **Vethra** ties his people up so they cannot leave, and Mahery tears his webs down. **Drevik** drowned his own brothers and is still hungry, and Mahery pulls him out of the river. On the way Mahery remembers that Yorrun taught him to swim, and that somebody had killed Yorrun's wolf when he was young.
- **The turn.** In chapter four Rill, a guide Mahery feeds, sells him to the Pack. Mahery has **Skarrow** beaten, his animal says "enough", and he does not stop. The animal goes silent. Mahery gives Skarrow half of the food he has left, and only then hears it again.
- **Why Orren did it.** In chapter five the animal says why it chose Mahery. **Corvath**, who watched from a tree that night, says why Orren let the man go: he had a boy asleep in the camp and wanted the war to stop before it reached him. It worked, and two tribes put down their spears. Corvath's ravens feed on other people's wars, so he burned four of Yorrun's camps and left the other tribe's spears there. He also paid Rill, after Sessik brought him Mahery's name.
- **The end.** The five leaders follow Mahery to the ridge above his home, to see whether he can stop. Yorrun says that his own father once spared a man, who came back and killed his wolf. Nobody has been able to say "enough" to him since. Beaten and on his knees, with his son watching, he admits that he could not bring himself to kill Mahery as a boy, and gives him the end of Orren's sentence: "He is only afraid."

| Choice | What happens |
|---|---|
| Kill him | The animal goes silent for good. The clan kneels out of fear, and Mahery takes Yorrun's place at the fire. Twenty years later Yorrun's son comes to him. Mahery puts his knife down and holds out his hand, and what the son did with it is "another story". The card reads "To be continued". |
| Banish him | Mahery holds out his hand and Yorrun takes it. He says something to his son that Mahery does not hear, and walks out at first light. The clan kneels, and Mahery tells them to get up: he will lead them, but nobody kneels. The son sits down beside him, and grows up never having to kill anyone. The card reads "It stops here". |

Both endings close with cards saying what became of people: eight after mercy, three after the killing. A player who leaves before choosing is asked again when they continue that save.

### How it is told

- A scene is a list of beats: a line or a silence, the clip it plays over, and the sound and camera with it.
- Each chapter opens and closes with a full scene. Between fights there is a moment at most.
- From the bond on, Mahery, his animal and most of the people he meets are jointed figures cut from the same sheets the fights are drawn from, so they look the same from shot to shot. Most of the prologue and the memories, and Yorrun's son, are drawn into the clips instead. They breathe, blink, talk, walk and reach in front of painted places. Falls and blows use the fight sheets themselves.
- The past is a flat cartoon. From the bond on, everything is painted.
- Mahery is always on the left and whoever is against him on the right. A tall phone follows whoever is speaking.
- Scenes play by themselves, or wait for the player on every line if that is switched off. They can be paused or skipped.
- **Scenes** on the title screen replays anything already seen.

## Screens

| Screen | What it is for |
|---|---|
| Terms | Accepted on each device before anything else loads, and again if the terms change |
| Title | Continue, New Game, Load Game, Scenes, Settings |
| Story | Plays the film |
| Bond | Choose the animal and the difficulty |
| The Road | Chapter map, the chosen fight, Mahery's stats, difficulty, the Hunt |
| Abilities | Both trees, action bars, attributes, passives, reset |
| Necklace | Gems worn and in the bag; sell gems |
| Trader | Buy gems with Marks |
| Battle | The fight |
| Results | XP, levels, Marks and gems won |
| Ending | Kill or banish, each looked at before it is confirmed |

A new character gets a short guided tutorial that can be skipped, or shown again from Settings. After that, one-time tips explain things in fights as they first come up. Fights can be played by touch, mouse or keyboard, and have a log. Settings also holds music and effects volume, battle speed (1×, 1.5×, 2×), calm motion, whether scenes play by themselves, difficulty and the terms.

## Art and sound

- Fighters, portraits and backdrops are real drawings, built from the source art by `npm run art`. Yorrun's fighter and the fire he is fought at have their own tools; run `python3 tools/art/old-chief.py` again after `npm run art`, or he turns into a half-bear Mahery. `python3 tools/art/loincloth.py` also has to be run once after it, for the half-bear and half-moose Mahery. No placeholder shapes are left, though Yorrun and his clan are still made from the half-wolf Mahery.
- The story's places, nearly all of the prologue and a number of later shots are clips and pictures in `public/art/movie`, and its actors are in `public/art/cast`. A browser without WebGL2 gets a simpler version, where the actors stand still and there are no camera moves or effects.
- Music is recorded tracks in `public/audio`. Sound effects, ambience and story cues are made in code.
- The game goes silent when it is off screen, and full screen on phones. On an iPhone that needs opening from the Home Screen.

## Technology

- React, TypeScript, Vite and Zustand. Battles and film are drawn with WebGL2. Android uses Capacitor.
- There is no server. Saves live on the device, in a versioned format (now version 5) that upgrades older saves.
- Combat is plain functions with seeded luck, so a fight can be replayed exactly and tested.
- Game data sits apart from the screens, in `src/data`.
- `npm test` checks combat rules, saves, content and every scene for all eleven animals. It also plays every story fight with simulated players, and fails if a careful player stops doing better than a careless one after the first lessons.

## Not in the game

- Changing animal, a second bond, or mixing two animals' abilities
- Joining a new tribe before going home, which was in the first plan
- Cloud saves. Progress is kept on the device.
- Online play, accounts, adverts or purchases

## Decided by Tyler

Tyler settled these on 30 and 31 December 2026, and the script follows them. If anything else in the game or these docs disagrees, these win.

- **A bond forms** when the person and the animal are both ready and feel drawn to each other. Losing the animal is like losing a husband or wife.
- **The forbidden bonds** include snake, spider, crocodile, vulture, raven, scorpion and alligator, and there are more.
- **The gods forbid them.** Those who carry one are consumed by hunger and animal desires, which take over their humanity.
- **A forbidden bond shows in the face**, which looks more like the animal's. People with good bonds mostly keep a human face and form.
- **The five leaders lead forbidden tribes.** They were never part of the normal bond tribes. They are evil bond leaders.
- **Yorrun and his clan are a wolf tribe**, and Mahery's father Orren was bonded to a wolf.
- **The man Orren spares is from another good tribe**, not an evil one. He and Corvath are two different men. Mahery meets him in the second game, so what became of him is left open.
- **A man who had been spared killed Yorrun's wolf**, and only the wolf, not Yorrun's family.
- **About four of Yorrun's camps were burned.**
- **Mahery takes over the tribe** at the end, whether he kills Yorrun or shows him mercy.
- **Mahery does not die in the dark ending.** It is left open for a second game.
- **One ending in one save.** The choice is asked once, and that save only ever shows the ending the player chose.

These were made up for the script. They were listed for Tyler, who approved the update on 31 December without commenting on them, so they can still be changed:

- Orren's mercy ended the war, and Corvath burned the camps and left the other tribe's spears there to restart it.
- Letting Sessik go is what led to Rill being hired.
- Orren's wolf lay down beside him and died too.
- Yorrun says something to his son that Mahery does not hear.

### Decided, not built yet

Tyler asked for these on 31 December 2026. Until they are built, the sections above describe the game as it still is.

- **The player only chooses Mahery's abilities.** The companion's come by themselves, balanced between attacking, healing, buffs and debuffs. When the player plays as the companion, they see its abilities and fight with them.
- **Companions share much the same abilities under different names**, but some are better at healing and others at attacking. That should show when the player chooses an animal.
- **More variety in abilities, closer to Sonny 2**, for all characters and companions, so that they can be used in different ways to win.
- **Every ability has its own icon**, with a design that no other ability shares.

How the game will make money is left for later. One thing to remember then: on Google Play, a free app can never become a paid one ([PLAY_STORE.md](PLAY_STORE.md)).

## Questions for Tyler

1. **Is mixing in a second animal's abilities still wanted?** It was left open in the first plan and nothing in the code prepares for it.

## Known problems

- **Yorrun, his warriors and his elders share the half-wolf Mahery's drawing** in fights, repainted or tinted. A player who chose the wolf fights copies of himself (`tools/art/old-chief.py`, and `STAND_IN` in `src/stage/fighter.ts`).
