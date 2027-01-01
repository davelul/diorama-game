# STYLE · TOWERS AND PLOTS

How to make the next tower so that it belongs with the three that exist: Ballista (`watch.ts`), Frost Spire (`globe.ts`), Dragon Roost (`roost.ts`). Everything is in `src/view/towers/toys/`; the shared parts are in `masonry.ts`, dragons in `drake.ts`, the plot in `src/view/plots/foundation.ts`. At most 120 lines; if you learn something, change a line instead of adding one.

## 1. The seven laws
1. **The black shape says the name.** At 60 px and filled with black: crossed wings on a tower = Ballista, a leaning lance in a broken wall = Frost Spire, a beast on a nest = Roost. Decide the silhouette first, in five words.
2. **One people built them all.** Same stone, gates, windows, steps, one gold. What changes is the one thing the people cannot make: an engine, ice, a beast, a tree, a storm.
3. **Dark and calm below, bright and loud on top.** The foot is the quietest part. The strongest light and the strongest colour are in the top third.
4. **One large thing on ONE side.** A turret, a stair, a fallen wall, a stand of rock. A tower that is the same from left and right is a chess piece.
5. **Human scale.** A hero is 1.5-1.9 high. A gate is 1.1-1.3 with 2-3 steps, a window .45-.6, a step .13. Or it is not there. Never a tiny door.
6. **Big, medium, small.** One big mass, two or three medium ones, details gathered in one or two places. Leave whole faces of wall empty.
7. **Nothing under .06 units.** From play one unit is about 45 pixels. What nobody sees costs triangles and makes the picture restless.

Order of value at play distance: heroes and monsters, tower tops, Hearth, road, plots and tower feet, clouds.

## 2. Forbidden signs
- Curved claws + blue-white star or crystal + gold belong to **the Hearth** alone. A tower never holds a crystal in claws, and never wears a big four-pointed star of light.
- Gold is `#e9b64e`, light edge `#ffe6a0`, shade `#b9783a` (`GOLD`, `OLDGOLD`). Always a thin line (rim, ring, hem), at most 8 % of what is seen. Never a tip, a cap, a wall.
- No round plate under a tower. The foot is broken stone; grass grows over a third of it.
- No light sprite by day on top of a tower. By day light lies on stone and glass. At night the glow is soft, in many thin layers, without rays and without an edge (`beacon`, `awakenAnim` do this).
- Fire is flat tongues, white-yellow root to red points (`pests/fire.ts`). No stars on a ribbon.

## 3. Proportions (units)
| level | foot | height | what is new, seen at a glance |
|---|---|---|---|
| 1 | r 1.0, .26 high, raw rock on one side | 2.6-2.9 | a stub and the idea: bow on a platform, lance in a stump, cub on columns |
| 2 | r 1.0, .40 high, 3 steps | 3.6-4.3 | the gate, the first tall part, cloth or a wall on one side |
| 3 | r 1.05, .48, two way-stones with runes | 4.2-5.5 | full height, turret or split roof, something waves or floats |
| 4a / 4b | r 1.07, .54, thin gold rim, fins | 4.9-5.5 | two DIFFERENT shapes: a = bigger and heavier, b = more and finer. They may not share a silhouette |
| 5 | 4a or 4b times 1.14 | 6.6-7.9 | floating crown, splinter of light, wide ring, torn-off stones, light in the joints |

- Shaft: height at least 2 x its width, top radius 65-80 % of the bottom one. The foot covers at most 75 % of the plot.
- Below y = 1 stay inside radius 2. The top may reach out to 1.9 on one side.
- Lengths in a group (splinters, pipes, turrets) are never equal: about 1 : .65 : .45.
- Levels are also counted in the marks over the gate (`marks`, 1-4 lit diamonds). They are the only place where the level is written.

