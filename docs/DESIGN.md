# VITRINE — design bible

> *The moths are in the cabinet again.*

## Pitch
An old conservator's display cabinet (a *vitrine*) holds twelve exquisite handmade dioramas. Each has a tiny **Lamp** burning
somewhere inside it. At night the household pests come: moths, carpet beetles, silverfish, dust bunnies, one very large mouse.
They want the light. You are a carved wooden archer the size of a thumb.

You **walk** the diorama as an active character, your **bow fires by itself** at whatever is in range, dead pests drop **coins**
(brass buttons), and you pour coins into **plots** to raise contraptions made from things found in a sewing box, a toy chest and a
physics cabinet. Up to four friends online, each on their own screen.

Reference feel: Thronefall (walk + fixed plots + pour coins), Vampire Survivors (auto-attack, draft-of-3 charms), Kingdom Rush
(path, personality of units, tier-4 branches). Reference look: high-end macro photography of museum-grade scale models.

## Pillars
1. **It is a real, tiny, precious object.** Macro lens, visible craft, cut edges showing strata, brass nameplate, wood plinth.
2. **Light is the main character.** The Lamp is what you defend. Each run sweeps through a day: morning → noon → golden hour → dusk → night →
   dawn at victory. God rays, volumetric fog, wet reflections, bloom on tiny windows.
3. **Your feet matter.** Positioning > menus. Standing still steadies aim (+fire rate); you carry the fight, towers hold the rest.
4. **Dry, warm wit.** Museum-label voice. Short sentences. Never jokey-jokey. Norwegian and English are both first-class.

## Core loop
- **Build phase** (calm, ~25 s, or call the wave early for bonus coins) → **Wave** → after every 3rd wave: **Charm draft** (1 of 3) → repeat.
- 12 waves per diorama (boss on the last; mini-boss around 6). About 12–15 minutes a run. Then **Endless** unlocks for that diorama.
- Plots are fixed, hand-placed foundations. Walk onto one → radial menu → choose → hold to pour coins. Co-op partners can all pour.
  Gold is shared by the team.
- Plot kinds: `std` (any tower), `path` (barricades only, on the road itself). Bonus `high` = +20 % range.
- Each diorama has one **mechanism** — a toy-like interactable or periodic event that bends the rules (tide surge, church bell, tram, sluice gate...).
- Lamp has health; leaked pests chew it. At zero the light goes out. Stars: 1 = win, 2 = lamp ≥ 60 %, 3 = lamp untouched.

## Heroes (all bows, all auto-fire)
| id | name | object | bow | Q | R |
|---|---|---|---|---|---|
| linnea | Linnea | carved birch archer, moss-green hood | longbow, balanced, crits | Arrow Rain | The Wild Hunt (spectral carved stag charges down the road) |
| tinn | Tinn | tin soldier, one leg slightly bent, red coat | heavy crossbow, slow, pierces a line | Punch Bolt (long pierce + knockback) | Hold the Line (summons 4 tin guards, armour for all) |
| flint | Flint | matchstick boy, red sulphur head | fire arrows, burn over time | Strike (dash that leaves a fire trail) | Bonfire (ring explosion) |
| naal | Nål | seamstress with thread-spool skirt | needle bow, thread bounces between targets | Stitch (binds up to 6 pests; shared damage, slowed) | Patchwork (heals & shields heroes and Lamp) |
All heroes: **dash** (short, i-frames), **steady aim** (still ≥ 0.4 s → +35 % fire rate).

## Towers (level 1–3, then branch a/b at level 4)
| id | en / no | role | 4a | 4b |
|---|---|---|---|---|
| watch | Watchtower / Utkikkstårn | cheap single target arrows | Marksman's Nest / Skarpskytterrede | Pincushion / Nålepute (fan of pins) |
| thimble | Thimble Mortar / Fingerbølmorter | arcing ground AoE, buttons & beads | Bead Hail / Perlehagl (cluster) | Flatiron / Strykejern (huge slow stun slam) |
| globe | Snow Globe / Snøkule | slow aura | Blizzard / Snøstorm (freeze pulses) | Frostglass / Frostglass (+damage taken) |
| lens | Burning Glass / Brennglass | beam that ramps up, stronger in daylight | Prism / Prisme (3 beams) | Sun Mirror / Solspeil (sweeping line) |
| leyden | Leyden Jar / Leidnerflaske | chain lightning | Storm Jar / Stormflaske (+jumps) | Static Field / Statisk felt (stuns) |
| lavender | Lavender Censer / Lavendelkar | poison smoke, ignores armour | Mothball / Møllkule (heavy, anti-air) | Drowsy Smoke / Døsig røyk (pests turn back) |
| toybox | Toy Box / Lekekiste | tin soldiers that block the road | Nutcracker / Nøtteknekker (one elite) | Drum Corps / Trommekorps (many, buff) |
| musicbox | Music Box / Spilledåse | support: nearby towers faster, heals heroes | Waltz / Vals | Lullaby / Vuggesang (puts pests to sleep) |
| moneybox | Money Box / Sparebøsse | income every wave | Interest / Renters rente | Magnet / Magnet (pulls coins, bounty aura) |
| pins | Pin Barricade / Knappenålsperre | path plots only; pests must chew through | Thorns / Torner | Flypaper / Fluepapir (sticky slow) |

