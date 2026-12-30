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
- **Endless**: the roster laps, health grows 13 % per wave after the last regular one, bosses come back in greater numbers. The night breathes between about 0.61 and 0.89 and never ends.
- **Daily**: diorama, two mutators and a seed from the date (`dailySpecimen`).
- **Co-op**: per extra hero +50 % pests, +75 % health (bosses +100 %), +25 % clear bonus. One shared purse.
- **No waiting for the last one**: when everything is out of the gates and only a few are left, those nobody is hitting hurry (`EF.HURRY`, up to 2.6 ×), and `ready` calls the next wave on top of them.

### Gates
Pests are born behind the opening at `gate.s` (3 u along the road unless the level says otherwise) and are `EF.INSIDE` until their body has passed it: not to be seen, aimed at, or harmed. For the next 4 u they are `EF.FRESH`: in plain sight, but bows and towers hold their fire. Bosses wait in the dark for the `entrance`, step out, take a bow (`act: 'roar'`) and walk on. The `spawn` event comes when a pest steps out. A `gate` event announces what is coming at the start of a wave and after every longer pause.

### Time of day
`state.day` moves with wave progress and never jumps: 0 morning · 0.25 noon · 0.45 golden hour · 0.55 dusk · 0.7+ night · 0.89 deepest, at the boss · then dawn, reaching 1 about six seconds after victory. Nightcap works from 0.52. Burning Glasses follow `daylight(day)`, except in the light of an improved Lamp.

## 2. The Lamp
Health 100. Pests that get there *stay and chew* every 1.5 s until felled, so a leak is an emergency, not a fait accompli.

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

## 4. Heroes
Bows aim and shoot by themselves at the nearest pest, preferring ones at the Lamp, on a tower, or running off with coins; `focus` overrides. Standing still for 0.4 s gives **steady aim** (35 % faster). Bow damage grows 5.5 % per wave. A hero within 3.2 u of a jammed tower shakes it free three times as fast, and a hornet that sits on a tower gives up after two seconds instead of eight.

| Hero | Stars | Reach | Bow | Q | R |
|---|---|---|---|---|---|
| Linnea | 0 | 11 | quick arrows, telling hits | Arrow Rain · *Cloudburst / Following Rain* | The Wild Hunt · *The Whole Herd / Rime Riders* |
| Tinn | 4 | 10 | slow bolts through four pests | Punch Bolt · *Double Load / Nailed Down* | Hold the Line · *The Reserves / Powder Kegs* |
| Flint | 10 | 9.5 | burning, stacks three times | Strike · *Two Strokes / Slow Burn* | Bonfire · *Midsummer Night / Beacon* |
| Nål | 18 | 9.5 | the needle goes on to two more | Stitch · *Overlock / Drawstring* | Patchwork · *Double Lining / Tailor's Rush* |

In italics: the two new forms of each ability, of which a run can have one (charms, second and fourth draft). R charges over 65–75 s of wave time, quicker near dying pests.

## 5. Towers
Three levels, then one of two branches. `describeTower()` gives the rows for a card, `towerCost/upgradeCost/sellValue` the current prices.

| Tower | Role | Price 1/2/3 → 4a / 4b | Unlocked after | Branches |
|---|---|---|---|---|
| Watchtower | Single target | 50/45/80 → 175 / 165 | start | Marksman's Nest · Pincushion |
| Thimble Mortar | Area damage, ground only | 85/75/120 → 200 / 210 | start | Bead Hail · Flatiron |
| Snow Globe | Slows | 75/65/100 → 180 / 170 | 1 | Blizzard · Frostglass |
| Burning Glass | Beam | 105/85/140 → 220 / 220 | 4 | Prism · Sun Mirror |
| Leyden Jar | Chain lightning | 115/95/145 → 220 / 210 | 5 | Storm Jar · Static Field |
| Lavender Censer | Poison, ignores armour | 90/75/115 → 190 / 190 | 2 | Mothball · Drowsy Smoke |
| Toy Box | Blocks the road, ground only | 85/75/115 → 200 / 200 | 1 | Nutcracker · Drum Corps |
| Music Box | Support | 80/65/90 → 160 / 160 | 6 | Waltz · Lullaby |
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

¹ In beetles, what the wave composer pays. Health × `hpScale` for the wave. Armour is subtracted from every hit; at least 25 % always gets through. *Fine specimens* have 3.4 × health and 4 × bounty, and drop oil; a stag beetle, heavy to begin with, 1.8 × and 2 ×.

**Bosses** announce every heavy move with an `act` (animation) and a `tell` (floor marker, ≥ 0.8 s, with the towers it will stop): *Spider* webs towers and breeds · *Centipede* gets faster as it is hurt, curls at 75/50/25 %, then stampedes, and its tail knocks towers out of true · *Mouse* eats barricades, pockets coins (returned when it falls), tramples · *Hawkmoth* slows towers with dust, dims the lights (range −35 %), dives low enough for ground towers.

Statuses: slows take the strongest; burn stacks three times; poison is the strongest only; hard control fades with repetition (×0.62 each time, reset after 6 s) and bosses take 30 % of it.

## 7. Waves
`composeWave(roster, …)` gives each wave a character: mixed, rush, column, armour, air, hunt, siege, debut (a new pest is introduced with a wave of its own), mini-boss, boss. A plain breather follows the mini-boss. Each wave has a **main road** that takes about half of it, and the next wave has another: something to look at the preview for, and no corner of a diorama that never sees a pest. Slow pests set out first. The third wave always holds a fine specimen. Rosters, wave counts, starting purse and tuning sit together in `src/content/rosters.ts`; put **`...CAMPAIGN.<id>`** in the def and balance changes reach it by themselves. `tune` is pest health on this layout; what lies above 1.5 turns into *more* pests instead (each paying less), so that a long road means a crowd and not a sponge.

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

