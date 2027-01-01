# Style: the floating island and the sky

For everyone who makes an island, an islet, a ruin, a rock, a tree, a waterfall or a cloud, and for everyone whose model stands on one.
Code: `src/kit/island/**` (the parts), `src/kit/plinth/index.ts` (puts an island under every level), `src/render/backdrop.ts` + `painted.ts` (sea of clouds and sky), `src/levels/cove/isle.ts` (the best example: numbers only).

## 1. What it is
**A mountain turned upside down, broken off in calm weather.** Warm and green on top, cool and violet below, one clear lowest point, water that falls until it is cloud.
The island carries the picture but never leads it. Order of value at play distance: heroes and monsters, tower tops, the Hearth, road, plots, **clouds last**.

## 2. Shapes and proportions
| Part | Measure |
|---|---|
| Outline from above | never a rectangle. 3-5 outcrops of 2-6 units and a few bays, different on every side, corners always rounded off. No straight run over 8 units |
| Outcrop | 8-14 wide, 4-6 out, one shoulder higher than the other; between two large ones a small one (5 wide, 2-3 out) |
| Lip stones | three sizes side by side, 4 : 2 : 1, never two of a size in a row; the height of the rim varies .5-1.5 |
| Keel | ONE, off the middle, opposite the heaviest building. Depth 50-70 % of the island's width. It tapers evenly to a point |
| Lesser points | two, about 1/2 and 1/3 as deep, never on a line with the keel. Everything else stays short |
| Flank | blocks about 3 : 1.5 : .7 wide in uneven groups. At least a third of it is large calm faces |
| Crystals | rooted 30 % in the stone; one leader at least 1.5 x the next, uneven angles, always pointed. On 2-3 points and in 2-4 veins. All other points bare |
| Waterfall | 2-7 wide, bends out over the lip, 3-4 clear bands of blue, white at most 30 %. Fades over its last third into its own cloud. Nothing below it |
| Islet | radius 3-6, egg-shaped, root 1.9 x radius, its top 3-18 units UNDER the level's ground so that it hides nothing |
| Trees on edges | 2-3.5 high, leaning outward with the wind. One per outcrop, not a row |
| Doors, steps, rails | made for a hero of 1.6, or left out |

Each islet has ONE idea: ruined gate (`arch`), two with a rope bridge (`twin`), needles and crystal without green (`bare`), one that gives its water away (`fall`), a far tower (`tower`).

## 3. Palette
| Use | Colours |
|---|---|
| Rock, from turf to tip (loam) | `#dfccb4` `#a08fb6` `#444e9e`, dark beds `#8672a4` |
| Slate, sand, snow, jungle, basalt | `ROCK_LOOKS` in `rock.ts`. Always warm above, lilac in the middle, blue below |
| Turf, shade and sun | `#4f8a46` `#84a359`. Close to the meadow beside it, never brighter |
| Moss on stone | `#528a48` `#84a359`; on basalt rust and ash `#5e3440` `#94504a` |
| Creeper flowers | one colour per island. Cove `#f2a0c8` |
| Water that falls | `#c9fbea` `#62dce0` `#2a9cd8` |
| Crystal (aether) | `#1a62c4` `#27b9ea` `#b8fff4`; other hues in `CRYSTAL_HUES` |
| Pale masonry | `#efe6e0`, shade `#b9aebe`. Roofs `#3a66b8` `#b0485e` |
| Iron chain, rope and wood | `#8d86a8`, `#8d6350` |
| Gold | `#e9b64e`, edge `#ffe6a0`, shade `#b9783a`. Thin edges only, under 8 % |

The cel light makes colours lighter and stronger than the hex: a turf of `#bccb54` comes out neon. Take the picture, then choose.
Blue-white crystal in curved claws with gold and a four-pointed star is the Hearth's sign. Crystals here stand in bare rock, without claws and without gold.

## 4. Light
- Everything that hangs takes its light from `hang.ts`: the underside is lit from the side and a little from below by the clouds, so it is never black. Use `hangUniforms` + `HANG_FRAG` for a new material.
- Day: sun warm, shade blue-violet. Dusk: the light is still rose and still falls, the shade is a clear violet, never brown, and the road is the brightest line on the ground.
- Night: crystals, falls and windows keep a light of their own. Stars come in three sizes, the largest with four points.

