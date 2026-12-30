# Render kit

One look: a hand-painted background with cel-shaded characters on it (docs/STYLE.md). You author shapes, flat colours, painted gradients, an atmosphere and some lamps. The engine turns light into paint.

## The contract (read this first)

**You paint one colour, the light makes two.** In the sun a surface shows its own colour, a little brighter; in the shade the same colour moved toward blue-violet and about half as light. So pick the colour of the *sunlit* side by the strip below and stop there. Never paint the shade side yourself, never compensate for light.

**Every `MeshStandardMaterial` / `MeshPhysicalMaterial` is cel-lit without asking** (patched with `patchMaterial` or not): two tones with a narrow half-tone; form shade and cast shadow make one shape with one crisp edge; painted cloud shadows; lamps in soft bands; one hard highlight and a two-tone mirror when `roughness` < 0.5 or `metalness` > 0. No environment map, no noise.

### Target strip: what a colour becomes

Measured on screen (`/?lab=render&set=strip&p=noon`), sun first, shade second; the number is the brightest channel in per cent. The sun lifts a colour by roughly a sixth, so **paint mid-tones and leave the top to the light**: `#7fa63c` *is* sunny grass, and `#f2ece0` is as white as a wall should ever be painted.

| painted | noon | morning | golden | moonlit |
| --- | --- | --- | --- | --- |
| grey `#808080` | `#9b9894` 61 · `#565e82` 51 | `#999186` 60 · `#545b79` 47 | `#a39485` 64 · `#525f94` 58 | `#525f82` 51 · `#374672` 45 |
| white `#f2ece0` | `#f3e8d4` 95 · `#919bc9` 79 | `#f2dfc2` 95 · `#8e94bb` 73 | `#f7dab9` 97 · `#8495dc` 86 | `#96a9da` 85 · `#5e73b0` 69 |
| grass `#7fa63c` | `#95c623` 78 · `#507545` 46 | `#94bc1a` 74 · `#4f7040` 44 | `#9fc11f` 76 · `#4c7550` 46 | `#4e7c35` 49 · `#335740` 34 |
| sand `#dcc089` | `#ecc67f` 93 · `#8a8178` 54 | `#ebbe73` 92 · `#867b6f` 53 | `#f1bc6e` 95 · `#818189` 54 | `#908e86` 56 · `#5a606b` 42 |
| water `#3aa6b0` | `#25c6ce` 81 · `#2675aa` 67 | `#2bbcbb` 74 · `#27709f` 62 | `#37c0b9` 75 · `#2575c1` 76 | `#007bb3` 70 · `#0d5795` 58 |
| stone `#8a8f9c` | `#a5a9b5` 71 · `#5a6699` 60 | `#a3a1a4` 64 · `#58628e` 56 | `#ada3a3` 68 · `#5566ae` 68 | `#586a9e` 62 · `#3a4c86` 53 |
| red `#c0432f` | `#e14525` 88 · `#823e49` 51 | `#df421f` 87 · `#7f3c45` 50 | `#e5401b` 90 · `#7b3e54` 48 | `#823031` 51 · `#572e43` 34 |

Per material, in `mat.userData`, before the first render. None of them costs a shader of its own:

| | | default |
| --- | --- | --- |
| `ink` 0..1 | line strength. 0 for foliage, grass, ground, water, sky, cloth-thin things; ~0.3 rocks and buildings; 0.8–1 heroes, pests, towers. From **0.72** up a thing counts as a *figure*: it always gets all of its lines and keeps a crisper edge | 0.6 |
| `rim` 0..1 | rim light on the sunny side. Characters 1 | 0 |
| `flat` 0..1 | 1 = lit only by the vertex normal you wrote (clump or ground normal), both sides of a card alike. Foliage and grass | 0 |

