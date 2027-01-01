# WORLD: islands, the Hearth, menus, music

Design for round four, sections 1, 11 and 12 of `docs/ROUND4.md`. For those who build landscapes, menus, the loading page and the sound.

## 0. How to read this

- **u** = one unit of ground, "step / skritt" in player texts. Axes as in the code: +x right, −z away from the camera. Heights are world y.
- **Rules are untouched.** Nothing here changes `bounds`, `height()`, `paths`, `airPaths`, `plots`, `mechs` numbers, `def.lamp`, hp, damage or timing. The only thing that may enter the simulation is a handful of new **colliders** for solid new props, listed with place and radius in section 4. They were checked against roads, plots, gates, spawn and mechanisms, and with a flood fill from the spawn (no plot and no mechanism becomes unreachable). After adding them run `node tools/check-level.mjs <id>`: 0 errors, 0 warnings, as today.
- Names, subtitles, blurbs and mechanism texts live in each `def.ts`. `def|land|plan|helpers*.ts` are in the rules hash, so all builds in a room must match. That is fine, round four breaks the hash anyway.
- Player texts: EN and NO are both originals. Names in tables are final.
- **The bot** sees none of this. It reads the same numbers as today.
- **Co-op:** everything here is drawn from state the host already sends. No new fields on the wire, no new events.
- Already in the working tree when this was written, and taken as given:
  - `src/render/backdrop.ts` + `painted.ts`: painted sky and a sea of clouds (`Backdrop.level` −36, `.rise`, `.glow()`, `.setFootprint()`), cloud towers, drifting heads, a wreath round the tip of the root. The desk is gone.
  - `src/view/hearth/`: the star, the cradles, its fire (`Hearth`, `SPOTS`, `Crystals`, `crystalMaterial`, `GLYPHS`, `claw`, `slab`, `band`).
  - If `src/kit/island/` exists when you start, its header wins on signatures; this file wins on what each island shows.

---

## 1. Words

### 1.1 The world's own words

| id or idea | EN | NO | inflection and use |
|---|---|---|---|
| the game | Skyhearth | Skyhearth | never translated |
| lamp | the Hearth | Stjerneilden | name, capital letter, always definite. Generic: a Hearth / en stjerneild, Hearths / stjerneilder |
| hero, figure | Warden, the Wardens | vokter, vokteren, voktere, Vokterne | capital only for the group as a people |
| game one | Guard the Hearth | Vokt Stjerneilden | |
| game two | Night Horde | Nattehorden | |
| diorama, level | island | øy, øya, øyer, øyene | |
| cabinet | the map, the world map | kartet, verdenskartet | |
| shelf 1, 2, 3 | The Near Isles, The Far Isles, The High Isles | De nære øyene, De fjerne øyene, De høye øyene | islands 1–4, 5–8, 9–12 |
| pest | monster, monsters | monster, monsteret, monstre, monstrene | |
| fine specimen, elite | crowned | kronet | "Crowned {name}" / "Kronet {name}", see `monsters.md` |
| boss | boss | boss, bossen, bosser | |
| charm | blessing | velsignelse, velsignelsen, velsignelser | |
| ability form (old evolution charm) | form | form | |
| workbench | the Constellations | Stjernebildene | page and idea. One = constellation / stjernebilde |
| workbench tool | star | stjerne | a node is "a star in {figure}" |
| (new) | the Armoury | Våpenkammeret | same word as `heroes.md` |
| (new) | hand | hånd, hånda | "your hand of eight" / "åtte på hånda" |
| (new) | stardust | stjernestøv | no plural |
| coins, gold | coins | mynter | unchanged |
| specimen drawer | the Bestiary | Monsterboka | |
| to pin | to record | å skrive inn | "recorded" / "skrevet inn" |
| badge, distinction | feat, Feats | bragd, Bragder | |
| specimen of the day | Island of the day | Dagens øy | |
| mechanism, toy | wonder | underverk, underverket | the word in help and hints. On the spot the wonder's own name is used |
| gate | gate | port, porten, porter | |
| plot | site | tomt, tomta, tomter | EN changes from "plot" to "site" |
| contraption, tower | tower | tårn | |
| upgrade of the lamp | step | trinn | |
| tier 5 | Awakening, awakened | oppvåkning, våken | see `towers.md` |
| flyers | flying | flygende | not "flyvende" |
| locked | hidden in cloud | skjult i skyene | |
| sinking | the island sinks | øya synker | |
| difficulty calm, proper, infestation | Calm, Proper, Full Invasion | Rolig, Ordentlig, Full invasjon | |
| desk, sewing box, keepsake, curiosity, album, errands | owned by `horde.md` | owned by `horde.md` | no household words there either |
| difficulties, rules of the day, feats | owned by `growth.md` 11, 12 | | |

### 1.2 Old word → new word, for everybody

| never again | instead |
|---|---|
| museum, cabinet, display, exhibit, collection, visitor, conservator, curator / museum, skap, kabinett, utstilling, samling, besøkende, konservator | the world has islands, Wardens, monsters. There is no institution |
| diorama | island / øy |
| specimen / eksemplar | monster; as praise: crowned |
| pest, moth as a general word / skadedyr, møll | monster |
| Lamp, lantern (as the thing guarded) / Lampe | the Hearth / Stjerneilden |
| figure / figur | Warden / vokter |
| thimble, button, drawer, pin, needle, spool, matchbox, teacup, stamp / fingerbøl, knapp, skuff, nål, snelle, fyrstikkeske, tekopp, frimerke | the thing's new name. "Button" stays for a key on a pad or a button on the screen |
| shelf / hylle | The Near, Far, High Isles |
| dust cloth / støvtrekk | cloud / sky |
| dust (dirt), dusting / støv, tørke støv | only in "stardust / stjernestøv" |
| glass, label, plate, Fig. I, "1:87" / glass, etikett, skilt, Fig. I | nothing. Crystal, rune, name |
| charm, amulet / amulett | blessing / velsignelse |
| workbench, bench / arbeidsbenk | the Constellations / Stjernebildene |
| toy, mechanism / leke, mekanisme | wonder / underverk |
| Swarm / sverm | Horde / horde |
| attic / loft | The Night Palace / Nattslottet |

Ids, file names, CSS classes, event names and storage keys keep the old words.

**Test.** New `tests/words.test.ts`: walk every export of `src/ui/strings.ts`, `src/swarm/ui/strings.ts`, `src/door/words.ts`, all of `src/content/*.ts`, `src/swarm/content/*.ts`, every `def.ts` and both `hints`, find each `{en, no}` and fail on:
```
EN /\b(museum|cabinet|diorama|specimen|exhibit|moths?|pests?|lamp|thimble|figures?|drawer|shelf|shelves|dust cloth|curio|curator|conservator|workbench|charms?|plinth|Fig\.|swarm|attic)\b/i
NO /\b(museum|museet|skapet|kabinett|dioramae?t?|eksemplar|utstilling|møll|skadedyr|lampen?|figur(en|er|ene)?|fingerbøl|skuff(en|er)?|støvtrekk|hyll[ea]|konservator|arbeidsbenk|amulett|sverm|loftet)\b/i
any — (U+2014), and "!" outside the keys `cry`, `battle`
```
Allowed exceptions are listed in the test with a reason (`button` and `skapet`-like compounds are not in the list on purpose).

### 1.3 Interface strings (`src/ui/strings.ts`)

Keys not listed keep their text except for the word swaps in 1.1. Where `controls.md`, `growth.md`, `towers.md` or `monsters.md` gives a text for a key, theirs wins. All of `waves.*`, `hud.firstSeen`, `titles.*` and every word about air and ground (`S.air`) stand in `monsters.md` 9.4, 12 and 13; `S.plot.air ground noAir noGround` go.

| key | EN | NO |
|---|---|---|
| title | Skyhearth | Skyhearth |
| tagline (= `SAY.tagline`) | Keep the fire lit. The island hangs by it. | Hold ilden ved like. Øya henger i den. |
| hud.lamp, lampDir | The Hearth | Stjerneilden |
| hud.lampAttack | They have reached the Hearth | De er framme ved Stjerneilden |
| hud.lampLow | The Hearth is nearly out | Stjerneilden er nesten sloknet |
| hud.charms | Blessings | Velsignelser |
| hud.elite | Crowned | Kronet |
| plot.locked | In the Armoury after {n} islands | I Våpenkammeret etter {n} øyer |
| plot.lockedOne | In the Armoury after the first island | I Våpenkammeret etter den første øya |
| lamp.can | Can grow stronger. Stand at the Hearth. | Kan bli sterkere. Stå ved Stjerneilden. |
| lamp.step | The Hearth, step {n} of {m} | Stjerneilden, trinn {n} av {m} |
| lamp.done | The Hearth burns brighter | Stjerneilden brenner klarere |
| lamp.jaws | {name} is at the Hearth | {name} er ved Stjerneilden |
| lamp.rows.dazzle | Slows monsters | Bremser monstre |
| jam.dust, jammed.dust | Ash in the works · {tower} is choking on ash | Aske i maskineriet · {tower} er full av aske |
| draft.title | Choose a blessing | Velg en velsignelse |
| draft.sub, sub4 | One stays with you. The rest go back to the stars. | Én blir hos deg. Resten går tilbake til stjernene. |
| draft.unique | One per Warden | Én per vokter |
| menu.guard | Guard the Hearth | Vokt Stjerneilden |
| menu.swarm | Night Horde | Nattehorden |
| menu.bench | Constellations | Stjernebildene |
| menu.armoury (new) | The Armoury | Våpenkammeret |
| menu.drawer | Bestiary | Monsterboka |
| menu.badges | Feats | Bragder |
| menu.daily | Island of the day | Dagens øy |
| menu.weekly (new) | Island of the week | Ukas øy |
| cabinet.title | The islands | Øyene |
| cabinet.shelfN (1, 2, 3) | The Near Isles · The Far Isles · The High Isles | De nære øyene · De fjerne øyene · De høye øyene |
| cabinet.locked | Hidden in cloud | Skjult i skyene |
| cabinet.lockedHow | Save the island before it, and the clouds lift. | Redd øya foran, så letter skyene. |
| cabinet.waking (new) | The clouds are lifting | Skyene letter |
| cabinet.endlessLocked | Opens once this island is saved | Åpnes når øya er reddet |
| cabinet.hero, changeHero | Warden · Change Warden | Vokter · Bytt vokter |
| cabinet.hand (new), changeHand | Your hand · Change your hand | Hånda di · Bytt hånd |
| cabinet.choose | Choose this island | Velg denne øya |
| hero.title | The Wardens | Vokterne |
| hero.unlock | Joins at {n} stars | Blir med ved {n} stjerner |
| lobby.figure | Your Warden | Vokteren din |
| lobby.level | Island | Øy |
| lobby.hostPicks | The host chooses the island | Verten velger øya |
| lobby.offlineSub | Playing with friends needs the version on the web, because the machines have to find each other. Open the game on its own page, and this button makes a room. | For å spille med venner trenger du utgaven på nett, for maskinene må finne hverandre. Åpne spillet på sin egen side, så lager denne knappen et rom. |
| bench.title | The Constellations | Stjernebildene |
| bench.tidied | The sky has been redrawn. Your stars are yours to place again. | Himmelen er tegnet på nytt. Stjernene er dine, og du kan plassere dem igjen. |
| bench.hero, groups.lamp, groups.charms | For your Warden · The Hearth · Blessings | For vokteren din · Stjerneilden · Velsignelser |
| drawer.title | Bestiary | Monsterboka |
| drawer.sub | A monster is written in once you have met enough of it. | Et monster skrives inn når du har møtt det mange nok ganger. |
| drawer.pinned | {n} of {m} written in | {n} av {m} skrevet inn |
| drawer.unseenSub | The page is ready. | Siden er klar. |
| drawer.toPin | {n} more, and it goes in the book | {n} til, så skrives det inn |
| badges.sub | For things that were said to be impossible, or at least unwise. | For ting som skulle være umulige, eller i hvert fall uklokt. |
| settings.uiScale | Size of text and signs | Størrelse på tekst og tegn |
| settings.calmSub | No swaying, no camera shake. | Ingen gynging, ingen risting. |
| settings.wipeSub | Removes all stars, stardust, towers and pages. Settings stay. | Fjerner alle stjerner, alt stjernestøv, tårn og sider. Innstillingene blir. |
| pause.quit, result.cabinet | To the map | Til kartet |
| pause.noCharms | Nothing yet. The first blessing comes after wave one. | Ingenting ennå. Den første velsignelsen kommer etter første bølge. |
| pause.abilities | Your Warden | Vokteren din |
| result.victory | The island is saved | Øya er reddet |
| result.defeat | The island sank | Øya sank |
| result.defeatSub | Wave {n} of {m}. It will rise again. They always do. | Bølge {n} av {m}. Den stiger igjen. Det gjør de alltid. |
| result.starThree | The third star needs a full Hearth at the end: {n} of {m} this time. | Tredje stjerne krever full Stjerneild til slutt: {n} av {m} denne gangen. |
| result.starTwo | Two stars need {k} of {m} in the Hearth at the end: {n} this time. | To stjerner krever {k} av {m} i Stjerneilden til slutt: {n} denne gangen. |
| result.kills | Monsters | Monstre |
| result.next | Next island | Neste øy |
| result.unlocked | New | Nytt |
| result.newLevel | The clouds have lifted from {name} | Skyene har lettet fra {name} |
| result.newHero | {name} joins you | {name} blir med deg |
| result.newPin | {name} is in the book | {name} står i boka |
| how.steps.0 | **Guard the Hearth** · The monsters follow the road toward the fire. Each one that arrives takes a bite. If the Hearth goes out, the island sinks. Stand beside it with coins, and it grows stronger. | **Vokt Stjerneilden** · Monstrene følger veien mot ilden. Hvert av dem som kommer fram, tar en bit. Slokner Stjerneilden, synker øya. Stå ved den med mynter, så blir den sterkere. |
| how.steps.2.d | Monsters drop coins. Walk to a round site, choose a tower, and hold to pour. Coins are shared by everyone. | Monstre slipper mynter. Gå til en rund tomt, velg et tårn og hold inne for å betale. Alle deler mynter. |
| how.steps.4.t | Take a blessing | Ta imot en velsignelse |
| how.steps.5 | **Use the wonder** · Every island has one: a tide, a bell, a tram with teeth. It does most good when the road is full. | **Bruk underverket** · Hver øy har ett: en flo, en klokke, en trikk med tenner. Det gjør mest nytte når veien er full. |
| hints.lamp | This is the Hearth. If it goes out, the island sinks. | Dette er Stjerneilden. Slokner den, synker øya. |
| hints.lampup | The Hearth can grow stronger too. Stand beside it. | Stjerneilden kan også bli sterkere. Stå ved siden av den. |
| photo.frame | Name on the picture | Navn på bildet |
| load.first | Above the clouds | Over skyene |
| load.steps 0, 4 | Mixing the sky · Lighting the Hearth | Blander himmelen · Tenner Stjerneilden |
| load.nightSteps 3 | Letting the monsters in, one by one | Slipper inn monstrene, ett for ett |
| fail.webglSub | The sky needs WebGL 2, and your browser does not offer it. Update the browser, or turn on hardware acceleration in its settings. | Himmelen trenger WebGL 2, og det har ikke nettleseren din. Oppdater nettleseren, eller slå på maskinvareakselerasjon i innstillingene. |
| fail.crashSub | Something came loose. What you have saved is safe. | Noe løsnet. Det du har lagret, er trygt. |
| fail.context | The graphics card dropped the sky. Load again to pick it up. | Skjermkortet mistet himmelen. Last inn på nytt for å løfte den igjen. |

`how.steps.1` is written by `controls.md`.

### 1.4 Difficulties, rules of the day, feats

Names and texts: `growth.md` 11 and 12. This file has none.

---
## 2. The Hearth

Rules are today's Lamp to the last digit (`src/content/lamp.ts`, `src/sim/lamp.ts`). The model exists: `src/view/hearth`. This section fixes where it stands, its names, what each state looks and sounds like, and the two endings.

### 2.1 The body

