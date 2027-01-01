# ROUND 4 — SKYHEARTH

The direction for round four, by the creative director. Where it disagrees with an older document, this one wins. Detailed tables live in `docs/round4/*.md`; this file is why and what. Where a number, a name or an order there differs from this page, the table wins (it was written later and attacked by two critics); `contracts.md` says who owns which file.

## 0. What the player asked for
> "Better control over using the attacks. More sense of progression in the tower defence, with upgrades and such. More characters to unlock, more interesting abilities, easier to see when flying units are on the way, many more kinds of towers, and I am not sure about the design direction, a display cabinet with buttons and the like: I had imagined something completely different from flat irons as towers. Make drastic changes and add a lot of new things."

And then, asked how far to go: **anime fantasy**: "Floating islands in the sky. Crystal spires, mage towers, ballistas, dragon nests and rune stones. The enemies become slimes, goblins, golems and wyverns." And: **replace everything**: new towers, enemies, names, menus and frame. The twelve landscapes stay, but are set free from the cabinet and refreshed.

Measure every decision against those sentences.

## 1. The world
The game is called **Skyhearth**. (The repository, the storage keys and the room prefix keep their old names: renaming them would lose saves.)

The land broke into islands long ago and did not fall, because on each island burns a **Hearth**: a splinter of a star in a stone cradle. As long as it burns, the island floats. The monsters under the clouds are cold and hungry, and they smell the fire. If a Hearth goes out, its island sinks into the cloud sea.

- What you guard: **the Hearth** (no: **Stjerneilden**). Today's Lamp, same rules, new body: a crystal star burning above a carved cradle, blue-white at full health, ember red when it is failing. When it is lost, the island *sinks*: the clouds rise round it. When it is won, light runs out through the ground and up into the sky.
- Who guards it: **the Wardens** (no: **Vokterne**). People of full size in a real landscape, not figures on a table. The scale is a landscape of houses and trees.
- The two games: **Guard the Hearth / Vokt Stjerneilden** (tower defence) and **Night Horde / Nattehorden** (survivors).
- Coins stay coins: gold. New lasting currency: **stardust / stjernestøv**.
- Tone: an adventure told by someone with a light hand. Warm, brave, a little funny. Short sentences. No museum, no moths, no thimbles, no needles-and-buttons, no "specimen". No exclamation marks in running text; battle cries on screen are allowed them. Norwegian bokmål and English are both originals, not translations of each other.

Look: what is already anime stays: cel light, coloured ink lines, painted skies, the ink-and-paper menus with slanted plates and halftone. What changes is *what is drawn*: crystal, carved stone, banners, runes, gold trim, glowing glass, dragons. Silhouette first: each tower, monster and hero is known at a glance from play distance by its outline and one colour. **Towers are architecture with a soul, never an object from a drawer.** Every tower gets visibly grander by level: bigger, more gold, more light, something that floats.

## 2. Rules for renaming
Ids are invisible and stay (`watch`, `thimble`, `moth`, `linnea`, `lamp`…), because saves, network, tests and balance hang on them. Everything a person can see or hear changes. New things get ids that fit the new world. The word *pest* becomes **monster** in all text.

## 3. Control: you are the one who fights
Default on mouse and keyboard:

| | |
|---|---|
| WASD | walk |
| mouse | aim. The hero faces the pointer |
| **left button, hold** | attack toward the pointer |
| **right button** | first ability (short cooldown) |
| **Q**, **E** | second and third ability |
| **R** | the great ability, charged by fighting |
| Space | dash |
| **F** | build, pour coins, use a mechanism (was E) |
| middle button drag, Z/C, wheel | camera |

- **Automatic attack is a setting** and a key (**V**) that turns it on and off at once; on: the hero shoots by itself as today, and aims where you point whenever you hold the button. First-time players start with manual attack and light **aim assist**: a shot that passes close to a monster bends to it; a shot near a flyer hits the flyer. Nobody should miss because of height.
- **Abilities show where they land.** Hold the key: the ground shows the exact shape (circle, line, cone, path of a leap), the reach, and which monsters are inside. Release: cast. Cancel with the right button (left button when the ability *is* the right button), Esc, or dash. A setting makes all casts immediate on key down. What you saw is what you get: the preview and the simulation use the same function.
- **Gamepad:** left stick walks, right stick aims and, pushed fully, attacks; RT attacks, LT/LB/RB first to third ability, Y great ability, B dash, A build. Camera on the d-pad.
- **Touch:** left half walks; attack is a stick on the right (drag to aim, hold to fire); each ability tile is dragged to aim and released to cast, dragged back to cancel. Auto-attack is on by default on touch.
- The same controls in both games. In Night Horde weapons still fire by themselves (that is the genre), but the hero's own weapon follows the pointer while the button is held, and the hero brings **one** ability beside the great one.
- Feedback for control: a small hit-stop on your own screen only for heavy hits, recoil in the figure, a clear sound when something comes off cooldown, a *buffered* cast if you press a little early.

