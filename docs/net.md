# Online co-op

`src/net` lets 1–4 players, each on their own machine, share a run from a static site (GitHub Pages is enough). The host runs the only real `Sim`; guests play back its world and predict their own hero. One machine is always one player. Playing alone never touches the network.
Public entry: `@/net` (nothing else should be imported from outside). Contracts implemented: `LobbyApi` (`src/ui/lobby-api.ts`), `Session` (`src/game/session.ts`).

## From lobby to running session (for the app)
The same code serves host and guest; the only difference is `launch.isHost`.

```ts
import { createLobby, netErrorText, type NetLaunch, type NetSession } from '@/net';

const lobby = createLobby();                       // hand this to the UI as its LobbyApi; one instance for the app's lifetime
const invite = new URLSearchParams(location.search).get('join');   // UI: prefill the code and call lobby.join(code, profile)

// host only: what setLevel() does not cover. Read at the moment start() is called.
lobby.runExtras = () => ({ unlockedTowers: [...] });   // also seed, mutators; everything optional. The towers of the friends are added by the room

lobby.onLaunch = async (launch: NetLaunch) => {    // fires on every machine: at start(), and when (re)joining a run in progress
  disposeCurrentRun();                             // may fire while an older session is up (a rejoin that needs a full reload)
  const def = await loadDef(launch.setup.levelId); launch.progress(0.1);
  const session: NetSession = launch.createSession(def);          // NetHostSession or NetClientSession
  const view = await GameView.create(engine, def, session.state, session.localSlots);   // session.state is valid at once
  launch.progress(1);                              // 0..1, shown to the others through lobby.state.players[i].progress
  try { await launch.ready(); } catch { return; }  // barrier: resolves on all machines together; rejects if the room closed or the run was replaced
  enterRun(session, view);
};
// every frame, exactly as with LocalSession. Keep calling update() while waiting at the barrier too (the world stands still until it lifts).
session.setInput(slot, input); session.update(dt); view.events(session.drainEvents()); view.update(session.state, session.alpha, dt);
```

| situation | host | guest |
|---|---|---|
| run finished, or the host quits to the lobby | `lobby.endRun()` (it disposes the session) | `lobby.onRunOver()` fires, `session.net.phase === 'ended'` with no `error` |
| a run played alone is opened to friends | `await lobby.openRun(profile, going)` | they `join(code)` as latecomers |
| next run | `lobby.setLevel(...)`, `lobby.start()` | `lobby.onLaunch` fires again |
| restart | `lobby.endRun(); lobby.start()` | `onRunOver`, then `onLaunch` |
| the host has to go, friends play on | `lobby.handOver()`: name of the friend who takes over, or null | `lobby.onHanded(from, to)`, then `onLaunch`; `to === null` means "you are the host now" |
| leave for good | `lobby.leave()`: the room closes for all | `lobby.leave()`: the others play on |
| connection trouble | `session.net.players[i].link` | `session.net.phase` is `'lagging'` or `'reconnecting'`; it heals by itself |
| the room is lost | – | `phase 'ended'` with `error`; `lobby.state.status 'error'` with the same code → `tr(netErrorText[error])` |

- `launch.slot` / `session.slot` = the hero on this machine. `setInput`/`send` for other slots are ignored. (`localSlots` is the same as a list of one, for the views.)
- **Pause:** `session.paused = true` on the host stops the world for everyone (`net.hostPaused` on guests, text in `netStatusText.hostPaused`). On a guest it only makes their own hero stand still. `speed` and `cheat` commands work for the host only.
- `launch.late` is true when joining a run in progress: skip the "waiting for the others" screen.
- After a page reload, `lastRoom()` returns the code this tab was in, for a "Back to ABCDE" button. `join(code)` gives a guest the same hero again; the former host gets the room back with the run in it.
- `update(dt)`: give it the length of the picture (from `FramePacer`), so that motion is even. The clock corrects it slowly; guests rely on the host keeping real time. Do not freeze the host by not calling `update`; set `paused`.
- `createSession` can throw a `NetError` (`'version'`: the two machines run different builds). Show `tr(netErrorText[e.code])`, not a crash report.
- Disposing the host's live session without `endRun()` also sends the guests back to the lobby; nobody is left hanging.
- A `NetClientSession` never needs `sim`; treat `state` as read-only as everywhere else.