## Pests
| id | en / no | behaviour |
|---|---|---|
| silverfish | Silverfish / Sølvkre | fast, weak, swarms |
| beetle | Carpet Beetle / Pelsbille | baseline |
| dustbunny → dustling | Dust Bunny / Hybelkanin → Lodott | splits in 3 |
| moth | Clothes Moth / Klesmøll | flies, ignores road & barricades |
| pillbug | Pillbug / Skrukketroll | armoured; curls and rolls fast |
| ant | Ant / Maur | long marching columns |
| earwig | Earwig / Saksedyr | hunts heroes |
| larva | Case-bearer / Møll-larve | woollen case is a shield; faster once bare |
| woodworm | Woodworm / Borebille | burrows (untargetable) then surfaces |
| weevil | Weevil / Snutebille | jams towers (disables them) |
| mold | Mould / Muggsopp | slow, heals pests nearby, spores on death |
| hornet | Hornet / Geitehams | flies, armoured, hunts heroes |
| stag | Stag Beetle / Eikehjort | elite tank, smashes barricades |
| spiderling | Spiderling / Edderkoppunge | tiny, spawned by spider |
| **spider** | House Spider / Husedderkopp | boss: webs towers, drops spiderlings |
| **centipede** | Centipede / Skolopender | boss: long body, gets faster as it is hurt |
| **mouse** | The Mouse / Musa | boss: enormous, eats barricades, steals coins |
| **hawkmoth** | Death's-Head Hawkmoth / Dødninghode | final boss: flies, dust storms, dims the lights |
Pests are beautiful specimens — iridescent chitin, clear wings, soft fur — not gore. Dying pests **pop into dust, lint and buttons**.

## The cabinet — 3 shelves × 4 dioramas
**Shelf I, Norden:** 1 `cove` Lighthouse Cove / Kystfyret · 2 `mill` The Mill / Kornmølla · 3 `stave` Stave Church Pines / Stavkirkeskogen · 4 `aurora` Aurora Fjord / Nordlysfjorden
**Shelf II, Far Away / Langt borte:** 5 `garden` Moon Garden / Månehagen · 6 `temple` Drowned Temple / Det druknede tempelet · 7 `oasis` The Oasis / Oasen · 8 `raincity` Rain City / Regnbyen
**Shelf III, Impossible Things / Umulige ting:** 9 `forge` The Forge / Smia · 10 `aquarium` The Aquarium / Akvariet · 11 `clouds` Cloud Isles / Skyøyene · 12 `workshop` The Workshop / Verkstedet

## Long game
- 3 difficulties per diorama (Calm / Proper / Infestation), stars for each → **Workbench** (permanent upgrades) and hero unlocks.
- **Endless** per diorama with local best; **Daily specimen**: a seeded diorama + 2 mutators.
- **Charms** (~36, 3 rarities): draft every 3 waves. Build-defining, stack, visible on the hero where possible.
- **Specimen drawer**: bestiary where each pest is pinned with a label once you've killed enough of them.
- **Photo mode**: free orbit, focus, aperture, time of day, hide UI. The dioramas deserve it.

## Art direction
- **Stylised, not cartoon-flat, not photoreal-asset-store.** Shapes are simplified and confidently chunky (bevels! nothing has razor edges), proportions slightly toy-like,
  but **materials and light are physically convincing**: PBR roughness variation, tiny scratches, painted-wood sheen, felt, brass, resin water, real moss.
- **Every surface tells you it is handmade**: brush strokes in paint, wood end-grain on the plinth, slightly irregular shingles and stones, no perfect repetition.
- Composition: tall things at the back (−Z) and sides, low in front (+Z). One **hero landmark** per diorama readable as a silhouette. 60-30-10 colour, one accent.
  Leave the road and plots visually calm and readable; put density around them.
- Every diorama has **life**: at least 5 small ambient animations (birds, smoke, laundry, fish, water wheel, bobbing boats, cat asleep on a roof).
- Night must be gorgeous *and* legible: warm window lights vs cool moonlight, never murky.
- UI: museum labels, brass, enamel, letterpress Clarendon (Besley) + Familjen Grotesk. No generic sci-fi/glass panels, no emoji.
