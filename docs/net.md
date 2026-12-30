# Online co-op

`src/net` lets 1–4 players share a run from a static site. The host runs the only real `Sim`; guests play back its world and predict their own heroes.
Public entry: `@/net` (nothing else should be imported from outside). Contracts implemented: `LobbyApi` (`src/ui/lobby-api.ts`), `Session` (`src/game/session.ts`).

## From lobby to running session (for the app)
The same code serves host and guest; the only difference is `launch.isHost`.

```ts
import { createLobby, netErrorText, type NetLaunch, type NetSession } from '@/net';

const lobby = createLobby();                       // hand this to the UI as its LobbyApi; one instance for the app's lifetime
const invite = new URLSearchParams(location.search).get('join');   // UI: prefill the code and call lobby.join(code, profile)

// host only: what setLevel() does not cover. Read at the moment start() is called.
lobby.runExtras = () => ({ seed: dailySeed, mutators: [...], unlockedTowers: [...] });   // everything optional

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
| next run | `lobby.setLevel(...)`, `lobby.start()` | `lobby.onLaunch` fires again |
| restart | `lobby.endRun(); lobby.start()` | `onRunOver`, then `onLaunch` |
| leave for good | `lobby.leave()`: the room closes for all | `lobby.leave()`: the others play on |
| connection trouble | `session.net.players[i].link` | `session.net.phase` is `'lagging'` or `'reconnecting'`; it heals by itself |
| the room is lost | – | `phase 'ended'` with `error`; `lobby.state.status 'error'` with the same code → `tr(netErrorText[error])` |

- `launch.localSlots` = hero slots on this machine (two with a couch partner). Address `setInput`/`send` by slot; other slots are ignored.
- **Couch + online:** `lobby.setCouch(profile | null)` before or after `create`/`join`.
- **Pause:** `session.paused = true` on the host stops the world for everyone (`net.hostPaused` on guests, text in `netStatusText.hostPaused`). On a guest it only makes their own hero stand still. `speed` and `cheat` commands work for the host only.
- `launch.late` is true when joining a run in progress: skip the "waiting for the others" screen.
- After a page reload, `lastRoom()` returns the code this tab was a guest in, for a "Back to ABCDE" button. Joining again returns the same hero.
- `update(dt)` ignores `dt` and reads the clock: guests rely on the host keeping real time. Do not freeze the host by not calling `update`; set `paused`.
- `createSession` can throw a `NetError` (`'version'`: the two machines run different builds). Show `tr(netErrorText[e.code])`, not a crash report.
- Disposing the host's live session without `endRun()` also sends the guests back to the lobby; nobody is left hanging.
- A `NetClientSession` never needs `sim`; treat `state` as read-only as everywhere else.

### Status for the HUD: `session.net` (`NetView`)
`phase` `'waiting' | 'ok' | 'lagging' | 'reconnecting' | 'ended'`, `error?`, `hostPaused`, `rtt` (ms), `players[]` `{ id, name, slots, color, ping, link: 'ok' | 'lagging' | 'loading' | 'away', isHost, isSelf }`, and
`on(cb)`: called on every change, with a notice `{ t: 'joined' | 'left' | 'back' | 'away', name }` when someone comes or goes. `netStatusText` has sentences in both languages.

### Lobby extras beyond `LobbyApi`
`state` is a fresh object after every change and additionally has `reconnecting`, `reachable` (host: false while the broker is away; the room works, but nobody new can find it), and per player `member`, `progress`, `away`.

### URL parameters
`?join=ABCDE` (UI). Development: `&net=local` only tabs of this browser, `&net=peer` only WebRTC, `&broker=localhost:9000` a broker on this machine (`node tools/peer-broker.mjs`; loopback addresses only).

## How it works
**Transports** (`transport*.ts`) move bytes on two lanes: `ctl` reliable and ordered, `fast` unordered without retransmission.
`auto` (default) opens a room on WebRTC and BroadcastChannel at once; joining tries other tabs for 350 ms, then the internet. WebRTC peers are introduced by the public PeerJS broker (`vitrine-room-<CODE>`); the fast lane is a pre-negotiated `RTCDataChannel` (`maxRetransmits: 0`) on the same connection. Losing the broker does not affect a running game; the host re-registers with back-off. `loop` is an in-memory network with latency, jitter and loss for tests.

**Host → guest, up to 30 snapshots/s** (`host.ts`, `codec.ts`, `schema.ts`). A frame is the quantised state after a tick. Each snapshot is a delta against the last frame that guest acknowledged, so loss never needs a resend. Without a usable baseline a full frame goes over `ctl`. Snapshots over about one datagram halve the rate.
- Hot arrays (heroes, enemies, projectiles, pickups, soldiers, zones, towers) are bit-packed with predictors ("walked on as expected" = 1 bit). Entities carry their exact birth and death tick.
- **Everything else, and every key the layouts do not know, travels generically.** A new `GameState` field needs no work here. If it changes every tick on enemies or projectiles, add it to `schema.ts` to save bandwidth. Dev builds check decode(encode(state)) ≅ state every few seconds and warn `[net] codec does not carry …`.
- Events ride along with the tick they belong to. Cosmetic ones (hits, shots, coins…) are sent three times, all others until acknowledged. Each is delivered once, in order, when playback reaches its tick.

**Guest → host, 30/s** (`protocol.ts`): the last 15 inputs, all unacknowledged commands, the newest snapshot seen. The host uses exactly one input per tick from a small buffer. If it runs dry the hero stands for a tick; if a burst arrives the surplus is walked off at once. `dash`/`q`/`r` run in the tick of the input they were pressed with.

**Playback** (`timeline.ts`): about one snapshot interval + measured jitter + 10 ms behind, with the speed trimmed by at most 10 %. It rebuilds what a local sim would show: one `GameState`, stepped per tick, with `px/x` and `alpha`.

**Prediction** (`predict.ts`): the local hero runs the sim's own `stepHeroMotion`/`startDash` immediately. Each snapshot rewinds to the host's position and replays the unacknowledged inputs; the difference fades out over ~0.1 s. Own `dash`, `q` and `r` events are shown at once and the host's echo is swallowed. When `q`/`r` come without a point, the guest picks the aim by the sim's rule from what that player sees and sends it along, so the effect lands where it was shown. Flint's strike moves him, so it is predicted like a dash (`lunge` mirrors `doQ` in the sim). Own arrows and coins are shifted to the hero as drawn.

**Room** (`room-*.ts`): handshake with a protocol hash (layouts + dictionary + `PROTOCOL`), and a hash of the diorama's gameplay data at load time; either mismatch gives `'version'`. Bump `PROTOCOL` when behaviour changes but layouts do not. A lost guest's hero waits 4 s, then becomes `gone`; the place is kept for that tab for the rest of the run. Newcomers may join mid-run while there are fewer than four heroes. The host keeps simulating in a hidden tab through a worker timer. There is no host migration: only the host has the sim's internals.
Pages freeze for seconds while they build a diorama or compile shaders, often just as someone joins through a link. Connection limits therefore use `patient()` (`clock.ts`): frozen time hardly counts, and nothing times out straight after a freeze. A line that breaks while a guest is loading is picked up again without loading twice; a player's "ready" survives it too.

**Trust:** the host validates every message (sizes, types, ranges, ownership of slots), rate-limits packets and commands, and expels senders of junk. Guests check the host's messages the same way. Names are cleaned (no control or bidi characters, no markup, 16 characters) and made unique. A guest cannot move faster than its hero's speed.

## Tests
- `npx vitest run tests/net` — codec, commands, sessions, rooms and whole matches played by the sim's bots, in virtual time under 120 ms round trip ± 40 ms and 5 % loss. A new `Command` variant fails to compile in `tests/net-commands.test.ts` until it is listed there: check `cleanCommand` at the same time, or guests lose it silently.
- `node tools/coop-test.mjs [local] [webrtc] [public]` — real pages, through the lab. `VITRINE_URL` points it at a built site.
- `node tools/coop-e2e.mjs [outDir] [--shots]` — the real game through its menus, three browsers over WebRTC.
- What these cannot show: all pages sit on one machine, so ICE only ever uses local addresses. Connections between homes rely on PeerJS' default STUN and TURN servers and have to be tried by hand. Nor is a real background tab covered; the world keeps running there through a worker timer, checked with page timers held to 1 Hz.
- `/?shot=1&lab=net` — top-down map without 3D. `&host=1`, `&join=ABCDE`, `&bot=1`, `&auto=2`.
