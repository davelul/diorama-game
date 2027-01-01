# CONTROLS: you are the one who fights

Design for round four, section 3 of `docs/ROUND4.md`, both games. This file owns: buttons, how aim travels, aim assist, the command `cast`, the shared landing function and the ground drawing of every shape, prediction, buffers, cancelling, the button row on screen, the cursor, settings, hints, hit pause, camera lean. What an ability **does** and its numbers stand in `heroes.md`; points and levels in `growth.md`; Horde numbers in `horde.md`. Where this file and theirs describe the same button, packet, shape name, drawing or field, this file wins.

Conventions: **u** = one unit of ground. Angles `atan2(dx, dz)`, 0 = +Z, forward = `[sin a, cos a]`. A tick is 1/30 s. EN / NO = English / Norwegian bokmål.

Contents: 1 Rules in short · 2 Buttons · 3 Reading the mouse, pad and fingers · 4 How aim travels · 5 The weapon in the simulation · 6 Aim assist · 7 Abilities: the command and `landing()` · 8 Cast flow · 9 How it is drawn · 10 The row of buttons · 11 Cursor and reticle · 12 Guests: what runs ahead · 13 Hit pause, recoil, sounds · 14 Camera · 15 Settings, saves, hints, texts · 16 Night Horde · 17 Bots · 18 Worth · 19 Files, tests, order of work

---

## 1. Rules in short

1. The pointer is where you fight. Hold the left button and the weapon fires toward it, whether or not a monster stands there.
2. Every ability: **hold shows, release casts.** No exceptions for shape. One setting turns it into "press casts".
3. What the ground shows is what happens. Preview, simulation, guest picture and bot call the same function.
4. Nothing is ever lost because of height. A flyer under the pointer is hit as easily as a walker.
5. Automatic attack is a switch (**V**), never a punishment: it is as strong as today's weapon.
6. A key pressed while something else is on top (card, page, plot menu) belongs to that, and never leaks through as a cast.
7. Losing the window, the pad, the finger or the connection cancels what you were aiming. It never casts it.

---

## 2. Buttons

### 2.1 Actions
`Action` in `src/core/input.ts`. New: `attack a b c rank auto`. Gone: `q` (every reader of `q` reads `b` from now on). The rest stays.

| action | keyboard and mouse | pad | EN | NO |
|---|---|---|---|---|
| up down left right | WASD, arrows | left stick | Walk | Gå |
| attack | `Mouse0` | 7 RT, or right stick pushed fully | Attack | Angrip |
| a | `Mouse2` | 6 LT | First ability | Første evne |
| b | `KeyQ` | 4 LB | Second ability | Andre evne |
| c | `KeyE` | 5 RB | Third ability | Tredje evne |
| r | `KeyR` | 3 Y | Great ability | Den store evnen |
| dash | `Space` | 1 B | Dash | Byks |
| interact | `KeyF`, `Enter` | 0 A | Build, pour, use | Bygg, betal, bruk |
| rank | `KeyB` | 2 X | Raise an ability | Styrk en evne |
| auto | `KeyV` | 10 L3, held .4 s | Automatic attack | Automatisk angrep |
| ready | `KeyG` | 8 View, tapped | Call the wave | Kall inn bølgen |
| speed (alone only) | `KeyH` | 8 View, held .5 s | Double speed | Dobbel fart |
| next, prev | `Tab`, `Shift+Tab` | 5 RB, 4 LB (only while a ring, cards or a menu is open) | Next choice, Previous choice | Neste valg, Forrige valg |
| sell | `KeyX` | 2 X (only while a ring or the cards are open) | Take down tower | Riv tårn |
| ping | `KeyT` | 11 R3 | Point at something | Pek på noe |
| camLeft, camRight | `KeyZ`, `KeyC` | 14, 15 d-pad | Camera left, Camera right | Kamera venstre, Kamera høyre |
| zoomIn, zoomOut | wheel, `Equal`/`NumpadAdd`, `Minus`/`NumpadSubtract` | 12, 13 d-pad | Zoom | Zoom |
| (drag camera) | middle button, drag | | Turn the camera | Snu kameraet |
| confirm | follows interact | 0 A | | |
| cancel | `Escape` | 1 B | | |
| pause | `Escape`, `KeyP` | 9 Menu | Pause | Pause |
| slot1 … slot10 | digits | | Pick a tower. Over a standing tower: 1 and 2 as today, **3 the next target mode**, or the next element of a Ley Pylon (`{ t: 'mode' }`, towers.md 2.4). Touch: tap the small sign on the plate | Velg tårn |

Why these:
- `ShiftLeft` leaves the dash. Firefox opens its own menu on shift + right click whatever the page says, and the right button is now an ability. Who wants it can bind it again.
- `KeyF` goes to interact, so double speed moves to `KeyH` (Haste, Hurtig).
- Digits stay with the towers: you stand at plots in the middle of a fight, and a digit that sometimes builds and sometimes learns is a trap. Hence `rank`: press **B**, then the ability (10.4). One exception: 1 and 2 choose between the two plates of a form (10.5), and those stand there only while no ring is open.

### 2.2 Pad: several actions on one button
Today's rule stays: each press has a number, the first action with effect spends it. Order of asking per button, top first:

| button | order |
|---|---|
| 1 B | cancel an aim (8.3) → `cancel` → `dash` |
| 2 X | `sell` → `rank` |
| 4 LB | `prev` → `b` |
| 5 RB | `next` → `c` |
| 8 View | tap on release before .5 s: `ready`; still down at .5 s: `speed`, and the release does nothing |
| 10 L3 | down for .4 s without the stick leaving 0.5: `auto`; a shorter press does nothing (it happens when walking hard) |
| 12–15 | in menus, ring or cards: up, down, left, right. Else camera |

The plot ring must stop taking `next` and `sell` from the pad while it is closed (keyboard keeps both). Add `source: 'kbm' | 'pad' | 'touch'` to the handler call so it can tell.

Right stick no longer turns the camera. D-pad left and right turn 110° per second, up and down zoom at the old stick rate.

Triggers 6 and 7: down above .50, up below .35. Right stick: dead zone .18; "fully" begins at .80 and ends at .68.

### 2.3 Both games
Same table. In Night Horde `b`, `c`, `rank` do nothing in play; `interact` uses the shrine or stall. On its cards: keyboard `interact`/`confirm` take, `r` deal again, `sell` strike out, `b` pass; pad A, Y, X, and View (`ready`) pass. The card handler accepts both `b` and `ready` as pass.

On the cards of Guard the Hearth (growth.md 8.3) the same keys: `r` draws again · `sell` keeps the chosen card for next time (star `owl3`) · `c` takes two (`owl5`) · `b` or `ready` takes the coins instead (`owl6`). Each only when that star is lit, each also a button on the page. While the cards are open `a b c r` therefore never cast.

---

## 3. Reading the mouse, pad and fingers

### 3.1 Mouse buttons are keys
Codes `Mouse0` left, `Mouse1` middle, `Mouse2` right, `Mouse3` back, `Mouse4` forward live in the same `keys` set and the same binds as the keyboard. `/^\w{1,24}$/` already lets them through.

**Trap:** with pointer events a second button pressed while one is held gives **no** `pointerdown`, only a `pointermove` with another `buttons`. You will hold left and press right all the time, so read the buttons as a difference:

```ts
/** e.buttons: 1 left, 2 right, 4 middle, 8 back, 16 forward */
const MOUSE: [number, string][] = [[1, 'Mouse0'], [2, 'Mouse2'], [4, 'Mouse1'], [8, 'Mouse3'], [16, 'Mouse4']];
private btn = 0; private mute = 0;
private buttons(e: PointerEvent, onStage: boolean): void {
  if (e.pointerType === 'touch') return;                       // a pen counts as a mouse
  const now = e.buttons, d = now ^ this.btn; this.btn = now;
  for (const [bit, code] of MOUSE) if (d & bit) {
    if (now & bit) { if (!onStage) { this.mute |= bit; continue; } this.code(code, true, e); }   // pressed on a button of the interface: not ours
    else if (this.mute & bit) this.mute &= ~bit; else this.code(code, false, e);
  }
}
```
Call it from `pointerdown` (stage and window), `pointermove` (window), `pointerup` (window). Set the pointer position **before** the press is queued, so a press aims where it was made. On the first press take `stage.setPointerCapture(id)`, give it back when `buttons` is 0: a held attack dragged over the interface goes on attacking. `onStage` for a second button = the pointer is captured or the target is inside the stage.

- macOS: `button 0` with `ctrlKey` on a Mac platform counts as `Mouse2`.
- `contextmenu` is prevented on the stage **and** on the interface root, only while a run is open. `auxclick` and `mouseup` for buttons 3 and 4 are prevented when those are bound (the browser would go back a page). `mousedown` of button 1 is prevented (scroll anchor).
- Middle button drags the camera at .28° per pixel as the right did; the right button never does any more.
- `captureKey` also takes mouse buttons: the first `pointerdown` after the prompt opens, except on "Cancel".
- Glyphs: `Glyph.kind = 'mouse'`, `label` = `L R M 4 5`. `glyphHtml` draws a 24×24 mouse: rounded body `rect x6 y3 w12 h18 rx6`, line at y 10, line x 12 from 3 to 10, and the half or wheel that is meant filled with `--lamp`. For 4 and 5 the number is set in the body. `aria-label`: Left button / Venstre museknapp, Right button / Høyre museknapp, Middle button / Midtre museknapp, Button 4, Button 5 / Knapp 4, Knapp 5.

### 3.2 A synthetic release is not a release
`releaseAll()`, `letGo()`, `pointercancel`, `lostpointercapture` and a tile that is hidden under a finger let keys go **without** the player having done so. `ActionHandler` gets a fifth parameter: `(slot, action, down, repeat, by: { real: boolean; source: Source })`. `real` is false for all of those. An aim that sees a release with `real: false` is cancelled.

### 3.3 Where the pointer points
`src/game/ground.ts` gets `aimPoint(engine, def, px, py, hero): Aim`, which never returns null:
1. Ray from the camera through the pixel. March against the height function as `pickGround` does, but with the container size cached on resize (reading `clientWidth` every frame between two writes makes the browser lay the page out again).
2. Hit inside or outside the bounds: that point. No hit, or the ray does not go down: cross it with the plane `y = ground(hero)`. Ray above the horizon: take the direction on screen from the hero to the pointer, turned by the camera yaw, at 30 u.
3. Further than 31.75 u from the hero: pulled in to 31.75 along the same direction.

It is worked out **every frame**, also when the mouse lies still: the hero walks and the camera glides under it.

`rayAt(y)` returns where the same ray crosses height y. It is needed in 6: who points at a flyer points at the flyer, not at the grass far behind it.

### 3.4 Pad
Aim angle = right stick (y is down, turn the sign), turned by the camera yaw like `input.move`, smoothed with a time constant of 35 ms. Aim distance: for the weapon see 5.3; for an ability `reach × clamp((m − .18) / .74, 0, 1)`. Stick inside the dead zone: the last angle is kept for 1.0 s, then the angle of the chosen monster (6), else the way the hero walks.

### 3.5 Touch
Left half of the screen: the walking stick appears under the thumb, as today. Right: the attack stick, in a fixed place (10.6). Camera: one finger that starts on the right half **outside** every control turns, two fingers zoom, as today. Tap on a plot or a mechanism (under 250 ms, under 10 px) as today.

- Attack stick: drag more than .14 of its radius: that is the aim, and the weapon fires (`atk 2`). Finger down in the middle: fires at whoever is nearest (`atk 3`). Lifted: automatic attack if it is on (default on touch), else rest.
- Ability tile: finger down begins the aim at the automatic place (7.5). Dragging more than .75rem takes over: direction = the drag turned by the camera yaw, distance = `reach × clamp((px − .75rem) / 4.5rem, 0, 1)`. Lift: cast. Having been more than 1.25rem away and coming back within 1.0rem: the tile shows a cross, the preview goes pale; lift there: nothing happens. A tap without a drag casts at the automatic place.
- `navigator.vibrate(8)` when an aim begins to follow the finger and when it enters the cancel circle, if vibration is on.

### 3.6 Clicks on the ground
A left press is an attack from its first frame, except where the press belongs to the world:

| when | press on a plot (within 2.0 u) or a mechanism (within 2.2 u) | press elsewhere |
|---|---|---|
| building phase | never an attack: on release (under 400 ms, under 5 px) `hud.tapPlot` / `hud.tapMech` if the hero stands there, else walk there | attack |
| wave | attack. If it is released within 200 ms, the hero stands at that very plot or mechanism, and the assist (6) had found nobody: also opens it | attack |