**Mechanisms** (`MechDef`): author numbers for *wave 1 health*. `burst` and `dps` grow with (pest health multiplier)^0.85. Reasonable: burst 20–40, dps 4–12, stun 1.5–2.5 s, slow 0.45–0.6, push 1.5–5 u/s; cooldown 28–45 s, warning ≥ 0.8 s. Bosses take 60 % of a burst and 30 % of a stun. Heroes are never harmed. `buffRate` speeds up heroes and towers inside the shapes. Interact ones are pressed within 2.2 u of `x, z` (`hero.nearMech`). Periodic ones only run during waves, and once ready they *wait* (`mech.waiting`) until pests will be inside their area when they go off; those whose ids differ only in a number at the end (tram, tram2) go together.

## 9. Balance tools
```
node tools/balance.mjs --levels cove,mill --seeds 8           win rate, stars, Lamp, minutes, purse, hero share, where pests fall, share of the mechanisms
node tools/balance.mjs --levels garden --waves --towers --leaks   where it hurts, and what does the work
node tools/balance.mjs --fit --levels garden --seeds 8 --write    set `tune` so that Proper is fair on the real layout
node tools/balance.mjs --lint                                 what heroes and towers can reach on the real layouts, and a walk to every plot looking for snags (`!` = fix it)
node tools/balance.mjs --range                                every tower at equal cost against five kinds of traffic
node tools/balance.mjs --pick charms                          how much stronger each charm makes a halfway board (also evo, perks, or ids)
node tools/balance.mjs --pick towers                          strength per 100 coins of one more tower, every level and branch (or ids: +lens4b)
node tools/balance.mjs --pick perfume --traffic               the same, split by kind of traffic
node tools/balance.mjs --value one,lamp --tune 1.0 --alltowers   the same whole runs with and without: exactly one of each tower; Lamp steps early or never; also towers, ban, or ids of charms and perks (`coins` = what they earn)
```
Bots play whole runs in worker threads by the same rules as everyone. `*` marks real layouts; the rest use stand-ins. *Competent* spends well (the Lamp included), goes where it is needed, uses abilities and mechanisms, shakes towers free, chases thieves, calls waves early when the last one was easy. *Mediocre* reacts slowly, builds at random-ish and forgets abilities. *Passive* builds one watchtower and stands beside it. Targets on Proper: competent wins 85–90 % (95 % in the cove), mediocre about 50 %, passive under 10 %. Calm: mediocre 85 % or more. Infestation: competent 30–50 %. A run takes 9–16 minutes. **Run `--fit --write` again after a layout changes**, and judge the result on evenings the fit has not seen (`--from 201`).

### How it stands
Measured on real layouts, on evenings no fit has seen. 18 runs per cell on Proper and Infestation, 9 for the passive bot and on Calm. One run is 6 points, and chance alone moves a cell by about 10 (one standard error), so this table finds what is wrong and does not rank what is right. **Bold** = outside a tolerant reading of the target, give or take one run's rounding: competent 80–95 (cove from 90), mediocre 40–60, Infestation 30–50 competent and at most 30 mediocre. The mill, the stave church, the temple and the rain city were corrected after a first round and judged again on new evenings.

| Diorama | Proper: competent | mediocre | passive | minutes | Calm: mediocre | Infestation: competent | mediocre |
|---|---|---|---|---|---|---|---|
| Cove | 89 % | **89 %** | 0 % | 8 | 100 % | **78 %** | **39 %** |
| Mill | 94 % | 39 % | 0 % | 11 | 100 % | **56 %** | 6 % |
| Stave church | 94 % | **67 %** | 0 % | 16 | 100 % | 44 % | 11 % |
| Aurora | 89 % | 61 % | 0 % | 12 | 100 % | **61 %** | 11 % |
| Garden | 94 % | 44 % | 0 % | 17 | 100 % | 39 % | 0 % |
| Temple | 83 % | **89 %** | 0 % | 11 | 100 % | 33 % | 17 % |
| Oasis | 83 % | 56 % | 0 % | 12 | 100 % | 28 % | 6 % |
| Rain city | 94 % | 39 % | 0 % | 14 | 100 % | **67 %** | 6 % |
| Forge | 83 % | 56 % | 0 % | 16 | 100 % | 28 % | 11 % |
| Aquarium | 83 % | 56 % | 0 % | 14 | 100 % | 33 % | 11 % |
| Clouds | **100 %** | 61 % | 0 % | 13 | 100 % | 33 % | 17 % |
| Workshop | **100 %** | 61 % | 0 % | 16 | 100 % | **56 %** | 11 % |
| *All* | 90 % | 60 % | 0 % | | 100 % | 46 % | 12 % |

| Two players, Proper | Competent (alone) | Mediocre (alone) |
|---|---|---|
| Cove | 96 % (89 %) | 78 % (89 %) |
| Stave church | 100 % (94 %) | 72 % (67 %) |
| Workshop | 100 % (100 %) | 33 % (61 %) |

## 10. Cheats (development)
`{ t: 'cheat', what, v }`: `gold` +v · `day` fix the time · `wave` go to v · `start` · `win` · `lose` · `killall` · `ult` · `draft` · `zoo` · `spawn:<pest>` ×v · `elite:<pest>` · `charm:<id>`. In the browser: `/?level=cove&cheat=gold:500,wave:6`.