### Status for the HUD: `session.net` (`NetView`)
`phase` `'waiting' | 'ok' | 'lagging' | 'reconnecting' | 'ended'`, `error?`, `hostPaused`, `rtt` (ms), `players[]` `{ id, name, slot, color, ping, link: 'ok' | 'lagging' | 'loading' | 'away', isHost, isSelf }`, and
`on(cb)`: called on every change, with a notice `{ t: 'joined' | 'left' | 'back' | 'away', name }` when someone comes or goes. `netStatusText` has sentences in both languages.

### Lobby extras beyond `LobbyApi`
`state` is a fresh object after every change and additionally has `reconnecting`, `reachable` (host: false while the broker is away; the room works, but nobody new can find it), `advice` (a sentence in both languages: what was found out about a failed connection, or that somebody with another version knocked), `run` (`wave`, `waves` while one is going), `towers` (what the room can build), and per player `progress`, `away`, `stars`, `towers`, `perks`, `cleared`.

### Opening a run that is going (`openRun`)
The app pauses its `LocalSession` and calls `openRun(profile, () => ({ setup, def, slot, sim, alpha, paused }))`. The function is asked at the moment the room is open; the **same `Sim` object** goes on inside a `NetHostSession`, nothing is copied, no picture is built again. The app exchanges `run.session` and keeps view and HUD. Friends come in through the ordinary late-join path. If the room cannot be opened, the promise rejects and the lonely run is untouched. Not for the daily specimen: everybody gets the same conditions there. A host without any guest is treated like someone playing alone: pausing and switching windows stop the world.

### When the host goes
Only the host has the insides of the `Sim`, so a run cannot simply jump to another machine in the middle of a wave. Weighed up:
- *Full migration with an election among the guests* would need the whole inner state on every machine all the time, and a way to agree on who is next while the line is broken. Much code for a rare case, and split-brain rooms when it goes wrong. Rejected.
- *Starting over from the last calm* is cheap: in the build phase there are no pests, arrows or half-finished spawns, and `revive.ts` can rebuild a `Sim` from the visible state plus three numbers. Chosen.

