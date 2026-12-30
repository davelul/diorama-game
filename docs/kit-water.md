# Water kit

Everything wet (and molten) comes from `src/render/water`. Import only from `@/render/water`.
Lab: `/?lab=water&kind=sea|lake|pond|canal|lagoon|fjord|murky|waterfall|stream|lava&time=day|gold|night&cam=yaw,pitch,dist,tx,ty,tz,fov&dof=0`.

## 60-second version
```ts
import { createWater } from '@/render/water';

const water = createWater(engine, {
  kind: 'sea',                     // preset
  bed: def.height,                 // ground height under the water, world units (must go BELOW waterY where it is wet)
  waterY: def.waterY!,
  bounds: def.bounds,              // water is cut to the slab and gets a resin side wall
  swell: { dir: 232 },             // compass degrees the waves travel TOWARD: 0 = +Z (camera), 90 = +X, 180 = −Z
  obstacles: [{ x: 8, z: 2, r: 1.4 }, { x: 10, z: -6, hx: 6, hz: 0.5, rot: 0 }],
});
group.add(water.group);
// LevelArt.update:
water.update(dt, t);
```
That is a GPU shallow-water simulation: waves shoal, break, run up beaches, drain back, bounce off walls and bend round rocks. Foam, spray, caustics, wet sand, reflections and the slab's cut face all follow from it. The simulation decides *where*; a palette decides *what it looks like*: flat tones by depth, white foam with hard edges and holes, sky in lens-shaped patches, stars in the path of the sun. Nothing else to wire up: it registers its own `engine.preRender` hook and publishes `U.tWater`, `U.tCaustics`, `U.uCausticsRect`, `U.uWaterY`, so every material in the level gets caustics and a wet shoreline.

## `createWater(engine, options): Water`
| option | default | notes |
|---|---|---|
| `kind` | `'sea'` | preset name, see below |
| `bed(x,z)` | – | ground height. Called ~4×/cell at build only. Use the **same** function your terrain mesh uses (without piers/bridges: a deck in `bed` becomes a dam) |
| `waterY` | – | still-water level |
| `bounds` | – | `def.bounds` |
| `rect` | whole slab | `[x0,z0,x1,z1]` to simulate only the wet part. Do this whenever water covers under ~60 % of the slab: finer waves for the same cost |
| `obstacles` | `[]` | solids standing in the water: `{x,z,r}` or `{x,z,hx,hz,rot?}` plus optional `top` (world y; default far above water; set it for low rocks so waves wash over them). Things thinner than a cell are widened to one |
| `swell` | preset | `{dir, amp, period, sets}` or `null` for none. `amp` in units (0.05 calm … 0.24 lively … 0.45 storm), `sets` 0..1 = how much waves come in groups |
| `edges` | worked out | `{'-x'\|'+x'\|'-z'\|'+z': 'swell'\|'open'\|'wall'}`: waves enter / leave / bounce. Auto: a deep edge at the slab's rim facing the swell is `swell`, the opposite one `open`, everything else `wall` |
| `flow` | – | `{'-x': 0.6, '+x': -0.6}` steady current through sides, u/s, positive = into the diorama |
| `cells` | quality | solver cells along the long side |
| `side` | `true` | draw the resin cut face |
| `runup` | `2.6` | ground higher than `waterY + runup` is skipped entirely; raise it for big surges |
| `global` | `true` | publish caustics/wetness. One water per level may be global: give the largest one `true`, the others `false` |
| any look field | preset | `tones, steps, clear, crest, ripple, foam, foamLife, caustics, gravity, friction, spread, cell, spray` |

### Presets (`WATER_PRESETS`)
| kind | character |
|---|---|
| `sea` | Nordic green-blue, swell, breakers, spray |
| `lagoon` | clear turquoise, gentle swell, strongest caustics |
| `fjord` | cold, icy blue, slow low swell |
| `lake` | clear brownish green, tiny lapping waves |
| `pond` | still, mossy; only moves when something disturbs it |
| `canal` | dense green city water; add `flow` |
| `murky` | swamp / flooded street |