A four-pointed star of cut crystal, 3.4 u tall and 2.2 u wide at size 1, with a white-hot core, hovering over a cradle. Five loose shards circle it; four small lights stand over the claws. One draw call for star and signs, one for the cradle (plus its shadow), one for the fire, about 6 k triangles. It carries the one light of the island's Hearth: **the old lamp light in each level is removed**, so the count of real lights stays the same.

Cradles: `altar` (stands on ground, r 2.34 × size), `crown` (sits on a tower, r 1.8), `crescent` (hangs on a wall, r 2.05), `none`.

### 2.2 Where it stands

`def.lamp` does not move: rules, bot and flyers' height use it. `SPOTS` moves only the picture. Three rows are **changed from the list in the code**, because the altar would stand in the road where the monsters stop (distance from the Hearth to where they stop: stave 1.2 u, aquarium 1.2 u, temple 2.6 u with a foot of 2.3 u).

| island | cradle | size | lift | out | what the island adds round it (in that level's `art.ts`) |
|---|---|---|---|---|---|
| cove | crown | .95 | .5 | 0 | lantern room opened: glass and roof gone, four gold ribs bend outward and stop at heart height. Lighthouse stays red and white |
| mill | altar | .62 | .7 | 1.6 | altar stands in the yard; two sheaves of wheat tied to its back claws |
| stave | **crescent** | **.60** | **1.4** | **.6** | **changed.** Hangs in the porch gable between the two dragon heads, where the cross was. Build it with `at: [0.08, 5.9, −6.74], turn: −0.42` (= `churchPt(0, 6.42)`), since `out` alone misses the middle of the turned gable. The dragons look at it. Doorway under it stays dark |
| aurora | crescent | .80 | .9 | 0 | held in the jaws of the dragon figurehead at the bow |
| garden | crescent | .85 | 0 | 1.1 | the round window of the tea house behind it, paper lit warm |
| temple | altar | **.85** | .9 | **−.6** | **changed.** Two stone hands 2.6 u high rise behind it, palms up, fingers of jade |
| oasis | crown | .90 | .3 | 0 | white dome gone; four curved horns of sandstone in gold at the corners of the star tower |
| raincity | crown | 1.10 | 4.2 | −1.6 | over the clock, twelve floating marks of light in a ring r 2.6 turn with the real minutes of the wave |
| forge | none | .80 | 0 | .5 | burns in the open jaws of the stone dragon that is the furnace |
| aquarium | altar | .80 | .3 | **−1.4** | **changed.** In a niche of the palace front, upper half of a pearl shell 5 u wide behind it as a fan |
| clouds | crown | 1.00 | .6 | 0 | observatory dome opened like a flower of six gold petals |
| workshop | altar | 1.25 | 0 | 0 | three broken gold rings of an armillary sphere lean round it, the great crane's arm above |

Arenas have no Hearth. Their "lamps" (shrines of kind `lamp`) become **star shrines**: `slab` r .9, one claw 1.5 high, a `Crystals.gem` .5 tall. Names in `horde.md`.

Keep a ball of 1.5 × size round the heart free of walls (2.9 × size from step 3). Nothing stands in front of it as seen from yaw 0, pitch 48.

### 2.3 Health: what you see

Colour comes from `tintOf(hp)` and runs one way round the circle of hues. Every step also changes **shape**, so that nobody needs the colours.

| health | colour | shape and movement | sound |
|---|---|---|---|
| 1 – .7 | blue-white `#2fa4ff`, tips `#1f54ea`, light `#8fd4ff` | five shards, four claw lights, slow deep pulse (.55 Hz) | a quiet glass tone, only within 9 u |
| .7 – .45 | violet `#8a78ff`, light `#a394ff` | shards go out one by one below .78 .61 .44 .27 .10 | tone falls a third |
| .45 – .22 | rose `#f4508e`, light `#ff6f9c` | two claw lights out, pulse 1 Hz | tone with a slow beat |
| ≤ .30 | ember `#f2302e`, light `#ff5a30` | sinks .28 u toward the cradle, flickers, pulse 1.6–2 Hz | `heartbeat` below .35 as today |
| 0 | dead coal `#2c2d4c` | falls into the cradle, no light | see 2.6 |

- **Hit** (`lamp{dmg}`): white flash .38 s, squash, 6 chips of crystal (`vfx` shard, pool as today), ring of light r 1.4 on the ground. Never more than one hit flash per .25 s. Sound `lamp_hit`: glass struck with something soft, 740 Hz + 1108 Hz, .18 s, rate 1 → .7 as health falls. Same limiter as today.
- **Boss bite** (`jaws`): in the 2.4 s of warning the star leans 14° away from the boss and its light flattens; on the bite all four claw lights drop for .4 s.
- **Ember** (`EMBER`, from .6 health): what can be fetched back is a spark that lies in the cradle and glows through the signs. It flies up when it is given.
- **Carried oil** becomes **a coal of light / en glo**: a gem .3 u in the hands, `#ffd45a`. Texts: "A coal for the Hearth" / "En glo til Stjerneilden"; done: "The Hearth took it" / "Stjerneilden tok imot".
- HUD: `.lampbox .lart` shows the star in its cradle (SVG: logo star and a three-stroke bowl), `--hp` drives its colours with the same five keys; `low` ≤ .3 tilts it 14° and removes two points; `.lpips` are three small rings.

### 2.4 The three steps

Names, texts, prices and effects: `growth.md` 4 (**Clear Light / Klart lys**, **Ring of Light / Lysring**, **Twin Star / Tvillingstjerne**). What each adds to the model:

| step | added |
|---|---|
| 1 | `r1`: a gold hoop aslant round the star, four small shards |
| 2 | `r2`: sixteen gold blades lying flat round it |
| 3 | `r3`: a small halo above with a second star in it, three big crystals |

- Improving (`lampup`): ring unfolds in .7 s with overshoot, a pillar of light 1.2 s, the light's edge on the ground runs out to the new `r` in .5 s. Sound `lamp_up`: three harp notes up (1, 5, 8 of the scene's key) and one bell.
- **Flare** (`flare`): the twin dives into the star in .35 s, white ring out to 14 u in .5 s, and the halo stays **empty** for the rest of the run. Banner: "The twin star lit it again." / "Tvillingstjernen tente den igjen." Sound `lamp_flare`: breath in .3 s, then a struck bell on the scene's first note.

### 2.5 The island is saved

Triggered by `phase: 'victory'`, view only. Total 5.5 s before the report (`END_SHOW.victory`, today 4). Any key, click or tap after 1.5 s skips to the report.

| t (s) | what |
|---|---|
| 0 | camera glides to the Hearth as today (`finale`). `Hearth.triumph()` |
| .4 – 2.8 | **light runs out through the ground**: along every road from the Hearth toward the gates, and along ten side veins to the rim |
| .8 – 2.6 | each gate it reaches closes: its eyes go out, a seal of light (`GLYPHS[0]`) burns on it. Towers it passes flash once |
| 2.4 | camera lifts: distance × 1.0 → 1.55, pitch −18°, so the rim and the root come into view |
| 2.6 – 3.6 | the light reaches the rim and falls down the root: `island.blaze(k)` 0 → 1 in .5 s, back to .3 at the end |
| 3.2 – 5.5 | a pillar from the Hearth into the sky; the stars it meets wake in a ring. Two or three far islands answer with a blink |
| | the sky turns toward dawn over 3.4 s as today |

`src/view/hearth/veins.ts`: one mesh, built at load. Ribbons .55 wide (roads) and .3 (side veins: start at 10 points spread over the roads, straight to the nearest rim with two bends, never across deep water, lifted .05), attribute `aS` = metres from the Hearth, uniform `uFront`. Additive, no depth write, polygon offset, in the scene with `visible = false` and drawn once in `warm()`. 1 draw call, ≤ 6 k triangles. Front speed = longest vein / 2.4 s.

Sound: `victory` music as today; under it `hearth_run`: rising glass glissando 2.4 s, pan following the front. Banner "The island is saved" / "Øya er reddet".

### 2.6 The island sinks

Triggered by `phase: 'defeat'`. 6.0 s before the report (today 3). Skip after 1.5 s as above.

| t (s) | what |
|---|---|
| 0 | the star falls into the cradle and goes dark; all sound but wind is ducked 12 dB in .2 s |
| .3 | a dull blow under the ground. Shake .25 u, .6 s |
| .4 – 6.0 | the clouds rise: `engine.backdrop.rise` from 0 to `−level + 3` with ease-in-out. They reach the lowest shore at about 3.0 s and the roads at about 4.2 s |
| .6 – 6.0 | camera pulls back: distance × 1.0 → 1.45, pitch −14°, roll 1.5° and back |
| 1.0 | lights in windows and towers go out from the Hearth outward, 14 u/s |
| 2.5 – 4.5 | monsters still alive stop and look up; flyers leave. Wardens stand where they are, in their `defeat` pose |
| 4.6 – 6.0 | screen fades to the lit cloud colour 70 %, then the report |

Sound: `hearth_out` (one long glass tone sinking an octave over 1.6 s), `sink` (38 Hz groan with stones, 4 s), wind up 6 dB. Banner "The island sank" / "Øya sank".

`Play again` lets `rise` run back to 0 in .8 s under the change of screen.

**Calm mode / fewer flashes:** no shake, no roll; the flash on hit is a soft rise (.15 s) to 40 %; clouds still rise, since that is the story. **Low quality:** same scenes; side veins left out.

**Co-op:** each machine plays both scenes from its own `phase` event. Someone who joins after the end sees the report at once. A new host changes nothing.

---

## 3. The island kit

### 3.1 The picture we want

Seen from the side: a landscape on top, a broken wreath of stones along the edge, the cut wall with the island's own layers, then columns of rock in rows that gather into three uneven points with a great crystal under each. Glowing crystals in the cracks. Water that reaches the edge falls and turns to mist. A few islets beside it. Under it all the sea of clouds, and far out the other islands.

### 3.2 `src/kit/island/`: as built, and what is missing

Built and in use on cove: `buildIsland(engine, def, o)`; `buildPlinth(engine, def, { …, island: { … } })` calls it with the same signature and return as always, so every level already has an island with defaults that follow from its `strata`. Rock, green, crystal, falls and air are one mesh each: **five draw calls for the whole thing**, islets and far ones included. Parts for everybody: `Rocks`, `Crystals`, `Paint`, `Spill`, `Air`.

Options that exist: `look` (`loam slate sand snow basalt jungle` or your own six colours), `crystal` (`aether dusk ember verdant frost` or false), `turf [shade, sun] | false`, `bloom`, `depth` (27), `falls {x, z, width, flow, speed, bottomY}[] | 'auto' | false` (any number, one mesh), `water` (the simulated water that feeds them; build it with `side: false`), `tones`, `islets {x, y, z, r, depth, tree, crystal, lantern, tower, roof, fall, bob, chain}[]`, `far` (6), `base`.

**To be added** (small, all optional, old calls unchanged):

```ts
// crystal.ts
CRYSTAL_HUES.rose   = { deep: '#a02a6a', body: '#f47ab4', tip: '#ffe6f2', glow: '#ff8ac0' };
CRYSTAL_HUES.gold   = { deep: '#b05a10', body: '#ffb92e', tip: '#fff6c8', glow: '#ffcf5a' };
// rock.ts
ROCK_LOOKS.coral  = { top: '#ffd2bc', mid: '#d88a98', low: '#5c5aa6', band: '#b86a84', moss: '#e8788a', moss2: '#ffb39a' };
ROCK_LOOKS.marble = { top: '#eeeaf6', mid: '#a49cc8', low: '#4c4690', band: '#8a80b4', moss: '#b8a05a', moss2: '#ffe08a' };
// IslandOpts
also?: Islet[];                                                     // added to the default set (or to `islets`)
stand?: { x: number; z: number; r: number; h: number; n?: number }[]; // crystals ON the land: same mesh, same hue
far?: number | { id: LevelId; lit: boolean }[];                       // see 3.3
// Islet
pours?: { to: [number, number, number]; width: number };             // a spring: its water lands there, one more sheet in Spill
// Island
blaze(k: number): void;                                              // 0..1 over normal: crystals, halos and motes; uniform uBlaze, added to the glow term
```

- `stand`: `cluster({ at: [x, land.height(x,z) − .25, z], dir: [0,1,0], r: .22·r, len: h, n: n ?? 6, spread: .5 })` and a halo of size h. This is how every "crystals" row in section 4 is made.
- `pours`: lip at the islet's edge nearest `to`, parabola as in `Spill`, foot at `to` with `.mist` of .6. It replaces the cut edge where a brook used to come out of the table.
- Lava and starlight are falls with other `tones` and `flow` .5, `speed` .4: lava `['#fff0a8', '#ff8a2c', '#c8301c']`, starlight `['#fffef0', '#ffe28a', '#e8a8ff']`.
- At night the crystals light the clouds: `engine.backdrop.glow(0, −16, 0, 46, CRYSTAL_HUES[hue].glow, k)`, k in 4.1.
- `LevelArt.island?: Pick<Island, 'blaze'>`: new optional field, so that the victory scene can reach it.
- Rings of seas that were cut like glass (cove, mill, stave, aurora, temple, oasis, raincity, garden, forge): `side: false` on the water, `falls` where 4.1 says.
- On arenas the wall and the group `embeds` are left out while the camera cannot see past the edge (`swarm/stages/kit/cull.ts`), as today.

### 3.3 Sea, sky, far islands, passers-by

`Backdrop` is as built. What each level sets in `build()`:

| | `backdrop.level` | why |
|---|---|---|
| all not named below | −36 | default |
| aurora | −28 | ice fog lies close |
| raincity | −17 | the lower town hangs *in* the cloud; the root disappears into it |
| clouds | −13 | the isles lie half in it. They keep their own rock (`isles.ts`) and take crystals and far islands from the kit. `levels/clouds/sea.ts` (214 k triangles on high) and `base.ts` are removed; lightning in the sea during `storm` uses `backdrop.glow(x, −10, z, 40, '#dfe8ff', k)`, k 2.4 → 0 in .35 s |

`dispose()` of a level sets `level = −36`, `rise = 0`, and the default glow. One addition: a flag to let the glow work by day (`glow(…, k, day = true)`), for the lightning. If the isles look poorer from the play camera without `sea.ts`, keep it, cut its clouds to 130 / 90 / 60 and keep `level` −36.

**Far islands.** Today six unnamed ones with a tower each. They become your neighbours: `far: [{ id, lit }]`, filled by the caller (`gameview`, `showcase`) with the six islands nearest to this one in map order, skipping the one you are on and those not opened yet. Each keeps its place and size from the list in `index.ts` and gets a landmark made of `Paint` parts:

| id | landmark on its far islet |
|---|---|
| cove | tower 1.3 r, white with two red bands |
| mill | low tower, four sails (thin `SOLID` boxes) |
| stave | three roofs over each other, dark |
| aurora | snow turf, mast and yard |
| garden | pink tree, one red gate |
| temple | three steps, lianas |
| oasis | sand turf, two palms, minaret |
| raincity | four towers close together, lit windows |
| forge | black cone, ember halo on top |
| aquarium | half a bubble: halo `#4fd8f0`, size 1.4 r |
| clouds | three small islets in place of one |
| workshop | white tower 1.6 r, gold ring |

`lit` = you have saved it, at any difficulty: a star over it (`Air.light`, `#a8e6ff`, size .8 r) that can be seen by day and shines at night. Unsaved ones stay dark. It is read from your own profile, so two friends may see different skies; nothing is sent. In the victory scene one to three of them blink.

**Something passes by.** One slow traveller per island (4.1), one mesh, ≤ 900 triangles, one draw call, on a closed path outside the rim: at least 6 u out, y −6…−16, mostly behind (z −34…−50) or at the sides, one round in 90–150 s. It is never lit rose from below, throws no shadow on the land and never crosses it. **What flies over an island is either a monster or yours.** For the same reason no ambient animal larger than .6 u flies above roads or sites; the birds of today stay. File: `src/kit/island/passer.ts`, `new Passer(engine, kind)`, kinds `whale geese ravens narwhal paperdragon drakes carpets tram firedrake reefwhale cloudwhale fallingstars`.

### 3.4 Cameras

