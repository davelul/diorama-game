# Gameplay: rules, numbers, layout guidance

Code is the source of truth: numbers and words in `src/content/*`, behaviour in `src/sim/*`. This page explains how it hangs together, for UI and level authors. What every upgrade is for and what it is worth: `docs/UPGRADES.md`. The sim runs at 30 Hz, is pure and deterministic (same setup + inputs → same evening).

**The one idea:** the Lamp is the only thing that can be lost. Heroes cannot be hurt, pushed or slowed; pests want the Lamp, your coins, or a tower.

## 1. A run

| Phase | What happens |
|---|---|
| `build` | 20 s before wave 1, 25 s before later ones (Calm 30, Infestation 22). `nextWave` holds the preview, `gates[]` what comes out where. `buildT` counts down; it stands still while a draft is open. All heroes `ready` → the wave starts now and pays `earlyBonus(state)` (1.1 coins per second saved). |
| `wave` | Pests come out of the gates over 13–34 s. The wave ends when none are left, or when it is called off early (`canCall`, below). Clear bonus 14 + 2.5 × wave, +10 if the Lamp was not touched. |
| draft | After wave 1, then after waves 3, 6, 9 …, plus one for every felled mini-boss. One of three charms each. First redraw 20 coins, then 40, 60 … No clock when you are alone; 45 s in company. Shown while `state.draft` is set; phase stays `build`. |
| `victory` / `defeat` | After the last wave / when the Lamp goes out. |

- **Stars**: 1 won · 2 Lamp ≥ 60 % · 3 Lamp whole at the end (mending it back counts).
- **A lost evening leaves something**: a campaign run that cleared 60 % of the waves on a diorama not yet won brings the next tower out early and lends the workbench one star (`FAR`, `benchStars` in `content/progress.ts`), until the diorama is won. The report also says what broke through and what could answer it (`content/advise.ts`): the tower just unlocked, one never built, a good plot left empty, coins left in the purse.
- **Endless**: the roster laps, health grows 13 % per wave after the last regular one, bosses come back in greater numbers. The night breathes between about 0.61 and 0.89 and never ends.
- **Daily**: diorama, two mutators and a seed from the date (`dailySpecimen`).
- **Co-op**: more to do rather than tougher shells (`company()` in `content/rules.ts`). One shared purse, +25 % clear bonus per extra hero.

  | Figures | Pests | Health of each | Bosses | Pay per pest | |
  |---|---|---|---|---|---|
  | 1 | 1 × | 1 × | 1 × | 100 % |  |
  | 2 | 1.5 × | 1.95 × | 1.9 × | 100 % |  |
  | 3 | 2.5 × | 2.82 × | 3.2 × | 81 % | two gates at once, 1 thief |
  | 4 | 3.5 × | 4 × | 4.5 × | 72 % | two gates at once, 3 thieves |

  From three on, half of every larger group comes through the next gate at the same moment, and thieves come along from the third wave (from the aurora on, where the cabinet introduces them). On a diorama with a single road, the cove, no second gate can open: pests there have 1.18 × the health of the table instead.
- **A full board**: with 150 pests in play the gates wait until there is room. Drawing and network are made for 200, and some pests split or breed.
- **No waiting for the last one**: when everything is out of the gates and only a few are left, those nobody is hitting hurry (`EF.HURRY`, up to 2.6 ×); the last two hurry under fire as well (1.6 ×). `ready` calls the next wave on top of them, with its full bonus, and from that moment `nextWave` shows that wave. A mini-boss that walks slowly (the stag) opens its wave, and half of its company comes after it.

### Gates
Pests are born behind the opening at `gate.s` (3 u along the road unless the level says otherwise) and are `EF.INSIDE` until their body has passed it: not to be seen, aimed at, or harmed. For the next 4 u they are `EF.FRESH`: in plain sight, but bows and towers hold their fire. Bosses wait in the dark for the `entrance`, step out, take a bow (`act: 'roar'`) and walk on. The `spawn` event comes when a pest steps out. A `gate` event announces what is coming at the start of a wave and after every longer pause.