**Paint.** What you write is what you see at noon; light, shade, dusk and night come from the cel light by themselves.
| field | |
|---|---|
| `tones` | four colours from the shallows down, e.g. `['#aef6de', '#54dfd2', '#24b4d0', '#1d80b8']`. Neighbours should differ clearly in lightness: they are drawn as flat bands |
| `steps` | the three depths (units) where one tone gives way to the next |
| `clear` | depth at which about two thirds of the bottom are lost: 0.35 soup … 2.8 gin |
| `crest` | light that comes through the tops of waves |
| `caustics` | strength of the light net on the bed (0 off, presets about 2) |

`setPaint(water.uniforms, { tones, … })` repaints at run time. To animate, lerp the four vectors in `water.uniforms.uTone.value` (temple does, at sunset); `water.uniforms.uFoamTint` is the colour of foam (glowing plankton: a colour above 1).

### Methods
| call | what for |
|---|---|
| `update(dt, t)` | every frame, from `LevelArt.update` |
| `floater(object, {x, z, yaw, span, lift, tilt}): Floater` | **anything that floats.** Change `f.x, f.z, f.yaw, f.lift` as you like and call `f.update(dt)` once a frame |
| `heightAt(x,z): number \| null` | surface y; `null` when dry. A smooth curve in time, no steps |
| `normalAt(x,z,out,span=0.8)` | surface normal averaged over the footprint |
| `foamAt(x,z)` | 0..1 |
| `splash(x,z,r,strength)` | something fell in. 1 = stone, 3 = barrel, 5 = cannonball |
| `disturb(x,z,vx,vz,r=0.6,amount=1)` | something wades/sails: call every frame with its velocity; makes bow wave + wake |
| `addFoam(x,z,r,amount)` | foam only |
| `surge(amount, seconds)` | the sea rises by `amount` and falls back (mechanism: tide surge). Between open edges it arrives as a real bore |
| `setLevel(y, seconds)` | permanent level change (locks, flooding, ebb) |
| `swellScale` | animate 0..2 for calm/storm; eased internally |
| `rippleScale` | wind ripples; also follows `U.uWind.z` |
| `addSource({x,z,r,rate,vx,vz,foam})` | spring (`rate` > 0, u³/s) or drain (< 0). Returned object is mutable, has `enabled`; remove with `water.sources.delete(s)` |
| `setObstacle(id, ob \| null)` | move/add/remove solids at run time (sluice gates). Call on change, not every frame |
| `dispose()` | level teardown |

## `createWaterfall(engine, options): Waterfall`
Ballistic sheet from a lip to `bottomY`, drawn as strands in three flat tones. The pattern is tied to each parcel's fall time, so it stretches, tears into strands and whitens the way falling water does. Add `fall.group`, call `fall.update(dt, t)`.
```ts
const fall = createWaterfall(engine, { x: 0.5, y: lipY, z: -4.7, dir: 0, width: 2.6, bottomY: water.level, into: water });
```
| option | default | notes |
|---|---|---|
| `x,y,z` | – | centre of the lip: y = water surface there |
| `dir` | – | compass degrees it leaves toward (0 = +Z) |
| `width`, `bottomY` | – | |
| `speed` | 1.1 | horizontal lip speed. 0.4 clings to rock, 2.5 leaps clear. The landing point is `fall.land` |
| `flow` | 1 | 0..1.5 amount of water. Run time: `fall.setFlow(f)` (sluice) |
| `breakup` | 0.6 | 0 = glassy curtain (weir), 1 = all strands |
| `kind` | `'lake'` | optics preset, or `'lava'` for a lava fall (opaque, glowing, embers) |
| `into` | – | the `Water` it lands in: adds inflow, churn, foam. Without it a foam disc is drawn (`pool: false` to skip) |
| `rate` | 0.35·width·flow | u³/s added to `into`. A closed pond needs a matching drain (`addSource({... rate: -r})`), an `open` edge, or `rate: 0` |
| `mist` | 1 | round puffs and drops at the foot |
| `fade` | false | dissolves into mist before `bottomY`: water falling off a floating island |
| `gravity` | 7 | 3 for lava |

