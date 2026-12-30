# UI — integration

Framework-free TypeScript + DOM. Import everything from `@/ui` (and `InputManager` from `@/core/input`). CSS and fonts come with the import.
The UI owns `#ui` (HUD, menus) and listens on `#stage` (pointer, wheel, touch). It never touches three.js; the app hands it small callbacks.

## Boot
```ts
import { UI, MenuFlow } from '@/ui';
const ui = new UI(document.getElementById('ui')!, document.getElementById('stage')!);
await ui.ready;                 // patterns + fonts, ~100 ms
ui.onSound = (id) => audio.ui(id);          // 'hover' | 'press' | 'stamp' | 'dial' | 'open' | 'close' | 'deny' | 'coin' | 'type' | 'tie' | 'switch' | 'tick'
ui.store.onChange((d) => applySettings(d.settings));     // quality, volumes, shake, damageNumbers, showFps… also call once at boot
```
Every frame, **before** reading input: `ui.update(dt)` (polls pads, edge-triggers, menu navigation).

`ui.store` (`Store`): `data`, `settings`, `profile`, `update(fn)`, `set(key, v)`, `once(id)`, `export()/import()/reset()`. Versioned localStorage, survives blocked storage.
`Settings`: `quality('auto'|low|medium|high|ultra) master music sfx ambience damageNumbers shake rumble calm uiScale pour clickMove invertCam hints cutin showFps binds`.
`ui.calm` = reduced motion is on (setting or OS): also use it for camera shake.

Portraits (`@/ui/pictures`): screens draw the ink icon at once and the painted picture takes its place. Heroes are files in `public/heroes` (`node tools/hero-pics.mjs` draws them anew); pests in `public/pests` (`node tools/menu-pics.mjs pests`). Only a missing file is drawn on the visitor's machine, by `setPainter({ hero(id, kind), pest(id) })`.

## The look
Paper white, deep ink blue, one lamp yellow, one coral, and two colours per diorama (`tint(levelId)` sets `--lv --lv-2`). Slanted panels (`--slant`), brush ends, halftone (`--ht`) and speed lines (`--sl`, `--sh`) in small doses. Dela Gothic One for headings and numbers, Kaisei Tokumin for labels and Latin, M PLUS 1 for reading (all @fontsource, open licence).
`src/ui/style/`: `base.css` (variables, buttons, type), `hud.css`, `screens.css`, `fonts.css`. Everything is sized in rem; `UI.apply()` sets the root size from the window: 16 px from 520 px to about 840 px high, larger above, down to 13 px on phones. No transition takes longer than 200 ms; the ability strip lasts 0.62 s and can be turned off (`cutin`).
Nothing covers the middle of the picture during a fight: the Lamp and coins top left, the wave box top right, the hero's keys bottom left, title cards at the left edge, one plate at the top for a boss, a fine specimen or the last ones left. `EdgeMarks` (hud/notes.ts) points at whatever matters outside the picture.
What charms do for each other stands in `src/ui/charm-links.ts`, one sentence per true pair; add a line there when a rule in `src/sim` ties two charms together.