Click to walk (`clickWalk`, 15) is **off** for everybody from now on, also in old saves. On: in the building phase a click on free ground walks there; with automatic attack on also during waves, and then a press becomes an attack only after 200 ms of holding. With both on, the whole game can be played with one hand on a mouse, as before.

While the plot ring is open a press on the ground closes it and is spent; if it is still held .2 s later it is an attack.

---

## 4. How aim travels

### 4.1 The input
`src/sim/types.ts` and `src/swarm/types.ts` use the same four new optional fields. Missing means 0, so bots, labs and tests that send only the old fields get today's behaviour to the letter.

```ts
export interface MoveInput {
  mx: number; mz: number; pour: boolean; focus: number;
  /** where the hand points: radians, 10 bits on the line */            aim?: number;
  /** how far away that is, u, 1/8 steps, 0 … 31.875 */                 dist?: number;
  /** what the weapon does: see the table */                            atk?: 0 | 1 | 2 | 3;
  /** which ability is being held and aimed: 0 none, 1 a, 2 b, 3 c, 4 r */ hold?: 0 | 1 | 2 | 3 | 4;
}
```

| `atk` | name | weapon | sent by |
|---|---|---|---|
| 0 | own | finds its own target exactly as today, `focus` preferred; `aim` is not looked at | bots, a guest who has fallen silent, old code |
| 1 | rest | does not fire. The hero looks along `aim`. A shot that is due waits, so the first press fires in the same tick | a player with automatic attack off, button up |
| 2 | aimed | fires every period along `aim`, at `focus` if the host agrees (5.2), monster or not | the button, a stick pushed fully, a dragged attack stick |
| 3 | glance | finds its own target as today, but distance counts as ×.70 within 30° of `aim`; nobody in reach: the weapon points along `aim` instead of snapping to the way one walks | automatic attack on |

