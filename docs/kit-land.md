# Landscape kit

Ground, cut slab, plinth, grass, trees, plants, reef, rocks. Everything is procedural, deterministic (`Rng`), instanced and lit by the shared render pipeline.
Reference scene: `src/levels/testbed/art.ts`. Import by path; `src/kit/index.ts` (buildings) does not re-export this kit.

```ts
import { buildTerrain, mask as m, scatter, along, ring } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildGrass, setBend, tread } from '@/kit/grass';
import { plant } from '@/kit/flora';            // trees, bushes, flowers, reef …
import { rocks, cliffLine, verge } from '@/kit/rocks';
```

Lab: `/?lab=land&show=…` with `terrain`, `plinth` (`&strata= &wood=`), `grass` (`&kind=`), `wheat`, `tree:birch,oak`, `plant:poppy,fern` (`&n= &cols= &gap= &lod= &snow= &moss=`), `rock:cliff,stack` (`&tex= &top= &gem=`), `rocks`, `tex` (`&names=rock,moss`), `sprays`. `&t=` 0 day · 0.5 low sun · 0.6 backlight · 0.75 night.

## The painted ground (how it looks and why)

- **Flat colours, drawn strokes, no noise.** A layer is two or three flat tones plus tufts, strokes, stones or cracks drawn by its recipe (`src/kit/terrain/layers.ts`). There is no normal map any more; light reads a calm slope from the field texture, so hills shade in clean steps.
- **Borders are drawn, not blended.** The two highest layers meet in one crisp edge shaped by the lobes of the recipe (tufts for grass, cushions for snow, scallops for sand), with a cool line under the higher one and a light lip on it.
- **Colours**: write what you want to see *in the sun*. The kit stores it a little darker, because the light lifts it. A `tint` turns the hue at two thirds of its strength and never darkens or burns; a `color` replaces the mean and is used nearly as given.
- Grass has wide patches of bluer and yellower green by itself, roads have a darker rim and two wheel tracks that lift like a brush. Do not add noise to get "life": add a drift of flowers, a stone, a third layer.
- `T.map` / `T.rect` is the finished paint seen from above (square roots of linear colour, `uv = (xz - rect.xy) / rect.zw`); grass takes the colour of its feet from it. `T.foot(x, z)` is 1 in the open and lower where things stand.
- **Everything stands on something.** There is no screen-space occlusion; it is painted. Before the first frame the terrain looks once at the finished diorama (whatever hangs in the same root under the scene: batches, plants, rocks, gates, and the ring of every plot), notes what touches the ground and paints two deeper, richer tones around it (`src/kit/terrain/contact.ts`, some 50 ms, no frame cost). You do nothing for it. `mesh.userData.noContact = true` keeps something out (what flies, walks or is a floor), `userData.contact = 0..1` makes it count for less; `T.settle()` prints again after something large was added, `buildTerrain({ contact: false })` leaves the whole search out (a bed under water or ice that nobody sees up close). Batches take `contact: 0..1` for thin poles and flags. A diorama that paves its own ground can ask for the same print: `contact(landOf(def), root, skip)` gives the open sky per cell (Rain City puts it into the free channel of its paving, the Northern Lights into the tracks on snow and ice). Grass and flowers lay their own shade with `T.cover(x, z, r, k)`: a lawn a little, the inside of a corn field the full tone. The alpha of `T.map` is that shade; feet of blades take it with them, tips do not. Plants, rocks and batches carry a dark foot in their vertices.

## Compose a landscape

1. **Shape first.** `def.height` carries 80 % of the picture: one clear high ground, one low, a foreground lip. Steep parts get rock from the `onSlope` mask and bedded ledges by themselves.
2. **Coats of paint**, base first, 3–6 layers. Two tones of the main ground in big `patches`, rock on slopes, something wet or loose along the shore.
3. **Anchor masses**: cliffs and 2–3 groups of large trees, behind and to the sides. Leave the front (+Z) low. Use `tall` in `scatter` so nothing hides the road.
4. **Edges**: every border between two materials deserves a third thing: stones along the shore, stones and tufts along the road (`verge`), ferns at the foot of cliffs, `leafLitter` under trees.
5. **Drifts, not sprinkles**: flowers and small plants with `cluster.amount` 0.8–0.95 and the same `seed` for species that belong together.
6. **Grass last**: it reads the finished terrain layers.
7. **Rest areas**: leave a third of the ground calm.