Feed it with a short `createStream` that ends at the lip (`fade: { end: 0.25 }`, same width). Keep ~0.3 u clear between the sheet and the rock face.

## `createStream(engine, options): Stream`
Rivers, brooks, gutters: a surface along a path. Not simulated (cheap: one draw call and a small texture), but it shares the sea's surface shader, and bow waves, V-wakes and foam trails round `rocks` are solved from potential flow at build.
```ts
const brook = createStream(engine, { path: [[-9,-11],[-1,-4],[1,11]], width: 3.6, bed: def.height, depth: 0.42, rocks: [{ x: 1, z: 0, r: 0.5 }], cut: 'both' });
```
| option | default | notes |
|---|---|---|
| `path` | – | source to mouth. `[x,z]` + `bed`: surface = bed + depth, never uphill. Or `[x, surfaceY, z]` |
| `width` | – | number or `(s01) => number`. Make it ~20 % wider than the visible channel; the banks trim it |
| `bed`, `depth` | –, 0.4 | carve the channel into your terrain; `depth` is water over the channel floor |
| `speed` | 1.1 | u/s on the flat; slopes and narrows accelerate it |
| `rocks` | `[]` | `{x,z,r}` at the waterline |
| `white` | 1 | whitewater amount. Slopes over ~0.25 make rapids on their own |
| `fade` | 0.8 both | `{start,end}` soft ends in units |
| `cut` | – | `'start'\|'end'\|'both'`: resin cut face where the path ends exactly on the slab's edge (cross the edge at a right angle) |
| `into`, `rate` | – | simulated water at the mouth |
| `kind` + look fields | `'lake'` | as for `createWater` |

`stream.heightAt(x,z)`, `stream.velocityAt(x,z,out: Vector2)` for drifting things and for pushing enemies.

## `createLava(engine, options): Lava`
Dark plates with a lighter rim form, drift, founder and re-form; the melt between them lies in flat bands from red to white-yellow. A Standard material, so lamps and shadows apply. River **or** lake:
```ts
const lake  = createLava(engine, { bounds: def.bounds, y: 0, bed: def.height });          // everything below y, glowing cut face at the slab edge
const river = createLava(engine, { path: [[-13,-7],[-3,-2]], width: 2.4, bed: def.height, depth: 0.32 });
```
| option | default | notes |
|---|---|---|
| `crust` | 0.55 river, 0.68 lake | 0 = open melt, 1 = nearly frozen over |
| `heat` | 1 | brightness. Eruption: `lava.setHeat(1.6, 0.35)` |
| `speed` | 0.45 / 0.12 | u/s |
| `scale` | 0.5 | bigger = smaller plates |
| `lights`, `lightIntensity` | 3–4, 7 | pooled point lights over the melt; 0 if you place your own |
| `embers`, `shimmer`, `bubbles` | 1, 1, 14/min | 0 switches off |

`lava.splash(x,z,r,strength)` breaks the crust: glowing hole that skins over in ~4 s (impacts, boss stamps). `heightAt` as usual.

## `new Motes(engine, options)`
Stateless particles for steady emitters, drawn as cel puffs with a shade side, drops and sparks (never thinner than a pixel and a half, so they do not glitter): `kind: 'mist' | 'drops' | 'embers' | 'steam'`, `count`, `from`, `to` (a line), `jitter`, `vel`, `spread`, `life`, `size`, `opacity`, `color`. Add `motes.object`; nothing to update. `motes.amount = 0..1`.

**Finding water from outside a level** (effects, characters): traverse `art.group`; `Water` and `Lava` put themselves in `group.userData.water`, `Stream` in `group.userData.stream`. All have `heightAt(x,z)` (null = not here); `Water` and `Lava` have `splash`, which does nothing on dry ground; only `Water` has `disturb`; only `Stream` has `velocityAt`.

