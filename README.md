# Vitrine

> *The moths are in the cabinet again.*

Two games in one handmade world. An old conservator's display cabinet holds miniature landscapes, each with a tiny lamp burning inside, and the
household pests want the light. You are a carved figure the size of a thumb. Play alone, or up to four friends online, each on their own screen.

**Guard the Lamp** is a tower defense on twelve dioramas. You walk the diorama yourself, your weapon works on its own, dead pests drop
coins, and you pour the coins into foundations to raise contraptions made of things from a sewing box, a toy chest and a physics cabinet.
Six figures: four who shoot, Saga with a sword, and Rune with a quill and some magic.

**Night Swarm** is about staying alive until morning. Six open arenas, one figure per weapon, and more pests every minute. Glimmers from
the fallen give levels, levels give cards, and weapons grow until they turn into something else. What you bring home buys lasting help from
the Sewing Box and opens new figures, arenas and harder nights.

Three.js, TypeScript, WebGL2. No downloaded assets: every mesh, texture, sound and note of music is made by the code.

## Play

```sh
npm install
npm run dev        # http://localhost:5173
```

| | Keyboard | Gamepad |
|---|---|---|
| Walk | WASD or arrows | left stick |
| Build / upgrade *(Lamp)* | walk onto a foundation, **hold** 1–9 (or E to browse, then hold E) | A |
| Dash | Space or Shift | B or right trigger |
| Special *(Lamp)* / great ability | Q / R | X / Y |
| Call the wave early *(Lamp)* | G | d-pad up |
| Turn and zoom the view | Z, C, mouse wheel | right stick |
| Pause | Esc or P | Start |

In Guard the Lamp, standing still for a moment steadies your aim. Touch screens work too. All keys can be changed under Settings; the language switches
between English and Norwegian there as well. Progress is kept in the browser.

**With friends:** choose *With friends* beside either game and send the link, the QR code or the five letters; or invite somebody into a run you started
alone, from the pause page. The game runs on the host's machine and connects directly between browsers (WebRTC); nothing is stored
anywhere. Friends can come in late and come back after a reload. In Guard the Lamp a friend takes the run over if the
host leaves, and the wave starts again.

**Guard the Lamp in one breath:** the pests want the Lamp, not you. They crawl in through a hole at the rim of the diorama, nothing can touch
them before they are out in the light, and only what you protect can be hurt: the Lamp. Some pests jam a tower for a while, and some run
off with coins. You will not win every time: read the report, try other contraptions, other foundations, another figure.

**Night Swarm in one breath:** here they want *you*. Walk, pick up what glitters, choose one card at a time, stay out of everything drawn in
red, and light the lamps you find. A fallen friend can be helped up by standing in their circle.

## Build and publish

```sh
npm run build      # type check + dist/, plain static files with relative paths: any web host will do
npm run preview
VITE_OFFLINE=1 npm run build   # without online play and downloads, for hosts that block WebRTC
```

`.github/workflows/pages.yml` publishes to GitHub Pages when `.github/release` changes on `main`, or when somebody starts it by hand, so
ordinary commits never replace the game people are playing.

## Work on it

| Where | What |
|---|---|
| `src/sim` | the rules: deterministic, 30 steps a second, no three.js |
| `src/content` | heroes, towers, pests, charms, waves, difficulty |
| `src/levels/<id>` | one folder per diorama: `def.ts` (roads, foundations, waves) and `art.ts` (everything you see) |
| `src/render`, `src/kit` | light, fog, reflections, lens; water, terrain, plants, materials, building parts |
| `src/view` | figures, towers, pests, effects: shows the state of the rules |
| `src/swarm` | Night Swarm: its own rules, content, arenas, crowd renderer, effects, interface and netcode |
| `src/net`, `src/audio`, `src/ui`, `src/door` | co-op, synthesised sound, menus and HUD, the loading screen |

```sh
npm test
node tools/shot.mjs "level=cove&day=0.4" out.png      # a picture without a screen or a graphics card
node tools/e2e.mjs out/                                # through the menus, a build, a wave, the report
node tools/soak.mjs cove                               # bots play a whole run in the real view
node tools/balance.mjs --levels cove --seeds 4        # bots play the rules only, win rates in a table
node tools/swarm-bot.mjs --stages meadow --runs 8     # the same for Night Swarm
```

`/?level=cove&bot` and `/?swarm=meadow&bot` watch the games play themselves; `/?lab=…` opens the workbenches (materials, water, figures, sound). Start with
[docs/DESIGN.md](docs/DESIGN.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); [docs/LEVELS.md](docs/LEVELS.md) tells how to make a diorama,
[docs/SWARM.md](docs/SWARM.md) is the design of Night Swarm,
[docs/UPGRADES.md](docs/UPGRADES.md) judges every upgrade, and [docs/gameplay.md](docs/gameplay.md) holds the numbers.