## 4. Elements and reactions
Attacks may carry an element: **Fire, Frost, Storm, Wild** (no: ild, frost, torden, villskap). Stone and Light have no mark. A hit with an element leaves its **mark** on a monster for a few seconds. A *different* element on a marked monster makes a **reaction**, uses up the mark, and that monster cannot react again for a moment.

| | reaction | what happens |
|---|---|---|
| fire + frost | **Steam burst / Dampsmell** | one big hit on that monster |
| fire + storm | **Blast / Smell** | explodes: damage to everyone near |
| fire + wild | **Wildfire / Løpeild** | the burning jumps to neighbours |
| frost + storm | **Shatter / Splintring** | short stun, armour broken for a while |
| frost + wild | **Ice roots / Isrøtter** | held fast |
| storm + wild | **Spark seeds / Gnistfrø** | seeds fly to the next monsters and hit them |

This is the reason to mix towers, to choose a team, and to aim: a hero with frost makes the whole line of fire towers better. Bosses react too, but are never held. Monsters may be **weak** to one element and **tough** against one; the wave card says so. Keep it readable: one small mark above the monster, one word when it reacts, a counter in the report. Reactions should be worth about 10–20 % of a good team's damage, not half of it.

## 5. Towers: twenty-four
Ten old mechanics in new bodies, fourteen new. Each has three levels, then one of two branches, then **Awakening** (level 5): a great, expensive last step; each player may have **one** awakened tower standing, and it does something spectacular by itself every so often. That is the big moment of a late wave.

You bring a **hand of eight** tower kinds (the details, and when it is nine: `round4/towers.md` 3) to an island, chosen before the start (a good hand is suggested, and it is remembered). In a team everyone has their own hand, so four friends together can cover everything. The daily island has a fixed hand.

Old ids and their new bodies:
`watch` Ballista · `thimble` Stone-thrower · `pins` Bramble Wall (road) · `globe` Frost Spire · `lens` Sun Obelisk · `leyden` Thunder Spire · `lavender` Witch's Cauldron · `toybox` Knights' Hall · `musicbox` Bell Shrine · `moneybox` Gnome Mine.

New, to be detailed (names may improve, roles may not blur into each other): a **Falcon Loft** (cheap, early, hunts only flyers) · a **Dragon Roost** (a small dragon flies over the road and breathes) · a **Flame Gate/Brazier** (short, broad cone of fire) · a **Wind Shrine** (pushes back, brings flyers down) · a **Titan's Fist** (shakes the ground around it) · **Rune Stones** (lays runes on the road that wait and go off) · an **Orrery** (orbs circle it and hit what passes) · a **Moonwell** (mends the Hearth, walls and soldiers, and quickens heroes' abilities) · a **Soul Lantern** (gathers from what falls near it and pays it back) · a **Portal Arch** (road; sends monsters back a stretch) · a **Pixie Tree** (many small homing lights) · a **Ley Pylon** (gives its neighbours reach and an element) · a **Hex Totem** (curses the strongest, turns the small into toads) · a **Star Mortar** (fireworks: wide bursts in the air).

Every tower says in the menu whether it reaches the **air**, the **ground** or both.

## 6. Heroes: ten
The six of today keep their weapons and souls, and lose what was toy: no teacups, matchboxes, pincushions or paper maps. Linnea the elf archer, Saga with the gold-mended blade, Rune the ink mage, Tinn captain of the sky guard with a crossbow, Flint the fire spirit, Naal who sews with threads of light. Four new ones with a way of fighting nobody else has, and that *uses* the aim: a **thunder smith** who throws a hammer that comes back; a **dragon tamer** with a young dragon at her shoulder; a **spear rider with a wolf**, who leaps at flyers; a **shadow** who steps through the dark and leaves copies. Nordic names, short. Unlocked in different ways: stars, feats, and stardust; the next one always visible with what remains.

Everybody has **four abilities** (right button, Q, E, R) besides the basic attack and the dash. An ability must change the situation, not only add damage: pull, wall, launch, mark, place, swap, catch, redirect, ground. Two heroes must not have the same verb in the same slot.