**Brisk** (`gate.brisk = { to, mul }`): pests walk `mul` times their pace up to arc length `to`, easing off over the last 6 u; bosses do not. For a road whose first bends would otherwise decide everything. The cove uses it (44 u, 1.75 ×): pests fall at 34 % (competent) and 42 % (mediocre) of the road there instead of 30 %, and the low road and its tide have something to do.

### Coming late
Whoever joins during a run (or comes back) gets the picks the others have had, all but one: one more draft in every calm until they have caught up. It is an ordinary `state.draft`; for everybody else `options[slot]` is empty and `picked[slot]` is `''`. It follows from the number of rounds and of charms held, so a change of host does not lose it.

### Time of day
`state.day` moves with wave progress and never jumps: 0 morning · 0.25 noon · 0.45 golden hour · 0.55 dusk · 0.7+ night · 0.89 deepest, at the boss · then dawn, reaching 1 about six seconds after victory. Nightcap works from 0.52. Burning Glasses follow `daylight(day)`, except in the light of an improved Lamp.

## 2. The Lamp
Health 100. Pests that get there *stay and chew* every 1.5 s until felled (bosses have manners of their own, below), so a leak is an emergency, not a fait accompli.

**No defeat out of the blue.** A Lamp with more than 60 % of its health when a wave begins, and no boss in that wave, does not go out in it (`lamp.holds`, `EMBER` in `content/lamp.ts`): it comes down to an ember of one health and says so (event `ember`). From then on whatever bites the glowing glass burns up on it, and pays nothing. When the wave is over the Lamp is back at a quarter of its health; the next wave keeps no such promise. Not in Endless.

**Bosses do not chew.** One that reaches the Lamp gapes for 2.4 seconds (act `roar`, a `tell` on the floor, event `jaws`), takes one bite, is dazzled and walks 18 units back along the road, past the towers, before it tries again (`JAWS`). A bite is 30 % of the Lamp's full health, never more than a third, less on Calm and when several bosses came: three or four visits, and time between them. Stunned or frozen, it waits with its mouth open. Two waves before a boss a card says who is coming and what to have ready (`BOSS_TIP`, `bossIn` in `content/advise.ts`).

Three steps, paid in coins, bought by standing at the Lamp (`hero.nearLamp`; pour, or `{t:'lamp'}`), `content/lamp.ts`:

| Step | Price | Health | Light | It also |
|---|---|---|---|---|
| Trimmed Wick | 130 | +10 | 7 u, slows by 25 % | – |
| Reflector | 230 | +15 | 8.5 u, slows by 30 % | burns 4 a second (grows with pest health) |
| Great Lens | 370 | +25 | 10 u, slows by 35 % | burns 8 a second (grows with pest health); blazes up once when the Lamp goes out |

- **Oil**: while the Lamp is hurt, fine specimens, bosses and now and then an ordinary pest drop a little oil. It mends the Lamp by 2 (4, 10) if a hero fetches it within 25 s.

## 3. Money
Half of a bounty is banked when the pest falls. The other half drops as coins and flies to a hero within 3.2 u; when the wave ends the rest comes by itself. Meanwhile earwigs collect as well: what one carries off falls again if it is felled before it reaches a gate, and is gone if not. Coins never land where a hero cannot walk.

**Pouring.** Stand within 2.7 u of a plot (`hero.nearPlot`), hold *pour*: 75 % of the price per second, at least 45 coins/s, more hands pour faster. `state.plots[i]` = `{ want, branch, up, poured, cost }`; partial payments stay in the plot. `want` is chosen with the `select` command; at level 3 a branch must be chosen first. One press finishes one thing: let go and press again for the next. `build`, `upgrade` and `sell` are instant commands for the same.

**Selling** pays 75 %. A new tower at level 1 goes back for its full price during its first 12 s.

A Proper run pays roughly 2000–2600 coins. That is seven or eight towers with two to four fully improved, or fewer and a better Lamp.

