# The twelve dioramas — direction

Every diorama must pass the **stop-scrolling test**: a still from it, posted without context, makes people ask whether it is a photo of a real model.

## Shared layout rules (gameplay)
- Slab ≈ 60×52 (rect, r≈3) or circle r≈29. Camera looks toward −Z from the +Z side, ~48° down, dist 46. **Tall things at the back/sides; nothing taller than ~3 u in front (z > +8) of a road or plot.** Leave sightlines to every road metre and plot from the default camera.
- Road length spawn→Lamp 75–110 u, width ≈ 3. 1–3 ground paths, 1–2 air paths. Paths start inside a gate that looks at the camera (see "Gates" below). Roads loop close to themselves so one plot can cover two passes, but keep ≥ 5 u between separate road centre lines unless crossing/merging.
- 14–20 plots: std plots 2.8–5 u from a road centre line, ≥ 3.4 u from each other, flat ground (you flatten `height` around them), 2–4 `path` plots on straight pieces of road (use `pathPlot(paths, i, s)` from `src/levels/helpers.ts`; also see `gridHeight`, `shapeGround` there and `testbed/def.ts` as an example), 2–4 `high` bonus plots on knolls/terraces/roofs. Cluster in 3–4 "neighbourhoods", so the player has to move.
- Everything between is walkable, unless there's water deeper than 0.6 u, cliffs, or buildings (colliders!). The hero must be able to reach every plot and mechanism; no dead-end mazes; gaps ≥ 1.6 u.
- `height()` must be smooth where walked (slope < 40°) and cheap: cache or closed form. Bridges/decks return deck height.
- Verify with `node tools/check-level.mjs <id>` (plan PNG + automatic checks). Zero errors before the art is final.

## Shared art rules
- One landmark silhouette, 3 planes of depth, 60-30-10 colour with one accent. Density around the road, calm on it.
- ≥ 5 small ambient animations, ≥ 1 tiny story detail to discover (a cat on a roof, a lost mitten, a fisherman asleep). ≥ 1 joke for people who zoom in.
- Day arc with ≥ 5 AtmoKeys: every key deserves its own postcard. Night: windows and lanterns lit (`night`), readable road.
- The Lamp is a focal point at all hours, animated by `onLamp`.
- Edges of the slab are part of the art: strata, water cut like resin, roots, things hanging over the edge. The plinth matches the mood.
- 3 `beauty` shots per diorama (hero wide, low macro with foreground blur, detail/story). Shot 0 becomes the cabinet preview.

