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
  portrait?(hero, rect, color) { … },             // draw the 3D figure in this CSS-px rect with this player ribbon; hero null = nothing (optional)
  lastRoom?() { … },                              // `lastRoom` from '@/net': offers "Back to ABCDE" at the lobby door after a reload (optional)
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
load.team([{ name, color, progress }]);           // online: who has unpacked how much (optional)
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

`hud.announce(title, line, kind)`, `hud.toast(text)`, `hud.setHidden(bool)`, `hud.menuOpen`. `ui.stopHud()` when the run ends. `ui.toast(text)` works with no HUD (menus, after a lost connection).
While any page is open over the HUD (`v-covered` on the root, `hud.covered`), specimen cards, hints and announcements are hidden and their clocks stand still, so nothing is missed.

### Building, exactly
`settings.pour` is `hold` (default) or `tap` ("pay at once"). A hero pours `max(RULES.pourMin, price × RULES.pourShare)` coins per second: 1.1 s for a 50-coin tower, 1.33 s from 60 coins up.
| | hold (default) | tap |
|---|---|---|
| keyboard, at an empty plot | **hold 1–9** until it stands; the hoop is not needed | tap 1–9 |
| keyboard, with the hoop | tap E (hoop opens) → **hold 1–9**. Or tap 1–9 (chosen, hoop closes, the plate says "Hold E") → **hold E** | tap E → tap 1–9 |
| pad | tap A (hoop opens) → right stick or LB/RB to the tower → **hold A** | tap A |
| mouse | click the plate or the plot → **hold** the button on the tower | click |
| touch | tap the plate or the plot → tap a tower to read about it → **hold** it (on a small screen the first tap only selects) | second tap |

When the tower stands the pour ends, also if the button is still down: it never runs on into the upgrade. Holding E at a standing tower pours into its next level.
Letting go early keeps the coins on the plot (`plot.poured`); the plate shows `40 / 90` and nudges.

## Pause, results, photo, failure
```ts
ui.pause({ state, localSlots, online, isHost, onResume, onRestart, onQuit, onPhoto });     // settings and how-to are inside; closes itself
ui.result({ state, def, localSlots, online, isHost, date, onNext?(id), onRetry, onCabinet, onEndless?, onLobby?, onPhoto? });
   // reads phase victory/defeat, runs applyRun, saves the profile, stamps the stars, lists what was unlocked
const ph = ui.photo({ day, aperture, focus, fov, onChange(p), capture(): Promise<Blob>, onExit, def? });   // def = the museum label on the picture, default the last HUD's; ph.setFocus(v) after a click in the world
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

**One press does one thing.** Each physical press has a number; the first action that has an effect spends it (Esc is both `cancel` and `pause`, but either closes the hoop or opens the pause sign, never both).
**Pages get input alone.** While `ui.input.menuMode` is on, presses go only to the page (arrows, Enter, Esc/B, Tab/shoulders); releases still reach the HUD, so nothing stays held. P / Start closes a page only when the pause sign is in the stack. Tests: `tests/input.test.ts`.

## Adding a page
Extend `Screen` (`src/ui/screens/screen.ts`): build DOM in `build()`, it is rebuilt on language change; `onBack()` returns true when it handled Esc/B itself. Mark the control that should have focus first with `auto: true` (`data-auto`), the back control with `back: true`. Arrow keys find the nearest control by geometry; sliders keep left/right for themselves and up/down walks them in reading order. Scrolling boxes get class `cue` for the fade that says there is more. Strings go in `src/ui/strings.ts` as `l(en, no)`.
Level pictures: `public/previews/<levelId>.jpg` (about 960×600) replaces the engraved stand-in in the cabinet, the lobby and the loading label.

## Lab and screenshots
`/?lab=ui&screen=…` shows any page over the real renderer. `/?page=ui&screen=…` (dev only, not in a release build) shows the same page as plain DOM: no engine, no WebGL.
`node tools/shot-ui.mjs <outPrefix> [--size 390x844] [--still picture.png] "screen=menu&progress=1" "screen=radial&lang=no" …` takes screenshots of the latter outside the render queue, one browser at a time.

Screens: `hud wave boss radial branch draft touch · menu cabinet hero couch lobby workbench drawer badges settings how · pause victory defeat photo loading fail · icons icons2 things pests`.
Parameters: `lang=no progress=1 touch=1 pad=1 nav=1 players=4 couch=2 hints=1 near=1 plot=5 tower=thimble lvl=2 gold=600 want=globe poured=40 pick=stave live=1 join=1 room=1 code=ABCDE tab=controls bg=dark fresh=1 t=3` (`t` = seconds to run before the picture).
