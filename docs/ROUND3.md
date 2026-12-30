# Round 3 — brief for everybody

The player has played the live game up to the Mill and asks for this (their words, shortened):
1. "Some graphics trouble here and there. Perhaps a little SSAO is missing on the grass? Solve it in a way that does not cost performance."
2. "When I click around in the menus things take a while to load. Better that everything is loaded the first time one opens the page. Add a loading screen that shows progress."
3. "We have four variants of a ranger. Add two other kinds of character: **melee with a sword**, and **ranged with magic**."
4. "Take care of the balance so that it is **hard but fair**. One should not always succeed; one may have to unlock new towers and find better placements."
5. "The sound crackles a little at times, on two different PCs, one with a headset and one with speakers."
6. A second game made from the same parts: a **survivors-like** with one figure per weapon, heaps of upgrades, permanent and per-run buffs, co-op by invitation, hours of fun. That is `docs/SWARM.md`.

Read `docs/ARCHITECTURE.md` first (house rules, tools, git), then the parts of this page that concern you.

## House rules, once more
- One shared working tree, many people in it. Touch your own files; tiny additive changes elsewhere are fine, say so in your report. Never revert somebody else's work; if something outside your area is broken for more than a few minutes, tell `main`.
- `npx tsc --noEmit` is green before every commit. Commit early and often with `tools/commit.sh "<area>: message" <exact file paths>` (never folders). **Never push**, stash, reset, checkout, amend.
- Scratch files only in your own folder under the scratchpad given in your brief. No private data, no names of AI models in code, commits or docs. The repository is public.
- The machine has 4 cores and 15 GB for all of us. Pictures go through the tools (they queue by themselves). No loops of renders, no more than one heavy process at a time, no process over 2 GB. Keep every command under about a minute; put longer ones in the background with a timeout. Stop only processes you started.
- Do not start further agents. Do not use paid services. Nothing is downloaded into the game: every picture, sound and note is made by our own code.
- All words the player sees exist in **Norwegian (bokmål) and English**, both first class: dry, warm, short sentences, no exclamation marks, no emoji.
- **Look at your own pictures** with the Read tool and be your harshest critic. Quality over quantity, but finish.
- When done: report to `main` in at most 300 words: what is there, what was measured (numbers), what is NOT checked, what others need to know.

## A. Grounding: things must stand on the ground (agent `grounding`)
Seen by the lead in the Mill (`$S/r3/*.png`): wheat stands on soil that is as bright as the wheat, so the field has no depth and on *low* it looks like loose sticks on orange paper; poppies, daisies and cornflowers float; tufts have no dark foot; the edge of a field has no wall; posts, stones and scarecrows meet the ground without a contact shadow; hard-edged yellow-green patches in the meadow; a white swirl that hangs over the road; the green strip in the middle of the road reads as a snake; crows as black blots.
- **No screen-space pass.** The occlusion is made once, when the diorama is built, and costs at most one more texture read or nothing at all: (a) roots of blades, stalks and blossoms darken and go cooler/more saturated toward the ground, like a painter's second tone, (b) the painted ground map gets a baked contact layer: under dense plants, around trunks, bushes, stones, posts, buildings, foundations and along the foot of walls and steps, in *drawn* shapes (one clear tone with a soft inner edge), not a grey smear, (c) dense crops get a dark interior and a wall at their edge so that a field is a volume, also on low.
- It has to work for all kits (`src/kit/{grass,flora,trees,rocks,props,build}`) and thereby for all twelve dioramas and the new arenas. Frame cost must not rise (`tools/cost.mjs`, against a baseline you take first), load time not by more than 5 %.
- Then walk through **all twelve dioramas**, at the distance and angle of play, at low, medium and high, day, dusk and night, and fix what looks wrong: z-fighting, floating things, hard seams, popping, clipping through roads and foundations, unreadable spots, swirls that look like errors. Keep a list of what you found and fixed.

## B. First visit and menus (agent `frontdoor`)
- A **loading screen with real progress** that is there from the first paint (inline in `index.html`, before any script has arrived), in the look of the game, with what is being fetched in words. Behind it *everything the menus can show* is fetched and decoded, and everything a run needs is fetched (code of all dioramas, fonts, portraits, previews, painted pests, sounds as far as sensible), the first diorama is built and its shaders are compiled. After that no click in any menu may wait for the network, and none may block the page for more than ~50 ms.
- Measure first: what blocks today when one opens the cabinet, clicks through dioramas, opens hero select, workbench, drawer, badges, and goes back? (Suspect: choosing a diorama builds it live on the main thread behind the menu.) Say what each click cost before and after.
- Failure is handled: a file that does not come is retried with a pause (the live host answered 503 once), then the game opens anyway and fetches it when needed. Slow lines see progress, a second visit is quick (HTTP cache), the offline build works.
- The **front page becomes the door to two games**: *Vokt Lampen* / *Guard the Lamp* (tower defence) and *Nattsverm* / *Night Swarm* (docs/SWARM.md), each alone or with friends. The room (`lobby`) lets the host choose which of the two is played. The new figure picker shows the three kinds (bow, sword, magic).
- After a defeat the report says what went wrong and what could be tried, from `advise()` (rules agent): two or three short lines, never patronising.

