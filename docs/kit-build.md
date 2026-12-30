# Building kit (`@/kit`): catalogue

Materials, geometry, buildings, props. Trees, rocks, terrain, grass and plinths are in `docs/kit-land.md`, water in the water kit's doc.
See everything: `/?lab=kit&show=materials | geo | roofs | walls | structures | houses | props | critters` with `&day=0.12&cam=yaw,pitch,dist,x,y,z,fov`. Night is `day=0.75`.
Every function is type-documented: hover it, or open `src/kit/build/*.ts`, `src/kit/props/*.ts`.

## A beautiful house in 30 lines

```ts
import { Batch, house, porch, fence, gate, jetty, firewood, bench, laundry, lantern, cobbles, barrel, flag } from '@/kit';

const b = new Batch({ seed: 'harbour', ground: def.height });          // one Batch for the whole diorama
b.at([6, def.height(6, -4), -4], 0.35, () => {                          // local frame: position, yaw (0 = facing +Z)
  house(b, {
    w: 5, d: 4, h: 2.4, kind: 'clap', color: '#a8422f', trim: '#efe8d8',
    foundation: 0.35, footing: 0.8,                                     // plinth, and how far it goes into a slope
    front: { door: { x: 1.2, glass: true, color: '#2f5a55' }, windows: [{ x: -1.2, flowers: true, shutters: '#2f5a55' }] },
    left: { windows: 1, attic: { round: true } },
    roof: { cover: 'slate', rise: 2.3, sag: 0.08, wear: 0.4, finial: 'spear' },
    dormers: [{ x: -1 }], chimney: { x: 1.6, kind: 'brick', pots: 2 },
  });
  firewood(b, { at: [-2.9, 0, 0], rot: -Math.PI / 2, roof: 'shingle' }); // the life around it matters as much as the house
  bench(b, { at: [-1.2, 0, 2.6] }); barrel(b, { at: [2.2, 0, 2.4], open: true, fill: 'apples' });
  laundry(b, [-2.6, 1.7, -2.6], [-5.6, 1.7, -3.4], { poles: true });
  fence(b, [[-4, 4.4], [0.6, 4.6]], { kind: 'picket' }); gate(b, { at: [0.7, 0, 4.6], open: 0.7 });
  cobbles(b, [[1.2, 2.3], [1.3, 4.6]], { w: 1.1 }); lantern(b, { at: [2.3, 0, 4.4], kind: 'post', swing: true });
});
const built = b.build(); group.add(built.group); built.install(engine);  // install registers the lights
for (const [x, y, z] of built.anchors.smoke ?? []) smoke(x, y, z);       // your vfx emitter
// every frame: built.update(dt, t, night)
```
What makes it look expensive: **vary** (seed, wear, colours a little off each other), **lean and sag** (`sag`, `rot`), **layer** (house → porch → clutter → plants), leave **one hero detail** per building, and give each building **1–2 real lights**, not ten.

## Batch: one draw call for everything opaque

| | |
|---|---|
| `new Batch({ seed, ground, ao, jitter })` | `ground: (x,z)=>y` gives contact shadows and lets fences, walls and cobbles follow the land. `null` = floating |
| `b.at(pos, yaw \| [rx,ry,rz], fn)` | nested local frame |
| `b.add(geo, surface, { at, rot, scale, color, jitter, wear, top, tex })` | one part. `jitter` = random tint, `wear` ±, `top:'none'` = never dusted with snow |
| `b.node(name, pos, rot, fn, anim?)` | part with its own pivot, `anim(obj, t, dt, night)` runs in `built.update`. Costs one draw call each; `built.nodes[name]` |
| `b.instanced(places, fn)` | same model many times: 1 draw call, no extra memory. Use from ~8 copies of a heavy model |
| `b.light(pos, { color, intensity, radius, night, flicker, priority })` | `night: 1` (default) = only after dark, `0` = always |
| `b.anchor(name, pos)` | named point → `built.anchors[name]: [x,y,z][]` in batch space |
| `b.build()` → `Built` | `group, nodes, anchors, lights, tris, update(dt,t,night), install(engine, parentMatrix?), dispose()` |

Typical cost: 200k triangles ≈ 0.5 s to make + 0.3 s merge and AO bake (software-rendered test machine), **1 draw call** opaque + 1 each if you use cloth, windows, glass, nets. Many small Batches are fine for things that must move or load separately.

## Surfaces

`b.add(g, 'wood.paint', { color: '#a8362a' })` or on a plain mesh `mat('brass', { scale, color })`. `color` replaces the preset colour. Paint chips to wood, patina to copper, and so on along the edges; `wear` in `b.add` shifts it.

