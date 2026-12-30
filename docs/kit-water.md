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
That is a GPU shallow-water simulation: waves shoal, break, run up beaches, drain back, bounce off walls and bend round rocks. Foam, spray, caustics, wet sand, refraction, reflections and the slab's cut face all follow from it. Nothing else to wire up: it registers its own `engine.preRender` hook and publishes `U.tWater`, `U.tCaustics`, `U.uCausticsRect`, `U.uWaterY`, so every material in the level gets caustics and a wet shoreline.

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
| any look field | preset | `absorb, scatter, density, sss, rough, ripple, foam, foamLife, caustics, gravity, friction, spread, cell, spray` |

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

Colour knobs: `absorb` = light removed per unit of water for R,G,B (bigger = darker, and the smallest channel is the colour of depth); `scatter` = colour the water body glows with; `density` = how milky (0.15 gin … 1.2 soup); `sss` = colour of light through thin crests.

### Methods
| call | what for |
|---|---|
| `update(dt, t)` | every frame, from `LevelArt.update` |
| `heightAt(x,z): number \| null` | surface y for bobbing things; `null` when dry. 1–3 frames old |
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

## Recipes
**Boat**
```ts
const n = new THREE.Vector3(), up = new THREE.Vector3(0,1,0), q = new THREE.Quaternion(), yaw = new THREE.Quaternion().setFromAxisAngle(up, heading);
const y = water.heightAt(boat.position.x, boat.position.z);
if (y !== null) { water.normalAt(boat.position.x, boat.position.z, n, 1.2); boat.position.y = damp(boat.position.y, y, 7, dt); boat.quaternion.slerp(q.setFromUnitVectors(up, n).multiply(yaw), 1 - Math.exp(-5*dt)); }
```
Hulls need no obstacle; add one (updated rarely) only for big moored ships.

**Tide-surge mechanism**: in `onMech(i,'warn',p)` ramp `water.swellScale = 1 + p`; on the first `active` frame call `water.surge(0.9, dur)`, and set `runup: 4`.

**Harbour basin behind a breakwater**: just make the breakwater an obstacle. The calm water behind it is simulated.

**Tide going out over a level**: `water.setLevel(waterY - 1.2, 20)`; wet sand and stranded foam lines appear by themselves.

**Aquarium / glass tank**: `edges: {'-x':'wall','+x':'wall','-z':'wall','+z':'wall'}, swell: null` and stir with `splash`.

## Gotchas
- `bed` must continue sensibly ~3 u outside the slab on open edges: the wave maker hides there. (Pure functions do; lookup tables must clamp.)
- The shoreline is wherever `bed` crosses `waterY`. For good surf give the beach a slope of 1:6 to 1:10 for at least 6 u and 2–4 u of depth offshore. Very shallow shelves (< 0.4 u) kill waves early.
- Terrain **mesh** and `bed` may differ by a few cm; more than ~0.08 u and thin swash gets patchy.
- Put solid quay walls and rocks into `obstacles` (or into `bed`), otherwise water passes through them. Anything visible under water must be in the OPAQUE layer to be refracted.
- Thin floating things (lily pads, leaves): keep them ≥ 0.02 above `heightAt`.
- A shot with `--step 8` really simulates 8 s; the first breakers reach the beach after about 4 s.
- Never put your own transparent planes at water level; they fight the refraction copy.
