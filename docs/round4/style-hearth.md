# Style: the Hearth and the name

For everyone who builds something that holds, echoes or stands next to the Hearth, and for every place the name is written.
Code: `src/view/hearth/**` (star, sun, cradles, light, the broken lighthouse), `src/view/towers/lamp.ts` (what the game adds), `src/ui/logo.ts` (name and sign).

## 1. What it is
One picture, always the same: **a white-hot four-pointed star of blue glass, in front of a golden sun with flames, over a cradle of pale stone with four claws.**
It is the brightest and the most saturated thing on the island. Everything below serves that.

These belong to the Hearth alone. Nobody else combines them:
- the star with long arms up and to the sides, white core, blue glass, dark line
- a golden disc with flames behind something
- four claws that close round something that glows

An island may *echo* it (signs from `GLYPHS`, a blue crystal, one claw without a star), never repeat it.

## 2. Shapes and proportions (size 1, heart = 0)
| Part | Measure |
|---|---|
| Star | up and down 2.1, sides 1.62, short arms .98. White core at least 35 % of its surface |
| Sun disc | radius 1.56, pale rim, soft wedges inside. Square to the eye |
| Flames | nine tongues, highest 3.4 over the heart, none below the disc. Geometry, never a card |
| Shards | four, .62 up and .44 down, one clear path at 2.3. Each is a quarter of the health |
| Ink | one line round star, sun, flames and shards, indigo `#141a5c`, .035-.055 wide |
| Altar | octagon, radius 2.34, heart at 3.1-3.6 over the foot; the foundation goes 1.9 down into the ground |
| Crown | sits on a tower, 1.75 below the heart, radius 1.8 |
| Crescent | a carved moon behind the star, radius 2.05, for gables, bows, round windows |
| Improvements | 1: a low hoop. 2: twelve blades, low and flat. 3: a small twin star 3.5 over the heart. Never across the white core |

On the island: size .6-1.3 (`SPOTS` in `index.ts`). In the play picture (pitch 48, distance 46) the whole emblem is at least 1/10 of the picture's height.
A door beside it is as high as a hero (1.6) or is not there.

## 3. Palette
| Use | Colour |
|---|---|
| Core | `#ffffff` |
| Glass, from edge to depth | `#b6f0ff` `#2b9bff` `#163fd8` |
| Sun: flame, wedge, rim | `#ffbe3e` `#ffdb5e` `#fff8da` |
| Ink | `#141a5c` |
| Stone, its shade, the inlay | `#f1edf4` `#c4c6e4` `#31408c` |
| **Trim gold: edge, highlight, shade** | `#e9b64e` `#ffe6a0` `#b9783a` |

These are the colours **as seen in daylight**. The towers' metal paint deepens what it is given, so use the surfaces GOLD, GOLD_LIGHT, GOLD_DEEP from `cradle.ts` there; in a level's `Batch` use the surface 'gold' with the hex above.
Trim gold is an edge: under 8 % of what one sees of the thing, never a solid tip, never a plate. White stone carries the form.
The sun's yellow is light, not metal. Do not paint metal with it, and do not put gold right behind it: on a gold wall the disc is lost. Blue, white, green, stone and dark wood all work.

## 4. States: shape first, then colour
| Health | Shape | Colour |
|---|---|---|
| full | whole sun, tall flames, four shards | blue star on gold |
| half | a night shadow slides over the disc, flames lower, two shards lit, two grey | rose star on amber |
| quarter | almost eclipsed, one short flame, one shard lit | ember star on night violet |
| out | no flames, all shards grey, the star has sunk into the bowl | grey stone on night blue |

It must be readable in a grey picture. Do not add bars or numbers to the model.

