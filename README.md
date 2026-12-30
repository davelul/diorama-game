# Vitrine

> *The moths are in the cabinet again.*

A tower defense game on twelve handmade dioramas. An old conservator's display cabinet holds twelve miniature landscapes, each with a tiny
lamp burning inside. The household pests want the light. You are a carved wooden archer the size of a thumb.

You walk the diorama yourself, your bow fires on its own, dead pests drop coins, and you pour the coins into foundations to raise
contraptions made of things from a sewing box, a toy chest and a physics cabinet. Alone, or up to four friends online, each on their own screen.

Three.js, TypeScript, WebGL2. No downloaded assets: every mesh, texture, sound and note of music is made by the code.

## Play

```sh
npm install
npm run dev        # http://localhost:5173
```

| | Keyboard | Gamepad |
|---|---|---|
| Walk | WASD (arrows too, when alone) | left stick |
| Build / upgrade | walk onto a foundation, **hold** 1–9 (or E to browse, then hold E) | A |
| Dash | Space or Shift | B or right trigger |
| Special / ultimate | Q / R | X / Y |
| Call the wave early | G | d-pad up |
| Turn and zoom the view | Z, C, mouse wheel | right stick |
| Pause | Esc or P | Start |

Standing still for a moment steadies your aim. Touch screens work too. All keys can be changed under Settings; the language switches
between English and Norwegian there as well. Progress is kept in the browser.

**With friends:** choose *Play together* and send the link or the room code. The game runs on the host's machine and connects directly
between browsers (WebRTC). If the host leaves, the run ends.

## Build and publish

```sh
npm run build      # type check + dist/, plain static files with relative paths: any web host will do
npm run preview
VITE_OFFLINE=1 npm run build   # without online play and downloads, for hosts that block WebRTC
```

`.github/workflows/pages.yml` publishes to GitHub Pages. It only runs when somebody starts it by hand.

## Work on it

| Where | What |
|---|---|
| `src/sim` | the rules: deterministic, 30 steps a second, no three.js |
| `src/content` | heroes, towers, pests, charms, waves, difficulty |
| `src/levels/<id>` | one folder per diorama: `def.ts` (roads, foundations, waves) and `art.ts` (everything you see) |
| `src/render`, `src/kit` | light, fog, reflections, lens; water, terrain, plants, materials, building parts |
| `src/view` | figures, towers, pests, effects: shows the state of the rules |
| `src/net`, `src/audio`, `src/ui` | co-op, synthesised sound, menus and HUD |

```sh
npm test
node tools/shot.mjs "level=cove&day=0.4" out.png      # a picture without a screen or a graphics card
node tools/e2e.mjs out/                                # through the menus, a build, a wave, the report
node tools/soak.mjs cove                               # bots play a whole run in the real view
node tools/balance.mjs --levels cove --seeds 4        # bots play the rules only, win rates in a table
```

`/?level=cove&bot` watches the game play itself; `/?lab=…` opens the workbenches (materials, water, figures, sound). Start with
[docs/DESIGN.md](docs/DESIGN.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); [docs/LEVELS.md](docs/LEVELS.md) tells how to make a diorama.