---
## Shelf I — Norden
### 1 `cove` — Lighthouse Cove / Kystfyret
Tiny Lofoten-ish fishing village. **Sea on the right and front-right**, crescent sand beach, waves that really crash on skerries and run up the beach. White-and-red **lighthouse on a rock headland back-right** (Lamp = lantern room; the road ends at its door), sweeping volumetric beam at night. Red *rorbuer* on stilts around a small harbour on the left/front-left, jetties, smacks bobbing (`water.heightAt`), stockfish racks, nets, gulls, turf-roof boathouse, birch and heather on lichen-grey rock.
Road: in from back-left over a heather hill → past the cabins → along the beach (the **low road**, 0.35 u above still water) → up the headland causeway. One path. Mechanism `tide` "Spring Tide / Springflo", *periodic*: the sea draws back, then a big set washes over the low road (water.surge): burst + slow + push. Palette: falu red, white, slate sea, grey-green, accent oilskin yellow. Fog-soft morning → crisp noon → gold → blue hour → starry night with beam. Roster: silverfish, beetle, dustbunny, moth; mini stag; boss spider. 10 waves. threat 1.
### 2 `mill` — The Mill / Kornmølla
Late summer. **Great windmill on a knoll at centre-back** (Lamp in the cap window/door), sails turning, creaking shadows sweeping across **rolling wheat** in gust waves. Patchwork of wheat, poppies, stubble with stooks; mill stream with **water wheel** and stone arch bridge; whitewashed farmhouse, red barn, hay cart, scarecrow with a crow on it, laundry, beehives, sunflower row.
Roads: two entries (back-left, front-right) merging at the stone bridge, spiralling half a turn up the knoll. Mechanism `gust` "Let Go the Brake / Slipp bremsen", interact at the mill's brake rope: sails spin wild, a gust flattens the wheat and pushes everything back 4 s. Palette: gold, whitewash, cornflower sky, accent poppy red. Dewy morning → high noon with cloud shadows → very long golden hour → harvest-moon night with fireflies. Roster adds ant, pillbug; mini hornet×3; boss mouse. threat 2.
### 3 `stave` — Stave Church Pines / Stavkirkeskogen
Old Norwegian forest. **Tar-black stave church with dragon heads and stacked shingle roofs** in a clearing back-centre (Lamp glows through the door and carved arcade). Towering spruces with **god rays** slicing through morning mist, moss over everything, granite boulders, fern beds, amanitas, a dark tarn with lily pads and a brook, rune stone, graveyard with leaning crosses, stabbur (storehouse on staddle stones), a troll-shaped rock (joke), fox passing between trunks.
Roads: enters front-left and back-right; loops around the tarn; joins at the lychgate. Mechanism `bell` "Ring the Bell / Ring med klokka", interact in the belfry: stun all 2.5 s, birds burst from the trees. Palette: deep greens, tar black, amber, accent amanita red. Mist-and-shafts morning → green noon → low orange sun through trunks → moonlit fog with candlelit church. Roster adds woodworm, larva, mold; mini spider; boss centipede. threat 3.
### 4 `aurora` — Aurora Fjord / Nordlysfjorden
Deep winter. **A wooden polar ship locked in the ice** (Lamp at the bow lantern/deck; gangway), frozen fjord with pressure ridges, leads of black water with drifting floes, glowing blue ice at the cut edge (thick translucent ice slab + dark water below), snow-laden spruces, stockfish racks, a sauna/hot tub steaming, sled dogs asleep in the snow (tails!), kicksled, lit cabins with deep snow on roofs, snowman facing the wrong way.
Roads: two entries, crossing the ice. Mechanism `icebreak` "Break the Ice / Knus isen", interact at the ship's ice saw/capstan: the lead across the road opens: burst + slow in a stripe of ice; refreezes. Palette: whites to violet-blue, aurora green, warm windows, accent red pennant. Pale pink low-sun day → violet dusk → **long aurora night** (curtains in the sky, reflected in ice; mostly night from day≥0.45). Falling snow. Roster adds earwig, hornet; mini mouse(calm)/stag×2; boss hawkmoth. threat 4.
## Shelf II — Langt borte
### 5 `garden` — Moon Garden / Månehagen
Japanese stroll garden. **Two-storey pagoda-tea house back-right** (Lamp inside paper windows), **vermilion arched bridge** over a koi pond with lotus and caustics, cherry trees dropping petals onto the water, raked gravel with rocks, moon gate, bamboo grove, small waterfall, stone lanterns, stepping stones, a sleeping cat on the veranda, a heron. Enormous moon at night mirrored in the pond.
Roads: two entries, crossing two bridges. Mechanism `lanterns` "Light the Lanterns / Tenn lyktene", interact at a big stone lantern: buffRate 1.5 for 8 s for heroes and towers; all lanterns flare, paper lanterns drift up. Palette: blossom pink, indigo, moss, vermilion accent. Fresh morning → soft noon → pink dusk → indigo moonlit night. Roster: moth-heavy, dustbunny, earwig, mold; mini spider; boss spider×2. threat 5.
### 6 `temple` — Drowned Temple / Det druknede tempelet
Invented jungle civilisation. **Stepped limestone temple** split by a giant strangler fig, back-centre (Lamp on the altar terrace); turquoise lagoon with real caustics over half-sunken causeways and carved heads; two waterfalls from the back cliffs with mist and rainbows; lianas, ferns, orchids, macaws, a sleepy tapir, a camera left by an explorer.
Roads: two causeways + merging stair. Mechanism `sluice` "Open the Sluice / Åpne slusa", interact at a stone wheel: a flood wave rushes down the main causeway: push + burst. Palette: jade, turquoise, wet limestone, accent orchid magenta. Steamy dawn → shafted noon → copper dusk → bioluminescent night. Roster: ant columns, weevil, silverfish, larva, hornet; mini centipede; boss centipede×2. threat 6.
### 7 `oasis` — The Oasis / Oasen
**Sandstone cliff with a carved façade** back-left, dunes with crisp ripples, turquoise pool ringed by date palms, mud-brick village with wind towers and striped awnings, a caravan of tiny camels resting, carpets drying, market stalls with spices and pottery, a dovecote tower (Lamp in its crown). A half-buried giant coin.
Roads: three entries merging in the bazaar. Mechanism `sandstorm` "Sandstorm / Sandstorm", *periodic*: slow 0.55 + small dps, sand streams, light turns copper. Palette: apricot sand, chalk white, teal pool, accent indigo cloth. Rose dawn → white noon with hard shadows → copper → star-crowded night with braziers. Roster: ant armies, pillbug, woodworm (sandworms!), stag; mini stag×3; boss mouse + ants. threat 7.
### 8 `raincity` — Rain City / Regnbyen
A street corner of an old northern city **in the rain**: tall narrow gabled houses in deep colours with hundreds of small lit windows, wet cobbles mirroring everything, a canal with a humpbacked bridge and houseboat, gas lamps with halos, a clock-tower square (Lamp = the clock's lantern), bookshop, bakery, watchmaker with lit displays, awnings dripping, umbrellas, steam from grates, cat in a window, a tram.
Roads: two streets + the bridge. Mechanism `tram` "Tram Number 9 / Trikken", *periodic*: bell rings, a red-and-cream tram glides along rails crossing the roads and flattens pests: big burst in a path segment/circles. Palette: ink blue, brick, copper green, sodium amber, accent tram red. Grey drizzle afternoon → blue hour → rain night (wetness 1) → rinsed pink dawn. Roster: silverfish swarms (they love damp), weevil, mold, earwig, moth at lamps; mini mouse; boss mouse + spider. threat 8.
## Shelf III — Umulige ting
### 9 `forge` — The Forge / Smia
Inside a mountain, cut open like a geode: basalt columns, **lava river** and lava falls, a colossal **anvil and trip-hammer** driven by a wheel, furnace with a face (Lamp = the crucible flame), chains, hanging lanterns, iron bridges, minecarts running on rails, ingot stacks, crystals, tiny goggles left on a bench. The back wall is the mountain; an opening lets a cold moonbeam in.
Roads: two entries over iron bridges, merging at the anvil. Mechanism `hammer` "The Trip-Hammer / Stanghammeren", interact: slam: burst + stun in a wide circle, sparks, camera shake. Palette: black-violet, molten orange, accent verdigris. "Day" = forge heat: embers → roaring → white-hot → cooling with moonbeam. Roster: stag, pillbug, beetle hordes, weevil; mini stag×2+hornets; boss centipede + stags. threat 9.
### 10 `aquarium` — The Aquarium / Akvariet
The diorama is the inside of a **fish tank**: brass-framed glass edges, rippling surface overhead (animated underside), **caustics over everything**, light shafts. The classic **ceramic aquarium castle** back-centre (Lamp in its gate), sunken galleon with coins spilling, kelp forest swaying, coral gardens in absurd colours, anemones with clownfish, schools of fish that flow around, a bubbling treasure chest, plastic diver ornament, a goldfish the size of a bus drifting by.
Roads: two entries. Mechanism `pump` "The Air Pump / Luftpumpa", interact: bubble curtain across the road: stun + push. Palette: teal gradient, coral pink/orange, pale sand, accent lemon. Lamp-lit morning → noon shafts → sunset through glass → night: bioluminescent corals, moon jellies. Roster: "They have learned to hold their breath": silverfish, woodworm, larva, mold, pillbug; mini centipede; boss spider×2+centipede. Weather bubbles. threat 10.
### 11 `clouds` — Cloud Isles / Skyøyene
Floating islands **held up by visible slim brass rods** over a sea of cotton-wool cloud (volumetric-looking, slowly rolling, lit from inside at dusk). An **observatory with a brass dome and telescope** on the highest isle (Lamp inside), rope and plank bridges, waterfalls pouring into the clouds, tethered airship, hot-air balloons, wind-bent pines, sheep in the clouds (joke: they look like clouds), a weathercock.
Roads: two entries by airship dock and balloon landing, hopping islands over bridges. Heroes can walk on islands + bridges only. Mechanism `storm` "Turn the Weathercock / Vri værhanen", interact: lightning over everything: burst + stun 1 s, all, esp. flyers. Palette: peach, cream, sky blue, brass; accent coral balloon. Dawn pink → clean noon → apricot → deep blue with stars *below* the clouds' edge. Roster: moth, hornet, dustbunny, ant; mini hornet×6; boss hawkmoth×2. threat 11.
### 12 `workshop` — The Workshop / Verkstedet
The finale, on the conservator's own desk: green **cutting mat** with grid as ground, open books as hills, a steel ruler as bridge, thread spools, paint jars and brushes in a mug as forest, pencil shavings, a spill of cobalt pigment, sealing wax, a steaming coffee cup, an unfinished diorama of a small house, pinned moth specimens, spectacles, and **the desk lamp** towering back-right with its volumetric cone (this is the Lamp). Behind: window with rain and moon. On a shelf in the far blur: a tiny vitrine with twelve lights (the levels!).
Roads: three entries (up a ruler, along a tape measure, over a book). Mechanism `glue` "The Glue Tube / Limtuben", interact: a slow squeeze of glue across the crossing: slow 0.25 for 8 s. Palette: walnut, mat green, brass, paper; accent cobalt. Late afternoon window sun → dusk → deep night with only the desk lamp → dawn. Roster: everything; mini mouse (wave 7); boss hawkmoth + spider + mouse. 14 waves. threat 12.

---
# Gates: where they come from
Every road and every air route begins **inside** something: a tunnel, a burrow, a dormer, a wreck. Nobody is shot before they have stepped into the light, so the opening must be seen, must look as if it had always been there, and must have a real inside. Reference: `src/levels/cove` (`def.ts`, `gates.ts`): a tunnel under the mountain, a dormer full of moths, a wreck on a skerry.

A diorama that says nothing gets its usual kind, standing where its paths happen to begin. That works, but it is a stopgap: most of those turn their side or their back to the camera (a road that turns away gets a low `hatch`, so it hides nothing). `check-level` marks them `<- plain default`.

## In three steps
1. **`def.ts`**: lay the start of the path inside something, and name the gate.
   ```ts
   paths: [{ width: 3, pts: [[-28.2, -21.4], [-26.7, -17.2], …], gate: { s: 3, style: 'tunnel', w: 2.9, h: 2.4 } }],
   airPaths: [{ width: 4, pts: […], gate: { s: 3, style: 'wreck', w: 1.7, h: 1.5, y: 1.3 } }],
   ```
   `s` = how far along the path the mouth is (2.5–6; what comes before it is inside). `w`, `h` = the opening. `y` (air) = middle of the opening in world height; without it, 2.3 above the ground. `depth` = how far the thing reaches back, for a gate that stands in the middle of the map (a cellar in a market square); without it, it reaches to the edge of the slab.
2. **A small `gates.ts`** for the looks, and two words in `art.ts`:
   ```ts
   export const gates = (engine, def) => placeGates(engine, def, { ground, all: { top: 'moss' }, looks: [{ signAt: [-0.1, 0, 0.7] }, { stand: false }] });
   // art.ts:  const gates = makeGates(engine, def); group.add(gates.group);  … return { group, gates, … }
   ```
   `looks[i]`: roads first, then the air routes. The view does everything else: eyes in the dark, notice with who and how many, crumbs, rumble, doors, puffs, a boss's entrance. Colliders are added for you (behind the mouth only).
3. **Check**: `node tools/check-level.mjs <id> plan.png` lists every gate (where, which way it opens, how deep) and draws them; then look at real pests coming out of it:
   ```
   node tools/shot.mjs "lab=level&level=<id>&emerge&q=medium" out.png --step 6 --vstep 0.6 --views "cam=0,44,16,-26,3,-16;cam=0,44,16,-26,3,-16;cam="
   ```
   `emerge` sends every kind, bosses too, out of every gate without end and nobody shoots. `cam=yaw,pitch,dist,x,y,z` stays put, `cam=` is the play camera. The calm before a wave (eyes, notices): `"level=<id>&cheat=wave:5"`, then `cheat=start` in a view.

## Rules that make it work
- **Turn the mouth to the audience.** Within ±50° of the camera is right, ±80° is acceptable, beyond that nobody sees the eyes, the notice or the moment they step out. A road that enters at a side edge should bend: start near the back corner and come out toward the camera, or run a few units along the edge first. Move the first two or three points of the path; the rest can stay.
- **Never a mouth at the front edge that opens away from the camera** if you can help it. If the road must start in front, let it start a little to the side, come out sideways, and use a low kind (`hatch`, `drain`, `burrow`, `mousehole`): nothing over ~3 there.
- **Straight inside.** The path must not bend between s = 0 and the mouth, or a centipede walks through the wall. One extra point 1 unit beyond the mouth keeps the direction.
- **Level inside.** `height()` along the first `s` units = the height at the threshold, whatever the hill above does (see `inTunnel` in the cove's `land.ts`). Cut the road into the terrain only from the mouth on: give `shapeGround` a path that starts there, otherwise it digs a trench through your mountain. The drawn road ends in the doorway by itself.
- **Room for 1.2–3 units behind the mouth** to the edge of the slab. Everything that would hang over the edge is cut flush with it. More depth looks better and costs nothing.
- No building plot closer than 1.5 beside a mouth, no road plot in the first 8 units after it. The first shot falls 4 units outside at the earliest (bosses 1.2): keep those metres free of trees.
- Set the gate **into** something: raise the ground behind and beside it, let grass, heather, stones, roots or snow lie against it, repeat its stone or wood nearby. A gate on a lawn is a prop; a gate in a slope is a place.
- Changed the length of a road? Anything placed by arc length (path plots, `from`/`to` of a mechanism, fences) moves along with it. Derive it from `path.length`. Tell whoever keeps the balance: the level needs `node tools/balance.mjs --lint --levels <id>` and a new fit.

## The kinds
Roads: `tunnel` rough-hewn, for mountains · `mine` timber props and rails · `culvert` stone arch under a bank · `log` hollow giant with moss · `burrow` den under a stump, roots like fingers · `hatch`* cellar with two plank doors · `drain`* storm drain with a grating that goes up · `mousehole` a piece of drawing room, skirting board and all · `book` giant books, one with a door in its spine · `ice` leaning plates and the blue between them · `shell` reef arch under a scallop · `pipe` riveted, with a valve wheel · `furnace`* iron, the mouth is where the fire was · `idol` a stone head that swallows the road · `jar` oil jar the size of a house · `crate` packing case, front fallen off · `hedge` bamboo arch through a clipped hedge.
Air: `hollow` knothole in an old tree · `loft`* hatch with shutters and hoist; on a post it is a dovecote, with `stand: 'roof'` a dormer on a roof you have, with `stand: false` only the hatch, for a gable you have · `lantern` paper lantern on a gallows, eaten open · `nest` wasps' nest · `vent`* ship's cowl · `cloud` a hole in a cloud, hangs free · `wreck` small ship on a skerry. (* has doors that rattle and fly open.) See them all: `/?lab=gates`, one at a time `/?lab=gates&at=tunnel&level=<id>` in the colours of your diorama.

`looks` (`GateLook` in `src/kit/gates/look.ts`): `rock stone wood accent metal leaf` colours · `top` what lies on it (`grass moss snow sand ash none`) · `tone`, `dark` the colours of the dark: never black · `glow` the light that wakes in there · `bulk: [wider, taller]` the mass around the opening · `sign: 1 | -1 | 0` side of the notice, `signAt: [x, y, z]` moves it · `stand: false` hangs on something you built, no post · `lamp` · `seed`.
The notice grows when it is seen from afar (up to 1.8 times on a phone) and finds the side to grow to by itself, but never over an opening or a road (`src/view/gates-notice.ts`). Leave it some free ground beside the gate: between two roads it stays small. `greens: [light, deep]` in the options of `placeGates` paints moss and turf on the gates in two greens of your own ground.
Something no kind covers? Build it yourself and pass `own: [i]`: you get only the dark, the eyes and the notice. The opening must then match `w` × `h`, with the mouth on the threshold.
Cost: all gates of a diorama together are 2 draw calls plus one per pair of doors, 1 300–11 000 triangles each.

## What each diorama could use (proposals; the paths move with them)
| diorama | today | do |
|---|---|---|
| mill | road 0 enters left at the back, side on; road 1 enters in front with its back to us | `culvert` under the mill-stream bank for road 0, turned toward the camera; road 1 from the right edge instead, a `burrow` under a hay bank or a `hatch` cellar. Air: `loft` on the barn (`stand: 'roof'`), `hollow` in the old oak |
| stave | both roads side on; air 1 turned away | `burrow` under a stump front left, `mine` or `tunnel` in the granite back right. Air: `hollow` in a dead spruce, `nest` under the stabbur's eaves (`stand: false`) |
| aurora | both roads side on; air 1 turned away | `ice` for both, one through a pressure ridge, one with `bulk` as a snow cave. Air: `vent` on the ship's deck, `loft` on a cabin roof |
| garden | road 1, air 0 and air 1 turned away | `hedge` for road 0 (nearly right already), road 1 from the left edge through a `culvert` under the garden wall. Air: `lantern` among the cherries, `loft` on the tea house |
| temple | road 0 side on, road 1 good; air 0 turned away | `idol` for road 1, `culvert` or `tunnel` grown over for road 0. Air: `nest` in the strangler fig (`stand: false`), `hollow` |
| oasis | roads 0 and 1 side on, road 2 turned away | `tunnel` in the sandstone cliff with `top: 'sand'`, `jar` in the dune, road 2 `hatch` or `burrow` between the market stalls. Air: `loft` in a wind tower, on a mud-brick roof |
| raincity | road 0 side on, road 1 turned away | `drain` in the kerb, `hatch` as a cellar way beside the bakery. Air: `loft` as a dormer on a gabled house, twice; they are made for it |
| forge | road 0 fine at 71°, road 1 turned away | `mine` with rails for road 0, `furnace` or `pipe` for road 1 from the side. Air: `vent` high on the back wall (perfect already), `vent` on a flue |
| aquarium | both roads side on; air 1 turned away | `shell` for one, `pipe` (the filter) for the other. Air (swimmers): `wreck` = the galleon, `vent` as the filter's outlet |
| clouds | roads side on, little depth on road 1; air both turned away | `crate` fallen from the airship at the dock, `log` or `burrow` on the wooded isle; more island behind the mouths. Air: `cloud` at heading ±40°, no collider |
| workshop | roads 0 and 1 and two air routes turned away | `book` for the road over the books, `mousehole` in the skirting behind the desk, `crate` or `pipe` (a paint tube's box) for the third. Air: `vent`, `lantern`, `hollow` in the pencil mug |

---
# Lessons from the pilot (read these before you light or texture anything)
1. **Two different pictures, one scene.** The postcard angle (menu, opening shot) may be moody. The play view (default camera × 0.85 distance, follows the hero) must be clean, bright and saturated through day 0–0.6, where most waves are played. Put haze, darkness and drama in the backdrop, the edges and the sky, not on the ground the player reads.
2. **Roads are quiet.** Fine, low-contrast surface, one clear value (lighter than the ground on dark levels, darker on snow/sand), the character at the borders. No salt-and-pepper gravel: small pests must pop on it.
3. **Group the ground.** Large calm patches and a few accents instead of an even carpet of detail. The eye must find hero → pests → plots → road → everything else, in that order.
4. **Sightlines**: check every road metre and plot from hero positions all over the map with `--views "hero=-18,10;hero=0,0;hero=18,-10;hero=0,18"` in `/?level=<id>`, not only from the default view. Trees between camera and road: move them or keep the crown above/below the line of sight.
5. Shader programs cost loading time on players' machines: reuse kit materials; ≤ 65 programs for the whole scene.
6. The opening shot of every run glides from `beauty[0]` to the play camera: choose beauty[0] so that this move is clear of geometry.

---
# Process for a level artist
1. Read DESIGN, ARCHITECTURE, this file (shared rules + your diorama), `docs/kit-*.md`, `docs/gameplay.md` if present, `src/levels/types.ts`, `src/levels/helpers.ts`, testbed level.
2. **Layout** `def.ts`: design the plan like a game designer (chokepoints, double-coverage plots, risky shortcuts, the mechanism where it matters). Run `node tools/check-level.mjs <id>` and look at the plan PNG until it is an interesting *drawing* with 0 errors. Commit.
3. **Blockout** `art.ts`: terrain, water, landmark massing, big trees, atmosphere keys. Shoot from the default gameplay camera (`/?level=<id>`) and the beauty angle. Fix composition and light *now*. Commit.
4. **Craft**: landmark first, then the middle ground, then vegetation, props, story details, ambient animation, mechanism animation, Lamp, edges.
5. **Light every hour**: contact sheet of all atmosphere keys with one command: `node tools/shot.mjs "lab=level&level=<id>&q=medium" out.png --step 1 --size 800x450 --views "day=0;day=0.2;day=0.4;day=0.6;day=0.8;day=1"`. Night legibility. Weather.
6. **Critique loop** (at least 6 rounds): look at the images with the Read tool, write down the three weakest things, fix, repeat. Compare with a photograph of an award-winning museum model, not with other browser games.
7. **Play it**: `/?level=<id>` with builds and a running wave (`--step 40`), check that road, plots, pests and hero read clearly, that nothing hides the action, that the hero can't walk through walls or on air, and that things in front don't occlude.
8. Budgets: ≤ 250 calls, ≤ 2 M tris at high, build time ≤ 3–4 s on SwiftShader-class CPU, no per-frame garbage. Honour `quality`.
9. `beauty` shots; save shot 0 with `node tools/menu-pics.mjs previews <id>` (`public/previews/<id>.webp`, 1200×800, about 110 kB).
Use only your own folder `src/levels/<id>/` (split into several files if it grows) plus your preview. Missing something in a kit? Build it locally in your folder; if it would benefit everybody, say so in your report. Report kit bugs to the owning agent via your final report, or work around them.