```ts
export const buildArt: ArtBuilder = ({ def, engine, rng }) => {
  const g = new THREE.Group();
  const T = buildTerrain(engine, def, { layers: [
    { tex: 'grass' },
    { tex: 'dryGrass', mask: m.patches(0.09, 0.3, 0.15) },
    { tex: 'needles', mask: () => 0 },                                 // empty coat: spruces paint it under themselves
    { tex: 'rock', mask: m.onSlope(0.75, 1.15) },
    { tex: 'sand', mask: m.shore(-9, 0.4) },
  ] });
  const big = scatter({ def, rng: rng.fork('spruce'), count: 34, radius: 2.1, tall: 7, avoid: { road: 1.5, plot: 1.4, edge: 1.4 }, cluster: { freq: 0.09, amount: 0.85 }, scale: [0.7, 1.05] });
  g.add(plant(engine, 'spruce', big, { terrain: T }));
  g.add(plant(engine, 'fern', scatter({ def, rng: rng.fork('fern'), count: 90, radius: 0.5, avoid: { road: 0.3, plot: 0.4 }, cluster: { freq: 0.2, amount: 0.9 } }), { terrain: T }));
  g.add(rocks(engine, 'boulder', scatter({ def, rng: rng.fork('rock'), count: 14, radius: 2, avoid: { road: 0.7, plot: 0.6, spots: [{ list: big, r: 1.4 }] }, scale: [0.5, 1.4] }), { top: 'moss', terrain: T }));
  g.add(verge(engine, def, { terrain: T }));                             // stones and tufts gather along the road
  g.add(T.group, buildGrass(engine, def, { kind: 'meadow' }).group, buildPlinth(engine, def, { strata: 'loam', wood: 'walnut' }).group);
  return { group: g, atmosphere: DAY() };
};
```

## Terrain — `buildTerrain(engine, def, opts): Terrain`

| option | meaning |
|---|---|
| `layers` | 1–8 `{ tex, mask?, tint?, color?, scale?, bump?, rough?, glow? }`. `tint` multiplies, `color` replaces the mean colour, `glow` lights the cracks (lava). `bump` and `rough` are kept for old levels and do next to nothing. |
| `road` | `{ tex='road', rut=0.6, soft=0.22, wobble=0.32, aligned, strip, tint… }` along `def.paths`; `rut` = strength of the wheel tracks; `null` = none. `aligned: true` for cobble/paver/planks, `strip` 0..1 = sods of grass between the wheel tracks, 0.12 is a country lane, drawn with the first grass, dryGrass, moss or jungle layer of the level (none = nothing). |
| `plot` | `{ tex='dirt', tint… }` pad under standard plots, `null` = none |
| `ground` | visual height if `def.height` contains bridges or decks |
| `macro` | `{ a, b, amount }` large, slow tint drift (grass follows it) |
| `ledge` | `{ size, k }` bedding steps on cliffs, `null` = smooth (snow, dunes, felt) |
| `shore` | height of water that ends on this ground: the mesh stays truer there, so the line of the water is round on a flat beach on low as well |
| `step` | mesh spacing, default 0.25 |

**Layers**: grass dryGrass moss dirt road cobble paver sand wetSand coralSand pebbles gravel rock sandstone basalt snow ice mud needles leaves jungle tilled felt wood soil clay coral.

