# HEROES: the ten Wardens

Design for round four. Guard the Hearth first, Night Horde in section 8. Builds on `docs/ROUND4.md`; buttons and packets are decided in `controls.md`, experience and prices in `growth.md`, the Horde tables in `horde.md`, elements where that file says so. Where a number here meets one of theirs, the one who owns the table wins; what a thing **does** is decided here.

## 0. How to read this

- **u** is one unit of ground, "step" (skritt) in player texts. Speeds are u per second.
- **B** is one basic hit of that hero right now: `bowDamage(w, x)` in `src/sim/heroes.ts` (base damage × blessings × wave growth). All ability damage is a multiple of B, as today. For Ravn B is the whole throw (three knives, 12.6). For Tora B is one pass of the hammer.
- **Width** of lines, paths and bands is half width, from the middle to the edge, as in today's code and in `controls.md`.
- Numbers written `1 / 2 / 3 / 4` are ranks 1 to 4. Rank 0 = not learnt, the button is grey with a **+**. Rank 2 of an old ability equals today's ability. Rank 3 opens the two forms; the number under rank 3 is the number before the form.
- **Forms**: the 24 evolution charms of today keep id and numbers (`v` in `src/content/charms.ts`) unless a change is written here. Names and texts are the ones in this file. They leave the draft.
- `cd` seconds. `r` great ability: seconds of fighting to full charge, kills shorten it (today's rule).
- Air: **both** means it hits flyers and walkers alike; **ground** means `ground: true`; **air** means flyers only.
- Player texts are in tables marked EN / NO. `{x}` is filled from the numbers of the current rank. No exclamation marks.

Assumed from growth.md, change nothing else if it differs: one point per hero level, twelve levels, slot a starts at rank 1 for everybody (a beginner has one button that works at once), r can be taken from level 3, others from level 1, rank 3 needs level 5, rank 4 needs level 8.

**What it does to total strength.** Today a hero has Q and R in full from the first wave. Now: at level 1 to 3 about 15 % weaker than today, at level 5 to 6 equal, at level 12 about 25 to 30 % stronger on crowds and about 10 % on a single target. The balance plan (`contracts.md` F) expects that curve.

## 1. The ten at a glance

### 1.1 Stats (HeroDef)
`dps` is one monster, standing still where that helps, no blessings, wave 1.

| id | name | role EN / NO | speed | range | dmg | period | shot, speed | crit | other | element of the basic attack | melee | dps | P R C Ctl S |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| linnea | Linnea | Archer / Skytter | 6.1 | 11 | 13.2 | .60 | arrow 30 | .16 ×2.2 | ap 2, pierce 0, far aim (3.1) | none | | 27 to 40 | 4 5 2 3 2 |
| saga | Saga | Blade / Sverd | 6.6 | 3.4 | 9.7 | .50 | sword | .08 ×2 | ap 4, three strokes as today | none (light) | yes | 21, arc | 5 1 5 4 2 |
| rune | Rune | Ink mage / Blekkmagiker | 5.7 | 9 | 14.8 | 1.05 | ink 16, seeks | .05 ×2 | ap 99, splash .6 r 1.6 | none | | 19, splash | 3 3 5 5 2 |
| tinn | Tinn | Captain / Kaptein | 5.5 | 10 | 19.5 | 1.28 | bolt 34 | .05 ×2 | ap 6, pierce 3, queue bonus (3.4), knock .35 | none (stone) | | 20, line | 4 3 4 4 5 |
| flint | Flint | Fire spirit / Ildånd | 6.5 | 9.5 | 9.5 | .56 | firearrow 27 | .05 ×2 | ap 1, burn 6.4 for 3 s, 3 layers | fire | | 23 + 19 burn | 5 2 4 3 1 |
| naal | Naal / Nål | Light weaver / Lysvever | 6.1 | 9.5 | 8.8 | .56 | needle 32 | .05 ×2 | ap 3, bounce 2 ×.7 | none (light) | | 21, three targets | 3 3 4 4 5 |
| tora | Tora | Thunder smith / Tordensmed | 5.6 | 9 | 9.5 | .70 to .97 | hammer 20 out, 24 home | .05 ×2 | ap 3, goes through 5 each way, ×.88 per monster, knock .3 on the way out | storm | | 21 (both passes) | 4 3 4 2 5 |
| embla | Embla | Dragon tamer / Dragetemmer | 5.9 | 8.5 | 12 | .50 | the dragon itself | .05 ×2 | ap 1, splash .4 r 1.1, burn 3 for 2 s, 1 layer | fire, or what the dragon has swallowed | | 24 + 3 burn | 4 4 3 4 2 |
| ylva | Ylva | Spear and wolf / Spyd og ulv | 6.5 | 4.6 | 13.5 | .62 | spear | .06 ×2 | ap 5, all in the line, tip ×1.5 | frost | yes | 22, tip 32, wolf 6 | 4 2 3 5 2 |
| ravn | Ravn | Shadow / Skygge | 6.7 | 7 | 3 × 4.2 | .54 | knife 28 | .10 ×2.2 | ap 2, from behind ×1.5 | none | | 26, behind 39 | 5 2 2 4 1 |

Steady aim (`STEADY`, +35 % rate after .4 s standing) belongs to linnea, rune, tinn, flint, naal, tora. Not to saga, embla, ylva, ravn. Tora's steady throw makes the hammer itself 35 % faster.

`HeroDef` gets `melee: boolean`, `steady: boolean`, `air: boolean` (the ordinary attack reaches flyers well: true for all but saga), `role: L`, `behind?: number`, `home?: number`, `tip?: number`, `abilities: [AbilityId, AbilityId, AbilityId, AbilityId]`, `unlock: HeroUnlock`. Every `hero === 'saga'` in `sim/heroes.ts`, `sim/mods.ts:36,48`, `sim/bot.ts:62,82`, `sim/move.ts:61`, `view/heroes.ts:39,43` becomes `HEROES[h.hero].melee` or a lookup by hero.

### 1.2 The verbs. No two in a column are alike
| | a · right button | b · Q | c · E | r · R |
|---|---|---|---|---|
| linnea | **root** one and its neighbours | **rain** on a place | **mark** one for everybody | a stag **runs down** the road |
| saga | **dart** through | **launch** into the air | **catch** and send back | **whirl** |
| rune | **wall off** with a line | **gather** in a point | **rewind** three seconds | **signs fall** |
| tinn | **push** back | **haul down** flyers | **command** the towers | **hold** the road |
| flint | **set off** what burns | **run** and leave fire | **lure** away from the road | **ignite** all around |
| naal | **pull** one to her | **link** several | **tie** herself to a tower | **mend** |
| tora | **plant** and call home | **temper** a tower | **place** a lightning rod | **fell** everything that flies |
| embla | **carry off** | **sweep** with breath | **swallow** an element | **ride** |
| ylva | **leap** onto | **seize** with the wolf | **frighten** | **freeze** a place |
| ravn | **step** and leave a copy | **swap** places | **blind** | **multiply** |

### 1.3 How they are opened
Exactly one way each. The hero page always shows the next one and what remains. Derived from the profile, never stored, except Embla, who is bought.

| hero | `unlock` | text EN | text NO | when, for a normal player |
|---|---|---|---|---|
| linnea, saga, rune | `{kind:'start'}` | | | |
| tora | `{kind:'stars', n:4}` | 4 stars | 4 stjerner | second island |
| flint | `{kind:'stars', n:7}` | 7 stars | 7 stjerner | third or fourth island |
| tinn | `{kind:'stars', n:10}` | 10 stars | 10 stjerner | fifth island |
| ylva | `{kind:'flyers', n:100}` | Fell 100 flying monsters. {n} to go. | Fell 100 flygende monstre. {n} igjen. | after 4 to 6 runs |
| embla | `{kind:'dust', n:350}` | 350 stardust in the Armoury | 350 stjernestøv i våpenkammeret | when saved up for, about the sixth run |
| naal | `{kind:'stars', n:18}` | 18 stars | 18 stjerner | after the eighth or ninth island |
| ravn | `{kind:'unhurt', n:1, stars:20}` | 20 stars, and one island won on Proper without a scratch on the Hearth. | 20 stjerner, og én øy vunnet på Ordentlig uten en ripe i Stjerneilden. | the one to be proud of |

- `flyers` = sum of `profile.kills[e]` over every enemy with `alt > 0`, old kills counted. `unhurt` = number of islands where `stars.proper === 3` or `stars.infestation === 3`; Ravn needs one of them **and** 20 stars, and the line shows only what is still missing. Opening one while the title screen is not up waits for it: shown as a gift, one at a time.
- Nobody loses anybody: the heroes an old save had under the old thresholds are written into `profile.bought` when it is moved (`growth.md` 13). `heroOpen(p, id)` = `bought` has it, or the rule above holds.
- `dust`: bought heroes live in `profile.bought: HeroId[]`. Price is growth.md's to move; keep it at about six runs' income.
- **Borrow for one run** (`Borrow for one run` / `Lån for én runde`): every Warden that is still closed can be taken along **once**, on an island that already has a star. The button stands on the hero page under the line that says how the Warden is opened. Taking it writes the id into `profile.borrowed: HeroId[]` when the run **starts**; stars and dust count as always, mastery is kept and waits. Then the button is gone. Under it: `Just this once, to see how it feels.` / `Bare denne ene gangen, for å kjenne etter.`
- Co-op: each player brings their own heroes. Two of the same hero are allowed, as today.
- The daily island lends out the hero of the day (`HERO_IDS[day % 10]`) to everybody, opened or not. That is also the trial.

## 2. Rules they all share

### 2.1 Aim shapes
`self place line cone path cross unit tower road global`. The function `landing()`, who is inside (`hits()`), the drawing and the automatic place are in `controls.md` 7 and 9. The rows it asks for, one `ShapeSpec` per ability, are in section 9.2 here. A point beyond reach is pulled back to the edge; `unit` and `tower` refuse (`denied`, why `target`) when there is nobody, everything else always works.

### 2.2 States an ability can put on a monster
| state | helper to write | what it is | bosses | flyers |
|---|---|---|---|---|
| held (root) | `root(m, dur, boss?)` | speed 0, can still bite, throw and heal | slowed to 60 % instead, same time. Ice roots and the Bramble Wall pass their own: 65 % for 1.5 s and for 1 s | stay up, stand still |
| lifted | `lift(m, dur, dmg, r)` | thrown up in an arc to alt 2.4, cannot act, lands with damage. Falcons and everything else that hunts only the air may take it (`inAir(m)` in `states.ts`, `towers.md` 5) | not lifted: stun .25 s and +50 % of the damage | tossed, then hauled down for 1.2 s |
| down | `bringDown(m, dur, pace = .4)` | flyer at alt .3 (`EF.LOW` in monsters.md), goes on toward the Hearth at 40 % speed (a Wind Shrine passes .6) in a straight line, soldiers do not stop it; a wyvern's armour is halved, a balloon lets go of everybody at once | at most 2 s, then immune 12 s | that is what it is for |
| turned | `confuse` as today | walks back the way it came | not turned, slowed to 70 % | fly back |
| lured | `lure(m, x, z, dur)` | leaves the road and goes to the point at 70 % speed, stands there, then walks back to the road where it left it | not lured, slowed to 80 % | circle the point at alt |
| blinded | `blind(m, dur)` | cannot throw, jam, steal, heal, shield, call or dig | own tricks are put off by 1.5 s, once per cast | same |
| hunted | `huntT, huntBy, huntK` | takes more from everybody, always seen | full effect | full |
| put back | `putBack(m, dist, share?)` | moved back along its road, flyers along their own line | 25 % of the distance (a Wind Shrine passes bosses .12, heavy ones .4; a Portal moves bosses 2.0 u, never more) | same |

Rules that hold for all of them, so that four players cannot juggle one monster for ever:
1. Held, lifted, down, turned and lured share today's falling series: each new one within 6 s lasts ×.62, and `cc` of the monster applies.
2. A monster that has been put back more than 4 u by one cast can be put back only 35 % as far for the next 6 s, by anybody.
3. **No hero ability ever brings a monster nearer the Hearth** than it was when it was hit (measured along its road). `Full Stop` is the one old exception, and only within its own circle.
4. Lifted and down monsters can be hit by **everything**, both what reaches only air and what reaches only ground.
5. `INSIDE` and `FRESH` monsters cannot be touched, as today.
6. **More damage from everybody** (Hunter's Mark, Taut Thread, Blackout, brittle armour, Backs Turned, Caught in the Air, Heavy Chain, a tower's curse, a reaction): the largest counts in full, each of the others with half of its extra, and the sum is never over ×1.8, on bosses ×1.5. One function, `taken(w, m)` (`contracts.md` B1).
7. **Nothing that lasts is on all the time.** The rest after a cast is `max(cd × what the hero has to shorten it, .6 × cd, how long it lasts / .75)`. How long it lasts is the number that `AbilityDef.lasts` names, with form and talent counted. Nothing that fills cooldowns (wells, Full Moon, cards, a friend) brings it under that floor; only what is written in the ability's **own** card, form or talent gives back more (Hunter's Mark, Good as New, Applause, Good Boy). The host keeps the floor in `HeroX.least[slot]` and counts it down one second per second.
8. **What a hero does for a tower is never more pace**, except On My Mark. It is freedom from jams, reach, a hole in the armour, or heavier blows, so that it is felt the same beside a bell as alone. Heavier blows from several sources do not add up: the strongest counts (`TowerX.hard`).

### 2.3 Elements without an element
Five heroes have no element of their own. Three of them **borrow** one: one ability each carries the mark of the nearest tower with an element within 6 u of the hero in the moment of the cast (`AbilityDef.element: 'near'`; none there: no mark). The button in the corner and the preview take the colour of the element while such a tower is near, so that it is seen before the key is pressed. The other two spread what is there. And all five get one weapon mark offered in the first draft of every run (growth.md 3.3).

| hero | rule | text EN | text NO |
|---|---|---|---|
| saga | Gold Seam borrows. The third stroke uses up a mark and hits 60 % harder | Gold Seam takes its element from the nearest tower. Her third stroke breaks a mark and hits harder for it. | Gullsøm låner element av det nærmeste tårnet. Det tredje slaget knuser et merke og treffer hardere for det. |
| rune | Full Stop borrows (marks when it closes). When ink splashes from a fallen monster, its mark splashes with it | Full Stop takes its element from the nearest tower, and ink carries marks along when it splashes. | Punktum låner element av det nærmeste tårnet, og blekket tar merker med seg når det spruter. |
| tinn | Punch Bolt borrows. Bolts crack frozen or frost-marked armour: ap 6 becomes ap 20 there | Punch Bolt takes its element from the nearest tower. His bolts go straight through armour with frost in it. | Dundrebolt låner element av det nærmeste tårnet. Boltene går tvers gjennom panser med frost i. |
| naal | a mark on one linked monster is a mark on all of them | What marks one in the seam marks them all. | Det som merker én i sømmen, merker alle. |
| ravn | a copy left within 3 u of a tower borrows the tower's element | A copy next to a tower borrows its element. | En kopi ved siden av et tårn låner elementet. |

### 2.4 Companions (dragon, wolf)
Five fields on `Hero`: `petX, petZ, petDir, petS, petEl`. `petS`: 0 follows, 1 attacks, 2 carries, 3 holds, 4 swallows, 5 is ridden. `petEl`: 0 none, 1 fire, 2 frost, 3 storm, 4 wild. They cannot be hurt, block nobody, are simulated by the host inside the hero's own step, and are drawn by interpolation like everything else. A guest predicts only the dragon's flight toward his own pointer (same function, `petStep` in `sim/move.ts`), never its bites.

### 2.5 Movement that must be predicted
Dart, run, leap, step and ride move the hero and live in `sim/move.ts` beside `lunge`, so host and guest agree: `castMove(h, l: Landing, ab: AbilityDef, rank, form)` (the landing already knows the point). `swap` is **not** predicted: the guest shows the cast at once and moves when the host says so (at most 120 ms, hidden by the smoke). Landing off walkable ground slides to the nearest walkable point within 2.5 u, as `lunge` does.

### 2.6 Press again
Some abilities can be pressed a second time. `Hero.again` (0 none, 1 a, 2 b, 3 c, 4 r) and `Hero.againT` (seconds left). The same cast command for that slot is then the second press. The button shows a turning arrow and the time left as a ring. Used by: Called Home, Shadow Step, Off the Ground (land early), Gold Seam (talent 8a), Fetch (talent 8a). What can be done twice in a row is **not** a second press but two charges (`aN bN cN` in controls.md), aimed like the first time: Two in a Row, Two of Him, From One to the Next, and the talent Two Clouds.

### 2.7 Worth, as a yardstick for tuning
Rule of thumb used below: holding or putting back an ordinary monster for one second of its walk is worth 1 B. Aim for per second of cooldown at rank 2: slot a about 1.5 to 2 B, slot b 2 to 2.8 B, slot c 1 to 1.5 B (or 12 % on the others), r about 2.2 B per second of charge. Today's Arrow Rain is 2.8, Punch Bolt 2.7, Gold Seam 1.8, the Wild Hunt 2.4.

### 2.8 Dash traits
Base dash 4.4 u in .18 s, ready again after 2.4 s. Five heroes do something with it, five do not.

| hero | trait | text EN | text NO |
|---|---|---|---|
| linnea | the first arrow after a dash counts as steady | The first arrow after a dash is always well aimed. | Den første pila etter et byks sitter alltid godt. |
| saga | the next stroke within .8 s is the third one | Comes out of a dash with the heavy stroke. | Kommer ut av bykset med det tunge slaget. |
| flint | leaves one small fire, r 1.1, 2 s, .35 B per .5 s | Leaves a little fire behind. Mostly on purpose. | Legger igjen litt ild. Stort sett med vilje. |
| ylva | ready again after 1.9 s | Hardly ever out of breath. | Nesten aldri andpusten. |
| ravn | 5.4 u, and passes through monsters, hedges and towers | Goes through things instead of round them. | Går gjennom ting i stedet for rundt. |

## 3. The heroes

Each card: who, basic attack, four abilities, forms, drawing, sound, bot, synergy, figure. Ids in code font are final. Ids of old abilities are today's icon names (`arrowrain`, `goldseam`, ...). Old sounds keep their recordings (section 10).

**All ten figures, in common.** The old six are not rebuilt from nothing: bones, chains, face system, poses and timing stay, and the parts listed under "goes" are swapped. What makes them people instead of toys is the same list for all:
- Proportions: head group ×.90 (a scale on bone `head` with everything that hangs from it), legs ×1.12, arms ×1.05: three heads tall, still readable from play distance. Do it once in `figure.ts`, then look at every pose in the lab: hands at the face (`rune`, `naal` idle) and belt things need the same factors. If it costs more than a day, ship without it; the parts matter more.
- Hands with a thumb and a mitten of three fingers instead of a ball (+90 tris each), soft boots with a heel, cloth with one fold.
- Materials no longer used on heroes: `porcelain paper bark tin birch sulphur`, and patterns `china crack map label tape`. `M.enamel` only on steel.
- Base in menus (`display.ts`): a low round of carved stone with a thin line of light in the player's colour instead of the painted plinth.
- `charms.ts MOUNT` needs four more rows: tora as tinn, embla as linnea, ylva as saga, ravn as linnea, each moved by the difference in `hipY`, `shoulderY` and `neckY`.
- Budget as today: 9 000 tris bare, 11 000 with blessings, coarse 2 600.

