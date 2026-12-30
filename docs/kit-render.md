# Render kit

Everything on screen goes through `src/render/engine.ts`. The goal is one look: a macro photograph of a physical miniature in a cabinet.
You author geometry, materials, an atmosphere and some lamps. The engine does sky light, shadows, contact shading, bounce, haze, shafts, reflections, lens and film.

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

- **Decide the shade first.** Shadows are lit by the sky, so `skyTop`/`skyMid` set their colour and `skyI` their depth. Warm sun needs a cool sky, or the picture turns into one brown.
- **Ratio, not brightness.** Day: `sunI` 4–6 with `skyI` about 1. Night: `sunI` 1.3–1.8 with `skyI` 1.1–1.5 and `exposure` 1.2–1.35. If it looks flat, lower `skyI`. If shade is black, raise `skyI`, not `exposure`.
- **`sunEl` below 15 is mostly shadow** on a dense board. 17–20 already reads as sunset.
- **`sunAz`** 0 is the camera side, 90 is from the right. 40–75 to either side models forms best. Beyond 120 is backlight: beautiful, harder to read.
- **Light colours are stronger than they look.** `#ffbe82` as a colour is peach; as a lamp it has 4.5 times more red than blue and paints everything orange. Golden hour lives between `#ffd9b0` and `#ffc48c`.
- **Golden hour is balanced for you.** Under a low warm sun (day, `sunEl` below about 30) the engine corrects the white balance about halfway, keeps the horizon opposite the sun cool, and lights haze mostly from the sky. So do not cool `grade.tint` to compensate, and do not push `sunColor` further to win the orange back. `engine.adapt = 0` shows the raw light.
- **`fog.density`** 0.003–0.007 clear, 0.008–0.013 misty, above 0.02 only under water. Keep `fog.h` (falloff height) at 3–6 so mist lies in the hollows and the board stays crisp.
- **`fog.rays`** is the strength of light shafts, independent of density. A shaft appears where lit air is surrounded by shade: between trees, through windows, arches and broken roofs. Open ground never hazes over. Give it something to pass through.
- **`night`** switches on lamps, windows, stars. Key it a little before the sky is dark (0.5–0.7 at blue hour).
- **Neighbouring keys** are interpolated. Swinging the key light by more than 75° while `night` changes is treated as sun handing over to moon: the light dips, moves, returns.
- **`back`** is the cabinet behind the piece. Keep it dark and brownish; it should never compete with the diorama.
- **`grade`**: stay within `sat` 1–1.08, `contrast` 0.97–1.04. `lift` in the 0–10 range (`#02040a`).

## Lamps

`engine.lights.add({ x, y, z, color, intensity, radius, night, flicker, priority })`: register as many as you like. The nearest important ones get one of 4/6/8/12 real lights (low to ultra) and fade in and out, so nothing pops.

- Lantern: intensity 14, radius 9. Street lamp: 38 and 15. Give heroes of the scene `priority: 3`.
- Lamps cast no shadows. Keep the radius short near walls.
- An `emissive` surface glows but lights nothing. Pair windows with a lamp just outside the wall.
- Emissive intensity 5–10 for windows, 20–30 for bulbs. Beyond that it only burns white.
- `lights.flash(x, y, z, color, intensity, radius)` lasts one frame, for impacts and projectiles. Call it every frame while the effect lives; it is pooled and free of allocations.

## Materials

Every `MeshStandardMaterial`/`MeshPhysicalMaterial` gets the surface core without asking: contact-hardening sun shadows, cloud shadows, ambient occlusion and colour bleeding on indirect light, wetness with puddles and ripples, caustics and wet shoreline, specular anti-aliasing, reflections of nearby things on glossy surfaces.

Opt out in `mat.userData`, before the first render: `noGlobal` (everything), `noWet`, `noCaustics`, `noClouds`, `noAO`, `noSSR`.

- **Albedo**: stay between about `#2a2a2a` and `#d8d8d8`. Pure white and black kill bounce and AO.
- **Roughness** under about 0.4 picks up reflections of its surroundings; at 0.1–0.3 on a floor they are the main event.
- **Indoor or covered things** in a rainy level: `noWet`.
- **Texture budget**: WebGL2 guarantees 16 per material. three uses 2, the core up to 7 (noise, AO, shadow search, water, caustics, two for reflections). It drops its own features before going over, so with more than about 7 maps of your own you silently lose reflections first.
- **Patches** (`patchMaterial`) can read `gSun` (0..1 sun visibility) and `gAO` in `fragLight` and `fragOut`, and `gWet` (x wet, y puddle, z submerged) from `fragNormal` on. Core uniforms are prefixed inside materials, so you may declare `tNoise` or `tOpaque` yourself.

## Layers

`setLayer(obj, LAYER.X)`; put things on exactly one.

- `OPAQUE`: solid, incl. alpha test. The only layer that receives AO, casts and gets reflected.
- `REFRACT`: water, glass, ice. May sample `U.tOpaque` (linear HDR; mipmapped on high and ultra, so `textureLod(tOpaque, uv, 3.0)` is frosted glass there and clear glass below) and `U.tOpaqueDepth`.
- `FX`: particles, beams, rings. Drawn last, premultiplied linear HDR, then haze, lens and film on top.
- `SHADOW`: invisible, only casts. Cheap proxies for dense foliage or refractive objects.

Custom shaders get sun shadow and clouds from `src/render/sunshadow.ts` (`SUN_SHADOW_GLSL`, `sunShadow(p)`), and the sky from `src/render/sky.ts` (`SKY_GLSL`, `skyRadiance(dir, roughness)`).

## Camera and lens

- `engine.focus`: what the camera looks at. Drives focus distance and lamp priority. Set it every frame.
- `engine.dof.aperture`: 0.25 in play (the whole playfield is sharp, only the far cabinet melts), 0.5–0.8 for beauty shots, 1 for a macro extreme. `dof.band` overrides the depth of the sharp zone, `dof.focusDistance` the focus itself.
- Jumping the camera is fine: temporal data is dropped for one frame.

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

The diorama's bounds are measured once after `setAtmosphere`. They fit the shadow map, the haze volume and the shelf. Things that travel far outside should be `noFit`.

Never at runtime: change the number of lights in the scene, toggle `castShadow` on lights, or add a second shadow-casting light. All of these recompile every material.

## Looking at one thing

Add `&dbg=` to any page: `ao`, `gi`, `fog`, `shadow`, `depth`, `normal`, `bloom`, `coc`, or `nofx` (no lens, no bloom). `&q=low|medium|high|ultra` picks the quality.

## Quality

| | low | medium | high | ultra |
| --- | --- | --- | --- | --- |
| pixel ratio cap, MSAA | 1, none | 1.25, 2× | 1.5, 4× | 2, 4× |
| shadow map, filter | 1024, fixed, every 2nd frame | 2048, soft, every 2nd frame | 4096, soft | 4096, softest |
| AO and bounce | no | yes | yes | yes |
| haze | closed form | ¼ res, 16 steps | ½ res, 28 | ½ res, 48 |
| shafts | no | yes | yes | yes |
| bokeh, reflections | no | no | yes | yes |
| lamps | 4 | 6 | 8 | 12 |
