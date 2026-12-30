# VITRINE — architecture & working agreement

TypeScript + Vite + three r188 (`WebGLRenderer`, WebGL2). No external art assets: everything is procedural and original. Read `docs/DESIGN.md` first.

## Data flow
```
input ─► Session (LocalSession | NetHost | NetClient) ─► Sim.step @30 Hz ─► GameState + SimEvent[]
                                                             │
                       GameView (systems: enemies, heroes, towers, plots, projectiles, pickups, zones, vfx, weather, camera)
                       UI (DOM)            Audio (WebAudio)
```
- `src/sim/types.ts` is **the** contract. Sim is pure TS, deterministic, no three/DOM. View/UI/audio only *read* state and events.
- Interpolate everything that moves: `lerp(e.px, e.x, ctx.alpha)`; ages: `ctx.now - e.hitT`.
- Forward for angle `a` is `[sin a, cos a]` (0 = +Z, PI/2 = +X). Y up. 1 unit ≈ 1 "mini-metre": hero 1.6 tall, road 3 wide, cottage 4–6, trees 4–9. Diorama ≈ 60×52.
- `src/levels/<id>/def.ts` = gameplay data (pure, importable in Node). `src/levels/<id>/art.ts` = `buildArt(ctx): LevelArt`.

## Rendering (`src/render`)
Pass order: preRender GPU sims → shadows → OPAQUE layer (HDR+MSAA) → copy to `U.tOpaque/tOpaqueDepth` → REFRACT layer (water, glass, ice) → FX layer (particles, decals, glows) → post → screen.
- `LAYER` / `setLayer(obj, LAYER.X)` in `render/shared.ts`. `U` holds shared uniforms; reference by identity.
- Extend standard/physical materials with `patchMaterial(mat, ...patches)` (`render/patch.ts`), never raw `onBeforeCompile`. Patches compose. `depthMaterialFor(mat)` → assign to `mesh.customDepthMaterial` when vertices move.
- `ShaderMaterial`s output **linear HDR**, no tonemapping/colorspace includes.
- `engine.lights.add({...})` / `.flash(...)` instead of creating PointLights (changing light count recompiles shaders).
- Engine applies atmosphere from `LevelArt.atmosphere` at `state.day`.

## Budgets (High preset, 1080p, mid-range discrete GPU → 60 fps; laptop iGPU on Low → 45+)
≤ 250 draw calls opaque, ≤ 2.0 M triangles on screen, ≤ 90 shader programs, ≤ 400 MB textures. Merge static geometry by material (`Batch`), instance everything repeated.
No per-frame allocations in hot paths. Level load ≤ 4 s on a normal laptop (generate geometry smartly; yield with `await` if long).

How fine a shape is modelled follows the quality: `src/core/detail.ts` (`detail`, `sides`, `bevelled`, `keepRows`, `shrink`), set by the engine before a level is built. The kits read it; `lathe(…, { exact: true })` opts out (lenses need it).
The sun shadow map is in two parts (`src/render/shadows.ts`): what stands still is drawn a share at a time (`shadowShares` in `quality.ts`) and kept, what moves is drawn on top. Movers are found by themselves (bones, a changed place, instances or visibility, a bespoke `customDepthMaterial`); `userData.sways` on a mesh or depth material marks slow sway that may lag. Layer bits 8 to 16 are lent to casters while it draws: do not use them.