- **Wood** `wood .light .dark .walnut .varnish .tar .old .rough .drift` · `wood.paint .new .worn` · `log .old .tar` · `bark .dark` · `birch` · `shingle .old .tar` · `cork` · `wicker`
- **Stone** `stone .dark .warm` `sandstone limestone basalt granite` `rock .warm .dark` `marble .dark` `mortar` `wall.ashlar .rubble .brick` `cobble gravel brick` `plaster .old` `mudbrick concrete asphalt` `slate .green .purple` `terracotta .glazed`
- **Ground** `sand dirt grass moss snow ice thatch .old straw coal`
- **Cloth, paper** `linen canvas silk felt knit leather rope .dark paper cardboard`
- **Metal, gloss** `brass .polished gold copper .patina steel tin iron .rusty rust` `enamel .worn lacquer ceramic bone coral`
- **Light** `glow` (bulbs, day dim / night bright) `glow.paper glow.fire glow.always` · `matte`

`setWorldTop('snow' | 'moss' | 'sand' | 'dust' | 'ash' | 'grass', 0..1, color?)` lays it on every upward face in the scene, towers and heroes' plinths included. Slopes steeper than about 45° stay mostly bare: give roofs their own `snow: 0..1`.
**Glass:** `b.add(g, 'matte', { bucket: 'glass', color: '#3d5a3a', data: [0, 1, 0, 190] })` refracts what is behind it. Last number = how strongly the tint absorbs, 0–255; without `data` you get a light tint.
Own preset: `b.add(g, ['wood.paint', { wear: 0.8, gloss: … }], …)`.

## Geometry (returns `Geo`, chain `.move .rot .scale .warp .bend .merge .paint .smooth`)

`box(w,h,d,{bevel,wobble,taper,bow,skip,grain})` 44 tris · `beam(from,to,w,h)` · `log(len,r)` · `prism(poly,h,{top})` · `hexa(8 corners)` · `convex` · `extrude(outline,depth,{holes,bevel})` · `stone(w,h,d,{round,cuts})` loose stone 48 · `faceStone(w,h,d,{cut})` masonry seen from +Z 26–40 · `lathe(profile,seg,{shape,crease})` · `cyl ball ring` · `tube(points,r | t=>r)` · `rope(a,b,r,sag)` · `coil(R,r,turns,layers)` · `chain(a,b,{link,sag})` · `sweep(profile,path)` · `sheet(nu,nv,(u,v)=>[x,y,z],{thick,sway})` cloth, bent metal, leaves; `sway:(u,v)=>[dx,dy,dz,amount]` makes it blow in the wind · `catenary`.
**Grain** runs along the long axis (`grain:'y'` to force). Outlines are counter-clockwise. Bevels catch the light, so never use raw `BoxGeometry`.

## Buildings

Every function: `(b, opts)`, opts take `at` and `rot`. Origins are in the comments. Front is +Z.

| Function | Notes (tris) |
|---|---|
| `house(b,{w,d,h,kind,color,trim,roof,front,back,left,right,foundation,footing,stilts,upper,chimney,dormers,window,door,corner,ridge,lights})` | whole house (16–33k). `ridge:'z'` = gable to the front. `upper:{kind,h,jut}` second floor. `stilts:{h,depth:(x,z)=>y,water}`. Anchors `door`, `smoke` |
| `storey(b,{w,d,h,kind,front…})` | four walls only: stack them for towers and odd plans |
| `wall(b,{w,h,kind,gable,openings,thick,size,wear,both})` | kinds: `plank clap log timber plaster stone brick ashlar` (30–2.4k per 5 m) |
| `window(b,{w,h,panes,frame,arch,round,shutters,ajar,flowers,lit,glow,style,light,surround,proud})` | 360. Curtained, warm and slightly flickering at night. `style:'shop'\|'church'`. `proud:true` when the wall has no opening behind it |
| `door(b,{w,h,style,color,arch,glass,open,step})` | `plank panel double dutch`, 640. `open: 1.2` shows a lit room |
| `gableRoof(b,{w,d,rise,cover,overEave,overGable,sag,curve,lift,barge,ridge,finial,snow,wear,color,accent})` | origin at wall top, ridge along X. Covers: `shingle slate scale tile barrel thatch turf plank metal` (3–16k for 5×4). `curve:.35` bell-cast, `.7` with `lift:.5` East Asian. `finial:'dragon'\|'cross'\|'spear'\|'ball'`. `snow: 0..1` = thick blanket with icicles |
| `hipRoof(b,{…,ridgeLen,cut})` | four slopes; `cut` leaves a flat top for stacked pagoda or stave tiers |
| `coneRoof(b,{r,h,flare,sides,profile,cover,finial})` | spires, onion domes (`profile:[[r,y]…]`), anchor `vane` |
| `leanRoof(b,{w,d,drop,cover})` | sheds, porches |
| `tower(b,{r,h,taper,kind,windows:[{a,y}],door,roof,battlements,band})` | curved courses of single stones (15–17k), anchor `top` |
| `chimney dormer porch balcony` | `porch(b,{w,d,y,top,cover,rail})` 4.4k, origin on the wall at ground level |
| `roofLine(roofOpts)` | `(x)=>y` under the roof, for `wall({ topLine })` below curved roofs |
| `lay(b, slope, {cover})` | cover any surface `P(u,v)`; `snowOn` likewise |