**More of the same costs more.** Every tower that stands adds 30 % to the price of the next one of its kind, and every specialist (level 4) 45 % to the price of another one just like it (`SAME` in `content/towers.ts`). Barricades keep their price. A board of many kinds is cheaper than a row of one, which is what new towers are for.

## 4. Heroes
Weapons aim and strike by themselves at the nearest pest, preferring ones at the Lamp, on a tower, or running off with coins; `focus` overrides. Standing still for 0.4 s gives **steady aim** (35 % faster; not for Saga). Weapon damage grows 5.5 % per wave. A hero within 3.2 u of a jammed tower shakes it free three times as fast, and a hornet that sits on a tower gives up after two seconds instead of eight.

| Hero | Stars | Reach | Weapon | Q | R |
|---|---|---|---|---|---|
| Linnea | 0 | 11 | longbow: quick arrows, telling hits | Arrow Rain · *Cloudburst / Following Rain* | The Wild Hunt · *The Whole Herd / Rime Riders* |
| Saga | 0 | 3.4 | sword: sweeps everything before her, left, right, and a third stroke that stuns and pushes | Gold Seam · *Gold Wire / Good as New* | Shards · *The Whole Service / Stronger at the Joins* |
| Rune | 0 | 9 | magic: ink that finds its way, bursts, goes through armour, and splashes on when an inked pest falls | Full Stop · *Ellipsis / Exclamation Mark* | The Last Chapter · *Epilogue / Errata* |
| Tinn | 4 | 10 | crossbow: slow bolts through four pests | Punch Bolt · *Double Load / Nailed Down* | Hold the Line · *The Reserves / Powder Kegs* |
| Flint | 10 | 9.5 | fire bow: burning, stacks three times | Strike · *Two Strokes / Slow Burn* | Bonfire · *Midsummer Night / Beacon* |
| Nål | 18 | 9.5 | needle bow: the needle goes on to two more | Stitch · *Overlock / Drawstring* | Patchwork · *Double Lining / Tailor's Rush* |

In italics: the two new forms of each ability, of which a run can have one (charms, second and fourth draft). R charges over 65–75 s of wave time, quicker near dying pests. Saga lives in `sim/blade.ts` (she jumps for what flies, and cuts everything in the arc), Rune in `sim/quill.ts`.

## 5. Towers
Three levels, then one of two branches. `describeTower()` gives the rows for a card, `towerCost/upgradeCost/sellValue` the current prices.

| Tower | Role | Price 1/2/3 → 4a / 4b | Unlocked after | Branches |
|---|---|---|---|---|
| Watchtower | Single target | 50/45/80 → 175 / 165 | start | Marksman's Nest · Pincushion |
| Thimble Mortar | Area damage, ground only | 85/75/120 → 200 / 210 | start | Bead Hail · Flatiron |
| Snow Globe | Slows | 75/65/100 → 180 / 170 | 1 | Blizzard · Frostglass |
| Burning Glass | Beam | 95/85/135 → 215 / 220 | 4 | Prism · Sun Mirror |
| Leyden Jar | Chain lightning | 105/90/140 → 220 / 210 | 5 | Storm Jar · Static Field |
| Lavender Censer | Poison, ignores armour | 85/75/115 → 190 / 190 | 2 | Mothball · Drowsy Smoke |
| Toy Box | Blocks the road, ground only | 85/75/115 → 200 / 200 | 1 | Nutcracker · Drum Corps |
| Music Box | Support | 70/60/90 → 160 / 160 | 6 | Waltz · Lullaby |
| Money Box | Income | 80/60/90 → 130 / 140 | 3 | Interest · Magnet |
| Pin Barricade | Barricade, ground only, on the road | 30/40/65 → 120 / 120 | start | Thorns · Flypaper |

- `bonus: 'high'` plots: +20 % range.
- **Jams** (`tower.jam`): paste from weevils, webs from spiders, a hornet's sting, dust from the hawkmoth, a knock from a heavy boss. They wear off by themselves, three times faster with a hero beside the tower.
- Barricades block *every road that passes under them*.