| view | what changes |
|---|---|
| play | nothing (`controls.md` §14). Front root shows 2.5–4 u under the near rim, the falls start to fall, the cloud sea fills the rest |
| intro glide, 4.2 s | starts lower and farther: from `dist × 1.9`, pitch 16°, 12° to the left, looking at y −6, so that the root, the falls and two far islands are seen once per run. Skips on any key |
| `beauty[0]` (title, map) | each level moves it out: same direction, distance × 1.35, look.y −3, pos.y at most 9 over the rim. The root must take a quarter of the picture's height |
| `beauty[1..]` (photo, preview) | free, but at least one with the horizon at 45–60 % height |
| photo | may go down to y −22 and look up at the root |
| victory, defeat | 2.5, 2.6 |

### 3.5 What is in each corner (play camera, zoom 1, hero in the middle of the island)

The horizon is **never** in the picture during play (top edge looks 33° down, stave 20°). What one sees:

| place on screen | what is there |
|---|---|
| top edge | back rim of the island, behind it 20–30 u of cloud sea, one spring islet or a passer. Nothing important: the HUD's wave card lies here |
| left and right edge | rim 30 u from the middle, turf, one crystal cluster, one islet half in the picture at z −10…5 |
| bottom left, bottom right | front rim, falls going over, cloud sea in shade. The buttons and the Warden's plate lie here: keep it calm, no crystals brighter than `k .6` within 4 u of the front corners |
| bottom edge | 2.5–4 u of the cut with its layers and hanging grass |
| middle | roads, sites. No new thing taller than 3 u in front of z 8 |
| zoomed out (1.45), walking to the back | sea to z −74, two islets, the passer, the feet of the nearest cloud towers |
| zoomed in (.55) | only the land |

### 3.6 Budget and quality levels

Measured on cove, high, with sky, sea and the whole island kit in place: 143 draw calls, 1.19 M triangles, 66 programs (before, with the plinth: 139 calls, 1.03 M). Limits stay 180 / 260 / 350 calls and .6 / 1.2 / 2.0 M triangles (low / medium / high), 90 programs.

| part | calls | triangles high / medium / low | new programs |
|---|---|---|---|
| sky, sea, cloud heads | 3 | as built | 0 |
| island kit with islets and far ones | 5 | as built; medium must stay under 110 k, low under 50 k | 0 |
| passer | 1 / 1 / 0 | .9 k | 0 (vertex colours, `hang` material) |
| new things on the land, per island | ≤ 6 | ≤ 60 k / 40 k / 20 k | 0 |
| Hearth | 3 + 1 shadow | 6 k | 0 after loading |
| veins of light (victory) | 1, hidden until then | ≤ 6 k | 1 |

Kit, passer and far islands cast no shadow. Everything must be in the scene before the loading page closes, or in `warm()`: no shader compiles in play. Real lights: none added.
Low quality: no passer, half the islets, three far islands, no side veins. Medium: as high with fewer stones.

### 3.7 Pictures of the islands

New kind in `tools/menu-pics.mjs`: `islands`. Renders the real level at `day = .15` from `pos (0, 26, 92)`, `look (0, −7, 0)`, fov 34, without backdrop, twice (on black and on white) to get alpha, 1024 × 896 → `public/islands/<id>.webp` 512 × 448, quality 82, ≤ 45 KB each, ≤ 540 KB together. Used by: loading page, world map, lobby, report. `vite.config.ts:49` gets `'islands'` in `kinds`; `DoorWord` gets `'islands'`. `previews` (1200 × 800) are taken again from the new `beauty[1]`. Arenas: `public/swarm/<id>.webp` again, same sizes as today.

### 3.8 Taken away

Wood, plate, feet, embeds (done in `kit/plinth`) · `props/things.ts` table things where nobody uses them · in arenas: chart (dunes), `desk()` and `skyline()` (cinders), `paperRange()` and `cotton()` (fells), the attic's own night that hides the backdrop (`attic/art.ts:28`: the group stays visible) · `aurora/panel.ts`, `garden/shakkei.ts`, the paper moon in `garden/moon.ts`, `clouds/base.ts`, `clouds/sea.ts`, `aquarium/tank.ts` (frame and panes; `SURFACE_Y` and the water body stay), `workshop/desk.ts mat.ts labels.ts books.ts rules.ts print.ts` · `AtmoKey.back` (nobody reads it).

---
## 4. The islands

Same land, same roads, same sites, same water and heights. For each: words, what goes, what comes, how it hangs in the sky. Tables of new things:

- **r** = footprint, **h** = height over the ground there, **c** = needs a collider `{ c: [x, z], r }` in `land.ts` (– = nobody can walk there, or it is flat).
- Stone, wood, gold and cloth go into the level's own batches. Crystals go into the island's one crystal mesh (`stand`, 3.2). Runes are `Crystals.stroke(GLYPHS[n])` from `view/hearth`, one mesh per level, tinted like the crystals.
- Checked: none of them stands in a road, on a site, in a gate, at the spawn, by a mechanism or within a wall, and none in front of z 8 is taller than 3 u.

### 4.0 Words, all twelve

| id | name EN | name NO | subtitle EN / NO |
|---|---|---|---|
| cove | Beacon Isle | Fyrholmen | The first light you see / Det første lyset du ser |
| mill | Windmill Hill | Kornmølla | Where the wind is kept / Der vinden bor |
| stave | The Stave Wood | Stavskogen | Under the oldest roofs / Under de eldste takene |
| aurora | Aurora Fjord | Nordlysfjorden | Beyond the last map / Bortenfor det siste kartet |
| garden | Moon Garden | Månehagen | Where the moon comes to rest / Der månen hviler seg |
| temple | Drowned Temple | Det druknede tempelet | Older than the clouds / Eldre enn skyene |
| oasis | Starwell | Stjernebrønnen | Where the desert keeps its stars / Der ørkenen gjemmer stjernene sine |
| raincity | Rain City | Regnbyen | The lower town, inside the cloud / Nedre by, midt i skya |
| forge | Ember Mountain | Glofjellet | In the mouth of the sleeping fire / I gapet på den sovende ilden |
| aquarium | The Sky Reef | Himmelrevet | A sea without a coast / Et hav uten kyst |
| clouds | Cloud Isles | Skyøyene | Above the weather / Over været |
| workshop | The Star Forge | Stjernesmia | Where stars were made / Der stjernene ble laget |

`place` in `def.ts` = the subtitle. No number, no "Fig.".

| id | blurb EN | blurb NO |
|---|---|---|
| cove | The last fishing village above the clouds. The sea came along when the island rose, and goes out every evening to look for the rest of itself. | Den siste fiskelandsbyen over skyene. Havet ble med opp da øya steg, og går ut hver kveld for å lete etter resten av seg selv. |
| mill | Two brothers, two mills. One got the wind and the other got the brook. Now the monsters want the bread, and the brothers have started talking again. | To brødre, to møller. Den ene fikk vinden og den andre bekken. Nå vil monstrene ha brødet, og brødrene har begynt å snakke sammen igjen. |
| stave | The dragons on the roof were carved to scare off something worse. It has taken its time, but now it is on its way up the path. | Dragene på taket ble skåret for å skremme noe som var verre. Det har tatt seg god tid, men nå er det på vei opp stien. |
| aurora | The ship Patience froze fast in October. The crew kept the fire going, and the ice kept the ship. Neither wants to be the first to let go. | Skuta Tålmod frøs fast i oktober. Mannskapet holdt ilden ved like, og isen holdt på skuta. Ingen av dem vil slippe først. |
| garden | The gravel is raked every morning, and the pond is kept still so the moon can see itself. Nobody has told the monsters to stay off the moss. | Grusen rakes hver morgen, og dammen holdes blikkstille så månen kan speile seg. Ingen har sagt til monstrene at de må holde seg unna mosen. |
| temple | The builders could make water do anything except stay. The stone faces have held their breath for a thousand years. One of them is getting tired. | De som bygde her, kunne få vannet til å gjøre alt unntatt å bli. Steinansiktene har holdt pusten i tusen år. Ett av dem begynner å bli sliten. |
| oasis | At noon you can see stars at the bottom of the well. Three caravans came to find out why, and opened a market instead. | Midt på dagen kan du se stjerner nede i brønnen. Tre karavaner kom for å finne ut hvorfor, og så åpnet de et marked. |
| raincity | The city floats inside its own rain cloud. The residents stopped mentioning it long ago. The dragon tram is on time. | Byen svever midt i sin egen regnsky. Folk sluttet å nevne det for lenge siden. Dragetrikken går i rute. |
| forge | An old fire dragon sleeps under the mountain. The smiths borrowed its warmth and built a hammer to wake it gently. It is not a gentle hammer. | En gammel ilddrage sover under fjellet. Smedene lånte varmen og bygde en hammer for å vekke den forsiktig. Det er ikke en forsiktig hammer. |
| aquarium | When the land broke, the reef held on to its water. It is still holding. Please do not ask it to let go. | Da landet brast, holdt revet fast på vannet sitt. Det holder ennå. Ikke be det om å slippe. |
| clouds | Seven islands and one flock of sheep. The sheep have been counted many times, never with the same result. Some of them are clouds. | Sju øyer og én saueflokk. Sauene er talt mange ganger, aldri med samme svar. Noen av dem er skyer. |
| workshop | Every Hearth in the sky was hammered out here. The last smith left one unfinished star on the anvil. The monsters have saved this place for last. | Hver stjerneild på himmelen er smidd her. Den siste smeden lot en uferdig stjerne ligge på ambolten. Monstrene har spart dette stedet til sist. |

