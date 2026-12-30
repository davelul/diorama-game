# NATTSVERM / NIGHT SWARM — design and working agreement

> *When the lamps are put out, somebody has to carry the light till morning.*
> *Når lampene slukkes, må noen bære lyset til det blir morgen.*

The second game in Vitrine. Same figures, same pests, same painted world, another recipe: a **survivors-like**. ("Nattsverm" is Norwegian for moth, and says "night" and "swarm".) `docs/ARCHITECTURE.md` and the house rules in `docs/ROUND3.md` apply here too.

## 1. The game in one breath
You walk a large open diorama at night with a small light on your back. Every pest in the house wants it. Your weapons work **by themselves**; you decide where to stand, what to pick up, and what to become. Felled pests leave **glimmers** (*glimt*); enough glimmers and you choose one of three cards. After fifteen minutes it is morning, if you are still there. Then you spend what you carried home, and the next night starts a little stronger and a lot more curious.

**Pillars**
1. **From a match to a lighthouse.** Minute one: one arrow at a time. Minute fourteen: the screen is yours. The curve of power is the game; every minute must feel different from the last.
2. **Choices, not numbers.** A card changes what you do. Two nights with the same figure should not look alike. Weapon + passive = evolution, relics bend rules, shrines tempt.
3. **Readable in a crowd.** 400 pests, and you always see yourself, the danger and the glimmers. Danger is red-orange and drawn on the ground; yours is light, gold, blue; glimmers sparkle. Never a white-out.
4. **Always one more night.** Every run ends with something new: an errand done, a card unlocked, a level of mastery, coins for the sewing box.
5. **Together.** Up to four by invitation. Shared climb, own cards, help each other up.

## 2. A night (15 minutes)
- Time drives everything (`content/nights.ts`): every half minute has a mix of pests, a head-count to keep up and a rate. Around **300 alive** in the later minutes alone, up to **450** in company; at the cap, new ones replace those far away.
- They come from **outside what the players see** (24–30 u), over the rim, or out of the ground (`FF.RISING`, dust, 0.6 s) when there is no room outside. Nobody is hit by something that was not visible first. Pests left far behind are moved ahead again.
- **Fine specimens** (elites) about once a minute from 1:30, with a chest. **Bosses** at 5:00 and 10:00, and the great one at 14:00: morning comes when it has fallen (and not before 15:00). Every heavy move is announced on the ground (`tell`, ≥ 0.7 s). Ordinary pests take turns: at most three such moves at one figure at a time (four from 12:00), at least 0.35 s apart, none while a boss or a stampede announces something (`AIMS`, `World.mayAim`). The first boss comes with helpers, calls more at half its health and then moves twice in a row; it leaves everybody one curiosity out of three. Between 5:32 and 6:25 there is always an errand (siege, hunt or thief).
- **Things happen** (`event`) every 70–100 s: *rush* (a stampede straight through), *ring* (a closing circle), *thief* (a golden earwig with a bag), *cloud* (moths), *eclipse* (only your own light), *hunt* (three fine specimens after you), *rain* (it rains glimmers), *siege* (hold a place), *calm* (half a minute of peace, the magpie comes).
- **Places** on the map: lamps to light (stand in the circle while they come; choose a **boon** for the rest of the night), a cursed lamp (fight for a **relic**), scales (give one thing for another), a fountain, the magpie's stall, and one secret per arena. Jars and lanterns to break.
- **Found things** (10–20 s): sugar (frenzy), mushroom (giant), ward (shield), bell (all freeze), firework, magnet, cloak, double glimmers; jam heals.
- **Dawn**: victory, a real sunrise over the arena, all pests pop. Then: go home, or **stay out** (endless, ever harder, own best list).
- Defeat: the light goes out. In company: whoever falls lies in a circle of light for 30 s and is helped up by a friend standing there for 3 s (faster together); out after that until the next boss falls. All down = over.