## Structures

| Function | Notes |
|---|---|
| `fence(b, [[x,z]…], {kind,h,color,ground,wear})` | `picket rail plank wattle skigard rope iron`, 150–860 per metre |
| `gate railing(b,from,to,{kind}) stairs(b,{rise,w,kind,rail}) ladder` | stairs climb toward −Z |
| `deck(b,{w,d}) stilts(b,{w,d,depth,waterline}) pile` | top at y=0; piles go dark, weedy and barnacled below the waterline |
| `jetty(b,{len,w,depth,water,rail,lantern,ladder,clutter})` | from the origin toward +Z, deck at y=0. Anchor `moor` |
| `plankBridge(b,{len,w,rise,rail,color})` · `stoneBridge(b,{len,w,rise,drop,arches})` · `ropeBridge(b,{len,sag})` | along X, centred, deck ends at y=0. **Walkable height:** `bridgeY(x,len,rise)` (rope: −sag·(1−(2x/len)²)) in `def.height` |
| `cobbles(b, pts, {w,size,edge,ground})` | single stones; ~1.1k per metre at 2.6 m width, so use it for squares and approaches, not every road |
| `stoneWall(b, pts, {h,t,cap,ruin,ground})` | dry stone; `ruin:.8` collapses parts |
| `pillar(b,{h,r,kind,broken,surface})` | `fluted round square`, `broken:0..1` drops rubble |
| `lantern(b,{kind,h,color,glow,light,swing})` | `hang wall post street paper stone candle`. `light:0` = glows without an engine light |
| `bunting(b,from,to,{kind,colors})` | `flags lanterns bulbs` |

## Props

`barrel{open,fill,lying}` · `crate{open,fill}` · `sack{open}` · `bucket{kind}` · `pot{kind,surface,plant}` · `shrub{r,blossom}` · `cabbage bottle fish` · `firewood{w,h,roof}` · `choppingBlock axe tool{kind}` (`spade rake broom fork oar pick`) · `wheel cart{load,canopy}` · `haystack{pole}` · `well{cover}` · `bench{kind,back}` `table{cloth,round}` `stool` · `awning{w,d}` `stall{goods,color}` · `sign{kind,icon}` (`wall post board arrow`; `fish mug anchor star key bread boot moon arrow`) `icon` · `bell{kind,ring}` · `anchor{chain}` · `net{from,to | heap}` `trap` · `rowboat{len,color,stripe,oars,upturned}` · `laundry(b,from,to)` · `flag{kind,pattern,icon}` (`rect pennant swallow banner`) · `vane{kind}` · `statue{kind}` (`toad cat bear obelisk ball`) · `clutter{kind}` (`quay farm market`).
Most are 150–1500 tris; `well stall rowboat clutter` 6–7k.

## Living things

All need `built.update(dt, t, night)` every frame. Coordinates are batch-local; they do not react to heroes or pests.

| Function | Notes |
|---|---|
| `flock(b,{at:[x,height,z],kind,n,r,dy,speed})` | circling birds that flap, glide and bank: `gull crow pigeon swallow crane parrot bat`. 3 draw calls per flock |
| `bird(b,{kind,look})` | standing: put them on ridges, posts, bollards |
| `wanderers(b,{at,kind,n,r,ground})` | `hen duck sheep` strolling, stopping, pecking or grazing. For ducks pass `ground: () => waterY`. 2 draw calls |
| `shoal(b,{at:[x,depth,z],n,r,len,colors})` · `butterflies(b,{at,n,r,color})` | 1 and 2 draw calls |
| `cat(b,{pose:'sit' \| 'sleep',color})` · `smallfry(b,{kind})` | cat turns its head, flicks its tail, breathes. `frog snail hedgehog` stand still |
| `swarm(b,name,n,parts,pose)` | make your own: rigid parts, `pose(i,t,part,matrix)` each frame |

## Rules of thumb

- Budget a diorama at 300–600k triangles from this kit; spend it near the path and on two or three landmarks.
- Sizes: hero 1.6 tall, door 1.95, road 3 wide, cottage 4–6 wide.
- Kit lights are cheap logical lights (the engine picks the most important ones): put `priority` 1.5 on the landmark's.
- Overlap parts by a centimetre or two instead of letting faces coincide (coplanar faces flicker).
- Prefer muted colours with one saturated accent; tints are multiplied into detailed textures and read stronger than the hex value.