`focus` keeps its meaning (a monster's id) and becomes the way the **player's** assist reaches the host: the client chooses on its own picture, so a guest hits what he saw. 

**A short click is a shot.** Input is a level per tick, so a press and release inside one tick would vanish. After a press `atk` stays 2 for at least 3 ticks, and, if the weapon was not ready, until it has fired or `min(.35 s, .8 × shotPeriod)` has gone.

### 4.2 On the line
`quantInput` also makes: `aim = round(a / TAU × 1024) & 1023` read back as `wrapAngle(v × TAU / 1024)`; `dist = clamp(round(d × 8), 0, 255) / 8`; `atk & 3`; `hold` 0..4. Steps of .35°: .12 u at 20 u.

`writeInput`, per entry k (0 = newest, at most `REDUNDANCY` = 15):

| order | bits | what |
|---|---|---|
| 1 | 1, only k > 0 | `same`: everything equals the newer entry. For k ≥ 5 aim and dist are not compared. If 1, nothing more is written |
| 2 | 1, only k > 0 | `walk`: mx and mz equal the newer entry |
| 3 | 8 + 8 | mx, mz, unless `walk` |
| 4 | 1 | pour |
| 5 | 1, then uv | focus, as today |
| 6 | 2 | atk |
| 7 | 3 | hold |
| 8 | 1, only k < 5 | `eye`: aim and dist follow. 0: as in the newer entry (k = 0: both 0) |
| 9 | 10 + 8 | aim, dist, if `eye` |

`readInput` mirrors it. Entries k ≥ 5 take aim and dist from the newer entry: redundancy is there so that the **walk** never misses a step after lost packets, and no step depends on the aim (abilities carry their own point). `same()` gets a flag for it.

Cost upward per guest at 30 packets a second, without the fixed head:

| situation | today | now |
|---|---|---|
| standing, mouse still | 4 B, 120 B/s | 7 B, 210 B/s |
| keys held, mouse moving | 4 B, 120 B/s | 20.5 B, 620 B/s |
| both sticks moving all the time | 35.5 B, 1.07 kB/s | 58.5 B, 1.76 kB/s |

Downward: `hold` 3 bits when it changes, `aim` of others as today, `cast` events about 11 B each. Together under 100 B/s per guest.

`PROTOCOL` 4 → 5 (the input layout is not part of `SIGNATURE`). `VERSION` in `src/swarm/net/game.ts` + 1.

### 4.3 When a guest falls silent
`Peer` remembers the last consumed input. Starved for up to 12 ticks: `{ mx: 0, mz: 0, pour: false, focus, aim, dist, atk }` of the last one, `hold: 0`. After that `inputs[slot]` is undefined as today, which is `atk 0`: the hero defends himself until his player is back. Inputs that are walked off in a burst only walk; the newest one carries `atk` and `aim`.

---

## 5. The weapon in the simulation

### 5.1 Looking
Each tick in `tickHero`, before the weapon: `atk ∈ {1, 2}` sets `HF.AIMING = 4` and `h.aim` = the angle to the accepted focus, else `inp.aim`. With `atk 3` as today, but falls back to `inp.aim`. `atk 0` unchanged.

`HF.AIMING` means: this hero looks where its player points. View (`FigInput.look`): standing still, hips turn toward `aim` at 9 rad/s once it is more than .9 rad off; walking, hips follow the walk and the upper body the aim, with the back-pedalling that is there. `wantAim` (weapon raised) becomes: not pouring, and (`hasTarget` or a shot within .5 s or `atk 2` or `hold > 0`). Since the view does not see `atk` of others: raise it while `HF.AIMING` is set during a wave, lower it in the building phase.

`STEADY` is untouched: standing still still pays, whoever aims. `stillT` counts walking only, never the mouse.

### 5.2 Accepting the focus (`atk 2`)
**The lane is run twice: first on the player's own machine, on the picture they see, and only if nothing comes from there by the host on its own.** The client always sends `focus`, also with the assist off: then the assist never bends the shot, but the one whose body the aim already touches (widened by .35 u) goes out as `focus`. Without that a guest who aims right at a goblin 10 u away would miss it by the .4 u it has walked on the way to the host.

The host takes `focus` if the monster lives, is not `INSIDE`, `FRESH`, burrowed or hidden, its edge is within `range + 2`, and the angle to it is within .60 rad of `inp.aim` or it is closer than 2.5 u. Otherwise **the lane**: the nearest monster within `range` whose body, widened by .35 u, touches the ray along `aim` (`World.spot` of `monsters.md`, so nobody hidden is chosen). Otherwise nobody: the shot goes straight, and hits what it meets, hidden or not (`query`). That is how an aimed shot uncovers a shade.

The lane is what keeps rule 4 when assist is off: a flyer on the line becomes the target of the shot, so the shot rises to it. Also set `s.flat = true` on every shot fired with `atk 2`: in `shots.ts` the height test (`dy > 1.1 / 1.5 + half height`) is skipped for it.

### 5.3 What each kind of weapon does with it

`P` = the hand's point: hero + `dist` along `aim`.

| kind | heroes | with a target | without |
|---|---|---|---|
| straight shot | linnea, flint, naal, tinn, ravn | `w.fire(kind, …, m, …)` exactly as today: leads along the road, `targetId = m.id`, every blessing that looks at the target works. Ravn: the middle knife so, the others ±.11 rad | `w.fire(…, null, …, { dir: aim, reach: range + 2 })`. Bolts fly their whole pierce length either way |
| seeking shot | rune | 2.5 u straight along `aim`, then seeks the target | then seeks the monster nearest **P** within 5 u of it; nobody there: straight on, and looks only within 35° of its flight and 4 u (today 7 u all round), so that it does not overrule the hand |
| swing | saga | as today, toward the target; a flyer: the leap of today | swings toward `aim` with the same arc and chain, hits everybody in it. The chain counts strokes in the air too; its rest (`rest 1.5`) is taken only after the third |
| thrust | ylva | line of 4.6 u toward the target | along `aim` |
| thrown and back | tora | turns 1 u past the target's leading point, at most 9 u out | turns at P, `clamp(dist, 2.5, 9)` along `aim`; with a `focus` 1 u past its leading point. Flies home to where she **is** |
| the dragon | embla | Glo flies to P and bites the nearest to **itself**; the target counts only if it is within its 2.6 u | the same. `atk 1`: home to her shoulder. While `hold === 2` (Breath is being aimed) `petStep` keeps Glo where he is, for he is the tip of the cone; with the hand within 1 u of him the cone follows Embla's `aim` |

Three of them need the distance. On mouse it is the pointer's. On pad and touch `dist` = distance to the one the assist has chosen, else `range`.

A melee hero looks for a target within ±60° of `aim` and `range + 1.2` before the lane is asked: a sword is not a sniper's weapon. Ylva is not among them here: her line is narrow on purpose, and the tip is the skill (cone at least 12°).

`swing()` in `src/sim/blade.ts` must lose its need for a non-null `best`. `isAir(best)` only when there is one.

`shotPeriod`, damage, crits, ammunition of blessings: all unchanged. The weapon fires at empty air during the building phase too; it charges nothing there, as today.

---

## 6. Aim assist

Runs on the player's own machine, in `src/sim/aim.ts` (`assist()`, pure, no DOM), on what the player **sees** (for a guest: the delayed picture). Result goes out as `focus`. The simulation knows nothing of strengths or devices.

```ts
assist(foes: readonly AimFoe[], hero: Aim, aim: number, ray: (y: number) => Aim | null, o: { cone: number; range: number; melee: boolean; last: number }): number /* id or 0 */
interface Aim { x: number; z: number }          // a point on the ground, everywhere in this file and in contracts.md B3
interface AimFoe { … }   // one monster as the aim sees it; all fields and their meaning: contracts.md B3. The list is made by foesOf() in src/sim/foes.ts
```

Half width of the cone in degrees, added to the angle the body itself fills (`atan((r + .35) / d)`):

| setting | mouse, pen | pad | touch |
|---|---|---|---|
| off | the lane of 5.2 and nothing more | the same | the same |
| light (default) | 5 | 9 | 12 |
| strong | 9 | 15 | 20 |

Flyers + 3. Melee heroes at least 25 / 30 / 35, except "off".

1. Leave out everybody further than `range + 1` (to the edge), hidden, inside a gate, burrowed. **A shade that has not been revealed is never chosen, never marked, never counted**, or the assist would give it away.
2. `δ` = angle between the aim and the monster, where the aim for a monster at height y is taken toward `ray(y)`, not toward the ground point. With pad and touch there is no ray: the plain angle.
2b. Setting "off": steps 3 and 4 with cone 0, so only bodies the aim touches, the nearest first.
3. `lim = cone + atan((r + .35) / d)`, ×1.25 for the one chosen last frame, cone ×2 for one who is hunted (Linnea's mark, for everybody). `δ > lim`: out.
4. Score `δ / lim + .35 × d / range − .10 if it flies − .15 if chosen last frame`; if the ray passes within `r + .25` of its middle: − 1. Lowest wins; a tie goes to the lower id.

At 10 u with light assist a shot that would pass 1.7 u from the middle of a goblin bends to it. At 4 u: 1.2 u.

What the player sees of it: the chevron in the ring under the hero snaps to the chosen one, and the monster gets two small brackets (9.5). When it falls, the next frame chooses anew; an arrow already on its way flies on.

**The shield says so.** If the chosen one holds up a shield (`EF.GUARD`) and the shot would meet it from the front (`monsters.md`, knight: within 70° of where it faces, 90° crowned), its two brackets are drawn as a closed bar, paper white at .5, and the cursor does not lock. Walk round, and they turn into brackets. The same for line abilities. No text needed after the first time.

Assist also serves abilities of shape `unit` and `path` (7.4). It never moves the point of a circle, line or cone.

---

## 7. Abilities: the command and `landing()`

### 7.1 Slots, command, event
```ts
export type AbilitySlot = 'a' | 'b' | 'c' | 'r'; export const SLOTS: readonly AbilitySlot[] = ['a', 'b', 'c', 'r'];
export type Form = 0 | 1 | 2;   // 0 = none chosen yet

| { t: 'cast'; slot: AbilitySlot; x?: number; z?: number; id?: number }       // Command, replaces q and r
| { t: 'rank'; slot: AbilitySlot; form?: 1 | 2 }                               // Command: spend a point; form only when it opens rank 3
| { e: 'cast'; by: number; hero: HeroId; slot: AbilitySlot; rank: number; form: Form; x: number; z: number; tx: number; tz: number; dir: number; again: boolean }   // SimEvent, replaces q and r
| { e: 'denied'; by: number; why: 'gold' | 'cooldown' | 'locked' | 'target' }  // 'target' is new
```
- `x, z` is the point the hand pointed at, **not** the landing. One exception, shape `path`: there it is **the landing the player has seen** (`l.x, l.z` of the preview after `settle`), because a leap that is reckoned a second time toward a monster that has walked on ends somewhere else than drawn. The host goes to that point (within reach, walkable); `id` only says who is meant to be hit (7.4). Rounded to 1/64 u by the sender before it is used at home and sent, so both sides reckon from the same number.
- `id`: the monster (shape `unit`, or the one a `path` was drawn to) or the tower (shape `tower`).
- No point: the automatic place (7.5), as today. Bots, echoes, a tap on a tile.
- `cast` is a **bound** command like `dash` (`isBound`): it runs in the tick of its input. `rank` is not bound.
- `cleanCommand`: slot must be one of four; x and z must be finite numbers, otherwise both are left out; they are **clamped** to the bounds + 5, not dropped (dropped would mean "choose for me", and the player has chosen). `id` an integer 1 … 2³⁰, or −1 … −4 (a friend, −1 − slot), else left out. `form` 1 or 2.
- Event `x, z` = the hero at the cast, `tx, tz` = the landing. The cut-in, the sounds and the figures listen to `cast`; `PerfName` becomes `a b c r` beside the rest, and the priority rule that held for `q r` holds for all four. `audio` picks `cast_<hero>_<slot>`, with today's `q_*` and `r_*` recordings mapped to where those abilities went.

Hero fields (`Hero`, all non-null numbers so that `net/revive.ts` carries them through a change of host): `aCd aCdMax bCd bCdMax cCd cCdMax rCharge` (seconds, and 0..1), `aN bN cN` (charges now, 0 when the ability has no charges), `aR bR cR rR` (rank 0..4), `aF bF cF rF` (form 0..2), `hold` (0..4), `points` (unspent, one pocket per hero). `qCd`, `qCdMax` go. Layout (the final groups are in `contracts.md` A4): the three `Cd` like today's `qCd` (`'q' 60`, `down('aCd')`, group 1), the maxima group 3, ranks, forms, charges and points 3 bits each in group 3, `hold` 3 bits in group 1. `again`, `againT` from `heroes.md` in group 1, and `againX`, `againZ` (8.5).

### 7.2 Shapes
One type for both games, `src/content/shapes.ts`, one row per `AbilityId`. Names of shapes as in `heroes.md` 2.1, and `global` beside them; the words of the brief in brackets.

```ts
export type Shape = 'self' | 'place' | 'line' | 'cone' | 'path' | 'cross' | 'unit' | 'tower' | 'road' | 'global';
export interface ShapeSpec {
  shape: Shape;
  /** place, path, unit, tower, cross: furthest point. line, cone: length */ reach: number;
  /** nearest point, or shortest path */ min?: number;
  /** self, place: radius. line, path, cross: HALF the width ("width" in heroes.md, as in today's code). unit: radius round the chosen one, 0 = only that one */ r: number;
  /** cone: half the opening, radians */ ang?: number;
  /** cross: whole length of the band */ span?: number;
  /** path: radius of what happens where it ends */ end?: number;
  /** path: goes on so far beyond the point */ past?: number;
  /** path: seconds on the way */ time?: number;
  /** path: through the air, walls do not stop it; only the place it ends must be walkable */ over?: boolean;
  /** place: the hero himself goes there */ moves?: boolean;
  /** line: ends at the first monster, and so wide around it is hit too */ first?: number;
  /** at most so many are taken: bosses first, then nearest to the point (line: nearest to the hero) */ most?: number;
  /** n lanes or cones, so many radians apart */ fan?: [n: number, step: number];
  /** n places in a row along the nearest road toward where they come from, so many u apart; no road within 4 u: along dir */ row?: [n: number, gap: number];
  /** begins at the companion (petX, petZ) instead of the hero */ pet?: boolean;
  /** tower: also a friend this near the point */ ally?: number;
  /** path, unit: catches a monster this close to the point; snapAir: only one that flies */ snap?: number; snapAir?: boolean;
  /** a second shape that belongs to it, drawn fainter and counted for itself */ also?: Omit<ShapeSpec, 'auto' | 'also'>;
  /** seconds from the cast until it bites: monsters are marked where they will be then */ delay: number;
  air: boolean; ground: boolean;
  /** whom the brackets make golden */ gold?: 'burning' | 'marked';
  /** where it goes when nobody has pointed (7.5) */ auto: 'crowd' | 'first' | 'strong' | 'flyer' | 'away' | 'tower' | 'self';
}
export function shapeOf(ability: AbilityId, form: Form, rank: number): ShapeSpec;   // the row, its value for this rank, what the form changes; cached by key
```

| shape | in the brief | | shape | in the brief |
|---|---|---|---|---|
| self | self | | cross | place, across a road |
| place | circle at a point | | unit | place, on one monster |
| line | line | | tower | place, on one tower |
| cone | cone | | road | global, one road |
| path | leap | | global | global |

**All forty.** `/` = ranks 1 to 4. Damage and time are in `heroes.md`. If a **number** in its section 9.2 differs from this table, `heroes.md` wins; the fields, their meaning and the behaviour are decided here. Empty = 0 or no.

| hero · slot | id | shape | reach | r | more | delay | hits | auto |
|---|---|---|---|---|---|---|---|---|
| linnea a | `rootarrow` | line | 12 | .7 | first 1.7 | .2 | both | first |
| b | `arrowrain` | place | 12 | 3.0/3.4/3.6/4.0 | | .35 | both | crowd |
| c | `huntmark` | unit | 16 | 0 | snap 1.8 | 0 | both | strong |
| r | `hunt` | road | | 2.6 | | .4 | ground | crowd |
| saga a | `goldseam` | path | 6.5 | 1.4 | min 4, past 2, time .24 | .7 | both | crowd |
| b | `risingcut` | cone | 4.2 | | ang .75 | .1 | both | crowd |
| c | `answer` | self | | 4.0/4.4/4.8/5.4 | also line 9, r 2.2, both: goes where the hand points **when it is let loose** | 1.3 | both | self |
| r | `shards` | self | | 3.6 | | 0 | both | self |
| rune a | `inkline` | cross | 10 | .4 | span 4.0/4.8/5.6/6.8 | .2 | ground | first |
| b | `fullstop` | place | 10 | 3.2/3.6/3.8/4.2 | | .2 | both | crowd |
| c | `strikeout` | place | 11 | 2.6/2.8/3.0/3.4 | | .1 | both | first |
| r | `chapter` | self | 16 | 0 | reach ring only, no brackets | .7 | both | self |
| tinn a | `punchbolt` | line | 20 | 1.0 | | .15 | both | crowd |
| b | `anchorbolt` | place | 13 | 2.6/2.9/3.2/3.7 | air only; also place r 1.4, ground only | .35 | air | flyer |
| c | `onmymark` | place | 15 | 3.2/3.4/3.7/4.2 | towers that will answer are marked (9.4) | .2 | both | strong |
| r | `holdline` | cross | 12 | .6 | span 2.6/3.4/3.4/4.3 | .3 | ground | first |
| flint a | `flareup` | place | 10 | 2.8/3.0/3.2/3.6 | gold burning | 0 | both | crowd |
| b | `strike` | path | 7.5 | 1.1 | min 4, past 1.5, time .28 | 0 | both | crowd |
| c | `wisp` | place | 10 | 4.0/4.3/4.6/5.2 | | .2 | both | first |
| r | `bonfire` | self | | 7.0 | | 0 | both | self |
| naal a | `haulin` | line | 11 | .8 | first 0 | .2 | both | first |
| b | `stitch` | place | 11 | 5.0 | most 5/6/7/9 | 0 | both | crowd |
| c | `lifeline` | tower | 9 | .5 | ally 2.0; also line hero → tower, r .5 | 0 | both | tower |
| r | `patchwork` | global | | | helps, hurts nobody | 0 | | self |
| tora a | `calledhome` | place | 10 | 2.0 | second press: 8.5 | .35 | both | crowd |
| b | `temper` | tower | 9 | | | .5 | | tower |
| c | `rod` | place | 9 | 4.4/4.8/5.2/6.0 | | .3 | both | crowd |
| r | `greathammer` | place | 14 | 3.6 | also place r 10, air only | .6 | both | crowd |
| embla a | `fetch` | unit | 10 | 0 | snap 1.8, pet | .3 | both | first |
| b | `breath` | cone | 6.5/6.8/7.1/7.8 | | ang .65, pet | .4 | both | crowd |
| c | `swallow` | place | 10 | 2.5 | gold marked | .3 | both | tower |
| r | `ride` | self | | 0 | | 0 | both | self |
| ylva a | `leap` | path | 7.5 | .6 | min 2, time .32, over, end 1.9, snap 2.4, snapAir | .32 | both | flyer |
| b | `seize` | unit | 11 | 0 | snap 1.8, pet | .4 | both | strong |
| c | `howl` | self | | 5.0/5.5/6.0/7.0 | | 0 | both | self |
| r | `fimbul` | place | 12 | 5.5/6.0/6.3/7.0 | | .3 | both | crowd |
| ravn a | `shadowstep` | place | 6.5/7.0/7.5/8.5 | .5 | moves | 0 | | away |
| b | `tradeplaces` | unit | 12 | 1.8 | snap 1.8, most 1/2/3/4 (itself counted) | .1 | both | first |
| c | `blackout` | place | 10 | 3.4/3.6/3.8/4.3 | | .2 | both | crowd |
| r | `fourofhim` | self | | 2.2 | no brackets | 0 | | self |

`flyer` = the densest place among flyers, else crowd. In the air is a question of height, see `hits` below.

Forms that change the drawing. All others leave it alone.

| form | change | form | change |
|---|---|---|---|
| `threeshoots` | fan 3, .3 | `fullnet` | first gone, most 4 |
| `cloudburst` | r × 1.2 | `overlock`, `drawstring` | most: their `n` |
| `moregame` | r 6, most 3 | `threecorners`, `twoontheanvil` | the second tower gets its ring too, at .5 |
| `hardground` | none on the ground, landing r 1.6 shown on each bracket only | `betweentwo` | two discs 6 u apart across the road, a lane r .5 between them |
| `mirrorsteel` | also: self r 5.5 instead of the line | `aftershocks` | also place r 5, ground |
| `dinnerservice` | r × 1.5 | `thunderhead` | also place r 8 |
| `doubleline` | row 2, 3.2 | `bothclaws` | r 2.5, most 2 |
| `ellipsis` | row 3, 4.0; r × .85 | `icecrown` | end 3.0 |
| `longchain` | r × 1.35 | `rightthrough` | also path hero → place, r 1.2 |
| `reserves` | span + 1.7 | `fairtrade` | r 2.6, most 7 |
| `beacon` | place, reach 11, r 7; also place r 9 that marks towers | `newmoon` | r × 1.3 |

### 7.3 `landing()`
`src/sim/landing.ts`. No state, no randomness, no list of monsters: the ground, the hero, the spec, the point. That is what makes the preview honest.

```ts
export interface Ground { inside(x: number, z: number): boolean; stand(x: number, z: number): boolean;
  /** one tick of sliding along walls, as sim/move.ts `slide` */ slide(o: Aim, dx: number, dz: number): void; /** walkable and inside, moved at most `r` u; null if there is nothing */ near(x: number, z: number, r: number): Aim | null;
  /** nearest point of any road, direction toward the Hearth */ road(x: number, z: number): { x: number; z: number; tx: number; tz: number; path: number; s: number; d: number } | null }
export interface Landing { shape: Shape; x0: number; z0: number /* where it begins */; x: number; z: number /* middle or end */; dir: number; len: number; r: number; ang: number; end: number;
  /** how far beyond reach the hand pointed, u */ over: number; /** path: what `pushHero` is given: wanted direction and length */ pd: number; pl: number; path: number /* road, cross */; id: number; n: number /* places of a row, lanes of a fan; the i-th one by copyAt(l, S, i, out) */ }

export function landing(g: Ground, h: { hero: HeroId; x: number; z: number; aim: number; petX: number; petZ: number }, slot: AbilitySlot, form: Form, rank: number, at: Aim | null, mark: { id: number; x: number; z: number } | null, out?: Landing): Landing
```
`castMove` in `heroes.md` is this function followed by `pushHero(h, l.pd, l.pl, time)`. The ability is `abilityOf(h.hero, slot)` and its shape `shapeOf(id, form, rank)` (`contracts.md` A2.1, A2.2); its second shape is `landing2(l, S)`, same rules, from the same numbers.
`at` null: straight ahead along `h.aim`, .6 × reach.
`d` = distance hero to point; `dir = d > .25 ? atan2(point − hero) : h.aim`.

| shape | result |
|---|---|
| self, global | x0 = x = hero; len 0 |
| place | point at `clamp(d, min, reach)` along dir; while it lies outside the island: .5 u back toward the hero. `moves`: then the nearest walkable point within 2.5 u. x0 = hero |
| line | from .6 u in front of the hero; `len` = reach, always: also with `first`, since who is first is settled when it bites |
| cone | tip at the hero (`pet`: at the companion, and dir is reckoned from there), `len` = reach |
| path | wanted length `clamp(d + past, min, reach)`; if there is a `mark`: exactly to it, still within reach. Then the walk itself is played with `walkPath(g, p, dir, len, time)` of this file, which goes step by step through `walkStep`, and so does `stepHeroMotion`: `v = len / time; for (let left = time; left > 1e-6; left -= TICK) g.slide(p, v · min(TICK, left) · sin dir, v · min(TICK, left) · cos dir)`. x, z = where that ends, `len` and `dir` = from start to end, for the drawing. `pd`, `pl` = the wanted direction and length, for the walk itself: `stepHeroMotion` uses the **same line with the same last, shorter step**, and so ends in the same place, to the bit. (`time` need not be a whole number of ticks.) `over`: no walls; the end is the wanted point, moved by `g.near(…, 2.5)`, and while the hero is on the way `stepHeroMotion` does not slide (`h.over = true` for `time`) |
| cross | point as for `place`; nearest road within 4 u: its point is the middle, the band lies at right angles to it, `dir` = along the road toward the gate. No road within 4 u: stays where it is, at right angles to dir. x0, z0 and x, z are the two ends |
| unit, tower | x, z = `mark`; dir toward it; over = 0. No `mark`: x, z = the pulled-in point, id 0, and the cast is refused (7.4) |
| road | `path` = the road nearest the point; x, z = the Hearth end |

It never refuses a place: a point too far away is pulled to the edge of reach in the same direction.

**Who is inside**, the same module, used by preview **and** by damage in the simulation (`for (m of w.query(…)) if (hits(l, spec, …))`):

```ts
export function hits(l: Landing, S: ShapeSpec, x: number, z: number, body: number, up: boolean, low: boolean, id: number, path: number): boolean
```
Height first. `up` = flies now (`w.isAir`), `low` = a flyer within reach of the ground (`EF.LOW` in `monsters.md`, and everybody who is lifted): `low || (up ? S.air : S.ground)`. self, place: distance ≤ r + body. line, path, cross: distance to the stretch x0 z0 → x z ≤ r + body, or to the end ≤ end + body. cone: distance ≤ len + body and |angle| ≤ ang + asin(min(1, body / distance)); closer than body + .6: yes. unit: its own id, or within r + body of it. road: its `path`. global: yes. Places in a `row` and lanes of a `fan` count as well. Long monsters: once per segment.

`hits` says who is within the shape; `first` and `most` are a choice among them, made by one more shared function, `chosen(l, S, list)`, so that the brackets show the five that will be sewn together and not the nine that stand there. Hidden shades **are** hit (`query`), but never listed in the preview.

One thing the preview cannot know: who walks in or out between the release and the bite. For a guest add the trip to the host. Brackets look `delay` ahead for that reason and stop there.

### 7.4 Choosing a monster or a tower
Before `landing()` is called, the hand's machine (client or bot) settles the mark with
`settle(spec: ShapeSpec, from: { x: number; z: number; aim: number }, at: Aim, foes: readonly AimFoe[], towers: readonly AimTower[], friends: readonly AimFriend[]): Mark | null` in `src/sim/aim.ts` (`Mark = { id, x, z }`, all types in `contracts.md` B3). The foes are always an `AimFoe[]` from `foesOf(s, def, lag + delay)` (`src/sim/foes.ts`), for the host as well (there `lag` is 0), so that one function serves both:
- `unit`: the one under the pointer; else the nearest to the point within `snap` (default 1.8 u) and reach + .5; else the one with the smallest angle off the line from the hero to the point, if that is under 30°; else none. (The pointer's ray is used once, by the client, before this: what lies right under the pointer is `at`.)
- `path` with `snap`: the nearest to the point within snap. With `snapAir` only flyers: the ground under a flyer is easy to miss, and the leap is meant for them.
- `tower`: the nearest to the point within 3.0 u and reach + 1; with `ally` a friend within that distance of the point comes first (`id` = −1 − slot); else none.

The host believes `id` if it lives and stands within 4 u of `x, z` and reach + 2 of the hero. Otherwise it settles anew around the point by the same function.

**Shape `path`**: the host never moves the landing after the monster. It goes to `x, z`. The one named by `id` is hit first and in full if its edge is within `end + 1.5 u` of where the hero lands, at the moment of landing; if it is not, the blow falls on whoever `hits()` finds there.

Nobody found: event `denied`, why `target`, nothing is spent.

### 7.5 The automatic place
`autoAim(foes: readonly AimFoe[], towers: readonly AimTower[], g: Ground, h: Hero, slot: AbilitySlot): { x: number; z: number; id: number; value: number }` in `src/sim/aim.ts`, used by bots, echoes, a tap on a touch tile and the pad when the right stick is not touched while holding.
Candidates: the 12 most valuable monsters within reach + r, each where it will be after `delay + lag` (that is how `foesOf` has made the list). Value: boss 5, elite 2, thief with loot 3, healer 1.5, else 1. For each candidate point: `landing()`, sum the values inside, − .02 per u of distance. Best wins, ties to the lower id. `first`: the monster with least road left. `strong`: most health now. `flyer`: candidates are flyers only; none: as crowd. `away`: reach straight away from the nearest monster. `tower`: the jammed one within reach, else the one with most damage. Conditions of a single ability are in `heroes.md` under Bot and come before this. Never more than 12 × n tests, only on demand: under .1 ms with 200 monsters.

`ahead(e: Enemy, sec: number, def: LevelDef): Aim` in `src/sim/foes.ts`: where a monster will be, along its road or its line in the air, at the pace it has now; held, stunned, frozen, lifted: where it is. It is the function that today sits in the guest's aim (`net/client.ts aimAt`), moved. In the Horde: `x + vx · sec`.

---

## 8. Cast flow

### 8.1 One machine for both games
`src/game/aimer.ts`, class `Aimer`: no DOM, no three.js, tested with a made-up input. `Game` and `NightRun` own one each and call it once per frame **before** `session.setInput`.

```ts
class Aimer {
  constructor(input: InputManager, world: AimerWorld, settings: () => AimSettings);
  frame(dt: number): { aim: number; dist: number; atk: 0|1|2|3; hold: 0|1|2|3|4; focus: number };   // goes into the MoveInput
  readonly ui: AimUi;            // read by the view (9) and the HUD (10, 11)
  cancel(why: string): void;     // pages, photo, end of run, another session
}
interface AimUi { slot: 0|1|2|3|4; l: Landing | null; spec: ShapeSpec | null; state: 'ok' | 'wait' | 'none' | 'drop'; ready: number /* 0..1 */; inside: number[] /* ids */; n: number; lock: number /* assist */; x: number; z: number /* the hand */; device: Device }
```
`AimerWorld` hides the game: hero, seconds left per slot, rank, form, range, list of `AimFoe`, `Ground`, `aimPoint`, `rayAt`, `send(cast)`, `blocked()`, and **`lag`**: how far behind this screen is and how long a word takes, in seconds: `(timeline.delay + rtt / 2) / 1000 + TICK` on a guest, 0 on the host and alone. Brackets, `settle()` and `autoAim()` look `delay + lag` ahead; the weapon's `focus` is chosen on the picture as it is.

### 8.2 States

| state | event | becomes | what happens |
|---|---|---|---|
| idle | press of a slot, rank 0 | idle | `denied locked` at home: tile shakes, sound `ui_deny`, text "No point in it yet" |
| idle | press of a slot, `h.again` is that slot | idle | the second press of `heroes.md` 2.6 is cast **on key down**, at the hand. No preview |
| idle | press of a slot | aiming | `hold` = slot. Preview fades in after 90 ms (60 ms long), so that a quick tap stays clean |
| aiming | press of another slot | aiming | the new one. The first is dropped; its release does nothing |
| aiming | release, ready | idle | `cast` with the hand's point, in the input of this frame |
| aiming | release, ready in ≤ .30 s (r: charge ≥ .985) | waiting | tile pulses. Cast by itself the moment it is ready, **at where the hand points then** |
| aiming | release, not ready | idle | `denied cooldown`: tile shakes, sound |
| aiming | release, `unit` or `tower` without a mark | idle | `denied target`: "Nothing there" |
| aiming | cancel (8.3) | idle | sound `ab_drop`, no cast, nothing spent |
| waiting | any slot pressed, cancel, .45 s gone | idle or aiming | |

- One may hold an ability that is not ready: the preview shows the ring filling (9.3). Good for lining up.
- Attack goes on while aiming, if its button is held. So do walking, pouring, the camera.
- Setting "At once": press = cast at the hand, with the same buffer. The shape flashes on the ground for .25 s where it lands. On touch the setting does nothing: a tile is always dragged.
- A cast and a dash in the same frame: dash first, then cast from the new direction; they are two commands of one tick, in that order.
- `cast` is sent at most once per press, and never by a repeat.

### 8.3 What cancels
| | |
|---|---|
| while Q, E or R is held | a new press of the right button. It is spent: it does not begin the first ability |
| while the right button is held | a press of the left button, **if that button has been up for .6 s or more** before it. If it is still down .2 s later, it is an attack again. A left button that is down, or that was let go less than .6 s ago, is somebody who is fighting: it attacks, and the aim stays |
| mouse, all of them | the pointer back onto the own Warden, within .8 u: the shape closes into a small ring at the feet, and letting go there puts it away |
| keyboard | Esc. It is spent: no pause page |
| pad | B. It is spent: no dash |
| dash | cancels and dashes (keyboard, touch) |
| touch | back onto the tile (3.5) |
| the world | cards on the table, any page, photo, the plot ring, the run is over, another session (change of host), the hero down (Horde) or carried off |
| lost input | release with `real: false`: blur, hidden tab, pad gone, `pointercancel` |

After a cancel the key must be let go before it can begin again. `Aimer` pushes two handlers: one that only starts things, under HUD, ring and cards; one on top that answers only while something is being aimed. A page that opens pushes later than both and calls `cancel('page')`.

The plot ring: on pad LB and RB turn it (2.2). On the keyboard Q, E, R or the right button close it; Q, E and R then begin their aim, the right button is spent.

### 8.4 Automatic attack
`auto` toggles at once, for the device in use (`autoAttack[device]`), is saved, and says so in a small line under the row of buttons for 1.6 s. Off: no button → `atk 1`; button → `atk 2`. On: no button → `atk 3` with the hand's angle; button → `atk 2`.

### 8.5 The second press
`h.again` = the slot, `h.againT` = seconds left (`heroes.md` 2.6). Key down casts, with the hand's point, in every setting. While it can be pressed, what it would do lies on the ground by itself at alpha .35, without holding anything:

| | drawn |
|---|---|
| Called Home | lane from the hammer to her, r 1.2, brackets on those in it. `h.againX, h.againZ` = where the hammer stands |
| Shadow Step | ring r .7 at the copy (`againX, againZ`), thread from him to it |
| Two in a Row, Two of Him, From One to the Next | nothing. These are **charges** (`aN`, `bN`), not second presses: aimed and released like the first time, and `again` stays 0 |
| anything else that sets `again` (talents) | nothing |
| Off the Ground | ring r .7 at the nearest walkable place, thread |

A dash one may do twice must be aimed twice. Two fields for the second press: `againX`, `againZ` in `Hero`, 1/16 u, group 1 (written only when they change).

### 8.6 Dashing toward the hand
`startDash`: direction = the walking keys; none pressed: toward `aim` if `atk > 0`, else `dir`. Same line in the prediction (it gets the input already). One can back away while firing forward: the walking keys always win.

Length and rest come from the hero (`heroes.md` 2.8: 4.4 u and 2.4 s; Ravn 5.4 u, Ylva 1.9 s). Ravn's goes through hedges and towers: same rule as `over` in 7.3. If the place it would end is not walkable within 2.5 u, it is an ordinary dash that stops at the wall.

---

## 9. How it is drawn

### 9.1 Where
`src/view/aim.ts`, a view system that reads `aimer.ui` (the way `view/towers/ui.ts` reads `plotUi`), in both games.

It owns a **second instance of `Decals`** (`src/view/fx/decals.ts`): constructor gets `(cap = 224, order = 10)`, this one is `(96, 11)`. Same source, so the same program: no new shader, one more draw call, and only while something is aimed. It never competes with the 224 of the effects, which drop silently when full. Put it in the scene at loading with nothing in it; the program is there already, but the geometry and the buffer are made before play.

Only your own preview is ever drawn. Friends see the raised hand (`hold`) and a short wedge at their chevron, nothing on the ground: four previews would hide the road.

### 9.2 Ink
Danger on the ground is red and filled, and always belongs to them. What you aim is **paper white line, dark ink outside it, thin colour inside, hatching that runs outward**, so it cannot be mistaken without colours either.
- C1, line: `vec3(1.0, .97, .90)`.
- C2, fill: the element of the ability, else the player's colour lightened by .35. Fill never above .22.
- Dark line outside: `vec3(.03, .02, .05)`, .70.
- Reduced motion: pass `age = 0` and nothing runs. Fewer flashes: no change, nothing blinks.
- Whole preview × .55 while the state is `wait`, × .30 for `none` and `drop`.

### 9.3 New kinds in `D`
`AIMDISC 29, AIMLANE 30, AIMCONE 31, AIMREACH 32, AIMPLATE 33`. Boxes are .12 u larger than the shape, for the outer line. `k` = how ready the ability is, 0..1 (1 = ready): only that share of the line is bright, the rest at .35. `p` per kind. They use the helpers that are there (`I`, `ln`, `paint`, `over`, `celGlow`). Start from this; change thickness by eye, keep the parts.

```glsl
else if (ty == AIMDISC) {            // r = radius + .12 · p: 0 fine, 1 pulled in (broken line), 2 nothing there (cross)
  float R1 = R - .12, ed = R1 - d, N = max(12., floor(R1 * 6.)), u = abs(fract(an / TAU * N) - .5) / N * TAU * d, lit = mix(.35, 1., step(fract(an / TAU + .5), k));
  float br = p > .5 && p < 1.5 ? step(.38, fract(an / TAU * floor(R1 * 4.) + .5)) : 1., hat = step(.80, fract((P.x + P.z) * .9 - age * .30)) * I(ed - .30), tick = I(.030 - u) * step(.30, ed) * step(ed, .34 + .05 * R1);
  o = paint(celGlow(C2), I(ed) * (.08 + .13 * hat)); o = over(o, paint(vec3(.03, .02, .05), I(.055 - abs(ed + .02)) * .70 * br));
  float mid = p > 1.5 ? max(I(.05 - abs(q.x - q.y) * .707), I(.05 - abs(q.x + q.y) * .707)) * I(.45 - d) : I(.075 - d);
  o = over(o, paint(celGlow(C1), max(max(ln(ed - .085, .045) * br, tick * .75) * lit, mid))); o *= al; }
else if (ty == AIMLANE) {            // r = half width + .12, hz = half length + .12, rot = dir · p: 0 lane, 1 path (feet marks), 2 thin thread
  float W = v1.x - .12, H = v1.z - .12, ed = min(W - abs(q.x), H - abs(q.y)), u = (q.y + H) / (2. * H), fade = smoothstep(0., .18, u), lit = mix(.35, 1., step(u, k));
  if (p > 1.5) o = paint(celGlow(C1), ln(q.x, .028) * step(.45, fract(q.y * 1.6 - age * .8)) * I(H - abs(q.y)) * al);
  else { float ch = step(p > .5 ? .55 : .78, fract((q.y - abs(q.x) * .7) * (p > .5 ? 1.1 : .55) - age * .9)) * I(min(W * .6, .5) - abs(q.x));
    o = paint(celGlow(C2), I(ed) * (.08 + .10 * ch) * fade); o = over(o, paint(vec3(.03, .02, .05), I(.055 - abs(ed + .02)) * .70 * fade)); o = over(o, paint(celGlow(C1), max(ln(ed - .085, .045), ch * .55 * I(ed)) * lit * fade)); o *= al; } }
else if (ty == AIMCONE) {            // r = hz = length + .12, rot = dir, p = half opening
  float R1 = R - .12, a = abs(atan(q.x, q.y)), ed = min(min(R1 - d, d * sin(clamp(p - a, -1.57, 1.57))), d - .55), ch = step(.70, fract(d * .8 - age * .9)) * I(ed - .25), lit = mix(.35, 1., step(d / R1, k));
  o = paint(celGlow(C2), I(ed) * (.08 + .12 * ch)); o = over(o, paint(vec3(.03, .02, .05), I(.055 - abs(ed + .02)) * .70)); o = over(o, paint(celGlow(C1), ln(ed - .085, .045) * lit)); o *= al; }
else if (ty == AIMREACH) { o = paint(celGlow(C1), ln(d - R + .12, .022) * step(.5, fract(an / TAU * floor(R * 5.))) * al); }
else if (ty == AIMPLATE) {           // something will stand here: r = half width, hz = half depth, rot = the way it faces
  vec2 e = vec2(v1.x - .12, v1.z - .12) - abs(q); float ed = min(e.x, e.y), corner = step(min(e.x, v1.x * .55), v1.x * .35) * step(min(e.y, v1.z * .9), v1.z * .6), chv = ln((q.y - v1.z * .1) + abs(q.x) * .6 - .25, .05) * I(.55 - abs(q.x));
  o = paint(celGlow(C2), I(ed) * .14); o = over(o, paint(vec3(.03, .02, .05), I(.055 - abs(ed + .02)) * .70)); o = over(o, paint(celGlow(C1), max(ln(ed - .085, .05) * corner, chv))); o *= al; }
```

### 9.4 Shape by shape
"Reach" = `AIMREACH` round the hero at `reach`, alpha .30; .75 while the hand points beyond it.

| shape | on the ground | reach ring | pointing too far |
|---|---|---|---|
| self | `AIMDISC` round the hero, follows him. Radius 0: no ground mark, the hero's own ring widens by .2 for as long as it is held | no | |
| place | `AIMDISC` at the landing; one more per place of a `row` at alpha .7 | yes | the disc stays at the edge, `p 1`; `AIMLANE p 2` from it to the hand, and a dot of .12 there |
| line | `AIMLANE p 0` from .6 u before the hero, half width r, full length; `end`: an `AIMDISC` at the end | no, its length is the reach | |
| cone | `AIMCONE` | no | |
| path | `AIMLANE p 1`, half width r; at the end `AIMDISC` with `max(.7, end)`; `mark`: brackets round it in gold. Stopped by a wall: the lane is simply shorter, since the walk itself has been played | yes | `p 2` thread as above |
| cross | `AIMPLATE` across the road, half width `span / 2`, half depth `max(r, .5)`, chevron toward where they come from | yes | as place |
| `first` | the whole lane; the first one in it in gold, those within `first` of it in white, the rest without brackets, and the lane beyond the first at .4 | | |
| `also` | the second shape with its own kind at alpha .5, and its own brackets, thin | | |
| On My Mark | the disc, and `AIMLANE p 2` to every tower that reaches it, each with an `AIMDISC` 1.2 at .6 | yes | as place |
| unit | brackets in gold round the monster (9.5), `AIMDISC` with r round it if r > 0, `AIMLANE p 2` from the hero to it. None: `AIMDISC` .6 at the hand, `p 2` | yes | |
| tower (or friend) | `AIMDISC` 1.5 round the tower, `AIMLANE p 2` to it, the tower's own selected outline as for an open plot ring. None: as unit | yes | |
| road | `band(...)` in this buffer with today's friendly `WARNBAND` (`p` + 2), one piece per 4 u of that road, alpha .8 | no | |
| global | the friendly `WARNBAND` on all roads at .45 if it hurts; if it helps: `AIMDISC` 1.4 round the Hearth and every tower and friend it reaches | no | |

Limits: ≤ 48 road pieces + 8 marks. The cap of 96 is never reached.

Uneven ground: the decals lie on the height map as the others do. Water and holes: a `place` may lie there, and is drawn on the surface height `groundY` gives.

### 9.5 "These are inside"
A new mark `MK.aim = 10` in `src/view/pests/overlay.ts` (the `Marks` layer: one draw call for all marks, already there in both games, drawn over everything, so it also holds in a crowd and in the air). Four corner brackets facing the camera round the body: half width = `girth × 1.25`, at the middle of the body, `toward the eye` .6.

`iB`: x = 0 white, 1 gold (the chosen one of `unit`, `tower`, `path`, `first`, and those that `gold` names: burning for Flare Up, marked for Swallow) · y = 0 four corners, 1 only the two lower ones, thin (the weapon's assist), 2 a closed bar below (a shield in the way, 6) · z = alpha. Golden ones also have a short stroke in the middle of each side: gold is not told by colour alone.
Recipe: `vec2 a = abs(vP); float b = max(a.x, a.y), c = step(.55, min(a.x, a.y)); dark = c · I(.11 − |b − .86|), line = c · I(.065 − |b − .86|)`; for y = 1 keep `vP.y < 0`, line .045.

- Who: every monster for which `hits()` says yes at where it will be after `delay + lag`: `ahead(e, delay + lag, def)` of 7.5. For `path` and `unit` the one meant by `id` is always among them.
- An ability that borrows its element (`'near'`: Gold Seam, Full Stop, Punch Bolt) is drawn in the colour of the tower it would borrow from, and its button carries the same small light: `nearElement()` (`contracts.md` B2), asked each frame while it is held and four times a second for the button. No such tower near: white, like an ability without an element.
- Brackets close from 1.5 to 1.25 in 90 ms when one comes in. Reduced motion: they just stand there.
- Hidden ones (shade): never. Monsters that cannot be touched (`INSIDE`, `FRESH`, burrowed): never.
- Flyers get the same brackets at their own height. Together with their shadow and line (`ROUND4` 10) one sees both where it is and that it will be hit. If the ability does not reach the air they get none, and that is the message.
- At most 80; beyond that only elites, bosses and the nearest. The number counts all.

**The number.** Right of and below the pointer (18 px, 18 px), `--fs-s`, paper on ink: how many are inside. Shown from 2 up. On touch above the finger, 3.5rem; on pad beside the landing, projected. It is the quickest way to learn when a cast is worth it. Swallow shows the mark of the element it would take instead of a number.

### 9.6 The weapon's line
Mouse: nothing on the ground; the cursor is the sight. Pad and touch, while the stick is pushed: `AIMLANE p 2` from 1.3 u to `range`, alpha .35, ending at the chosen monster. Melee: an `AIMCONE` 1.31 rad wide of `range`, alpha .18, only the line.

`Markers`: chevron at `h.aim` as today (for yourself the local angle, 12). With `hold > 0` its tip grows by .12: that is what friends see.

---

## 10. The row of buttons

### 10.1 Keyboard, mouse and pad
Bottom left, where it stands today. Left to right, gaps .4375rem, before R .625rem:

`face 5rem` · `a 3.625rem` · `b 3.625rem` · `c 3.625rem` · `r 4.25rem` · `dash 3rem`. Together 25.5 × 6.75rem. Keep-out for hints and plates 27 × 8rem (was 23 × 7). Under 1100 px window width or 560 px height: ×.875. The strip of blessings stays above and moves up 1.75rem while plus signs show.

One tile (`AbilityDial`, extended):

| part | where | rule |
|---|---|---|
| picture | middle, 2.25rem (r: 2.75) | grey and .45 at rank 0 |
| dial | the slanted `.fillup` as today | share of the cooldown left. Charges: the next one |
| number | middle, `.sec` | `ceil(left)` while left > .95 s. r: none, its fill is the charge; over 90 % the percentage |
| charges | top left, up to 3 small diamonds | bright = ready. With one left the tile is bright although the dial runs |
| rank | bottom edge, 4 short strokes | filled = ranks. From rank 3 the form's own small picture at the top right |
| element | bottom right corner, the mark of the element | none for stone and light |
| key | below, `.kb` | cap, mouse or pad glyph |
| again | the picture turns into an arrow that goes round, ring = `againT` | `h.again` is this slot |

States: `cool` (dark, number), `down` (held: pressed in 2 px, paper edge), `rang` (just came back: one sweep of light, .35 s), `wait` (buffered: edge pulses), `nope` (shake), `dead` (rank 0), `charged` (r full: gold edge, as today).

Mouse on a tile for .5 s: name, rank, text for this rank, and the next one. A press on a tile with the mouse starts nothing: one cannot aim from there. It selects it for raising if there are points.

Text for `denied`, .9 s, above the tile, and above the pointer if it came from aiming:

| why | EN | NO |
|---|---|---|
| locked | No point in it yet | Ingen poeng i den ennå |
| cooldown | (only the shake and the sound) | |
| target, unit | Nothing there | Ingenting der |
| target, tower | No tower there | Ikke noe tårn der |

### 10.2 The badge for automatic attack
At the top left of the face, 1.5rem, two arrows in a circle round a small blade. Only when on. `title`: Automatic attack / Automatisk angrep.

### 10.3 Plus signs
While `points > 0`, each ability that may be raised now (`growth.md`: level and rank limits) has a round plate above it: 1.5rem, gold, a **+** in ink, one soft swell when the point arrives and then still. The number of points on the face, top right. Abilities that may not be raised yet show nothing. Nothing else waits, darkens or asks.

**In the very first run** (`profile.runs === 0`) the same in small steps, all on this screen, the host knows nothing of it: until the cards after wave 1 have been dealt no plate is shown at all, and nothing is said; then, until wave 4 begins, **one** plate, over the ability `growth.md` 2.8 suggests, and B (pad X, or a tap) raises that one at once without a second press. From wave 4 on, and in every later run, as below.

**The third rank is drawn differently**: not a plus but **two small diamonds side by side** (.6rem each, gold, ink edge). It says: here is a choice between two, not only more of the same. In a wave they stand still, and on the pad they wait for the calm.

Ways: click the plate (the pointer over it is the hand cursor; the press does not attack) · **B**, then the ability · pad X, then LT, LB, RB or Y · touch: tap the plate (2.75rem target).

### 10.4 B, then the ability
Press: the row lifts .25rem, plates grow to 1.9rem, one line above: "Which ability?" / "Hvilken evne?". For 3 s the next press of `a b c r` **raises** instead of casting. Anything else in between goes on as normal: walking, attacking, dash. B again, Esc, pad B, or 3 s: closed. With exactly one ability that can be raised, B raises it at once. With no points B says nothing and does nothing.

The command is `rank { slot }`. The host checks and answers through the state; the tile shows the new stroke at once and takes it back if the host says no within 1 s. Sound `rank_up`, a burst of light from the tile to the hero (view: `D.BURST` r 1.6, .5 s, for everybody).

### 10.5 Two forms
When the next rank is the third, raising opens two plates above the tile instead, 12 × 4.75rem each, side by side: picture, name, one line (from `heroes.md`). Nothing is spent until one is chosen. The game goes on. Title: "Choose a form" / "Velg form".

| | to choose |
|---|---|
| mouse | click |
| touch | tap |
| keyboard, in a wave | the digits **1** and **2**, shown as key caps on the plates. **Never Q, E or R**: they go on casting what they cast, also while the plates are up. (The digits choose towers only at a plot; if the ring is open, the plates wait until it is closed) |
| keyboard, in the calm | 1 and 2, or `b` (Q) for the left and `c` (E) for the right |
| pad | only in the calm: LB left, RB right. In a wave X says "Wait for the calm" / "Vent til det er rolig" and the diamonds stay |

Closes by Esc, pad B, `rank`, or in a wave after 8 s; the point is still there. In the building phase it does not close by itself. In the very first run the plates open only in a calm, for everybody.

### 10.6 Touch
Right side, thumbs on a phone held across. Numbers are the **middle** of each control from the right and the bottom edge, plus the safe area.

| control | right | bottom | size |
|---|---|---|---|
| attack stick, base | 6.25rem | 7.0rem | 8rem across, zone 5rem radius |
| a | 14.5 | 7.0 | 4.25 |
| b | 13.1 | 11.6 | 4.25 |
| c | 9.35 | 14.65 | 4.25 |
| r | 4.45 | 15.4 | 4.75 |
| dash | 13.55 | 2.45 | 4.0 |
| hand (build, use), only when something is near | 19.25 | 4.5 | 4.25 |
| automatic attack, a small chip on the base's edge | 2.2 | 11.4 | 1.9, target 2.75 |

No two lie closer than 4.6rem. Window lower than 430 px: everything × .86. Upright: × .86, and the walking stick may begin anywhere in the left 45 %. Keep-out for hints and plates 22 × 18rem. Plates with a plus sit at the top left of each tile. The base shows the picture of the weapon; the knob moves up to .62 of the radius. "Swap sides" mirrors the whole layer (`right` becomes `left`, and the walking stick the right half).

No key caps. The dial, number, charges, strokes as in 10.1; number 1.5rem.

### 10.7 In the world
`FoePlate`, notices and the wave card keep away from the new keep-outs (`HintPlaces`, `hud.css` 48, 64–67, 128–137). `.hud.drafting` hides the row as today.

---

## 11. Cursor and reticle
The cursor is a CSS cursor, never an element that follows the mouse: that would trail a frame behind the hand. SVG data addresses, 32 px and 64 px in `image-set`, hot spot 16 16, fallback `crosshair`. Set as a class on the stage, changed only when the state changes.

| class | when | drawing |
|---|---|---|
| `cur-aim` | in a run | open cross: four strokes of 6 px, 5 px from the middle, paper, ink edge 1.5 px, a dot of 1.5 |
| `cur-lock` | assist has chosen, or a monster is under the pointer | the same with the strokes turned 45° and 2 px closer |
| `cur-fire` | `atk 2` | `cur-aim` 2 px wider for as long as it is held |
| `cur-cast` | aiming an ability | small ring of 7 px with a dot; the ground does the talking |
| `cur-none` | aiming `unit` or `tower` with nobody there | the ring with a slash |
| `cur-hand` | over a plot or mechanism in the building phase, over a plus | the hand of the interface |
| `cur-grab` | middle button down | grabbing |

Menus keep the cursor they have. Pad and touch: none (`cursor: none` from the first pad input until the mouse moves 4 px).

---

## 12. Guests: what runs ahead

Own machine, at once; the host's word afterwards. One rule: **a guest's own hand is never waited for, and a guest's hit is never invented.**

| what | now |
|---|---|
| looking and aiming | `net/predict.ts show`: under `atk 1 2 3` the own hero's `aim` is the local angle, not the host's and not toward `targetId`. Others: interpolated as today |
| walking, dash | as today; `startDash` reads `aim` (8.6) |
| `path` abilities | `Pending.lunge` becomes `leap?: { dir: number; len: number; time: number }`, taken from `landing()`; the same landing goes out as the command's `x, z` (7.1), so host and guest walk to one and the same point. Replaces `lunges()`, `foresee()` and the copy of `aimAt()` in `net/client.ts`. Everything that moves a hero by an ability goes through `pushHero` with these three numbers |
| cast | event `cast` is played at home in the same frame (gesture, sound, cut-in, ground effect), entered in `echo[]` under `slot`, and the host's is swallowed for 2.5 s. Cooldown and charge at home fall at once, kept until the host confirms or 1 s has gone |
| a refused cast | `denied` from the host within 2.5 s: dial back, tile shakes. Movement is corrected by the smoothing that is there |
| own shots | the client counts the period itself (`shotPeriod` from the host; the clock is set right by each own `shot` from the host, never by more than 20 % a shot). When due under `atk 2`: recoil, sound and a **streak** from the weapon, at most .25 s and 6 u long, in the shape of the arrow. The real shot takes over where it is when it arrives; its `shot` event is then silent for us. Under `atk 0 3`: as today |
| hits, damage, deaths, coins | only the host |
| `unit`, `tower` | the id chosen on our picture; the host checks (7.4). Trade Places moves the hero only when the host says so: gesture and smoke at once, place at most 120 ms later |
| Shadow Step | the place of `landing()` at once: `pushHero` over one tick. Back again: to `againX, againZ` |
| the dragon | Glo's flight toward our own P runs ahead: `petStep(h, input, dt, ground)` is pure and is called in the replay as well; what it bites, the host tells |
| Off the Ground | walking without walls, both sides, while `petS = 5` |
| what the replay owns | beside place, direction and dash of today: `over`, `dashN`, `petX`, `petZ`, `petDir`. `petS` and `dashD` are taken from the host in every picture **before** the replay (`contracts.md` C1 step 7) |
| `rank` | shown at once, taken back after 1 s |

`hold` and the aim of others are two fields among the rest, nothing to predict.

A cast that is buffered (8.2) is sent when the **guest's** dial says ready. Because the host runs it in the tick of that input, its own dial may still show up to 2 ticks: the host accepts a cast with `left ≤ .10 s` and adds the rest to the next cooldown.

Late join: nothing special, all is in the state. Change of host: `aimer.cancel('host')`, the new host has every dial, rank and form in `Hero`.

---

## 13. Hit pause, recoil, sounds

### 13.1 Hit pause
Only your own picture, only for heavy things **you** did, never the clock, never the session, never the friends' picture. What stands still: your figure (as `bite()` does for Saga's sword today) and the monsters that were hit. Everything else goes on.

| what | pause |
|---|---|
| third stroke of a sword, hammer's first monster on the way out, tip of the spear | 45 ms |
| own ability: kills 3 or more in one tick, or takes 12 % of somebody's full health in one hit | 55 ms |
| own great ability, first time it bites | 80 ms |
| an elite falls to your hand | 70 ms |
| a boss falls, by anybody | 110 ms |

- Not more than one per .25 s, not more than .30 s in 2 s; the longer one wins.
- Monsters: `PestView.pauseT`: pose and place are held, drawn white for the first 2 frames (not with fewer flashes), then the place catches up within 90 ms. Guests: the same, triggered by the host's `hit` and `die`.
- With it `takeKick` gets .35 / .45 / .7 / .5 / 1.0 (times the shake setting).
- Off: reduced motion, or the setting. In Horde only the last three rows: a hundred hits a second would be a slide show.
- `rumble(slot, strong, ms)`, which exists and is never called: same moments, strong .4 / .5 / .8 / .6 / 1, for 60 / 80 / 160 / 120 / 260 ms; and .25 for 40 ms when the great ability is charged. Setting "Vibration".

### 13.2 Recoil
`Figure.kick(v)` on every own shot is there. New: under `atk 2` the upper body leans .05 rad into the aim, and the shot pushes the figure .06 u back in the drawing (not in the world), 120 ms. Heavy casts (`r`, line, throw) .14 u.

### 13.3 Sounds
New ids in `SFX` and, where a second pair stands, in `LIMIT` (a missing id is silence, so add all of them). Made the way the other small ones are made.

| id | sound | level | limit | when |
|---|---|---|---|---|
| `ab_aim` | string drawn 120 ms, breathy, no pitch | .18 | .12, 1 | an aim begins |
| `ab_drop` | the same backwards, duller | .16 | .12, 1 | cancelled |
| `ab_wait` | one soft tick | .2 | .2, 1 | buffered |
| `ab_ready` | two glass tones, a fifth apart, 90 ms. Rate 1.0 a, 1.12 b, 1.26 c | .34 | .15, 2 | back after a cooldown longer than 3 s |
| `ab_great` | low swell 400 ms into a bell with its octave | .5 | 2, 1 | r is charged. Replaces today's |
| `ab_last` | `ab_ready` at .8 and half as loud | .2 | .15, 1 | a further charge has come back |
| `auto_on`, `auto_off` | two clicks up, two down | .25 | .2, 1 | V |
| `rank_open`, `rank_up` | paper lifted; a bright three-note step with a bell | .25, .5 | .2, 1 | 10.4, a rank |
| `form_take` | `rank_up` with a low chord under | .6 | .5, 1 | 10.5 |
| `ui_deny` | as today | | | denied |

`ab_ready` is quiet when the same slot was used in the last .5 s and while cards are on the table. Nothing sounds when the assist changes its mind.

---

## 14. Camera
`src/view/camera.ts` (and `swarm/view/camera.ts`): `lean(x: number, z: number)`, set each frame by the game.

- Mouse: from the pointer's place on the **screen**, measured from the middle, −1..1 each way, dead zone .15; never from the ground point, or camera and aim would chase each other. Lean = turned by the yaw, `2.2 u` across and `1.6 u` up and down at the edge.
- Pad: 1.8 u along the aim while the right stick is pushed or an ability is held; else 0. Touch: 0.
- Aiming an ability with reach > 8: ×1.35, so that the far end comes into the picture.
- Own springs `Follow(2.6)` for x and z, added to `tx`, `tz` **after** their clamps; the sum may pass the clamp by 1.2 u.
- 0 during `glance()`, the end, photo, an open ring, the cards, pages; half in the building phase.
- Setting "Camera leans toward the aim", on; reduced motion: off whatever the setting says.
- Horde: 1.4 u, and today's lean ahead of the walk (2.6 u) goes to 1.3 while `atk ≠ 0`.

`glide.test.ts` and `net-smooth.test.ts` run without a pointer: the lean is 0 there.

---

## 15. Settings, saves, hints, texts

### 15.1 Settings
`Settings` in `src/ui/store.ts`. Page "Fighting / Kamp", above the list of keys.

| field | values | default | EN | NO |
|---|---|---|---|---|
| `autoAttack: { kbm, pad, touch }` | boolean each; the page shows the one in use | false, false, true | **Automatic attack** · The weapon fires by itself. Hold {attack} to choose the target yourself. | **Automatisk angrep** · Våpenet skyter av seg selv. Hold {attack} for å velge mål selv. |
| `castMode` | `'show'`, `'now'` | `'show'` | **Abilities** · Show first / At once · Hold the key to see where it lands, let go to cast. Or cast the moment you press. | **Evner** · Vis først / Med en gang · Hold tasten for å se hvor den treffer, og slipp for å bruke den. Eller bruk den idet du trykker. |
| `assist` | `'off' 'light' 'strong'` | `'light'` | **Aim assist** · Off / A little / A lot · Shots that pass close bend toward the monster. | **Siktehjelp** · Av / Litt / Mye · Skudd som går tett forbi, bøyer av mot monsteret. |
| `camLean` | boolean | true | **Camera leans toward the aim** | **Kameraet lener seg dit du sikter** |
| `hitPause` | boolean | true | **Weight in heavy hits** · You and the monster stand still for a blink. | **Tyngde i harde treff** · Du og monsteret står stille et blunk. |
| `words` | boolean | true | **Words in the fight** · The name of a reaction, over the one it happened to. | **Ord i kampen** · Navnet på reaksjonen, over den det skjedde med. |
| `clickWalk` | boolean | false | **Click to walk** · Between waves. With automatic attack also during them. | **Klikk for å gå** · Mellom bølgene. Med automatisk angrep også under dem. |
| `touchSwap` | boolean | false | **Swap sides** · Walk with the right thumb, attack with the left. | **Bytt side** · Gå med høyre tommel, angrip med venstre. |
| `rumble` | as today, now with effect | as today | Vibration | Vibrasjon |

`settings.rebind`: "Press a key or a mouse button" / "Trykk en tast eller en museknapp". Right-drag in `actions.drag`: "Drag with the middle button, or {a} {b}" / "Dra med midtre museknapp, eller {a} {b}". `actions.touchCam`: "One finger on free ground turns, two fingers zoom" / "Én finger på ledig mark snur, to fingre zoomer". Keys list in this order: attack a b c r dash interact rank auto ready next sell ping speed camLeft camRight zoomIn zoomOut. The pad and touch lists are written from 2.1 and 10.6, not by hand.

### 15.2 Old saves
`migrate()`: `clickMove` is dropped (it was `true` for everybody without having been chosen); the new fields get their defaults; values outside the lists fall back to the default, nested `autoAttack` field by field. New field `bindsV: 4`. If it is lower:
1. `binds.solo.q` → `binds.solo.b`, same for pad.
2. An action whose saved keys equal the **old** default is deleted from the save, so it takes the new one (`interact` KeyE Enter, `dash` Space ShiftLeft, `speed` KeyF, `confirm`).
3. `settleBinds()`, from now on every time binds are loaded: first the player's own in the order of the list above, each code once; then the defaults where the code is free; an action left with none gets the first free of `KeyB KeyN KeyM KeyJ KeyK KeyU KeyI KeyO KeyY`. Allowed to share: confirm with interact, cancel with pause.

Nobody loses a key they chose themselves.

### 15.3 Slips: the one list, for every file
**Every small note the game ever pins up during a run stands here, in the order it is allowed to come**, whoever has written its text. Code: `SLIPS` in `src/ui/hud/slips.ts` (new), an array of `{ id, runs, isles, group, when, ok }` in this order; `Hints` walks it from the top. No other file shows a slip by itself.

**The rules**
1. One at a time. `FIRST` is a chain: each stays until it is done.
2. **At most one new slip a wave** (the calm before a wave belongs to it), in every run. The one highest in the list whose time has come. What is not shown now waits for its next occasion.
3. **In the very first run at most eight beside `FIRST`.**
4. `runs` = finished runs the player must have behind them, `isles` = islands saved. Below that it does not exist.
5. Never while an ability is being aimed, while cards lie on the table, or while a monster's card is up. The card a new monster gets (`enemy2:<id>`) is not a slip and is not counted, nor is the advice `noair`, which may come three times a run.
6. `seen` (`hint:<id>`) is set when the thing has been done, or when the slip has stood for 12 s, or after it has been shown three times.

| no. | id | runs, isles | when | text |
|---|---|---|---|---|
| FIRST | `move2` | 0, 0 | at once | below |
| FIRST | `aim` / `grip` | 0, 0 | until three shots have been aimed · `grip` instead, if the save is older than this round | below |
| FIRST | `plot` `build` `pour` | 0, 0 | as today, one after the other | as today with new words (`world.md` 1.3) |
| FIRST | `ready` | 0, 0 | the first tower stands, still calm | as today |
| free | `noair` | 0, 0 | `monsters.md` 12.8 | there |
| 1 | `cast` | 0, 0 | first wave, monster in reach, a ready | below |
| 2 | `point` | 0, 0 | a point to spend **and** the cards after wave 1 are dealt, in the calm | below |
| 3 | `flyer` | 0, 0 | after the horn of the first flyers ever | `monsters.md` 12.10 |
| 4 | `jam` | 0, 0 | a tower has been stuck for more than 2 s | as today |
| 5 | `great` | 0, 0 | r charged for the first time, in a wave | below |
| 6 | `form` | 0, 0 | the two plates of 10.5 open for the first time | below |
| 7 | `lampup` | 0, 0 | from wave 3, calm, the Hearth's next step can be paid | as today |
| 8 | `upgrade` | 0, 0 | from wave 2, a tower can be improved | as today |
| 9 | `lamp` | 0, 0 | somebody has reached the Hearth for the first time | as today |
| 10 | `thief` | 0, 0 | a thief carries coins | as today |
| 11 | `mech` | 1, 0 | near the island's wonder, or from wave 3 | as today |
| 12 | `taste` | 1, 1 | the first tower with the sign `w` reaches a branch | `towers.md` 2.2 `wake.tasteOnce` |
| 13 | `mark1` | 1, 1 | the first mark that sits, in a wave | `towers.md` 1.10 |
| 14 | `react1` | 1, 1 | the first reaction, after `mark1` | `towers.md` 1.10 |
| 15 | `melee` / `steady` | 1, 0 | Saga, Tora, Ylva, Ravn / the others; in a wave | as today |
| 16 | `coins` | 1, 0 | 12 coins lie on the ground | as today |
| 17 | `dash` | 1, 0 | from wave 2, not dashed yet | below |
| 18 | `low` | 1, 0 | somebody is brought down from the air for the first time | `monsters.md` 12.10 |
| 19 | `sky` | 1, 0 | a flyer within 14 u, `flyer` has been seen in an earlier wave | below |
| 20 | `drop` | 1, 0 | an aim held for 2 s, `cast` seen at least twice | below |
| 21 | `alone` | 1, 0 | two waves played by hand with the button up more than 60 % of the time monsters were in reach | below |
| 22 | `mono1` | 2, 2 | two or more towers of one element, no other in the hand | `towers.md` 1.10 |
| 23 | `react6` | 2, 2 | the sixth kind of reaction | `towers.md` 1.10 |
| free | `oldE` | only older saves | `c` pressed at a plot while a tower could be built, rank 0 or not ready | below |

The texts that belong here:

| id | EN | NO |
|---|---|---|
| `move2` | Walk with {move}. | Gå med {move}. |
| `aim` kbm | Aim with the mouse. Hold {attack} to attack. | Sikt med musa. Hold {attack} for å angripe. |
| `aim` pad | Aim with the right stick. All the way out attacks. | Sikt med høyre stikke. Helt ut angriper. |
| `aim` touch | The hero attacks by itself. Drag the round one to choose where. | Helten angriper av seg selv. Dra i den runde for å velge hvor. |
| `grip` (one card, in the building phase) | New grip. {attack} attacks, {interact} builds and pays, and {auto} makes the attack automatic again. | Nytt grep. {attack} angriper, {interact} bygger og betaler, og {auto} gjør angrepet automatisk igjen. |
| `cast` | Hold {a} to see where it lands. Let go to cast. | Hold {a} for å se hvor den treffer. Slipp for å bruke den. |
| `cast` touch | Drag the button to aim. Let go to cast, or drag it back. | Dra knappen for å sikte. Slipp for å bruke den, eller dra den tilbake. |
| `drop` | Changed your mind? Point at yourself and let go, or use {drop}. | Ombestemt deg? Pek på deg selv og slipp, eller bruk {drop}. |
| `point`, first run | You have a point. {rank} gives it to the one with the plus. | Du har et poeng. {rank} gir det til den med plusstegnet. |
| `point`, later | You have a point. {rank}, then the ability it is for. | Du har et poeng. {rank}, så evnen det er til. |
| `point` touch | You have a point. Tap the plus on an ability. | Du har et poeng. Trykk på plusset ved en evne. |
| `form` | Two forms. The one you take stays for the whole run. | To former. Den du tar, varer hele runden. |
| `great` | The great ability is charged. Hold {r}, aim, let go. | Den store evnen er ladet. Hold {r}, sikt, slipp. |
| `sky` | Flyers are no harder to hit. Point at them. | De som flyr, er ikke vanskeligere å treffe. Pek på dem. |
| `alone` | Would you rather not? {auto} lets the hero attack alone. | Vil du slippe? {auto} lar helten angripe alene. |
| `oldE` | Building is on {interact} now. | Bygging ligger på {interact} nå. |

**Test** (`tests/hints.test.ts`): every `hint:` key in the code has exactly one row; a first run on Beacon Isle by the good bot, and one by the middling one: at most one new slip a wave, at most eight beside FIRST, none with `runs` or `isles` above 0; three runs on: still one a wave.

`{drop}` = the right button's glyph, or Esc if the ability is on the right, pad B; touch: no such slip, `cast` has said it. The hints `move`, `moveTouch`, `ability`, `ult` go. `melee`, `steady`, `dash` stay, `dash`: "{dash} carries you out of trouble. Or into it." / "{dash} bærer deg ut av trøbbel. Eller inn i det." (`dash`, when: row 17.) The word for a dash is **byks** in all Norwegian text (was "rull").

With `castMode 'now'`: `cast`: "Press {a} while you point." / "Trykk {a} mens du peker."

`how.steps[1]`: "You walk, you aim, you attack. Hold an ability to see where it lands." / "Du går, du sikter, du angriper. Hold inne en evne for å se hvor den treffer."

Line after V: "Automatic attack: on" / "Automatisk angrep: på", "Automatic attack: off" / "Automatisk angrep: av".

---

## 16. Night Horde

### 16.1 The hero's own weapon follows the hand
`src/swarm/types.ts` `MoveInput` gets the four fields of 4.1. Client, host and own figure stop dropping them (`swarm/net/client.ts:43`, `host.ts:21`, `own.ts`). Packet and quantising are the shared ones.

`atk 2`: the own weapon goes toward the hand. Everything else (0, 1, 3): as today. There is no holding fire here; the genre is that it fires. `V` therefore does nothing in Horde, and its badge is hidden. The other weapons never look at the hand.

`Hand.point: number | null` and `Hand.far: number`, set each tick in `Heroes.step`. In `arms/common.ts`:

```ts
/** whom the hand means: the nearest by angle within 12° + its own width, else nobody. Only for the figure's own weapon */
export function meant(w: SwarmWorld, me: HeroX, o: OwnedWeapon, reach: number): { dir: number; m: FoeX | null } | null   // null: no hand on it, do as always
```

| weapon | with the hand on it |
|---|---|
| longbow | first arrow at the meant one, or straight on. The others: the nearest within 50° of that line, one each; too few: a fan of .10 rad |
| opener | the first stroke toward the hand, the next behind, as today. Swings also when nobody is near |
| quill | drops leave toward the hand, and choose among those within 60° of it; none: straight, and seek from half way |
| matches | the first lands on the hand's point, within its reach; the others 1.5 × their radius round it |
| needle | first leap to the meant one; none: straight. Leaps on as today |
| musket | the cone opens toward the hand |
| the four new ones (`horde.md`) | a shot like the longbow, a sweep like the opener, a throw straight on and home, a pet flies to the hand's point |

**What it is worth to do it oneself.** While `atk 2` is on, the own weapon works **25 % faster** (`rate × 1.25`, `HAND.rate` in `arms/common.ts`), and its **first hit on a crowned one or a boss counts double** (once per monster each 6 s, `m.handT`). The gain is taken back from everybody in `rules.hp` (`horde.md` 17.4), so a hand on the weapon is the normal strength and no hand a little below it. With `atk 2` they fire although nobody is in reach. Damage and number: unchanged. The `reach` test that today holds the fire is only skipped for the hand. The client's assist picks by the same table as 6 and sends `focus`; the host takes it if within 34° and reach + 2, else `meant()`. `h.aim` is the hand while `atk > 0`, so the figure looks there.

### 16.2 One ability beside the great one
The hero brings the ability of slot **a** (right button, LT, the first tile). Same shape and reach as rank 2 in 7.2, same `landing()`, same preview, same brackets, same cast flow. What is different there, in beetles (`force(w, me, n)`, as the great ones are measured):

**What each ability does at night, its beetles, seconds and texts: `horde.md` 4.** (A table stood here; it is gone so that there is one set of numbers.)

Second press: by day `Hero.againT` counts down; at night `SwarmHero.againAt` is the moment until which it holds (0 = none), so that it is told once. `AimerWorld` gives the Aimer seconds left in both games.

Bosses: full damage, pushed and held for a fifth. Cooldown shrinks with half of the haste (`cd / (1 + .5 × (haste − 1))`), radius grows with `√area`, damage with might. Forms do not exist there.

- Command `{ t: 'cast'; slot: 'a' | 'r'; x?: number; z?: number; id?: number }`, bound, cleaned like 7.1 with the bounds of 128. It takes over for `ult`, which stays as another word for `cast r` without a point (bots, tests, cheats).
- The great ability takes the point where it has a direction: Linnea's stags run toward the hand. All others begin at the hero.
- State: `aAt: number` (seconds of the run at which it is ready again, 0 = ready) and `aMax: number` in `SwarmHero`, both in `VITAL` (`['aAt', 30], ['aMax', 30]`) and `HERO_KNOWN`. A moment costs nothing on the line while time passes; a falling number would be written every other tick. Interface: `left = max(0, aAt − time)`.
- Event `{ e: 'cast'; by; hero; slot: 'a' | 'r'; x; z; tx; tz; dir }`. `ult` stays beside it.
- `HurtSrc` gets `'cast'`. With four new weapons `SRC_BITS` goes from 5 to 6.
- Movement: `startSwarmLeap(h, dir, len, time)` in `swarm/sim/move.ts` uses `dashDir dashV dashT` without touching `dashCd`. `own.ts` `Pending` gets `leap?`; `OwnWord` needs nothing new. Untouchable during a leap and .15 s after.
- Worth: about 10 % of a figure's damage from minute 4 to 12. If a bot run shows more than 15 %, take it from the beetles, not from the cooldown: the pleasure is in pressing it.
- No ranks, no plus signs. From level 20 of the night on its damage is × 1.5. `horde.md` may make that a card.

### 16.3 On screen
Row: `a` 3.625rem, `r` 4.25rem, `dash` 3rem. Touch: attack stick, a, r, dash, hand at the places of 10.6 (b and c left empty). `MeCard` and `Thumbs` build on the same `AbilityDial`; better still, the same `TouchPad` for both games.

Hint `hordeAim`: "The other weapons look after themselves. Hold {attack} to point your own." / "De andre våpnene passer seg selv. Hold {attack} for å rette ditt eget."

Camera: 14. Hit pause: 13.1, last three rows.

---

## 17. Bots
`BotSkill` gets `aim: 0 | 2 | 3; err: number /* rad */; spot: number /* u */`.

| | COMPETENT | MEDIOCRE | PASSIVE |
|---|---|---|---|
| aim | 2 | 3 | 0 |
| err | .035 | .10 | |
| spot | .35 | 1.0 | |

- `aim 2`: each thought, a target within range: 1 for everybody, + 3 thief with loot, + 1.5 healer, + 1 elite, + 1 flyer within 20 u of the Hearth, + .5 if two shots fell it, − .03 per u, + .6 for the last one. Sends `atk 2`, `focus`, `aim` = the angle + a normal draw × `err` from the **bot's own** generator. Nobody in reach: `atk 1`.
- `aim 3`: `aim` toward the monster with least road left.
- Casting, every slot alike: `autoAim()`; the value inside (7.5) must reach `need × max(.35, 1 − t / (1.5 × cd))`, t = seconds it has lain ready. `need`: a 2.5, b 3, c 3.5, r 7; × .6 with a boss within 12 u. Then with chance `cast` per thought, at the place + a draw × `spot`. Where `heroes.md` gives a condition of its own under Bot, that one decides **when**; **where** is always `autoAim()`.
- Points: the order in `growth.md`. Forms: the bot takes 1 or 2 by its seed.
- Second press (`again`): when `againT < .4`, or the value at the landing is ≥ 3.
- Horde bot: `cast a` when `autoAim()` finds ≥ 4, or an elite; `atk 0` as today; the good one `atk 2` toward elites and bosses within reach. Ravn's step: also when health is under .35 and ≥ 5 stand within 2 u.

`tools/balance` keeps a switch `--aim 0` for all bots: that is the old weapon, and the line to compare with.

---

## 18. Worth
**Measured on people, not bots** (`Aimer.stats: { casts, drops, drops1 }`, on the own machine only, in the dev report): how many aims are put away, and how many of those are followed by a cast of the same ability within 1 s. The second number is the share that were mistakes: under 3 % of all casts, or 8.3 is changed.

Against today's weapon, same waves, one hero:

| | expected |
|---|---|
| `atk 0`, `atk 3` | today, and + 2–3 % |
| `atk 2`, good bot | + 8–12 % on the weapon: the thief, the healer and the flyer first, bolts down the line |
| `atk 2`, ordinary player, light assist | − 5 to + 5 %: some shots into the grass, better choices |
| `atk 2`, assist off, mouse | − 15 % until practised |
| abilities placed by hand instead of by `autoAim` | circles ± 0, paths and walls + 10–20 % |
| casts that the buffer saves | about one in twelve |

If the good bot gains more than 15 % by aiming, do not weaken the hand; let the balance plan (`contracts.md` F) take it into the hero's share. If `atk 3` falls more than 5 % behind a good bot's `atk 2` in **win rate**, automatic attack has become a handicap: raise its preference for thieves, healers and flyers near the Hearth, not its damage.

Time per frame: `assist` .02 ms, `landing` .02 ms, `hits` for 200 monsters .02 ms, drawing one call, no new program.

---

## 19. Files, tests, order of work

**New:** `src/content/shapes.ts` · `src/sim/landing.ts` · `src/sim/aim.ts` · `src/sim/foes.ts` · `src/game/aimer.ts` · `src/ui/hud/slips.ts` · `src/ui/hud/hints.ts` · `src/view/aim.ts` · `src/ui/style/cursors.ts` · `tests/landing.test.ts` · `tests/aimer.test.ts` · `tests/assist.test.ts`.

**Changed:** `core/input.ts` (actions, mouse, pad orders, `by`) · `game/game.ts` (L276–304: taps, setInput, lean) · `game/ground.ts` · `game/quickrun.ts` · `sim/types.ts` · `sim/heroes.ts` (`shoot`, `aimAt` and `doQ` go, `cast`) · `sim/shots.ts` L31 (`flat`) · `sim/blade.ts` · `sim/quill.ts` · `sim/move.ts` · `sim/bot.ts` · `sim/sim.ts` L143 · `net/protocol.ts` · `net/host-base.ts` · `net/client.ts` · `net/predict.ts` · `net/schema.ts` · `net/revive.ts` · `view/fx/decals.ts` (constructor, 5 kinds) · `view/pests/overlay.ts` (`MK.aim`) · `view/enemies.ts` L83–94 and `swarm/view/crowd/index.ts` `around()`, `crowd/bosses.ts` `shade()` (brackets, pause) · `view/figures/figure.ts` L129–160 · `view/figures/marker.ts` · `view/heroes.ts` · both cameras · `ui/hud/{hud,cluster,touch,radial,notes}.ts` · `ui/style/hud.css` · `ui/screens/settings.ts` · `ui/store.ts` · `ui/strings.ts` · `ui/widgets.ts` · `audio/effects.ts` and the recipes · `swarm/{types,run}.ts` · `swarm/net/{commands,client,host,own,papers,events,limits,game}.ts` · `swarm/sim/{heroes,hand,move,index,bot}.ts` · `swarm/sim/arms/*` (own weapons) · `swarm/ui/parts/{me,ctx}.ts`.

Since the new input fields are optional, `IDLE` in `net/client-base.ts`, `sim/bot.ts:41`, `labs/net.ts:31`, `tests/sim-util.ts:21`, `tests/net-session.test.ts:28` and `tools/balance/pick.ts:42` need no change.

**Tests**
1. `landing`: every row of every hero, form and rank: the landing lies within reach and inside the island from 200 random places; the same call twice gives the same bits; a `path` ends where `pushHero` + `stepHeroMotion` put a real hero: 3000 random starts on cove, forge and raincity, difference 0.
2. `hits` against the simulation: cast each damaging ability into a field of 60 still monsters; exactly those with `hits() = true` at the moment it bites have lost health.
3. `assist`: flyer behind and above the ground point is chosen; hidden shade is not; off chooses only the one whose body the aim touches; ties to the lower id. Over the line: 150 ms, assist off, a goblin at 2.5 u/s across the aim 10 u away, 200 shots aimed at what the guest sees: at least 90 % hit.
4. `atk 2` straight shot under a flyer hits it. `atk 0` runs give the same hash as before this change, for 3 islands and 6 heroes (take the hashes first).
5. `aimer`: every row of 8.2 and 8.3. Left let go .4 s ago and pressed again while right is held: the aim stays. Let go .7 s ago: it is put away. Above all: `releaseAll()` while holding sends no cast; left held, right pressed and released sends one; a press and release within one tick gives one shot.
6. Mouse: `pointermove` with `buttons` 1 → 3 → 1 gives one press and one release of `Mouse2`.
7. Packet: round trip of 500 random lists of inputs, `k ≥ 5` inherits the aim; size in the three situations of 4.2; aim changes cost no walking step under 20 % loss.
8. Guest: cast of every `path` with 150 ms and 2 % loss, monsters walking at 3 u/s: correction ≤ .15 u, one gesture, one sound, and the one it was drawn to is hit. The same for a ride on Glo, a leap over a wall, and two dashes straight after each other.
9. Store: old saves with `q`, KeyE, KeyF bound in all combinations: no code twice, nothing unbound, `clickMove` gone.
10. `tests/input.test.ts`: right stick = camera is now right stick = aim, d-pad = camera. End-to-end scripts: E → F for building; where a script casts with Q, it sends the command `cast` with the slot the ability has in 7.2.
11. `shapes`: all forty rows exist, `shapeOf` gives a row for every form and rank, and no reach, radius or span shrinks as the rank goes up.
12. Form `mirrorsteel`, `beacon` and the other changes of 7.2: one picture each in the decal lab, to be looked at once.

**Order.** (1) Input actions, mouse, settings, migration, with the old weapon still firing by itself: playable. (2) `atk`, `aim`, the packet, assist, cursor. (3) `shapes`, `landing`, `cast` with today's two abilities in their new slots, preview, brackets, Aimer. (4) Prediction. (5) The row, plus signs, touch. (6) Horde. (7) Hit pause, camera, sounds, hints. After each step both games run alone and with two.

**Left out on purpose:** locking the pointer in the window (the browser asks each time, and menus get worse; full screen does the job), one button that does everything, charging a shot by holding, previews of friends on the ground, ability keys on digits.