## 4. Palette
| use | name | colours (light, middle, low, glaze toward the ground) |
|---|---|---|
| builders' stone | `ROCK.moon` | `#f6e8cc #e4d1b0 #bda6a2`, glaze `#6552a6`, foot `#a08c8c` |
| frozen stone | `ROCK.frost` | `#c3cdec #9ba8d6 #717cb6`, glaze `#2c3690`, foot `#6672aa` |
| dragon rock | `ROCK.basalt` | `#c0a8a0 #98807f #735e6a`, glaze `#3a2454`, foot `#6a5664` |
| temples of the sun | `ROCK.sun` | `#fbe6b4 #e8c684 #c08e60`, glaze `#8a4050` |
| old green stone | `ROCK.moss` | `#dbe2bd #b0c092 #7b957c`, glaze `#35606a` |
| light: root, middle, point | `LIGHT.amber` | `#e0561a #ffb03a #fff0b0` windows, engines |
| | `LIGHT.ember` | `#b8143c #ff5a24 #ffdc7a` dragons, braziers |
| | `LIGHT.frost` | `#2b3aa8 #3fd2da #eefffa` ice: teal-white with indigo in its depth, never the Hearth's clear blue |
| | `LIGHT.storm` `.aether` `.wild` `.rose` | violet `#8a7cff`, turquoise `#3fe6d8`, green `#6fe05a`, pink `#ec5ae0` |
| roofs and cloth | `ROOF`, `CLOTH` | crimson `#e0344a`, ice `#3f6fdc`, teal `#16a3a0`, violet `#7a4fd6`, ember `#ff7a34` |
| wood, iron | `TIMBER`, `BEAM`, `IRON` | `#a4643c`, `#74442f`, `#6c7697` |
| plot at rest / awake | `ASLEEP` / `NIGHT` | warm grey-violet `#8f8391` / night blue `#4a4590`; high plots blue slate `#8189a6` |
| dragon | `HIDE.dusk` | body `#9a63e8`, back `#5b35b8`, belly `#ffe6bd`, wings `#8f2f9a` to `#ff9f4a`, eye `#ffae1c` |

One kind of tower = ONE stone + ONE light + ONE colour of cloth or roof. A new kind picks a pair nobody has yet. Taken: moon + amber + crimson, frost + frost + ice, basalt + ember + ember.

## 5. The shared parts (read the head of `masonry.ts`, then `watch.ts`)
- Start: `const t = tierOf(v), y = foot(b, v, R, c, { steps: t > 1 })`. Build on the returned height. `foot` also sets way-stones, fins and gold rim by level: do not add your own.
- `b.drop(n, f)`: the n-th part to fall into place while it is being built. 3-5 drops, from the ground up.
- `shaft` (eight-sided, sinks into the dark by itself), `face(b, r, i, y, f, lean)` to hang things on wall i (0 = front, then every 45 degrees), `out(b, p, angle, tilt, f)` for everything that turns AND tips. Never `b.at(p, f, [tilt, angle, 0])`: that tips around the wrong axis.
- On the front: `gate` + `steps`, nothing else. On the next faces: `archWindow`, one `banner`. On ONE side: `bartizan`, `flyer`, `stairs`, `balcony` (watch), `ruin` (globe) or `columns` (roost).
- `glaze(b, { lo, hi, k, kh }, f)`: second colour over a shape. Everything larger than .5 gets one. Stone runs toward its `glaze` colour downward, crystal toward the point with `glazeUp`.
- `crystal`, `cluster`: crystals that GROW from rock. `crystal(…, { float: true })` with two points only for things that hang in the air.
- `sculpt(b, (s) => …)`: the monsters' sculpting kit inside a tower, for bone, skulls, roots. Keep one sculpture under 2000 triangles (sdf cell .09).
- Animation: `breathe` always; `beacon` for the one light seen from afar at night (on stone under a beast, never on its face: it turns the skin pink); `embers`, `skystonesAnim`, `awakenAnim`. Jammed (`f.dis`) = lights out, things sink, beasts sleep.
- Level 5: `b.at([0,0,0], build, undefined, AWAKE)`, then `awaken(b, c, R, { y, r, waist, wr, crown })`. `crown(i, big)` draws one point of the crown: bolts, ice splinters, horns. Never the same as another kind. It hangs clear above every head, wing and bolt: look from play distance before you settle `y`.
- A beast: `drake(b, 'd', size, kind)` puts a seat in the builder, `poseDrake(r, 'd', { t, dt, seed, open, … })` in the animation brings it to life. Kinds are in `KIN`: head, horns, wings, hide. New beasts follow that file: a `PestModel` from the monsters' kit, one `Crowd` per tower. Size grows .86, 1.06, 1.28, 1.62 and the wings open wider with each level (.3, .5, .75, .86).