**Wonders** (same id, same kind, same numbers as today's `mechs`):

| island | id | name EN / NO | text EN | text NO |
|---|---|---|---|---|
| cove | tide | The Moon Tide / Månefloa | The sea draws back and takes a run-up. Then it comes for the low road and everything on it. | Havet trekker seg tilbake og tar fart. Så kommer det over lavveien og tar med seg alt som går der. |
| mill | gust | Wake the Wind / Vekk vinden | The wind sleeps in the mill. Pull the rope, and it wakes in a bad mood and blows everything back the way it came. | Vinden sover i mølla. Dra i tauet, så våkner den i dårlig humør og blåser alt tilbake dit det kom fra. |
| stave | bell | Ring the Dragon Bell / Ring med drageklokka | One pull, and the dragons on the roof answer. Everyone who hears it stands still until it is over. | Ett drag i tauet, og dragene på taket svarer. Alle som hører det, blir stående til det er over. |
| aurora | icebreak | Wake the Ice Serpent / Vekk isormen | Strike the gong, and the serpent under the ice rolls over in its sleep. The road is fjord again for a while. | Slå på gongen, så snur ormen under isen seg i søvne. Da er veien fjord igjen en stund. |
| garden | lanterns | Light the Lanterns / Tenn lyktene | Light the big stone lantern, and the moon leans closer. Wardens and towers work half again as fast for eight seconds. | Tenn den store steinlykta, så bøyer månen seg nærmere. Voktere og tårn jobber halvannen gang så fort i åtte sekunder. |
| temple | sluice | Breath of the Stone / Steinens pust | Turn the wheel, and the old face lets go of its breath. The whole basin comes with it, down the road and over everyone on it. | Drei på hjulet, så slipper det gamle ansiktet pusten. Hele bassenget følger med, nedover veien og over alle som går der. |
| oasis | sandstorm | The Sand Spirit / Sandånden | It sweeps in over the dunes when it pleases. Nobody gets through it quickly, and monsters least of all. | Den feier inn over sanddynene når den selv vil. Ingen kommer fort gjennom, og aller minst monstrene. |
| raincity | tram, tram2, tram3, tram4 | The Dragon Tram / Dragetrikken | Runs on time. Has never braked for monsters. | Går i rute. Har aldri bremset for monstre. |
| forge | hammer | The Giant's Hammer / Jotunhammeren | Eleven tonnes, once. Whoever stands at the anvil comes out flatter. | Elleve tonn, én gang. Den som står ved ambolten, kommer flatere ut av det. |
| aquarium | pump | Whale's Breath / Hvalpusten | Blow the conch. The whale under the reef breathes out, and a curtain of bubbles rises right across both roads. | Blås i konkylien. Hvalen under revet puster ut, og et teppe av bobler reiser seg tvers over begge veiene. |
| clouds | storm | Turn the Thunderbird / Vri tordenfuglen | The weather follows the bird, not the other way round. Turn it to thunder, and stay low. | Været retter seg etter fuglen, ikke omvendt. Vri den til torden, og hold deg lavt. |
| workshop | glue | Pour the Starlight / Hell ut stjernelyset | Turn the wheel, and the trough tips. Molten starlight runs over the crossing, and nobody leaves it in a hurry. | Drei på hjulet, så tipper renna. Flytende stjernelys renner ut over veikrysset, og ingen kommer fort derfra. |
| workshop | tape | Tug the Chain / Rykk i kjeden | One pull at the great chain. The ripple runs along the whole last stretch, and everyone on it comes along. | Ett rykk i den store kjeden. Bølgen går gjennom hele det siste stykket, og alle som står på det, blir med. |

Every wonder carries the same sign, so that one learns it once: at the place where you stand to use it a round stone (`slab` r 1.1, h .12, no collider) with a ring of `GLYPHS`, dark while it cools down, filling clockwise, bright when it is ready. Periodic ones (tide, spirit, tram) have the same stone near the spawn and it fills by itself.

### 4.1 How each hangs in the sky

What goes into `buildPlinth(engine, def, { strata: as today, island: { … } })`. `depth` is 27 unless given. Falls are `x, z, width`; the level's water is passed on as `water`. `also` islets are `x, y, z, r` and what they carry. Cove stands as built by now; its row is the pattern.

| id | look | crystal | turf shade / sun · bloom | falls | also | glow k | passes |
|---|---|---|---|---|---|---|---|
| cove | loam | aether | `#5f9f4a #b6da5e` · `#f2a0c8` | as built (8) | – | .9 | `whale` 14 u, blows a cloud each round |
| mill | loam | **gold** | `#8a9f3c #e0d65e` · `#ffd24a` | 19.2, 26, 4 · −30, 12, 2 | **spring** −9, 6.5, −31.5, 3.2, `pours` to −8.6, .2, −25.6, width 1.8 | .8 | `geese`, nine in a V |
| stave | slate | verdant | `#3f7f48 #8fc45a` · `#e8f0ff` | 8.4, 26, 5 | **spring** 19.2, 6, −31.5, 2.8, tree 1, `pours` to 19.2, .2, −26.2, width 1.6 | .9 | `ravens`, two, large and slow |
| aurora | snow | frost | `#c8d8f2 #ffffff` · none | 30, 16, 6 (`flow` .4, frozen edge: icicles 1–3 u by `Crystals.one`, dir down) | – | 1.1 | `narwhal`, three, swimming in the air |
| garden | slate | **rose** | `#4f8a5a #a8cf68` · `#ffc0d8` | 0, 29, 5 | far snow mountain: −25, −8, −75, 18, `depth` 30, turf snow, no tree | .8 | `paperdragon`, 8 u, three colours |
| temple | jungle | aether | `#3f8f4a #a4d255` · `#ff9a5a` | 30, 2, 6 · −4, 26, 8 · 14, 26, 3 | **springs** −22.2, 12, −31.5, 3.2 `pours` to −20.2, 9.7, −16.9 (head of the left fall), width 2 · 22, 10, −31.5, 3.2 `pours` to 21.2, 7.4, −18.9 (head of the right fall), width 2 | 1.0 | `drakes`, four, feathered, long tails |
| oasis | sand | **rose** | `#9aa84e #e4cf74` · `#ff8a7a` | −12, 26, 5 | dock of the sky caravan −24.5, 14, −34, 3.4, lantern | .7 | `carpets`, three, a lantern each |
| raincity | slate | dusk | `#4f8a68 #8fbf7a` · `#ff8ad0` | −30, 8, 3 · −6, 26, 5 · 30, 20, 2 | 39, 1, −8, 3, tower 4, lantern, chain | 1.2 | `tram`, far off on its bridge of cloud, windows lit |
| forge | basalt | ember | false | lava: 30, 4, 3 · −20, 26, 3 | 38, −3, −14, 3.4, crystal, chain · −39, −6, 6, 3, chain | 1.3 | `firedrake`, small, a trail of sparks |
| aquarium | **coral** | aether | `#d8607a #ffb39a` · `#ffe08a` | thin as thread: 30, −4, 1.6 · −30, 14, 1.6 · 10, 26, 2.4 | – | 1.0 | `reefwhale`, 24 u, see 4.11 |
| clouds | own rock | frost (`stand` and under the isles) | own | as today | – | .8 | `cloudwhale` with a calf |
| workshop | **marble** | **gold** | false | starlight: −30, −10, 1.6 · 22, 26, 1.6 | the broken ring, 4.13 | 1.3 | `fallingstars`, one every 9–14 s, far out |
| meadow | loam | aether | as mill | 0, 56, 30 · −28, 56, 3 · 30, 56, 3 | boats, 4.15 | .8 | `geese` |
| pines | slate | verdant | as stave | the tarn's outlet | – | .9 | `ravens` |
| fells | snow | frost | as aurora | the lake, frozen | – | 1.1 | `cloudwhale` |
| dunes | sand | **gold** | as oasis | false (sand runs over the edge: three falls with `tones` `#f4d090 #e0ac70 #b87858`, `flow` .5) | – | .7 | `carpets` |
| cinders | basalt | ember | false | lava, two, where the creeks end | – | 1.3 | `firedrake` |
| attic | **marble** | dusk | false | starlight, two | – | 1.3 | `fallingstars` |

Skies: the painted sky takes `skyTop skyMid skyLow sunColor clouds night` from each level's hours. They stay, except:

| id | hour (`t`) | skyTop | skyMid | skyLow | other |
|---|---|---|---|---|---|
| raincity | 0 – .2 | `#4a7fa6` | `#93b4c4` | `#d6dcd4` | `clouds` .55 |
| raincity | .37 – .49 | `#3a4c9a` | `#8a7cc0` | `#e8a0a8` | `clouds` .45 |
| forge | 0 – .2 | `#5a5a9c` | `#b08aa4` | `#ffc09a` | smoke: `clouds` .3 |
| forge | .68 – .9 | `#1c2260` | `#4a3f88` | `#b0506c` | |
| aquarium | 0 – .2 | `#2f86d0` | `#7cc8ee` | `#d8f2f0` | the fog keeps its water colours |
| aquarium | .4 – .54 | `#4a70c8` | `#9a98d8` | `#ffc09a` | |
| aquarium | .7 – .9 | `#16357c` | `#2f62ac` | `#5a94c4` | |
| workshop | 0 | `#3a4aa8` | `#8a86d8` | `#ffd0b0` | `night` .3: stars by day |
| workshop | .26 – .4 | `#2f3a94` | `#7a62c0` | `#ff9e8c` | `night` .5 |
| workshop | .74 – .92 | `#141f5c` | `#37489c` | `#7a5cb0` | `aurora` .25 |
| attic | .3 – .74 | `#16286c` | `#3c58ac` | `#8a78c4` | sky visible again |

Time of day runs as today: waves are fought between t 0 and .4 in clean light, dusk at .5, night from .62. At night windows, crystals, veins of lava and the Hearth are the light; the sea of clouds stays readable (shade never below `#1a2448`).

Towers, flags: every flag of a real country goes. Pennants carry the star (`GLYPHS[0]`) in the island's main colour from `ui/colours.ts`.

### 4.2 cove, Beacon Isle

Goes: Norwegian flags, lantern-room glass, numbered buoys.

| new thing | x, z | r | h | c | how it looks |
|---|---|---|---|---|---|
| bones of a sea serpent | 14.5, 18 | 4.2 | ≤ 2.6 | – | seven ribs in an arc out of the water, barnacles, foam round each. Skull at 21.5, 15 (r 1.6, h 2.2), jaw half under, a tern's nest in the eye |
| stone Warden | 25.5, −21 | 1.9 | 7.5 | yes | a woman of weathered stone with a lantern of crystal held toward the clouds. Lights at dusk |
| blue crystals | −16.5, −22 | 2.0 | 3.4 | yes | cluster of six on the cliff |
| five tide stones | 3.4, 9.2 · 5.2, 4.3 · 6, 1.2 · 7.9, −1.8 · 10.1, −4 | .4 | 1.6 | yes | rune stones along the low road. In the tide's 6 s of warning they light one after the other, every 1.2 s: you can read the time left |
| prow shrine | −1, −7.5 | 1.1 | 2.6 | yes | dragon prow of a boat set on end, nets, candles |
| guardian rock | −18, −10 | 1.3 | 3.0 | yes | boulder with a face, moss for a beard |
| rune stone on the hill | −26, −4 | .8 | 2.4 | yes | leaning, sheep's wool on it |
| flying fishing boat | −34, 1.2, −1 | | 7.5 long | – | hangs at a pier of two planks outside the left rim, sail as a fin, nets down into the cloud |

The mole keeps its light as a star on a float. **Wonder drawn:** the sea sinks .5 as today, the moon-blue front carries a crest of foam horses; sound as today plus five glass notes on the stones.

### 4.3 mill, Windmill Hill

Goes: signs, scarecrow in a coat, patterned boards.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| sleeping moss giant | −5, −19.5 | 3.4 | 4.2 | yes | lies on his side like a hill, grass and two birches on the hip, nose and one hand of stone. Breathes, 7 s. Opens one eye during the wonder |
| wind harps | 25, −3 | 2.0 | 4.6 | yes | three bent frames of silver birch with strings that shine when the wind blows |
| straw knight | 19, 9.3 | .8 | 2.9 | yes | wheat sheaf with helmet, shield and a broom for a lance |
| golden crystals | 24.5, −21.5 | 1.8 | 3.2 | yes | out of the back cliff |
| rune stone | −13.5, −8.5 | .8 | 2.3 | yes | between the two roads |
| kite mast | −26.5, −11 | .6 | 5.5 | yes | three dragon kites .5 u wide, outside the rim |
| stone ring | 3, −20.5 | 2.2 | 2.4 | yes | five stones, one floats |
| wind shrine | 25.5, −10 | 1.2 | 3.0 | yes | little roof, a whirl of light inside |

Over the mill's cap three old millstones float in a slow stack (y 16, 17.2, 18.1; r 1.1, .9, .6). Sails get embroidered edges. **Wonder drawn:** the stones spin up, the sails run backward, and a wind with a face (flat ink line, 9 u wide) leaves the mill down both roads.

### 4.4 stave, The Stave Wood

Goes: crosses (sun wheels of eight spokes instead), the notice about the roof, grave crosses (rounded rune stones).

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| ring of stones | 4.5, 21.3 | 2.6 | 2.3 | yes | seven stones, the capstone hovers and turns |
| glowing mushrooms | −10.2, 22.2 | 1.8 | 1.9 | yes | caps up to 1.2 wide, teal light from below |
| dragon skull | 19.2, 19.6 | 2.2 | 2.2 | yes | grown into the moss, ferns in the teeth |
| two carved guardians | −3.5, −15 · 18, −11 | .5 | 4.4 | yes | posts of tarred wood with a bear's and an owl's head, gold eyes |
| the old pine | −17.5, −19 | 1.6 | 13 | yes | three trunks in one, a door at the root, a rope of straw with paper lights round it |
| green crystals | 16, −18.8 | 1.3 | 2.8 | yes | |
| will-o'-wisp stump | −11, 17 | .9 | 1.2 | yes | four wisps (.12) circle it, hide when a hero is within 3 u |
| rune wall | −15, −15.5 | .8 | 3.2 | yes | |

The roof's dragons get eyes of crystal. The troll who did not make it home stays: the children of the island put flowers on his nose. **Wonder drawn:** bell swings, the dragons lift their heads and breathe a ring of gold sound (r 0 → 40 in .9 s).

### 4.5 aurora, Aurora Fjord

Goes: `panel.ts` (the painted horizon), ice saw, red flags on sticks, brass parts on the ship.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| dragon in the ice | −1, −18.6 | 4.2 | 4.6 | yes | a wing and a head inside clear blue ice, one claw free. Its eye follows nobody, but people disagree about that |
| ice spires | 11.5, −20.2 · 19, −21.3 | 2.6 · 1.8 | 6.5 · 4.2 | yes | crystals |
| sky stones | −5, 21.3 | 2.4 | 2.6 | yes | five low pillars; the aurora touches down on them at night |
| snow knight | −20, −1.5 | .9 | 2.6 | yes | the crew's work: helmet of a pot, spear of an icicle |
| moon obelisk | −26, −22 | 1.0 | 5.5 | – | on the cliff |
| frost shrine | −26.5, −6 | 1.2 | 3.0 | yes | |
| serpent under the ice | 11.5, 21 | 4.4 | – | – | a dark coil seen through the ice, moves 1 u a minute |
| gong on the ice | −8.4, 7.2 | | 2.4 | as the saw today | bronze disc r .8 in a whalebone frame: this is where the wonder is used |

Way marks are lanterns of ice. The ship becomes a dragon ship: figurehead holds the Hearth, sail of light `#58dcb4`. **Wonder drawn:** the gong, then the serpent's back (three coils, r .9, scales of ice) rises through the crack for .8 s and goes under; the floes drift as today.

### 4.6 garden, Moon Garden

Goes: `shakkei.ts` (the borrowed mountain on a folding screen), the moon on a wire, bamboo scaffolding.

**The moon** is small, real and lives here: a ball r 5 at (−13, 15, −34), named `moon` (so the sky draws none), pale gold `#fff2cf`, two craters like a face asleep, held by a red rope to a post at the rim. By day it is white and thin. During the wonder it comes 4 u closer and 2 u lower.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| five red gates up the hill | 2, −21.8 | 2.2 | 3.4 | yes | each smaller than the one before, .7 u apart |
| two foxes of stone | 24.3, −5.5 | 1.2 | 2.2 | – | red bibs, a blue flame between them at night |
| spirit cherry | 9, −24.2 | 1.2 | 9.5 | yes | white blossom that glows, petals fall upward |
| moon hare | 18, 17.6 | 1.0 | 2.2 | yes | bronze, pounding rice, green with age |
| rose crystals | −7.6, −22.4 | 1.5 | 2.6 | – | |
| crystal lotus | −9, 20.5 | 2.6 | .9 | – | three flowers on the pond, open at dusk |
| star lantern | 26, .4 | .8 | 2.6 | – | |
| bell pine | −.5, −13.6 | .9 | 3.2 | yes | small pruned pine with seven glass bells |
| stone dragon | −2, 24.8 | 1.5 | 1.4 | yes | sleeps round a bowl of water |

Koi of light: six, .7 long, leap over the pond only, never above y 1.2. **Wonder drawn:** lantern after lantern in a wave, shadows swing because the moon moves, silver rim on all Wardens and towers for the eight seconds.

### 4.7 temple, Drowned Temple

Goes: camera on a tripod, explorer's boxes, macaws. The tapir stays. It was here first.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| jade serpent | 16, .3 | 2.0 | 3.8 | – | statue in the lagoon, mouth open, water runs out |
| turquoise crystals | 23.3, −20 | 2.4 | 4.2 | – | on the falls' cliff |
| star pillars | 14, −21.4 · −9.5, −20.4 | 1.0 | 6.5 | yes | square, carved, a floating block over each |
| feather nest | −26, 22 | 1.6 | 2.2 | yes | woven branches, two speckled eggs, one cracked |
| sunken face | 13.5, 21.5 | 1.9 | 1.6 | – | |
| drop shrine | −22.5, −3.3 | 1.2 | 3.0 | yes | a drop of water that hangs and never falls |
| crystal lilies | −19, 4 | 1.6 | 1.0 | – | |
| tide stone | 10, 6 | .5 | 1.6 | yes | shows the wonder's cooldown from afar |
| broken halo | over the temple, y 13–15 | 9 | – | – | a ring of stone in eleven pieces, slow turn (1 round in 4 min) |

The causeway gets a channel of runes down each side; they fill with light from the temple when the sluice opens. **Wonder drawn:** the great face (at −3.3, 13.6) opens its mouth, breathes out mist, then the flood as today.

### 4.8 oasis, Starwell

Goes: the giant coin, price tags, parasols with stripes.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| golden sun | 26.6, 1.9 | 1.55 | as the coin | as the coin | half-buried sun disc with a face; same collider |
| bones of a sand wyrm | −6.3, −21.2 | 3.6 | 4.6 | yes | five pairs of ribs out of the slope |
| two obelisks | −26, −8.3 · −19.4, −8 | .9 · .8 | 6.5 · 5.5 | yes | gold tips, the left one broken, its tip floats |
| rose quartz | 11, −22.8 | 1.6 | 3.0 | yes | |
| carpet post | 8.5, −9.5 | .8 | 3.2 | yes | three rolled carpets and one that will not lie still |
| dock of the sky caravan | −24.5, −20.8 | 2.4 | 5.0 | – | on the cliff top: gangway toward the islet with two camels who look down and regret it |
| star mosaic | −4, 1 | 1.6 | 0 | – | flat, in the market's middle |
| stars in the well | −9.5, 20 | 2.4 | – | – | nine points of light on the pool's floor, bright at noon, out at night |
| cat of stone | 27, 12.3 | 1.1 | 2.2 | yes | one ear missing |

Blue fire on the wind towers. **Wonder drawn:** in the 4 s of warning a face of sand, 12 u wide, leans over the back rim and breathes in. Then the storm as today.

### 4.9 raincity, Rain City

Goes: 1:87, neon advertising, traffic signs, "9".

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| rain dragon | −2.3, −16.3 | 1.6 | 4.6 | yes | fountain of green bronze; water runs from the whiskers |
| stairs of cloud | 22.5, −14 | 2.2 | 2.6 | yes | seven steps up, and then nothing |
| moon well | 7.5, −9.5 | 1.0 | 2.4 | yes | |
| lantern tree | −22, −17.6 | .9 | 5.5 | yes | bare tree, thirty paper lights |
| two herons | −13.6, 22.6 · −3, 23.6 | .6 | 2.8 | yes | stone, where the canal leaves the island |
| noodle stall | 20.5, 21.8 | 1.6 | 2.9 | yes | steam, a dragon's tail sticks out behind |
| storm crystal | 26.5, 22.8 | .8 | 2.6 | yes | takes a small flash now and then (not in calm mode) |

Signs are lit runes and pictures (fish, bowl, key), pink and blue as today. The root holds the lower town: eleven lit windows, a stair, pipes that drip. **Tram:** carved dragon's head in front with lamps for eyes, lacquered cars, runs on rails that leave the island on a bridge of cloud (12 u on each side, fading). Gate of cloud at both ends in place of the tunnel mouths.

### 4.10 forge, Ember Mountain

Goes: the button press, buttons in crates, "IX", the factory clock.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| ribs of the first dragon | −1, −17.2 | 4.0 | 12 | – | six arches along the back wall, feet against the rock, nothing on the ground |
| fire crystals | −25.8, −22 · 26, −22.3 | 1.8 | 4.4 | – | |
| dwarf king | 8, −15.8 | 1.1 | 4.4 | yes | stone, both hands on a hammer, beard of iron |
| shield rack | −9.5, −14 | 1.3 | 2.2 | yes | eleven shields, one burnt through |
| rune anvil | 22, 22.4 | 1.3 | 1.6 | yes | |
| ember lantern | 27, −10.3 | .8 | 3.2 | – | |
| chain ring | −27.5, 23 | 1.2 | 2.6 | yes | the chains to the islets start here |
| salamanders | 20.5, .5 · 9.5, 9.3 | .7 | .5 | – | two, asleep by the lava; lift their heads when a monster passes |

The furnace is a dragon's head of stone and brass (same body, same place): horns are chimneys, the Hearth burns in the jaws. The hammer gets a giant's fist as its head, same swing. **Wonder drawn:** the dragon's eyes open, hammer falls, runes round the anvil flare to r 8.2.

### 4.11 aquarium, The Sky Reef (full redesign)

Roads, sites, heights, `SURFACE_Y` 17 and all colliders stay. Everything round them is new. Kept: `reef fish life deep critters hours` (recoloured where noted). Removed: `tank.ts` frame, panes, taped panorama, lamp hood; numbers, year, bottle cap.

**The dome.** The water stands by itself. One mesh: outline of the land in, height `y(e) = 19·(1 − (1 − min(e/14,1))^2.2)^(1/2.2)` with e = distance in from the rim. Double-sided in one draw: back faces carry the water (gradient `#8ff0ff` at the top, `#2f9fd8` middle, `#1f5aa8` low, two layers of slow caustic lines); front faces show **only the edge** (fresnel³ × .5, 0 in the middle), so nothing ever lies between the camera and the ground. Threads of water run off the rim. When a boss bites the Hearth the dome rings like a struck bowl (one ripple from the bite).

**The rim** was a brass frame: now a wall of coral 1.2–3.0 u high (front ≤ 1.4), fans, tubes, brain coral, with gaps where the three thin falls leave. The bubble curtain's pipe becomes a seam of blowholes in the sea floor, same arc (centre 0, −21, r 30, ±.80 rad).

| place (collider stays) | today | becomes |
|---|---|---|
| castle 0, −20.6, half 6.6 × 3.9 | plastic castle | **palace of shell and coral**: three spiral towers (h 9, 12, 9), pearl windows, niche in front for the Hearth with the great shell behind it |
| galleon −19.4, −17.6, rot .36 | VASA II | **wreck of a sky ship**: dragon figurehead, torn fins for sails, crystal keel cracked and glowing. Hole at −20.5, 3.1, −15.6 is flyers' gate 0 |
| pipe 26.2, −15.3 | drain pipe, gate of road B | **skull of a sea dragon**, 3.6 wide, jaws open: gate `skull` |
| shell −25.9, 7.6 | shell gate of road A | stays, grown: giant clam, r 2.2, violet lips |
| cowl 26.3, 3.3, 6.2 | pump cowl, flyers' gate 1 | **hollow coral tower**, h 4.4, gate `maw` |
| diver −12.6, 13.2 | diver figure | **stone guardian** kneeling with a trident, h ≤ 2.8, fish live in the helmet |
| chest 16.2, 10.2 | treasure chest | **giant oyster** on a chest of gold, pearl r .5 that lights at night |
| arch 12.2, −20.4 | rock arch | **jaw of a whale** |
| valve 3.7, 8.9 | pump valve | **great conch** on a coral stand, h 1.5: here the wonder is used |
| sign 2.2, 20.6 | "1911" | **rune slab**, h 1.4 |
| twenty coral mounds | | stay, more colour: `#ff8f8a #ffb35c #c86ae0 #4fd8c8` |

New: broken columns 4.2 h at −9.6, −13.4 and 10.6, −13.2 (r .9, yes) · pearl bed 27, −8 (r 1.2, h 1.2, yes) · jelly lantern −9, −10 (r .4, h 3, yes) · anemones −26.5, 20 (r 1.4, h 1.3, yes) · kelp arch −20.8, −23.2 (h 8, –) · seahorse of stone 20.8, 21.6 (r 1.1, h 2.6, yes) · star splinter 19.5, 8 (r .6, h 1.2, yes) · rune stone −4, 23 (r .6, h 1.6, yes).
Goldfish → one **koi dragon** 3 u long that circles the palace inside the dome at y 9–13, back half only. Crab with a bottle cap → crab with a knight's helmet. Jellyfish glow at night.

**The whale** (24 u, ≤ 900 triangles as the island's passer) swims *under* the root, y −14, comes past the left rim every 110 s. **Wonder drawn:** the conch sounds (`D2`, 1.2 s), the whale answers from below, bubbles rise along the arc as today.

### 4.12 clouds, Cloud Isles

Goes: brass rods, star chart, wooden base, felt and stitches on the sheep's clouds, crates with labels.

| new thing | x, z | r | h | c | |
|---|---|---|---|---|---|
| sleeping cloud drake | 19.5, −15.6 | 1.1 | 1.6 | – | white, curled, a tail over the edge; smaller one on the sheep's isle at −19.5, 15.6 (r .7, h 1.0) |
| star crystals | 3, −18.5 | .9 | 2.6 | yes | and clusters under every isle |
| wind harp | −25, 5.2 | .5 | 3.0 | – | |
| rune stones | −1.5, −6 · 5.5, 3 | .6 · .5 | 2.0 · 1.6 | – · yes | the second fills with the wonder's cooldown |
| chains of light | between the isles, y −1…2 | | | – | five, links .5 u, hang slack |
| prayer flags | along both bridges | | | – | in the twelve islands' colours |
| airship | dock at −20.4, −5.4, moored outside | 9 long | | – | balloon replaced by a fin-sailed ship with a dragon's head |

Weathercock → **thunderbird** of copper, wings 2.4 u, same place and turn. Crate gate → `rift` (4.14). **Wonder drawn:** the bird beats its wings once, its eyes go white, the sea of clouds flashes from below, bolts as today.

### 4.13 workshop, The Star Forge (full redesign)

The last island: a fortress of white stone and gold, high up, where stars are visible by day. Roads, sites, heights and every collider stay exactly as they are; each desk thing becomes architecture of the same outline.

| place (heights and colliders stay) | was | becomes | limits |
|---|---|---|---|
| whole floor | desk | **courtyard** of blue slate `#56609a` with a star map of gold inlay (rings round 1.2, 2.6; lines to the three gates), worn where the roads go | flat |
| MAT 1.2, 2.6 · 22.4 × 16.6 · h .2 | cutting mat | **the Star Floor**: pale marble step with the twelve islands as inlays; an island you have saved glows | h .2 |
| ATLAS −16, −15.6 · 11 × 7.7 · h ~2 | open atlas | **roof of the sunken hall**: two slopes of green copper, gutter between, six skylights with star glow | as height() |
| STACK_LOW, STACK −17.9, 8 · h 1.75 / 3.15 | books | **West Bastion** in two storeys: battlements .5 h on the edges that no road uses, doors, banners | |
| RAMP_IN −27.35, −2.55 → −21.7, 7.7 | ruler | **stone ramp** with gold kerbs | |
| BRIDGE −14.9, 5.35 → −6.5, 2.05 | steel ruler | **bridge of light**: glass slabs in a gold frame, runes wake under feet | |
| SLIM −4.3, .4 · h 2.25 | slim book | **the Mould**: block with a star-shaped hollow, glows inside | |
| RAMP_OUT, WEDGE, NOTE 16.2, −1.35 · h 1.45 | rulers, notebook | ramps and **the quench**: a basin edge with steam | |
| lampBase 24.4, −20.4 r 3.9 | desk lamp | **Crane tower**: round, h 11, and the great bronze arm that reaches over the Hearth with a hook of crystal, top y 16 | arm over y 12 |
| house 14.6, −14.6 r 1.9 | little house | **white octagonal tower**, h 4, carries the largest altar: the Hearth | |
| mug 2.9, −22.6 r 2.6 | mug | **crucible** of molten starlight, h 4.6, glow `#ffe9a8` | |
| saucer 25.1, 20.7 r 4.1 | saucer | **star basin**, a mirror of water that shows other stars | h ≤ 1.0 |
| candle −2.6, −22.7 r 1.8 | candle | **beacon**, h 7, white fire | |
| drawer 26.9, −4.4 · 2.3 × 6.1 | drawer | **rookery wall** with nine holes | |
| glue tube 8.7, 6.4 → 14.4, 13 | glue tube | **bronze trough** on lion feet, full of starlight; wheel at 15.3, 13.9 | h ≤ 2.2 |
| jars 7…15.4, −23.2…−24 r 1.2 | paint jars | four **columns of star glass**, h 3.4, 4.2, 5.0, 3.8, blue, green, rose, gold | |
| jar 21.6, 8.6 r 1.15 | jar | **rune obelisk**, h 2.8 | h ≤ 2.8 |
| spools, six, r 1.2 | spools | **stumps of columns**, h 1.2–1.8, some with ivy of gold | h ≤ 1.8 |
| spectacles −10.2, −9.95 · 3 × 1.4 | spectacles | **lens dormer**: two round windows in the roof, h 1.6 | |
| pigment −28.5, −21 · letter −23.4, 20.6 · small ones | | heap of star sand · fallen banner · broken capitals | flat to h .8 |
| rods in front, two low logs | pencils | fallen pillars | h ≤ .9 |
| chain of the last stretch | tape measure | **the great chain**: links 1.1 u lie along both sides of the last stretch and up to the crane | flat |

Gates: book −28, −3.7 → `arch` (4.14) · crate 26.1, 9.5 → `mine` · paper theatre −21.3, −19.7 → `rift` · jar −28.1, 1.1, −19.4 → `vent` as a broken chimney · mitten −26.2, 1, 18.4 → `maw`: helmet of a fallen giant · case 26.5, 1, 1.8 → `nest` in the rookery.

New on the floor (r, h, collider): sundial of the stars −19, −5 (3.0, 0, –) · **the anvil with the unfinished star** 21.2, −12.6 (1.6, 2.2, yes) · stone hand, palm up −20.4, 18.4 (1.9, 2.3, yes) · two star splinters 13, 23 (1.2, 1.5, yes) and −8.5, 23.4 (.9, 1.2, yes) · rose of the winds 3, −17 (2.0, 0, –) · rune stele 27.2, −13.8 (.8, 4.2, yes) · star lanterns 17.2, −20.4 and −25.5, −12 (.6, 2.6, yes) · banner −24.5, 13.4 (.6, 2.8, yes) · rack of moulds −7.6, −22.6 (1.2, 2.4, yes).
Behind it all, outside the rim: **the broken ring**, gold, r 16 round (0, 10, −44), a quarter missing, one turn in 6 min; the missing quarter floats beside it. At night one of its constellations has the shape of a cat. That is all that is left of her.

**Wonders drawn:** *Pour the Starlight*: trough tips 18°, gold light runs out over r 4.4 and stays 8 s, cooling from white to amber to grey crust that cracks. *Tug the Chain* (handle at 10.4, −18.6): the crane jerks, a wave runs down the links in 1.6 s with sparks at every link.

### 4.14 New gate looks (`src/kit/gates/plan.ts`)

Same rules, same mouths, same eyes in the dark.

| style | ground / air | look | used by |
|---|---|---|---|
| `arch` | ground | broken gate of white stone, seal hanging by one chain | workshop |
| `skull` | ground | jaws of a dragon, teeth as bars | aquarium |
| `rift` | ground | a crack in the air, violet `#6b55c4` edge, stones float round it | clouds, workshop |
| `maw` | air | hollow head, helmet or coral with a dark mouth | aquarium, workshop |

The styles `jar crate mousehole book drain lantern` lose what was household: jar = burial urn of a giant, crate = cargo of the sky caravan with star marks, mousehole = low door with a carved frame, book = no longer used. `USUAL` is updated to match.

### 4.15 The six arenas (Night Horde)

Arena size, colliders, `SPAWN`, shrines and trick numbers stay. All get the kit (rows in 4.1) and the sea of clouds; the play camera (pitch 56, dist 48) sees the rim only within 16 u of it, so spend the work on the land.

| id | name EN / NO | subtitle EN / NO |
|---|---|---|
| meadow | Bonfire Meadow / Bålenga | Out by the edge of the sky, Midsummer Eve / Ytterst mot himmelen, sankthansaften |
| pines | Whisper Pines / Hviskeskogen | Inland, where the road gives up / Innover, der veien gir seg |
| fells | Frost Fells / Frostvidda | Above the last tree / Over det siste treet |
| dunes | The Singing Sands / Syngesanden | A desert that used to be sea / En ørken som har vært hav |
| cinders | The Cinders / Askeheia | Where the dragon slept / Der dragen sov |
| attic | The Night Palace / Nattslottet | Above the clouds, under the moon / Over skyene, under månen |

| id | blurb EN | blurb NO |
|---|---|---|
| meadow | The fiddler has gone home, and the fire is still burning. The night is short here. It will not feel that way. | Spellemannen har gått hjem, og bålet brenner ennå. Natta er kort her. Det kommer ikke til å føles sånn. |
| pines | Old pines, a small church and a kiln nobody dares to leave. After midnight the trees start talking. Mostly about you. | Gamle furuer, en liten kirke og en mile ingen tør gå fra. Etter midnatt begynner trærne å snakke. Mest om deg. |
| fells | Follow the twigs and you will find people. Leave them and you will find the wind. The ice on the lake is safe. Something large has tested it from below. | Følg kvistene, så finner du folk. Gå fra dem, så finner du vinden. Isen på vannet er trygg. Noe stort har prøvd den nedenfra. |
| dunes | The sand sings at night. The caravan has heard it before and sleeps soundly. Wait for the chorus. | Sanden synger om natta. Karavanen har hørt den før og sover godt. Vent til refrenget. |
| cinders | The dragon has moved out. The heat has not been told. Keep to the cold ground, use the bridges, and do not trust anything that breathes in before you do. | Dragen har flyttet ut. Varmen har ikke fått beskjed. Hold deg på den kalde bakken, bruk broene, og stol ikke på noe som trekker pusten før du gjør det. |
| attic | They danced here every night until the music ended. The floor still remembers the steps. So does the dragon. | Her danset de hver natt til musikken tok slutt. Gulvet husker trinnene ennå. Det gjør dragen også. |

| id | trick id | name EN / NO | text EN | text NO |
|---|---|---|---|---|
| meadow | hay | Sun Wheels / Solhjul | Burning wheels come loose at the top of the hill. They have never learned to stop. | Brennende hjul løsner øverst i bakken. De har aldri lært å stoppe. |
| pines | bell | The Old Bell / Gammelklokka | It rings when it wants to. Everyone within hearing loses the thread for a moment. | Den ringer når den selv vil. Alle som hører den, mister tråden et øyeblikk. |
| fells | gust | The Giant's Breath / Jotunpusten | A giant sighs in its sleep, and the snow crosses the plain. Everyone comes along. Nobody is asked. | En jotun sukker i søvne, og snøen går over vidda. Alle blir med. Ingen blir spurt. |
| dunes | sandwall | The Sand Walks / Sanden går | Now and then the desert gets up and moves to the other side. It does not go round. | Av og til reiser ørkenen seg og går over til den andre siden. Den går ikke utenom. |
| cinders | geyser | Dragon's Breath / Dragepust | Twelve holes share one pair of lungs. When the first one lets go, the next have already made up their minds. | Tolv hull deler ett par lunger. Når det første slipper, har de neste alt bestemt seg. |
| attic | train | The Moon Dragon / Månedragen | Comes out of the gate now and then and goes once round the floor. It has right of way, and knows it. | Kommer ut av porten av og til og går én runde rundt gulvet. Den har forkjørsrett, og vet det. |

What changes in each (place as today, collider unchanged):

- **meadow.** Maypole 0, −5 → **star pole**, leaf rings and a gem on top. Bonfire 8, 36.6 → **bonfire of blue and gold fire**, h 5. Hay bales in the trick → wheels r 2 of burning straw with a sun's face. Mound 45, −4 → burial mound with a door and five runes that glow near midnight. Oak 52.2, −16.5 → hollow, light inside. New: serpent's spine along the brook (x 22–31, z 8–20, h ≤ 1.2, no collider, feet in the water) · three dragon-prowed boats moored in the air outside the front rim (z 60) · wisps over the orchard. The sea at z > 42 falls over the front rim.
- **pines.** Church −3, −36.5 loses its cross, gets dragon heads; its bell hangs free in an arch of roots. Kiln −37, 21 → **sleeping ember giant**: the mound has a face and smokes from the ears. Troll −43.6, 45.6 and the ant hill stay. Struck tree −15.5, 47.5 still burns blue inside. New: faces in eight of the pines (flat ink, eyes open after t .5) · mushrooms that light when something walks past · stag of light between the trees at t .5, once.
- **fells.** Glacier 17, −56 → 56, −23.5: **a giant under the ice**, head at the cave 32.5, −34, which is his mouth; his breath is the trick. Cairn 0, −7 → cairn with a crystal. Tents stay and get star patterns. Boulder −49.6, 39.2 → a sleeping troll. New: ice crystals at 52, −40 and −52, 50 (h 5, outside the walkable ground, no collider) · frozen waterfall over the rim at the lake · aurora that reaches down to the plain. Paper mountains, cotton snow go.
- **dunes.** Hourglass −44.5, −45.5 → **tower of sand** that runs upward, r 3.6. Wind-up camel −38.5, −14.5 → **stone camel**, kneeling, moss in the joints. Compass 0, −1 → sun disc of bronze in the ground. Skull and bones are a wyrm's. Face −14.8, −35.4 hums; the trick's walls of sand have hands along the crest. New: harp of ribs at the ruin (sounds before the trick) · three carpets at the tents.
- **cinders.** The forge of tools → **a dragon's nest**: hammer 0, −8 → broken claw of black stone, anvil 1, −46.6 → altar with a cold egg, crucible 31.5, −45.4 → half an eggshell of fire, bellows −49.6, −9.6 → the dragon's shed skin, moving in the heat, quench trough → pool of glass. Bridges: file, stone, spanner, saw → rib, stone, chain, wing bone. Vents are nostrils in the lava crust. Crates of buttons go.
- **attic.** Half a palace torn loose, open to the sky: dark blue marble floor, no roof, twelve columns outside the walkable square, moon large and low (r 9 at 0, 30, −80). Carpet → mosaic of the phases of the moon, same size and turn. Track → a **groove of silver** in the floor, and the train → the **Moon Dragon**, white, 14 u long, same path, width and speed; its gate is the tunnel. Wardrobe −40, −50.4 → mirror gate 9 u wide. Trunk → stone chest. Bear → stone bear in armour. Doll's house 36, −47.4 → model of the palace, lit. Gramophone 48.6, −14.6 → **silver horn** on a stand. Jack 51, 16.4 → jester of stone. Books → tablets with runes, same steps. Table −42.6, 36.4 → throne dais on four lions. Marbles → glass orbs with weather inside. Chess stays, man-high: nobody has finished the game. Blocks, spools, top → capitals, column stumps, a spinning star. Leak −45.6, 8.2 → star fountain. Mouse hole 13, −56 → secret door.

---

---
## 5. Menus

Ink, paper, slanted plates, halftone and big type stay, with the variables, fonts and sizes in `src/ui/style/*.css`. What changes is what is drawn and where you are: every page lies over the live sky. `rem` is the interface's own (settings: size of text).

Who decides what: this file the **pages** (layout, states, selectors, shared texts). `heroes.md` what a Warden's page says, `monsters.md` the Bestiary's texts and signs, `growth.md` what stars, stardust and experience buy, `towers.md` the towers, `horde.md` the Night Horde's own pages, `controls.md` settings and help. Where one of them gives a layout too, it wins on content and this file on size and selectors.

### 5.1 Shared by all pages

| thing | how |
|---|---|
| backdrop | the live `Showcase`. Behind map, hand, Armoury, Constellations, Bestiary, Feats: same island, out of focus by a plate `rgb(12 19 48 / .72)` with the halftone on its edge, never a blur filter |
| corner | `.backb` top left (`data-back`), page title beside it, wallet top right |
| wallet (new) `.wallet` | two counters on one ink plate, 2.5rem high: stars `{free} / {total}` and stardust `{n}`. On the map, the Armoury, the Constellations, the Warden page and the result. Numbers roll for .5 s when they change |
| signs on menu items | a round dot `.newdot`, .75rem, coral, ink edge: something can be bought or placed, or has come since you last looked |
| page change | as today: .12–.18 s, no longer. Calm mode: fade only |
| icons (`src/ui/icons.ts`, 24 × 24, same line) | `lamp` → star between two claws (= `mark()`), `bench` → five points joined by lines, `armoury` (new) → tower on a shield, `drawer` → open book with a claw mark, `badges` → crest, `hand` (new) → fan of four plates, `dust` (new) → four-point star and three dots, `isle` (new) → island with root |

No page waits for the network: every picture is in the first load (3.7).

### 5.2 Logo and favicon

**Built, keep it** (`src/ui/logo.ts`, `index.html`): SKYHEARTH in its own straight-cut letters, white face, blue facets, ink back, slant −9°. The first H is the cradle, and the star burns in it; the last H ends in points like an island's root, a small star over it, gold hem below. `logo()` has the shape 3.6 : 1. `mark()` is the cradle alone. Favicon: 64 × 64, navy `#16245c`, gold cradle `#ffc23f`, flame and star.

| used | size |
|---|---|
| title, loading page | `.brand`, width `min(43rem, 62vw)` |
| pages for friends (invite, lobby head) | 11rem wide |
| poster (5.13) | 420 px of 1600, bottom right |
| `mark()` | loading sign between islands 4rem, seals on feats 3rem, lamp in the HUD 1.75rem |

To be checked by whoever touches it: readable at 360 px total width, the star in the H visible at 200 px, favicon a bright cradle on dark at 16 px, black and white readable.

### 5.3 Title

Behind: a real island from `beauty[0]` (3.4) with root, falls, far islands and its passer. **Which one:** the newest opened island you have not saved; if all are saved, the one you played last; on a new profile, cove. Hour of day .22, moving 1/10 of play speed; after 20:00 on the player's clock .74 (night). The camera's position *and* look move left along its own right axis by `.34 · tan(fov/2) · aspect · dist`, so that the Hearth stands at two thirds of the width. Swing ±9° as today.

```
┌──────────────────────────────────────────────────────────────┐
│ SKYHEARTH (43rem)                                    NO | EN │ .mlang
│ Keep the fire lit. The island hangs by it.                   │
│                                                              │
│ [Guard the Hearth ........][friends]        (the island)     │ .ways2, 32rem, .lead 6.25rem
│ [Night Horde .............][friends]                         │
│                                                              │
│ Constellations·  Armoury·  Bestiary                          │ .mlist
│ Feats  How to play  Settings              ┌ Island of the day│ .dailytag 21rem
└──────────────────────────────────────────────────────────────┘
```

- `.lead` has a picture strip at its right end, 9rem wide, cut slanted: the Hearth on the navy of evening, and the moon with bat wings.
- **What is not open yet is not there.** `opens(p)` (`growth.md` 10.1) decides for `bench`, `armoury`, `badges`, the daily tag and the weekly one. On the very first start the list is one row: Bestiary, How to play, Settings; and there is no tag in the corner, only the island.
- `.mlist` gets one item: order `bench armoury drawer badges how settings`, at most 3 × 2, closed up from the left. `.newdot` on `bench` (free stars and a node they can light) and `armoury` (stardust enough for something not owned).
- `.dailytag`: island picture 7rem, name, the two odd things of the day, face of the Warden of the day, and "done today" with the score. Text: **Island of the day** / **Dagens øy**. When the Island of the week is open, a second tag of the same width and half the height stands on top of it: `[data-k=weekly]`, name, its two rules, days left (texts `growth.md` 12.3).
- **Gifts.** One plate at a time in the lower right over the daily tag, 24rem, paper: picture, name, one line, `[data-k=gift-ok]` "Good" / "Fint". Order: old-save greeting, pages that have opened, Wardens, towers. At most one on the way in after the very first run. Shown once each (`profile.seen`, owned by `growth.md`). Never more than five in a row; the rest wait for next time.
- Greeting for old saves: the one card of `growth.md` 13.2 ("The islands have risen"), before all gifts. No other.

Keyboard: start on `play`. `play` ↓ `swarm` ↓ `bench`; `play` → `online`; `.mlist` → past the last column goes to `daily`.

### 5.4 The world map

File `screens/cabinet.ts`, class names kept. `.cabgrid` stays 1.55fr : 1fr, gap 2rem. `.case` is now one picture: `position: relative`, full height, no boxes.

**In the picture, back to front:** painted map sky (three flat blues from `skyTop/skyMid/skyLow` of the chosen island, .6 s change) · three drifts of cloud (SVG, 30, 50, 80 s loops, stand still in calm mode) · the path of light · the islands · cloud lids · labels. The far row hangs higher and smaller, so that it reads as depth.

| id | x % | y % | width % | ← | → | ↑ | ↓ |
|---|---|---|---|---|---|---|---|
| cove | 12 | 82 | 20 | – | mill | raincity | – |
| mill | 36 | 86 | 19 | cove | stave | oasis | – |
| stave | 61 | 82 | 19 | mill | aurora | temple | – |
| aurora | 86 | 75 | 18 | stave | begin | garden | – |
| garden | 84 | 51 | 17 | temple | begin | workshop | aurora |
| temple | 60 | 57 | 17 | oasis | garden | clouds | stave |
| oasis | 36 | 53 | 17 | raincity | temple | aquarium | mill |
| raincity | 12 | 57 | 17 | – | oasis | forge | cove |
| forge | 13 | 27 | 15 | – | aquarium | – | raincity |
| aquarium | 37 | 24 | 15 | forge | clouds | – | oasis |
| clouds | 62 | 28 | 15 | aquarium | workshop | – | temple |
| workshop | 86 | 18 | 18 | clouds | begin | – | garden |

- x, y = middle of the picture in % of `.case`. Width in %, but never more than `.30 · height / .875 · (width / 18)`. Checked with the longest English names at panes of 470 × 290 to 1180 × 860: no name lies over another name.
- Neighbours are written out as `data-left` and so on. "–" = stays. From `begin` and everything else in the detail, `data-left` leads back to the chosen island.
- Headings for the three regions stay `h2`, small (1rem, pale, slanted), at the left edge over each row: y 68, 41, 8 %: "The Near Isles" and so on.
- The path: one SVG with eleven curves between the islands in order (control point 6 % under the middle). Behind you: `#a8e6ff`, 3 px, a glow as a second stroke 9 px at .25, dashes run slowly forward. Ahead: 2 px dots at .25.

**An island** is `button.niche.isle[data-k=<id>][aria-pressed]` with `.box` (the picture `islands/<id>.webp`), `.em` (star over it), `.nst` (three stars for the chosen difficulty), `.np b` (name on an ink plate, over the lowest third). `data-auto` on the one you should play next. Every picture bobs 4 px, 5–8 s, own phase (not in calm mode).

| state | class | looks |
|---|---|---|
| hidden in cloud | `locked` | dark blue silhouette (`brightness(.3) saturate(.5)`) behind two clouds; no name, no stars. Can be chosen: the detail says "Hidden in cloud. Save the island before it, and the clouds lift." |
| open, not saved | | full colour, star over it is an empty outline |
| next (first open and unsaved) | `upnext` (`.next` belongs to the wave card) | as open, the outline pulses 1.4 s, path in front of it bright |
| saved | `saved` | star lit `#fffbe6` with a glow, the far side of the path lit |
| chosen | `sel` | scale 1.08, yellow edge as ink line (drop-shadow ×3), name plate in `--lamp` |
| today's | `daily` | small comet sign at its left |
| waking | `waking` | once, when you come back after having opened it: the two clouds slide apart (1.1 s), colour comes back (.5 s), name writes itself, `map_wake` sounds. 1.8 s altogether; any key finishes it. "The clouds are lifting" / "Skyene letter" is read out by `aria-live` |

Several opened at once (friends): one after the other, .5 s apart.

**Detail (right pane).** Structure and selectors as today, new order:

| row | content |
|---|---|
| picture | `.bigpic`, `previews/<id>.webp`, 16 : 9, slanted foot. Over it name (2.5rem) and subtitle |
| blurb | max 46 characters a line |
| three facts, one line | waves · gates on the ground · gates in the air (wing sign of `monsters.md` §12.1); the wonder's name with its sign |
| who comes | faces of up to six monsters, 2.25rem, flyers with the wing badge |
| difficulty | `.pickd .dopt[data-k=d<difficulty>]`, three or what `growth.md` gives, stars under each |
| kind of game | `.seg`: campaign, endless |
| foot `.go` | `[data-k=hero]` face and name · `[data-k=hand]` eight small tower signs, 1.75rem (from the ninth tower on, `opens`) · `[data-k=begin]` |

`hand` warns with a coral edge when `advise` finds no tower in it against the air and the island has flyers; the line under says so (5.5). On the daily island `hero` and `hand` are shown but fixed.

### 5.5 The hand of eight

New `screens/hand.ts`, `HandScreen(f, back)`. Opens from the map (`hand`), from the lobby and from the Armoury. Rules (suggestion, memory, daily hand): `towers.md`/`growth.md`.

```
← Your hand                                          ★ 3/41  ✧ 220
  Eight towers go with you. The rest stay at home.
 [1][2][3][4][5][6][7][8]        .handbar, plates 6.5rem, gap .5rem
 ┌ .picks: 24 cells, minmax(6.5rem,1fr) ─────┐ ┌ .detail 22rem ─────┐
 │ stone light | fire | frost | storm | wild │ │ picture, name      │
 │ (small headings, towers in their order)   │ │ air / ground, mark │
 │                                           │ │ two lines of text  │
 └───────────────────────────────────────────┘ │ mastery ◆◆◇◇◇      │
 line of advice                                 │ [Suggest] [Take]   │
```

- Cell `.pick[data-k=<tower>][aria-pressed]`: the tower's picture, name, a stripe in its element's colour, the wing and/or foot badge top right. Not yet learned: silhouette with the price in stardust, press → its page in the Armoury.
- Slot `.hslot[data-k=h0…h7]`: number, picture. The star `hammer4` (The Ninth) gives a ninth slot `h8`; until then it is a dashed outline with a small star that leads to the Constellations. Empty: dashed line. The order in the hand is the order in the build menu; arrow + hold, or drag, moves a plate.
- Press an unpicked cell: goes to the first empty slot. Press a picked one: leaves the hand. **Hand full:** the cell lifts (`held`), the focus jumps to the bar, text `hand.swap`; press a slot and they trade places; back puts it down.
- `[data-k=suggest]` fills the hand for the chosen island; plates fly in, .25 s. `[data-k=take]` keeps it and goes back.
- Advice, one line, the first that is true:

| when | EN | NO |
|---|---|---|
| flyers come, nothing reaches the air | Nothing here reaches the air. On {name}, something will be up there. | Ingenting her når opp i lufta. På {name} kommer det noe der oppe. |
| fewer than two hit the ground | This hand looks mostly upward. The road goes past below. | Denne hånda ser mest oppover. Veien går nedenfor. |
| three or more of one element and no stone light | A lot of {element}. Some of them like {element}. | Mye {element}. Noen av dem liker {element}. |
| else | This will do nicely. | Dette blir bra. |

| key | EN | NO |
|---|---|---|
| hand.title | Your hand | Hånda di |
| hand.sub | Eight towers go with you. The rest stay at home. | Åtte tårn blir med. Resten blir hjemme. |
| hand.take, takeN | Take these eight · Take these {n} | Ta med disse åtte · Ta med disse {n} |
| hand.suggest | Suggest a hand | Foreslå en hånd |
| hand.swap | Swap it for which? | Hvilket vil du bytte ut? |
| hand.daily | Today's hand is already dealt. | Dagens hånd er delt ut. |
| hand.unknown | Not learned yet. {n} stardust in the Armoury. | Ikke lært ennå. {n} stjernestøv i Våpenkammeret. |

Everybody starts with four towers (`growth.md` 6.1). With eight or fewer known the hand is all of them, and **nothing about hands is shown anywhere**: no row on the map, no page, no word in the lobby. With the ninth it opens, with a gift on the title screen. The first line of advice (nothing reaches the air) stands on its own under the facts of the island until then, with `[data-k=armoury]` beside it once that is open.

### 5.6 The Armoury

New `screens/armoury.ts`, menu item `armoury`. Prices, steps, rules and all texts: `growth.md` 6. Here the page:

- Left `.towers`: four rows (the tiers), six cells each, minmax(6.5rem, 1fr), row heading small: "From the start", "After one island" and so on from `armoury.after`. Cell `.tower[data-k=<tower>]`: the tower on a slab of cloud, name, five small lights. Learned = full colour · open = dark outline with price · closed = fainter outline, no price. What you can afford has a soft edge of light.
- Under the rows, after a gap of 1rem, one wide cell `[data-k=embla]`: a nest with an egg that moves a little every 7 s. Bought: it cracks (1.2 s), a snout, then Embla's page.
- Right `.detail` 22rem: the tower large and turning (`Showcase` view `'tower'`, new, in the `.jarfig` rectangle; the picture on low quality) at the step that has focus, air/ground signs, element, one line, then `[data-k=learn]` or the five steps `.mstep[data-k=m1…m5]` (awakening, two ways, regalia, signature, masterwork), 3.25rem each, on a vertical line: diamond with number, name, text, price. Done = gold, next = bright, later = pale; of what is later only the name stands there until it is pointed at. Step 2 opens two plates side by side `[data-k=way-1|way-2]`, free to change; with step 5 both are lit. `[data-k=goal]` pins the goal.
- Buying: hold .5 s (`.holdable`) or Enter; stardust pours from the wallet into the tower, which fills from the foot up in .8 s.

### 5.7 The Constellations

`screens/bench.ts`, same file, new picture. Figures, 45 stars with positions, rules and texts: `growth.md` 8. Here the page:

- `.benchgrid` `1fr | 22rem`. Left the map, a square as large as the height allows, centred: navy `#101a4a`, painted milky way, thin circles of an astrolabe in `#33439a`. Lines are one SVG under the buttons, and under it the drawing of each figure. The Pole Star in the middle is `GLYPHS[0]`, 2.5rem, always lit.
- Figures with a star that can be lit now or soon are drawn in full; the others are `.far`: outline .3, no prices, no names, in full as soon as the pointer, the focus or a finger is on one of their stars. All 45 buttons are always there. `suggest` has the focus the first three times (`growth.md` 8.5).
- A star is `button.tool[data-k=<id>][aria-pressed]` at `left: x·100 %, top: y·100 %`, hit area 2.75rem, drawn `8 + 2.2 · cost` px at a map of 1000. All are siblings in the table's order.

| state | looks |
|---|---|
| lit | white core, glow in the figure's colour, line to the one before filled with light |
| can be lit | ring that breathes, 2.4 s |
| too few stars, or the one before is dark | ring, pale |
| one of the two ends | eight points, gold; dotted line with "or" between them |

- Right: what is chosen or pointed at (name, text with the numbers bold, price, for your Warden or the whole team), then `[data-k=buy]`. With mouse, keys and pad pressing the star itself lights it or puts it out; with a finger the first tap chooses and the button does it. At the bottom `[data-k=suggest]` and `[data-k=reset]` (Put all out, asks once).
- Lighting: the star flies from the wallet (.35 s), the line fills (.3 s), its note. A figure with one end lit: its drawing shines for 1 s, chord.
- The test that clicks `.tool:nth-of-type(2)` changes to `.tool[data-k=bow1]`: the second star cannot be lit before the first.

### 5.8 The Wardens

`screens/hero.ts`. `.herogrid`: `13.5rem | minmax(14rem,1fr) | minmax(22rem,30rem)`, gap 1.5rem.

- **Left** `.figs`, two columns, five rows, gap .5rem: `.figbtn[data-k=<hero>]`, 6.5 × 6.25rem, face, name, level in a diamond. Exactly ten buttons. Locked: silhouette in the hero's colour and what remains ("12 of 100"). Order: linnea saga rune tinn flint naal tora embla ylva ravn.
- **Middle** the live figure on a round stone `slab` with its tower of sky behind, instead of the bell jar. `.ribbons [data-k=c0…c3]` under. While an ability has focus, the stone becomes a 12 u piece of road with three slimes and the ability is played in a loop, 2.6 s, with its real effect and shape (`heroes.md` §10). One scene, one camera: pitch 38°, 11 u away.
- **Right**, one page with three tabs (`role=tab`, `[data-k=tab-a|tab-t|tab-o]`): **Abilities / Evner · Talents / Talenter · Outfits / Drakter**. The last two appear with that Warden's level 4; before that there are no tabs, only the abilities.

| tab | content |
|---|---|
| head, always | name 2.75rem, title, one line of text, `.rates .pips` (five), weapon and its elements |
| Abilities | four rows `.abil[data-k=ab-a\|ab-b\|ab-c\|ab-r]`, 4.5rem: key as the player has it bound, ink icon, name, two lines, seconds. The great one on a yellow plate with its picture |
| Talents | the ladder 1–20 as a slim row with diamonds at 4, 8, 12, 16, 20; under each the choice `[data-k=t4-0\|t4-1 …]`, locked ones readable but pale. Texts `hero.mastery`, `hero.toNext` and so on: `growth.md` 9. The Night Horde's number beside it, small, with a moon |
| Outfits | three plates `[data-k=o0\|o1\|o2]` with the figure's colours as slanted stripes; the figure changes at once |

- Foot: `[data-k=take]` **Take {name}** / **Velg {name}**. Locked: what it needs instead, for Embla a way to the Armoury, and under it once for each `[data-k=borrow]` **Borrow for one run** / **Lån for én runde** (`heroes.md` 1.3; not before an island is saved).

### 5.9 Bestiary

`screens/drawer.ts`. `.drawergrid` `1fr | 22rem`. Left: five families as rows (`monsters.md` §1), each with a heading and its colour, `.cell[data-k=<enemy>]` 6.5rem. Bosses in a row of their own, twice as wide. Unseen: silhouette and "?" · seen, not yet written in: picture in one ink colour, "{n} more, and it goes in the book" · written in: full colour. Flyers carry the wing badge.
Right, as a page of a book with a slanted head: portrait on the monster's own background, name, one line, then **Weak to / Svak mot** and **Tough against / Tåler** as element signs, health, pace, what it does, how many you have felled. Bottom line: crowned ones seen.

### 5.10 Feats

`.board ul`, cells minmax(19rem, 1fr). Which, and what they give: `growth.md` 11. Each a crest (shield cut slanted, `mark()` or the feat's sign in it), name, text, bar for those that count, and the reward in stardust on the right. Done = gold and lit; the last done first, then the nearest ones.

### 5.11 Lobby

`.table` 20rem | 1fr | 22rem. Left: the island (`islands/<id>.webp` bobbing, name, difficulty, mutators), host changes it with a button that opens the map in `choosing` mode. Middle: four round stones in a half circle, a live or painted figure on each, name ribbon in the player's colour, ready sign; empty stones glow faintly: "Room for one more" / "Plass til én til". Right: your Warden `[data-k=hero]`, your hand `[data-k=hand]`, room code and link, the switch for strangers, ready.
Under the stones the **team line**, from all hands together:

| when | EN | NO |
|---|---|---|
| nobody reaches the air and flyers come | Nobody brings anything for the air. | Ingen har med noe mot det som flyr. |
| somebody alone does | Only {name} reaches the air. Be nice to {name}. | Bare {name} når opp i lufta. Vær grei mot {name}. |
| three or more the same Warden | {n} of the same Warden. This will be loud. | {n} av samme vokter. Dette blir bråkete. |
| else | Together you have {n} kinds of tower. | Til sammen har dere {n} slags tårn. |

Needs each seat's hand in the lobby message: field owned by `growth.md`/`towers.md` (`Seat.hand: TowerId[]`).

### 5.12 Pause, settings, help, invite, photo

- **Pause**: `.pause` 21rem | rest. Right: the run so far: your four abilities, blessings, the hand with what stands on the island, the Hearth's three steps. Names as in 1.3.
- **Settings**: tabs as today; new page **Fighting / Kamp** from `controls.md` §15.1, first after the general one. Round signs for on and off instead of fuses and switches (class `.fusebox` stays).
- **How to play**: seven plates with new ink drawings: road and Hearth · aim with the hand · four abilities · build on a site · repair · blessing · wonder. Texts 1.3 and `controls.md`.
- **Invite**: paper plate, the logo, island picture, who asks, the code. Title "{name} is holding a place for you" / "{name} holder av plass til deg".
- **Photo**: frame is ink and paper, bottom left the island's name, bottom right the small logo. No frame line of wood or glass.

### 5.13 Result

`.rwrap` 1.55fr | 1fr, comes in over the last picture of the scene (2.5, 2.6), which goes on moving: a saved island turns slowly in morning light; on defeat empty cloud, where one star rises.

| left | right `.gains`, 22rem |
|---|---|
| title "The island is saved" / "The island sank", 4.5rem, slanted | the blocks of `growth.md` 10.2, one under the other: |
| three stars 7rem: each falls, lands, rings (`star` with `crystal`) | **stardust**: lines one by one, the sum beside them, the dust flies to the wallet |
| one line of what the next star needs | **your Warden**: face 4rem, level in its diamond, bar |
| `.report` table: waves, monsters, flyers felled, built, Hearth left | **what now**: **one** large plate `[data-k=step]`, a button to its page |
| who did what (co-op): four faces, one thing each was best at, level | `[data-k=more]` **More** / **Mer** with a number, folded |

After the very first run only title, stars, stardust and the one plate (`growth.md` 10.2).

Foot `.foot`: `[data-k=again]`, `[data-k=next]`, the way to the map and the sharing button with the keys they have today. Focus on `next` after a victory, on `again` after a defeat.
**Poster** 1600 × 900: the island (`islands/<id>.webp` at 900 px, morning sky, or clouds with a lone star), name in Dela Gothic 104 px, stars, wave and time, faces of the team in their colours on a slanted band, logo bottom right 420 px. No frame.

### 5.14 The loading page (`src/door/`)

What everybody sees first. Night sky, the map's twelve islands dark, and they light up one by one, in order, as their pictures arrive. The path between them lights with them. In front, in the lower middle, the Hearth's cradle with a star that grows.

- **`SKY_ART`** replaces `CABINET_ART`, same canvas 1000 × 860, same rectangle for the rooms (92, 140)–(908, 740): sky in four flat bands `#0c1330 #16245c #2a3f8c #5a6fc0`, 70 stars, milky way as a cut shape, clouds along the bottom in two tones, eleven path curves `.d-way[data-i]` at .2 opacity.
- **`.d-rooms i[data-l=<id>]`**: x, y, width of 5.4 inside that rectangle, height = width × .875. First a silhouette: one shape in `SKY_ART`'s `<symbol>` (flat top, root of three points), mirrored on every other one, `#1d2c6e`. When `hang('islands/<id>.webp', url)` comes: picture fades in .35 s, a star over it lights, `.d-way` to it goes to 1. `hang()` listens to `islands` instead of `previews`; `previews` come after and light nothing.
- **`HEARTH_ART`** replaces `LAMP_ART` (300 × 470): the cradle of two claws on a stone; `.d-flame` = the star, scale `.45 + .55·p`, `.d-pane` = its glow, opacity `p`. At p 1 it goes white for .15 s, `lamp_up` if sound is allowed.
- **`DRAKE_ART`** replaces `MOTH_ART` (100 × 80): a small dragon in silhouette with a lit eye, circles the star in 6.5 s, wing beat .5 s. After 90 s without progress it lands on the cradle and sleeps.
- `open()` zooms into the island of the level as today: 1.1 s, clouds from both sides over the last .3 s, and the game's own cloud sea takes over.
- Calm mode or `prefers-reduced-motion`: no dragon, no drift, fades only.
- `src/door/art.ts` is 5.1 KB today; the new drawings may take 9 KB (stars as one path of tiny squares, islands as one `<symbol>`). The door stays one request.

`NAMES` = the twelve names in 4.0 (`tests/door.test.ts` compares).

| WORDS | EN | NO |
|---|---|---|
| core | Climbing above the clouds | Klatrer over skyene |
| islands (new) | Lighting the islands | Tenner øyene |
| previews | Counting the islands | Teller øyene |
| heroes | Waking the Wardens | Vekker vokterne |
| pests | Listening for monsters | Lytter etter monstre |
| level | Finding {n} | Finner {n} |
| swarm | Letting the night in | Slipper inn natta |
| code | Feeding the dragons | Mater dragene |
| place | Raising {n} | Løfter {n} |
| paint | Mixing the sky | Blander himmelen |
| unpack | Hanging up the stars | Henger opp stjernene |
| lamp | Lighting the Hearth | Tenner Stjerneilden |

| SAY | EN | NO |
|---|---|---|
| tagline | Keep the fire lit. The island hangs by it. | Hold ilden ved like. Øya henger i den. |
| slow | The line is slow. The islands are not going anywhere. | Linjen er treg. Øyene ligger der de ligger. |
| enter, enterSub, loading, trouble, again | as today | som i dag |

| LABELS, 5.2 s each | |
|---|---|
| Do not lean over the edge. It leans back. | Ikke len deg over kanten. Den lener seg tilbake. |
| The monsters only want to get warm. So did the last lot. | Monstrene vil bare varme seg. Det ville de forrige også. |
| Twelve islands. The thirteenth sank, and we do not talk about it. | Tolv øyer. Den trettende sank, og den snakker vi ikke om. |
| The Hearth must not go out. Everyone remembers why. | Stjerneilden må ikke slokne. Alle husker hvorfor. |
| Goblins steal spoons. Nobody has seen them eat soup. | Goblinene stjeler skjeer. Ingen har sett dem spise suppe. |
| The stars are genuine. One of them is yours. | Stjernene er ekte. Én av dem er din. |
| Dragons are warm to the touch. Do not test it. | Drager er varme å ta på. Ikke prøv. |
| Lost and found: one spear, one shadow, several sheep. | Hittegods: ett spyd, én skygge, flere sauer. |
| The night guard is new. So was the last one. | Nattevakten er ny. Det var den forrige også. |
| Tower doors open inwards. This has been discussed. | Tårndørene går innover. Det har vært diskutert. |

**Between islands** (`screens/loading.ts`, `.lback .llabel`): `previews/<id>.webp` full screen with a slanted ink foot, name 4.5rem, blurb, `mark()` 4rem bottom right whose star fills with the progress.

### 5.15 Night Horde's first page

Owned by `horde.md`. Should it be silent: the six arenas lie in an arc under a large moon, same buttons as on the map, pictures `swarm/<id>.webp` cut as islands, at x, y, width %: meadow 14, 70, 20 · pines 31, 47, 18 · fells 50, 36, 18 · dunes 69, 47, 18 · cinders 86, 70, 20 · attic 50, 78, 22. Left and right go along the arc; up from attic is fells, down from the arc is attic.

### 5.16 Small screens

| | |
|---|---|
| up to 760 px wide | the map becomes a strip that scrolls: islands at x 27 % and 73 % in turn, width 44 %, each .62 picture heights below the last (1026 px high at 328 wide), newest in view. The detail slides up from below as a sheet, 62 % of the height, when an island is chosen; its `begin` is always visible |
| Wardens | `.figs` a row that scrolls sideways (4.75rem each), figure 34 vh, tabs under |
| hand, Armoury | cells minmax(5rem, 1fr), detail as a sheet; `.handbar` stays at the top, 2 × 4 |
| Constellations | one figure at a time, arrows at the sides |
| up to 460 px high (phone lying down) | names on the map in one line, no stars under them; blurb hidden; `.mlist` icons only, names for screen readers |

### 5.17 Selectors tests and tools rely on

Kept: `.niche` (12) and `.niche[data-k=<level>]` · `[data-k=play|online|swarm|swarm-online|bench|drawer|badges|how|settings|daily]` · `.duo .lead` 2, `.duo .pals` 2 · `[data-k=hero|begin|create|name|join|invite|resume|quit|act|next|again|g-guard|g-swarm]` · `.report` · `.tool` (45) · `.cell[data-k=<enemy>]` · `.foot [data-k=next|again]` · `[data-k=f-saga|box|errands|album|vows]` (ids, whatever the texts say).
Changed: `.figbtn` 6 → **10** (`tools/e2e.mjs`), `.tool:nth-of-type(2)` → `.tool[data-k=bow1]`.
New: `[data-k=armoury|hand|weekly|suggest|take|learn|goal|way-1|way-2|reset|buy|gift-ok|borrow|step|more]`, `.pick` 24, `.hslot` 9, `.tower` 24, `.mstep` 5, `.wallet`, `.niche.waking`, `[data-k=tab-a|tab-t|tab-o]`, `[data-k=ab-a|ab-b|ab-c|ab-r]`.
The tools that click through the menus start with the save `tests/golden/saves/full.json`, where every page is open; one more walk with `fresh.json` looks at what a newcomer meets.
`tools/menus.mjs` takes a picture of every page above at 1280 × 720, 390 × 844 and 844 × 390, both languages on title, map and Armoury.

---
## 6. Music and ambience

The melodies, keys, tempos, forms and levels are good and stay. What changes is the toy: a music box and a toy piano inside a walnut cupboard. Now the game has a voice of its own, **struck crystal**, and it sounds outdoors.

### 6.1 The crystal (`src/audio/dsp/instruments.ts`)

`InstId` **`crystal`** takes the place of `mbox`: same range, step, release, loudness (`lo 60, hi 103, step 4, hold false, a 0, r .5, touch .5, lufs −19`), new recipe. Partials over the note f (ratio, strength, seconds to −60 dB):

| 1 | 2.005 | 2.76 | 5.40 | 8.93 |
|---|---|---|---|---|
| 1 · 1.7 | .34 · 1.1 | .26 · .7 | .11 · .28 | .04 · .12 |

Attack 3 ms (no click), a breath of band noise at 3 f, strength .02, 40 ms. Left and right ±2.5 cents apart. Over 1.6 kHz fundamental −4 dB, so that it never gets sharp. Above 9 kHz nothing.
It should sound like a wine glass touched with a small mallet, and never like a toy. It is played in quick runs when something is built, learned or picked up, so it must not ring longer than this. Reference: d5 f5 a5 at 104 bpm, no note louder than the next by 1.5 dB.

Replaced, notes untouched:

| where | was | now |
|---|---|---|
| `theme.ts` menu lead `mbox`, workshop lead `mbox` and its `sig` | mbox | crystal |
| `norden.ts` cove `mbox` and part `buoy`, stave `mbox`, aurora `mbox` | mbox | crystal |
| `norden.ts` aurora part `pulse` (sixteenths) | mbox | celesta, g × .9 |
| `impossible.ts` aquarium `mbox`, clouds `mbox` | mbox | crystal |
| `night.ts` attic `two` | mbox | crystal |
| every other `'mbox'`: single notes and runs in `music.ts` (115–201), `effects.ts` (129, 135, 207, 237), `swarm.ts` (55–99), type and recipe in `instruments.ts` | mbox | crystal: one search and replace |
| `theme.ts` menu and workshop lead `toy` | toypiano | harp, g .55 |
| `faraway.ts` raincity lead `toy` | toypiano | vibes, oct 12, g .42 |
| `night.ts` attic `cross` | toypiano | celesta |

The keys `mbox` and `toy` in the forms (`A:mbox`) may stay, they are only names; `inst` is what counts. `mbox` and `toypiano` are then unused: take both out of the list, which pays for the crystal. **`button` stays** with its id: it is the ring of coins and light hits, heard as metal, and `tests/audio.test.ts:155` listens for it.

### 6.2 Rooms (`src/audio/dsp/ir.ts`)

`RoomId` `'cabinet'` → **`'sky'`**: open, high, soft; no wood, no first wall. The line that rings the case goes.

```ts
sky: { len: 1.9, pre: 0.022, build: 0.16, tail: 0.75,
  rt: [[90, .7], [180, 1.0], [360, 1.5], [720, 1.9], [1440, 1.9], [2900, 1.5], [5800, .9], [10000, .45]],
  early: [[.023, .34], [.041, .30], [.067, .26], [.112, .20], [.173, .14]] },
```

About 330 KB more than the old one. Used by: menu (`wet` 1 → .8), clouds (`outdoors` → `sky`, wet 1.1 → .9), night-attic (wet .6 → .55). Workshop → `hall`, wet .55. Raincity → `outdoors`, wet .9. `tests/audio.test.ts` line 88: `i:cabinet` → `i:sky`.

### 6.3 Per island

Titles are the names in 4.0 (Norwegian, as now). Key, scale, bpm, form unchanged everywhere.

| scene | leads today | what changes | what it should feel like |
|---|---|---|---|
| menu, "Skyhearth" | mbox, piano, ens | crystal; `dust` (celesta) stays as the sparks; `silver` (ens) .13 → .18; `porch` (steel guitar) out of `H2`, `harp` in | first morning above the clouds |
| cove | fiddle, whistle, reed | crystal as the light on the float; rest as is | a fishing village that went to heaven with its fiddle |
| mill | clar, pizz, flute | `motor` (marimba) → harp, same notes, `lo 57 hi 74`; otherwise as is | wind and bread |
| stave | fiddle, choir, bell | `choir` .14/.30 → .22/.36 | old roofs, older things |
| aurora | celesta, glass | `pulse` as 6.1, `glass` g .6 → .7 | nobody has been here |
| garden | shaku, shami, koto | nothing | the moon listens |
| temple | marimba | `sig` marimba stays, double it with `tongue` at g .35 an octave under | stone that holds its breath |
| oasis | oud | nothing | the market by the well |
| raincity | vibes, rhodes, bass | `comp` (rhodes) g .85 → .6 and `koto` added as arp on 2 and 4, g .35, same chords; room as 6.2 | lanterns and rain, less bar |
| forge | dulcimer, brass | `choir` low pad in `x`, .3 | something large asleep under the floor |
| aquarium | glass, vibes | crystal; nothing else | a sea that sings |
| clouds | whistle, celesta | room | height |
| workshop, "Stjernesmia" | mbox, toy, pizz | crystal, `waltz` (pizz) → harp, `gears` (bass) gets `tongue` on top at g .4 as the anvil, `choir` .26/min .75 → .32/min .6 | the theme of the menu, grown up, in a hall of white stone |
| night-meadow, pines, fells, dunes, cinders | see `night.ts` | titles only: Bålenga, Hviskeskogen, Frostvidda, Syngesanden, Askeheia | |
| night-attic, "Nattslottet" | violin, mbox, marimba, toypiano | as 6.1, `pluck` marimba → harp, `choir` pad .25 in waves from 8 | a waltz nobody is left to dance |

The theme that used to belong to the moth is now **the star's**: in the menu, in the Star Forge, when the Hearth grows, when the island is saved. The four bosses' own music stays; the Ash Dragon borrows `hawkmoth`'s score a fourth down with horns in front until `monsters.md` gives it its own (`BossId` gets `dragon` there).

Loudness: after swapping an instrument measure the scene as `tests/audio.test.ts` does and correct the lead's `g`, not the master.

### 6.4 Ambience (`src/audio/ambience.ts`)

New recordings (made like the others):

| id | kind | recipe | lufs |
|---|---|---|---|
| `falls` | bed, 6 s loop | noise, low-pass 900 → 1400 Hz slowly, low shelf +3 at 120, two slow swells | −34 |
| `crystal_hum` | shot, 3 versions | two crystal partials (f = 392, 440, 523) swelling 1.2 s, fading 2 s, one cent apart | −33 |
| `drake_far` | shot, 2 versions | four slow wing beats (noise 120–500 Hz, .55 s apart) and a small cry, 700 → 480 Hz, far away | −32 |

Taken away: bed `room`, shots `floorboard`, `clock_strike`, `scratch`. Nobody uses them afterwards; remove the recipes.

| scene | beds (day / night) | shots added or changed |
|---|---|---|
| menu | highwind .5 / .5 · wind .35 / .45 · falls .3 / .3 | chime 16–40 s .6 · crystal_hum 20–50 s .6 · flap 14–36 s .5 · drake_far 50–110 s .6 |
| cove | + falls .35 / .35 | whale 60–120 s .35 (the one that passes) |
| mill | + falls .2 | – |
| stave | + falls .25 | crystal_hum 30–70 s, night only .7 |
| aurora | highwind .25 → .4 | crystal_hum 24–60 s .5 |
| garden | + falls .25 | – |
| temple | + falls .6 / .6 | drake_far 40–90 s .5 |
| oasis | + highwind .2 | – |
| raincity | + falls .25 | – |
| forge | as today | drake_far 45–100 s .5 |
| aquarium | as today | the whale follows the passer: every round, not at random |
| clouds | as today | drake_far 50–110 s .4 |
| workshop | highwind .5 / .6 · wind .3 / .35 | chime 14–34 s .7 · far_anvil 16–40 s .5 · crystal_hum 18–45 s .7 |
| night-attic | highwind .6 / .7 · wind .35 / .45 | chime 20–48 s .7 · crystal_hum 18–40 s .8 |
| other arenas | as today | – |

### 6.5 Sounds (`src/audio/dsp/sfx.ts`, `effects.ts`)

`n`, `lufs`, `LIMIT` as the sound each replaces. Pitched ones are played in the scene's key as today.

| id | change |
|---|---|
| `lamp_hit` | as 2.3: glass struck with something soft, 740 and 1108 Hz, .18 s, rate 1 → .7 as health falls. Below half health a second, slightly false partial (× 1.03) |
| `lamp_up` | as 2.4: three harp notes up (the scene's 1, 5, 8) and one bell, a soft whoosh of fire under them |
| `lamp_flare` (Twin Star) | as 2.4: breath in .3 s, then a struck bell on the scene's first note, choir `aah` underneath |
| `lamp_ember` | embers: low crackle, one crystal note that does not die |
| `hearth_run` (new) | 2.5: rising glass over 2.4 s: twelve crystal notes upward over band noise 400 → 3000 Hz, −18 |
| `hearth_out` (new) | 2.6: one glass tone sinking an octave in 1.6 s, −16 |
| `sink` (new) | 2.6: 38 Hz with grinding stones, 4 s, −14, ducks the music −14 dB |
| `map_wake` (new) | clouds part: soft noise, then three crystal notes, −22 |
| `learn`, `master_1…5`, `star_lit star_end star_out`, `dust_tick dust_sum`, `level_up` | what they are: `growth.md` 6.6, 8.5, 10. All tones in them are `crystal` |
| `ui_stamp` | the star lands: crystal instead of wood, same length |
| `gate_soft` `gate_stone` | also for the new styles: `GATE.arch ['gate_stone', .88]`, `skull ['gate_stone', .76]`, `rift ['gate_ice', .7]`, `maw ['gate_stone', .95]` |

Each wonder has its own voice (`MECH` in `effects.ts`; `mech_warn` loses the clockwork tick and becomes five rising crystal taps, same length):

| island | key | sound now |
|---|---|---|
| cove | `tide` | `mech_water`, with five glass notes, one per tide stone, in the warning |
| mill | `gust` | `mech_wind` 1.25 with a groan underneath (voice-like, 140 → 90 Hz) |
| stave | `bell` | as today, and a dragon's answer: brass, falling, .7 s |
| aurora | `icebreak` | `mech_saw` → **`mech_gong`** (bronze, 98 Hz, 3 s), then `mech_ice` |
| garden | `lanterns` | as today, `kalimba` → crystal |
| temple | `sluice` | `mech_stone` .75 → a long breath out through stone, then water |
| oasis | `sandstorm` | as today, a voice in the wind (two formants, 300 and 900 Hz) in the warning |
| raincity | `tram` | bell stays, a short growl behind it |
| forge | `hammer` | as today, and a dragon's snort .25 s after |
| aquarium | `pump` | **`mech_conch`** (shell horn, d3, 1.2 s), whale's answer .5 s later, `mech_bubbles` |
| clouds | `storm` | as today, two wing beats in front |
| workshop | `glue` | molten: low bubbling and a hiss, no slime |
| workshop | `tape` | chain: one heavy jerk, links running away over 1.6 s |

New recordings here: `mech_gong`, `mech_conch`; `mech_saw`, `mech_toy` go (`MECH_LEVEL.workshop` and `testbed` → `glue`).
Horns and wings for what comes flying: `monsters.md` §12.5. Abilities: `heroes.md` §10.

### 6.6 Checks

`tests/audio.test.ts`: one score for every island, every wonder has a voice, rooms keep their energy, beds close their loops, no clicks. Add: `mbox` and `toypiano` are gone from `src/audio`; no scene uses `room`, `floorboard`, `clock_strike`, `scratch`. Memory for one scene with its sounds no more than today + 1 MB.

---
## 7. Order of work, files, checks

### 7.1 Order

Within this file only. Who builds which step and when it may start: `contracts.md` D.

| step | what | depends on | files |
|---|---|---|---|
| 1 | words: 1.3, `tests/words.test.ts` (starts as a list of what is left, ends at zero) | – | `ui/strings.ts`, `door/words.ts`, `content/*` |
| 2 | names and texts of islands and arenas (4.0, 4.15) | 1 | `levels/*/def.ts`, `swarm/stages/*`, `door/words.ts` NAMES |
| 3 | small additions to the kit (3.2), far islands and passers (3.3) | – | `kit/island/*`, new `kit/island/passer.ts` |
| 4 | every island hangs: one `island:` row each (4.1), sides of seas, sky hours | 3 | `levels/*/art.ts`, `swarm/stages/*/art.ts` |
| 5 | Hearth: three places moved (2.2), three steps, `veins.ts`, both end scenes | 3 | `view/hearth/*`, `view/endings.ts` |
| 6 | new things on the land, two islands at a time: cove + mill, stave + aurora, garden + temple, oasis + raincity, forge + clouds, then **aquarium**, then **workshop**; arenas last | 4 | `levels/<id>/*` |
| 7 | pictures: `islands`, `previews`, arenas | 6 (a first set after 4 is good enough to build menus with) | `tools/menu-pics.mjs`, `vite.config.ts` |
| 8 | map, title, loading page | 2, 7 | `ui/screens/{menu,cabinet,loading}.ts`, `door/*`, `style/screens.css` |
| 9 | hand, Armoury, Constellations, Wardens, Bestiary, Feats, result, lobby | 8, and the data from `growth.md`, `towers.md`, `heroes.md`, `monsters.md` | `ui/screens/*` |
| 10 | crystal, room, ambience, sounds | – (can run alone) | `audio/*` |

Steps 1, 3 and 10 can be done at once by three people. Nobody else should be in `levels/<id>/` while step 6 has it.

### 7.2 Done when

| check | passes when |
|---|---|
| `node tools/check-level.mjs <id>`, all twelve | 0 errors, 0 warnings |
| existing tests | green; the balance bot gives the same results on the same seed before and after step 6, except where a new collider moves a monster or a hero (none stands in a road, so monsters do not move at all) |
| `tests/words.test.ts` | nothing found |
| `tests/door.test.ts` | names equal, ten labels under 80 characters, no "!" |
| `tests/audio.test.ts` | 6.6 |
| `tools/e2e.mjs`, `menus.mjs`, `coop-e2e.mjs`, `first.mjs` | with the selectors in 5.17 |
| performance, each island in wave 10 with four players | calls ≤ 180 / 260 / 350, triangles ≤ .6 / 1.2 / 2.0 M, programs ≤ 90 and the same number at the end as at the start |
| by eye, per island | 1: from `beauty[0]` one says "floating island" within a second. 2: from the play camera every road, site and flyer is as easy to see as before. 3: nothing of desk, glass, wood frame, paper or household is left. 4: at night one finds the Hearth at once |
| loading page on a slow line (1 MB/s) | first picture of sky and star within 1 s, islands light in order, no jump when the game takes over |

### 7.3 New names in the code

| where | what |
|---|---|
| `kit/island` | `CRYSTAL_HUES.rose, .gold` · `ROCK_LOOKS.coral, .marble` · `IslandOpts.also, .stand` · `far: number \| {id, lit}[]` · `Islet.pours` · `Island.blaze(k)` · `Passer` |
| `levels/types.ts` | `LevelArt.island?: Pick<Island, 'blaze'>`; `LevelArt.build` context gets `far?: {id: LevelId; lit: boolean}[]` |
| `render/backdrop.ts` | `glow(x, y, z, r, color, k, day?: boolean)` |
| `kit/gates` | `GateStyle` `'arch' \| 'skull' \| 'rift' \| 'maw'` |
| `view/hearth` | `veins.ts`; `END_SHOW = { victory: 5.5, defeat: 6 }` where 2.5 and 2.6 say |
| `door` | `DoorWord` `'islands'`; `SKY_ART`, `HEARTH_ART`, `DRAKE_ART` |
| `game/showcase.ts` | `ShowcaseView` `'tower'` and `'ability'` |
| `ui` | `HandScreen`, `ArmouryScreen`; icons `armoury hand dust isle`; string keys in 1.3, `hand.*` |
| `audio` | `InstId` `crystal` (out: `mbox toypiano`), `RoomId` `sky` (out: `cabinet`), beds and shots `falls crystal_hum drake_far`, sounds `hearth_run hearth_out sink map_wake mech_gong mech_conch` |
| simulation, network, saves | **nothing** from this file but colliders in `land.ts` |

### 7.4 What others must know from here

- `growth.md`: gifts on the title use `profile.seen` as it is. The far islands and the map only read stars.
- `towers.md`: a picture of every tower, 320 × 320, transparent, at level 3 (`towers/<id>.webp`), for hand, Armoury and build menu. Element colours from there.
- `monsters.md`: the wing and foot signs are used on map, hand, lobby, Bestiary.
- `controls.md`: call it "wonder / underverk" in help and hints.
- Nobody lets anything friendly and large fly over an island (3.3).