## Tools
- `node tools/cost.mjs --levels cove,mill --q low,medium,high --mem --js --out dir [--against old/cost.json]` — what a frame of play costs: calls and triangles per pass, the heaviest objects by name, bytes sent per frame, textures and buffers alive, our own script. Counts are the same on every machine; its milliseconds are not.
- There is no shared dev server. Every tool in `tools/` opens its own short-lived one on a free port and closes it when done (`tools/server.mjs`), always serving the files as they are at that moment. `VITRINE_URL=http://…/` points a tool at an already built site instead. For a browser of your own: `npm run dev`.
- `node tools/audio-clicks.mjs [detector] [sounds] [mixes] [--only=busy,night]`: does anything crackle? Renders the real sound engine with bots at the table and looks for clicks; exit code 1 if it finds any. `tools/audio-render.mjs jobs.json dir` writes WAV files, `/?lab=audio` is the listening room.
- `node tools/shot.mjs "<query>" out.png [--step seconds] [--frames n] [--size WxH] [--eval js] [--ui]` — headless render (SwiftShader, CPU). Also `--batch jobs.json`. A machine-wide semaphore queues shots: keep sizes ≤ 1280×720, batch related shots, don't loop wildly. Put shots in the scratchpad dir, not the repo.
- **The box has 4 cores for everyone: get many pictures out of one page load.** `--views "day=0.05;day=0.5&cam=30,20,40;beauty=1"` renders each view from the same load (`out-0.png`, `out-1.png`, … + contact sheet `out.png`). Works for `?lab=level`, for runs (`day`, `yaw`, `zoom`, `hero=x,z`) and any lab returning `set(params)`. Iterate at 960×540 or 800×450 with `q=medium`; use high only for final checks. Keep your scratch files in your own subfolder of the scratchpad (it is shared).
- Labs: `/?lab=<file>` → `src/labs/<file>.ts` default-exports a `LabFactory`. Make your own lab; it isolates you from other people's half-finished files. `?lab=level&level=<id>&day=0.4&cam=yaw,pitch,dist,tx,ty,tz,fov` views a diorama; `&beauty=n` uses its beauty shot; `&mech=i,active,0.5`.
- Game: `/?level=testbed&build=0:watch:3,4:lens:4a&day=0.5`.
- `npm run typecheck` (fast), `npm test`.
- **Look at your screenshots with the Read tool and be your own harshest art critic.** Iterate until you'd put it in a trailer, then once more.

## Ownership (one shared working tree — touch only your files)
| area | owner | files |
|---|---|---|
| engine, post, sky/IBL, volumetrics, backdrop, global patches | render | `src/render/*` except `water/` |
| water, waterfalls, streams, lava, caustics | water | `src/render/water/**`, `docs/kit-water.md` |
| material library, geometry toolkit, building & prop kit | kit | `src/kit/{textures,materials,batch,geo,build,props,index}*`, `docs/kit-build.md` |
| terrain, slab edge, plinth, roads, vegetation | land | `src/kit/{terrain,plinth,flora,grass,trees,rocks}*`, `docs/kit-land.md` |
| gates: openings pests come out of, their life, how pests leave the dark | gates | `src/kit/gates/**`, `src/view/gates*.ts`, `src/labs/gates.ts`, `docs/LEVELS.md` "Gates" |
| rules, content, balance | sim | `src/sim/*` (not `path.ts` signature), `src/content/**`, `tests/sim*` , `tools/balance*` |
| pest models & animation | pests | `src/view/enemies*`, `src/view/pests/**` |
| hero, soldier models & animation | heroes | `src/view/{heroes,soldiers}*`, `src/view/figures/**` |
| towers & plots | towers | `src/view/{towers,plots}*`, `src/view/towers/**` |
| particles, projectiles, pickups, zones, combat text, weather | vfx | `src/view/{vfx,projectiles,pickups,zones,weather}*`, `src/view/fx/**` |
| HUD, menus, touch, i18n strings | ui | `src/ui/**`, `src/core/input*` |
| the page's own loading screen (written into index.html), getting ready behind it | ui | `src/door/**`, `src/game/{ready,showcase}.ts`, `door()` in `vite.config.ts`; see `docs/ui.md` |
| music & SFX | audio | `src/audio/**` |
| online co-op | net | `src/net/**`, `tests/net*` |
| app glue, game view, session, levels registry, docs | lead | `src/{app,main}.ts`, `src/game/**`, `src/view/{gameview,camera,types}.ts`, `src/levels/index.ts`, `src/levels/types.ts` |
| each diorama | level artist | `src/levels/<id>/**` |

Rules: need a change in someone else's file or in a contract (`sim/types.ts`, `levels/types.ts`, `render/patch.ts`…)? Additive, tiny, type-safe changes to contracts are OK — make them surgically and mention them in your report. Otherwise report the need.
Import only `import type` across areas where possible; runtime imports across areas go through each area's public entry.

## Git
Commit your own paths early and often with **`tools/commit.sh "<area>: message" <path> [<path>...]`** — it takes a machine-wide lock, stages only those paths (new files included) and adds the attribution lines. Do not use bare `git add`/`git commit`: the index is shared and commits get mixed up. **Never** push, stash, reset, checkout, rebase, amend or touch other people's changes. No model names/ids in code or commit messages of your own.