### 3.1 linnea · Linnea
**Fantasy.** She hits what the others have not seen yet. · **Job.** Long range, picks out the dangerous one, makes a place wet and slow.

| | EN | NO |
|---|---|---|
| line | Hits what the others have not seen yet. | Treffer det de andre ikke har sett ennå. |
| desc | Grew up where the trees are older than the islands. Counts her arrows, out loud, when nervous. | Vokste opp der trærne er eldre enn øyene. Teller pilene sine høyt når hun er nervøs. |
| basic | **Longbow** · Quick arrows with a long reach. The further away it is, the better she aims. | **Langbue** · Raske piler med lang rekkevidde. Jo lenger unna det er, jo bedre sikter hun. |

**Basic, by hand.** Far aim: crit chance +2 points per u beyond 5, at most +12 at 11 u. Skill: keep your distance, stand still, choose the target yourself.

| slot | id | name EN / NO | shape | numbers, ranks 1 / 2 / 3 / 4 | cd | element |
|---|---|---|---|---|---|---|
| a | `rootarrow` | Root Arrow / Rotpil | line, 12 × .7, stops in the first | 1.2 / 1.5 / 1.8 / 2.3 B; held 1.2 / 1.5 / 1.8 / 2.2 s, also those within 1.7 u (.5 of the damage) | 8 / 7.5 / 7 / 6 | wild |
| b | `arrowrain` | Arrow Rain / Pileregn | place, reach 12, r 3.0 / 3.4 / 3.6 / 4.0 | ten falls of .46 / .62 / .68 / .84 B over 2.6 s, slowed to 70 % | 11 / 10 / 9.5 / 8.5 | wild |
| c | `huntmark` | Hunter's Mark / Jaktmerket | unit, reach 16 | the marked takes 18 / 24 / 28 / 36 % more from everybody for 7 / 7.5 / 8 / 9 s and is seen wherever it goes; if it falls in time, 40 % of the cooldown is given back (under the floor too) | 15 / 14 / 13.5 / 13 | none |
| r | `hunt` | The Wild Hunt / Oskoreia | road | stag from the Hearth outward, speed 15, width 2.6: 8 / 11 / 12.5 / 16 B, stun .9 s | 70 | wild |

- Root Arrow: both. A flyer is held in the air. Bosses are slowed. Shots bend to the hunted one: aim assist radius ×2 for everybody.
- One mark at a time per Linnea; two Linneas on the same monster: the stronger counts.
- Arrow Rain: both. The stag: ground, as today.