## 3. Figures: one per weapon
| Figure | Weapon | Great ability (charges by light; Space = dash, R = ability) | Trait¹ | Comes from |
|---|---|---|---|---|
| **Linnea** | Longbow | The Wild Hunt: spectral stags cross the screen | +1 % crit per level | start |
| **Saga** | Letter Opener (sword) | Shards: six seconds as whirling porcelain, cannot be hurt | +1 armour every 8 levels, more health | start |
| **Rune** | Quill (magic) | The Last Chapter: signs fall where they stand thickest | area grows with level | start |
| **Flint** | Matches | Bonfire: a ring of fire that stays | burning spreads | errand |
| **Nål** | Needle and Thread | Patchwork: heals and shields everybody | passives count for a little more | errand |
| **Tinn** | Musket | Hold the Line: four guards around him | amount +1 at levels 20 and 40, slower | errand |

¹ plus two traits per figure to earn by mastery (levels 5 and 12); one is worn at a time. Others may *find* a figure's weapon as a card once that figure has seen a morning.
Heroes **can be hurt here** (touch, spit, stings; short invulnerability after each hit). That is the difference to the other game, and the first hint says so.

## 4. Weapons (6 slots, levels 1–8, then an evolution with its passive at level ≥ 1)
| Weapon | What it does | Evolves with | into |
|---|---|---|---|
| Longbow / Langbue | quick arrows at the nearest | Spool | **Northern Bow / Nordlysbuen**: every arrow splits in three where it lands |
| Letter Opener / Brevåpneren | sweeps in front, then behind | Patch | **Golden Seam / Gullsømmen**: sweeps send golden waves, and mend |
| Quill / Fjærpennen | ink that finds its own way and bursts; marks | Magnifier | **The Last Word / Siste ord**: marked pests burst into the next one |
| Matches / Fyrstikker | lobbed bundles, fire on the ground | Candle | **Midsummer / Sankthans**: great fires that pull pests in |
| Needle & Thread / Nål og tråd | needle that leaps from pest to pest; the thread stays and cuts | Bellows | **The Loom / Veven**: threads stay between everything it touched |
| Musket / Musketten | a cone of shot, pushes | Whetstone | **The Salute / Salutten**: all round |
| Thimble Mortar / Fingerbølmorter | shells where they stand thickest | Magnifier | **Bead Hail / Perlehagl** |
| Snow Globe / Snøkula | cold around you, in beats | Clockwork | **Blizzard / Snøstormen**: freezes |
| Burning Glass / Brennglasset | a beam that sweeps | Mirror | **Sun Mirror / Solspeilet**: a line across everything |
| Leyden Jar / Leidnerflaska | lightning that jumps | Clover | **Thunderstorm / Tordenværet** |
| Lavender Censer / Lavendelkaret | smoke behind you, poison | Slippers | **Mothballs / Møllkulene** |
| Toy Box / Lekekista | tin soldiers that fight along | Spool | **The Nutcrackers / Nøtteknekkerne** |
| Music Box / Spilledåsa | rings of notes: push, stun | Candle | **Lullaby / Vuggesangen**: they fall asleep |
| Pins / Knappenålene | circle around you | Thimble | **The Hedgehog / Pinnsvinet**: shoot out and come back |
| Flatiron / Strykejernet | falls from above, heavy, stuns | Whetstone | **Washday / Vaskedagen**: it does not stop at one |
| Lantern / Lykta | burns whatever comes close | Honey | **Lighthouse / Fyrlykta**: a turning beam as well |
| Spinning Top / Snurrebassen | ricochets through the crowd | Bellows | **The Carousel / Karusellen** |
| Scissors / Saksa | flies out and comes back | Mirror | **The Tailor / Skredderen**: cuts down the weak at once |
| Marbles / Klinkekulene | roll, bounce off the edge of the picture | Horseshoe | **King's Marble / Kongekula** |
| Paper Planes / Papirflyene | seek out one after another | Primer | **Thousand Cranes / Tusen traner** |
| Cuckoo Clock / Gjøkuret | every so often it strikes, and everything in the picture feels it | Clockwork | **Midnight / Midnatt**: time stands still for the last stroke |
| Buttons / Knappene | throws your own coins: the richer, the harder | Ledger | **The Piggy Bank / Sparegrisen** |

