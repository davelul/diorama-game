# UI — integration

Framework-free TypeScript + DOM. Import everything from `@/ui` (and `InputManager` from `@/core/input`). CSS and fonts come with the import.
The UI owns `#ui` (HUD, menus) and listens on `#stage` (pointer, wheel, touch). It never touches three.js; the app hands it small callbacks.

## Boot
```ts
import { UI, MenuFlow } from '@/ui';
const ui = new UI(document.getElementById('ui')!, document.getElementById('stage')!);
await ui.ready;                 // textures + fonts, ~100 ms
ui.onSound = (id) => audio.ui(id);          // 'hover' | 'press' | 'stamp' | 'dial' | 'open' | 'close' | 'deny' | 'coin' | 'type' | 'tie' | 'switch' | 'tick'
ui.store.onChange((d) => applySettings(d.settings));     // quality, volumes, shake, damageNumbers, showFps… also call once at boot
```
Every frame, **before** reading input: `ui.update(dt)` (polls pads, edge-triggers, menu navigation).

`ui.store` (`Store`): `data`, `settings`, `profile`, `update(fn)`, `set(key, v)`, `once(id)`, `export()/import()/reset()`. Versioned localStorage, survives blocked storage.
`Settings`: `quality('auto'|low|medium|high|ultra) master music sfx ambience damageNumbers shake rumble calm uiScale pour clickMove invertCam hints showFps binds`.
`ui.calm` = reduced motion is on (setting or OS): also use it for camera shake.

## Menu flow (menus, cabinet, lobby, all sub-screens wired together)
```ts
const flow = new MenuFlow(ui, {
  lobby,                                          // LobbyApi from src/net, or null (hides online)
  startRun(req) { … },                            // player pressed Begin (or the host did; also fired on guests when lobby.state.starting turns true)
  backdrop?(levelId, view) { … },                 // 'menu' | 'cabinet' | 'hero': show/orbit this diorama behind the UI (optional)
  portrait?(hero, rect) { … },                    // draw the 3D figure in this CSS-px rect; null = nothing (optional)
  capture?…                                       // see photo mode
});
flow.menu();                                      // main menu. ?join=ABCDE goes straight to the lobby: flow.start()
flow.cabinet();                                   // level select (use after a run)
flow.lobby();                                     // back to the room after an online run
flow.close();                                     // remove all menu screens (call when the run starts)
```
`RunRequest = { setup: RunSetup; localSlots: number[]; online: boolean; date?: string }`. `setup.players[i].perks` and `unlockedTowers` are filled from the save.
For couch play the input slots are already assigned (`ui.input.assign`), input slot *i* ↔ `localSlots[i]`.

## Loading
```ts
const load = ui.loading({ levelId, def? });       // museum label; def (name, place, blurb) may come later: load.def(def)
load.progress(0.4);                               // 0..1
await load.done();                                // fades out
```

## A run
```ts
const hud = ui.startHud({
  def, localSlots, online, canSpeed: session.isHost,
  send: (slot, cmd) => session.send(slot, cmd),
  project: (x, y, z) => ({ x: px, y: py, behind }),        // world → CSS px
  onPreview: (i, p) => view.plotUi(…),                      // p = { plot, tower, branch, level } | null: ghost on the plot
  onPause: () => …,                                         // open ui.pause(…)
  pick: (x, y) => ({ x, z }) | null,                        // screen → ground, for pings (optional)
});
// each frame
ui.update(dt);
const cam = ui.input.takeCamera();                          // { yaw: deg, zoom: factor } since last call
rig.yawOff += cam.yaw; rig.zoom = clamp(rig.zoom * cam.zoom, 0.6, 1.4);
localSlots.forEach((slot, i) => {
  const h = state.heroes[slot];
  session.setInput(slot, { ...ui.input.move(i, rig.yaw, h), pour: hud.pour(i), focus: 0 });   // yaw in degrees
});
session.update(dt); const ev = session.drainEvents(); for (const e of ev) hud.event(e);
hud.update(session.state, dt, { ping, pings, reconnecting });
```
The HUD turns every button (keyboard, pad, touch, HUD clicks) into `send()`: dash, q, r, ready, select/build/upgrade/sell, mech, charm, reroll, ping, speed. The app sends nothing itself.

Clicks on the world: `ui.input.onTap = (x, y, kind) => { const hit = pick(x, y); … }`. Suggested: if a plot is within 2 u of the hit → `if (!hud.tapPlot(plot)) ui.input.moveTo(0, plotPos)`; near a mechanism → `hud.tapMech(i)`; else if `settings.clickMove && kind === 'mouse'` → `ui.input.moveTo(0, hit)`.

`hud.announce(title, line, kind)`, `hud.toast(text)`, `hud.setHidden(bool)`, `hud.menuOpen`. `ui.stopHud()` when the run ends.

## Pause, results, photo, failure
```ts
ui.pause({ state, localSlots, online, isHost, onResume, onRestart, onQuit, onPhoto });     // settings and how-to are inside; closes itself
ui.result({ state, def, localSlots, online, isHost, date, onNext?(id), onRetry, onCabinet, onEndless?, onLobby?, onPhoto? });
   // reads phase victory/defeat, runs applyRun, saves the profile, stamps the stars, lists what was unlocked
ui.photo({ day, aperture, focus, fov, onChange(p), capture(): Promise<Blob>, onExit });
ui.fail('webgl' | 'crash' | 'context', detail?);
ui.webglOk()                                                                                // false → ui.fail('webgl')
```

## Suggested app states
```
boot → flow.start() ─► menu ─► cabinet ─► startRun(req)
startRun: flow.close(); load = ui.loading(…); build GameView with progress; hud = ui.startHud(…); load.done()
run: pause ⇄ ui.pause; phase 'victory'|'defeat' (wait ~1.6 s for the moment to land) → ui.stopHud(); ui.result(…)
result: onNext(id) → startRun for that level · onRetry → same setup, new seed · onCabinet → dispose view, flow.cabinet() · online → flow.lobby()
```

## Input slots
`ui.input.solo()` = one player on every device (default). Couch: `assign(slot, { kind:'kb', scheme:'left'|'right' } | { kind:'pad', index })`. `glyph(slot, action)` gives the right key cap for the device used last. `rumble(slot, strength, ms)`.

## Lab
`/?lab=ui&screen=hud|wave|boss|radial|branch|draft|touch|menu|cabinet|hero|couch|lobby|workbench|drawer|badges|settings|pause|victory|defeat|how|photo|loading|fail|icons|icons2|things|pests` + `&lang=no&players=4&couch=2&touch=1&bg=dark&scene=1`.
