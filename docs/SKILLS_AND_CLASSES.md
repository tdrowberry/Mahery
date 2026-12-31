# Mahery: Skills and Classes

## Design Rule
Mahery has 18 abilities whatever his animal: a basic attack, four paths of four, and one signature. The 17 shared ones work the same for every animal and change their name, flavor and picture. Each animal does four of them its own way, one in each path (a star marks them on the tree), and the signature belongs to that animal alone.

The model is the variety of Sonny 2: abilities that set each other up, abilities with two uses, and more than one way to win a fight. Names, pictures and words are Mahery's own.

Every ability has its own painting, enemy moves included. `tools/art/ability-icons.mjs` paints them from the game's own art into `public/art/abilities`. A test fails if an ability has none.

This isn't just a moveset choice. The bond changes Mahery physically and mentally toward whichever animal he picked. Build the traits below into his character art and his dialogue and combat lines.

## Physical and Personality Traits

| Animal | Physical Traits | Personality |
|---|---|---|
| Bear | Broad frame, coarse dark hair on the arms, blunt claws | Proud, steady, slow to anger, immovable once he digs in |
| Moose | A heavily built frame, broad shoulders, patches of tough, velvety skin on the forearms | Blunt, forceful, protective, hard to move once he plants himself |
| Boar | Bristled hair on the forearms, slightly longer lower canines | Brash, quick to anger, reckless, never backs down |
| Wolf | Sharper canines, a keen sense of smell, a gray streak in his hair | Loyal, reads people fast, restless when he's alone |
| Elk | Lean and tall, sharper hearing, a faint ridged brow | Composed, a natural leader, quietly dignified |
| Platypus | Slightly webbed fingers, smoother and more sensitive skin on the hands | Calm under pressure, dry humor, comfortable being underestimated |
| Mountain Lion | A lighter step, tawny patches at the temples, sharper canines | Patient, solitary, calculating, strikes only when sure |
| Bobcat | Quick reflexes, flecked eyes, sharpened nails | Independent, prickly, quick witted, slow to trust |
| Buffalo | A heavyset frame, coarse dark hair across the shoulders | Unshakeable, blunt, dependable, slow to start and hard to stop |
| Eagle | Unusually sharp eyesight, nails hardened like talons | Sharp, focused, sees the big picture, impatient with details |
| Falcon | Narrow build, keen distance eyesight, fast reflexes | Restless, fast talking, thrives on momentum |

Heads up: 11 distinct personalities means 11 versions of how Mahery reacts to the same story beats if you take this all the way. That's a real writing job, not just a data table. For Phase 1, write Bear's voice fully and leave the other 10 as data only, traits listed, dialogue not yet written, until the story itself gets built.

## Stats Recap
Vitality (Health), Strength (physical damage), Instinct (special effects and Spirit), Speed (turn order, crit and evasion). Full formulas are in GDD.md.

## The four paths
Each path is learned from top to bottom. Finishing any one opens the signature. A whole playthrough pays for a little over half of everything, so what to learn is a real choice.