So the host keeps a checkpoint of the last calm (`capture`, once a second at most, a few kB, in this tab's `sessionStorage`), and:
1. **The host leaves on purpose** (pause page → leave): `handOver()` sends the checkpoint to the first friend present and tells the others. That friend opens the room again under the same code, everybody comes back with the figure they had, and the wave starts over. Takes a loading screen.
2. **The host's page reloads or crashes and comes back**: the same tab raises the room again under the same code; guests wait for up to 40 s (longer while the meeting point still knows the host, who is then only busy). Before the new host builds the diorama, friends have up to 8 s to come in: a machine at work does not answer the door. The same goes for the lobby and for a run that is over (20 s): then the room comes back without a run, and everybody meets in the lobby.
3. **The host's machine is gone for good**: the guests get a clear ending ("The host has left…") after about 45 s. Nobody is elected.

A figure whose player has left is taken over, charms and all, by the next newcomer. So a room never runs out of places because of people who are gone.

### Unequal progress
- *Towers:* the room can build what any of its players has unlocked (`together()`); someone who joins later brings theirs (`sim.unlock`). Otherwise a friend with an empty collection would drag everybody down, or could not build what they see others build.
- *Workbench:* improvements of the figure follow their owner; improvements for the whole team count once, no matter how many bring them (`mods.ts`).
- *Results:* everybody keeps the stars, pins and progress of the runs they were in, also on dioramas they had not opened. The host picks among the dioramas the host has open.
- The lobby shows everybody's stars, cleared dioramas and number of workbench pieces.

### Versions
Every build carries `RELEASE { build, rules }` (`vite.config.ts` → `src/game/release.ts`) and writes the same into `version.json`. `rules` is a hash of the simulation, content, net code and plans of the dioramas: releases that only change pictures or sound can still play together. At the door both sides compare; the older one is told to reload, the other one that the friend has to.
GitHub Pages lets browsers keep every file for ten minutes and removes the files of the old release at once. Therefore:
- whoever comes through a `?join=` link asks for `version.json` first (2.5 s at most) and, if the page is old, fetches it anew past the cache and reloads, keeping the address;
- the page looks for a new release at the start, every quarter of an hour and when the player comes back; in the menu it renews itself, during a run it waits;
- a cached `index.html` whose script is gone is repaired by a small inline script in the page itself, once a minute at most, so it cannot go round in circles;
- a piece of the game that has vanished (`vite:preloadError`) leads to the same.

### URL parameters
`?join=ABCDE` (UI). Development: `&net=local` only tabs of this browser, `&net=peer` only WebRTC, `&broker=localhost:9000` a broker on this machine (`node tools/peer-broker.mjs`; loopback addresses only).

## How it works
**Transports** (`transport*.ts`) move bytes on two lanes: `ctl` reliable and ordered, `fast` unordered without retransmission.
`auto` (default) opens a room on WebRTC and BroadcastChannel at once; joining tries other tabs for 350 ms, then the internet. WebRTC peers are introduced by the public PeerJS broker (`vitrine-room-<CODE>`); the fast lane is a pre-negotiated `RTCDataChannel` (`maxRetransmits: 0`) on the same connection. Losing the broker does not affect a running game; the host re-registers with back-off, and at once when the page wakes up or the network changes. A worker sends the broker's heartbeat, because timers of hidden pages sleep.
ICE servers: the PeerJS library's own default list, taken from its exported configuration at run time (STUN and the relays it ships for its users), plus two more public STUN servers. None are written down here, and nobody else's credentials are used. If no connection comes about, `diagnose.ts` looks at the kinds of candidates each side found and says whose network is in the way and what helps. `loop` is an in-memory network with latency, jitter and loss for tests.

**Host → guest, up to 30 snapshots/s** (`host.ts`, `codec.ts`, `schema.ts`). A frame is the quantised state after a tick. Each snapshot is a delta against the last frame that guest acknowledged, so loss never needs a resend. Without a usable baseline a full frame goes over `ctl`. Snapshots over about one datagram halve the rate.
- Positions are rounded to 1/256 unit (a fifth of a pixel at the usual distance), directions to 1/4096 turn. Coarser steps were visible as a tremble; finer ones cost almost nothing, because the predictors hit either way.
- Hot arrays (heroes, enemies, projectiles, pickups, soldiers, zones, towers) are bit-packed with predictors ("walked on as expected" = 1 bit). Entities carry their exact birth and death tick.
- **Everything else, and every key the layouts do not know, travels generically.** A new `GameState` field needs no work here. If it changes every tick on enemies or projectiles, add it to `schema.ts` to save bandwidth. Dev builds check decode(encode(state)) ≅ state every few seconds and warn `[net] codec does not carry …`.
- Events ride along with the tick they belong to. Cosmetic ones (hits, shots, coins…) are sent three times, all others until acknowledged. Each is delivered once, in order, when playback reaches its tick.

**Guest → host, 30/s** (`protocol.ts`): the last 15 inputs, all unacknowledged commands, the newest snapshot seen. The host uses exactly one input per tick from a small buffer. If it runs dry the hero stands for a tick; if a burst arrives the surplus is walked off at once. `dash`/`q`/`r` run in the tick of the input they were pressed with.

**Playback** (`timeline.ts`): about one snapshot interval + measured jitter + 10 ms behind, with the speed trimmed by at most 10 %. It rebuilds what a local sim would show: one `GameState`, stepped per tick, with `px/x` and `alpha`.

**Prediction** (`predict.ts`): the local hero runs the sim's own `stepHeroMotion`/`startDash` immediately. Each snapshot rewinds to the host's position and replays the unacknowledged inputs; the difference fades out over ~0.1 s. Own `dash`, `q` and `r` events are shown at once and the host's echo is swallowed. When `q`/`r` come without a point, the guest picks the aim by the sim's rule from what that player sees and sends it along, so the effect lands where it was shown. Flint's strike moves him, so it is predicted like a dash (`lunge` mirrors `doQ` in the sim). Own arrows and coins are shifted to the hero as drawn.

**Room** (`room-*.ts`): handshake with a protocol hash (layouts + dictionary + `PROTOCOL`), and a hash of the diorama's gameplay data at load time; either mismatch gives `'version'`. Bump `PROTOCOL` when behaviour changes but layouts do not. A lost guest's hero waits 4 s, then becomes `gone`; the place is kept for that tab for a minute, and after that until somebody new wants it. In the lobby, whoever has been silent for 8 s is shown as away and nobody waits for them; if they wake up after the start they come in as latecomers. Silence is counted in looks the host was awake for, so a host that stutters neither throws friends out nor keeps ghosts. Newcomers may join mid-run while there are fewer than four players. The host keeps simulating in a hidden tab through a worker timer. 
Pages freeze for seconds while they build a diorama or compile shaders, often just as someone joins through a link. Connection limits therefore use `patient()` (`clock.ts`): frozen time hardly counts, and nothing times out straight after a freeze. A line that breaks while a guest is loading is picked up again without loading twice; a player's "ready" survives it too.

**Trust:** the host validates every message (sizes, types, ranges, ownership of slots), rate-limits packets and commands, and expels senders of junk. Guests check the host's messages the same way. Names are cleaned (no control or bidi characters, no markup, 16 characters) and made unique. A guest cannot move faster than its hero's speed.

## Smooth pictures
A picture is on the screen for whole periods, but the times a browser hands out are rounded and arrive late. `FramePacer` (`src/game/pacer.ts`) turns them into whole periods; `glide()` (`clock.ts`) lets the sessions follow it and drift towards the real clock too slowly to be seen. The views draw `px + (x - px) * alpha`. `tests/net-smooth.test.ts` runs one game on three machines (alone, host, guest) at 60, 75, 120, 144 and 165 pictures a second, with late frames and a lossy line, and measures how much the motion from picture to picture differs from an even glide. In 97 of 100 pictures that is less than a sixth of a pixel for figures, pests and camera.

## Tests
- `npx vitest run tests/net` — codec, commands, sessions, rooms, runs that change hands, pacing and whole matches played by the sim's bots, in virtual time under 120 ms round trip ± 40 ms and 5 % loss. A new `Command` variant fails to compile in `tests/net-commands.test.ts` until it is listed there: check `cleanCommand` at the same time, or guests lose it silently. `NET_DEBUG=1` prints the measurements.
- `node tools/coop-test.mjs [local] [webrtc] [public]` — real pages, through the lab. `VITRINE_URL` points it at a built site (`VITE_LABS=1 npx vite build --outDir X`, `node tools/pages.mjs X`): safer than the dev server while others are editing.
- `node tools/coop-e2e.mjs [outDir] [--shots] [--only run|release]` — builds the game, serves it from `/diorama-game/` the way GitHub Pages does (`tools/pages.mjs`: caching, vanished files) and plays it through its menus in three browsers over WebRTC; then again with two different releases.
- What these cannot show: all pages sit on one machine, so ICE only ever uses local addresses. Connections between homes have to be tried by hand. Nor is a real background tab or a sleeping phone covered; the world keeps running in a hidden tab through a worker timer, checked with page timers held to 1 Hz.
- `/?shot=1&lab=net` — top-down map without 3D. `&host=1`, `&join=ABCDE`, `&bot=1`, `&auto=2`.