## Recipes
**Boat, buoy, duck, lily pad, seal**
```ts
const f = water.floater(built.nodes.boat, { x: 4, z: 9, yaw: 0.3, span: 1.2 });   // span = half the length of water it rides on: 0.3 a buoy, 2 a ship. lift: above (+) or below (−) the surface
// update: f.yaw = …; f.update(dt);
```
Never put `heightAt` straight into a position, and never damp it yourself with a factor per frame: heights come back from the graphics card a few frames late and 30 times a second, and the floater knows how to make a calm ride of that at any refresh rate.

**Swimmers** (koi, seals, ducks on a course): move by speed × dt, take the heading from the course and turn it with `turn(state, goal, omega, dt)` from `@/render/water`: the short way round, without a flip.

Hulls need no obstacle; add one (updated rarely) only for big moored ships.

**Tide-surge mechanism**: in `onMech(i,'warn',p)` ramp `water.swellScale = 1 + p`; on the first `active` frame call `water.surge(0.9, dur)`, and set `runup: 4`.

**Harbour basin behind a breakwater**: just make the breakwater an obstacle. The calm water behind it is simulated.

**Tide going out over a level**: `water.setLevel(waterY - 1.2, 20)`; wet sand and stranded foam lines appear by themselves.

**Aquarium / glass tank**: `edges: {'-x':'wall','+x':'wall','-z':'wall','+z':'wall'}, swell: null` and stir with `splash`.

## Does it tremble?
```
node tools/jitter.mjs cove temple --rates 60,120,144,165,uneven,dips     # things and heights, with uneven frames too
node tools/jitter.mjs cove --sec 0 --film 10 --views "cam=0,52,72,0,0,2"   # pixels that flicker from frame to frame, as a picture
```
Unrest is the second difference of a position, corrected for uneven frames. Under 0.002 units nobody sees it, over 0.006 the tool fails. What makes water and swimmers shake, in the order we met it:
0. `sin(uTime * (a + b * gust))`: time × something that varies. The frequency grows for as long as the diorama is open; the stockfish on their rack in the cove went back and forth once a second on a fresh board, 4 times after one minute and 17 times after five. One constant speed and let the strength vary, or add the phase up yourself. the tool measures every level young and ten minutes old and says GROWS;
1. a position taken straight from a late or quantised reading (use `floater`), or damped with a factor that ignores `dt`;
2. a pattern moved by `velocity * time` where velocity differs from place to place: it is sheared a little more every second until it is noise. Carry patterns in the drift field (`Fields.drift`, see `topside.ts`) or let two copies take turns;
3. a pattern moved by the velocity of the moment: it whips when a wave passes;
4. marching rays that hit in one frame and miss in the next. One displaced look that is always there beats eight clever ones;
5. thin bright lines and thresholds without a width in pixels. `edge(e, x, w)` with `w ≥ 0.75 fwidth(x)`, and fade what is smaller than a pixel;
6. headings from `atan2` of a tiny movement, and yaw that is constant per piece of a path.

## Gotchas
- `bed` must continue sensibly ~3 u outside the slab on open edges: the wave maker hides there. (Pure functions do; lookup tables must clamp.)
- The shoreline is wherever `bed` crosses `waterY`. For good surf give the beach a slope of 1:6 to 1:10 for at least 6 u and 2–4 u of depth offshore. Very shallow shelves (< 0.4 u) kill waves early.
- Terrain **mesh** and `bed` may differ by a few cm; more than ~0.08 u and thin swash gets patchy.
- Put solid quay walls and rocks into `obstacles` (or into `bed`), otherwise water passes through them. Anything visible under water must be in the OPAQUE layer to be refracted.
- Thin floating things (lily pads, leaves): keep them ≥ 0.02 above `heightAt`.
- A shot with `--step 8` really simulates 8 s; the first breakers reach the beach after about 4 s.
- Streams and falls draw in the REFRACT layer after the sea; a stream may overlap the sea by ~0.8 u and fades into it.
- Lava does not publish `U.tWater`; a level may have both lava and one global water.
- Never put your own transparent planes at water level; they fight the refraction copy.