## 6. Pests

| Pest | Health | Armour | Speed | Price¹ | Trick | Answer |
|---|---|---|---|---|---|---|
| Silverfish | 15 | 0 | 3.7 | 0.45 | swarms | anything that hits many |
| Carpet Beetle | 38 | 0 | 2.3 | 1 | the unit of measurement | anything |
| Ant | 26 | 0 | 2.5 | 0.65 | long columns | piercing, lightning, mortars |
| Dust Bunny | 62 | 0 | 1.9 | 1.9 | falls apart in three | area damage behind it |
| Clothes Moth | 32 | 0 | 2.7 | 1.2 | flies | watchtowers, mothballs, a bow |
| Pillbug | 78 | 7 | 1.7 | 2.2 | curls up and rolls | a barricade stops it; smoke ignores armour |
| Earwig | 60 | 1 | 3.0 | 1.9 | a thief: takes up to 40 coins and runs for a gate | fell it on the way out, fetch coins before it does |
| Case-bearer | 46 + 62 case | 0 | 1.6 | 2 | doubles its speed without the case | slow it when the case goes |
| Woodworm | 70 | 2 | 1.95 | 2.4 | burrows under barricades and out of reach | towers further along |
| Weevil | 70 | 3 | 1.9 | 2.5 | gums up towers | stand by the tower |
| Mould | 165 | 0 | 1.15 | 3.4 | mends its neighbours, leaves spores | fire at it first |
| Hornet | 86 | 3 | 2.9 | 3.6 | flies to a tower, settles and stings it out of action | stand by the tower: it gives up after two seconds |
| Stag Beetle | 440 | 9 | 1.3 | 12 | charges barricades, ignores soldiers | armour-piercing towers, brittle, time |

¹ In beetles, what the wave composer pays. Health × `hpScale` for the wave. Armour is subtracted from every hit; at least 25 % always gets through. **Shells grow** by 8 % of the listed armour per wave (`shellAt`): a pillbug's 7 is 13 in the twelfth, so many light hits fade against them, heavy hits and beams much less, and smoke not at all. *Fine specimens* have 3.4 × health and 4 × bounty, and drop oil; a stag beetle, heavy to begin with, 1.8 × and 2 ×.

**Bosses** announce every heavy move with an `act` (animation) and a `tell` (floor marker, ≥ 0.8 s, with the towers it will stop): *Spider* webs towers and breeds (never more than two towers in silk at once, and at least 8.5 s between throws, half a second more per further hero; `WEB` in `sim/bosses.ts`) · *Centipede* gets faster as it is hurt, curls at 75/50/25 %, then stampedes, and its tail knocks towers out of true · *Mouse* eats barricades, pockets coins (returned when it falls), tramples · *Hawkmoth* slows towers with dust, dims the lights (range −35 %), dives low enough for ground towers.

Statuses: slows take the strongest; burn stacks three times; poison is the strongest only; hard control fades with repetition (×0.62 each time, reset after 6 s) and bosses take 30 % of it.

## 7. Waves
`composeWave(roster, …)` gives each wave a character: mixed, rush, column, armour, air, hunt, siege, debut (a new pest is introduced with a wave of its own), mini-boss, boss. A plain breather follows the mini-boss. Each wave has a **main road** that takes about half of it, and the next wave has another: something to look at the preview for, and no corner of a diorama that never sees a pest. Slow pests set out first. The third wave always holds a fine specimen. Rosters, wave counts, starting purse and tuning sit together in `src/content/rosters.ts`; put **`...CAMPAIGN.<id>`** in the def and balance changes reach it by themselves. `tune` is pest health on this layout; what lies above 1.5 turns into *more* pests instead (each paying less), so that a long road means a crowd and not a sponge. The boss itself is not the exam: its health leaves out the growth per wave, the last wave brings half the usual company, and the waves before it carry their share of the evening (`WAVE.hp2`).

## 8. Laying out a diorama
The balance assumes:

- **Road** 75–110 u, width 3. A beetle needs about 40 s for 90 u, a silverfish 25 s. Shorter than 70 u, and towers get too little time; longer than 115 u, and waves overlap.
- **Hero** walks about 6 u/s, dashes 5 u, shoots 9.5–11 u. Keep any two fights that happen together within 6–8 s of walking (≤ 45 u), and the Lamp within 5 s of the middle. Roads entering from opposite sides are fine if they merge before the last third.
- **Plots**: 12–16 ordinary, 2.8–4.6 u from a road centre line. Towers reach 8.5–11 u at level 1–3, so a plot that sees two passes of the road is worth about twice as much: offer a few, and make them compete. 3.4 u between plots.
- **Clusters** of three or four plots within 8 u give Music Boxes, batons and drummers something to do.
- **High plots**: 2–4. Do not put them all at the best bends.
- **Road plots** 2–4, on straight pieces with 8+ u of road before them (stag beetles need a run-up), inside the reach of at least two ordinary plots.
- **Air routes** may be short: flyers slow down to match (down to 62 % of their speed at 38 u). They should pass over ground the hero can reach and within 9 u of several plots for at least a third of their length. A route over open water that nobody can reach makes moths unfair: this is the most common way for a layout to be too hard.
- **Hero start** near the first cluster, not at the Lamp.
- Leave gaps of at least 1.6 u between colliders. Thin railings are fine.

**Mechanisms** (`MechDef`): author numbers for *wave 1 health*. `burst` and `dps` grow with (pest health multiplier)^0.85. Reasonable: burst 20–40, dps 4–12, stun 1.5–2.5 s, slow 0.45–0.6, push 1.5–5 u/s; cooldown 28–45 s, warning ≥ 0.8 s; at most half as much again where only a few pests pass at a time. A mechanism should be worth 10–20 points of win rate to somebody who uses it well (`--mechs`, table below). Bosses take 60 % of a burst and 30 % of a stun. Heroes are never harmed. `buffRate` speeds up heroes and towers inside the shapes. Interact ones are pressed within 2.2 u of `x, z` (`hero.nearMech`). Periodic ones only run during waves, and once ready they *wait* (`mech.waiting`) until pests will be inside their area when they go off (one with a warning longer than 3 s never goes off for a single straggler); those whose ids differ only in a number at the end (tram, tram2) go together.