### Hunt: Pick one enemy and drop it.
| Ability (Bear's name) | What rank 1 does | Cost | Cooldown |
| --- | --- | --- | --- |
| Bone-Deep Swipe | Deal 90% Strength damage. Weaken: 18% less Strength for 3 turns (stacks 3 times). | 5 | 1 |
| Scent of Prey | Mark: the target takes 20% more damage for 2 turns. Does not end the turn. | 4 | 4 |
| Bear's Roar | +20% Strength for 3 turns. +20% Instinct for 3 turns. Does not end the turn. | 7 | 5 |
| Crushing Blow | Deal 130% Strength damage, +44% per stack of Weaken. | 8 | 2 |

### Wound: Make them bleed, then tear it open.
| Ability (Bear's name) | What rank 1 does | Cost | Cooldown |
| --- | --- | --- | --- |
| Raking Claw | Deal 80% Strength damage. Bleed for 25% Strength a turn over 3 turns (stacks 3 times). | 5 | 1 |
| Grave-Dirt Claws | Deal 80% Strength damage. Poison for 40% Instinct a turn over 4 turns (stacks 3 times). Rot: healing is cut by 50% for 3 turns. | 6 | 2 |
| Winter Hunger | Your attacks heal you for 32% of their damage for 3 turns, but you take 10% more. Does not end the turn. | 6 | 6 |
| Tear It Wide | Deal 80% Strength damage. Every Bleed and Poison on it does all its remaining damage at once, times 1.7. | 8 | 3 |

### Stone: Outlast them, and hit with your shield.
| Ability (Bear's name) | What rank 1 does | Cost | Cooldown |
| --- | --- | --- | --- |
| Thick Hide | Give yourself or your ally a shield of 130% Vitality for 2 turns. Throw 15% of each blow back for 2 turns. Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact. | 5 | 3 |
| Den Recovery | Clear Poison and Bleed. Heal yourself or your ally for 200% Instinct. | 6 | 3 |
| Falling Timber | Deal 110% Strength damage, plus 70% of the shield you are holding, which is spent. | 5 | 2 |
| Den Call | A fallen ally stands back up at 25% Health. Clear every negative effect. Heal your ally for 180% Instinct. Give your ally a shield of 80% Vitality for 2 turns. | 8 | 3 |

### Wind: Move first and break what they plan.
| Ability (Bear's name) | What rank 1 does | Cost | Cooldown |
| --- | --- | --- | --- |
| Sudden Lunge | +40% Speed for 3 turns. Blur: the next single hit misses. +6 Bond. Does not end the turn. | 4 | 4 |
| Leg-Breaker | Deal 80% Strength damage. +3 Impact against an enemy winding up. Slow: 30% less Speed and no dodging for 2 turns. | 6 | 3 |
| Steady Breath | Restore 10 Spirit. Does not end the turn. | 0 | 5 |
| Strip the Bark | On an enemy: Strip its shield and buffs. Deal 100% Strength damage. On a friend: Clear every negative effect. Heal them for 120% Instinct. | 5 | 2 |

Things that work together: Weaken then Crushing Blow. Bleed and Poison, then Tear It Wide. A shield, then Falling Timber. Strip the Bark strips an enemy or cleans a friend.

## Four of its own

Source: `src/data/ownAbilities.ts`. Every animal changes one ability in each path, and no two animals change the same one the same way.

**Hunt**

| Animal | Ability | What is different | Rank 1 in its hands |
| --- | --- | --- | --- |
| Bear | Bone-Deep Swipe | So heavy that it knocks three times as much Footing loose. | Deal 90% Strength damage. Weaken: 18% less Strength for 3 turns (stacks 3 times). (6 Spirit, 1 turn cooldown, 3 Impact) |
| Moose | Full Charge | Every pound of him: twice the Impact, and shields do not slow it. | Deal 130% Strength damage, +44% per stack of Weaken, ignoring shields. (8 Spirit, 2 turn cooldown, 4 Impact) |
| Boar | Charging Snort | All Strength and no Instinct: more fury than anyone, and only for himself. | +36% Strength for 3 turns. Does not end the turn. (7 Spirit, 5 turn cooldown) |
| Wolf | Single It Out | The pack closes in: what he singles out cannot run, and stays marked a turn longer. | Mark: the target takes 20% more damage for 3 turns. Slow: 25% less Speed and no dodging for 3 turns. Does not end the turn. (4 Spirit, 4 turn cooldown) |
| Elk | Bugling Cry | The whole herd hears it: both of you grow stronger. | You and your ally: +16% Strength for 3 turns. +16% Instinct for 3 turns. Does not end the turn. (7 Spirit, 5 turn cooldown) |
| Platypus | Numbing Jab | There is venom on everything he has: it poisons as well. | Deal 90% Strength damage. Weaken: 18% less Strength for 3 turns (stacks 3 times). Poison for 22% Instinct a turn over 3 turns (stacks 3 times). (5 Spirit, 1 turn cooldown, 1 Impact) |
| Mountain Lion | Killing Blow | He saves it for the end of the hunt: far harder on the badly hurt. | Deal 130% Strength damage, +44% per stack of Weaken, +52% under 40% Health. (8 Spirit, 2 turn cooldown, 2 Impact) |
| Bobcat | Picked You | She chooses, and then nobody can find her: the next hit on you misses. | Mark: the target takes 20% more damage for 2 turns. On yourself: Blur: the next single hit misses. Does not end the turn. (4 Spirit, 4 turn cooldown) |
| Buffalo | Full Horn Drive | The whole shield goes in behind the horns. | Deal 130% Strength damage, +44% per stack of Weaken, plus 35% of the shield you are holding, which is spent. (8 Spirit, 2 turn cooldown, 2 Impact) |
| Eagle | Eye From Above | From up there he can see them all: it marks every enemy. | Mark: every enemy takes 14% more damage for 2 turns (22% if only one is left). Does not end the turn. (4 Spirit, 4 turn cooldown) |
| Falcon | Slashing Pass | A touch in passing: lighter, but he is still moving, and it lasts longer. | Deal 40% Strength damage. Weaken: 18% less Strength for 5 turns (stacks 3 times). Does not end the turn. (5 Spirit, 3 turn cooldown, 1 Impact) |

**Wound**

| Animal | Ability | What is different | Rank 1 in its hands |
| --- | --- | --- | --- |
| Bear | Winter Hunger | He eats before the winter: more of every blow comes back, and he leaves no opening. | Your attacks heal you for 36% of their damage for 3 turns. Does not end the turn. (6 Spirit, 6 turn cooldown) |
| Moose | Wide Rack | One wide sweep opens every enemy. | Deal 55% Strength damage to every enemy (85% if only one is left). Bleed for 25% Strength a turn over 3 turns (stacks 3 times). (7 Spirit, 2 turn cooldown, 1 Impact) |
| Boar | Blood Up | Too angry to fall: for a moment nothing can bring him down. | Your attacks heal you for 32% of their damage for 3 turns, but you take 10% more. Cannot fall below 1 Health for 1 turn. Does not end the turn. (6 Spirit, 6 turn cooldown) |
| Wolf | Pull It Down | The pack pulls together on whatever has been singled out. | Deal 80% Strength damage, +80% if the target is Marked. Every Bleed and Poison on it does all its remaining damage at once, times 1.7. (8 Spirit, 3 turn cooldown, 1 Impact) |
| Elk | Raking Antler | What the antlers take, he keeps: half the damage heals you. | Deal 80% Strength damage, and drain 50% of it as Health. Bleed for 25% Strength a turn over 3 turns (stacks 3 times). (5 Spirit, 1 turn cooldown, 1 Impact) |
| Platypus | Slow Venom | Venom numbs the arm as well. | Deal 80% Strength damage. Poison for 40% Instinct a turn over 4 turns (stacks 3 times). Rot: healing is cut by 50% for 3 turns. Weaken: 14% less Strength for 3 turns (stacks 3 times). (6 Spirit, 2 turn cooldown, 1 Impact) |
| Mountain Lion | The Long Cut | He knows exactly where to bite: the blow is always critical. | Deal 95% Strength damage, always critical. Every Bleed and Poison on it does all its remaining damage at once, times 1.7. (8 Spirit, 3 turn cooldown, 1 Impact) |
| Bobcat | Red Lines | She never leaves a cut without marking where the next one goes. | Deal 80% Strength damage. Bleed for 25% Strength a turn over 3 turns (stacks 3 times). Mark: the target takes 12% more damage for 2 turns. (5 Spirit, 1 turn cooldown, 1 Impact) |
| Buffalo | Red Dust | The herd grows thicker hide with every winter: the hunger brings a shield. | Your attacks heal you for 32% of their damage for 3 turns, but you take 10% more. Give yourself a shield of 70% Vitality for 2 turns. Does not end the turn. (6 Spirit, 6 turn cooldown) |
| Eagle | Tear Free | He comes down so hard that the next one is hit as well. | Deal 80% Strength damage. Every Bleed and Poison on it does all its remaining damage at once, times 1.7. Deal 70% Strength damage to another enemy, or 30% more to this one if it is alone. (8 Spirit, 3 turn cooldown, 1 Impact) |
| Falcon | Raking Pass | Three passes in one breath, and each one that lands leaves its own cut. | Deal 28% Strength damage 3 times. Bleed for 13% Strength a turn over 3 turns (stacks 3 times, one stack for each hit that lands). (5 Spirit, 1 turn cooldown, 1 Impact) |

**Stone**

| Animal | Ability | What is different | Rank 1 in its hands |
| --- | --- | --- | --- |
| Bear | Thick Hide | What nobody manages to break, he sleeps on: the shield that is left heals you. | Give yourself or your ally a shield of 130% Vitality for 2 turns. 50% of what is left of it then becomes Health. Throw 15% of each blow back for 2 turns. Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact. (5 Spirit, 3 turn cooldown) |
| Moose | Rolling Shoulder | A shoulder like a falling tree: it breaks a wind-up. | Deal 110% Strength damage, plus 70% of the shield you are holding, which is spent. +3 Impact against an enemy winding up. (5 Spirit, 2 turn cooldown, 2 Impact) |
| Boar | Bristled Hide | Less shield, more bristle. Hitting him is a mistake. | Give yourself or your ally a shield of 120% Vitality for 2 turns. Throw 45% of each blow back for 2 turns. Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact. (5 Spirit, 3 turn cooldown) |
| Wolf | Pack Call | Nobody in a pack is called for nothing: your companion strikes at once. | A fallen ally stands back up at 25% Health. Clear every negative effect. Heal your ally for 180% Instinct. Give your ally a shield of 80% Vitality for 2 turns. Your companion then strikes the Marked or most wounded enemy for 130% of its Strength. (8 Spirit, 3 turn cooldown) |
| Elk | Rally Cry | A leader is heard the first time: the call does not end your turn. | A fallen ally stands back up at 25% Health. Clear every negative effect. Heal your ally for 180% Instinct. Give your ally a shield of 80% Vitality for 2 turns. Does not end the turn. (8 Spirit, 4 turn cooldown) |
| Platypus | Riverbank Rest | He takes the harm out of you and puts it into the first enemy. | Clear every negative effect and put it on the first enemy. Heal yourself or your ally for 200% Instinct. (6 Spirit, 3 turn cooldown) |
| Mountain Lion | Low Crouch | He is not there for the hit: the next one misses. | Give yourself or your ally a shield of 130% Vitality for 2 turns. Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact. Blur: the next single hit misses. (5 Spirit, 3 turn cooldown) |
| Bobcat | Quick Grooming | A quick lick between blows: it heals less, but the turn goes on. | Clear Poison and Bleed. Heal yourself or your ally for 120% Instinct. Does not end the turn. (6 Spirit, 4 turn cooldown) |
| Buffalo | Graze and Recover | He eats past full: healing he has no room for becomes a shield. | Clear Poison and Bleed. Heal yourself or your ally for 200% Instinct. What a full Health bar cannot take is added to the shield for 2 turns. (6 Spirit, 3 turn cooldown) |
| Eagle | Wing Shield | His wings are wide enough for both of you. | Give all allies a shield of 90% Vitality for 2 turns. Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact. (7 Spirit, 3 turn cooldown) |
| Falcon | Wind Rest | He never really lands. The rest gives breath back as well. | Clear Poison and Bleed. Heal yourself or your ally for 200% Instinct. Restore 8 Spirit to whoever is healed. (6 Spirit, 3 turn cooldown) |

**Wind**

| Animal | Ability | What is different | Rank 1 in its hands |
| --- | --- | --- | --- |
| Bear | Leg-Breaker | Hit a leg that is already slow, and it breaks. | Deal 80% Strength damage. +3 Impact if the target was already Slowed. +3 Impact against an enemy winding up. Slow: 30% less Speed and no dodging for 3 turns. (6 Spirit, 2 turn cooldown, 1 Impact) |
| Moose | Long Exhale | Nothing moves him while he breathes: it brings a shield. | Restore 10 Spirit. Give yourself a shield of 60% Vitality for 2 turns, on top of the one already up. Does not end the turn. (0 Spirit, 5 turn cooldown) |
| Boar | Ankle Bite | The worse he is hurt, the harder he goes in low. | Deal 95% Strength damage, plus up to 90% more the lower your Health. +3 Impact against an enemy winding up. Slow: 30% less Speed and no dodging for 2 turns. (6 Spirit, 3 turn cooldown, 1 Impact) |
| Wolf | Sudden Dash | Running with the pack fills the Bond far faster. | +40% Speed for 3 turns. Blur: the next single hit misses. +15 Bond. Does not end the turn. (4 Spirit, 4 turn cooldown) |
| Elk | Clear the Field | His breath stays with a friend and goes on healing. | On an enemy: Strip its shield and buffs. Deal 100% Strength damage. On a friend: Clear every negative effect. Heal them for 120% Instinct. Regain 60% Instinct a turn for 3 turns. (5 Spirit, 2 turn cooldown, 2 Impact) |
| Platypus | Sapping Strike | The more venom is in the leg, the harder the blow lands. | Deal 80% Strength damage, +28% per stack of Poison. +3 Impact against an enemy winding up. Slow: 30% less Speed and no dodging for 2 turns. (6 Spirit, 3 turn cooldown, 1 Impact) |
| Mountain Lion | Peel the Hide | He pounces hardest on what cannot run from him. | On an enemy: Strip its shield and buffs. Deal 100% Strength damage, +50% if the target is Slowed. On a friend: Clear every negative effect. Heal them for 120% Instinct. (5 Spirit, 2 turn cooldown, 2 Impact) |
| Bobcat | Ankle Rake | Two cuts before it feels the first, and both keep bleeding. | Deal 42% Strength damage 2 times. +3 Impact against an enemy winding up. Slow: 30% less Speed and no dodging for 2 turns. Bleed for 16% Strength a turn over 3 turns (stacks 3 times). (6 Spirit, 3 turn cooldown, 1 Impact) |
| Buffalo | Hoof Stomp | The ground shakes under all of them, and every wind-up with it. | Deal 50% Strength damage to every enemy (90% if only one is left). +3 Impact against an enemy winding up. Slow: 30% less Speed and no dodging for 2 turns. (8 Spirit, 3 turn cooldown, 1 Impact) |
| Eagle | Scattering Gale | What the wind strips bare, he can see: it marks the enemy. | On an enemy: Strip its shield and buffs. Deal 100% Strength damage. Mark: the target takes 20% more damage for 2 turns. On a friend: Clear every negative effect. Heal them for 120% Instinct. (5 Spirit, 2 turn cooldown, 2 Impact) |
| Falcon | Tailwind | The wind does the waiting for him: everything else is ready sooner. | +40% Speed for 3 turns. Blur: the next single hit misses. +6 Bond. Your other abilities are ready 1 turn sooner. Does not end the turn. (4 Spirit, 4 turn cooldown) |

## Names per animal

**Hunt**

| Animal | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Bear | Bone-Deep Swipe | Scent of Prey | Bear's Roar | Crushing Blow |
| Moose | Trampling Kick | Lowered Stare | Bull Bugle | Full Charge |
| Boar | Savage Bite | Red Stare | Charging Snort | Gutting Tusk |
| Wolf | Wearing Rake | Single It Out | Howling Call | Killing Bite |
| Elk | Staggering Blow | Leader's Eye | Bugling Cry | Full Antler Drive |
| Platypus | Numbing Jab | Read the Current | Alert Chirp | Barbed Strike |
| Mountain Lion | Tendon Strike | Patient Eyes | Predator's Snarl | Killing Blow |
| Bobcat | Crippling Rake | Picked You | Warning Hiss | Precise Strike |
| Buffalo | Bone-Jarring Hit | Lowered Horns | Stampede Bellow | Full Horn Drive |
| Eagle | Talon Rend | Eye From Above | Piercing Screech | Diving Strike |
| Falcon | Slashing Pass | Locked On | Sky Shriek | Full Speed Strike |

**Wound**

| Animal | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Bear | Raking Claw | Grave-Dirt Claws | Winter Hunger | Tear It Wide |
| Moose | Wide Rack | Bog Water | Rut Fury | Snap the Branch |
| Boar | Tusk Drag | Mud in the Wound | Blood Up | Rip It Open |
| Wolf | Rending Bite | Bad Blood | First Taste | Pull It Down |
| Elk | Raking Antler | Frostbitten Cut | Autumn Fury | Break the Line |
| Platypus | Raking Spur | Slow Venom | Cold Hunger | Twist the Spur |
| Mountain Lion | Four Points | Old Wound | Taste of the Hunt | The Long Cut |
| Bobcat | Red Lines | Dirty Claws | Night Hunger | Every Line at Once |
| Buffalo | Raking Horn | Trampled Dirt | Red Dust | Gore Wide |
| Eagle | Raking Talon | Rusted Talon | Blood on the Wind | Tear Free |
| Falcon | Raking Pass | Ragged Cut | Chase Hunger | Pull the Thread |

**Stone**

| Animal | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Bear | Thick Hide | Den Recovery | Falling Timber | Den Call |
| Moose | Broadside Stance | Forest Graze | Rolling Shoulder | Herd Bugle |
| Boar | Bristled Hide | Root and Forage | Bristle Rush | Root Share |
| Wolf | Bristle Guard | Lick Wounds | Shoulder Check | Pack Call |
| Elk | Herd Stance | Meadow Graze | Crown Slam | Rally Cry |
| Platypus | Webbed Guard | Riverbank Rest | Tail Slam | Shared Current |
| Mountain Lion | Low Crouch | Shake It Off | Ledge Drop | Silent Signal |
| Bobcat | Coiled Stance | Quick Grooming | Spring Back | Quiet Support |
| Buffalo | Bulwark Stance | Graze and Recover | Weight of the Herd | Bellow of Aid |
| Eagle | Wing Shield | Preen and Mend | Wingbeat Slam | Sky Call |
| Falcon | Feather Ward | Wind Rest | Air Brake | Updraft Call |

**Wind**

| Animal | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Bear | Sudden Lunge | Leg-Breaker | Steady Breath | Strip the Bark |
| Moose | Sudden Charge | Leg Sweep | Long Exhale | Shed the Velvet |
| Boar | Sudden Rush | Ankle Bite | Snorting Breath | Root It Out |
| Wolf | Sudden Dash | Trip the Stride | Steadying Breath | Shake the Scruff |
| Elk | Sudden Stride | Buckling Kick | Measured Breath | Clear the Field |
| Platypus | Sudden Dart | Sapping Strike | Slow Breath | Rinse Clean |
| Mountain Lion | Sudden Burst | Hock Strike | Even Breath | Peel the Hide |
| Bobcat | Sudden Spring | Ankle Rake | Quick Breath | Shred |
| Buffalo | Sudden Push | Hoof Stomp | Deep Breath | Break the Fence |
| Eagle | Sudden Rise | Talon Snare | Wingbeat Rest | Scattering Gale |
| Falcon | Tailwind | Wing Clip | Snap Breath | Crosswind |

## Basic attack and signature
| Animal | Basic attack | Signature | What rank 1 does | Playstyle |
| --- | --- | --- | --- | --- |
| Bear | Bear Slash | Hibernator's Resolve | For 2 turns every enemy turns on you. Take 30% less damage and throw 25% of it back. | Tank, sustain |
| Moose | Antler Jab | Antler Charge | Deal 140% Strength damage, then 70% to another enemy behind. Hits like a falling tree: 4 Impact. | Bruiser, control |
| Boar | Tusk Stab | Reckless Rampage | Deal 130% Strength damage, plus up to 140% more the lower your Health. Heal 30% Strength. | Reckless attacker |
| Wolf | Fang Rake | Pack Instinct | Deal 125% Strength damage, +30% for each negative effect or stack on the target (up to 5). Staggered counts. Your companion then strikes the Marked or most wounded enemy for 70% of its Strength. | Debuff synergy |
| Elk | Antler Gore | Herd's Blessing | Mahery and the companion gain +25% Strength and Speed for 3 turns, and +10 Bond. Alone: +25% Instinct and a 200% Vitality shield. | Support |
| Platypus | Bill Strike | Venom Spur | Deal 70% Strength damage, +21% per stack of Poison already there. Poison for 60% Instinct a turn over 4 turns (stacks 3 times), and Slow by 30% for 2 turns. | Control, poison |
| Mountain Lion | Claw Swipe | Ambush Pounce | Deal 150% Strength damage. +75% in round 1; +105% against targets under 35% Health. | Burst |
| Bobcat | Rake Claw | Shadow Stalk | Deal 90% Strength damage, always critical, and Bleed for 20% Strength a turn over 3 turns. Blur: the next single hit misses. | Crit, bleed |
| Buffalo | Horn Strike | Unstoppable Stampede | Deal 85% Strength damage to every enemy, 2 Impact each. Clear your negative effects and heal 70% Instinct. | Tank, AOE |
| Eagle | Eagle Claw | Skyfall Dive | Leap out of reach. Next turn, before you act: 220% Strength damage that ignores 50% of shields, with 4 Impact. | Delayed burst |
| Falcon | Talon Strike | Wind Sprint | Every other ability is ready again, and you keep your turn, with +20% Speed and +10% Strength for 2 turns. | Tempo |

## The companion
The player never picks the companion's abilities. Every companion has the same seven, under its own names, and learns them as Mahery levels. All but the one that stands in front of Mahery get stronger at levels 8 and 14. Left alone it chooses for itself, leaning towards what it is good at. When the player plays as the animal, the seven are on the bar.

Each animal has four talents from 1 to 5 that always add up to 12, so none is simply better. They show on the bond screen and on the companion's own page.

| Animal | Role | Attack | Healing | Buffs | Debuffs |
| --- | --- | --- | --- | --- | --- |
| Bear | Protector | 3 | 2 | 5 | 2 |
| Moose | Protector | 2 | 2 | 4 | 4 |
| Boar | Attacker | 5 | 2 | 2 | 3 |
| Wolf | Tracker | 3 | 3 | 2 | 4 |
| Elk | Healer | 2 | 5 | 4 | 1 |
| Platypus | Healer | 2 | 4 | 2 | 4 |
| Mountain Lion | Attacker | 5 | 2 | 1 | 4 |
| Bobcat | Tracker | 3 | 2 | 2 | 5 |
| Buffalo | Protector | 2 | 3 | 5 | 2 |
| Eagle | Attacker | 4 | 2 | 3 | 3 |
| Falcon | Attacker | 4 | 3 | 4 | 1 |

| Animal | Attack (level 1) | Attack (level 3) | Debuffs (level 2) | Healing (level 1) | Buffs (level 5) | Signature (level 7) | Buffs (level 1) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bear | Paw Swat | Jaw Clamp | Hobbling Bite | Den Nuzzle | Bear's Bellow | Guardian's Embrace | Body Block |
| Moose | Antler Nudge | Hoof Strike | Leg Check | Muzzle Press | Herd Bellow | Herd's Wall | Stand Between |
| Boar | Snout Shove | Tusk Gore | Ankle Gore | Rough Nudge | Dirt Kick | No Way Back | Body in the Way |
| Wolf | Fang Nip | Throat Hold | Heel Snap | Pack Nuzzle | Short Bark | The Pack Is Two | Between You and It |
| Elk | Crown Tap | Antler Drive | Foreleg Strike | Herd Nuzzle | Lead the Way | Herd of Two | Herd Shield |
| Platypus | Bill Nudge | Heel Spur | Numb the Legs | Bill Press | Morning Chirp | Underestimated | Slippery Cover |
| Mountain Lion | Claw Tap | Neck Bite | Low Cut | Silent Check | Slow Blink | The Wait Is Over | Between the Lines |
| Bobcat | Quick Rake | Neat Bite | Tangle Underfoot | Grudging Nuzzle | Impatient Hiss | Nowhere to Hide | Reluctant Cover |
| Buffalo | Horn Nudge | Head Down | Shake the Ground | Heavy Nuzzle | Low Rumble | Immovable | Bulwark |
| Eagle | Talon Tap | Hooked Beak | Pinning Grip | Wing Brush | Cry From Above | Out of the Sun | Wing Cover |
| Falcon | Quick Jab | Folded Dive | Buzz the Eyes | Fast Check | Come On, Come On | Never Stops | Feather Screen |

The signature follows the role: **Attacker**: Deal 210% Strength damage, +84% under 35% Health, ignoring 50% of shields. **Healer**: Clear every negative effect. Heal all allies for 180% Instinct. Regain 54% Instinct a turn for 3 turns. **Protector**: Give all allies a shield of 168% Vitality for 2 turns. Throw 24% of each blow back for 2 turns. Brace: until the next turn, a heavy attack does 30% less and jars the attacker for 3 Impact. **Tracker**: Deal 120% Strength damage. Mark: the target takes 22% more damage for 2 turns. Bleed for 26% Strength a turn over 3 turns (stacks 3 times). (Numbers move with the talents.)

## Balance
The tests play thousands of fights. A careful player usually wins, one who presses at random usually loses to a boss, basic attacks alone never beat one, and each of the four paths can beat every boss.