**Masks** `(x, z, h, slope, sample) => 0..1`: `onSlope(a,b)` `onFlat(a,b)` `inBand(lo,hi)` `above(y)` `below(y)` `shore(lo,hi)` (height over still water) `patches(freq, cover, soft, seed)` `nearRoad(d)` `nearPlot(d)` `nearEdge(d)` `inHollow()` `onRidge()` `disc(x,z,r)` `box(x,z,hx,hz,rot)` `alongLine(pts,w)`; combine with `all any not times`. Any function of your own works. `sample` has `road along plot edge water ao curv`.

**Methods**: `T.shade(x,z,r,strength)` and `T.shadeBox(x,z,hx,hz,rot)` seat things on the ground (do it for every building); `T.paint('dirt',x,z,r)` paints one of *your* layers; `T.weight('grass',x,z)` reads coverage. Passing `{ terrain: T }` to `plant`/`rocks` does shade and paint for you.

## Slab and plinth — `buildPlinth(engine, def, opts)`

`strata`: `loam forest sand snow ice basalt coral jungle wood`, or your own list (max 5) `{ tex, thick, tint, flat 0..1, out, dry, glow }` from the surface down. `depth` (2.4), `relief` (1; `wood` 0.1: how far the cut bulges and how lobed its borders are), `wood`: `walnut oak ebony mahogany ash painted` (+ `paint` colour), `metal`: `brass silver copper`; `embed: { stones, roots, fossils, stoneTint } | false` (stones, roots and ammonites showing in the cut; on by default, stones take the tint of their bed and skip beds with a `color`), `plate: false` to omit the nameplate. The plate engraves `def.name` / `def.place` and follows the language. Returns `{ group, baseY, tableY, reach }`. The water area draws the water's own cut edge; the strata show the seabed below it.

## Grass and field crops — `buildGrass(engine, def, opts)`

Kinds: `lawn meadow wild wheat barley reeds dune seagrass heather lavender rice stubble`.
Tufts of 4 to 9 broad blades. Their feet have the colour of the ground beneath, their tips are the same paint with more light in it, and the whole meadow is lit by the calm slope of the ground, so it shades as one surface. Build the terrain first. A field (`wheat barley lavender rice`) is a volume: broad dark leaves fill the space under the ears, it is dark inside and ends in a wall, so give its mask a clear edge.

Options: `mask`, `on` (terrain layers it grows on; `[]` = ignore layers), `thin`, `density`, `height` (shorter plants are slimmer and carry smaller heads), `tip` and `dry` (grasses mix them half and half with the lifted ground colour; crops, reeds, dune grass and heather use them as given), `root` (crops only), `head`, `dryness` 0..1, `road` / `plot` clearance, `overhang`, `castShadow`, `slope`, `seed`, `flowers`.

- **Flowers**: `lawn`, `meadow` and `wild` carry drifts of blossoms by themselves, one draw call. `flowers: { colors: ['#fffaf0', '#f7a8c4'], amount: 0.6 }` chooses, `flowers: false` leaves them out.
- **Height** follows the place: short where one walks and around plots, long drifts along road edges and around whatever has called `T.shade` (trees, houses, stones). Call those before `buildGrass`: `T.shade` is for the height of the grass, the dark foot of things comes by itself.
- Field: `buildGrass(engine, def, { kind: 'wheat', mask: m.box(-8, 4, 6, 4, 0.2) })`. Tall crops keep a wider ring free on the near side of every plot, so that its rim stays in sight. Reeds in the shallows: `{ kind: 'reeds', mask: m.shore(-0.4, 0.15) }`.
- **Wind**: bands of lighter grass travel with `uWind` (z = strength, w = gusts). Their way is summed frame by frame, so a level may change the wind at any time.
- **Trails**: `setBend(slot 0..7, x, y, z, radius)` each frame, radius 0 frees the slot (heroes use 0–3; radii over 3 act as one big gust, slot 7 only). Anything else that walks calls `tread(x, y, z, radius, stepX, stepZ)` once per frame. Blades lie down and rise again within some two seconds. Flowers and ferns of the plant kit follow the slots only.

## Plants — `plant(engine, name, spots, opts)`

Drawn like the background of an animated film (`src/kit/trees`, `src/kit/flora`):