## 9. Balance tools
```
node tools/balance.mjs --levels cove,mill --seeds 8           win rate, stars, Lamp, minutes, purse, hero share, where pests fall, share of the mechanisms
node tools/balance.mjs --mechs --diff infestation --seeds 24     what every mechanism is worth: the same evenings with and without it
node tools/balance.mjs --levels garden --waves --towers --leaks   where it hurts, and what does the work
node tools/balance.mjs --fit --levels garden --seeds 8 --write    set `tune` so that Proper is fair on the real layout
node tools/balance.mjs --lint                                 what heroes and towers can reach on the real layouts, and a walk to every plot looking for snags (`!` = fix it)
node tools/balance.mjs --range                                every tower at equal cost against five kinds of traffic
node tools/balance.mjs --pick charms                          how much stronger each charm makes a halfway board (also evo, perks, or ids)
node tools/balance.mjs --pick towers                          strength per 100 coins of one more tower, every level and branch (or ids: +lens4b)
node tools/balance.mjs --pick perfume --traffic               the same, split by kind of traffic
node tools/balance.mjs --value one,lamp --tune 1.0 --alltowers   the same whole runs with and without: exactly one of each tower; Lamp steps early or never; also towers, ban, or ids of charms and perks (`coins` = what they earn)
```
More switches: `--plots better|worse` (only the half of the plots that sees more, or less, of the road) · `--only watch,thimble` · `--shift -1` (without the tower that came last; 1 = with the next one) · `--perks none|auto|earned|all` · `--heroes a,b --hero` · `--players 2` · `--grid x0.85,x1,x1.2` (for `--fit`, against today's `tune`).

Bots play whole runs in worker threads by the same rules as everyone. `*` marks real layouts; the rest use stand-ins. *Competent* spends well (the Lamp included), goes where it is needed, uses abilities and mechanisms, shakes towers free, chases thieves, calls waves early when the last one was easy. *Mediocre* reacts slowly, builds at random-ish and forgets abilities. *Passive* builds one watchtower and stands beside it. They never tire and have no ideas: a person who looks at the preview, tries another figure or moves a tower does better than the first and worse than the second.

**Targets**, with what a player owns when they first get there. Hard, but fair: one should not always succeed.

| | Competent | Mediocre |
|---|---|---|
| Calm | nearly always | 60–75 % |
| Proper | 50–65 % (cove about 75 %) | 15–30 % |
| Proper, back with the perks of somebody who has earned them | 75–80 % | |
| Infestation, everything unlocked | 25–35 % | under 10 % |

Also: the worse half of the plots costs at least 25 points · a board without the towers unlocked so far clearly struggles from the third diorama on · no figure more than 12 points from the middle · teams of two to four within 10 points of one alone · no Lamp goes from good health to nothing in a wave without a boss in it, and at most 45 % of all losses fall to the last boss. **Run `--fit --write` again after a layout changes** (it aims at 75 % in the cove and 58 % after), and judge the result on evenings the fit has not seen (`--from 201`).

### How it stands
Real layouts, all six figures, evenings no fit has seen. In brackets: before the third round, with the four old figures. 24 runs a cell on Proper (one run is 4 points, chance alone moves a cell by 10), 12 on Calm and Infestation (14). After this table the aurora, the workshop, Saga, Rune and Tinn were each moved by 2 to 7 per cent more towards the middle, the cove on Infestation made 7 per cent tougher and Calm 1 per cent; the table has not been run again since.

| Diorama | Proper: competent | mediocre | minutes | Weapon's share | Calm: mediocre | Infestation: competent |
|---|---|---|---|---|---|---|
| Cove | 75 % (96) | 50 % (71) | 8 | 47 % | 92 % (100) | 67 % (33) |
| Mill | 58 % (96) | 29 % (79) | 12 | 60 % | 67 % (100) | 50 % (38) |
| Stave church | 63 % (100) | 33 % (63) | 17 | 54 % | 83 % (100) | 50 % (33) |
| Aurora | 42 % (88) | 21 % (58) | 12 | 55 % | 58 % (100) | 17 % (21) |
| Garden | 63 % (96) | 38 % (88) | 17 | 53 % | 75 % (100) | 42 % (50) |
| Temple | 50 % (83) | 0 % (67) | 12 | 46 % | 92 % (100) | 25 % (50) |
| Oasis | 71 % (88) | 42 % (54) | 12 | 38 % | 75 % (100) | 25 % (33) |
| Rain city | 50 % (88) | 13 % (63) | 14 | 56 % | 58 % (100) | 25 % (17) |
| Forge | 67 % (83) | 17 % (17) | 15 | 45 % | 83 % (100) | 25 % (29) |
| Aquarium | 50 % (79) | 17 % (50) | 14 | 49 % | 100 % (100) | 17 % (38) |
| Clouds | 63 % (92) | 38 % (75) | 12 | 57 % | 83 % (100) | 42 % (38) |
| Workshop | 79 % (96) | 8 % (71) | 18 | 40 % | 50 % (100) | 25 % (46) |
| *All* | 61 % (90) | 26 % (63) | | | 76 % (100) | 34 % (36) |

*Passive*: 0 % everywhere, out in the second or third wave.

**What decides it**, dioramas 3 to 9, Proper, competent, 84 runs a row (± 5 points), just before the last fit of the dioramas:

| | Now | Before |
|---|---|---|
| Everything unlocked so far | 60 % | 89 % |
| Only the better half of the plots | 62 % | 93 % |
| Only the worse half | 24 % | 56 % |
| Without the tower that came last | 56 % | 92 % |
| Only what one starts with (watchtower, thimble, barricade) | 45 % | 88 % |
| Perks of somebody who has been back for the stars | 69 % | |

So: where a tower stands decides most, and a row of watchtowers no longer does. The newest tower alone is worth less than hoped to a bot that does not know it is new.

**Figures**, six dioramas, Proper, competent, 48 runs each (± 7): Saga 73, Rune 69, Nål 67, Flint 67, Linnea 65, Tinn 54 % (he got 2 % more damage after that). For a mediocre bot Saga is the kindest (38 %, the others 15 to 33): she stands where it happens and cannot miss.

**In company**, five dioramas, Proper, competent (mediocre), 60 to 80 runs each (± 6):

| Figures | Competent | Mediocre |
|---|---|---|
| 1 | 73 % | 38 % |
| 2, health 1.8 × | 92 % | 42 % |
| 2, health 2.05 × | 68 % | 21 % |
| 3 | 80 % | 35 % |
| 4 | 77 % | 22 % |

Two figures play with 1.95 ×, between the two rows; that very number has not been run. Bots do not talk to each other, so a team that agrees on who takes which road should do better.

A lost evening gets through 78 % of the waves on average, so most of them leave the early tower and the star on account behind. 62 % of the losses fall to the final boss. In 18 % the Lamp was above 60 % when the last wave began and nobody big was in it: the ember gives 45 seconds' grace there, but the aim of none at all is not met. With four figures it is 61 %, because waves through two gates are large.

### What the mechanisms are worth
The same evenings with and without the mechanism, competent bot alone on Infestation, 14 pairs (24 for the aurora, the temple and the aquarium), measured in the second round, with the health of that time. One standard error of the difference is 10 to 15 points, so single rows say little: over all twelve the mechanism is worth about 10 points. A competent player has to want to walk there: the bot looks ahead at who will be standing in the way, and counts what the bow gives up meanwhile.

| Diorama | Mechanism | Used per run | Pests met each time | Share of the damage | Stun, pest-seconds | Slowness | Pushed back, units | Won with | without |
|---|---|---|---|---|---|---|---|---|---|
| Cove | Spring Tide (by itself) | 6 | 1.8 | 2 % | 0 | 6 | 26 | 36 % | 7 % |
| Mill | Let Go the Brake | 6 | 17.2 | 0 % | 0 | 261 | 1336 | 14 % | 36 % |
| Stave church | Ring the Bell | 8 | 10.9 | 0 % | 207 | 0 | 0 | 29 % | 21 % |
| Aurora | Break the Ice | 9 | 11.1 | 16 % | 92 | 146 | 0 | 67 % | 54 % |
| Garden | Light the Lanterns | 8 | – | 0 % | 0 | 0 | 0 | 29 % | 21 % |
| Temple | Open the Sluice | 4 | 5.8 | 5 % | 0 | 16 | 95 | 63 % | 33 % |
| Oasis | Sandstorm (by itself) | 11 | 15.5 | 12 % | 0 | 347 | 0 | 36 % | 29 % |
| Rain city | Tram (by itself) | 48 | 0.7 | 19 % | 19 | 0 | 0 | 14 % | 0 % |
| Forge | The Trip-Hammer | 8 | 3.2 | 12 % | 53 | 0 | 0 | 29 % | 21 % |
| Aquarium | The Air Pump | 8 | 3.1 | 9 % | 81 | 0 | 136 | 17 % | 17 % |
| Clouds | Turn the Weathercock | 9 | 11.7 | 14 % | 102 | 0 | 0 | 36 % | 29 % |
| Workshop | Glue Tube, Tape | 9 | 9.2 | 1 % | 14 | 197 | 31 | 64 % | 50 % |
| *All* | | | | | | | | 36 % | 26 % |

## 10. Cheats (development)
`{ t: 'cheat', what, v }`: `gold` +v · `day` fix the time · `wave` go to v · `start` · `win` · `lose` · `killall` · `ult` · `draft` · `zoo` · `spawn:<pest>` ×v · `elite:<pest>` · `charm:<id>`. In the browser: `/?level=cove&cheat=gold:500,wave:6`.