## Menu flow (menus, cabinet, lobby, all sub-screens wired together)
```ts
const flow = new MenuFlow(ui, {
  lobby,                                          // LobbyApi from src/net, or null (hides online)
  startRun(req) { … },                            // player pressed Begin (alone; a room starts through the lobby)
  backdrop?(levelId, view) { … },                 // 'menu' | 'cabinet' | 'hero': show/orbit this diorama behind the UI (optional)
  portrait?(hero, rect, color) { … },             // draw the 3D figure in this CSS-px rect with this player ribbon; hero null = nothing (optional)
  lastRoom?() { … },                              // `lastRoom` from '@/net': offers "Back to ABCDE" at the lobby door after a reload (optional)
});
flow.menu();                                      // main menu. ?join=ABCDE goes straight to the room with only the name to fill in: flow.start()
flow.cabinet();                                   // level select (use after a run)
flow.lobby();                                     // back to the room after an online run
flow.close();                                     // remove all menu screens (call when the run starts)
```
`RunRequest = { setup: RunSetup; localSlots: number[]; online: boolean; date?: string }`. `setup.players[i].perks` and `unlockedTowers` are filled from the save.
There is one player per screen. Friends play over the net and nowhere else; with `lobby: null` (a build with `VITE_OFFLINE=1`) the entry explains that this needs the web page.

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
const slot = localSlots[0], h = state.heroes[slot];
session.setInput(slot, { ...ui.input.move(0, rig.yaw, h), pour: hud.pour(0), focus: 0 });   // yaw in degrees
session.update(dt); const ev = session.drainEvents(); for (const e of ev) hud.event(e);
hud.update(session.state, dt, { ping, pings, reconnecting });
```
The HUD turns every button (keyboard, pad, touch, HUD clicks) into `send()`: dash, q, r, ready, select/build/upgrade/sell, mech, charm, reroll, ping, speed. The app sends nothing itself.

Clicks on the world: `ui.input.onTap = (x, y, kind) => { const hit = pick(x, y); … }`. Suggested: if a plot is within 2 u of the hit → `if (!hud.tapPlot(plot)) ui.input.moveTo(0, plotPos)`; near a mechanism → `hud.tapMech(i)`; else if `settings.clickMove && kind === 'mouse'` → `ui.input.moveTo(0, hit)`.

`hud.announce(title, line, kind)`, `hud.toast(text)`, `hud.setHidden(bool)`, `hud.menuOpen`. `ui.stopHud()` when the run ends. `ui.toast(text)` works with no HUD (menus, after a lost connection).
While any page is open over the HUD (`v-covered` on the root, `hud.covered`), specimen cards, hints and announcements are hidden and their clocks stand still, so nothing is missed. Cards to read (`Slips.card`) come two at a time, never beside a hint, and the rest wait; a hint that stood for three seconds counts as read and does not come back, except the first steps, which stay until they are done.

**Notices at the gates** belong to the world (src/view/gates-signs.ts). The HUD draws nothing on a gate whose notice can be seen. If less than 70 % of it is visible, because it is outside the picture or behind a panel, `EdgeMarks.gates` draws one small card on the rim of the picture, with the same pests and numbers and an arrow. It glides along the rim, and changes the side it dodged to only when the other one is at least 90 px nearer; on its way past a panel it fades instead of showing under it. No marks are drawn during the opening shot (`HudOptions.opening`). `HudOptions.notice(gate)` gives the card's rectangle on screen; its measures in units are in `src/ui/notice.ts`, shared with the view. Seen from far away (a phone) cards are drawn up to 1.8 times as large, so that a count stays about 14 px tall. During a wave there are no notices; then a gate outside the picture gets a small pest sign four seconds before somebody steps out. Bosses keep their card.

**Hints** look at four places around their subject (`Hints.place`) and take the one that covers least: Lamp, wave box, keys or thumb buttons, price plate, hero, notices and signs all cost something. The chosen place is kept until another one is clearly better, so the card does not jump. The one beside the wave box goes under the box if a plate is in its way. While the hoop or the card at the Lamp is open, a hint steps aside and its clock stands still.

**Plates** (`src/ui/hud/plate.ts`) stand over a plot or the Lamp, clear of the corner panels and never over your own hero: if he is in the way they go over his head, under his feet or beside him. The plate of a tower, and every plate during a wave, waits until he has stopped. A hero who stands at a tower is drawn in front of it (`front` in src/view/heroes.ts), and beside the Lamp the camera climbs until the light is in the picture (src/view/camera.ts).

Two things about CSS here: `scale`, `rotate` and `translate` are applied outside `transform`, so an element that animates `scale` must be placed with `translate`, never with `transform`. Signs at the edge of the picture share their places through `EdgeMarks.taken`, so none hides another.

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
ui.pause({ state, localSlots, online, isHost, onResume, onRestart, onQuit, onPhoto, onInvite?, onLobby? });     // settings and how-to are inside; closes itself. onInvite(): opens the run to friends and returns the code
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

## The loading screen (`src/door`)
A small script of its own, bundled and written into `index.html` by `vite.config.ts` together with its CSS, so it is there from the first paint (about 14 kB over the line). It must not import the game; what it shares with it are `colours.ts`, `logo.ts`, `patterns.ts`, `scale.ts`, `style/brand.css` and `core/i18n.ts`.
It fetches every file of the build (`window.__files`, made at build time with sizes), shows progress in bytes, tries again with pauses, and keeps the pictures as blobs (`window.__door.files`; the interface reads them through `src/ui/files.ts`). The dioramas' code comes with it.
The game tells it how its own part goes: `await window.__door?.work(0.26, 'place', 0.88, levelId)` in `src/game/ready.ts` (figures, the diorama played last with its shaders, pictures); `door.open()` plays the way into the room, `door.close()` takes it away at once. New words: `src/door/words.ts`, `tests/door.test.ts`.
What fails is asked for four times, then the game opens without it and fetches it when it is needed. If the line is slow, a button lets the visitor in as soon as the game itself is ready. A page older than the files on the server reloads itself once.
`?door=0.4` (`&slow=1`) holds it still to be looked at. It is absent with `shot`, `level`, `lab`, `page` and `swarm` in the address. `node tools/menus.mjs <dist> [--mbit 10]` prints its steps in ms and what every click in the menus costs.

## Input
One player on every device: keyboard and mouse, any pad, touch, whichever was used last (`device(0)`). The slot number in the calls is always 0. `glyph(slot, action)` gives the right key cap for the device used last. `rumble(slot, strength, ms)`.

**One press does one thing.** Each physical press has a number; the first action that has an effect spends it (Esc is both `cancel` and `pause`, but either closes the hoop or opens the pause sign, never both).
**Pages get input alone.** While `ui.input.menuMode` is on, presses go only to the page (arrows, Enter, Esc/B, Tab/shoulders); releases still reach the HUD, so nothing stays held. P / Start closes a page only when the pause sign is in the stack. Tests: `tests/input.test.ts`.

## Adding a page
Extend `Screen` (`src/ui/screens/screen.ts`): build DOM in `build()`, it is rebuilt on language change; `onBack()` returns true when it handled Esc/B itself. Mark the control that should have focus first with `auto: true` (`data-auto`), the back control with `back: true`. Arrow keys find the nearest control by geometry; sliders keep left/right for themselves and up/down walks them in reading order. Scrolling boxes get class `cue` for the fade that says there is more. Strings go in `src/ui/strings.ts` as `l(en, no)`.
Pictures of dioramas: `public/previews/<levelId>.webp` (1200×800, `node tools/menu-pics.mjs previews <id>`), of arenas: `public/swarm/<stageId>.webp` (`… nights <id>`). They stand in the cabinet, the room, the loading page and the report, and behind the menus as long as no diorama is built (`photo()` in `src/ui/levels-info.ts`).

## Lab and screenshots
`/?lab=ui&screen=…` shows any page over the real renderer. `/?page=ui&screen=…` (dev only, not in a release build) shows the same page as plain DOM: no engine, no WebGL.
`node tools/shot-ui.mjs <outPrefix> [--size 390x844] [--still picture.png] "screen=menu&progress=1" "screen=radial&lang=no" …` takes screenshots of the latter outside the render queue, one browser at a time.

Screens: `hud wave boss radial branch draft touch · menu cabinet hero lobby workbench drawer badges settings how · pause victory defeat photo loading fail · icons icons2 things pests`.
Parameters: `lang=no progress=1 stars=14 touch=1 pad=1 nav=1 players=4 hints=1 near=1 plot=5 tower=thimble lvl=2 gold=600 want=globe poured=40 card=1 cut=1 jam=1 pick=stave live=1 pic=1 clean=1 t=3` (`t` = seconds to run before the picture, `meet=moth,ant` new pests walk in, `as=tinn` another figure, `mix=1` colours that do not follow the seats, `room=1` the people in the room, `gates=1` (or `gates=boss`) pests for every gate, `eye=x,z,dist` a camera close to the ground with the hero under it, `card` a boss card, `cut` the ability strip, `jam` a tower that does not work and thieves); the room: `room=1 code=ABCDE last=1 name=Ada guest=1 err=network offline=1 invite=1`; `tab=controls bg=dark`.

`node tools/first.mjs <outDir> [--size 960x540] [--lang no] [--touch] [--secs 130]` plays the first minutes with a fresh profile and does only what the hints say. It takes a picture of every hint, title card, note and draft, and names every part of the HUD that lies on another part or on the hero. Run it after any change to the hints or to the order of the first waves.