- **A crown is a few big overlapping clumps.** Each is one opaque, lumpy shape; its shading comes from the clump and the whole crown, so light and shade stay two or three large areas. Leaves are drawn only where they matter: leaf clusters along the outline, and strokes where light meets shade.
- **Three tones**: `leaf` = body colour, `leaf2` = where the sun sits squarely, and the shade that the shared cel light makes. Parts inside the crown turn cool. Choose `leaf2` lighter and yellower than `leaf`, not just brighter. Give natural leaf colours; the kit cleans them a little (olive goes towards green, autumn colours stay).
- **Outline first.** Every species must be recognisable as a black shape (`sil=1` in the lab). Instances of one tree differ in tilt and proportions, so a few variants go a long way.
- **Small plants** are one clear mark of colour each. Flowers read as drifts, so give them neighbours of their own kind.
- **Cost**: some 1100–1600 triangles for a tree at `lod` 1, 300–900 at `lod` 2, 2–350 for small plants. Shadows are cast by simple stand-ins, at rest, and are drawn once. Every variant is a draw call: `variants` is capped by the quality level (`detail.kinds`), so use one species in large numbers before you add another.

Lab: `/?lab=trees&set=trees|needles|leaves|hot|small|sprays` or `&only=oak,birch`, with `&n= &lod= &day= &snow= &moss= &sil=1 &gap= &per= &cam=yaw,pitch,dist,x,y,z,fov`; it prints the triangles of each plant.

Options: `terrain`; colours `leaf leaf2 bark flower flower2`; `snow` 0..1, `moss` 0..1, `wind` multiplier, `glow` against the sun; `lod` 0 hero · 1 normal · 2 forest (default: the finest that fits a triangle allowance per species, 36 k on High); `variants`, `seed`, `vary` (tint spread), `castShadow`. Heights in units at scale 1. A planting set small (mean scale below 0.88) gets larger leaf clusters by itself, so that its edge can still be seen from the play camera.

| group | names |
|---|---|
| conifers | `spruce` 7.5 · `spruceSlim` 8.5 · `sapling` 2.6 · `pine` 7 (Scots, copper trunk) · `cypress` 6.4 |
| broadleaf | `birch` 6.8 · `birchClump` · `oak` 6.2 · `roundTree` 5 · `apple` 3.6 (`flower` = fruit) · `maple` 3.4 (red) · `cherry` 4.8 (blossom) · `willow` 5.8 · `deadTree` 5 |
| warm | `palm` 6 · `datePalm` 5.6 · `jungleTree` 8.6 (buttresses, lianas) · `bamboo` 6.4 · `banana` 2.6 · `treeFern` 3 |
| bushes | `bush` 1 · `laurel` 1.2 · `azalea` 0.9 · `berryBush` 1 · `hedge` 2 long, 0.85 high along X · `hedgeLow` |
| foliage | `fern` 0.6 · `fernTall` 0.95 · `monstera` 1 · `elephantEar` 1.3 · `bromeliad` 0.45 |
| flowers (one spot ≈ 0.7 u drift element) | `poppy daisy buttercup cornflower windflower tulip iris lupin foxglove` · `sunflower` 1.7 (faces +Z; keep `rot` small) |
| mushrooms | `amanita` 0.4 · `mushroom` 0.25 |
| water's edge | `lilyPads` · `waterLily` (place at y = waterY) · `lotus` 1.1 · `cattail` 1.6 |
| dry | `saguaro` 3 · `barrelCactus` · `pricklyPear` 1.1 · `agave` 0.7 · `aloe` 0.4 · `dryTuft` 0.5 |
| crops | `corn` 2 · `pumpkin` · `cabbage` |
| litter | `leafLitter` · `petals` · `twigs` · `cones` · `mossCushion` |
| climbers | `ivy` 2.2 × 2.4 panel (y = 0 at the foot) · `ivyHang`, `lianas` (y = top edge). Local +Z faces away from the wall: `rot = atan2(nx, nz)` |
| reef | `kelp` 6 · `staghorn` · `fingerCoral` · `brainCoral` · `tableCoral` · `fanCoral` · `tubeSponge` · `anemone` · `starfish` · `shell` · `urchin` |