| text EN | text NO |
|---|---|
| An arrow that takes root. What it hits stays where it is for {hold} seconds, and so do its nearest neighbours. | En pil som slår rot. Den som blir truffet, blir stående i {hold} sekunder, og det samme gjør de nærmeste naboene. |
| Arrows fall on one spot for {dur} seconds. Monsters below slow down. | Det regner piler på ett sted i {dur} sekunder. Monstrene under sakker farten. |
| Points one out. It takes {k%} more damage from everybody, and it cannot hide. | Peker ut én. Den tar {k%} mer skade av alle, og den kan ikke gjemme seg. |
| A stag of moonlight gallops the length of the road, from the Hearth and outward. Monsters are advised to move. They will not be in time. | En hjort av måneskinn galopperer langs hele veien, fra Stjerneilden og utover. Monstre bør flytte seg. De rekker det ikke. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `thicket` | a | Thicket / Kratt | The roots stay for {dur} seconds as a thicket. Whoever walks through is slower and gets scratched. (dur 5, r 1.9, slow .55, .25 B per .5 s, wild mark each 1 s) | Røttene blir stående som et kratt i {dur} sekunder. De som går gjennom, går saktere og får riper. |
| `threeshoots` | a | Three Shoots / Tre skudd | Three arrows side by side, each {mul%} as strong. (fan ±.3 rad, mul .7, hold full) | Tre piler ved siden av hverandre, hver {mul%} så sterk. |
| `cloudburst` | b | Cloudburst / Skybrudd | Lasts {dur%} longer and covers a wider spot. (today's: dur +.4, r ×1.2) | Varer {dur%} lenger og dekker et større sted. |
| `followingrain` | b | Following Rain / Regn på hælene | Moves along with the monsters under it, and does {dmg%} more damage. (today's: speed 4.5, dmg +.45) | Flytter seg sammen med monstrene under, og gjør {dmg%} mer skade. |
| `moregame` | c | More Game / Flere på kornet | Marks {n} at once, each with {mul%} of the effect. (n 3, mul .65, the others nearest within 6 u) | Merker {n} på én gang, hver med {mul%} av virkningen. |
| `nowayback` | c | No Way Back / Ingen vei tilbake | Once the marked one is below {hp%} of its health, her next arrow ends it. Bosses only feel it very clearly. (hp .18; bosses: that arrow is a crit of ×4, once per mark) | Når den merkede har under {hp%} av helsa igjen, gjør neste pil slutt på det. Sjefer merker det bare svært godt. |
| `herd` | r | The Whole Herd / Hele flokken | Three stags, spread over the roads, each {mul%} as strong. (today's: n 3, mul .5) | Tre hjorter, fordelt på veiene, hver {mul%} så sterk. |
| `frostriders` | r | Rime Riders / Rimryttere | Whatever survives is frozen for {dur} seconds and takes {brittle%} more damage for {brittleT} seconds. (today's: 3, .6, 8; the stag is now **frost** instead of wild) | Det som overlever, fryser i {dur} sekunder og tar {brittle%} mer skade i {brittleT} sekunder. |

**Drawn.** a: arrow with a green `c.trail`; on hit six tapered roots grow up out of the ground (one instanced curved cone, 90 tris each, scale-in .15 s, sink .3 s), `leaf` ×10, `D.STAVES` tinted moss. b: as today, arrows with a pale green tail, `D.ACTIVE` in leaf green. c: a hanging crescent of light above the monster (decal billboard `D.TARGET` upright, slowly turning), thin thread of light from her bow for .3 s. r: `stag.ts` rebuilt: a living stag, body of dark glass with starlight in it, antlers of white light, `stagWake` with `leaf`, `firefly`, `wisp`; in Rime Riders `rime`, `ice6`.
**Heard.** `rootarrow` (bow_long plus a creak of wood, one octave down, .35 s), `huntmark` (two notes on a hunting horn, soft, fifth up), `q_linnea`, `r_linnea` as today.
**Bot.** a on the foremost `heavy`, runner or saboteur within 10 u, else when 2 stand within 1.7. b as today (4 within 9 u, `foresee`). c on a boss at once, else on the strongest with more than 12 B health left. r as today. Keeps 8 to 10 u away.
**Worth, rank 2.** a 3 B + 2.5 s of holding = 5.5 B per 7.5 s. b 25 B on four, per 10 s. c about 10 % on the whole team when used on the strongest. r 154 B.
**Goes with.** Anything with a slow heavy hit: stone-thrower, Sun Obelisk, Tora's hammer, Tinn's bolts. Wild on a place plus fire towers: Wildfire.

**Figure.** Tall for an archer, lean, hood down in the fight, a cape like a leaf. Signature colour moss green with copper hair.
- Goes: `M.bark` and pattern `bark` on forearms, shins, shoes and quiver (the birch-bark toy look); twinflower bells as pea-sized props on a thread (chain `bell`); the drooping gnome peak of the hood (`HP` curve, chain `peak`).
- Comes: pointed elf ears (4 cm beyond the hair, `head({ears:false})` plus two 60-tri leaves, they droop on `sad` and rise on `startle`); a real hood that lies round the neck in two folds and is pulled up in `idle` at dusk levels only; soft leather boots and bracers `#8a5a38` with a silver leaf clasp; quiver of dark leather with tooled silver rim; belt knife; bow of pale ash with silver tips, silver-green string (`M.glow` at .4). The cape keeps its leaf cut, now lined with `#f6e27a`. One braid down the back instead of two at the front, silver rings in it.
- Keeps: face, freckles (drop the comment about birch bark), copper hair, `tint` on braid bow, sash, hood edge, bow grip, fletching. Twinflowers stay as one small sprig in the hair.
- Poses: `a` (.45 s: one knee down, shoots low), `c` (.5 s: two fingers pointing along the arrow, one eye shut, `smirk`), q stays for b, r blows the horn as today. Face: `determined` on a, `proud` after a kill at more than 9 u.

### 3.2 saga · Saga
**Fantasy.** Broken once, mended with gold, and harder for it. · **Job.** Stands in the middle of it. Moves monsters off their feet, protects the towers near her.

| | EN | NO |
|---|---|---|
| line | Broken once, mended with gold, and harder for it. | Knust én gang, lappet med gull, og hardere for det. |
| desc | Fell with an island and climbed back up. Does not talk about the climb. | Falt med en øy og klatret opp igjen. Snakker ikke om klatringen. |
| basic | **The Mended Blade** · Sweeps left, then right, then once from above, which stuns and pushes. She jumps for whatever flies. | **Det lappede sverdet** · Feier mot venstre, så mot høyre, og så ovenfra, som lammer og dytter. Det som flyr, hopper hun etter. |

**Basic, by hand.** As today (`SWING_HIT`, `ABILITY.swing`), but the arc turns to the pointer, not to the nearest. Skill: keep the third stroke for the place where they stand thickest, or dash into it.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `goldseam` | Gold Seam / Gullsøm | path, 4 to 6.5 u, width 1.4 | cut .8 / 1 / 1.15 / 1.4 B on the way, bursts after .7 s for 2.0 / 2.6 / 3.0 / 3.8 B | 9 / 8 / 7.5 / 6.5 | borrowed (the cut marks) |
| b | `risingcut` | Skyward Cut / Himmelhugg | cone, length 4.2, half angle .75 | 1.2 / 1.5 / 1.8 / 2.3 B, lifted .8 / .9 / 1.0 / 1.2 s, lands for 1.0 / 1.3 / 1.5 / 2.0 B | 11 / 10 / 9.5 / 8.5 | none |
| c | `answer` | Answer in Kind / Svar på tiltale | self, r 4.0 / 4.4 / 4.8 / 5.4, then line toward the pointer, 9 × 2.2 | catches for 1.2 / 1.3 / 1.4 / 1.7 s (walks at 45 % meanwhile), then a wave of 2.0 / 2.5 / 3.0 / 3.8 B plus .8 B per thing caught, at most 6 | 16 / 15 / 14 / 12 | none |
| r | `shards` | Shards / Skår | self, r 3.6 | 3.2 s whirl, per .2 s .27 / .36 / .41 / .52 B, slowed to 70 %, then 3.8 / 5 / 5.7 / 7.2 B, stun .8 s, knock 1.6 | 70 | none |

- Skyward Cut: both. **She goes up with them** and hangs there for the same time (host: `HeroX.up`; the view lifts her 1.6 u in an arc): meanwhile her strokes reach .8 u further and hit flyers at any height, and she can still be steered at 60 % pace. Everything lifted counts as in the air **and** on the ground, so every tower can hit it. Heavy ones go up half as long. Flyers are tossed and come down for 1.2 s.
- Answer: what it catches is every throw (spit, web, sting, dust, a wyvern's or dragon's fire) that is in flight within r or on its way to a tower within r. Jams already sitting on towers within r are cut loose the moment she lifts the blade. Monsters that touch her (within 1.3 u) are stunned .8 s once. The wave always comes, also when nothing was caught.

| text EN | text NO |
|---|---|
| Darts straight through a row of monsters. A seam of gold stays in the air behind her, and bursts a moment later. | Farer tvers gjennom en rekke monstre. En søm av gull blir hengende i lufta bak henne og sprenges et øyeblikk etter. |
| A cut from below. She and everything in front of her go up for {air} seconds, and they come down hard. Any tower can reach them there. | Et hugg nedenfra. Hun og alt foran henne går til værs i {air} sekunder, og de kommer hardt ned. Der oppe når alle tårn dem. |
| For {dur} seconds she catches whatever is thrown nearby. Then she sends it back, with interest. Towers close to her come loose. | I {dur} sekunder fanger hun alt som blir kastet i nærheten. Så sender hun det tilbake, med renter. Tårn tett ved henne løsner. |
| The blade goes to pieces and whirls around her for {dur} seconds. Then it is whole again, with a blow of gold. | Sverdet går i hundre biter som virvler rundt henne i {dur} sekunder. Så er det helt igjen, med et smell av gull. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `goldwire` | a | Gold Wire / Gulltråd | Hangs in the air for {dur} seconds before it bursts, and cuts whoever crosses it. (today's: dur 5, mul .7, slow .75) | Blir hengende i {dur} sekunder før den sprenges, og kutter alle som krysser den. |
| `goodasnew` | a | Good as New / God som ny | Every monster she darts through makes it ready {s} seconds sooner, {n} monsters at most. (today's: s .9, n 5) | Hvert monster hun farer gjennom, gjør den klar {s} sekunder tidligere, høyst {n} monstre. |
| `oncemore` | b | Once More / En gang til | She strikes once more up there, all the way round. They stay up {air} seconds longer. (+1.8 B, r 2.4, air +.5) | Hun slår en gang til der oppe, hele veien rundt. De blir i lufta {air} sekunder lenger. |
| `hardground` | b | Hard Ground / Hard bakke | Whoever lands also hits whoever stands there: {mul} times her blow, {r} steps wide. (1.3 B, r 1.6, stun .5, a monster is hit at most twice) | Den som lander, treffer også dem som står der: {mul} ganger slaget hennes, {r} skritt bredt. |
| `mirrorsteel` | c | Mirror Steel / Speilstål | The answer goes out in every direction. (circle r 5.5 instead of the line, same damage, no aim) | Svaret går ut i alle retninger. |
| `inherlee` | c | In Her Lee / I ly av henne | Towers nearby cannot be jammed for {dur} seconds afterwards, and reach {far%} further. (r 6, dur 8, far .2) | Tårn i nærheten kan ikke settes fast i {dur} sekunder etterpå, og når {far%} lenger. |
| `dinnerservice` | r | More Pieces / Flere biter | The shards reach {r%} further, whirl {dur%} longer and cut {dmg%} deeper. There were more of them than anybody thought. (today's: r +.5, dur +.6, dmg +1.8) | Bitene når {r%} lenger, virvler {dur%} lenger og kutter {dmg%} dypere. Det var flere av dem enn noen trodde. |
| `strongermended` | r | Strongest at the Joins / Sterkest i skjøtene | Once the blade is whole again, she strikes {rate%} faster for {dur} seconds. (today's: rate +1, dur 15) | Når sverdet er helt igjen, slår hun {rate%} raskere i {dur} sekunder. |

**Drawn.** a `dolls.seam`, `seamBurst` as today. b: one upright `c.stroke` in gold .9 tall from the ground, `groundWave` small, `rays`; lifted monsters get a `c.wheel` of gold under them. c: a dome of thin gold lines round her (one reused ring mesh turned three ways, additive, 300 tris), every catch a `glint` and a `c.streak` into the blade; the wave is `seamBurst` laid flat. r `dolls.whirl`, `shatter`, `mended`: the pieces are now blade shards with gold edges, never porcelain.
**Heard.** b `risingcut` (saga_sweep played rising, plus hit_blade), c `answer_up` (a struck glass held, 1.2 s, `loop` not needed), `answer_catch` (small bell, pitch up per catch, LIMIT 6), `answer_back` (saga_whole shorter). q_saga, r_saga as today.
**Bot.** a as today. b at 3 within the cone, or a flyer within 3.5 u. c when 2 jams are in the air within 6 u, or a tower within 4 u is jammed, or a boss is about to throw. r at 7 near or a boss within 3.6.
**Worth, rank 2.** a 14 B per 8 s. b 11 B + 4 s of holding per 10 s. c 10 B plus freed towers per 15 s. r 75 to 105 B.
**Goes with.** Anti-air towers: she feeds them walkers. Falcon Loft, Star Mortar. Stands best beside towers the weevils like.

**Figure.** Straight back, long ponytail, one shoulder in armour, a blade almost her own height. Signature: pale blue hair, white and gold.
- Goes: everything that says porcelain: `M.porcelain` shells on arms, legs, hands, chest; patterns `china`, `crack`, `rim`; the two **teacup** shoulder pieces with handle; the five **dish shards** hung over the skirt; the three shards on the crown; the gold ball joints; the **letter opener** (flat file blade, scroll guard, ring pommel, wax seal on a ribbon).
- Comes: warm human skin `#fff0ea`; the seam of gold stays as a **scar of light** from hairline past the left eye to the jaw, glowing softly (`M.glow` at .35) and brighter while an ability runs. Breastplate, one left pauldron of two overlapping plates, greaves and gauntlets in white enamel steel `#eef2f8` that visibly have been split and mended with gold lines (new pattern `mend`: three branching gold lines on steel, replaces `crack`). Navy gambeson and split riding skirt in the player's colour, three pointed tassets of steel. A plain gold circlet. Sword: a real longsword, 1.17 long as now (same `tip`, `root`, so hits stay), blue-white steel broken in five places with gold in the joints, straight guard, `tint` grip, a short ribbon at the pommel on the old `seal` chain.
- Keeps: hair, ponytail, face, skirt colour, the three strokes frame by frame.
- Poses: q → `a`; new `b` (.55 s: low, both hands, rises on her toes), `c` (holds 1.2 s: blade upright before her face, eyes shut, then one step and a cut). Faces: `determined` on c, `effort` on b.

### 3.3 rune · Rune
**Fantasy.** What he writes, happens. · **Job.** Decides where the monsters are. The best partner for everything that hits an area.

| | EN | NO |
|---|---|---|
| line | What he writes, happens. | Det han skriver, skjer. |
| desc | Was thrown out of three libraries, by the books. | Er kastet ut av tre biblioteker. Det var bøkene som gjorde det. |
| basic | **Ink Staff** · Drops of ink that find their own way and do not mind armour. When an inked monster falls, the ink splashes onto its neighbours. | **Blekkstaven** · Blekkdråper som finner veien selv og ikke bryr seg om panser. Når et monster med blekk på seg faller, spruter blekket på naboene. |

**Basic, by hand.** The drop leaves along the aim and bends toward the one **you** chose (the focus), not the one nearest the drop; with nobody chosen it flies straight and seeks as in controls.md 5.3. Skill: pick the weak one in the middle of the crowd, so that the splash starts there.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `inkline` | Draw the Line / Sett strek | cross, reach 10, half length 2.0 / 2.4 / 2.8 / 3.4 | nobody on foot crosses for 1.6 / 2.0 / 2.4 / 3.0 s; .8 / 1 / 1.2 / 1.6 B on touching it, and inked | 9.5 / 9 / 8.5 / 7.5 | none |
| b | `fullstop` | Full Stop / Punktum | place, reach 10, r 3.2 / 3.6 / 3.8 / 4.2 | pulls 4.5 u/s for 2.2 s, slowed to 30 %, then 2.2 / 3 / 3.5 / 4.4 B in r 2.8 | 12 / 11 / 10.5 / 9.5 | borrowed |
| c | `strikeout` | Strike That / Stryk det | place, reach 11, r 2.6 / 2.8 / 3.0 / 3.4 | everything inside is put back to where it was 2.0 / 2.5 / 3.0 / 3.6 s ago, .8 B, inked | 17 / 16 / 15 / 13 | none |
| r | `chapter` | The Last Chapter / Siste kapittel | self (signs choose the thickest places within 16 u) | 9 signs, .3 s apart, r 2.4: 2.7 / 3.6 / 4.1 / 5.2 B each | 72 | none |

- Draw the Line: ground. A monster stops at the line and pushes the ones behind it together. Any single monster is stopped for at most 3 s by lines in 8 s. Heavy ones and runners in a roll break it after half its time. Bosses step over at 50 % speed while they cross. Diggers go under. Flyers do not notice (talent).
- Strike That: both. Needs a memory: `EnemyX.past`, eight places on the road, one each .5 s, private to the host; a flyer stores x, z. Bosses go back 25 %. Something that was still in its gate then goes to the mouth of the gate and no further.

| text EN | text NO |
|---|---|
| A line across the road. Nobody on foot gets past it for {dur} seconds. | En strek over veien. Ingen til fots kommer forbi den på {dur} sekunder. |
| A blot that draws everything around it to its middle for {dur} seconds. Then it closes. | En flekk som trekker alt rundt seg inn mot midten i {dur} sekunder. Så lukker den seg. |
| Strikes out the last {t} seconds for everybody in the ring. They have to walk that stretch again. | Stryker de siste {t} sekundene for alle i ringen. De må gå stykket en gang til. |
| Writes {n} signs on the sky. They come down one after another, where the monsters stand thickest. | Skriver {n} tegn på himmelen. De kommer ned ett etter ett, der monstrene står tettest. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `doubleline` | a | Double Line / Dobbel strek | A second line {gap} steps behind the first. Those in between are neither here nor there. (gap 3.2, .5 s later, both full time; those between are slowed to 60 %) | Én strek til, {gap} skritt bak den første. De som havner imellom, kommer verken fram eller tilbake. |
| `wetink` | a | Wet Ink / Vått blekk | When the time is up, the line bursts. (2.2 B within 1.8 u of it, inked, knock .8 back) | Når tida er ute, sprekker streken. |
| `ellipsis` | b | Ellipsis / Tre prikker | {n} smaller ones in a row along the road, half a second apart. (today's: n 3, gap 4, delay .5, mul .8, r .85) | {n} mindre etter hverandre langs veien, med et halvt sekund imellom. |
| `exclamation` | b | Exclamation Mark / Utropstegn | Closes with {dmg%} more damage, and stuns for {stun} seconds. (today's: dmg +.4, stun .9) | Lukker seg med {dmg%} mer skade og lammer i {stun} sekunder. |
| `pageone` | c | Page One / Side én | The strongest one in the ring has to start again from its gate. Not bosses. (cost ≤ 9, not elites; cd +4 s) | Den sterkeste i ringen må begynne på nytt fra porten sin. Gjelder ikke sjefer. |
| `onceagain` | c | And Again / Og en gang til | The same monsters are struck out once more {delay} seconds later, half as far. (delay 2.0; shared rule 2 counts as for everything else: one who was put back more than 4 u by the first goes only 35 % of the second) | De samme monstrene strykes en gang til {delay} sekunder senere, halvparten så langt. |
| `epilogue` | r | Epilogue / Etterord | Every sign leaves a pool of ink for {dur} seconds. Monsters in it are {slow%} slower. (today's: dur 6, slow .35, mul .5) | Hvert tegn etterlater en blekkdam i {dur} sekunder. Monstre i den går {slow%} saktere. |
| `errata` | r | Misprints / Trykkfeil | Signs hit {dmg%} harder, and one that fells something is written once more, up to {n} times. (today's: dmg +.35, n 8) | Tegnene slår {dmg%} hardere, og et som feller noe, skrives én gang til, opptil {n} ganger. |

**Drawn.** a: a brush stroke of ink that is drawn in .18 s from one end to the other (`c.stroke` laid on the ground with `D.BLOTCH` at both ends), standing ink spikes .5 tall along it, violet rim light; ends `dolls.inkSplash`. b, r as today (`fullStop`, `blot`, `blotShut`, `lastChapter`, `signLands`), signs are now **runes of ink and light**, not letters from a book. c: a fast line is drawn through the whole circle, an afterimage of each monster (its coarse mesh in flat violet, additive, .35 s) slides back to the old place with `c.streak`, `drop` ×3.
**Heard.** a `inkline` (rune_write, long and dry, .25 s), c `strikeout` (the same stroke backwards plus a low tick), others as today.
**Bot.** a 2.5 u in front of the foremost group of 3 within 9 u when a tower covers the place. b as today. c on 3 or more that have passed two thirds of the road, or on anything within 8 u of the Hearth. r as today.
**Worth, rank 2.** a 4 B + 8 s of holding per 9 s. b 12 B + 5 s of holding per 11 s. c 3 B + 12 s of road per 16 s. r 32 to 97 B.
**Goes with.** Everything with an area: Flame Gate, Witch's Cauldron, Flint's Bonfire, Star Mortar. His line in front of a brazier is the classic.

**Figure.** Small man, big hat, cloak down to the boots, a staff taller than he is. Signature: midnight blue and violet.
- Goes: the **map** hat (`M.paper`, pattern `map`, the red cross, paper clip, fold lines), tunic of written pages, paper cuffs and brown-paper boots, rolled pages, the giant **quill** with vanes and steel nib.
- Comes: a wide-brimmed mage's hat in midnight felt `#2c3d8c` with violet lining and a silver band in the player's colour, the point still folded over twice (same `TIP` chain and brim sheet, smooth normals instead of `fold`), small stars of silver thread along the brim (pattern `scribble` becomes `stars`). Tunic in blue-black with one row of silver runes at the hem (`M.glow` at .5, lights up in casts). Leather boots, soft. Two scroll cases of dark leather. Staff: black wood, along +Z as today with the same `root` and `tip`, ending in a silver brush head that always carries one hanging drop of light ink (bone `drop` stays), at the other end a raven feather tied with `tint` cord. The inkwell stays, in silver and glass.
- Keeps: uncombed hair, ink on the cheek, the full stop and comma under the eye, cloak cut, the way he writes in the air.
- Poses: new `a` (.4 s: one long stroke across from left to right, whole body turns), `c` (.45 s: crosses out, sharp, looks away); q → `b`. Face: `smirk` after c.

### 3.4 tinn · Tinn
**Fantasy.** Where he stands, nobody passes. · **Job.** Keeps the road shut and the towers awake. The one you want when flyers come.

| | EN | NO |
|---|---|---|
| line | Where he stands, nobody passes. | Der han står, kommer ingen forbi. |
| desc | The youngest captain the sky guard has had. Irons his own uniform. Limps, and would rather you did not ask. | Den yngste kapteinen himmelvakta har hatt. Stryker uniformen selv. Halter, og vil helst slippe spørsmål om det. |
| basic | **Crossbow** · Heavy bolts that go through up to four in a row, harder for every one. Armour is no great obstacle. | **Armbrøst** · Tunge bolter som går gjennom opptil fire på rad, og hardere for hver av dem. Panser er ikke til stort hinder. |

**Basic, by hand.** Queue bonus: the second monster in the bolt's way takes +10 %, the third +20 %, the fourth +30 %. Skill: stand where the road runs straight away from you.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `punchbolt` | Punch Bolt / Dundrebolt | line, 20 × 1.0 | 2.5 / 3.2 / 3.6 / 4.6 B, ap 12, put back 3.6 / 4.5 / 5.0 / 6.0 u | 10 / 9 / 8.5 / 7.5 | borrowed |
| b | `anchorbolt` | Anchor Bolt / Ankerbolt | place, reach 13, r 2.6 / 2.9 / 3.2 / 3.7 | flyers inside 1.6 / 2.0 / 2.4 / 3.1 B and down for 3.0 / 3.5 / 4.0 / 5.0 s; walkers within 1.4 of the middle 1.2 B and slowed to 60 % for 1.5 s | 13 / 12 / 11 / 9.5 | none |
| c | `onmymark` | On My Mark / På mitt signal | place, reach 15, r 3.2 / 3.4 / 3.7 / 4.2 | every tower that reaches the signal with {reach} +15 / 20 / 25 / 30 % range shoots there first, 15 / 20 / 24 / 32 % faster, 5 / 5.5 / 6 / 7.5 s | 18 / 17 / 16 / 14 | none |
| r | `holdline` | Hold the Line / Hold linja | cross, reach 12, 3.4 long (rank 4: 4.3) | 3 / 4 / 4 / 5 guards, 200 / 260 / 300 / 380 hp, 16 dmg, 14 s; everything that stands guard is mended | 75 | none |

- Anchor Bolt: bosses in the air are down at most 2 s and lose 15 % speed for 6 s. If nothing flies there it still strikes the ground, so the button is never dead.
- On My Mark: a tower keeps its own rules (a ground tower does not shoot flyers). Two signals: a tower follows the newest that it reaches. Towers without a shot (cauldron, bell, mine, road things) are 20 % quicker if the signal is within 6 u of them.

| text EN | text NO |
|---|---|
| One enormous bolt through everything in a row. What survives is moved back a good way. | Én diger bolt gjennom alt på rekke. Det som overlever, blir flyttet et godt stykke tilbake. |
| A bolt on a chain, straight up. Flyers it catches are hauled down and have to go on foot for {down} seconds. | En bolt med kjetting, rett til værs. Flygende den får tak i, blir halt ned og må gå til fots i {down} sekunder. |
| A signal light. All towers that can reach it shoot there first, {rate%} faster and a little further, for {dur} seconds. | Et signallys. Alle tårn som når dit, skyter der først, {rate%} raskere og litt lenger, i {dur} sekunder. |
| {n} of the sky guard block the road where you point for {dur} seconds. Everything that stands guard is mended. | {n} fra himmelvakta sperrer veien der du peker i {dur} sekunder. Alt som står vakt, blir reparert. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `doubleload` | a | Double Load / Dobbel ladning | A second bolt follows the first, {mul%} as strong. (today's: mul .75, delay .35) | En bolt til følger etter den første, {mul%} så sterk. |
| `naileddown` | a | Nailed Down / Naglet fast | Stuns for {stun} seconds instead of pushing, and the armour cracks: {brittle%} more damage for {brittleT} seconds. (today's: 1.6, .4, 6) | Lammer i {stun} sekunder i stedet for å dytte, og panseret slår sprekker: {brittle%} mer skade i {brittleT} sekunder. |
| `longchain` | b | Long Chain / Lang kjetting | The chain reaches {r%} wider, and whoever is hauled down lands on those below. (r ×1.35, landing 1.6 B in r 1.5, ground) | Kjettingen når {r%} bredere, og de som blir halt ned, lander på dem under. |
| `clipped` | b | Clipped Wings / Stekkede vinger | Small flyers never get up again. The large ones need twice as long. (cost < 4: down for good; others ×2; bosses 3 s) | Små flygende kommer seg aldri opp igjen. De store bruker dobbelt så lang tid. |
| `allatonce` | c | All at Once / Alle på én gang | The moment the signal lands, every one of those towers fires a shot for free. (one shot at 130 %, cooldown not used) | Idet signalet lander, skyter hvert av tårnene ett skudd gratis. |
| `standingorder` | c | Standing Order / Stående ordre | The signal burns {dur%} longer and follows the strongest monster inside it. (dur +.5, speed up to 4) | Signalet brenner {dur%} lenger og følger det sterkeste monsteret i ringen. |
| `reserves` | r | The Reserves / Reservene | {n} guards, and they stay {dur%} longer. (n 6, at rank 4 n 7; dur +.25) | {n} vakter, og de blir {dur%} lenger. |
| `powderkegs` | r | Powder Kegs / Kruttønner | Every guard that falls or goes off duty does so with a bang, {r} steps wide. (today's: r 3.2, mul 2.2) | Hver vakt som faller eller går av vakt, gjør det med et smell, {r} skritt bredt. |

**Drawn.** a as today with `ironSlam` at the end. b: bolt goes up with a chain behind it (ribbon `RB.THREAD`, `M.steel` beads every .4), opens into a three-armed claw, `c.flash` ring at alt 2.3, then the chain snaps tight and everything comes down with `clang` and `dust`; the aim preview shows **two** rings, one on the ground and one at flying height with a thin line between. c: a red-gold flare that hangs 3 u up, `flare`, `smoke` thin; towers that obey get a short `c.streak` to it and a small pennant mark. r: guards are people of the sky guard: blue-white cloaks, winged helmets, long shields (`troops.ts` guard rebuilt), they land from above with open cloaks.
**Heard.** b `anchorbolt` (bow_cross low + chain, three links), `anchor_down` (clang + thud), c `onmymark` (whistle up, then drum_roll short), q_tinn, r_tinn as today.
**Bot.** a as today. b on 2 or more flyers within r, or one wyvern, balloon or boss in the air. c on a boss, an elite or 5 in the circle, when at least 3 towers reach. r as today.
**Worth, rank 2.** a 24 B per 9 s. b 2 flyers lose 3.5 s and can be hit by all ground towers; on waves without flyers 3 B. c about 20 % on 4 to 6 towers a third of the time: 7 % on all towers. r 14 s of closed road.
**Goes with.** Any tower that cannot reach the air. Knights' Hall (mended, too). Thunder Spire and Sun Obelisk under the signal.

**Figure.** Square shoulders, short cape over one shoulder, hat with a wing, heavy crossbow. Signature: deep red and white, silver hair.
- Goes: the **shako**, `M.enamel` coat and round painted cheeks, mould seam in the face, the fringed epaulettes, cartridge box, the **tin-coloured soldered knee**, `M.tin`.
- Comes: an officer's peaked cap in white and red with one swept **silver wing** on the left side (bone `hat` and `plume` chain stay: three feathers now), a long military coat in the same red `#c8322c`, high collar, double row of buttons, white half-cape lined with sky blue on the chains `coatL/R` plus one new `cape`, knee boots. His right leg is a **leg of brass and sky-crystal** below the knee, well made, with a faint blue light in the joint: the limp stays and now has a reason. Crossbow: bigger bow of grey steel with a blue crystal in the lock that lights when loaded, a small windlass, wings engraved.
- Keeps: silver hair in a tail, blue eyes, serious brows, salute, `tint` on hair bow, cap band, belt, bolts.
- Poses: q → `a`; new `b` (.6 s: turns the crossbow straight up, one foot on the chain), `c` (.5 s: arm up, two fingers, blows a whistle). Faces: `determined`, `shout` on c.

### 3.5 flint · Flint
**Fantasy.** Small, loud and on fire. · **Job.** Puts fire in everything, then decides when it goes off.

| | EN | NO |
|---|---|---|
| line | Small, loud and on fire. | Liten, høylytt og i brann. |
| desc | A spark that refused to go out. Is banned from two forests and one wedding. | En gnist som nektet å slukne. Er bannlyst fra to skoger og ett bryllup. |
| basic | **Ember Bow** · Arrows that set monsters alight. The fire builds up in three layers. | **Globue** · Piler som setter fyr på monstrene. Ilden bygger seg opp i tre lag. |

**Basic, by hand.** Three layers is the most. Skill: spread them (a new target every third arrow), then set them all off at once.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `flareup` | Flare Up / Bluss opp | place, reach 10, r 2.8 / 3.0 / 3.2 / 3.6 | every burning monster inside goes off: .9 / 1.1 / 1.3 / 1.6 B per layer to itself and half of that to others within 1.5 u, **but nobody takes the neighbours' share from more than two others in one cast**; its fire is used up. Those not burning catch one layer | 6.5 / 6 / 5.5 / 4.5 | fire |
| b | `strike` | Strike / Fyr løs | path, 7.5 u | 1.7 / 2.2 / 2.5 / 3.2 B on the way, trail r 1.35 for 4 s, .72 / .95 / 1.1 / 1.4 B per s | 8 / 7 / 6.5 / 5.5 | fire |
| c | `wisp` | Will-o'-the-Wisp / Lyktemann | place, reach 10, r 4.0 / 4.3 / 4.6 / 5.2 | lured for 2.4 / 2.8 / 3.2 / 4.0 s; then it bursts for 1.2 / 1.6 / 1.9 / 2.4 B in r 2.4 and lights everybody, one layer | 17 / 16 / 15 / 13 | fire |
| r | `bonfire` | Bonfire / Bål | self, r 7 | 6.8 / 9 / 10.3 / 13 B, burning ×1.4, fire r 3.2 for 5 s | 65 | fire |

- Flare Up: both. Counts as one fire hit per monster for reactions, so on frost-marked monsters every one of them steams. Tower fire counts too, as **one** layer however much of it there is: the other two he lights himself.
- Will-o'-the-Wisp: both, flyers circle it. Monsters that have been lured are deaf to it for 8 s. Saboteurs and thieves are lured from r ×1.5 and give up their errand until it is over. Place it where it is good to stand still, not where it is good to walk.

| text EN | text NO |
|---|---|
| Everything that burns near the spot goes off at once. The more fire in it, the louder. | Alt som brenner ved stedet, går av på én gang. Jo mer ild i det, jo høyere smell. |
| Runs through them with his head down and leaves a trail of fire. | Løper gjennom dem med hodet først og legger igjen et spor av ild. |
| A small light with bad intentions. Monsters follow it instead of the road for {dur} seconds. Then it bursts. | Et lite lys med dårlige hensikter. Monstrene følger det i stedet for veien i {dur} sekunder. Så sprekker det. |
| Everything around him catches fire at once. He says it was on purpose. | Alt rundt ham tar fyr på én gang. Han sier det var meningen. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `passiton` | a | Pass It On / Send videre | Whoever goes off lights up to {n} others close by, two layers each. (n 3, within 2.5 u; lit ones cannot go off in the same cast) | Den som går av, tenner opptil {n} andre i nærheten, to lag hver. |
| `whitehot` | a | White Hot / Hvitglødende | Those who survive keep their fire. ({mul%} of the damage, mul .8) | De som overlever, beholder ilden. |
| `twostrokes` | b | Two in a Row / To på rad | May be done twice before it has to rest. (today's: gap .6, longer 1.35) | Kan gjøres to ganger før den må hvile. |
| `slowburn` | b | Slow Burn / Ulmebrann | The trail burns {dur%} longer, and monsters in it are {slow%} slower. (today's: dur +.6, slow .3) | Sporet brenner {dur%} lenger, og monstre i det går {slow%} saktere. |
| `outforawalk` | c | Out for a Walk / På tur | The light wanders back along the road, and they wander after it. (1.7 u/s toward their gate; shared rule 2 does not apply, they walk themselves) | Lyset vandrer tilbake langs veien, og de vandrer etter. |
| `badcompany` | c | Bad Company / Dårlig selskap | Bursts {mul} times as hard, {r} steps wide. (×2.3, r 3.4, stun .5) | Sprekker {mul} ganger så hardt, {r} skritt bredt. |
| `midsummer` | r | Midsummer Night / Sankthans | Monsters that caught fire burst when they fall within {t} seconds, and hurt everything {r} steps around. (today's: t 20, r 3.4, mul 26) | Monstre som tok fyr, sprenges når de faller innen {t} sekunder, og skader alt innen {r} skritt. |
| `beacon` | r | Beacon / Vardebål | Is lit where you point and stands for {dur} seconds. Towers within {r} steps hit {dmg%} harder meanwhile. (place, reach 11, dur 10, r 9, dmg .4) | Tennes der du peker og står i {dur} sekunder. Tårn innen {r} skritt slår {dmg%} hardere så lenge. |

**Drawn.** a: a snap of the fingers, a spark runs along the ground to the spot (`c.streak`, .12 s), then one small `bonfire` per burning monster, delayed .03 s each from the middle outward so that it ripples. b, r as today. c: a blue-white flame the size of a fist with two dark eyes, bobbing, `firefly` round it, lured monsters get a small flame in the eye (`flare` at the head); it laughs once before it bursts.
**Heard.** a `flareup` (snap + up to 8 short crackles, pitch falls with count, LIMIT 8), c `wisp` (glass flute, two sliding notes), `wisp_burst` (evo_keg small), q_flint, r_flint as today plus `ult('flint')`, which is missing: a fast rising run in D minor, 1.1 s.
**Bot.** a when the layers inside sum to 5 or more, or 2 with health under that damage. b as today. c on 4 within r at a place at least 4 u from the Hearth with two towers in reach. r as today.
**Worth, rank 2.** a on 4 monsters with 2 layers 18 B per 6 s, on 8 with 3 layers 53 B (rank 4: 77 B), and that is the ceiling of it. b 21 B per 7 s. c 6 B + 11 s of holding per 16 s. r 55 to 90 B. He is the one to watch for being too good on crowds; the cure is the .5 share to neighbours (then two others become one), not the layers.
**Goes with.** Flame Gate, Dragon Roost, every frost tower (Steam burst on a whole group), his own wisp.

**Figure.** The smallest, with the largest hair. Signature: orange and red.
- Goes: **matchstick** legs of bare wood, the jacket cut from a **matchbox** with striking strip and printed label, sulphur as hair material name, burnt-match boots, match-tipped arrow, sticking plaster.
- Comes: a fire spirit in the shape of a boy: skin warm `#ffd6a4` that darkens to charcoal `#3a3140` at forearms and shins with glowing cracks in it (pattern `ember`: thin orange lines, `M.glow` by `f.ember`), hair of real flame-shapes (same locks, red at the root, yellow at the tip, tips flicker), two licks of hair that stand like horns. Clothes: short yellow travelling jacket `#f2ae2b` with singed edges and rolled sleeves, charcoal shorts, bare feet that leave glowing prints for .6 s (two `D.SCORCH` at 30 %), wrapped ankles. Bow: a branch of black coal-wood with live embers at both ends, arrows of plain fire.
- Keeps: face, fang, soot, thick brows, scarf with two tails in the player's colour, restless idle, the scratching that sparks.
- Poses: q → `b`; new `a` (.3 s: snaps his fingers over his shoulder without looking), `c` (.5 s: breathes on his cupped hands and lets it go). Faces: `smirk` on a, `joy` when 5 or more go off.

### 3.6 naal · Naal (NO: Nål)
**Fantasy.** She holds things together, also things that would rather not be. · **Job.** Makes one hit count for many. The team's helper.

| | EN | NO |
|---|---|---|
| line | Holds things together. Also things that would rather not be. | Holder ting sammen. Også ting som helst ville sluppet. |
| desc | Spins thread from the light of the Hearths. Once mended a river. It has been polite to her ever since. | Spinner tråd av lyset fra Stjerneilden. Har lappet en elv. Den har vært høflig mot henne siden. |
| basic | **Bow of Light** · The thread pulls every shot on to two more monsters nearby. | **Buen av lys** · Tråden drar hvert skudd videre til to monstre til i nærheten. |

**Basic, by hand.** The thread goes from the first hit to the nearest not yet hit, within 5 u. Skill: choose where the chain starts, so that it ends in the one you want.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `haulin` | Haul In / Hal inn | line, 11 × .8, takes the first | 1.2 / 1.5 / 1.8 / 2.3 B, pulled up to 6 / 7 / 8 / 9.5 u toward her, held .4 s on arrival | 9 / 8.5 / 8 / 7 | none |
| b | `stitch` | Stitch / Sy sammen | place, reach 11, r 5 | links up to 5 / 6 / 7 / 9 for 5 / 5 / 5.5 / 6.5 s: .9 / 1.1 / 1.3 / 1.6 B, slowed to 50 %. What hurts one is felt by the others: 1.2 / 1.2 / 1.35 / 1.5 times the hit **in all**, split evenly between them (key `share`) | 12 / 11 / 10 / 9 | none |
| c | `lifeline` | Lifeline / Livline | tower (or a Warden within 2 u of the pointer), reach 9 | 7 / 8 / 8.5 / 9.5 s. She is 16 / 20 / 24 / 32 % faster (`rate`), and so is a Warden in the other end. A tower in the other end ignores armour, reaches 15 / 20 / 24 / 32 % further (`far`) and cannot be jammed. .35 / .45 / .55 / .7 B per .4 s to whoever touches the thread, slowed to 75 % | 17 / 16 / 15 / 13 | none |
| r | `patchwork` | Light over the Land / Lys over landet | self, everything | Hearth +4 / 5 / 6 / 8, shield 15 / 20 / 24 / 32, all towers freed; for 8 s Wardens are 30 / 40 / 45 / 58 % faster and towers hit as much harder (`haste`) | 70 | none |

- Haul In: both. It can only give road back (shared rule 3): stand **behind** them, or beside a bend. A walker that is pulled lands on the nearest bit of its own road, a flyer on its own line. Heavy ones come 60 % of the way, bosses 1.5 u. If the caught one is linked, all in the link are drawn along by half the distance: that is the trick of the hero.
- Stitch: both. The share is reckoned from what the first monster really lost, is not passed on again and cannot start a reaction. **A blow that hits an area** (one cast, one shell, one pulse of a cloud) passes on only from the first linked monster it hits in that tick: the seam is for single heavy shots, areas have their own reward. A hit of 100 on a full Tight Seam makes at most 280 in all.
- Lifeline: the thread is a straight line between the two, as long as they are within 12 u of each other; beyond that it goes slack and waits 1.5 s, then it snaps. She attacks as usual while it holds. To a Warden: both may walk, the line between them cuts.

| text EN | text NO |
|---|---|
| A thread of light catches the first one in its way and pulls it to where she stands. Never nearer the Hearth. | En tråd av lys får tak i den første i veien og drar den dit hun står. Aldri nærmere Stjerneilden. |
| Sews up to {n} monsters together. They slow down, and what hurts one hurts them all. | Syr sammen opptil {n} monstre. De sakker farten, og det som skader én, skader alle. |
| Ties her to a tower or a friend for {dur} seconds. The tower shoots straight through armour and {far%} further. The friend works {rate%} faster, and so does she. Whoever crosses the thread is cut. | Knytter henne til et tårn eller en venn i {dur} sekunder. Tårnet skyter tvers gjennom panser og {far%} lenger. Vennen jobber {rate%} raskere, og det gjør hun også. Den som krysser tråden, blir kuttet. |
| Mends and shields the Hearth and shakes every tower free. For {dur} seconds Wardens work {haste%} faster, and towers hit that much harder. | Lapper og skjermer Stjerneilden og løsner alle tårn. I {dur} sekunder jobber vokterne {haste%} raskere, og tårnene slår tilsvarende hardere. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `fullnet` | a | Full Net / Full not | Catches up to {n} on the same thread. (n 4, all in the line) | Får tak i opptil {n} på samme tråd. |
| `tautthread` | a | Taut Thread / Stram tråd | Holds the catch for {dur} seconds and everybody hits it {k%} harder meanwhile. (dur 1.8, k .25) | Holder fangsten fast i {dur} sekunder, og alle treffer den {k%} hardere så lenge. |
| `overlock` | b | Tight Seam / Tett søm | Up to {n} monsters, and the others feel {share} times as much in all as the one that was hit. (rank 3: n 9; rank 4: n 12; share 1.8) | Opptil {n} monstre, og til sammen kjenner de andre {share} ganger så mye som den som ble truffet. |
| `drawstring` | b | Draw Tight / Snør igjen | Pulls the first ones back to the middle of the flock and holds them all there for {stun} seconds. (today's: max 6, stun 1.4) | Drar de forreste tilbake til midten av flokken og holder alle fast der i {stun} sekunder. |
| `threecorners` | c | Three Corners / Tre hjørner | Ties to the next tower as well. Inside the three threads everybody walks {slow%} slower. (nearest other tower within 8 u of the first; slow .3) | Knytter seg til enda et tårn. Innenfor de tre trådene går alle {slow%} saktere. |
| `heartstring` | c | Heartstring / Hjertestreng | Every {k}th monster that is cut gives the Hearth 1 health back, at most {n} each time. (k 6, n 3, distinct monsters) | Hvert {k}. monster som blir kuttet, gir Stjerneilden 1 helse tilbake, høyst {n} hver gang. |
| `lining` | r | Double Thread / Dobbel tråd | Mends the Hearth by {heal} instead of {heal0} and shields it from {shield} damage. (rank 3: heal 11, shield 45; rank 4: 13, 55) | Lapper Stjerneilden med {heal} i stedet for {heal0} og skjermer den mot {shield} skade. |
| `tailorsrush` | r | Quick Hands / Raske hender | Wardens work {haste%} faster, and towers hit that much harder, for {dur} seconds. (today's: haste .9, dur 12) | Vokterne jobber {haste%} raskere, og tårnene slår tilsvarende hardere, i {dur} sekunder. |

**Drawn.** a: `RB.THREAD` shot out in .12 s with a small bright hook, snaps back with the monster, `needles`, `glint`. b as today, thread is light, no wool. c: one long ribbon `RB.LIGHT` at .9 height with a slow pulse running toward the tower, `spark` where it cuts, the tower's edges glow in her colour; slack = it droops. r: a net of light lines spreads from her over the ground to the whole island (`D.QUILT` pattern redrawn as a fine star net), every tower gets a `halo`.
**Heard.** a `haulin` (bow_needle + reel up, .3 s), c `lifeline` (one harp string, held, LIMIT 2), `lifeline_cut` (soft pluck, LIMIT 5), q_naal, r_naal as today.
**Bot.** Stands one third of the way out from the Hearth, never in front. a on a flyer, or the foremost beyond her, or any linked one when 4 are linked. b as today. c on the tower with most damage when 4 monsters pass between her and it. r as today (Hearth under 70 %, or 3 jams).
**Worth, rank 2.** a 3.5 s of road for one, up to 12 for a linked group, per 8.5 s. b single shots into the group count 2.2 times, areas about 1.2 times: together 20 to 30 % more on a group of six. c about 1.2 B per s, and one good tower that sees no armour and reaches a fifth further. r 40 % on all for 8 s per 70.
**Goes with.** Single hard hits: Sun Obelisk on a link, Tinn. And everybody in co-op.

**Figure.** Narrow waist, wide skirt with its own slow swing, hair with two long straight side locks, a bow like a half moon. Signature: wine red and rose light.
- Goes: **porcelain** face and hands with crack, the **pincushion** bun with pins, the **wooden spool** skirt (`spool`, `thread`), the **measuring tape**, thimble, wrist cushion, steel pin shoes, the bow made of a bent **needle** with an eye at each end.
- Comes: human face in the same features, beauty mark kept; hair in a low knot held by two long hairpins of light (`M.glow`); a fitted wine-red bodice with a wide skirt in the player's colour, cut in long overlapping petals, inside it a slow ring of floating spun light: three thin hoops of thread that turn the other way (bones `spool` and `thread` stay and drive petals and hoops, so the walk and the trick with the knees stay); a shawl of thin light on the old `tape` chains; long dark gloves, the fingertips glow when she works; soft pointed boots. Bow: silver half moon, string and arrows of rose light (`#ff9fd2`, as the string today).
- Keeps: violet hair, eyes, composure, the sewing strokes, the pirouette.
- Poses: q → `b`; new `a` (.45 s: throws from the hip, then leans back and hauls), `c` (.5 s: ties a knot in the air, pulls it tight, nods). Faces: `cool` mostly, `happy` at r.

### 3.7 tora · Tora (new)
**Fantasy.** She throws the hammer, and it knows the way home. · **Job.** Builds up towers, brings down flyers, and walks so that the hammer comes back through as many as possible.

| | EN | NO |
|---|---|---|
| line | Throws the hammer. It knows the way home. | Kaster hammeren. Den finner hjem selv. |
| desc | Shod the horses of the sky guard until one of them was struck by lightning. So was she. It suited her. | Skodde hestene til himmelvakta til det slo lyn ned i en av dem. Det slo ned i henne også. Hun hadde godt av det. |
| basic | **The Sledge** · Goes out, comes back, and hits both ways. The next throw has to wait until she has caught it. | **Slegga** · Går ut, kommer tilbake og treffer begge veier. Neste kast må vente til hun har fanget den. |

**Basic, by hand.** The hammer flies to the pointer (`clamp(dist, 2.5, 9)` along `aim`; with a focus 1 u past its leading point), turns there, and flies to where she **is** at any moment, not to where she was. The same rule stands in controls.md 5.3. Period = flight out at 20 + flight home at 24 + .15 s, never under .70. Skill: short throws are faster; and step aside while it is out, so that the way home goes through others. Both passes leave storm marks.
While the hammer is away (ability a) she throws sparks from her gloves: .45 B, range 5, period .45, storm.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `calledhome` | Called Home / Kalt hjem | place, reach 10, r 2.0; second press: line from the hammer to her, width 1.2 | lands for 1.1 / 1.4 / 1.6 / 2.1 B, stun .4; stays up to 3.5 s; comes home for 2.4 / 3.0 / 3.5 / 4.5 B, +6 % per u it has to travel, at most 12 u | 9 / 8.5 / 8 / 7 (from the catch) | storm |
| b | `temper` | Temper / Smi | tower, reach 9 | frees it. Its next 6 / 8 / 9 / 12 blows (`shots`), within 6 / 6 / 6.5 / 7.5 s (`dur`), hit **twice** as hard, and each jumps to the nearest other monster within 3 u for half, as **storm** (on top of the tower's own element) | 14 / 13 / 12 / 10.5 | storm |
| c | `rod` | Lightning Rod / Lynavleder | place, reach 9, r 4.4 / 4.8 / 5.2 / 6.0 | stands 7 / 8 / 9 / 10 s; each .9 s lightning strikes one inside, flyers first: 1.0 / 1.3 / 1.5 / 1.9 B, jumps to one more if the first had a mark | 18 / 17 / 16 / 14 | storm |
| r | `greathammer` | The Great Hammer / Storhammeren | place, reach 14, r 3.6 (inner) and 10 (outer) | inner 7 / 9.5 / 11 / 14 B, stun 1.2 s; outer: every flyer down for 3 / 4 / 4.5 / 6 s and 2 / 2.6 / 3 / 4 B | 72 | storm |

- Called Home: both. Called by itself when the time is out. If she walks through the planted hammer she picks it up and it counts as called, without damage.
- Temper: a *blow* is one shot, one pulse of a cloud or one swing of somebody the tower has sent out (`w.blow`, `contracts.md` B1). A tower that never strikes (bell, well, lantern) is only shaken free and cannot be jammed meanwhile. A new temper, from anybody, starts the count over. The slow heavy ones get the most out of it: that is the choice.
- Lightning Rod: both. Saboteurs (hornet and its like) within 9 u that are on their way to a tower go for the rod instead, sting it (it loses 2 s) and fly on. Nothing else attacks it. It may stand on the road, they walk round it.
- The Great Hammer: bosses in the air are down 2 s.

| text EN | text NO |
|---|---|
| Plants the hammer in the ground. Press again, and it comes home through everything in between. | Setter hammeren i bakken. Trykk igjen, så kommer den hjem gjennom alt som er imellom. |
| A few good blows on a tower. It comes loose, and its next {shots} shots hit twice as hard and jump on as lightning. | Noen gode slag på et tårn. Det løsner, og de neste {shots} skuddene treffer dobbelt så hardt og hopper videre som lyn. |
| Lightning strikes around the rod for {dur} seconds, flyers first. Those who came to wreck a tower go for the rod instead. | Lynet slår ned rundt staven i {dur} sekunder, flygende først. De som er ute etter et tårn, går løs på staven i stedet. |
| The great hammer falls where you point. The ground jumps, and everything that flies nearby has to walk. | Storhammeren faller der du peker. Bakken hopper, og alt som flyr i nærheten, må gå. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `thelongway` | a | Calls on the Way / Småvisitter | On the way home it drops by up to {n} others. (n 3, nearest within 5 u of the path and not on it, each 70 %) | På vei hjem stikker den innom opptil {n} andre. |
| `livewire` | a | Live Wire / Strømførende | As long as the hammer is out, lightning runs between it and her. Whoever crosses is struck and slowed. (.55 B per .3 s, slowed to 70 %, width .8) | Så lenge hammeren er ute, går det strøm mellom den og henne. Den som krysser, får støt og går saktere. |
| `overload` | b | Overload / Overlading | When the blows are used up, the tower lets go of everything: {n} bolts of lightning. (n 5, nearest within 9 u, 2.4 B each, both; also when the time runs out first) | Når slagene er brukt opp, slipper tårnet alt på én gang: {n} lyn. |
| `twoontheanvil` | b | Two on the Anvil / To på ambolten | The nearest other tower gets the same. (within 7 u) | Det nærmeste tårnet ved siden av får det samme. |
| `weathervane` | c | Weather Vane / Værhane | Every time two elements meet near the rod, lightning strikes once more. (1.6 B, at most one per .4 s) | Hver gang to elementer møtes i nærheten av staven, slår lynet ned en gang til. |
| `betweentwo` | c | Between Two / Mellom to | Puts up two rods with lightning between them. (6 u apart, across the road; .6 B per .3 s to those who cross, slowed to 60 %) | Setter opp to staver med lyn imellom. |
| `aftershocks` | r | Aftershocks / Etterskjelv | The ground jumps {n} more times. (n 3, .8 s apart, r 5, 2.4 B, stun .3, ground) | Bakken hopper {n} ganger til. |
| `thunderhead` | r | Thunderhead / Tordensky | A cloud stays behind for {dur} seconds and strikes wherever somebody is. (dur 8, r 8, each .4 s 1.3 B, both) | En sky blir hengende i {dur} sekunder og slår ned der det er noen. |

**Drawn.** Basic: the hammer is a real mesh (220 tris, `ProjectileKind 'hammer'`), spins end over end, `c.trail` yellow-white, a small `clang` and `spark` on every hit, a flash in her glove on the catch. a: `ironSlam` small, hammer stands half buried and hums, `D.STATIC`; home: `c.streak` broad, `zap`, she skids .3 u on the catch. b: three strokes in .5 s (`clang`, `finespark`), the tower gets slow bolts up its edges. c: a wrought-iron rod 2.2 tall with three rings, `RB.BOLT` from above at each strike, `zap`. r: the sky darkens .3 s (`overlay.tone`), a hammer of cloud and light, 6 u tall, falls (one mesh, 600 tris, additive core), `ironSlam` ×3, `D.CRACK`, `groundWave`; everything that flies falls with `zap` at the wings.
MOMENT `#1c2f6b` / `#ffe45c`.
**Heard.** `hammer_throw` (whoosh, LIMIT 4), `hammer_hit` (anvil, short, three pitches, LIMIT 6), `hammer_catch` (leather slap + ring, LIMIT 4), a `calledhome` (iron_slam + hum), b `temper` (three anvil strokes, G D G), c `rod` (leyden_zap low), r `r_tora` (evo_thunder + iron_slam, pitch −5), `ult('tora')`: low brass, two notes and a drum.
**Bot.** Basic: throws at the second nearest in line. a where 3 stand, calls when 3 are in the line or at 3 s. b on the tower with most damage while a wave is on, jammed ones first. c under the flyers' line, else in the thickest crowd. r on a boss, 3 flyers and 6 walkers, or 8 near.
**Worth, rank 2.** a 15 B on four per 8.5 s. b one tower strikes double for 6 of 13 s: with a stone-thrower or a mortar about 15 to 25 B. c 12 B per 17 s, more on flying waves. r 60 B + flyers out of the sky.
**Goes with.** Frost and fire towers (Shatter, Blast), Falcon Loft, her own tempered stone-thrower: stone with storm in it.
**Opened by** 4 stars: the first new face, already on the second island.

**Figure.** Broad shoulders, short legs, big gloves, one thick braid. Square where Linnea is narrow. Signature: yellow sparks on dark blue.
- Dims: hipY .49, shoulderW .165, neckY .865, armU .18, armL .19 (long arms), topY .53. `style {cycle 1.85, stride .42, lift .13, bounce .05, lean .14, width 1.15, sway .8, stance .12}`.
- Hair `#f2d16b` (straw) in one thick braid over the left shoulder (chain `braid`, 4 links), short fringe standing up from static, tips lift when charged. Goggles of brass and blue glass on the forehead. Skin `#f6c9a0`, freckled nose, a fern-shaped lightning scar in pale yellow (`M.glow` at .3) from the left hand up to the neck.
- Outfit: sleeveless dark blue work tunic `#22366b`, heavy leather apron to the knees `#7a4a2c` with a rim in the player's colour, wide belt with two tongs, big cuffed gloves of thick hide, one of them with copper wire wound round it, boots with iron toes.
- Weapon: the Sledge, head .30 × .17 × .17 of grey-blue iron with two carved runes that light after each hit, shaft .62 with leather. `WeaponDef kind 'staff'` with NO_BOW and its own `attack`; the hand is **empty** while the hammer is out (`inHand` from `swarm.ts`), and she holds it open toward where it will come from.
- Faces: `happy` at rest, `shout` on a, `proud` on a catch through three. Idle: tosses the hammer and catches it, rubs her glove so that it sparks, leans on it.
- Poses: `a` .55 s (overhead, down, steps back with an open hand), call .25 s (jerks the arm), `b` .6 s three strokes, `c` .5 s (drives the rod down with her foot), `r` 1.3 s (points at the sky, looks, steps aside, hands over her ears).
- 8600 tris.

### 3.8 embla · Embla (new)
**Fantasy.** Two heads are better than one, and one of them breathes fire. · **Job.** Is in two places. The dragon is where you point, she is where it is safe to build.

| | EN | NO |
|---|---|---|
| line | Two heads are better than one. One of them breathes fire. | To hoder tenker bedre enn ett. Det ene spruter ild. |
| desc | Found an egg and was told to put it back. This is going rather well, all things considered. | Fant et egg og fikk beskjed om å legge det tilbake. Det går egentlig ganske bra. |
| basic | **Glo** · The little dragon flies to where you point and bites what it finds, in the air and on the ground. | **Glo** · Den lille dragen flyr dit du peker og biter det den finner, i lufta og på bakken. |

The dragon's name is **Glo** in both languages.

**Basic, by hand.** While the button is held, Glo flies at 13 u/s to the pointer, at most 8.5 u from Embla, and hovers there at alt 1.3. Every .50 s it bites or spits at the nearest monster within 2.6 u of **itself**. Button up: back to her shoulder. Skill: the dragon is not tied to your line of sight or your feet, so keep the button down, let it work round the bend, and walk to a plot and pour with the other hand. With auto-attack it chooses the same target as others would.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `fetch` | Fetch / Hent | unit, reach 10 | bites for 1.2 / 1.5 / 1.8 / 2.3 B and carries one back 7 / 8.5 / 10 / 12 u along its road; dropped for 1.0 / 1.3 / 1.5 / 2.0 B in r 1.5 | 9.5 / 9 / 8.5 / 7.5 | Glo's |
| b | `breath` | Long Breath / Langt pust | cone, starts at **Glo**, length 6.5 / 6.8 / 7.1 / 7.8, half angle .65 | swept from side to side in .8 s: 2.0 / 2.6 / 3.0 / 3.9 B, two layers of burning if it is fire | 11 / 10 / 9.5 / 8.5 | Glo's |
| c | `swallow` | Swallow / Svelg | place, reach 10, r 2.5 | takes the element of the nearest tower, mark or burning patch there and breathes that for 9 / 11 / 12.5 / 14 s, +18 / 24 / 28 / 36 % on all Glo does; what was swallowed bites for 1.5 / 2 / 2.3 / 3 B if it sat on a monster | 20 / 20 / 19.5 / 19 | chosen |
| r | `ride` | Off the Ground / Til værs | self, then she steers | 7 / 8 / 9 / 11 s: speed ×1.35, over everything; breath straight below and ahead, 5.5 u long, half angle .5: .45 / .6 / .7 / .9 B per .25 s, ap 4 | 70 | Glo's |

- Long Breath: both. While the key is held Glo stays where it is and does not follow the pointer, so you turn the breath round it like a hand on a dial. Pointer within 1 u of Glo: straight on along Embla's aim. Glo burns no ground without its form.
- Fetch: both, reach counted from Glo. In the claws .5 to .9 s (`lift`, untouched by walls and lines, can be hit by all). Heavy ones are carried 45 % as far, elites 60 %. Bosses are not lifted: bitten for ×2 and slowed to 60 % for 2 s. During the carry Glo does not bite others.
- Swallow: if there is nothing to swallow, Glo coughs and takes the next of fire, frost, storm, wild by itself. Swallowing a jam off a tower counts as freeing it. `petEl` shows on the dragon's belly and in the pointer.
  Fire burns 3 for 2 s · frost slows to 80 % for 1.2 s · storm jumps to one more for .4 · wild slows nobody but leaves a small heal-stop: no healing for 2 s.
- Ride: both. She is out of reach of roads, hedges and plots, but **cannot** build, pour or use mechanisms. Coins fly up to her from 4.5 u. She can press again to land early (20 % charge back per 2 s left, at most 40 %). Lands on the nearest walkable ground. Attack button not needed: the breath is on all the time and follows the pointer.

| text EN | text NO |
|---|---|
| Glo grabs one of them, flies {back} steps back along the road, and lets go. The big ones only get bitten. | Glo griper én av dem, flyr {back} skritt tilbake langs veien og slipper. De største blir bare bitt. |
| One long breath over the ground, from one side to the other. | Ett langt pust over bakken, fra den ene siden til den andre. |
| Glo swallows the fire, frost, lightning or seeds nearest the spot, and breathes the same for {dur} seconds. | Glo svelger ilden, frosten, lynet eller frøene nærmest stedet og puster ut det samme i {dur} sekunder. |
| Glo is suddenly very large. She rides over hedges, towers and rivers for {dur} seconds, and the breath never stops. | Glo er plutselig svær. Hun rir over hekker, tårn og elver i {dur} sekunder, og pusten tar aldri slutt. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `bothclaws` | a | Both Claws / Begge klør | Takes two at a time. (the nearest other within 2.5 u) | Tar to om gangen. |
| `fromhighup` | a | From High Up / Høyt oppefra | Is dropped from so high that it hurts everyone below: {mul} times as hard, {r} steps wide. (3.2 B, r 2.6, stun .7; carried 25 % less far) | Slippes fra så høyt at alle under får kjenne det: {mul} ganger så hardt, {r} skritt bredt. |
| `scorched` | b | Scorched Ground / Svidd jord | The ground keeps it for {dur} seconds: burns, freezes, crackles or grows. (dur 4; zones fire .6 B per s, frost slow .55, static .5 B per .5 s on one, thicket slow .6) | Bakken holder på det i {dur} sekunder: brenner, fryser, gnistrer eller gror. |
| `headwind` | b | Headwind / Motvind | Blows them back {d} steps, flyers twice as far. (d 2.2, 4.4; bosses .5) | Blåser dem {d} skritt bakover, flygende dobbelt så langt. |
| `twoflavours` | c | Two Flavours / To smaker | Keeps its fire as well, and uses them by turns. (every other bite; if it swallowed fire, frost is the second) | Beholder ilden også og bruker dem annenhver gang. |
| `pardon` | c | Pardon / Unnskyld | The swallowing ends in a loud burp: {mul} times a bite, {r} steps wide, at the spot. (3.4 B, r 3.0, in the new element) | Svelgingen ender med et høyt rap: {mul} ganger et bitt, {r} skritt bredt, på stedet. |
| `wingbeats` | r | Wingbeats / Vingeslag | Taking off and landing sweeps everybody away. (r 5, 3 B, put back 3 u, flyers 5) | Å lette og å lande feier alle unna. |
| `motheriswatching` | r | Mother Is Watching / Mor følger med | At the end a very large shadow passes over, and breathes once. (a band 24 × 2.5 through the place she lands, along the road: 9 B, both) | Til slutt glir en svær skygge forbi og puster én gang. |

**Drawn.** Glo: own rig (bones: body 3, neck 2, head, jaw, tail 3, wings 2×2), 1350 tris, coarse 420, one instanced mesh for all players' dragons; coral red `#e8553c` with a cream belly that **shines in the colour of `petEl`** (fire orange, frost ice blue, storm yellow, wild green); wings flap 3.2 Hz, hover bob, `c.trail` thin. Spit: `flame` ×3 or `cold` / `zap` / `leaf`. Shadow on the ground, `D.SHADOW`. a: dives (.18 s), claws, `dust`, flies with the monster hanging, a dotted line of `D.LINE` shows the way. b: `flame` cone as the brazier tower's, colours by element; sweep visible as it happens. c: a swirl runs from the source into the mouth (`c.streak` ×5), Glo swells 25 % for .3 s. r: Glo grows to 2.6 u wingspan in .5 s behind a `flash`, the figure sits (new pose `ride`), breath as a band of `flame` with `D.SCORCH` under, large shadow. MOMENT `#5a1030` / `#ff8a5c`.
**Heard.** `glo_bite` (small snap, LIMIT 5), `glo_spit` (short hiss, LIMIT 5), `glo_chirp` idle every 14 to 30 s, a `fetch` (loop_wings burst + yelp), b `breath` (1 s roar, small dragon, filtered noise), c `swallow` (gulp, pitch by element), `pardon` (it is what you think, .3 s, warm), r `r_embla` (wing stroke + big roar), `ult('embla')`: flute melody that the brass takes over.
**Bot.** Glo on the foremost. a on the foremost ordinary one beyond two thirds of the road, or thieves. b at 3 in the cone. c picks an element the nearest towers do **not** have. r at 7 near or a boss; flies along the road toward the gate and back.
**Worth, rank 2.** a 3 B + 6 s of road per 9 s. b 10 B + burning per 10 s. c 24 % on her a little more than half the time, plus reactions. r 19 B per monster in the way for 8 s.
**Goes with.** Any mix of towers: she is the one who brings the missing element. Ley Pylon.
**Opened by** 350 stardust.

**Figure.** Slight, windblown, one shoulder in thick leather where the dragon sits. Signature: coral red against dark green.
- Dims as Linnea, hipY .48, armL .18. `style {cycle 2.1, stride .48, lift .22, bounce .04, lean .24, width .9, sway 1.1, stance .09}`.
- Hair `#7c2f3a` (dark red), chin long, blown to one side, always one singed lock (ends in `#3a3140`). Eyes amber. Two small burns on the chin.
- Outfit: dark green flying jacket `#2f5548` with a thick collar of pale wool, left shoulder and arm in layered leather with claw marks, scarf in the player's colour (two tails, chain), breeches, tall laced boots, a belt with a horn and a bag of dried fish.
- No weapon: a short whistle of bone on a cord (the `bow` bone carries it, 40 tris). Attack pose: points with the whole arm, two fingers, body half turned; left hand shades her eyes.
- Companion: at rest Glo lies round her neck like a scarf and yawns; when she walks it sits on the shoulder pad; looks the other way than she does.
- Faces: `joy`, `smirk`, `startle` when Glo burps. Poses: `a` .4 s (throws the arm), `b` .5 s (both arms wide, breathes out too), `c` .5 s (opens her mouth to show how), `r` mount .4 s, `ride` loop, land .4 s.
- 7600 tris plus Glo.

### 3.9 ylva · Ylva (new)
**Fantasy.** She and the wolf have an agreement, and the monsters are not part of it. · **Job.** The one who goes up and gets what flies, and holds what runs.

| | EN | NO |
|---|---|---|
| line | She and the wolf have an agreement. The monsters are not part of it. | Hun og ulven har en avtale. Monstrene er ikke med på den. |
| desc | Comes from the northernmost island, where they have two words for warm, and both are complaints. | Kommer fra den nordligste øya. Der har de to ord for varme, og begge er klager. |
| basic | **Ice Spear** · A long thrust straight ahead, through everybody in the way. The very tip hits hardest. Grim the wolf bites along. | **Isspydet** · Et langt støt rett fram, gjennom alle som står i veien. Selve spissen treffer hardest. Ulven Grim biter med. |

The wolf's name is **Grim** in both languages.

**Basic, by hand.** A line 4.6 u long, half width .55. Whoever is in the outer 1.3 u takes ×1.5 and is counted as a clean hit (bright `glint`). Reaches flyers as Saga does. Skill: dance at exactly spear's length. Grim stays within 5 u of her and bites the one she last hit: .36 B per .8 s, slows to 90 % for .8 s, no mark.

| slot | id | name EN / NO | shape | numbers | cd | element |
|---|---|---|---|---|---|---|
| a | `leap` | Leap / Sprang | path to a place, 2 to 7.5 u, landing r 1.9; flyers within 2.4 u of the landing or the arc | 1.8 / 2.3 / 2.7 / 3.5 B; flyers +40 % and down for 2.2 / 2.8 / 3.2 / 4.0 s | 8.5 / 8 / 7.5 / 6.5 | frost |
| b | `seize` | Hold It / Hold den | unit, reach 11 | Grim runs there (14 u/s), jumps if it flies, and holds it 1.8 / 2.3 / 2.8 / 3.6 s: .5 / .6 / .7 / .9 B per .5 s | 13 / 12 / 11 / 9.5 | none |
| c | `howl` | Howl / Hyl | self, r 5 / 5.5 / 6 / 7 | turned for 1.2 / 1.5 / 1.7 / 2.2 s, then slowed to 80 % for 2 s | 19 / 18 / 17 / 15 | none |
| r | `fimbul` | Fimbulwinter / Fimbulvinter | place, reach 12, r 5.5 / 6 / 6.3 / 7 | everything freezes for 1.7 / 2.2 / 2.5 / 3.2 s; snow for 5 s: .4 / .5 / .6 / .75 B per .5 s; at the end the ice breaks for 3 / 4 / 4.6 / 6 B | 74 | frost |

- Leap: both. In the air for .32 s, over hedges and towers, lands on walkable ground. If a flyer is caught she follows it down and lands under it. Flying bosses: +40 %, down at most 2 s.
- Hold It: reach counted from Grim. Elites and heavy ones are held 60 % of the time. Bosses are bitten for the whole time and slowed to 75 %. If the prey falls, Grim lets go and is back at once. She has no wolf bites meanwhile.
- Howl: thieves drop what they carry. Bosses slowed to 70 % for 2 s. Monsters in a flock (bats) turn for twice as long.
- Fimbulwinter: bosses are not frozen but slowed to 50 % for 5 s. Frozen flyers sink, as today. Burning fires in the circle go out (and make one Steam burst each on whoever stands there).

| text EN | text NO |
|---|---|
| Leaps to where you point, spear first. What flies there comes down with her. | Hopper dit du peker, med spydet først. Det som flyr der, blir med henne ned. |
| Grim grabs one of them and keeps hold for {hold} seconds. Bosses just get bitten. | Grim får tak i én av dem og holder fast i {hold} sekunder. Sjefer blir bare bitt. |
| Everybody nearby remembers what wolves are, and turns back for {fear} seconds. | Alle i nærheten kommer på hva ulver er, og snur i {fear} sekunder. |
| A whole winter over one place. Everything freezes, it snows for {dur} seconds, and then the ice breaks. | En hel vinter over ett sted. Alt fryser til, det snør i {dur} sekunder, og så sprekker isen. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `fromonetothenext` | a | From One to the Next / Fra den ene til den neste | If she fells something or brings a flyer down, she can leap again at once, up to {n} times in a row. (n 3) | Feller hun noe eller tar ned noe som flyr, kan hun hoppe igjen med en gang, opptil {n} ganger på rad. |
| `icecrown` | a | Ring of Ice / Isring | Spears of ice shoot up where she lands, {r} steps wide, and hold them for {dur} seconds. (r 3.0, +1.2 B, held .9) | Der hun lander, skyter det opp spyd av is, {r} skritt bredt, og de holder alle fast i {dur} sekunder. |
| `shakeit` | b | Shake / Rist | Small ones are finished at once, and Grim goes on to the next until the time is up. (cost ≤ 1.5 and not elite: felled; at most one per .5 s) | Små monstre er ferdige med én gang, og Grim går videre til neste til tida er ute. |
| `draghome` | b | Drag / Dra | Drags it back along the road as long as he has hold of it. (2.6 u/s, heavy 1.3) | Drar den tilbake langs veien så lenge han har tak. |
| `backsturned` | c | Backs Turned / Ryggen til | Those who turn take {k%} more damage until they turn again. (k .35) | De som snur, tar {k%} mer skade til de snur igjen. |
| `answered` | c | Answered / Svar fra fjellet | Somebody answers from far off. Wardens within {r} steps attack {rate%} faster for {dur} seconds. (r 14, rate .25, dur 6) | Noen svarer langt borte. Voktere innen {r} skritt angriper {rate%} raskere i {dur} sekunder. |
| `thepack` | r | The Pack / Ulveflokken | {n} wolves of ice come with the snow and bite for {dur} seconds. (n 4, dur 8, each .5 B per .5 s, go for the foremost, both, slow .7) | {n} ulver av is kommer med snøen og biter i {dur} sekunder. |
| `longwinter` | r | Long Winter / Lang vinter | The ground stays ice for {dur} seconds. Nobody gets anywhere on it. (dur 10, slowed to 50 %, frost mark each 2 s, ground) | Bakken er is i {dur} sekunder. Ingen kommer noen vei på den. |

**Drawn.** Basic: `dolls`-like thrust: one long thin `c.stroke` in ice blue, `ice6` at the tip, `glint` on a clean hit. Grim: own rig (body 3, head, jaw, tail 2, legs 4×2), 1550 tris, coarse 480, instanced; white-grey fur in thick tufts, dark mask, ice-blue eyes that glow, collar in the player's colour, paw prints of `rime`. a: crouch, `c.trail` in an arc, `frostPulse` small at landing, a caught flyer spins down with `scale` and `rime`. b: Grim is a `c.streak` of white, `D.TARGET` under the prey, he hangs on and shakes his head. c: three rings of thin lines go out from her and the wolf (`musicPulse` in white), monsters get a drop of sweat (`drop`) and turn. r: `overlay.tone`, snow in a tall cylinder (one instanced field of 160 flakes), `D.FROST`, all monsters in the existing frozen look, the end: `ice6` ×40, `c.flash`. MOMENT `#123c5c` / `#c8f4ff`.
**Heard.** `spear_thrust` (air + ice ping on the tip, LIMIT 5), `grim_bite` (LIMIT 3), a `leap` (dash longer) and `leap_land` (frost crack), b `seize` (growl, .5 s), c `howl` (real interval: glides up a fifth, second voice from the wolf after .2 s), r `r_ylva` (evo_frost, wind 5 s), `ult('ylva')`: low strings, one horn.
**Bot.** Walks as Saga but stops at 4 u. a on any flyer within 7.5 u first, else 3 walkers. b on the strongest ordinary one, runners, thieves. c when 4 within r and the front is past half the road. r at 7 within r, or boss.
**Worth, rank 2.** a 7 B + a flyer 2.8 s on foot per 8 s. b 5 s worth 5 B per 12 s. c 5 to 8 s of walking back ×2 per 18 s. r 60 to 90 B + 15 s of holding.
**Goes with.** Fire (Steam burst under the snow: bring Flint), Thunder Spire (Shatter on everything frozen). She covers for a hand of towers without reach into the air.
**Opened by** felling 100 flying monsters.

**Figure.** Long legs, wide fur over the shoulders, a spear half as tall again as she is. Signature: ice white with one red stripe.
- Dims: hipY .575, legs .235/.235 (as Saga), shoulderW .135. `style {cycle 2.0, stride .56, lift .20, bounce .03, lean .30, width .85, sway .9, stance .10}`.
- Hair `#eef4fb`, shaved on the left side, the rest in a high tail of thin braids (chain, 3), face paint: one red stripe across both eyes. Eyes pale blue. Skin `#e9bfa2`.
- Outfit: collar and half cape of thick white fur (lock geometry, not a texture), dark grey-blue wool tunic with woven border in the player's colour, leather wraps on the forearms, fur boots, a row of wolf-tooth shaped ice beads at the belt.
- Weapon: spear 1.95 long, ash shaft with red binding, blade of clear ice `M.glow` .25 inside `M.enamel`, `root` .55, `tip` 1.25 in front of the hand. `kind 'staff'`, own `attack`: thrust from the hip, hand slides on the shaft (two-handed, `fore` −.25).
- Companion: Grim walks at her left heel, sits when she stands for 3 s, puts his head under her hand in `idle`, lies down in `victory`.
- Faces: `determined`, `smirk`, a rare `happy` only toward the wolf. Poses: `a` leap .32 s plus landing .25 s in a deep knee, `b` .3 s (points with the spear, one word), `c` .8 s (head back, both), `r` 1.2 s (spear into the ground, both hands, breath like smoke).
- 8400 tris plus Grim.

### 3.10 ravn · Ravn (new)
**Fantasy.** Was just here. · **Job.** Gets behind them, rearranges them, is several people for a while. The hardest to play and the best on single big ones.

| | EN | NO |
|---|---|---|
| line | Was just here. | Var her akkurat. |
| desc | Nobody has seen him arrive. The sky guard has a file on him. It is empty, and it used to be thicker. | Ingen har sett ham komme. Himmelvakta har en mappe på ham. Den er tom, og den var tykkere før. |
| basic | **Raven Knives** · Three at a time, short reach. From behind they count for half as much again. | **Ravnekniver** · Tre om gangen, kort rekkevidde. Bakfra teller de halvannen gang. |

**Basic, by hand.** Fan of ±.11 rad: all three hit one monster within 3.5 u, neighbours further out. From behind = the knife flies within 75° of the way the monster is walking. Skill: be on the gate side of them. `shadowstep` gets you there.

| slot | id | name EN / NO | shape | numbers (B = three knives) | cd | element |
|---|---|---|---|---|---|---|
| a | `shadowstep` | Shadow Step / Skyggesteg | place, reach 6.5 / 7 / 7.5 / 8.5 | he is there at once; a copy stays for 3 / 3.5 / 4 / 5 s and throws for 40 / 45 / 50 / 62 %; his first throw within 1.5 s is from behind and a crit whatever way they look. Press again within that time: back to the copy | 8.5 / 8 / 7.5 / 6.5 | none |
| b | `tradeplaces` | Trade Places / Bytt plass | unit, reach 12 | he and the monster change places; with it come 0 / 1 / 2 / 3 of its nearest within 1.8 u; put back at most 9 / 11 / 12 / 15 u; 1.0 / 1.3 / 1.5 / 2.0 B | 15 / 14 / 13 / 11 | none |
| c | `blackout` | Blackout / Mørklegg | place, reach 10, r 3.4 / 3.6 / 3.8 / 4.3 | 4 / 4.5 / 5 / 6.5 s: blinded, slowed to 70 %, everybody hits 12 / 16 / 19 / 25 % harder, and Ravn is always behind them | 18 / 17 / 16 / 14 | none |
| r | `fourofhim` | Four of Him / Fire av ham | self | 6 / 7.5 / 8.5 / 10.5 s: three copies around him (2.2 u) do every throw with him, aimed at the pointer, for 50 / 60 / 66 / 80 %; all from behind | 72 | none |

- Trade Places: both. The monster lands on the nearest bit of its road to where he stood, a flyer straight there at its own height. Never nearer the Hearth than it was: then only he moves. So stand far out, point at the one that is about to get through. Heavy ones come alone (no neighbours). Bosses: 3 u back, and he still gets to their place. Not predicted (2.5).
- Shadow Step goes through everything, lands on walkable ground. The copy is a soldier kind `copy`, blocks nobody, cannot be hurt, and throws at the monster nearest itself within 7 u, in his rhythm.
- Blackout: the shaman cannot heal, the knight's shield does not count, spit and webs are not thrown, the shade is seen, a digger stays above ground.

| text EN | text NO |
|---|---|
| Steps through the dark and leaves a copy that keeps throwing. Press again to be back there. The first throw afterwards always comes from behind. | Går gjennom mørket og setter igjen en kopi som kaster videre. Trykk igjen for å være tilbake der. Det første kastet etterpå kommer alltid bakfra. |
| He and the monster change places. Stand far out on the road, and it gets a long way to walk. | Han og monsteret bytter plass. Stå langt ute på veien, så får det langt å gå. |
| A piece of night for {dur} seconds. Those inside can neither throw, heal, steal nor hide behind a shield, and everybody hits them {k%} harder. | Et stykke natt i {dur} sekunder. De som er der inne, kan verken kaste, lege, stjele eller gjemme seg bak skjold, og alle treffer dem {k%} hardere. |
| For {dur} seconds there are four of him. Each of them claims to be the real one. | I {dur} sekunder er det fire av ham. Alle sier de er den ekte. |

| form | of | name EN / NO | what, text EN | text NO |
|---|---|---|---|---|
| `rightthrough` | a | Right Through / Tvers gjennom | Whoever stands between there and here is cut on the way. (2.2 B, width 1.2, from behind, both ways) | De som står mellom der og her, får et kutt på veien. |
| `twoofhim` | a | Two of Him / To av ham | May be done twice before it has to rest, and every copy stays. (at most 3 copies at once) | Kan gjøres to ganger før den må hvile, og hver kopi blir stående. |
| `fairtrade` | b | Fair Trade / Rettferdig bytte | Takes everybody within {r} steps, up to {n}, but only {mul%} as far. (r 2.6, n 7, mul .6) | Tar med alle innen {r} skritt, opptil {n}, men bare {mul%} så langt. |
| `whichway` | b | Which Way Was It / Hvilken vei var det | They arrive confused, and begin by walking the wrong way for {dur} seconds. (dur 1.6) | De kommer fram forvirret og begynner med å gå feil vei i {dur} sekunder. |
| `newmoon` | c | New Moon / Nymåne | {r%} wider, and nothing that flies finds its way out before it is over. (r ×1.3; flyers circle inside, bosses not) | {r%} bredere, og det som flyr, finner ikke ut før det er over. |
| `lightfingers` | c | Light Fingers / Lange fingre | Monsters that fall in the dark pay {k%} more. (k .5, at most 30 coins per cast) | Monstre som faller i mørket, betaler {k%} mer. |
| `longnight` | r | Long Night / Lang natt | Every monster one of the four fells makes it last {s} seconds longer, at most {max}. (s .4, max 6) | Hvert monster en av de fire feller, gjør at det varer {s} sekunder lenger, høyst {max}. |
| `outonwings` | r | Out on Wings / Ut på vinger | At the end the copies burst into ravens, {n} in all, and each finds somebody. (n 12, 1.5 B, both, seek within 12 u) | Til slutt sprekker kopiene og blir til ravner, {n} i alt, og hver av dem finner noen. |

**Drawn.** Knives: black with a pale edge (`ProjectileKind 'knife'`, 60 tris), thin `c.trail` mint. From behind: a short crossed `slash` in mint. a: he folds into a flat ink shape and is gone (scale x to 0 in .08 s), `smoke` dark ×8 and three black feathers (`lint` recoloured), same at arrival; the copy is his own figure mesh in one flat dark colour with mint eyes (`ghost.ts` material, instanced, coarse geometry). b: both places show a flat black circle `D.BLOT` for .2 s, a `c.streak` between. c: a low dome of darkness: `D.HAZE` nearly black with stars in it, monsters inside drawn as silhouettes with light eyes (`k` tint on the instance), edge bright so that it reads on dark levels. r: the three step out of him to three sides. MOMENT `#0f1420` / `#9ff2e0`.
**Heard.** `knife_throw` (three soft ticks, LIMIT 5), `knife_back` (a dry extra click, LIMIT 5), a `shadowstep` (air sucked in, .15 s, then a feather), b `tradeplaces` (two notes that change places), c `blackout` (everything else −4 dB in a low-pass for .6 s, one owl), r `r_ravn` (raven call, four steps), `ult('ravn')`: plucked strings in four, one after another.
**Bot.** Stays 4 u behind the foremost group on the gate side. a to get there. b on anything within 7 u of the Hearth while he is more than 9 u further out, on heavy ones and elites first. c when 2 casters or healers are inside, or 5 monsters under two towers, or boss. r on a boss, elite, or 7 near.
**Worth, rank 2.** a 5 B + .45 of his basic for 3.5 s = 8 B per 8 s. b 2.6 B + 10 s of road per 14 s. c 16 % on everything inside 4.5 of 17 s. r 7.5 s of ×2.8 and always from behind: 30 B on one target, 60 on groups.
**Goes with.** Tinn (queues), the Portal Arch (back again), Knights' Hall (they hold them still with their backs to him: soldiers make monsters face away).
**Opened by** three islands on Proper without a scratch on the Hearth.

**Figure.** Thin, leaning, long coat that ends in feathers, hood and half a mask. Signature: black with pale mint.
- Dims: hipY .545, legs .225/.22, shoulderW .125, neckY .90. `style {cycle 2.3, stride .58, lift .10, bounce .016, lean .36, width .7, sway .6, stance .08}`: he hardly bounces, he slides.
- Hair black `#23262f` with a blue cast, falls over one eye, one white lock. Visible eye mint `#9ff2e0`, `M.glow` .4. Lower half of the face behind a scarf in the player's colour that is the longest of all (chain 5). Skin `#f3ded2`.
- Outfit: long coat in near black `#1d222c`, the hem cut in three rows of feather shapes (chains `cape A-D`), lining mint, two crossed belts with knives, fingerless gloves, soft boots without heels.
- Weapon: three knives fanned in the right hand (`kind 'staff'`, own `attack`: a flick from the hip, left and right hand in turn). Never the same throw twice in a row (3 variants).
- Companion: none; a raven sits on his shoulder in the menu only, and is gone when you look again.
- Faces: `smirk`, `cool`, `startle` never; in `defeat` he is simply not there, only the scarf. Poses: `a` .2 s, `b` .25 s (snaps his fingers), `c` .5 s (pulls the dark down like a curtain with one hand), `r` .9 s (bows to three sides).
- 8300 tris. Copies use the coarse mesh.

## 4. Talents: hero mastery 1 to 20

Choices at 4, 8, 12, 16 and 20. Always one of two (one of three at 12). Free to change between runs on the hero page. All change a rule; one talent is worth 2 to 3 %, all five at most 8 to 10 % for one hero, so they fit the 10 to 15 points of section 14 in ROUND4. Experience per level is growth.md's. Ids `<hero><level><a|b>`, e.g. `linnea4a`. What the other levels give is in section 5.

Each row: **name** · text. Numbers in brackets are for the engineer, not shown.

### 4.1 Level 12, the same for everybody: what the dash is for
| id | EN | NO |
|---|---|---|
| `dash12a` | **Long Stride** · Dashes go a third further. | **Lange steg** · Bykset går en tredel lenger. |
| `dash12b` | **Two Breaths** · Two dashes in store, but each takes a fifth longer to come back. | **To pust** · To byks på lager, men hvert av dem bruker en femdel lenger tid på å komme tilbake. |
| `dash12c` | **Open Hands** · A dash picks up every coin within {r} steps and shakes the nearest tower loose. (r 4; tower within 3 u) | **Åpne hender** · Et byks plukker opp alle mynter innen {r} skritt og løsner det nærmeste tårnet. |

### 4.2 Linnea
| id | EN | NO |
|---|---|---|
| 4a | **Deep Breath** · Standing still, her arrows go through one more. | **Dypt pust** · Når hun står stille, går pilene gjennom ett monster til. |
| 4b | **Light on Her Feet** · Aims steadily while walking too, but only half as well. (+.17 rate) | **Lett på foten** · Sikter stødig også mens hun går, men bare halvparten så godt. |
| 8a | **Two Clouds** · Two Arrow Rains in store. Each takes a third longer to gather. | **To skyer** · To pileregn på lager. Hvert av dem bruker en tredel lenger tid på å samle seg. |
| 8b | **Deep Roots** · What is rooted can neither throw, heal nor steal. (`blind` for the time held) | **Dype røtter** · Det som er rotfestet, kan verken kaste, lege eller stjele. |
| 16a | **Old Grudge** · When the marked one falls, the mark jumps to the strongest nearby and lives out its time there. (8 u; then no cooldown back) | **Gammelt nag** · Når den merkede faller, hopper merket til den sterkeste i nærheten og lever ut tida si der. |
| 16b | **Bounty** · A marked monster that falls pays {n} coins extra. (n 4) | **Skuddpremie** · Et merket monster som faller, betaler {n} mynter ekstra. |
| 20a | **There and Back** · The stag turns at the gate and comes home the same way, {mul%} as strong. (mul .4) | **Tur og retur** · Hjorten snur ved porten og kommer hjem samme vei, {mul%} så sterk. |
| 20b | **Riderless** · The stag shakes loose every tower it passes and carries home every coin on the road. (5 u) | **Uten rytter** · Hjorten løsner alle tårn den passerer, og tar med seg alle mynter på veien hjem. |

### 4.3 Saga
| id | EN | NO |
|---|---|---|
| 4a | **Fourth Beat** · After the heavy stroke comes a quick thrust, {d} steps long. (.6 B, 5 u, width 1, .15 s) | **Fjerde slag** · Etter det tunge slaget kommer et raskt støt, {d} skritt langt. |
| 4b | **Long Arm** · All her strokes reach further. The heavy one is a little lighter. (reach ×1.15, chop 1.8 to 1.6) | **Lang arm** · Alle slagene når lenger. Det tunge er litt lettere. |
| 8a | **Turn Around** · Gold Seam can be pressed again at once, back the way she came, half as hard. (again 2 s) | **Snu** · Gullsøm kan trykkes en gang til med det samme, tilbake samme vei, halvparten så hardt. |
| 8b | **Gold Road** · Wardens who dash through the seam can dash again at once. | **Gullvei** · Voktere som bykser gjennom sømmen, kan bykse igjen med en gang. |
| 16a | **With Interest** · Each thing she catches also charges her great ability a little. (.02, at most .12) | **Rentes rente** · Hver ting hun fanger, lader også den store evnen litt. |
| 16b | **Caught in the Air** · Monsters that are up in the air take a fifth more from everybody. (her own launches) | **Tatt i lufta** · Monstre som er til værs, tar en femdel mer skade av alle. |
| 20a | **Undertow** · The whirling shards drag monsters in toward her. (1.3 u/s, not nearer the Hearth) | **Understrøm** · Bitene som virvler, drar monstrene inn mot henne. |
| 20b | **Whole Again** · When the blade is whole, all three other abilities are ready. | **Hel igjen** · Når sverdet er helt igjen, er de tre andre evnene klare. |

### 4.4 Rune
| id | EN | NO |
|---|---|---|
| 4a | **Blot** · Every fifth drop is a big one and bursts twice as wide. (r ×1.9, splash 1.0) | **Klatt** · Hver femte dråpe er stor og sprekker dobbelt så bredt. |
| 4b | **Margin Notes** · Towers hit inked monsters a little harder. (+7 %) | **Margnotater** · Tårn treffer monstre med blekk på seg litt hardere. |
| 8a | **Bold** · The line goes up into the sky as well. Flyers that cross it lose half their speed for {dur} seconds. (dur 2) | **Fet skrift** · Streken går til værs også. Flygende som krysser den, mister halve farten i {dur} sekunder. |
| 8b | **Comma** · Full Stop is smaller, but ready a quarter sooner. (r ×.85) | **Komma** · Punktum er mindre, men klart en firedel tidligere. |
| 16a | **For Good** · What is struck out loses its shield, and cannot be healed for a while. (shield 0, 6 s) | **For godt** · Det som blir strøket, mister skjoldet sitt og kan ikke leges på en stund. |
| 16b | **Second Thoughts** · Wardens inside the ring get some of their waiting time back too. (25 % of what remains of a, b, c; not his own c) | **Nærmere ettertanke** · Voktere i ringen får også igjen litt av ventetida si. |
| 20a | **Footnote** · The last sign falls on the strongest monster on the whole island, three times as hard. | **Fotnote** · Det siste tegnet faller på det sterkeste monsteret på hele øya, tre ganger så hardt. |
| 20b | **Dedication** · Towers near a sign come loose, and nothing can jam them for {dur} seconds. (3 u, dur 15) | **Dedikasjon** · Tårn i nærheten av et tegn løsner, og ingenting kan sette dem fast på {dur} sekunder. |

### 4.5 Tinn
| id | EN | NO |
|---|---|---|
| 4a | **Kneel** · If he stands still for a second, bolts go through everybody in the row. | **På kne** · Står han stille i ett sekund, går boltene gjennom alle på rekka. |
| 4b | **Lighter Stock** · Loads faster, but bolts go through one fewer. (period ×.85) | **Lettere kolbe** · Lader raskere, men boltene går gjennom én færre. |
| 8a | **Recoil** · Punch Bolt throws him backwards too, and he can dash again at once. (3.5 u) | **Rekyl** · Dundrebolt kaster ham bakover også, og han kan bykse igjen med en gang. |
| 8b | **Traffic Jam** · Monsters that are pushed into others stun them, and themselves. (.6 s each) | **Kø** · Monstre som blir dyttet inn i andre, lammer dem, og seg selv. |
| 16a | **Clear Orders** · Other Wardens also hit harder inside the signal. (+15 %) | **Klare ordre** · Andre voktere treffer også hardere i ringen til signalet. |
| 16b | **Heavy Chain** · Flyers that are hauled down take a quarter more while they walk. | **Tung kjetting** · Flygende som er halt ned, tar en firedel mer skade mens de går. |
| 20a | **One Stays** · When the guards go home, one of them stays until he falls. (at most two on the island) | **Én blir igjen** · Når vaktene går hjem, blir én av dem til han faller. |
| 20b | **Good Neighbours** · Towers near the guards cannot be jammed. (6 u) | **Gode naboer** · Tårn i nærheten av vaktene kan ikke settes fast. |

### 4.6 Flint
| id | EN | NO |
|---|---|---|
| 4a | **Kindling** · The first arrow into an unhurt monster gives two layers at once. | **Opptenning** · Den første pila i et uskadd monster gir to lag på én gang. |
| 4b | **Draught** · What runs, burns better. (burning +30 % on monsters with speed above 2.6) | **Trekk** · Det som løper, brenner bedre. |
| 8a | **Applause** · For each one that goes off, Flare Up is ready a little sooner. (−.3 s each, at most 3) | **Applaus** · For hver som går av, er Bluss opp klar litt tidligere. |
| 8b | **Hot Feet** · Running through somebody else's fire makes Strike ready again. (once per run; any fire zone, also a tower's) | **Varme føtter** · Løper han gjennom andres ild, er Fyr løs klar igjen. |
| 16a | **Family Friend** · The light also calls everyone who is on an errand, from twice as far away. (thieves, saboteurs) | **Venn av familien** · Lyset lokker også alle som er ute i et ærend, fra dobbelt så langt unna. |
| 16b | **Good Manners** · The light thanks for the company: {n} coin for each that stood round it. (n 1, at most 10) | **God folkeskikk** · Lyset takker for selskapet: {n} mynt for hver som sto rundt det. |
| 20a | **It Was on Purpose** · All his other fires on the island flare up at the same moment. (3 B, r 2 each) | **Det var meningen** · Alle de andre bålene hans på øya blusser opp i samme øyeblikk. |
| 20b | **Embers** · Afterwards he attacks faster for as long as the fire burns. (+40 %) | **Glør** · Etterpå angriper han raskere så lenge bålet brenner. |

### 4.7 Naal
| id | EN | NO |
|---|---|---|
| 4a | **One More** · The light goes on to one more, each a little weaker. (bounce 3, ×.64) | **Ett sting til** · Lyset går videre til ett monster til, hvert av dem litt svakere. |
| 4b | **Full Circle** · The last jump goes back to the first. (×.5 of the first hit) | **Rundt og tilbake** · Det siste hoppet går tilbake til den første. |
| 8a | **Both Hands** · The heavy ones come the whole way too. | **Med begge hender** · De tunge kommer også hele veien. |
| 8b | **Loose End** · When one in the seam falls, another is sewn on. (nearest within 4 u, at most 6 per cast) | **Løs ende** · Når en i sømmen faller, blir en annen sydd på. |
| 16a | **Long Line** · The thread holds for half as long again. (18 u) | **Lang line** · Tråden holder halvannen gang så langt. |
| 16b | **Safe Knot** · When the thread lets go, nothing can jam the tower for {dur} seconds more. (dur 10; a friend keeps half the pace for 3 s) | **Sikker knute** · Når tråden slipper, kan ingenting sette tårnet fast de neste {dur} sekundene. |
| 20a | **Everybody Home** · Her friends' abilities are ready sooner. (a third of what remains) | **Alle hjem** · Evnene til vennene hennes blir klare tidligere. |
| 20b | **Not Yet** · If the Hearth is about to go out while this is ready, it happens by itself. Once per island. (Hearth at 1, then the cast) | **Ikke ennå** · Er Stjerneilden i ferd med å slukne mens denne er klar, skjer den av seg selv. Én gang per øy. |

### 4.8 Tora
| id | EN | NO |
|---|---|---|
| 4a | **Halfway** · If she walks toward the hammer and catches it early, the next throw is harder. (moving within 40° of it at the catch: +30 %) | **På halvveien** · Går hun hammeren i møte, blir neste kast hardere. |
| 4b | **Longer Shaft** · Throws further, but it takes longer to come home. (range 11, home 20) | **Lengre skaft** · Kaster lenger, men den bruker lengre tid hjem. |
| 8a | **Patience** · The hammer stays in the ground until she calls it. (at most 12 s; +3 % per s, at most +30 %) | **Tålmodighet** · Hammeren blir i bakken til hun roper på den. |
| 8b | **Earthed** · Flyers close to its way home are pulled down. (2.5 u, 1.5 s) | **Jordet** · Flygende tett ved veien hjem blir dratt ned. |
| 16a | **Good Steel** · A tower she has tempered keeps the lightning until the wave is over. (only the storm mark, and only on a tower without an element of its own) | **Godt stål** · Et tårn hun har smidd, beholder lynet til bølgen er over. |
| 16b | **Draws It In** · The rod also catches what is thrown at towers nearby. (spit, web, sting within 6 u; −1 s each) | **Trekker det til seg** · Staven fanger også det som blir kastet på tårn i nærheten. |
| 20a | **Heard on the Next Island** · Every flyer there is comes down, but for a shorter time. (whole island, ×.6) | **Hørt på naboøya** · Alt som flyr på hele øya, kommer ned, men i kortere tid. |
| 20b | **Anvil** · Towers within the inner ring are tempered by it. (as rank 2, without its form) | **Ambolt** · Tårn i den indre ringen blir smidd av det. |

### 4.9 Embla
| id | EN | NO |
|---|---|---|
| 4a | **Long Leash** · Glo flies further out, and bites a little lighter. (range 12, ×.9) | **Langt bånd** · Glo flyr lenger ut og biter litt lettere. |
| 4b | **Stay** · Glo stays where you last pointed until you call. (release: stays 6 s; a dash calls it) | **Bli** · Glo blir der du pekte sist, til du roper. |
| 8a | **Not There, There** · Press again while Glo carries, and it is dropped where you point. (nearest road within 3 u, within 12 u, never nearer the Hearth) | **Ikke der, der** · Trykk igjen mens Glo bærer, så slippes den der du peker. |
| 8b | **Snack** · If the prey has a mark, Glo swallows it on the way. (as Swallow, 6 s, without its cooldown) | **Matbit** · Har byttet et merke, svelger Glo det på veien. |
| 16a | **Deep Lungs** · The breath goes on longer and sweeps back again, half as hard. | **Dype lunger** · Pusten varer lenger og feier tilbake igjen, halvparten så hardt. |
| 16b | **Good Appetite** · Every reaction Glo starts makes the taste last longer. (+.5 s, at most +4; does not move the floor) | **God appetitt** · Hver reaksjon Glo setter i gang, gjør at smaken varer lenger. |
| 20a | **Passengers** · Wardens close by at take-off are quicker on their feet and hands as long as it lasts. (5 u; speed +25 %, rate +20 %) | **Passasjerer** · Voktere i nærheten når de letter, er raskere til beins og på hendene så lenge det varer. |
| 20b | **Window Seat** · Glo finds the coins by itself: everything that falls under them is picked up twice. (+100 %, at most 25 per ride, through `w.extra`) | **Vindusplass** · Glo finner myntene selv: Alt som faller under dem, telles dobbelt. |

### 4.10 Ylva
| id | EN | NO |
|---|---|---|
| 4a | **Longer Tip** · More of the spear counts as the tip. (outer 2.0 u) | **Lengre odd** · Mer av spydet teller som spiss. |
| 4b | **Third Time** · Every third thrust goes half as far again. (6.9 u, tip at the end of it) | **Tredje gang** · Hvert tredje støt går halvannen gang så langt. |
| 8a | **Run-Up** · A leap straight after a dash hits harder. (within .8 s, +35 %) | **Tilløp** · Et sprang rett etter et byks treffer hardere. |
| 8b | **Soft Paws** · Grim leaps along and bites what is left. (.9 B, slowed to 70 % for 1.5 s, r 1.9) | **Myke poter** · Grim hopper med og biter det som er igjen. |
| 16a | **Good Boy** · If the prey falls while he holds it, he is ready again twice as fast. (half the cooldown) | **Flink gutt** · Faller byttet mens han holder det, er han klar igjen dobbelt så fort. |
| 16b | **Wakes the Dead** · The howl also shakes towers loose and gives Wardens their dash back. (r of the howl) | **Vekker de døde** · Hylet løsner også tårn og gir voktere bykset tilbake. |
| 20a | **Home Ground** · Wardens walk and attack faster in the snow. (speed +25 %, rate +20 %) | **Hjemmebane** · Voktere går og angriper raskere i snøen. |
| 20b | **Hard Frost** · Those who fall while frozen shatter and take their neighbours along. (1.6 B, r 1.6) | **Hard frost** · De som faller mens de er frosset, splintres og tar med seg naboene. |

### 4.11 Ravn
| id | EN | NO |
|---|---|---|
| 4a | **Full Hand** · Every third throw is five knives. | **Full hånd** · Hvert tredje kast er fem kniver. |
| 4b | **Only Backs** · From behind they count for three quarters more, from the front a little less. (×1.75; front ×.9) | **Bare rygger** · Bakfra teller de tre firedeler mer, forfra litt mindre. |
| 8a | **Back So Soon** · When he returns to the copy, everybody round it gets a cut. (1.6 B, r 2, from behind) | **Alt tilbake** · Når han vender tilbake til kopien, får alle rundt den et kutt. |
| 8b | **Patient Copy** · The copy stays twice as long if he does not go back. | **Tålmodig kopi** · Kopien blir dobbelt så lenge hvis han ikke går tilbake. |
| 16a | **Pickpocket** · Everyone who changes places pays {n} coins on the way. (n 2) | **Lommetyv** · Alle som bytter plass, betaler {n} mynter underveis. |
| 16b | **Lies in Wait** · The dark does not begin to fade until somebody has walked into it. (at most 15 s; two at once) | **Ligger på lur** · Mørket begynner ikke å blekne før noen har gått inn i det. |
| 20a | **Solid Shadows** · The copies stop monsters on foot, as guards would. (hp 180 each, `holdable`) | **Solide skygger** · Kopiene stanser monstre til fots, slik vakter ville gjort. |
| 20b | **One Too Many** · Five of him, and he cannot quite explain it. (four copies, each ×.85) | **Én for mye** · Det er fem av ham, og han kan ikke helt forklare det. |

## 5. Outfits and titles

Mastery levels give: 2 portrait frame in the hero's colour · 6 first outfit · 10 a new greeting pose in the lobby (`hello2`) · 14 second outfit · 18 a trail when they dash, in the player's colour · 20 talent, title and gold thread in the outfit (`M.brass` rim on cape, coat or collar). Levels between give stardust (growth.md).

An outfit is a **palette**, never new geometry: each spec gets named colour slots (`pal.main, second, lining, metal, hair`) in place of today's constants. `tint` parts stay the player's colour always, so that nobody is mistaken for another.

| hero | 6 EN / NO | colours | 14 EN / NO | colours | title at 20 EN / NO |
|---|---|---|---|---|---|
| linnea | Autumn / Høst | `#b5532a #6b2d1c #f2c35a` | Northern Night / Nordlysnatt | `#1f4a5c #10303d #7ef0c0` | The Long Sight / Den langsynte |
| saga | Ember Steel / Glostål | `#3a3440 #b0402c #ffc46a` | Sea Glass / Sjøglass | `#dff3ee #2b6f72 #f2bd4b` | The Mended / Den lappede |
| rune | Fair Copy / Renskrift | `#ece6f7 #6a52c8 #1d1a3a` | Red Ink / Rødt blekk | `#3a1622 #c83a4e #ffb3a8` | Author / Forfatteren |
| tinn | Parade White / Paradehvit | `#f4f1e8 #2b3f7d #e0b04c` | Storm Watch / Stormvakt | `#2a3550 #6f8fb8 #ffd35c` | Major / Major |
| flint | Blue Flame / Blå flamme | `#2c5fd8 #bfe6ff #2a2f4a` | Charcoal / Trekull | `#3a3438 #ff6a2c #1e1a20` | Known to the Fire Brigade / Kjent av brannvesenet |
| naal | Morning / Morgen | `#f6d6c8 #e88aa0 #fff3df` | Moon Thread / Månetråd | `#3a3f78 #b9c6ff #e8f0ff` | She Who Mends / Hun som lapper |
| tora | Copper / Kobber | `#b8683a #3d2a2a #7fe0d0` | Squall Line / Uværsfront | `#4a4f63 #cfd6e6 #ffe45c` | Master Smith / Mestersmed |
| embla | Moss Dragon / Mosedrage | jacket `#6b4a2f`, Glo `#5fa84a` | Night Dragon / Nattdrage | jacket `#2a2540`, Glo `#4a3f9a` | Somebody's Mother / Moren til noen |
| ylva | Brown Bear / Brunbjørn | fur `#7a4e30`, Grim `#6a4a3a` | Midnight Sun / Midnattssol | fur `#f6dcae`, Grim `#2c3040` | One of the Pack / En av flokken |
| ravn | Dove / Due | `#dfe3ea #8a93a8 #ff9fb0` | Magpie / Skjære | `#14161c #ffffff #3fa0c8` | Nobody / Ingen |

## 6. Bots

`controls.md` 17 decides aim, need and second press. Own conditions where a generic value is not enough (they replace `need`):

| ability | the bot casts when |
|---|---|
| `huntmark` | boss in reach at once; else somebody with more than 12 B left |
| `answer` | 2 throws in the air within 6 u, or a jammed tower within 4 u, or a boss in `windup` within 9 u |
| `inkline` | 3 monsters within 5 u behind the chosen place and a tower that reaches it |
| `strikeout` | 3 inside that have passed .65 of the road, or anybody within 8 u of the Hearth |
| `anchorbolt` | 2 flyers inside, or one with cost ≥ 4 |
| `onmymark` | 3 towers reach, and a boss, an elite or 5 inside |
| `wisp` | 4 inside, place at least 4 u from the Hearth, 2 towers reach it |
| `haulin` | a flyer, or the one with least road left if the bot stands behind it, or a linked one |
| `lifeline`, `temper` | wave running, tower fired within 2 s and is jammed or best by damage |
| `patchwork` | as today, or 3 jams |
| `swallow` | nothing held: picks an element that fewest towers within 8 u have |
| `ride` | 7 within 10 u or boss; steers along the road toward the gate, turns at half time |
| `howl` | 4 inside, the foremost past half the road |
| `tradeplaces` | bot at least 9 u further out than the victim; victim within 7 u of the Hearth, or heavy or elite |
| `blackout` | 2 healers, throwers or shields inside, or 5 with two towers, or boss |

Where they stand: melee (saga, ylva) go to the front group, ylva at 4 u; ravn 4 u on the gate side of it; naal and tora between the front and the Hearth; embla beside the nearest plot with something to pay, always; others at .8 of their range. **Order of points**: `ORDER` in growth.md 2.8 and nothing else.

## 7. Blessings that care who you are

Where `src/content/charms.ts` has hero lists (names may change, ids stay):

| list | now |
|---|---|
| `SHOOT` (steadyhand, restless, fulldraw, bigbuttons) | linnea rune tinn flint naal tora. Ravn gets `restless`, `bigbuttons`; embla only `bigbuttons` |
| `ricochet` | linnea rune flint ravn |
| `whetstone` | everybody but rune |
| `waltz` | saga ylva |
| `fullturn` | saga |
| `indelible` | rune |
| extra shots (`splitquill` and the like) | tora: one more hammer to the side, ×.5 · embla: Glo bites one more · ylva: one more thrust at ±.35 rad, ×.5 · ravn: one more knife |
| charm needs `'fire'` | true also for flint and for embla |
| "first ability" (`quickfingers`, `masterkey`, `echo`) | slot a, for everybody. `echo` of a moving ability repeats the blow at the landing, not the movement |

The cards of the four new Wardens are `longway appetite packhunt frombehind` in growth.md 3.

**Where this section and growth.md 3 differ, growth.md wins**: `restless steadyhand fulldraw` go by `HeroDef.steady`, `bigbuttons` and `masterkey` by the lists and the slot given there, and `echo` repeats `HeroDef.echo` (linnea b · saga a · rune b · tinn a · flint b · naal b · tora c · embla b · ylva c · ravn c).

## 8. Night Horde

Each hero brings weapon, trait, two practice traits, ability **a** and the great one. Same button, shape and preview as above. The tables of the six old weapons stay, with new words (horde.md) and these **start values** for the known faults:

| | from | to | why |
|---|---|---|---|
| saga `opener` dmg | 11 | 10 | too strong |
| saga trait, armour | 1 + level/6 | 1 + level/9 | |
| saga great ability, untouchable | 6 s | 4.5 s (damage per s ×1.15) | |
| flint `matches` dmg, cd | 6.1, 1.7 | 7.2, 1.55 | too weak |
| flint trait, fire | +.15 | +.25 | |
| teams of four | | horde.md: monster health per player, not the heroes | |

### 8.1 Ability a in the Horde
**Superseded by `horde.md` 4** (beetles, seconds, texts). What the abilities *are* stands here; where a number differs, take the one there. Saga's opener keeps 11: the cut to 10 in the table above is not made (`horde.md` 17.1).

Damage in `beetle(w)`, with might. Roads do not exist here: "put back" means straight away from the nearest Warden.

| hero | what it does here | beetles | cd s |
|---|---|---|---|
| linnea | Root Arrow: line 14, root r 2.6, held 1.6 s (bosses slow .7) | 3.5 | 9 |
| saga | Gold Seam: path 6.5, untouchable on the way | 1.2, then 3.4 | 9 |
| rune | Draw the Line: span 6, nobody crosses for 2.4 s, bosses at half speed | 1.5 | 10 |
| tinn | Punch Bolt: 18 × 1.3, knock 5 | 4.5 | 10 |
| flint | Flare Up: r 4.2 at the point, whoever burns goes off | 3.6, half to others within 1.8 | 6.5 |
| naal | Haul In: up to 5 in the line, pulled to 2.5 u in front of her, held 1.2 s | 2.5 | 9 |
| tora | Called Home: lands r 2.4, stays 3 s, comes home width 1.5 | 2, then 4.5 | 9 |
| embla | Fetch: takes the strongest ordinary one within 1.8 u, drops it 9 u away on top of others, r 2.6. Elites and bosses: bite | 4 (bite 6) | 9 |
| ylva | Leap: 7.5 u, untouchable, landing r 2.8, slows .6 for 2 s | 4.5 | 8 |
| ravn | Shadow Step: 7 u, copy for 3 s that monsters within 6 u go for instead of him | copy 50 % of his weapon | 9 |

### 8.2 The four new figures
**Health, speed, armour and the numbers of the great ones: `horde.md` 4.1 and 5**, which measured them. Names, texts, traits and errands stand in both and are the same.

`FigureDef`. Weapons append after `buttons`.

| | tora | embla | ylva | ravn |
|---|---|---|---|---|
| weapon | `sledge` | `glo` | `icespear` | `ravenknives` |
| hp, speed | 122, 5.7 | 98, 6.1 | 110, 6.4 | 90, 6.6 |
| trait EN | Every {t} seconds lightning strikes the strongest one nearby, by itself. | Reaches for things from half as far again, and everything that fights for her is a fifth stronger. | Weapons {k} % faster for every monster within {r} steps, {max} % at most. | One per cent chance for every level, up to {max}, that a blow goes through him and out the other side. |
| trait NO | Hvert {t}. sekund slår lynet ned i den sterkeste i nærheten, helt av seg selv. | Rekker etter ting halvannen gang så langt, og alt som slåss for henne, er en femdel sterkere. | Våpen {k} % raskere for hvert monster innen {r} skritt, høyst {max} %. | Én prosent sjanse for hvert nivå, opptil {max}, for at et slag går gjennom ham og ut på den andre siden. |
| numbers | t 7, 4 beetles, 12 u, stun .5 | pickup ×1.5, helpers and Glo ×1.2 | k 2, r 3.2, max 24 | max 28 |
| at 5 EN | **Thick Gloves** · Whoever hits her gets a shock. (2 beetles, r 2, once per .6 s) | **Two to Feed** · Everything that mends her also makes Glo bite half as hard again for {dur} seconds. (6) | **Cold Blood** · Slowed and frozen monsters take a fifth more. | **Out of the Dark** · For {dur} seconds after a dash everything he throws counts as from behind. (1.6) |
| at 5 NO | **Tykke hansker** · Den som slår henne, får støt. | **To å mette** · Alt som lapper henne, får også Glo til å bite halvannen gang så hardt i {dur} sekunder. | **Kaldt blod** · Monstre som er bremset eller frosset, tar en femdel mer skade. | **Ut av mørket** · I {dur} sekunder etter et byks teller alt han kaster, som bakfra. |
| at 12 EN | **Good Arm** · Everything that is thrown or shot flies a quarter further and hits a tenth harder. | **Not Her** · When she is below a third of her health, Glo shields her. (30 shield, once per 45 s) | **Grim Finds Things** · Every {t} seconds the wolf brings something useful. (25; a gem, sometimes food) | **Empty Pockets** · The big ones drop twice as much. (elites) |
| at 12 NO | **God arm** · Alt som blir kastet eller skutt, flyr en firedel lenger og treffer en tidel hardere. | **Ikke henne** · Når hun har under en tredel av helsa igjen, skjermer Glo henne. | **Grim finner ting** · Hvert {t}. sekund kommer ulven med noe nyttig. | **Tomme lommer** · De store slipper dobbelt så mye. |
| great EN | **The Great Hammer** · Falls where you point. Everything that flies comes down. | **Off the Ground** · Glo is very large for a while. Nothing reaches her up there. | **Fimbulwinter** · It snows where you point. Everything stands still, and then the ice breaks. | **Four of Him** · They cannot agree on whom to go for. |
| great NO | **Storhammeren** · Faller der du peker. Alt som flyr, kommer ned. | **Til værs** · Glo er svær en stund. Der oppe når ingenting henne. | **Fimbulvinter** · Det snør der du peker. Alt står stille, og så sprekker isen. | **Fire av ham** · Monstrene blir ikke enige om hvem de skal gå løs på. |
| great, numbers | r 4.2: 12 beetles; r 11: 3, stun 1.4, flyers down 3 s | 4.5 s, untouchable, speed ×1.4, breath 5.5 u: .9 per .25 s, burn; landing r 5: 3, knock 3 | r 7: freeze 2.4 s (bosses .5 speed 5 s), .7 per .5 s for 5 s, end 6 | 7 s: 3 copies throw his own weapon at 70 %; monsters choose among the four |
| errand | `thunder` · Thunder in the Distance / Torden i det fjerne: fell 60 000 monsters, all nights together | `egg` · One of the Eggs / Et av eggene: open 40 chests | `wolfnight` · Wolf Night / Ulvenatt: fell 9000 that fly, all nights together | `threedawns` · Three Mornings / Tre morgener: see the sun come up in three different places |

### 8.3 The four new weapons
**Superseded by `horde.md` 7**, which measured these start values and moved them. Names and ideas are the same.

Format as `W()` in `src/swarm/content/weapons.ts`. Texts without household words; `{…}` as there.

**`sledge`** · The Sledge / Slegga · "Goes out, comes back, and hits both ways." / "Går ut, kommer tilbake og treffer begge veier."
base `{dmg 10.5, cd 1.15, area 8 (how far), speed 19, amount 1, pierce 99, knock .5, crit .05, v {spark 0, ring 0}}`
steps: 1 `mul dmg 1.3` · 2 `amount 1` One more hammer, the other way / Én hammer til, den andre veien · 3 `mul area 1.2` Flies {area%} further / Flyr {area%} lenger · 4 `v.spark .4` Every hit jumps to one more / Hvert treff hopper videre til ett monster til · 5 `mul cd .8` · 6 `mul dmg 1.5` · 7 `amount 1`
evo with `clockwork`: **Stormwright / Stormsmeden** · "Every time she catches it, lightning goes out in a ring." / "Hver gang hun fanger den, slår det ut en ring av lyn." `v.ring 3.4 (radius, 1 × dmg), mul dmg 1.35`

**`glo`** · Glo / Glo · "Flies to where they stand thickest, or where you point, and bites." / "Flyr dit de står tettest, eller dit du peker, og biter."
base `{dmg 8.2, cd .55, area 2.5, speed 13, amount 1, crit .05, dur 2, v {breath 0, stream 0, reach 7, splash .4}}`, lights what it bites
steps: 1 `mul dmg 1.3` · 2 `amount 1` Bites two at a time / Biter to om gangen · 3 `mul area 1.25` · 4 `v.breath 5` Every {breath}th bite is a whole breath / Hvert {breath}. bitt er et helt pust (cone 4.5, ha .6, 1.8 × dmg) · 5 `mul cd .8` · 6 `mul dmg 1.5` · 7 `amount 1`
evo with `honey`: **Fully Grown / Utvokst** · "One long breath in place of bites. All night." / "Ett langt pust i stedet for bitt. Hele natta." `v.stream 1 (cone 5.5, ha .5, .55 × dmg per .22 s), mul dmg 1.3`

**`icespear`** · Ice Spear / Isspydet · "Straight ahead and through. The tip hits hardest." / "Rett fram og tvers gjennom. Spissen treffer hardest."
base `{dmg 17, cd .95, area 4.8, amount 1, pierce 99, knock .4, crit .08, v {half .7, tip 1.5, wolf .4, wind 0}}`
steps: 1 `mul dmg 1.3` · 2 `mul area 1.18` · 3 `amount 1` One more thrust, backwards / Ett støt til, bakover · 4 `v.wolf .5` Grim bites twice as hard / Grim biter dobbelt så hardt · 5 `mul cd .8` · 6 `mul dmg 1.5` · 7 `amount 1` One more thrust, to the side / Ett støt til, til siden
evo with `slippers`: **North Wind / Nordavind** · "Every thrust goes on as a wind of ice, {wind} steps." / "Hvert støt går videre som en vind av is, {wind} skritt." `v.wind 9 (.7 × dmg, freeze .35 s), mul dmg 1.25`

**`ravenknives`** · Raven Knives / Ravnekniver · "Three at a time. They count double against someone who is looking another way." / "Tre om gangen. De teller dobbelt mot en som ser en annen vei."
base `{dmg 5.8, cd .8, area 8, speed 26, amount 3, pierce 1, crit .10, v {back 2, fan .16, copy 0}}`; "another way" = the monster goes for somebody else, is stunned, frozen or held, or walks within 75° of the knife's flight
steps: 1 `amount 1` · 2 `mul dmg 1.3` · 3 `pierce 1` · 4 `v.back .5` · 5 `mul cd .8` · 6 `amount 2` · 7 `mul dmg 1.6`
evo with `mirror`: **Nobody There / Ingen der** · "A copy walks behind him and throws everything he throws." / "En kopi går bak ham og kaster alt han kaster." `v.copy .7, mul dmg 1.15`

Lists: `SHOT_KINDS` + `sledge knife icewind` (26 of 32) · `AREA_KINDS` + `winter inkline` (23 of 32) · `HELPER_KINDS` + `glo grim copy` = **9, raise from 3 to 4 bits** · `SRCS` + four weapons + `cast` = **33, raise from 5 to 6 bits** · `VERSION` up.

Figures at night: linnea, saga, rune, ylva, ravn, tora, embla carry the same weapon as by day. Tinn's musket becomes a **hand ballista with a bell mouth** in the sky guard's steel; Flint's bundle of matches becomes a **handful of embers**, thrown; Naal's needle on a thread becomes a **shuttle of light**. Same `attack` curves in `figures/swarm.ts`.

## 9. Data and network

### 9.1 Shape of the data
`src/content/heroes/<id>.ts` (new), one file for each Warden, put together in `content/heroes/index.ts` (`contracts.md` A2.1), read by sim, view, UI, bots, tests:

```ts
export type AbilityId = 'rootarrow' | 'arrowrain' | 'huntmark' | 'hunt' | 'goldseam' | 'risingcut' | 'answer' | 'shards' | 'inkline' | 'fullstop' | 'strikeout' | 'chapter'
  | 'punchbolt' | 'anchorbolt' | 'onmymark' | 'holdline' | 'flareup' | 'strike' | 'wisp' | 'bonfire' | 'haulin' | 'stitch' | 'lifeline' | 'patchwork'
  | 'calledhome' | 'temper' | 'rod' | 'greathammer' | 'fetch' | 'breath' | 'swallow' | 'ride' | 'leap' | 'seize' | 'howl' | 'fimbul' | 'shadowstep' | 'tradeplaces' | 'blackout' | 'fourofhim';
type R4 = readonly [number, number, number, number];
export interface AbilityDef { id: AbilityId; hero: HeroId; slot: AbilitySlot; name: L; desc: L; element: ElementId | '' | 'near' /* borrowed: 2.3 */; cd: R4 /* r: the same charge four times */; n: Record<string, R4> /* mul, hold, r, dur … */; lasts?: string /* the key in n that says how long the effect stays; 2.2 rule 7 */; forms: readonly [FormDef, FormDef] }
export interface FormDef { id: string; name: L; desc: L; v: Record<string, number>; element?: ElementId /* only where the form changes it */ }
```
The drawing of an ability is **not** here: `SHAPES` in `src/content/shapes.ts` has it for abilities and forms, and only `shapeOf(ability, form, rank)` reads it (`contracts.md` A2.2). `lasts` is set on: `huntmark dur` · `onmymark dur` · `lifeline dur` · `temper dur` · `rod dur` · `swallow dur` · `blackout dur`. Great abilities and everything else need none.
`EVO` charms move here with their `v`. They are no cards any more: `CHARMS` does not hold them. `RETIRED_CHARMS` in `content/charms.ts` lists their ids together with those growth.md 3 drops; an old checkpoint that names one is read without a stumble and the card is left out. `HeroDef.q` and `.r` go; readers use `abilities`. Damage from the table: `mul[rank−1] × B`.
Simulation: one file per new hero under `src/sim/heroes/` (`tora.ts embla.ts ylva.ts ravn.ts`), each exporting a `HeroSim` (`contracts.md` B5); shared states in `src/sim/states.ts`.

### 9.2 Shapes
The whole table, forty rows and the forms that change a drawing, is in `controls.md` 7.2. It was made from the cards in section 3; a number on a card wins over the table. Three things to carry over when the two are typed in:
- `holdline`: reach **12**, span 2.6 / 3.4 / 3.4 / 4.3 (the guards used to stand wherever one pointed; 8 u would be a loss).
- `breath` freezes Glo while the key is held (card 3.8), so `petStep` needs `hold === 2` as a stop.
- Extra things worth drawing, if there is room: `tradeplaces` a thin band where the victim will land, `fetch` a dotted line along the road to the place of the drop, `swallow` the sign of the element at the pointer, `anchorbolt` and `greathammer` the outer ring at flying height 2.3 with one thin line down.

### 9.3 New fields, kinds, events
| where | what |
|---|---|
| `Hero` | `again 0..4` · `againT` s · `againX againZ` (controls.md 8.5) · `petX petZ petDir petS 0..5 petEl 0..4` (a group of their own, so they cost nothing for the other eight: `contracts.md` A4) |
| `HF` | `RIDING 512` · `CATCHING 1024` · `FOUR 2048` · `TIED 4096` · `EMPTYHAND 8192` (Tora without her hammer) |
| `Enemy` | `held` 3 bits: 0 none, 1 rooted, 2 lifted, 3 down, 4 lured, 5 in the claws or jaws |
| `EF` | `HUNTED 1 << 25` · `BLINDED 1 << 26` (22 to 24 are monsters.md's) |
| `HeroX`, host only | `least[4]` (2.2 rule 7) · `up` s (Skyward Cut) |
| `TowerX`, host only | `temper {n, t, mul, form, by}` · `hard {k, t}` · `free` s (cannot be jammed) · `line {t, far}` (Lifeline) |
| `EnemyX`, host only | `past` ring of 8 · `movedT` (shared rule 2) · `lureT, lx, lz, deafT` · `huntT, huntBy, huntK` · `blindT` |
| `ZoneKind` | `thicket inkline wisp rod signal blackout winter ice thunder hammer` (`Zone.dir` and `Zone.len` must be in the layout: `inkline`, `rod` in pairs) |
| `ProjectileKind` | `hammer knife anchor hook raven rootarrow wave` |
| `SoldierKind` | `copy icewolf` (guard and stag: new bodies, old ids) |
| `BurstKind` | `liftoff landing flare overload burp icebreak` |
| `HitSrc` | `hammer knife bite spear shadow` |
| `SimEvent` | none beyond `cast`; `{e:'react'}` belongs to towers.md 1 |
| `Command` | none beyond `cast` and `rank` |
| `Profile` | `bought: HeroId[]` (Embla, and what an old save had open) · `borrowed: HeroId[]` (1.3). Mastery, talents and outfits per hero: growth.md; this file needs `talents: Partial<Record<HeroId, string[]>>` and `outfit: Partial<Record<HeroId, 0 \| 1 \| 2>>` |
| `PlayerSetup` | `talents: string[]` (at most 5, cleaned against the table), `outfit: 0 \| 1 \| 2` |
| `HERO_IDS` | append `tora embla ylva ravn`, in that order |
| achievements | `growth.md` 11 has the list, the names and the tests: `fourfigures` is every Warden in `HERO_IDS`, no list of its own (`achievements.ts:13`); `evolved` reads `aF bF cF rF` at the end of the run. There is no `tenwardens` |
| shade (monsters.md) | `huntT > 0` or inside a `blackout` zone counts as "not hidden" |

Both lists of words in `net/value.ts` and the packing tests must follow. A change of host goes back to the last calm (`contracts.md` C1): monsters, zones, shots and guards on the road are gone with the wave, everything in `Hero` is kept except what belonged to the moment. `again` and `againT` are 0, and an ability that was waiting for its second press starts a whole rest; `petS` is 0 and the companion stands beside its hero.

## 10. Sounds, pictures, icons

**Sounds.** Played by `cast_<hero>_<slot>`: today's `q_linnea` is `cast_linnea_b`, `q_saga` `cast_saga_a`, `q_rune` `cast_rune_b`, `q_tinn` `cast_tinn_a`, `q_flint` `cast_flint_b`, `q_naal` `cast_naal_b`, all `r_*` are `cast_*_r`. The recipes named after abilities in section 3 are registered under that pattern. Beside the casts these are new, with LIMIT: `answer_catch 6, anchor_down 2, wisp_burst 2, lifeline_cut 5, hammer_throw 4, hammer_hit 6, hammer_catch 4, glo_bite 5, glo_spit 5, glo_chirp 1, glo_burp 1, spear_thrust 5, grim_bite 3, leap_land 2, knife_throw 5, knife_back 5, ice_break 3`. `ult()` melodies for flint, tora, embla, ylva, ravn.

**Pictures.** `public/heroes/<id>-face.webp`, `-r.webp` as today. `-q.webp` goes. For a, b, c no painted picture: the hero page plays the ability live on a small piece of road with three slimes (one shared scene, `labs/vfx` has the parts), and everywhere else the ink icon is enough. That keeps ten heroes at about .5 MB.

**Icons** (`src/ui/icons.ts`, one line-drawn 24 × 24 each; id = ability id). Have: arrowrain hunt goldseam shards fullstop chapter punchbolt holdline strike bonfire stitch patchwork (redraw: patchwork becomes a star over a horizon, holdline a winged shield). New: rootarrow arrow with roots · huntmark crescent · risingcut blade upward and a figure · answer blade upright with an arrow turning · inkline brush line · strikeout word crossed out with an arrow back · anchorbolt claw on a chain · onmymark flare · flareup three sparks · wisp flame with eyes · haulin hook · lifeline knot · calledhome hammer and arrow back · temper hammer on a tower · rod rod and bolt · greathammer hammer from a cloud · fetch claws · breath cone of flame · swallow open jaw · ride wings · leap spear in an arc · seize jaw · howl wolf head · fimbul snowflake over a hill · shadowstep two outlines · tradeplaces two arrows · blackout moon over a wall · fourofhim four hoods.

**Budgets.** Companion meshes are one instanced draw each. New materials: none; patterns `mend`, `ember`, `stars` are three cells in the existing pattern sheet. Ravn's copies use the ghost material that is there. Triangles on top of a full fight: at most 9 000 (four Emblas and Ylvas). Late shaders: warm Glo, Grim, hammer and ghost behind the loading page.

## 11. Order of work and tests

1. Data: `content/heroes/`, `HeroDef` without `q` and `r`, `melee`, `steady`; six old heroes on slots with ranks fixed at 2 and no forms. Bench must equal today within 3 points.
2. States (`states.ts`) with the five shared rules. 3. a and c for the six. 4. Ranks and forms. 5. Tora, Ylva, Embla, Ravn in that order (hammer and leap reuse most; the dragon needs `petStep`; Ravn needs copies). 6. Figures: shared parts first (boots, gloves, faces without toy marks), then one by one, each with a lab picture at play distance. 7. Talents, outfits. 8. Horde.

Tests (`states.test.ts`, `abilities-old` `-h2` `-h3`; who writes which: `contracts.md` E1):
- No verb twice in a slot; forty ids, eighty forms, each with EN and NO, no exclamation mark, no long dash, no word from the list thimble, button, teacup, porcelain, matchbox, needle, cabinet, museum, pest and the Norwegian ones.
- For each ability and rank: every `{x}` in the text is filled; cooldown falls, damage does not fall with rank; preview and simulation mark the same monsters (`hits`) in 50 random places.
- Put back: no cast ends with a monster nearer the Hearth than before (all forms, 200 seeds, except Full Stop); four Ravns cannot keep one golem more than 40 s on the same road.
- Bosses are never rooted, lifted, lured or frozen still. Flyers brought down are hit by a tower that reaches only ground.
- Guest and host agree on where the hero stands .3 s after each `path` ability and after `ride`, with 120 ms delay.
- Codec: a world with every new zone, shot, soldier and `held` survives a round trip.
- Twelve monsters in a Tight Seam, one hit of 100: the sum over all of them is at most 280; an area that covers all twelve passes on once. Eight burning monsters with three layers: Flare Up at rank 4 does at most 77 B.
- For every ability with `lasts`, every form, talent and card: the effect is up at most 75 % of the time over two minutes of casting it as soon as it is ready (own refunds aside).
- `taken()` with every source in the game lit is 1.8, on a boss 1.5.
- Bench: besides the plain run, one per hero with slot b and one with slot c bought to rank 4 first: neither more than 8 points from the plain one.
- Bench (`tools/balance`): each hero alone with a good bot on islands 2, 5, 8, 11 on Proper: nobody more than 12 points from the middle; a full set of talents lifts a hero by at most 4 points.

**Knobs, in this order, if a hero is off:** basic damage ±8 %, then cooldown of the main slot, then `mul` of r. Never touch the verb. Watch first: Flint (Flare Up with tower fire), Naal (Haul In on a linked group), Embla (Ride on two crossing roads), Ravn (too good on bosses), Tinn (useless where nothing flies: then it is On My Mark that must carry him).
