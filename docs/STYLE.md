# STYLE — the anime look (supersedes "Art direction" in DESIGN.md)

The person who ordered the game played it and asked for: **cel-shaded anime style, higher quality on everything, better trees and grass, and good performance.**
The dioramas, their layouts and stories stay. How they are *drawn* changes completely.

## One sentence
A hand-painted background from a lush animated feature film, with cel-shaded characters moving on top of it, standing as a diorama on a desk by a window.

## The ten rules
1. **Light has steps.** Two tones, lit and shade, with a narrow half-tone between them. The edge is crisp but anti-aliased. Never a smooth plastic gradient, never noisy soft shadows. Cast shadows have the same colour and the same crisp edge as form shade: they read as one painted shape.
2. **Shade is a colour, not darkness.** Shade = the surface colour shifted toward the sky (blue-violet by day, plum at dusk, teal-indigo by moon), with saturation kept or raised. Darkest shade in daylight is about 45 % of the lit value. Nothing goes grey or black.
3. **Ink lines.** Thin, coloured (a deep version of the colour underneath, never pure black), slightly thicker on silhouettes than on inner edges, thinner with distance. Strong on heroes, pests, towers and props; light on buildings and rocks; none inside foliage, grass, water, clouds. About 1.5–2 px at 1080p on a hero, 1 px on scenery.
4. **Surfaces are painted, not scanned.** Large calm colour areas, a few confident brush strokes, a hand-painted gradient (warmer and lighter at the top, cooler toward the ground), edges picked out with a lighter stroke. No photographic grain, no fine noise, no scratches, almost no normal map. If a detail would shimmer when the camera moves, it is not there.
5. **Foliage is masses with a drawn edge.** A tree is a few big round clumps with a clear light side and shade side (normals from the clump, not from the leaf), leaf-shaped cut-outs along the silhouette, some leaf strokes on the boundary between light and shade, dapples of light. Bark in three tones with a few strokes. Trees sway as clumps, leaves flutter.
6. **Grass is a meadow, not a carpet of wires.** Broad soft blades in tufts, root colour equals the ground colour beneath (seamless), tips lighter and warmer, all lit with the ground's normal so the meadow shades as one surface. Bands of lighter grass travel through it when the wind blows. Clean cut paths. Flowers in drifts, large enough to read from the play camera.
7. **Water keeps its physics and gets drawn.** The simulation, run-up, breakers and caustics stay. Colour in clear bands from shallow turquoise to deep blue, foam as crisp white shapes with a hard edge and holes, caustics as a bright painted net, star glints in the sun path, reflections simplified and wavy.
8. **Skies and air are painted.** Towering cumulus with cel shading, big soft gradients, stars that are stars. God rays as clean broad shafts. Fog as coloured layers of depth (aerial perspective), not as grey.
9. **Characters are anime characters.** Big heads (about 1 : 2.5), large expressive eyes, hair or hood in clean locks with a highlight band, strong silhouettes, two-tone cel shade plus a rim light on the light side, blinking, squash and stretch, held poses. Faces are drawn, not modelled. Pests are creatures with character: bold shapes, big eyes, pattern in flat colours.
10. **Effects are drawn frames.** Hard-edged flat shapes in 2–3 tones that change on twos: star-shaped hits, crescent slashes, ring bursts, smoke as round cel puffs with a shade side, speed lines, a white-hot core with a coloured rim. Short and clear. No soft additive fog balls.

## Palette
Sunlit greens lean yellow, shaded greens lean blue. Skies are generous. Every diorama keeps its key colours but 15–25 % more saturated and clearly lighter in the mid-tones; one strong accent. Night is deep blue and *readable*, with warm windows.
Values matter more than hue: squint, and road, build sites, pests and the Lamp must still separate from the ground. The road is the calmest and one of the lightest shapes in the picture; pests are the most contrasted.

## What must not happen
Shimmer, vibration, crawling lines, dithering patterns, lines on every leaf, black outlines everywhere, washed-out pastel mush, dark muddy shade, plastic highlights, photographic textures next to flat colour, things that look like a default toon shader on default shapes.

## Technique (contract)
- Cel lighting lives in **one place**, `src/render/surface.ts` (+ `patch.ts`), and reaches every Standard/Physical material by itself. Do not write your own lighting. A ShaderMaterial that needs light uses the shared GLSL `CEL_GLSL` exported from `src/render/cel.ts`.
- Per material, through `mat.userData` before first render: `ink` 0..1 (line strength, default 0.6; 0 for foliage, grass, water, sky, cloth-thin things), `cel: false` (opt out), `rim` 0..1 (rim light, default 0; characters 1), `flat` 0..1 (how much the shade ignores the normal: foliage and grass use 1 together with clump/ground normals).
- Metal, glass, lacquer: flat colour + one hard highlight shape + a simple two-tone reflection. No mirror-like environment noise.
- Colour comes from vertex colour/instance colour and painted gradients first, textures second.

## Performance is part of the look
Cel shading is *cheaper* than what it replaces. We cash that in. Targets on screen in a full wave:
| | low | medium | high |
|---|---|---|---|
| draw calls, all passes | ≤ 180 | ≤ 260 | ≤ 350 |
| triangles, all passes | ≤ 0.6 M | ≤ 1.2 M | ≤ 2.0 M |
| full-screen passes | 3 | 6 | 9 |
Integrated laptop graphics at 1080p on medium: 60 fps is the goal. Overdraw from leaf cards and grass is the thing to watch: opaque or alpha-tested with tight cut-outs, never blended; far tufts merge into bigger ones.