Autumn: `plant(engine, 'birch', s, { leaf: '#c08a2a', leaf2: '#e0b84a' })`. Snow-laden: `{ snow: 0.8 }` (it lies in one piece on clumps and boughs, the tips of the leaves stay green; 0.35 a dusting, 0.55 a winter wood). 

### Your own species

`definePlants({ millStaur: { build, variants, h, shade, floor, vary, sink, lean, tilt, bend } })` registers a name for `plant()`. Prefix it with your level id. `tilt` (rad) leans and stretches every instance a little differently. `build({ s, r, lod, col })` sculpts one variant around the origin, foot at y = 0:

```ts
build({ s, r, lod, col }) {
  s.swayTop = 3; s.swayAmt = 0.1;                                          // the whole thing leans 0.1 u at y = 3
  s.use({ bark: 'barkOak', size: 1.1 }); s.tint = col('bark', '#c0b4a8');  // drawn bark, units per tile
  s.tube([[0, -0.1, 0], [0.1, 1.5, 0], [0, 3, 0]], (t) => 0.15 - 0.1 * t, { sides: [11, 8, 6][lod], rng: r, lump: 0.05 });
  s.crown(r, [                                                             // big, middle, small; they must overlap
    { c: [0, 3.2, 0], r: [1.0, 0.8, 1.0] }, { c: [0.9, 2.8, 0.2], r: [0.6, 0.5, 0.6] }, { c: [-0.7, 2.7, -0.4], r: [0.5, 0.4, 0.5] },
  ], { spray: 'oak', size: 0.6, cells: [4, 3, 2][lod], dense: 0.6, leaf: col('leaf', '#5a9a40'), sun: col('leaf2', '#b0d050') });
  s.use(null); s.rough = 0.8; s.tint = col('flower', '#e03a2a');           // plain flat colour
  s.blob([0.3, 2.3, 0.8], [0.08, 0.08, 0.08], { seg: 6, rings: 4 });
}
```

| shape | for |
|---|---|
| `crown(r, puffs, opts)` | everything leafy. A puff has `c r` and optionally `leaf sun lump flat box` (`box: 0.8` = clipped hedge). `hang` −1..1 turns the leaf clusters down or up, `dense: 0` leaves them out (moss), `ground` cuts away what lies below, `whole` 0..1 = how much the crown shades as one shape |
| `tier(r, c, opts)` | one drooping skirt of a conifer: boughs, fringe, snow ledge |
| `leaf(p, out, spray, size, opts)` | one drawn cluster that turns to the viewer, 2 triangles; `inner: 1` = hangs free in the air |
| `card(base, dir, up, w, l, opts)` | a drawn frond or leaf lying where you say, bending along its length |
| `tube blob petal blade bloom dish` | solids. `blade` = grass or reed, `bloom` = ring of petals with 2–3 triangles each, `dish` = eye of a flower, spot, shallow cup |
| `v tri quad move` | by hand |

Brush state: `tint sun ao trans rough flutter branch phase snow` (`sun` = second colour of solids and cards where the light hits squarely). Keep `rough` at 0.7 or more on leaves, below that the cel light puts a hard glint on them.
Sprays: `broad oak birch laurel jungle maple blossom spruce fir fringe pine cypress willow palm bamboo fern ivy clover kelp fan monstera heart paddle lily shield spire straw`; strokes inside crowns `mLeaf mNeedle mPetal`; bark `barkOak barkPine barkBirch barkPalm barkSmooth barkCoral`. They are painted in `src/kit/flora/sprays.ts` (one array of 40 pictures, a few are free). Helpers `limb`, `foliage`, `vine` come from `@/kit/trees`.

Leaves and petals in the air belong to the weather (`LevelArt.weather`, kinds `petals` and `leaves`).

