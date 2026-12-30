# Gameplay: rules, numbers, layout guidance

Code is the source of truth: numbers and words in `src/content/*`, behaviour in `src/sim/*`. This page explains how it hangs together, for UI and level authors. The sim runs at 30 Hz, is pure and deterministic (same setup + inputs → same evening).

## 1. A run

| Phase | What happens |
|---|---|
| `build` | 20 s before wave 1, 25 s before later ones (Calm 30, Infestation 22). `nextWave` holds the preview. `buildT` counts down; it stands still while a draft is open. All heroes `ready` → the wave starts now and pays `earlyBonus(state)` (1.1 coins per second saved). |
| `wave` | Pests arrive over 13–34 s and the wave ends when none are left. Clear bonus 26 + 5·wave, +15 if the Lamp was not touched. |
| draft | After wave 1, then after waves 3, 6, 9 …, plus one for every felled mini-boss. One of three charms each. First reroll 20 coins, then 40, 60 … 30 s, then the sim picks. Shown while `state.draft` is set; phase stays `build`. |
| `victory` / `defeat` | After the last wave / when the Lamp reaches 0. |

- **Lamp** 100. Pests that get there *stay and chew* every 1.5 s until killed, so a leak is an emergency, not a fait accompli.
- **Stars**: 1 won · 2 Lamp ≥ 60 % · 3 Lamp whole at the end (mending it back counts).
- **Falling**: alone you get up by yourself after 9 s (a little longer every time). In company 22 s, or 2.4 s of help from a friend standing close. Everyone is up again when the wave ends.
- **Endless**: the roster laps, health grows 13 % per wave after the last regular one, bosses come back in greater numbers. The night breathes between about 0.61 and 0.89 and never ends.
- **Daily**: diorama, two mutators, a hero suggestion and a seed from the date (`dailySpecimen`).
- **Co-op**: per extra hero +45 % pests, +23 % health (bosses +75 %), +25 % clear bonus. One shared purse.

### Time of day
`state.day` moves with wave progress and never jumps: 0 morning · 0.25 noon · 0.45 golden hour · 0.55 dusk · 0.7+ night · 0.89 deepest, at the boss · then dawn, reaching 1 about six seconds after victory. Heroes' night charm works from 0.52. Burning Glasses follow `daylight(day)`.

## 2. Money
Coins drop where pests die and fly to a hero within 3.2 u; when the wave ends the rest come by themselves, so nothing is ever lost, only late. Coins never land where a hero cannot walk.

**Pouring.** Stand within 2.7 u of a plot (`hero.nearPlot`), hold *pour*: 75 % of the price per second, at least 45 coins/s, more hands pour faster. `state.plots[i]` = `{ want, branch, up, poured, cost }`; partial payments stay in the plot. `want` is chosen with the `select` command; at level 3 a branch must be selected first (otherwise `denied: locked`). Button must be released between purchases. `build` and `upgrade` commands do the same instantly if the purse allows. Selling returns 75 %. Barricades that are chewed through return 40 % as coins, and standing ones are mended after each wave.

A Proper run pays roughly 80 coins by the end of wave 1, 300 by wave 3, 770 by wave 6, 1400 by wave 9 and 2400 by wave 12. That is seven or eight towers with two to four fully improved.

## 3. Heroes
Bows aim and shoot by themselves at the nearest pest, preferring ones at the Lamp or on your heels; `focus` overrides. Standing still for 0.4 s gives **steady aim** (faster). Bow damage grows 5.5 % per wave.

| Hero | Stars | Health | Bow | Q | R |
|---|---|---|---|---|---|
| Linnea | 0 | 100 | long range, crits | Arrow Rain | The Wild Hunt: a spectral stag runs the road |
| Tinn | 4 | 145 | slow, piercing bolts | Punch Bolt | Hold the Line: four guards and shields |
| Flint | 10 | 88 | burning, stacks three times | Strike: dash through, leaving fire | Bonfire |
| Nål | 18 | 95 | needle bounces twice | Stitch: linked pests share 45 % of damage | Patchwork: heals heroes and Lamp, revives, repairs |