Passives (6 slots, levels 1–5): Whetstone (might), Clockwork (haste), Magnifier (area), Spool (+1 amount at 2 and 5, smaller things between), Bellows (speed of flying things), Candle (lasting), Slippers (walking), Patch (health), Honey (mending), Thimble (armour), Horseshoe (magnet), Clover (luck), Ledger (gold), Primer (glimmers count for more), Mirror (crit), Moth-eaten Coat (more pests, more of everything). Every level does something one notices.
**Relics** (~30, from cursed lamps, bosses, chests; each once): rule-benders with a cost or a condition, e.g. a cracked bell (dashing rings it: everything around staggers), a borrowed watch (every 60 s all cooldowns are ready), a moth in a jar (one hit in seven is not felt, but light attracts more), an hourglass (levels heal; jam does not). **Boons** (~14): smaller, for the rest of the night.
Good numbers live in `content/*`; the words in both languages beside them.

## 5. The long game (hours)
- **The Sewing Box / Syskrinet**: ~16 permanent improvements, 3–10 steps each, prices that climb, always refundable for free. Plus a second drawer that opens after the third arena (reroll, banish, skip, start with a passive, a second chance …).
- **Errands / Gjøremål**: ~70, visible with their progress; they unlock weapons, passives, relics, figures, arenas, traits and gold. The first hour hands one out every run; the last ones take skill.
- **Mastery** per figure, 20 levels: small lasting gains, two traits, a golden portrait frame.
- **Six arenas**, each opened by the one before (or an errand). **Ten nights** per arena, each adds one twist and pays more (night 1 is for learning; 10 is for the proud). **Vows / Løfter**: optional handicaps that pay.
- **The night's errand (daily)**: same seed and rules for everybody that day. **Stay out**: endless. **The Album**: all weapons, evolutions, relics, pests, places, with the dark spots showing what is left to find.
- Economy target: a first sewing-box step after the first run, something new to buy or unlock after *every* run for ~25 runs, everything after ~60–80 hours.

## 6. Hard but fair
Targets for the guide bots and, more important, for people: first run of a newcomer: 4–8 minutes. Night 1 of the meadow is won after about 3–6 tries by growing the sewing box and learning. A good player with nothing unlocked wins night 1 about one time in three. Night 5 needs a real build, night 10 a very good one. Damage always has a visible source. No unavoidable hits.

## 7. Arenas (~110 × 110 u, one hand-made place each, not a tiled carpet)
| id | place | light and weather through the night | landmarks | its trick |
|---|---|---|---|---|
| `meadow` | **The Meadow / Enga**: Midsummer meadow by the sea | long blue dusk, moon, fireflies, pink sunrise | maypole with ribbons, hay racks, stone walls with gaps, red barn, brook with stepping stones, a rowing boat in the reeds | hay loads roll downhill |
| `pines` | **The Pines / Furuskogen** | mist between trunks, shafts of moonlight | small stave church, rune stones, charcoal kiln, giant fallen trunk, tarn | the church bell: its ring staggers all |
| `fells` | **The Fells / Vidda** | snow, northern lights | cairns, lavvo tents, frozen lake, ice cave mouth, reindeer fence | gusts of snow across the plain |
| `dunes` | **The Dunes / Sanddynene** | warm dusk, cold star-clear night | half-buried ruin, oasis pool, caravan with lanterns, giant bones | sandstorm walls that walk through |
| `cinders` | **The Cinders / Askeheia** | red glow from below, ash fall | broken forge, anvil hill, lava creeks with bridges, bellows geysers | geysers burst in a chain |
| `attic` | **The Attic / Loftet**: outside the cabinet at last | moonlight through a round window, dust in the beam | a carpet as a field, books as hills, toy train on its track, doll's house, wardrobe, an old gramophone | the train comes through |
Colliders are few and round, gaps ≥ 3 u, nothing concave; crowds flow around them. The edge is the cut edge of the diorama with something beautiful beyond it. The middle third is calm ground so that the crowd reads. It must be legible at the darkest hour (`day` 0.5) with 400 pests on it.