## 5. Use it, do not rebuild it
```ts
import { Hearth } from '@/view/hearth';
const hearth = Hearth.for(engine, def, groundY);        // place, cradle and size from SPOTS. Or new Hearth(engine, { at, cradle, foot, size, turn })
group.add(hearth.group);                                 // update(dt) { hearth.update(dt); }   onLamp(hp, age) { hearth.health(hp, age); }   dispose() { hearth.dispose(); }
```
- The star brings its own light. Take the old lamp's light away.
- `def.lamp.y` must be the height of the heart: flying monsters aim at it and the camera lifts to it.
- `extra: (c, R) => …` puts more crystal and signs into the same draw call (see `levels/raincity/tower.ts`).
- Free space: a ball of 1.8 x size, 3.4 x size upward, and nothing between it and the play camera.
- Shared pieces: `claw`, `slab`, `band` and the surfaces STONE, STONE_LOW, INLAY, GOLD, GOLD_LIGHT, GOLD_DEEP (cradle.ts); `Crystals` with `gem`, `cluster`, `stroke`, `ring` and `GLYPHS` (crystal.ts). One `Crystals` = one draw call.
- `claw(b, null, …)` is dead stone: for ruins of older Hearths. No star in it.
- A broken lighthouse for any coast: `brokenLight(b)` + `new Beacon(engine, { rock, turn })` (beacon.ts). Heart 5.16 over the rock, size 1.3, beams blue-white, ember red when it fails. Lighthouse Cove uses it.
- An island that has not built its own is lent a bare star by the game. That is a stopgap, not a design.

## 6. Do
- Let the road end at it, with open ground or sky behind the disc.
- Keep it low: the heart at most 5 over the ground at the end of the road. Higher than that and the star is cut off at the top of the picture until the hero stands at its foot (Lighthouse Cove, at 5.2, is the limit).
- Turn the cradle so that two claws stand left and right of the star and none in front of it.
- Let the island's own stone begin below the cradle: pale moonstone on top, local stone under.
- Let what is near it answer: a rim of warm light on the nearest wall, signs that wake.

## 7. Do not
- No second gold, no orange gold, no gold balls or cones on tips.
- No transparent star. The star, sun and flames are opaque; only rays, sparks and beams are see-through, and they start outside the disc.
- No cards with flame pictures (their edges show as lines), no glow sprite over the star, no lens flare.
- No lantern, glass, oil, wick, moth or yellow lamp light. That was the old game.
- No more than four shards. No dust of small crystals round it.
- Nothing in the disc's outline: no ring, gauge or rail across it. The band for poured gold (lamp.ts) lies outside and only while someone pours.

## 8. The name
- `logo(cls)` for a page, `logoUrl(w)` for a canvas, `mark()` for the sign alone (24 px and up). Box 3.6 : 1. Never set the name in a typeface.
- The first H is a plain H: bar at the middle (its centre 45 % up), **open under the bar**, the flame narrower than the gap and wholly above it. The flame is an ornament; if it is removed the word must still read SKYHEARTH.
- Letters `#fffdf6`, feet `#bcd0fb` and `#86a8f2`, side `#ffbf2e`, outline `#0c1330`. Outline is needed on sky, grass and sand.
- Smallest width 110 px. Below that use `mark()`. Keep .5 letter heights free round it.
- Tab icon and seals: star on gold sun in a white crescent, on night blue `#16245c`.

## 9. Render and check
```
node tools/shot.mjs "lab=hearth&day=0.14" out.png --size 1600x900 --step 1.5
node tools/shot.mjs "lab=hearth&show=states" …      also show=steps, show=forms, &hp= &lv= &cradle= &cam=yaw,pitch,dist,x,y,z,fov
node tools/shot.mjs "lab=hearth&level=cove&cam=0,48,39,15.5,4,-9,30&day=0.12" …      on an island, as the play camera sees it
```
With `--views "a;b"` every view must repeat all it needs (`lv`, `hp`, `day`, `cam`).
Before you say done:
1. Shrink the play picture to 320 px wide. The Hearth is the first thing you see, and you can tell star from sun.
2. Look at it by day, at dusk and at night, against sky, water and roof.
3. Make the picture grey: the core is the lightest spot.
4. `hp=1`, `.5`, `.25`, `0`: four different silhouettes.
5. `lv=3`: nothing crosses the white core.
6. Stand the hero at the end of the road in the real game (`level=…&hero=linnea&wave=3&day=0.12&views hero=x,z`): the whole star is in the picture.
7. The name at 160 px wide on sky, grass and night: read it letter by letter.