## Rocks — `rocks(engine, name, spots, opts)`

`boulder` 0.95 · `boulders` group 1.4 · `slab` · `stone` 0.22 · `rubble` · `cliff` 3.4 wide × 3 high (local +Z faces out) · `ledge` 2.7 × 1.3 · `stack` 5 · `pillar` 7.5 (karst) · `arch` 3.3 · `columns` 2.4 / `columnsLow` (basalt) · `crystal` 1.6 · `shard` 2.6.

Options: `tex` any terrain layer (`rock sandstone basalt coral ice`…), `tint`/`color`, `scale`, `top` layer lying on it (`moss snow sand grass`…) with `topAmount` 0..1, `wear` dry-brushed edges, `glow` in the cracks, `gem` colour for crystals and ice, `wild` random squash, `lod`, `seed`, `terrain`. A spot may carry `sx sy sz`.

Stones are cut in few large planes: light warm crowns, cool flanks, one tone per plane and per block, a drawn rim under moss and snow.

`cliffLine(engine, pts, { height, foot, low?, …rock options })` sets overlapping cliff units along a polyline; the open air is on the right-hand side of the direction of travel seen from above.

`verge(engine, def, { stones, tufts, plants, stone, path, keep, terrain })` dresses every road edge in one line: stones in drifts plus tufts (`plants: ['dryTuft', 'fern']`). Stones stay under 0.35 u and lie outside the walking line.

## Placement

`scatter({ def, rng, count, radius, avoid: { road, plot, collider, edge, lamp, spots }, mask, cluster: { freq, amount, seed }, scale, slope, water: [lo, hi], tall, area })` → spots. Plants standing in water need `water: [-0.6, 0.1]`.
`along(def, rng, { every, off: [from, to], side, jitter, scale, path, chance })` along road edges, never on the kerb of a plot. `ring(def, rng, { every, inset, scale, mask })` around the slab. A spot by hand: `{ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r: 0.3 }` (`r` picks the variant).

Large things (trees, boulders over ~0.8 u, cliffs) that heroes should not walk through need colliders in `def`.

Snow or moss on trees and rocks (`snow`, `moss`, `top`) has a matching switch for buildings and towers: `setWorldTop('snow', 0.8)`, see docs/kit-build.md.

## Cost guide (measured with `tools/cost.mjs`, wave 7 of a real game)

| thing (cove / mill) | low | medium | high |
|---|---|---|---|
| terrain, 1 call | 46 k / 41 k | 58 k / 55 k | 70 k / 70 k |
| meadow of the level | 38 k / 33 k, 2 calls | 79 k / 79 k, 5 calls | 151 k / 117 k, 11 calls |
| wheat of the mill, without its shadow | 67 k | 156 k | 267 k |
| cut, stones in it, wood | about 30 k | 43 k | 52 k |
| whole frame, all passes | 0.57 / 0.60 M | 0.83 / 0.89 M | 1.28 / 1.28 M |

A blade is 3 triangles (5 on high, 7 on ultra), an ear about 15: heads cost more than leaves, so keep wheat, barley, heather and lavender to part of a slab or set `density`. Meadow over the whole testbed: 0.24 M on medium.
Ground textures are 256 to 512 pixels per layer plus a 128 pixel one for relief, and only the layers in use are kept.

| plants and stones | triangles | draw calls |
|---|---|---|
| tree lod 0 / 1 / 2 | 2–5 k / 1–2 k / 0.4–1 k (bamboo 8 k / 4 k / 0.7 k) | 1 per variant, plus 1 in the shadow pass |
| flower clump lod 0 / 1 / 2 | 1–2 k / 0.5–0.8 k / 0.15–0.5 k (lupin more) | 1 per variant |
| boulder / cliff unit | 0.2–0.3 k / 1–4.5 k | 1 per variant |

Cut draw calls with `variants: 2`; cut triangles with `lod: 2`. Rough ceiling per level: 60 large trees, 250 small plants, 60 rocks.