Costs a shader variant, use rarely: `noWet`, `noCaustics`, `noClouds`, `cel: false` (three's own lighting, without any sky light), `noGlobal` (nothing at all).

**Per pixel, in a `Patch`**: from `fragColor` on you may *set* `gInk`, `gRim`, `gFlat` (one material for a whole figure: `gInk = vMat.x`). In `fragNormal` you may multiply `gKeyMask` (vec3, what the key light has passed through: your own caustics, coloured glass); it is drawn in steps, dimmer below 0.55 and as a bright net above 1.3. From `fragNormal` on read `gWet` (x wetness, y puddle, z submerged). From `fragLight` on read `gSun` (key visibility 0..1: cast shadow and clouds, already stepped), `gLit` (0..1 the finished ramp, form included), `gAO` (always 1 now).
In `fragLight`, `reflectedLight.directDiffuse` is the lit part and `.indirectDiffuse` the shaded part plus lamps, both already multiplied by the albedo. Do not add wrap light, translucency, sheen, fresnel or sky reflection of your own any more: put it in the colour, or in `gRim`.
`vertexShadow` may overwrite `worldPosition`, the point used for the shadow lookup: plants look their shade up at rest pose, so a swaying crown never slides through its own shadow.

**A `ShaderMaterial` that needs light**:

```ts
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, mine… }
```
```glsl
vec3 c = celLight(albedo, N, sunShadow(p));          // world space N and p; linear HDR out
c += celGlint(N, V, rough, lit) * k;                 // one hard highlight, V = toward the eye
c += celRim(N, V, amount, visibility);
```
Smaller parts: `celRamp(x)` (0 · 0.5 · 1), `celForm(ndl)`, `celStep(edge, x, minWidth)` (a step that stays one pixel soft at any distance), `celShade(albedo, up)`, `celPaint(albedo, lit, up)`, `celMirror(dir)`, `celBands(irradiance)`, `celDeep(colour)` (more saturated). Colours: `uCelKey`, `uCelShade`, `uCelLow`, `uCelGlint`, `uCelSky`, `uCelGround`, direction `uCelDir`.

**Lines** come from a screen-space pass that reads the *alpha* of the opaque layer. Standard materials write it themselves. A `ShaderMaterial` on `LAYER.OPAQUE` writes alpha 1.0 (never a line) or `celInk(strength, normalize(viewSpaceNormal))`. Smooth vertex normals give no inner lines, hard edges do: so choose where the lines are by where you split normals. Never draw outlines with a second hull.
Scenery (below 0.72) gets a contour only round what stands out from the thing behind it by about six pixels, and inner lines only when the camera is close. So a distant roof has one line round it and none on its shingles: lines on small repeated parts flicker as soon as the camera moves.

**Cut-outs**: use `alphaTest`. `alphaToCoverage` works and is smoother with MSAA, but such a material can never carry a line.

## Start here

```ts
import { DAY, PRESET, atmo } from '@/render/presets';
atmosphere: DAY()                                              // a full day, good on its own
atmosphere: [
  atmo(PRESET.morning, 0),
  atmo(PRESET.golden, 0.45, { sunAz: -50, fog: { density: 0.01 } }),   // fog, grade and back are merged, the rest is replaced
  atmo(PRESET.moonlit, 0.7), atmo(PRESET.dawn, 1),
]
```

See any preset on the test miniature: `/?lab=render&p=golden`. All of them in one go, from one page load:

```
node tools/shot.mjs "lab=render&p=morning" out.png --step 0.1 --size 960x540 --views "p=golden;p=blue;p=moonlit;p=rainNight&wet=1"
```

| Preset | Use it for |
| --- | --- |
| `morning` | low clean sun from the right, mist in the hollows |
| `noon` | high crisp sun, clearest read of the board |
| `golden` | long amber light from the left, violet shade |
| `blue` | hour after sunset, windows just lit |
| `moonlit` | cool readable moon, warm lamps |
| `dawn` | rose and gold, the victory light |
| `rainNight` | wet streets, neon; pair with `wetness: 1` |
| `desert` | bleached key, sand throwing light back up |
| `underwater` | light from above in slabs, blue-green depth |
| `forge` | dim skylight, heat from below |
| `aurora` | arctic night; the only one using `aurora: 1` |
| `overcast` | soft top light, quiet colour |

## Writing an atmosphere

An `AtmoKey` describes the light, not its brightness: the engine squeezes every key into a painter's range (day about 1.4× paint, night about 0.7×), so nothing you write can come out black or burnt.

- **`sunColor`** gives the sunlit side its tint. Above `sunEl` 28 or so the sun always turns towards a fresh white-yellow; only a low sun may be amber, between `#ffd9b0` and `#ffc48c`. A warm `sunColor` (blue below about 60 % of red, linear) also makes a golden sky outside the window.
- **`skyTop` / `skyMid`** colour the shade. The engine always leans them towards violet by day and indigo at night, and keeps shade between a quarter and a half of the light. `skyI` moves it within that.
- **`sunI`, `skyI`, `exposure`**: together one brightness. Day: `sunI` 4–6, `skyI` about 1. Night: `sunI` 1.3–2.2, `skyI` 1.1–1.5, `exposure` about 1.2.
- **`sunEl`** below 15 is mostly shadow on a dense board; 17–20 already reads as sunset. **`sunAz`** 0 is the camera side, 90 from the right; 40–75 to either side models forms best.
- **`fog`**: one even veil of sky colour that thickens with distance and lies in the hollows. `density` 0.002–0.007 clear, 0.008–0.013 misty, above 0.02 only under water; `h` 3–6. `rays` is the strength of the light shafts (medium and up), independent of density: a beam appears where lit air is surrounded by shade, so give it a gap to fall through. `g` and `noise` are ignored.
- **`night`** switches on lamps, windows, the lamp of the room, moon and stars. Key it a little before the sky is dark (0.5–0.7 at blue hour).
- A level with a moon of its own names that object `moon`; then none hangs outside the window.
- **`clouds`** sets how much of the board lies under cloud shadows (big painted shapes) and how many small clouds pass outside. **`aurora`** hangs curtains outside the window.
- **Neighbouring keys** are interpolated. Swinging the key light by more than 75° while `night` changes is treated as sun handing over to moon: the light dips, moves, returns.
- **`back`** only tints the desk a trace. Desk, windows, curtains and sky follow the light on their own (`src/render/{backdrop,painted}.ts`).
- **`grade`**: stay within `sat` 1–1.08, `contrast` 0.97–1.04. `lift` in the 0–10 range (`#02040a`).

## Lamps

`engine.lights.add({ x, y, z, color, intensity, radius, night, flicker, priority })`: register as many as you like. The nearest important ones get one of 4/6/8/12 real lights (low to ultra) and fade in and out, so nothing pops.

- Lantern: intensity 14, radius 9. Street lamp: 38 and 15. Give heroes of the scene `priority: 3`.
- Lamps cast no shadows. Keep the radius short near walls.
- An `emissive` surface glows but lights nothing. Pair windows with a lamp just outside the wall.
- Emissive intensity 5–10 for windows, 20–30 for bulbs. Beyond that it only burns white.
- `lights.flash(x, y, z, color, intensity, radius)` lasts one frame, for impacts and projectiles. Call it every frame while the effect lives; it is pooled and free of allocations.

## Materials

- **Colour** first from vertex/instance colour and painted gradients, textures second. Saturated mid-tones between about `#30303a` and `#f2ece0`. No noise, no grain, almost no normal map: a normal map breaks the edge of light into crumbs.
- **`roughness`** is only a switch for polish: above 0.5 matt, 0.35 a wide soft-shaped highlight, 0.1 a small sharp one. **`metalness`** 1 = coloured mirror in two tones; use it for things that *are* metal.
- **Indoor or covered things** in a rainy level: `noWet`.
- **Texture budget**: WebGL2 guarantees 16 per material. three uses 2, the core up to 3 (noise, water, caustics).
- **Patches**: core uniforms are prefixed inside materials, so you may declare `tNoise` or `tOpaque` yourself. Names starting with `uCel` and `cel` are taken.

## Layers

`setLayer(obj, LAYER.X)`; put things on exactly one.

- `OPAQUE`: solid, incl. alpha test. The only layer that gets ink lines, casts and gets reflected. Its alpha channel carries the lines, so a raw ShaderMaterial here must write `gl_FragColor.a = 1.0` (no line) or `celInk(...)`.
- `REFRACT`: water, glass, ice. Drawn after the ink. May sample `U.tOpaque` (linear HDR, no mipmaps: frosted glass takes a few taps of its own) and `U.tOpaqueDepth`.
- `FX`: particles, beams, rings. Drawn last, premultiplied linear HDR, then air, glow and paint curve on top.
- `SHADOW`: invisible, only casts. Cheap proxies for dense foliage or refractive objects.

Custom shaders get sun shadow and clouds from `src/render/sunshadow.ts` (`SUN_SHADOW_GLSL`, `sunShadow(p)`), the cel light from `src/render/cel.ts` (`CEL_GLSL`), the sky as light from `src/render/sky.ts` (`SKY_GLSL`, `skyRadiance(dir, roughness)`), and the sky as a picture, with clouds and stars, from `src/render/painted.ts` (`PAINTED_SKY_GLSL`, `paintedSky(dir)`).

## Camera and lens

- `engine.focus`: what the camera looks at. Drives focus distance and lamp priority. Set it every frame.
- `engine.dof.aperture`: play is always sharp. Only above 0.32, on high and ultra, does the lens open: 0.5–0.8 for beauty shots, 1 for a macro extreme. `dof.band` overrides the depth of the sharp zone, `dof.focusDistance` the focus itself.
- Jumping the camera is fine: no pass remembers the last frame, so nothing smears or settles.

## Engine API

| | |
| --- | --- |
| `setAtmosphere(keys)`, `setDay(0..1)` | light; cheap to call every frame |
| `setQuality(name)` | live. During play the picture stands still while the new shaders are made (`busy`), so a solo game should wait |
| `await warmup({ extra, wet })` | makes every shader play can need; call it behind the loading screen (the game does it through `GameView.warm`) |
| `busy` | true while shaders are being made. Always comes back: at once if the graphics context is lost or the level cleared, else after 30 s at most (8 s during play) |
| `stats.late` | shaders made after warmup. Anything but 0 is a hitch; development builds name the culprit in the console, `tools/soak.mjs` fails on it |
| `autoScale`, `targetMs` | dynamic resolution 0.6–1 |
| `stats` | smoothed fps, frame, cpu and (where supported) gpu ms, calls, tris, scale |
| `rain` | ripple strength 0..1; `null` follows `U.uWetness` |
| `setContent(root)` | measure this instead of the whole scene; `object.userData.noFit = true` skips an object |
| `preRender`, `onRestore` | per-frame GPU sims; rebuild GPU state after a lost context |
| `air`, `night` | interpolated atmosphere, linear colours |
| `adapt` | golden-hour white balance 0..1, normally left at 1 |

### No new shaders during play
On Windows every shader first needed mid-fight is a freeze of 50–300 ms. After `warmup()` there must be none:
- **Things already in the scene** need nothing, also when hidden, empty (`count` 0, `instanceCount` 0) or off camera: warmup draws them all once.
- **Things created later** (first tower, build ghost) need a stand-in: implement `warm()` in your `ViewSystem` and return unparented objects wearing the same materials, set up the same way (skinned or instanced, casting shadow or not, same layer). Keep them until `dispose()`.
- **Never change these at run time**: the number or visibility of lights (use intensity 0), `defines`, `transparent`, `side`, `vertexColors`, `alphaTest`, `castShadow` on a light. Each one is a new shader.
- Colour and shadow are separate shaders. The same material on an instanced and a plain mesh is also two.

The diorama's bounds are measured once after `setAtmosphere`. They fit the shadow map, the air and the place on the desk. Things that travel far outside should be `noFit`.

Never at runtime: change the number of lights in the scene, toggle `castShadow` on lights, or add a second shadow-casting light. All of these recompile every material.

## Looking at one thing

Add `&dbg=` to any page: `ink` (the line channel), `noink`, `fog` (shafts and lamp glow), `shadow`, `depth`, `bloom`, `coc`, `nofx` (no lens, no glow) or `raw`. `&q=low|medium|high|ultra` picks the quality. `/?lab=render&set=strip` is the target strip, `&set=none` the empty room.

**Nothing may crawl.** `node tools/crawl.mjs cove stave --out <dir>` freezes the world, lets only the camera glide (eight pictures, a fifth of a pixel apart) and reports how many pixels jump instead of changing evenly, plus a map (white = restless). A static scene should stay under 3 %, a whole level at 960x540 under about 10 %. What helps, in this order: fewer and larger parts; neighbours closer in tone when they are only a pixel or two wide (blades, blossoms, window bars, ribs); parts overlapping instead of touching. The last pass softens what is left, but only while the camera moves (`src/render/post/glide.ts`: 0.35 of its strength at rest, all of it from about 0.15 pixels per frame, up within a tenth of a second, down over nearly half a second). Stills are therefore crisp by themselves; `engine.calm = 0..1` fixes the strength for tools, `null` gives it back.

## Quality

Every level is the same painting. Two-tone light, ink lines, the veil of air, glow, desk and sky are always there; what changes is how finely they are drawn.

| | low | medium | high | ultra |
| --- | --- | --- | --- | --- |
| pixel ratio cap, MSAA | 1, none | 1.25, 2× | 1.5, 4× | 2, 4× |
| shadow map, taps | 1024, 5, every 2nd frame | 2048, 9, every 2nd frame | 4096, 9 | 4096, 9 |
| light shafts, lamp glow (¼ size) | no | 14 steps | 20 | 32 |
| lens blur (photo mode only) | no | no | yes | yes, finer |
| water looks for reflections on screen | no | no | yes | yes |
| lamps | 4 | 6 | 8 | 12 |

Full-size passes: ink, develop, output. No environment map, no ambient occlusion, no temporal pass, no noise that moves.
