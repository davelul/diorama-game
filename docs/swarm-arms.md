# Night Swarm: what the weapons send out

For pictures and sound. Rules: `src/swarm/sim/arms`, numbers and words: `src/swarm/content/{weapons,passives,relics,boons}.ts`, strengths: `tools/swarm-arms.mjs`.
Sizes in metres, times in seconds, as they are at level 1 → level 8 → evolved, before passives. `fire` is sent once per use, never per shot; `r` is given when a wave or stroke really reaches that far, otherwise 0. At most twelve `boom` a step come from all weapons together.

| weapon | `fire` | shots | areas | also |
|---|---|---|---|---|
| longbow | each draw, 0.7 → 0.55 | `arrow` 1 → 3, every 4th draw twice as many | | evolved: `splitarrow` ×3 where an arrow first lands, 0.34 long |
| opener | each stroke, `step` 1/2/3 (3 = the heavy one), `r` 3.3 → 4.6, `arc` 2.6 (heavy 1.9); front, back, front … | evolved: `wave` 0.62 long | | `fire` is the START of the stroke, the blade lands `SWING_HIT[step]` later |
| quill | 1.25 → 1 | `ink` 2 → 4, curved | | `boom` r 1.6 → 2.3 where a drop bursts, and for inked pests that fall (≤ 6 a step) |
| matches | 1.7 → 1.55 | `matches` 1 → 3, lobbed 0.5 to 0.7 | `fire` r 2.1 → 2.4 → 3.3, 3 → 4.2 long | `boom` on landing from level 5; evolved fires pull |
| needle | 1.25 → 1.2 | `needle` 1 → 3, leaps 4 → 8 times | `thread` from (x,z) along `dir`, `len`; 1.3 → 2.2 → 3.5 long | |
| musket | 1.35 → 1.1; `r` 9.5, `arc` 0.62 (evolved 2π); `step` 1 = the second barrel | `ball` 7 → 14 → 23, 0.3 long | | |
| mortar | 2 → 1.7 | `shell` 1 → 4, lobbed 0.75 to 1; evolved 7 `bead` each | | `boom` r 2.2 → 3.1, beads 0.62 of that |
| globe | each beat 1.15 → 0.9, real `r` 3.7 → 5.1 → 7.7; `step` 2 = the one that freezes | | `frost` / `blizzard` attached, stays for good | with more amount an echo 0.22 later |
| lens | when it lights, 2.9 → 0.65 dark in between | | `lens` attached: `dir`, `len` 9 → 12, `r` = half width; evolved `sunmirror` len 23, stays for good | |
| leyden | each discharge 1.25 → 1.05 | | | `chain` src `leyden`, one per bolt, up to 15 points, evolved 18; evolved comes from above: a small `boom` r 1.2 at its first pest |
| censer | each puff, 0.5 while walking | | `smoke` r 1.4 → 2.1, 2.6 → 4.4 long; evolved `mothball` rolls 0.75, then `boom` and `smoke` | |
| toybox | never: read `shotT` of the helpers | `soldierball` | | helpers `tin` 2 → 5, `drummer` from level 7; evolved `nutcracker`, blow = `boom` r 1.4 |
| musicbox | each ring 2.4 → 2, real `r` 5.4 → 7.6 → 9.5; `step` 2 = stuns | | `notes` attached, `r` grows from 0.6 to its last size, which is in `v` (`len` is 0), about 0.6 long; evolved = lullaby | |
| pins | evolved only: when they shoot out, `r` 10.6, `step` 1; 0.95 out and back | | `pinsring` attached, `v` = how many, `dir` = turn, `r` = where they are right now | |
| iron | 2.4 → 2 | `iron` falls from h 9 in 0.5 | `fire` r 2 to 2.3, 1.8 long, `v` 1 = steam, not flames | `boom` r 1.95 → 2.6 → 3; evolved falls again up to 4 times, 0.32 apart |
| lantern | never | | `lantern` attached, r 2.6 → 4.2 → 4.6, stays; smaller ones circling with more amount; evolved also `lighthouse` len 14 | |
| top | 2.6 → 2.1 | `top` r 0.6 → 0.85, up to 4 long, turns sharply; evolved 4 of r 1.1 circling for good | | |
| scissors | 1.8 → 1.5 | `scissors` 1 → 3, 1.15 → 1.5 out and back | | |
| marbles | 2.6 | `marble` 1 → 3 a throw, 5 → 6.5 long, off the edge of the picture; evolved also ONE of r 2 to 2.7 that stays (`evolved` is true on that one only) | | |
| planes | 1.7 → 1.3 | `plane` 2 → 6 → 7, 3.2 long, homing; evolved `crane` | | a crane also flies up at every 4th glimmer picked up |
| cuckoo | each stroke, 0.5 apart, every 7.5 → 5.4; `r` 26 = the whole picture; `step` 1, 2, 3, and 9 = the last one after time stood still | | | freezes for 2 at the last but one, 0.9 before `step` 9 |
| buttons | 0.72 → 0.56 | `button` 1 → 3; `step` 1: a purse (r 0.5) or the pig (evolved, r 0.7), lobbed 0.55 | | `boom` r 1.9, pig 2.6 and six buttons out of it |

Relics announce themselves with `relicfx` (id, place, r): bell 5 · candlestump 4 · lastmatch 3.2 (every half second) · feather 4 · thorns 2.2 at the one who struck · icetongs 0.8 at the broken ice · umbrella, mothjar, savings 1.2 (a blow that was not felt) · watch 3 · sock 1 with `chain` src `relic` · loosethread 4 when it saves. Candle Stump keeps a `lantern` area, src `relic`; Stray Soldier brings `tin` helpers; Hole in the Pocket and the piggy bank lob `button`.

Great abilities (`ult` is sent by the world, blasts have src `ult`): Linnea three rows of `stag` helpers straight through the picture, 1.3 to 2.6 · Saga whirls for 6, r 4, then `boom` r 5.4 · Rune a sign every 0.3 for 4.2, `boom` r 2.9 · Flint `boom` r 6.5 and twelve evolved `fire` in a ring of r 5 for 9 · Naal `boom` r 5 at everybody she mends · Tinn `boom` r 4.5 and four `guard` for 10.

Large things hide the pests, so number and radius have a ceiling, whatever one carries; what is left out goes into the damage of the others. Most at once per figure (alone or in twos / in a company of three or four) and widest `r`: ordinary marbles 6/4, r 0.6, evolved 4/3 beside ONE king of r 2 to 2.7 · tops 6/4, r 0.85, evolved 4/3, r 1.1 · scissors 6/4, r 1 · fires of the matches 6/4, evolved 5/3, r 3.4 · smoke 12/7 · planes and cranes 16/9, r 0.5 · soldiers and nutcrackers 6/4 · irons 4/3 a drop, r 1.2, evolved 8/6 in the air with those that fall again, and 4/3 patches of steam · golden waves r 1.5.

When the air is full (150 shots or more) weapons send fewer shots that count for more; there are never more than 420, in practice under 250 with four grown figures.