## 8. Look
Camera: like the tower game, a little higher and wider (`pitch` ~54–58°, dist ~46–50), follows softly, leans ahead, shows ~42 × 28 u. In company everybody has their own camera; arrows at the edge show friends and places.
Cel-shaded anime at its most energetic: smears, bold impact frames (small, never full-screen flashes), numbers in the house style, streaks of glimmers flying home. A level-up stops the world with a ring of light; a chest opening is a show of 2.5 s with 1, 3 or 5 prizes; an evolution gets a cut-in.
**Budget** (high, 1080p): ≤ 350 draw calls, ≤ 2.0 M triangles with 400 pests on screen; script ≤ 6 ms per frame on a normal laptop at the worst moment, rules included. Low: ≤ 180 calls, ≤ 0.7 M. Crowds share poses: a kind of pest is posed in ~12–16 variants per frame, and each individual only picks one (place, turn, size, flash, status are per individual). Nothing is allocated in the hot path.

## 9. Sound
New music: a night piece in layers that grows with the minutes and the crowd (dusk · deep night · frenzy), a boss layer, a dawn theme, a small tune for level-up, chest (1/3/5), evolution, defeat. Glimmers sound in rising steps that reset after a pause. With 400 pests at most ~24 voices; hits are merged, near things first, own weapons before the rest, music ducks a little. Every weapon has its own small sound; a crowd has a murmur that follows its size.

## 10. Technique
- **Contract**: `src/swarm/types.ts` (state, commands, events, sessions), `src/swarm/sim/api.ts` (weapons ⇄ world), `src/swarm/stages/types.ts`, `src/swarm/view/types.ts`, `src/swarm/content/profile.ts`. Extend additively; tell the readers.
- Rules: pure, deterministic, 30 Hz, `SwarmSim.step(inputs, commands) → events`; a spatial hash for crowds; one step ≤ 3 ms with 450 foes and six evolved weapons in four pairs of hands (node).
- `node tools/swarm-bot.mjs` (core): nights played by bots without pictures, for balance.
- In the browser without menus: `/?swarm=meadow&hero=saga&night=1&bot&t=600` (glue in `src/swarm/quickrun.ts`, lead) — `t` jumps ahead, `give=longbow:8,globe:4e,whetstone:3` hands things out, `fake` shows made-up crowds (`src/swarm/fake.ts`) without any rules, `foes=400`. Works with `tools/shot.mjs` (`--views "t=600;t=840&zoom=0.8"`).
- Network: the host runs the one true world. Guests predict their own figure and see the rest a moment late; crowds are sent sparingly. Target ≤ 45 kB/s per guest at 450 foes. Rooms, invitations, coming late, coming back and handing over the host work as in the tower game.
- Pause: alone everything can be paused; drafts stop the world for everybody, with a clock of 15 s in company; several levels at once are dealt one after another without the world starting in between.

## 11. Who owns what
| agent | files |
|---|---|
| `core` | `src/swarm/sim/**` except `arms/`, `src/swarm/content/**` except weapons/passives/relics/boons, `tools/swarm-bot*`, `tests/swarm-core*`, `tests/swarm-meta*` |
| `arms` | `src/swarm/sim/arms/**`, `src/swarm/content/{weapons,passives,relics,boons}.ts`, `tests/swarm-arms*` |
| `crowd` | `src/swarm/view/crowd/**` (foes in their hundreds), `figures.ts` (heroes in this game, with `figures`), `helpers.ts`, `camera.ts`, `view/index.ts` |
| `fx` | `src/swarm/view/fx/**`: shots, areas, drops, crates, shrines, impacts, numbers, level-up, chest, dawn |
| `hud` | `src/swarm/ui/**`: HUD, cards, chest, stall, pause, results, stage and figure choice, sewing box, errands, album; strings |
| `net` | `src/swarm/net/**`, changes in `src/net/**` for two kinds of game in one room |
| `arenaA/B/C` | `src/swarm/stages/{meadow,pines}`, `{fells,cinders}`, `{dunes,attic}` |
| `sound` | `src/audio/**` |
| `figures` | `src/view/figures/**`: weapons in hand, hurt, down, up, cheer |
| lead | `src/swarm/{types,run,quickrun,fake}.ts`, `src/game/game.ts`, this page |