## 7. Growing during a run
1. **The hero levels up** (1 → 12), from everything that falls, shared by the whole team, so nobody has to steal kills. Each level gives a point. Put it in one of the four abilities with a tap on the **+** above it, or a key, without stopping the game. At rank 3 an ability takes one of **two forms** (the evolution charms of today move here, and the new abilities get their own).
2. **Blessings** (no: velsignelser): the draft of three cards after waves and from chests, as today, now freed from ability evolutions: bigger, more surprising cards, in the world's words.
3. **Towers**: levels, branch, Awakening.
4. **The Hearth** itself, as the Lamp today.
Mini-bosses and bosses drop a **chest**.

## 8. Growing between runs
Every run gives something, also a lost one, also an old island played again.
1. **Stars** (three per island and difficulty, as today) light the **Constellations**: a real star map you fill in, in place of the workbench. Nodes that *change the rules* sit at the end of each figure. Free to rearrange, as today.
2. **Stardust** from every run, from achievements and daily islands, spent in the **Armoury**: you choose which tower to learn next, and each tower can be **mastered** in five steps (a small bonus, a choice, a look, the awakening…).
3. **Hero mastery** 1 → 20: experience for the hero you played. Gives talents (choices, not piles of percent), outfits in new colours, a title.
Each layer has its own job. No layer is only +%. Nobody who has played before loses anything: what they have opened stays open, their stars are theirs to place again, and islands already cleared give stardust at once.

## 9. Monsters
All nineteen get new bodies and names while their behaviour stays (slimes, goblins, a rolling armadillo-stone, a shielded one, a burrower, a thief, a spitter, a healer-shaman, a charging brute, a splitting slime…), and the four bosses become giants worth a screenshot. **Six or seven new kinds**, among them at least three that fly, since flying is to matter: a flock, a balloon that lets goblins down, an armoured wyvern… and at least one new boss. They grow out of the same few families, so that a wave looks like a people on the march, not a zoo.

## 10. You always know when something comes flying
- The wave card shows flyers first, with a wing mark, in their own colour band, and says from which side.
- When flyers are in the next wave, their **route is drawn in the sky**: a soft ribbon of light from their gate to the Hearth, already in the building phase, and again when they come.
- **A horn** of its own and a banner when the first are about to enter; an edge arrow with a wing that stays until you have them on screen.
- Every flyer has a clear round **shadow and a thin line down to it**, so you see where it is. Things on the ground and things in the air cannot be mistaken.
- If nobody can hit air and flyers are coming, the game says so, once, in the building phase, and points to towers that can.
- None of it depends on colour alone.

## 11. Islands
The wooden plinth, the brass plate, the desk, the window, the curtains and the books disappear. Each landscape becomes an **island in an open sky**: a hanging root of rock under it, tapering, with roots, crystals, strata in its own colours and dripping light; water that reaches the edge *falls* off it into mist; small stones and islets float beside it; under everything a **sea of clouds**, and in the distance other islands, among them the ones you have already saved, with their Hearth burning. The sky is part of each island's mood and time of day.
Roads, plots and sizes stay as they are, so the balance holds. What belonged to the cabinet inside a landscape (paper horizon, folding-screen mountain, brass rods, the aquarium's frame, the conservator's desk) is replaced by real things. The aquarium becomes a reef in a **dome of water in the sky**; the workshop becomes the last fortress: the place where stars were forged.
Each island gets a handful of new fantasy things that fit it: crystals, rune stones, banners, a shrine, lanterns, a dragon's skeleton.

## 12. Menus
Keep the system (ink, paper, slanted plates, big type), change the objects. The title screen shows the sky and the islands. **The world map** replaces the three shelves: islands floating in depth, a path of light between them, the next one waking when you have earned it. Hero page with abilities shown moving. New pages: Constellations, Armoury, hand of eight. The book of monsters is a **bestiary**. The loading page lights the islands one by one.

## 13. Night Horde
Same world, same monsters, same controls. Its weapons, keepsakes, desk and sewing box get names and shapes from this world, and the four new heroes bring four new weapons. Its own progression stays as it is, under new names. Known faults to fix while there: Saga too strong, Flint too weak, teams of four win too often.

## 14. Hard, but fair
Targets for the bots on Ordentlig/Proper, with a hand, growth and aim: a good player alone 60–70 %, a middling one 25–35 %; teams of two to four: good 55–70 %, middling 25–35 %. Calm: 85–95 / 60–70. Full invasion: 30–40 / 5–10. A fresh save must be able to win the first three islands. A full save must be able to lose the last three. Growth between runs should lift the win rate by 10–15 points from nothing to everything, not more; most of what it gives is *choice*.

## 15. What must not break
Sixty frames on an ordinary PC and the budgets in `STYLE.md`. Nothing loads after the loading screen. Online co-op, late join, change of host. Saves. Both languages. Sound without crackle. Reduced motion and fewer flashes. The stand-alone build.