## C. Saga and Rune (agents `figures` and `rules`)
| | Saga | Rune |
|---|---|---|
| Kind | melee, sword | ranged, magic |
| Object | porcelain doll, mended with gold (kintsugi): white porcelain armour with golden seams, long pale-blue ponytail, brass **letter opener** as a two-handed sword | folded **paper and ink**: pointed hat folded from an old map/letter, midnight-blue cloak with an inkwell at the belt, a staff that is a giant quill; glowing violet ink |
| Voice | "Has been broken before. Did not care for it." | "Writes down what is about to happen. It usually does." |
| Attack | sweeps an arc in front of her (~150°, ~3.4 u), everything in it is hit; a chain of three: left, right, and a heavy chop that staggers and pushes. Reaches moths when they are close: she jumps | drops of ink that find their own way, burst in a small circle, ignore armour and leave pests **inked**: when an inked pest falls, the ink splashes onto its neighbours |
| Standing still | not for her: her rhythm (third strike in a row) is the equivalent of steady aim | steady aim as for the bows |
| Q | **Gold Seam / Gullsøm**: darts through a line of pests; a golden seam stays in the air behind her and bursts a moment later | **Full Stop / Punktum**: a blot that draws everything around it to its middle for a while, and closes |
| R | **Shards / Skår**: she breaks into whirling porcelain that sweeps the road around her, then is put together again with a blow of gold | **The Last Chapter / Siste kapittel**: signs written into the sky come down one after another where pests stand thickest |
| From the start? | yes | yes |

Linnea, Saga and Rune are there from the start (one of each kind); Tinn, Flint and Nål are earned as before.
- `figures`: models, faces, portraits (`public/heroes/*.webp`, tools/hero-pics.mjs), animation (sword chain with weight and smear, staff work), weapon trails, ink, seams, shards, marks on pests, icons; also what the six figures need in Night Swarm (docs/SWARM.md: Flint throws matches, Nål throws needles on thread, Tinn has a musket; hurt, fall, get up). They must be as good as Linnea or better.
- `rules`: everything in `src/sim`, `src/content`: attacks, abilities, two new forms for each ability, charms that make sense for sword and magic (and none offered that do nothing), summaries, network prediction of Saga's dart, bot support, tests.

## D. Hard but fair (agent `rules`)
Targets for the guide bots (`tools/balance`), Proper, with what a player owns when they first get there:
- competent, first try: 50–65 % on every diorama from the Mill on (the cove a little kinder, ~75 %); with the tower that the *previous* diorama unlocked, well placed: +10–20 points; with perks of a player who has earned what is there to be earned: ~75–80 %.
- mediocre: 15–30 % on Proper, 60–75 % on Calm. Full invasion: competent with everything unlocked 25–35 %.
- **Placement matters**: the same towers on the worse half of the plots lose at least 25 points against the better half. **New towers matter**: from the third diorama on, a board without the towers unlocked so far should clearly struggle, because every diorama brings a problem that one of them answers (armour, flyers, burrowers, jams, rushes, sieges).
- Fair: no sudden death (the Lamp never falls from over 60 % to nothing within one wave without a boss in it), every threat is announced, a defeat leaves progress behind (some reward for a lost run that got far), and `advise(state, profile)` returns what broke through and which *available or soon unlocked* tower, plot or habit answers it.
- No figure and no tower more than ~12 points better or worse than the middle, no tower worth ignoring. The bow does not do half of all damage on the cove.
- All team sizes: two to four within ±10 points of one.

## E. Sound (agent `sound`)
- Find the **crackle**. Heard on two PCs, so it is ours. Go through all causes, measured, not guessed: clicks at starts, ends and loop points (samples that do not begin and end at zero, stolen voices without a fade, parameter jumps), clipping and inter-sample peaks before or in the limiter, compressor pumping, too many voices, sample-rate mismatch of the baked sounds (44.1/48/96 kHz contexts), DC offset, denormals, baking in the worker or decoding on the main thread that starves the audio thread, `latencyHint`, nodes that are never freed, suspended/resumed contexts, two sounds of the same kind on the same sample (phase build-up). Render long mixes offline with the real scheduling (`tools/audio-render.mjs`), look for discontinuities automatically, and keep that check as a tool/test so that it cannot come back.
- Sounds for Saga and Rune; music and sounds for Night Swarm (docs/SWARM.md "Sound").
