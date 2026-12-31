# Mahery: Game Design Document

This describes the game as it is built. The numbers were read from the code on 31 December 2026; where this page and the code disagree, the code is right and this page needs fixing. Each section names the file that settles it. Story facts Tyler has settled are under [Decided by Tyler](#decided-by-tyler), and anything still open is under [Questions for Tyler](#questions-for-tyler).

Related: [STORY_AND_WORLD.md](STORY_AND_WORLD.md) (story; its last section is what was filmed), [SKILLS_AND_CLASSES.md](SKILLS_AND_CLASSES.md) (the eleven animals and every ability, with its names and numbers), [CLAUDE_CODE_PROMPT.md](CLAUDE_CODE_PROMPT.md) (how to brief Claude Code for more work), [README](../README.md) (how to run it).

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
| Abilities | 18 for Mahery and 7 for the companion |
| Save slots | 3 |
| Difficulties | 3 |

## Core loop

1. Pick a fight on the chapter map. The first visit to some fights plays a scene before it.
2. Fight.
3. Collect XP, Marks and sometimes a gem. Some first wins play a scene after.
4. Spend points on Mahery's abilities and attributes, set his action bar, change gems, visit the Trader.
5. Take the next fight. Beating the boss opens the next chapter.

Cleared fights can be replayed. **The Hunt** is a random fight off the road against two or three ordinary enemies from this chapter or earlier ones, for Marks, a little XP and the odd gem. It never moves the story.

## Combat

Source: `src/engine/combat.ts`, `formulas.ts`, `ai.ts`, `planner.ts`.

### Turns and the pair

- Everyone alive acts once a round, highest Speed first. On a tie the party goes first, Mahery before the companion.
- **The player is one of the pair each round**, Mahery or the companion. The other acts on its own, leaning the way it was told: attack, stay balanced or defend.
- Changing who you are happens at once if neither has moved this round, and otherwise from the next round.
- The fight is won when every enemy is down, and lost when Mahery falls. A downed companion can be brought back with the last ability of the Stone path.
- After a defeat nothing earned is lost. The player gets advice on what went wrong, and can try again, try again one difficulty lower, or go back to camp. A fight can also be left at any time.
- Waiting ends the turn and gives 4 Spirit, on top of the usual 3 each turn.

### Attributes and formulas

| Attribute | What it does |
|---|---|
| Vitality | Max Health = 50 + 5 × Vitality. Sizes shields. |
| Strength | Damage |
| Instinct | Max Spirit = 20 + 3 × Instinct. Sizes healing and Mahery's poison. |
| Speed | Turn order. Critical chance = 5% + 0.5% a point, up to 50%. Dodge chance = 0.5% a point, up to 30%. |

- Everyone starts from Vitality 10, Strength 12, Instinct 10, Speed 8, changed by the animal.
- A hit lands within 20% of its usual strength either way. A critical hit does 1.5 times as much.
- Abilities show what they *usually* do. The game never works out the exact result beforehand, and tests hold it to that. The damage done is shown after the hit.

### What makes it more than trading blows

- **Intent.** Every enemy shows its next move: what kind, how heavy (one to three bars) and who it is for.
- **They learn.** The same attack twice running from one fighter does a quarter less.
- **Footing.** Impact knocks out the pips under an enemy. At zero it is Staggered: its move is cancelled, it loses its next turn, and it takes 50% more damage until then. A stagger also strips armor and guarding. A boss gains one more pip each time it recovers.
- **Heavy blows** take a turn to wind up, in plain sight, and high Speed does not help dodge them. Stagger the enemy to stop one, be Braced for it by an ability such as Guard Stance (30% less damage, and the attacker loses 3 Footing), use Stand Together so the companion takes it, or have Blur up from an ability such as Quick Strike, which makes the next single hit miss.
- **Conditions.** Poison, Bleed and Weaken stack three times. Anyone Slowed cannot dodge. Many moves on both sides pay off a condition set up earlier, and some set off all the Bleed and Poison on a target at once.
- **Boosts add up.** Strength, Instinct and Speed boosts from different abilities add together on Mahery and the companion, up to 60%.
- **Thorns** throw part of each blow back, **frenzy** heals a fighter for part of the damage it deals, and **undying** keeps it from falling below 1 Health. Each has more than one answer, such as stripping it or waiting it out.
- **Two uses.** Some abilities can go on Mahery or the companion, and one can go on anyone: it strips an enemy or cleans and heals a friend.
- **The Bond.** A gauge from 0 to 100 that fills as the two fight. Full, it buys a Bond Strike: both hit for 220% of their Strength, cannot miss, and ignore half of any shield. It needs both of them standing and takes the acting fighter's turn.

### The companion

- It takes its stats from Mahery's, gems included: 80% of his Health, Spirit and Vitality, 75% of his Strength, 90% of his Instinct, and the same Speed.
- It learns and chooses its abilities by itself: see [the companion's abilities](#the-companions-abilities). When the player plays as the animal, those abilities are on the bar.
- One of them, known from the start, is **Stand Together** (each animal has its own name for it). It costs no Spirit and no turn, and has a 3-turn cooldown: single hits aimed at Mahery strike the companion until its next turn.

### Difficulty

Chosen at the bond and changeable at any time. It takes effect from the next fight.

| Name | Enemy Health | Enemy damage | Enemy Footing |
|---|---|---|---|
| Wanderer (easy) | 76% | 68% | 1 less, never below 2 |
| Hunter (normal, the intended fight) | 112% | 118% | as designed |
| Heroic (hard) | 126% | 132% | 1 more, except beasts |

## The eleven animals

Source: `src/data/animals.ts`. The animal changes the starting attributes, the signature ability, how four shared abilities work, the names and pictures of all of them, the companion and what it is good at, its voice, and how Mahery looks after the bond. The choice is permanent for that save.

| Animal | Plays as | Vit | Str | Ins | Spd | Signature | At rank 1 |
|---|---|---|---|---|---|---|---|
| Bear | Tank, sustain | +4 | +1 | 0 | −1 | Hibernator's Resolve | For 2 turns every enemy turns on you. Take 30% less damage and throw 25% of it back. |
| Moose | Bruiser, control | +3 | +2 | −1 | +1 | Antler Charge | Deal 140% Strength damage, then 70% to another enemy behind. Hits like a falling tree: 4 Impact. |
| Boar | Reckless attacker | +2 | +3 | 0 | +1 | Reckless Rampage | Deal 130% Strength damage, plus up to 140% more the lower your Health. Heal 30% Strength. |
| Wolf | Debuff synergy | +3 | +3 | +1 | +1 | Pack Instinct | Deal 125% Strength damage, +30% for each negative effect or stack on the target (up to 5). Staggered counts. Your companion then strikes the Marked or most wounded enemy for 70% of its Strength. |
| Elk | Support | +1 | +1 | +2 | +1 | Herd's Blessing | Mahery and the companion gain +25% Strength and Speed for 3 turns, and +10 Bond. Alone: +25% Instinct and a 200% Vitality shield. |
| Platypus | Control, poison | 0 | 0 | +3 | +1 | Venom Spur | Deal 70% Strength damage, +21% per stack of Poison already there. Poison for 60% Instinct a turn over 4 turns (stacks 3 times), and Slow by 30% for 2 turns. |
| Mountain Lion | Burst | +1 | +3 | 0 | +2 | Ambush Pounce | Deal 150% Strength damage. +75% in round 1; +105% against targets under 35% Health. |
| Bobcat | Crit, bleed | +1 | +1 | +1 | +2 | Shadow Stalk | Deal 90% Strength damage, always critical, and Bleed for 20% Strength a turn over 3 turns. Blur: the next single hit misses. |
| Buffalo | Tank, AOE | +3 | +2 | −1 | 0 | Unstoppable Stampede | Deal 85% Strength damage to every enemy, 2 Impact each. Clear your negative effects and heal 70% Instinct. |
| Eagle | Delayed burst | +2 | +2 | +1 | +1 | Skyfall Dive | Leap out of reach. Next turn, before you act: 220% Strength damage that ignores 50% of shields, with 4 Impact. |
| Falcon | Tempo | 0 | +1 | +1 | +3 | Wind Sprint | Every other ability is ready again, and you keep your turn, with +20% Speed and +10% Strength for 2 turns. |

## Abilities

Source: `src/data/sharedSkills.ts`, `companionSkills.ts`, `passives.ts`, `progression.ts`, `src/engine/skills.ts`.

Mahery has 18 abilities: a basic attack, four paths of four, and one signature. The 17 shared ones have the same numbers for every animal, except that each animal does four of them its own way, one in each path (starred on the tree). The names below are the ones in the code. Players see each animal's own names, which are listed with the numbers in [SKILLS_AND_CLASSES.md](SKILLS_AND_CLASSES.md).

| Path | How it wins | In the order they are learned |
|---|---|---|
| Hunt | Picks one enemy and drops it | Weaken → Mark Prey → Instinct Surge → Power Strike |
| Wound | Lets them bleed, then tears it open | Rending Claw → Foul Wound → Blood Frenzy → Rupture |
| Stone | Outlasts them, and hits with the shield | Guard Stance → Second Wind → Slam → Rally |
| Wind | Moves first and breaks what they plan | Quick Strike → Hamstring → Second Breath → Unmake |

- Basic Strike is free at the start and opens all four paths. After that, rank 1 of one ability opens the next.
- Rank 1 of the last ability in **any one** path opens the signature, from level 2.
- Shared abilities have 3 ranks and the signature has 5. Every rank costs 1 Ability Point.
- Mahery carries up to **6** abilities into a fight. A newly learned one goes into the first empty slot.
- Some abilities do not end the turn, so they can be used before an attack.
- Every ability in the game, enemy moves included, has its own painted picture. `node tools/art/ability-icons.mjs` paints them into `public/art/abilities`.

**Passives.** Finishing a path lets the player pick one of two, for good unless they reset.

| Path finished | Choose one |
|---|---|
| Hunt | Iron Hide: 8% more max Health, or Quick Breath: 15% lower Spirit costs |
| Wound | Open Veins: Bleed and Poison do 25% more, or Take the Kill: recover 10% of Health when an enemy falls |
| Stone | Light Foot: 8% more dodge, or Deep Well: 2 more Spirit a turn |
| Wind | Hunter's Edge: 8% more critical chance, or Thick Scales: 6% less damage taken |

### The companion's abilities

The player never picks these. Every companion has the same seven kinds of move under its own names, and learns them as Mahery levels. All but Stand Together grow stronger at levels 8 and 14.

| Move | Learned at level | What it does |
|---|---|---|
| Nudge | 1 | A free attack that gives back Spirit |
| Stand Together | 1 | Takes single hits meant for Mahery |
| Nuzzle | 1 | Heals, and clears Poison and Bleed |
| Harry | 2 | A light hit that weakens and slows, and knocks more Footing off a wind-up |
| Bite | 3 | A heavy hit, heavier on a bleeding enemy |
| Rally Cry | 5 | Gives Mahery Strength, Instinct and a shield |
| Signature | 7 | Depends on its role |

Each animal has four talents from 1 to 5 that always add up to 12, so none is simply better. They change how strong its moves are and which it reaches for. The bond screen shows them before the player chooses.

| Animal | Role | Attack | Healing | Buffs | Debuffs |
|---|---|---|---|---|---|
| Bear | Protector | 3 | 3 | 5 | 1 |
| Moose | Protector | 2 | 2 | 4 | 4 |
| Boar | Attacker | 5 | 1 | 3 | 3 |
| Wolf | Tracker | 3 | 2 | 3 | 4 |
| Elk | Healer | 2 | 5 | 4 | 1 |
| Platypus | Healer | 2 | 5 | 1 | 4 |
| Mountain Lion | Attacker | 5 | 2 | 1 | 4 |
| Bobcat | Tracker | 4 | 1 | 2 | 5 |
| Buffalo | Protector | 2 | 4 | 5 | 1 |
| Eagle | Attacker | 4 | 2 | 3 | 3 |
| Falcon | Attacker | 4 | 3 | 4 | 1 |

An Attacker's signature is one very heavy hit, a Healer's heals both and clears their conditions, a Protector's shields both and throws blows back, and a Tracker's marks an enemy and makes it bleed.

## Progression

Source: `src/data/progression.ts`, `gems.ts`, `encounters.ts`.

- The highest level is 20. Going from one level to the next costs 100 XP, plus 50 for each level already gained.
- Mahery starts with 3 Ability Points and gains 1 at levels 2 to 4 and 2 from level 5. That comes to 38 by level 20. Everything on the tree would cost 55, so what to learn is a real choice.
- Mahery gains 2 Attribute Points a level. The companion has no points of its own, and grows with him.
- Winning every story fight once gives 10,080 XP and level 20 needs 10,450, so reaching the top takes one replay of a late fight, or about three Hunts.
- Starting Mahery's tree over costs 40 + 15 × level in Marks, and returns his Attribute Points and passives too.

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
| 1 The Shed Skin | Snake | Poison that stacks, strikers who feed on it, and a bite that sets it all off at once | Sessik the Coiled |
| 2 What the Spider Keeps | Spider | Webs that slow you, moves that catch the slowed, and shells to tear open | Vethra the Weaver |
| 3 The River's Share | Crocodile | Thick hides that only a stagger gets through, ridges that throw blows back, and guards for the rest | Drevik the Drowned |
| 4 White Ground | Vulture | Healing cut, Spirit stolen, and frenzies that feed on every hit | Skarrow the Unburied |
| 5 The Black Canopy | Raven | Marks, dodges and flurries; they tear down what you put up | Corvath the Unbound |
| 6 The Open Hand | Mahery's old clan | All of it, from people who know how he fights, and a chief who will not fall | Yorrun the Old Chief |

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
| Abilities | Mahery's tree, action bar, attributes, passives and reset, and a page showing what the companion can do |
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
- There is no server. Saves live on the device, in a versioned format (now version 6) that upgrades older saves.
- Combat is plain functions with seeded luck, so a fight can be replayed exactly and tested.
- Game data sits apart from the screens, in `src/data`.
- `npm test` checks combat rules, saves, content and every scene for all eleven animals. It also plays every story fight with simulated players, and fails if a careful player stops doing better than a careless one after the first lessons.

## Not in the game

- Changing animal, a second bond, or mixing two animals' abilities
- Joining a new tribe before going home, which was in the first plan
- Cloud saves. Progress is kept on the device.
- Online play, accounts, adverts or purchases

## Decided by Tyler

Tyler settled these on 30 and 31 December 2026, and the game follows them. If anything else in the game or these docs disagrees, these win.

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
- **One animal for each Mahery.** He never uses a second animal's abilities.
- **The player only chooses Mahery's abilities.** The companion's are automatic and balanced, and playing as the animal puts them on the bar.
- **Companions share much the same abilities under different names.** Some are better at healing and others at attacking, and that shows when the player chooses an animal.
- **Abilities have the variety of Sonny 2**, so that there are different ways to win.
- **Every ability has its own icon.** No two share a design.
- **One ending in one save.** The choice is asked once, and that save only ever shows the ending the player chose.

These were made up for the script. They were listed for Tyler, who approved the update on 31 December without commenting on them, so they can still be changed:

- Orren's mercy ended the war, and Corvath burned the camps and left the other tribe's spears there to restart it.
- Letting Sessik go is what led to Rill being hired.
- Orren's wolf lay down beside him and died too.
- Yorrun says something to his son that Mahery does not hear.

How the game will make money is left for later. One thing to remember then: on Google Play, a free app can never become a paid one ([PLAY_STORE.md](PLAY_STORE.md)).
- **All eleven animals are equally strong.** The choice is about how you like to fight. How hard the game is comes from the difficulty, which says (easy), (normal) or (hard) under its name.

## Questions for Tyler

None are open at the moment.

## Known problems

- **Yorrun, his warriors and his elders share the half-wolf Mahery's drawing** in fights, repainted or tinted. A player who chose the wolf fights copies of himself (`tools/art/old-chief.py`, and `STAND_IN` in `src/stage/fighter.ts`).