## 5. Clouds
- Two tones, no more: lit tops and the shade of the hour (`uPkShade`: blue by day, lilac at dusk, rose in the forge). Never a fixed blue. Large shapes; nothing smaller than 3 % of the picture's width.
- Light from above and a little from one side: one shady belly for each cloud, not one for each lobe. Only the foot may be as blue as the sky; higher up it looks like a hole.
- Seen from the side they are white towers with scalloped edges. Under the board (steep camera) they keep half that contrast and sink into the shade. The board must always have more contrast than the clouds.
- Every cloud, near or far, is painted by `pkCloud` or `pkBank`. Single clouds come from the strip (`PUFF_CELLS`). No soft balls, no noise smoke, no cloud between camera and road.
- What is far away ends with `c = mix(c, pkAir(dir), pkHaze(distance))`.

## 6. How to use the parts
Every level: `buildPlinth(engine, def, { strata: 'loam', island: ISLE })`. Put `ISLE` in `isle.ts` of the level, numbers only, so that it can be looked at without a browser.
```ts
export const ISLE: IslandOpts = {
  look: 'loam', crystal: 'aether', turf: ['#4f8a46', '#84a359'], bloom: '#f2a0c8', depth: 38,
  peaks: [{ x: -17, z: 3, h: 38, r: 19 }, { x: 13, z: 6, h: 20, r: 12 }, { x: 22, z: -11, h: 14, r: 9 }],   // keel first
  outcrops: [{ x: -30, z: -5, w: 15, out: 6.2, drop: 0.4, tree: 2.9, lean: 1 }, …],   // tree, crystal, lantern, spire or arch: one of them
  falls: [{ x: 4, z: 23, width: 7 }], veins: [[-16, 26]], islets: [{ x: 41, y: -4, z: -14, r: 4.4, tree: 2, chain: true }],
  bays: [{ x: 4, z: 30.4, r: 7.6 }],              // only where nobody can walk; needs trim: [land.group, water.group] in art.ts
  dress: (k) => { … },                            // more in the same five meshes: k.rocks, k.paint, k.crystals, k.spill, k.air
};
```
- What you leave out is worked out from the outline, but the four sides of a good island have been chosen by hand.
- An island with all its islets is FIVE draw calls. Put new things into the same collectors; never add a mesh for a rock, a lantern or a chain.
- Set things by `rocks.top(x, z)` and `rocks.touch(from, dir)`, never by guesswork: nothing may float above the stone or sink into it.
- `moss` below 0 makes a calm face (few beds and cracks). Use it on everything over 4 units wide.
- `bob`: everything that stands on an islet has the same number as the islet.
- Dead land: `trees: 'snag'` and `turf: false` (forge).
- Budget for a whole island: 110 k triangles at high, 50 k at low. Check with `--perf`.

## 7. Do and don't
| Do | Don't |
|---|---|
| let turf run out over the stone and hang in tatters | a green strip of even width along the edge |
| bare stone for a third of every outcrop | moss in small spots all over |
| one story per side: gate, needles, lone tree, lantern | a tree, a crystal and a lantern on the same ledge |
| roots and creepers in bunches, long beside short | a fringe of equal lengths |
| a few loose stones under the largest gaps | a ring of pebbles round everything |
| let a fall end in cloud above the sea of clouds | a fall that can be seen to stop, or one behind a plot |
| stone that goes at least .5 down into the ground | stones that come up through a river bed or the sea |

## 8. How to render and check
```
node tools/shot.mjs "lab=level&level=cove&q=high&day=0.12&cam=33,10,85,1,-12,0,43" out.png --size 1600x900 --step 3 --perf
  --views "day=0.1&cam=0,46,39,0,0,18;day=0.1&cam=-18,46,39,-22,0,12;day=0.6&cam=0,48,46,0,0,4;day=0.78&cam=-18,6,86,0,-11,0,42"
```
1. **Black shape** from above and from the front: does the outline say island, or tray? Is there one lowest point?
2. **Play distance** (`cam=x,46,z+21,x,0,z`): edges left and front, where the player looks all the time. Half close your eyes: the road leads, the clouds are gone.
3. **From the side and from below**: no sky between the stones, no flat wall, no stone in front of a fall.
4. **Four hours**: .12, .44, .60, .78. Then `q=low`: same shapes, half the triangles.
5. `npx vitest run tests/kit.test.ts tests/land.test.ts tests/cel.test.ts tests/game-load.test.ts` and `node tools/check-level.mjs <level>`.