## 6. The dragon who is a friend
Round head a third of the body, eyes as large as the snout, soft belly in bands, small cream spines without gold, three round toes, wings that open in a curve. It looks about, blinks, stretches its wings now and then, lets its tail hang over the edge. No hard facets, no bared rows of teeth, no slanted brows unless it breathes fire. Enemy dragons (`pests/models/wyvern.ts`) are long, plated and pointed: the two must never be mistaken for each other.

## 7. Plots
- Quiet until they are needed: a quarter darker than the road (measured in the cove: disc 151, road 201, grass 143), in the ground instead of on it, open at the front. Three broken rings; `RINGS` is the place for a fourth.
- The sign is a drawing in the floor (a tower in an octagon). It is gold light only while somebody stands near and can pay. No coins, no gold, no glow in an empty plot at rest.
- Grass of the island grows over 30-40 % of the edge (`GREEN` by level id; snow in the north; nothing in the workshop). Add a line there for every new island.
- A tower stands `BASE_STD` = .06 above the ground. Nothing on a plot is higher than .1.

## 8. Do and don't
| do | don't |
|---|---|
| lean it, break it, let one side be taller | mirror it, stack rings, add another tier of the same |
| let light come out of cracks, windows, throats | glue gems on walls |
| let the four looks of a row differ in outline | make level 4 a level 3 with more on it |
| use long calm columns and drawn seams | cut a pillar into bricks: from afar it is a grid |
| round forms for what lives, flat planes for what is built | facets on skin, smooth blobs in masonry |
| rock as columns, slabs with one clean top | jagged flat cut-outs: they look like cardboard |

## 9. Limits
Under 7000 triangles at the highest detail for levels 1-4 (awakened 9000), a dragon about 6000 more; under 64 joints; 1 draw call + 1 for glass + 1 per beast. `npx vitest run tests/towers.test.ts` checks the towers that are in the game (looks 1-4b); it does not see the Roost, a dragon or level 5 yet, so count those in the lab (the log line `[v]`). Level 2 is taller than 1, and 3 taller than 2. Anchors: `muzzle`, `eye`, `tip` or `dmouth` is where shots leave; give the height to whoever owns `MUZZLE` in `src/content/towers.ts`.

## 10. Render and check
    node tools/shot.mjs "lab=towers&types=watch&levels=1,2,3&day=0&gap=4&cam=12,26,17,0,2.0,0,30" out.png --size 1600x900
    … levels=4a,4b  (5a, 5b = awakened)   types=watch,globe,roost&levels=3   day=0 morning, .45 evening, .75 night
    … t=fire&phase=0.1&aim=40 (moment of the shot)   dis=1 (jammed)   cam=0,48,62,0,1,0,30 (play distance)   type=high (high plot)   ground=aurora
    the real thing: "level=cove&wave=14&build=0:watch:3,1:globe:4a" --views "hero=-15,0;day=0.5&hero=-4,6"
Many views from one load: `--views "…;…"` or `--batch jobs.json`. Then ask, in this order:
1. Shrink the play-distance picture to 400 px. Which tower, which level? Is the top brighter than the foot? Is the Hearth still the first thing you find?
2. Put levels 1, 2, 3, 4a, 4b side by side in black. Five different shapes?
3. Close up: is the gate as high as a hero? Is anything lit that is not glass, crystal, rune or fire? Count the gold.
4. Evening and night: one light per tower seen from afar, windows lit, no white discs.
5. Fire it, jam it, build it (`age=0.3`), sell it (`gone=0.3`).