R charges over 65–75 s of wave time, quicker near dying pests.

## 4. Towers
Three levels, then one of two branches. `describeTower()` gives the rows for a card, `towerCost/upgradeCost/sellValue` the current prices.

| Tower | From diorama | Price 1/2/3 | Branch A | Branch B | Air | Good for |
|---|---|---|---|---|---|---|
| Watchtower | 1 | 50/45/80 | Marksman's Nest 175 | Pincushion 165 | yes | everything, a little |
| Thimble Mortar | 1 | 90/75/120 | Bead Hail 200 | Flatiron 210 | no | crowds, queues at barricades |
| Pin Barricade | 1 | 35/40/65 | Thorns 120 | Flypaper 120 | no | holding pests inside other towers' reach; road plots only |
| Snow Globe | 2 | 80/65/100 | Blizzard 180 | Frostglass 170 | yes | slowing; +30 % damage from all sources |
| Toy Box | 2 | 90/75/115 | Nutcracker 200 | Drum Corps 200 | no | soldiers who hold the road |
| Lavender Censer | 3 | 90/75/115 | Mothball 190 | Drowsy Smoke 190 | yes | shells (smoke ignores armour); wings |
| Money Box | 4 | 80/60/90 | Interest 130 | Magnet 140 | – | early investment |
| Burning Glass | 5 | 105/85/140 | Prism 220 | Sun Mirror 220 | yes | big single targets, by day |
| Leyden Jar | 6 | 115/95/145 | Storm Jar 220 | Static Field 210 | yes | dense groups |
| Music Box | 7 | 80/65/100 | Waltz 160 | Lullaby 160 | – | a cluster of three or more towers |

- `bonus: 'high'` plots: +20 % range.
- Jammed or webbed towers recover by themselves, three times faster with a hero beside them.
- Barricades block *every road that passes under them*.

## 5. Pests

| Pest | Health | Armour | Speed | Price¹ | Trick |
|---|---|---|---|---|---|
| Silverfish | 15 | 0 | 3.7 | 0.45 | swarms |
| Carpet Beetle | 38 | 0 | 2.3 | 1 | the unit of measurement |
| Ant | 26 | 0 | 2.5 | 0.65 | long columns |
| Dust Bunny | 62 | 0 | 1.9 | 1.9 | falls apart in three |
| Clothes Moth | 32 | 0 | 2.7 | 1.2 | flies |
| Pillbug | 78 | 7 | 1.7 | 2.2 | curls up and rolls; a barricade stops it |
| Earwig | 60 | 1 | 3.0 | 1.9 | leaves the road for heroes |
| Case-bearer | 46 + 62 case | 0 | 1.6 | 2 | doubles its speed without the case |
| Woodworm | 70 | 2 | 1.95 | 2.4 | burrows under barricades and out of reach |
| Weevil | 70 | 3 | 1.9 | 2.5 | gums up towers for 4.5 s |
| Mould | 165 | 0 | 1.15 | 3.4 | mends its neighbours, leaves spores |
| Hornet | 86 | 3 | 2.9 | 3.6 | flies, hunts heroes, stings after a wind-up |
| Stag Beetle | 440 | 9 | 1.3 | 12 | charges barricades, ignores soldiers |

¹ In beetles, what the wave composer pays. Health × `hpScale` for the wave. Armour is subtracted from every hit; at least 25 % always gets through. *Fine specimens* have 3.4× health and 4× bounty, and drop a heart.

**Bosses** announce every heavy move with an `act` (animation) and a `tell` (floor marker, ≥ 0.8 s): *Spider* webs towers and breeds · *Centipede* gets faster as it is hurt, curls at 75/50/25 %, then stampedes · *Mouse* eats barricades, pockets coins (returned when it falls), charges · *Hawkmoth* raises dust, dims the lights (range −35 %), dives low enough for ground towers.

Statuses: slows take the strongest; burn stacks three times; poison is the strongest only; hard control fades with repetition (×0.62 each time, reset after 6 s) and bosses take 30 % of it.

## 6. Waves
`composeWave(roster, …)` gives each wave a character: mixed, rush, column, armour, air, hunt, siege, debut (a new pest is introduced with a wave of its own), mini-boss, boss. A plain breather follows the mini-boss. Rosters, wave counts, starting purse and tuning sit together in `src/content/rosters.ts`; put **`...CAMPAIGN.<id>`** in the def and balance changes reach it by themselves.

## 7. Laying out a diorama
The balance assumes:

- **Road** 75–110 u, width 3. A beetle needs about 40 s for 90 u, a silverfish 25 s. Shorter than 70 u, and towers get too little time; longer than 115 u, and waves overlap.
- **Hero** walks about 6 u/s, dashes 5 u, shoots 10–11.5 u. Keep any two fights that happen together within 6–8 s of walking (≤ 45 u), and the Lamp within 5 s of the middle. Roads entering from opposite sides are fine if they merge before the last third.
- **Plots**: 12–16 ordinary, 2.8–4.6 u from a road centre line. Towers reach 8.5–11 u at level 1–3, so a plot that sees two passes of the road is worth about twice as much: offer a few, and make them compete. 3.4 u between plots.
- **Clusters** of three or four plots within 8 u give Music Boxes, batons and drummers something to do.
- **High plots**: 2–4. Do not put them all at the best bends.
- **Road plots** 2–4, on straight pieces with 8+ u of road before them (stag beetles need a run-up), inside the reach of at least two ordinary plots.
- **Air routes** may be short: flyers slow down to match (down to 62 % of their speed at 38 u). They should pass over ground the hero can reach and within 9 u of several plots for at least a third of their length. A route over open water that nobody can reach makes moths unfair: this is the most common way for a layout to be too hard.
- **Hero start** near the first cluster, not at the Lamp.
- Leave gaps of at least 1.6 u between colliders. Thin railings are fine.

**Mechanisms** (`MechDef`): author numbers for *wave 1 health*. `burst` and `dps` grow with (pest health multiplier)^0.85. Reasonable: burst 20–40, dps 4–12, stun 1.5–2.5 s, slow 0.45–0.6, push 1.5–5 u/s; cooldown 28–45 s, warning ≥ 0.8 s (3–4 s if heroes are hurt too or for periodic ones). Bosses take 60 % of a burst and 30 % of a stun. `heroes: true` hurts heroes at 25 %. `buffRate` speeds up heroes and towers inside the shapes. Interact ones are pressed within 2.2 u of `x, z` (`hero.nearMech`). Periodic ones only run during waves.

## 8. Balance tools
```
node tools/balance.mjs --levels cove,mill --seeds 8           win rate, stars, Lamp, minutes, purse, hero share, downs
node tools/balance.mjs --levels garden --waves --towers --leaks   where it hurts, and what does the work
node tools/balance.mjs --fit --levels garden --seeds 8 --write    set `tune` so that Proper is fair on the real layout
node tools/balance.mjs --lint                                 what heroes and towers can reach on the real layouts, and a walk to every plot looking for snags (`!` = fix it)
node tools/balance.mjs --range                                every tower at equal cost against five kinds of traffic
```
Bots play whole runs in worker threads by the same rules as everyone. `*` marks real layouts; the rest use stand-ins. *Competent* spends well, dodges, uses abilities and mechanisms, calls waves early. *Mediocre* reacts slowly, builds at random-ish and forgets abilities. Targets on Proper: competent wins 98 % on the first diorama falling to 80–90 % on the last shelf, mediocre about 45 %; `--fit` settles between the two. Calm is meant to be won. Infestation wants a workbench and a plan. **Run `--fit --write` again after a layout changes.**

## 9. Cheats (development)
`{ t: 'cheat', what, v }`: `gold` +v · `day` fix the time · `wave` go to v · `start` · `win` · `lose` · `killall` · `ult` · `draft` · `zoo` · `spawn:<pest>` ×v · `elite:<pest>` · `charm:<id>`. In the browser: `/?level=cove&cheat=gold:500,wave:6`.
