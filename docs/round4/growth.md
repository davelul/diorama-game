# GROWTH: levels, blessings, stardust, the Armoury, the Constellations

Design for round four, sections 7 and 8 of `docs/ROUND4.md`. Guard the Hearth only. Night Horde keeps its own growth (`horde.md`).

This file owns: experience and levels, points and the limits on ranks, the draft and its cards, the Hearth's three steps, stardust and every price, the Armoury, the Constellations, a Warden's mastery curve, the result page's contents, feats, difficulties and mutators as texts, and the save. It does **not** own: what an ability, a form or a talent does (`heroes.md`), the buttons and plates for raising abilities (`controls.md`, 10.3 to 10.5), what a tower does, its two ways and its awakening (`towers.md`), what a reaction does (`towers.md` 1), names of things in the world (`world.md`).

## 0. How to read this

- **u** = one unit of ground, "step / skritt". **B** = one basic hit of that Warden now (`bowDamage`). **Worth** = percent more strength for a team of one, measured as today: +16 % weapon damage is worth 4. Five points of worth is about one point of win rate.
- **W** = number of waves on the island: 10 (cove), 11 (mill), 12 (ten islands), 14 (workshop).
- `{x}`, `{x%}`, `{x#}` in texts are filled from `v` by `fill()` as today. `{toybox}` and other tower ids, `{b}`, `{echo}`: names looked up when the card is drawn (3.8).
- Player texts are final in both languages. Norwegian word for dash is **byks**, for the steps of the Hearth **trinn**, for a feat **bragd**, for the thing an island can do **underverk**.
- Tables in code fonts can be pasted. Where a sentence and a table disagree, the table wins.

Decisions made here
1. **Experience is a fixed purse per wave**, shared by weight. Same levels at the same time on every island, for one or four players, on every difficulty. So the curve can be tested, and nobody grows less because a friend shoots faster.
2. **The level belongs to the team**, the points to each Warden. Whoever comes late has the same level and all their points.
3. A level replaces the hidden growth of a Warden's weapon per wave. Same size, now visible.
4. Twelve points, sixteen ranks. You never get everything.
5. The draft is **64 cards**: 38 of today's under new names, 26 new, 12 dropped. Ability forms are out of it.
6. Chests are drafts without bronze. Nobody has to fetch them.
7. Stardust is **paid for waves cleared**, so a lost run pays about a third of a won one.
8. All towers are learned after about 12 hours and mastered after about 33. Stars are still missing then, and from about the tenth hour there is an Island of the week (12.3).
9. The Constellations have 45 stars in seven figures. Each figure ends in an either-or. With all 108 you own one end of each and everything before it, and nothing is left over.
10. **Nothing lies on the table before it is of use.** The menus open one after the other by one pure function, `opens(p)` (10.1), and the first run shows only the parts of this file that it needs (2.7).

## 1. Six things that grow, and what each is for

| | lasts | whose | its job | worth, none to all |
|---|---|---|---|---|
| level and abilities | the run | level: team, points: each | how your Warden fights today | in every run |
| blessings | the run | each, some for all | surprise, a direction | in every run |
| the Hearth's steps | the run | team | safety for gold | in every run |
| Constellations | for good, freely moved | each, some for all | the rules you like to play by | +6 to +8 points of win rate |
| Armoury | for good | each | which towers, and what they may become | +3 to +4 points |
| Warden's mastery | for good | each Warden | small rules for one Warden, and looks | +2 points |

Together +11 to +14 points from nothing to everything, inside the 10 to 15 of ROUND4, section 14. How to measure and what to turn if it is more: section 15.

---

## 2. Levels during a run

### 2.1 What a monster weighs
`weight = cost` from `src/content/enemies.ts`, with these exceptions. New field `xp?: number` on `EnemyDef` only where it differs.

| | weight |
|---|---|
| silverfish .45 · beetle 1 · dustbunny 1.9 · moth 1.2 · pillbug 2.2 · ant .65 · earwig 1.9 · larva 2 · woodworm 2.4 · weevil 2.5 · mold 3.4 · hornet 3.6 · stag 12 · bats .34 · balloon 4.8 · wyvern 8 · knight 3.6 · shade 1.9 · sapper 1.5 | their cost |
| spider, centipede, mouse, hawkmoth, dragon | **12** each |
| a crowned monster | ×3 |
| dustling, spiderling, and everything born on the road (split, bred, let down from a balloon, called by a shaman or a boss) | 0. What made them has already been counted |

### 2.2 The purse of a wave
```ts
// src/content/growth.ts
export const XP = { base: 80, per: 17, last: .6 };
const raw = (w: number) => XP.base + XP.per * w;
/** what wave w of an island with `waves` waves is worth in all */
export function purse(w: number, waves: number): number {
  let s = XP.last * raw(waves - 1); for (let i = 1; i <= waves - 2; i++) s += raw(i);
  return Math.round(raw(Math.min(w, waves)) * XP_FULL / s);      // XP_FULL = 1700, the sum of NEED
}
```
When a wave starts: `per = purse(w, waves) / sum of weight over everything in the plan` (after team size, difficulty, mutators, splitting over gates). Each planned monster is born with `m.xp = weight × per`. So waves called on top of each other do not mix. Endless uses the island's own W; from there every wave is worth as much as the last one, until level 12.

- **Felled by anyone or anything**: `team.xp += m.xp`.
- **Gone without being felled** (a thief with its loot, a thing that burnt up on the glowing Hearth): `xpLost += m.xp`. A monster that bites the Hearth stays and can still be felled.
- **Wave cleared**: `team.xp += xpLost; xpLost = 0`. Nothing is ever lost for the level. It only comes later.
- Kills by towers, soldiers, wonders, reactions, powder kegs count like any other.

| W | purse of wave 1, 2, 3, … |
|---|---|
| 10 | 118 · 139 · 160 · 181 · 202 · 222 · 243 · 264 · 285 · 305 |
| 11 | 101 · 119 · 136 · 154 · 172 · 189 · 207 · 225 · 242 · 260 · 278 |
| 12 | 87 · 102 · 118 · 133 · 148 · 163 · 179 · 194 · 209 · 224 · 239 · 255 |
| 14 | 67 · 79 · 90 · 102 · 114 · 125 · 137 · 149 · 161 · 172 · 184 · 196 · 207 · 219 |

What one weight point is worth, Proper, alone (average of 40 seeds): cove wave 1: 13, wave 5: 3.7, wave 9: 5.4. Workshop wave 1: 3.7, wave 7: 1.9, wave 14: 1.3. A goblin is therefore 13 in the first wave of the first island, and a golem about 30 late on a large one. Never show these numbers; show the bar.

### 2.3 The curve
```ts
export const LEVELS = 12;
export const NEED = [30, 50, 80, 105, 130, 155, 180, 205, 230, 255, 280];   // from level n to n + 1, sum 1700
export const CUM  = [0, 30, 80, 160, 265, 395, 550, 730, 935, 1165, 1420, 1700];
export const levelAt = (xp: number): number => { let l = 1; while (l < LEVELS && xp >= CUM[l]) l++; return l; };
```

### 2.4 When the levels come
In percent of the wave's monsters (by weight) felled. Same for 1, 2, 3 and 4 players and all difficulties, by construction.

| W | level 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 10 | 1: 25 % | 1: 68 % | 2: 30 % | 3: 5 % | 3: 86 % | 4: 73 % | 5: 65 % | 6: 61 % | 7: 59 % | 8: 59 % | 9: 60 % |
| 11 | 1: 30 % | 1: 79 % | 2: 50 % | 3: 33 % | 4: 25 % | 5: 23 % | 6: 25 % | 7: 31 % | 8: 39 % | 9: 48 % | 10: 60 % |
| 12 | 1: 34 % | 1: 92 % | 2: 72 % | 3: 64 % | 4: 66 % | 5: 74 % | 6: 87 % | 8: 3 % | 9: 20 % | 10: 39 % | 11: 60 % |
| 14 | 1: 45 % | 2: 16 % | 3: 16 % | 4: 28 % | 5: 50 % | 6: 78 % | 8: 11 % | 9: 45 % | 10: 82 % | 12: 20 % | 13: 60 % |

Level at the end of each wave:

| W | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10 | 3 | 4 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 12 |  |  |  |  |
| 11 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 12 |  |  |  |
| 12 | 3 | 4 | 5 | 6 | 7 | 8 | 8 | 9 | 10 | 11 | 12 | 12 |  |  |
| 14 | 2 | 3 | 4 | 5 | 6 | 7 | 7 | 8 | 9 | 10 | 10 | 11 | 12 | 12 |

Meant like this: two levels in the first wave, so that a beginner raises something within two minutes; the first form around wave 3; the great ability from wave 1 or 2; the fourth rank from the middle; level 12 during the last wave **but one**, so that the whole Warden is there for the final boss. At four players a wave lasts longer, so the same levels are a little further apart in minutes.

### 2.5 What a level gives
1. **One point** (level 1's is already spent, 2.6).
2. **+5.5 % on B**, so on weapon and all abilities. This replaces `1 + .055 · (min(wave, 40) − 1)` in `bowDamage`:
```ts
/** Endless: after the last planned wave it follows the waves again, exactly as before. */
export const heroGrowth = (level: number, wave: number, waves: number): number => 1 + .055 * Math.min(39, level - 1 + Math.max(0, wave - waves));
```
   At the last wave: cove +7 % against today, mill +3 %, twelve waves equal, workshop −6 %. In the middle of a run about +6 %.
3. In Endless there are no levels past 12 and no more points.

**Done well.** The level comes like a clock, the same for everybody. What is played **well** is paid in the great ability instead, at once, to the whole team:

| why | when | charge | text over the portrait, 1.2 s, EN | NO |
|---|---|---|---|---|
| 1 | a crowned monster is felled (at most two a wave count) | +.10 | A crowned one down. | En kronet er felt. |
| 2 | a wave is cleared and nobody has touched the Hearth in it | +.10 | Not a scratch. | Ikke en ripe. |
| 3 | the next wave is rung in early (at least 5 s before its time, at most once a wave) | +.10 | Rung in early. | Ringt inn før tida. |

`h.rCharge = min(max, rCharge + .10)` for everybody with `rR > 0`; event `{ e: 'boon', why: 1 | 2 | 3 }`. The same light as a level runs into every portrait (no ring over the ground). The text is shown to those who got something from it, and only the first time of each kind in a run; later only the light.

Towers get nothing from the level. They have gold.

### 2.6 Points, ranks and limits
Ranks and their contents: `heroes.md`. Every ability has four. The limits, for everybody:

| | |
|---|---|
| start | a at rank 1, b c r at 0. No free points |
| points | `level − 1`, plus 1 with the star `crown2` |
| a, b, c | from level 1 |
| r | from level **3** |
| rank 3, which opens the two forms | from level **5** |
| rank 4 | from level **8** |
| in all | 12 of 16 ranks at level 12 (13 with `crown2`) |

```ts
export const GATE = { r: 3, rank3: 5, rank4: 8 };
export const pointsOf = (level: number, extra: number, h: Hero): number => level + extra - h.aR - h.bR - h.cR - h.rR;   // a's first rank is the point of level 1
export function mayRank(h: Hero, slot: AbilitySlot, level: number): 'ok' | 'points' | 'level' | 'full' {
  const r = h[`${slot}R`]; if (r >= 4) return 'full';
  if (level < Math.max(slot === 'r' ? GATE.r : 1, r === 2 ? GATE.rank3 : 1, r === 3 ? GATE.rank4 : 1)) return 'level';
  return h.points > 0 ? 'ok' : 'points';
}
```
The host writes `h.points = pointsOf(…)` after every level, rank and join; `controls.md` reads it. It is never added to or taken from in any other way, so it cannot drift.

Command `{ t: 'rank', slot, form? }` (`controls.md` 7.1). The host: `mayRank` must say `ok`; for rank 3 `form` must be 1 or 2, otherwise nothing happens; then the rank goes up, and the event `{ e: 'rank', by, slot, rank, form }` goes out. In every phase except victory and defeat. A cooldown that is running keeps running; a charge that is new is full.

What four ranks are worth: 1 → 2 about +25 %, 2 → 3 about +15 % and a form, 3 → 4 about +30 %. All good ways to spend, and really different:

| way | ends at | for |
|---|---|---|
| two great ones | 4 4 1 3 | most Wardens |
| everything with a form | 3 3 3 3 | reactions, the feat New Tricks |
| one thing only | 4 1 3 4 | bosses, teams |

### 2.7 A new point with no time for it
- **The first run ever** goes in small steps (`controls.md` 10.3, `profile.runs === 0`): no plate before the cards after wave 1 are dealt, then one plate and one key at a time until wave 4, and the two forms only in a calm. The numbers underneath are the same.
- Nothing opens by itself during a wave. The plates of `controls.md` 10.3 wait.
- At the start of every calm with unspent points, the suggested plate (2.8) swells once.
- Ways in: see `controls.md` 10.3 to 10.5: click the plate · **B** then the ability · pad **X** then LT LB RB Y · tap the plate.
- On an ability that may not be raised yet the tile's bubble says "From level {n}" / "Fra nivå {n}", on a full one "As far as it goes" / "Lenger kommer den ikke".

### 2.8 The suggested order
Used by three: the plate that swells, the setting below, and the bot.

```ts
/** twelve letters; the thirteenth point (crown2) and anything out of step goes to the first slot of r b a c that may be raised */
export const ORDER: Record<HeroId, string> = {
  linnea: 'abrcbbabrrra',   // ends at 3 4 1 4
  saga:   'abraabcabrrr',   // ends at 4 3 1 4
  rune:   'abrbbcabrrar',   // ends at 3 4 1 4
  tinn:   'acraabcarrrc',   // ends at 4 1 3 4
  flint:  'abrabababcrr',   // ends at 4 4 1 3
  naal:   'abrbbccbrrrc',   // ends at 1 4 3 4
  tora:   'abrcaacacrrb',   // ends at 4 2 3 3
  embla:  'abrbbccbrrrc',   // ends at 1 4 3 4
  ylva:   'abraabcabrrr',   // ends at 4 3 1 4
  ravn:   'acraabcarrrc',   // ends at 4 1 3 4
};
/** the first letter whose count so far is more than the rank the slot has, and that may be raised now */
export function suggest(h: Hero, level: number): AbilitySlot | null
```
All ten strings have been checked against 2.6: none breaks a limit when each point is spent at once.

**Setting** `autoPoints`, off for everybody from the start. Page "Fighting / Kamp", last line.

| EN | NO |
|---|---|
| **Spend points for me** · New points go where they usually do most good. The two forms you still choose yourself. | **Sett poengene for meg** · Nye poeng går dit de vanligvis gjør mest nytte. De to formene velger du fortsatt selv. |

On: the **client** sends `rank` for `suggest()` .6 s after a level. A third rank is skipped while the wave runs, and its two plates open by themselves when the calm begins (only then). If nothing is chosen in that calm, they open again in the next. The host knows nothing about the setting.

Bot: sends `rank` with `suggest()` .4 s after a level. Form: `1 + (seed + slot index) % 2`. A bot with `build < .8` (the middling one) waits for the next calm and picks any allowed slot.

### 2.9 Coming late, leaving, a new host
- **Late**: `join()` sets `aR 1`, `points = level − 1 + extra`. The client shows one line with a button: "The others are at level {n}. You have {m} points." **Spend as suggested** · "De andre er på nivå {n}. Du har {m} poeng." **Sett dem som foreslått**. The button sends the whole row of `rank` commands, forms 1. Blessings: catching up as today, one draft per calm.
- **Leaving**: level and team xp stay. Ranks go with the Warden. Coming back to the same seat (`restorePlayer`): everything is on `Hero`, so ranks, forms and blessings are still there, and `points` is reckoned again.
- **New host**: `xp`, `level` are in `GameState`, ranks and points on `Hero`; all four survive `net/revive.ts` because they are plain numbers. Checkpoints are only made in the calm, when `xpLost` is 0 and no monster carries any.
- **Two the same**: independent.

### 2.10 How it looks and sounds
| | |
|---|---|
| bar | a ring round the Warden's portrait at the left of the ability row, .3rem wide, gold on ink, from the bottom clockwise. Follows with `damp(4)`. Level as a number in a small six-sided plate at its lower right, 1.1rem. No experience numbers anywhere |
| level up, everybody | event `{ e: 'levelup', level }` once for the team. From the Hearth a ring of light runs out over the ground (`D.RING`, p 1, r 0 to 14 in .6 s, gold, alpha .35), and each Warden gets a short column of light (one upright `c.stroke`, .5 wide, 3 tall, .45 s) and `glint` ×8. The portrait's ring flashes, and the plate turns over |
| on the screen | over the portrait for 1.6 s: "Level {n}" / "Nivå {n}". At level 3: "Level 3. The great ability is within reach." / "Nivå 3. Den store evnen er innen rekkevidde." At 5: "Level 5. An ability can take a new form." / "Nivå 5. En evne kan få ny form." At 8: "Level 8. The fourth step is open." / "Nivå 8. Det fjerde trinnet er åpent." At 12: "Level 12. As good as you get." / "Nivå 12. Bedre blir du ikke." Once per run, never in the way of the wave card |
| sound | `level_up`: three rising glass tones and a soft drum, .7 s, level .45, limit .5, 1. At 12 one tone more and a low chord |
| reduced motion | no ring over the ground, no column; the portrait flashes once |
| cost | one decal, four ribbons, 32 sparks, eleven times in a run |

### 2.11 Where it goes in the code
`src/content/growth.ts` (new, pure): `XP NEED CUM purse levelAt heroGrowth GATE mayRank pointsOf ORDER suggest draftAfter craftOf teamElements` (`dustOf` and prices: `content/dust.ts`). `src/sim/sim.ts`: per wave `this.per`; in `kill()` and where a mob leaves. `src/sim/heroes.ts` `bowDamage`: `heroGrowth`. `GameState`: `xp: number`, `level: number`, `xpLost: number`. Mob (host only): `xp`.

---

## 3. Blessings / Velsignelser

### 3.1 When
```ts
/** is there a draft in the calm after wave w? One function for the simulation and for the row of waves on screen (wavebox.ts:20 has its own copy today). */
export const draftAfter = (w: number, waves: number, every = 2): boolean => w >= 1 && w < waves && (w - 1) % every === 0;
```
`RULES.draftEvery` 3 → 2, `draftFirst` stays 1 and goes into the function. Mutator `generous`: every 1. Endless: the same rule for ever, W = ∞.

| W | after waves | chest of the wave with the small boss | in all | today |
|---|---|---|---|---|
| 10 | 1 3 5 7 9 | wave 5 | **6** | 5 |
| 11 | 1 3 5 7 9 | wave 6 | **6** | 5 |
| 12 | 1 3 5 7 9 11 | wave 6 | **7** | 5 |
| 14 | 1 3 5 7 9 11 13 | wave 7 | **8** | 6 |

Two of today's five were usually ability forms. So it is three blessings then and six to eight now, while the first ones are a little weaker than the forms were. Section 15 has the sum.

Never after the last wave. When the chest and an ordinary draft fall in the same calm (cove, workshop), the chest comes second.

### 3.2 Chests
- The **last** boss of a wave with a small boss drops a chest (`bonus` in `sim.ts:298–302`, same rule as today). In Endless every boss wave.
- It falls from the boss (`{ e: 'chest', x, z }`), bounces once, stands and shines. Nobody has to fetch it, nothing can take it. When the wave is cleared it opens where it stands, .5 s before the cards come.
- It is a draft for everybody **without bronze**: silver `1 − g`, gold `g = min(.5, .2 + .04 · round) · (1 + luck)`, at most .8.
- Its title: "The chest" / "Kista". Sub: "Nothing ordinary in here." / "Ingenting vanlig her."
- The **final** boss's chest cannot be used in this run. It goes home with you: +5 stardust, and it stands beside the sentence on the result page.
- Drawn: dark oak with silver bands and one blue crystal in the lock, .9 wide, 320 tris, one instanced mesh with two bones; lid flies up in .18 s, an upright `c.stroke` in gold, `glint` ×20, `petals` in the colours of the cards. Sound `chest_land` (wood and iron, .25 s), `chest_open` (latch, then a fifth of bells, .8 s). Light under it `D.ACTIVE` gold r 1.2, breathing.

### 3.3 How three cards are dealt
For each Warden alone, from `w.rng`:
1. Number: 3, or 4 with `owl4`. A kept card (`owl3`) lies in the last place first.
2. For each place: rarity from 3.4. Candidates = cards of that rarity where `charmFits` is true, not on the table already, not excluded (`not`) by one on the table.
3. **Variety**: at most one card of kind `plain` and one of kind `coin` in a hand. In the very first draft of a run at least one of kind `style` or `element` (if none came, the last place is dealt again from those).
   **First draft, a Warden without an element** (`HeroDef.element === ''`: saga rune tinn naal ravn): the last place is always one of the four weapon marks `sulphurtip coldthread stormtip thorntip`. Which one: the element that makes a reaction with a tower that **stands** (most expensive first), otherwise with one in the hand; among the three that do, `w.rng` decides. Never the tower's own element. The line under the card names it: "With your {tower}: {reaction}." / "Sammen med {tower}: {reaction}." (names from `towers.md` 1.3; only when the tower stands, otherwise no line).
4. Weight of each candidate: `1 × bias × (1.35 if it shares a tag with something you own) × (1.6 if it is one half of a pair and you own the other) × (1.5 for a weapon mark that makes a reaction possible the team does not have yet) × (.5 if you left it lying in your last draft)`.
5. Empty rarity: one lower, then one higher.

Bronze is always offered with the same numbers; taking it twice adds up as `max` allows.

### 3.4 Rarity
| | EN / NO | colour | odds |
|---|---|---|---|
| 0 | Bronze / Bronse | `#c98a52` | the rest, at least .10 |
| 1 | Silver / Sølv | `#c9d6ea` | `min(.50, .30 + .04 · round) · (1 + .4 · luck)` |
| 2 | Gold / Gull | `#ffc93c` | `min(.30, .06 + .03 · round) · (1 + luck)` |

`round` = this Warden's own, as today (`roundFor`). `luck` .5 with `owl2`. Same formula as now: with more drafts the later ones are richer.

### 3.5 The rest of the rules
Time 45 s in a team, none alone. Drawing again 20 coins, then +20 each time in the run (`owl1`: the first is free). Who does not choose in time gets the first card. Digits 1 to 4 or click choose; `r` draws again; pad and touch as `controls.md` 2.3. All of this as today.

Texts: `draft.title` "Choose a blessing" / "Velg en velsignelse" and its line are `world.md`'s. Kinds on the card's edge:

| kind | EN | NO | colour of its light |
|---|---|---|---|
| plain | Improvement | Forbedring | `#e8ecf8` |
| style | Way of fighting | Kampstil | `#ff8a5c` |
| ability | Abilities | Evner | `#8fb4ff` |
| element | Element | Element | the element's own, `fourwinds` `knowenemy`: white |
| reaction | Reaction | Reaksjon | `#ff7ad0` |
| tower | Towers | Tårn | `#7fe0b0` |
| coin | Gold | Gull | `#ffc93c` |
| hearth | The Hearth | Stjerneilden | `#9fe4ff` |
| own | Only for {hero} | Bare for {hero} | the Warden's own |
| pact | A bargain | En handel | `#e0364c` |

`CharmKind` becomes these ten. `partner`, `lamp`, `evolution` go.

### 3.6 The cards
`n` = new. *Worth*: one copy. *max*: copies.

**Bronze, 16 cards**

| id | kind | EN | NO | text EN | text NO | `v` | max | rule | suits | worth |
|---|---|---|---|---|---|---|---|---|---|---|
| `brasstip` | plain | **Keen Edge** | **Skarp egg** | Your weapon does {dmg%} more damage. | Våpenet ditt gjør {dmg%} mer skade. | dmg .16 | 4 |  | everybody | 4 |
| `waxstring` | plain | **Nimble Fingers** | **Kvikke fingre** | Attack {rate%} faster. | Du angriper {rate%} raskere. | rate .34 | 4 |  | everybody, most of all saga, ylva, ravn | 4.5 |
| `sharpeye` | plain | **Sharp Eye** | **Skarpt øye** | {crit%} better odds of a critical hit, which counts double. | {crit%} større sjanse for et kritisk treff, som teller dobbelt. | crit .24 | 3 | bias flint .4, embla .6 | linnea, ravn | 4 |
| `feltsoles` | plain | **Road Legs** | **Veivante bein** | Walk {speed%} faster and dash again {dash%} sooner. | Du går {speed%} raskere og kan bykse igjen {dash%} tidligere. | speed .12 · dash .2 | 2 |  | close fighters | 3 |
| `quickfingers` | ability | **Quick Mind** | **Rask i hodet** | Your three quick abilities are ready {q%} sooner. | De tre raske evnene dine er klare {q%} tidligere. | q .14 | 2 |  | everybody, most of all flint, rune | 4.5 |
| `pocketwatch` | ability | **Rising Star** | **Stigende stjerne** | Your great ability charges {ult%} faster. | Den store evnen din lades {ult%} raskere. | ult .45 | 2 |  | everybody | 4 |
| `thrift` | coin | **Fair Prices** | **Gode priser** | Towers and the Hearth cost the whole team {cost%} less. | Tårnene og Stjerneilden koster hele laget {cost%} mindre. | cost .06 | 2 |  | builders | 4.5 |
| `sewingkit` | tower | **Oak and Iron** | **Eik og jern** | Barricades and soldiers have {hp%} more health. Barricades mend by {mend%} a second. | Sperringer og soldater har {hp%} mer helse. Sperringer reparerer seg med {mend%} i sekundet. | hp .35 · mend .02 | 2 | needs 'soldiers' | pins, toybox, tinn | 4 |
| `oilcan` | hearth | **Stardrops** | **Stjernedrypp** | Drops of light fall twice as often, also when the Hearth is whole. Each one charges your great ability by {charge%}. | Lysdråper faller dobbelt så ofte, også når Stjerneilden er hel. Hver dråpe lader den store evnen din med {charge%}. | odds 2 · charge .06 | 1 | team | everybody who walks a lot | 3.5 |
| `sulphurtip` | element | **Kindled** | **Antent** | Every {every#} attack leaves the mark of fire, and a burn of {burn} damage a second. | Hvert {every#} angrep setter ildmerket, og gir en brann på {burn} skade i sekundet. | every 3 · burn 5.4 · dur 3 | 1 | tips · never to a hero whose weapon is fire | with frost, storm or wild towers | 5 |
| `coldthread` | element | **Rimed** | **Rimlagt** | Every {every#} attack leaves the mark of frost. All your hits slow monsters by {slow%} for {dur} seconds. | Hvert {every#} angrep setter frostmerket. Alle treffene dine bremser monstre med {slow%} i {dur} sekunder. | every 3 · slow .2 · dur 1.6 | 1 | tips · never to a hero whose weapon is frost | with fire or storm towers | 5 |
| `stormtip` n | element | **Charged** | **Ladet** | Every {every#} attack leaves the mark of storm and jumps on to one more monster for {mul%} damage. | Hvert {every#} angrep setter tordenmerket og hopper videre til ett monster til med {mul%} skade. | every 3 · mul .8 · r 3.5 | 1 | tips · never to a hero whose weapon is storm | with fire, frost or wild towers | 5 |
| `thorntip` n | element | **Thorned** | **Tornekledd** | Every {every#} attack leaves the mark of the wild. When such a monster falls, thorns fly at the {n} nearest for {mul%} damage. | Hvert {every#} angrep setter villmerket. Når et slikt monster faller, flyr det torner mot de {n} nærmeste med {mul%} skade. | every 3 · n 2 · mul .7 · r 4 | 1 | tips · never to a hero whose weapon is wild | with fire, frost or storm towers | 5 |
| `huntluck` n | ability | **Hunter's Luck** | **Jaktlykke** | Every monster an ability fells makes that ability ready {s} seconds sooner, {n} monsters at most. | Hvert monster en evne feller, gjør evnen klar {s} sekunder tidligere, høyst {n} monstre. | s .5 · n 6 | 1 |  | flint, linnea, saga, embla | 4.5 |
| `opening` n | ability | **Opening Move** | **Åpningstrekk** | Your first ability in every wave does {dmg%} more damage and needs no rest afterwards. | Den første evnen du bruker i hver bølge, gjør {dmg%} mer skade og trenger ingen hvile etterpå. | dmg .6 | 1 |  | everybody | 4 |
| `knowenemy` n | element | **Know Your Enemy** | **Kjenn din fiende** | Monsters that are weak to an element take another {dmg%} from it. Goes for the whole team. | Monstre som er svake mot et element, tar {dmg%} til av det. Gjelder hele laget. | dmg .2 | 1 | team · needs 'element' | teams with two elements or more | 4 |

**Silver, 33 cards**

| id | kind | EN | NO | text EN | text NO | `v` | max | rule | suits | worth |
|---|---|---|---|---|---|---|---|---|---|---|
| `splitquill` | style | **Split Shot** | **Delt skudd** | Every attack sends one more shot at another monster, for {mul%} damage. | Hvert angrep sender ett skudd til mot et annet monster, med {mul%} skade. | mul .42 | 2 |  | everybody | 6 |
| `lavendersachet` | element | **Mist Step** | **Tåkesteg** | A dash leaves green mist behind for {dur} seconds. It goes through armour and leaves the mark of the wild. | Et byks legger igjen grønn tåke i {dur} sekunder. Den går gjennom panser og setter villmerket. | mul 1.6 · dur 4 · r 2.5 | 1 |  | saga, ylva, ravn, and anybody with feltsoles | 5 |
| `steadyhand` | style | **Planted Feet** | **Stødig på beina** | While you stand still, your shots pass through one more monster and hit {dmg%} harder. | Når du står stille, går skuddene dine gjennom ett monster til og treffer {dmg%} hardere. | pierce 1 · dmg .28 | 2 | steady heroes · not restless | linnea, tinn | 6 |
| `restless` | style | **Restless** | **Rastløs** | Attack {rate%} faster while you walk. Standing still no longer helps. | Du angriper {rate%} raskere mens du går. Å stå stille hjelper ikke lenger. | rate .7 | 1 | steady heroes · not steadyhand, fulldraw | flint, naal | 6 |
| `firstimpression` | style | **First Strike** | **Første slag** | Your first hit on each monster does {mul} times the damage. | Det første treffet ditt på hvert monster gjør {mul} ganger så stor skade. | mul 3 | 1 | bias tinn 2, flint .3 | tinn, rune, ylva | 5.5 |
| `afterdash` | style | **Second Wind** | **Ny giv** | After a dash you attack {rate%} faster for {dur} seconds. Every monster you fell meanwhile starts them over. | Etter et byks angriper du {rate%} raskere i {dur} sekunder. Hvert monster du feller imens, starter dem på nytt. | rate .9 · dur 3 | 1 |  | saga, ravn, ylva, flint | 6 |
| `woolsocks` | element | **Sparks Underfoot** | **Gnister under skoene** | Walking charges you. After every {dist} steps your next hit throws lightning at {n} monsters and leaves the mark of storm. | Du lades opp når du går. Etter {dist} skritt kaster neste treff lyn på {n} monstre og setter tordenmerket. | dist 9 · n 4 · mul 1.6 | 2 |  | everybody who keeps moving | 5.5 |
| `pinningneedle` | style | **Mercy Stroke** | **Nådestøt** | Your hits end any monster below a third of its health, and it pays {coin} coin more. Crowned ones below a sixth, bosses never. | Treffene dine gjør slutt på monstre med under en tredel av helsa igjen, og de betaler {coin} mynt ekstra. Kronede under en sjettedel, sjefer aldri. | hp .333 · elite .167 · coin 1 | 1 |  | tinn, rune, linnea: slow and heavy | 6.5 |
| `collector` | coin | **Dragon's Hoard** | **Drageskatt** | 1 % more damage with your weapon for every {per} coins the team has not spent, up to {cap%}. | 1 % mer skade med våpenet ditt for hver {per#} mynt laget ikke har brukt, opptil {cap%}. | per 8 · cap .3 | 2 |  | those who save for an awakening | 5 |
| `hotpennies` | element | **Hot Coins** | **Glohete mynter** | Every coin you pick up flings sparks at the {n} nearest monsters. They leave the mark of fire. | Hver mynt du plukker opp, kaster gnister på de {n} nærmeste monstrene. De setter ildmerket. | n 3 · mul 1.8 · r 10 | 2 |  | close fighters, ship and wolf on the star map | 5 |
| `parade` | tower | **Battle Hymn** | **Kampsang** | Soldiers from a {toybox} that hears a {musicbox} hit {dmg%} harder and take {less%} less damage. | Soldater fra en {toybox} som hører en {musicbox}, slår {dmg%} hardere og tar {less%} mindre skade. | dmg .3 · less .25 | 1 | team · towers toybox + musicbox | toybox with musicbox | 5 |
| `spotter` | tower | **Follow My Lead** | **Følg meg** | Towers within {r} steps of you shoot at whatever you last hit, if they can reach it, and hit it {dmg%} harder. | Tårn innen {r} skritt fra deg skyter på det du sist traff, hvis de når det, og treffer det {dmg%} hardere. | r 9 · dmg .22 | 1 |  | whoever aims by hand and picks targets | 6 |
| `masterkey` | tower | **Battle Cry** | **Kamprop** | {b} frees towers within {r} steps, and nothing can jam them for {dur} seconds. | {b} løsner tårn innen {r} skritt, og ingenting kan sette dem fast på {dur} sekunder. | r 9 · dur 8 | 1 |  | everybody who stands among towers | 5 |
| `lampkeeper` | hearth | **Hearth Guard** | **Ildvakt** | Within {r} steps of the Hearth you attack {rate%} faster and reach {far%} further. It mends by {heal} after every wave. | Innen {r} skritt fra Stjerneilden angriper du {rate%} raskere og når {far%} lenger. Den leges med {heal} etter hver bølge. | rate .55 · far .3 · r 11 · heal 3 | 1 |  | the one who stays at home in a team | 5 |
| `thermal` | reaction | **Boiling Point** | **Kokepunktet** | Steam bursts also scald everything within {r} steps, for {mul%} of the damage. | Dampsmell skålder også alt innen {r} skritt, med {mul%} av skaden. | r 2.5 · mul .5 | 1 | team · marks fire + frost | globe, ylva, flint, brazier | 6 |
| `fuse` | reaction | **Dry Powder** | **Tørt krutt** | Blasts reach {r%} further and hit {dmg%} harder. | Smell når {r%} lenger og slår {dmg%} hardere. | r .3 · dmg .35 | 1 | team · marks fire + storm | flint, tora, leyden, brazier | 6 |
| `tinderwood` n | reaction | **Dry Summer** | **Tørkesommer** | Wildfire jumps to {n} more and burns {dur%} longer. | Løpeild hopper til {n} flere og brenner {dur%} lenger. | n 3 · dur .5 | 1 | team · marks fire + wild | linnea, flint, lavender, roost | 6 |
| `glassheart` n | reaction | **Thin Ice** | **Tynn is** | Shattered monsters take {dmg%} more damage from everything for as long as their armour is broken. | Monstre som er splintret, tar {dmg%} mer skade av alt så lenge panseret er i stykker. | dmg .18 | 1 | team · marks frost + storm | ylva, tora, globe, leyden; against bosses | 6 |
| `deeproots` n | reaction | **Well Rooted** | **Godt rotfestet** | Ice roots hold {t} second longer and take the nearest neighbour as well. | Isrøtter holder {t} sekund lenger og tar med seg den nærmeste naboen. | t 1 · r 2.5 | 1 | team · marks frost + wild | linnea, ylva, thimble, mortar | 5.5 |
| `perfume` | reaction | **Pollen** | **Pollen** | Spark seeds fly to {n} more, and leave the mark of the wild where they land. | Gnistfrø flyr til {n} flere og setter villmerket der de lander. | n 2 | 1 | team · marks storm + wild | tora, lavender, pixie, leyden | 6 |
| `alchemy` n | coin | **Alchemy** | **Alkymi** | Every reaction drops a coin, up to {cap} in a wave. | Hver reaksjon slipper en mynt, opptil {cap} i hver bølge. | cap 14 (out of the purse of 3.8) | 1 | team · needs 'reaction' | two elements or more | 5 |
| `longshot` n | style | **Long View** | **Vidsyn** | {dmg%} more damage with your weapon for every step beyond {from}, up to {cap%}. | {dmg%} mer skade med våpenet ditt for hvert skritt lenger unna enn {from}, opptil {cap%}. | dmg .07 · from 5 · cap .42 | 1 | weapon range 8.5 or more · not pointblank | linnea, tinn, tora, rune | 6 |
| `pointblank` n | style | **Close Quarters** | **På kloss hold** | Your weapon does {dmg%} more damage to monsters within {r} steps of you. | Våpenet ditt gjør {dmg%} mer skade på monstre innen {r} skritt fra deg. | dmg .38 · r 4 | 1 | not melee · not longshot | flint, ravn, embla, naal | 6 |
| `skypiercer` n | style | **Skybreaker** | **Himmelstormer** | You hit flyers {dmg%} harder, and at most every {icd} seconds a hit brings one down for {down} seconds. Bosses stay up. | Du treffer flygende {dmg%} hardere, og høyst hvert {icd#} sekund tar et treff en av dem ned på bakken i {down} sekunder. Sjefer blir i lufta. | dmg .3 · icd 5 · down 1.8 | 1 | needs 'flyers' | everybody, when flyers are left in the run | 5.5 |
| `combo` n | ability | **Three in a Row** | **Tre på rad** | Use your three quick abilities within {t} seconds, and each of them is ready {s} seconds sooner. | Bruk de tre raske evnene dine innen {t} sekunder, så er hver av dem klar {s} sekunder tidligere. | t 8 · s 3 | 1 | all of a, b, c at rank 1 or more | everybody who likes buttons | 5.5 |
| `oldmagic` n | tower | **Old Magic** | **Gammel magi** | Awakening a tower costs you {cost%} less, and its great moment comes {haste%} sooner. | Å vekke et tårn koster deg {cost%} mindre, og det store øyeblikket kommer {haste%} tidligere. | cost .25 · haste .25 | 1 | needs 'wake' | builders who aim for level 5 | 5 |
| `readymade` n | tower | **Ready-Made** | **Ferdig hogd** | The next {n} towers you build stand at level 2 at once. | De neste {n} tårnene du bygger, står på nivå 2 med en gang. | n 3 | 1 | needs 'early' | the first half of a run | 6 |
| `fullturn` | own | **All the Way Round** | **Hele veien rundt** | Every third stroke goes all the way round, and hits {dmg%} harder. | Hvert tredje slag går hele veien rundt og treffer {dmg%} hardere. | dmg .25 | 1 | saga | saga | 6.5 |
| `indelible` | own | **Spreading Ink** | **Blekk som sprer seg** | When an inked monster falls, the ink splashes {mul%} harder and {r%} further. | Når et monster med blekk på seg faller, spruter blekket {mul%} hardere og {r%} lenger. | mul 1 · r .35 | 2 | rune | rune | 6.5 |
| `longway` n | own | **The Long Way Home** | **Lang vei hjem** | The hammer hits {dmg%} harder on its way back, and a little more for every monster it passed on the way out. | Hammeren treffer {dmg%} hardere på vei tilbake, og litt til for hvert monster den passerte på vei ut. | dmg .25 · each .06 | 1 | tora | tora | 6.5 |
| `appetite` n | own | **Growing Appetite** | **Voksende matlyst** | The dragon's bites reach {r%} wider, and every {every#} bite counts double. | Bittene til dragen tar {r%} bredere, og hvert {every#} bitt teller dobbelt. | r .4 · every 5 | 1 | embla | embla | 6.5 |
| `packhunt` n | own | **Pack Hunt** | **Flokkjakt** | What you and the wolf both hit within {t} seconds takes {dmg%} more from you both. | Det både du og ulven treffer innen {t} sekunder, tar {dmg%} mer skade fra dere begge. | t 2 · dmg .28 | 1 | ylva | ylva | 6.5 |
| `frombehind` n | own | **From Behind** | **Bakfra** | Knives from behind hit {dmg%} harder than before, and each monster you fell that way makes your dash ready. | Kniver bakfra treffer {dmg%} hardere enn før, og hvert monster du feller slik, gjør bykset ditt klart. | dmg .25 | 1 | ravn | ravn | 6.5 |

**Gold, 15 cards**

| id | kind | EN | NO | text EN | text NO | `v` | max | rule | suits | worth |
|---|---|---|---|---|---|---|---|---|---|---|
| `sparehands` | style | **Volley** | **Salve** | Every {every#} attack is a fan of {n} shots where you aim, each {mul%} as strong. | Hvert {every#} angrep er en vifte på {n} skudd dit du sikter, hvert av dem {mul%} så sterkt. | every 3 · n 4 · mul .5 | 2 |  | everybody, best at close range | 8 |
| `snowbead` | element | **Heart of Ice** | **Ishjerte** | Your critical hits freeze a monster for {dur} seconds and leave the mark of frost, at most every {icd} seconds each. {crit%} better odds of one. | De kritiske treffene dine fryser et monster i {dur} sekunder og setter frostmerket, høyst hvert {icd#} sekund for hvert av dem. {crit%} større sjanse for et. | dur 1.5 · crit .24 · icd 4 | 1 |  | linnea, ravn, with sharpeye | 8 |
| `fulldraw` | style | **Full Draw** | **Fullt drag** | Stand still for {t} seconds, and your next shot does {mul} times the damage, through everything. | Stå stille i {t} sekunder, så gjør det neste skuddet ditt {mul} ganger skaden, tvers gjennom alt. | t 1.8 · mul 3 | 1 | steady heroes · not restless | linnea, rune, tinn, tora | 8 |
| `papercrane` | style | **Familiar** | **Følgesvenn** | A small light follows you and hits as hard as you do, at monsters you are not looking at. | Et lite lys følger deg og treffer like hardt som deg, på monstre du ikke ser på. | period .8 · mul 1 · range 12 | 2 |  | everybody | 9 |
| `bigbuttons` | style | **Starburst** | **Stjernesprut** | Your shots burst where they hit, for {mul%} damage to everything within {r} steps. | Skuddene dine sprekker der de treffer, med {mul%} skade på alt innen {r} skritt. | mul .45 · r 1.9 | 2 | linnea rune tinn flint naal ravn · bias flint .4, ravn .5 | linnea, tinn, naal | 9 |
| `echo` | ability | **Echo** | **Ekko** | {echo} happens once more a moment later, {mul%} as strong. | {echo} skjer én gang til et øyeblikk senere, {mul%} så sterkt. | mul .7 · delay .9 | 1 |  | everybody | 8 |
| `overflow` n | ability | **Overflowing** | **Flommer over** | When you use your great ability, the other three are ready at once. | Når du bruker den store evnen, er de tre andre klare med en gang. |  | 1 |  | everybody, with pocketwatch | 7.5 |
| `gilder` | coin | **Golden Touch** | **Gullhånd** | One monster in {odds} drops a lump of gold worth {value}, whoever fells it. | Ett av {odds} monstre slipper en gullklump verdt {value}, uansett hvem som feller det. | odds 12 · value 10 | 1 |  | early in a run | 7 |
| `grandfatherclock` | tower | **Full Tilt** | **For fullt** | Every tower works {rate%} faster. Always. | Alle tårn jobber {rate%} raskere. Alltid. | rate .24 | 1 | team | builders | 9 |
| `chainreaction` n | reaction | **One Thing Leads to Another** | **Det ene tar det andre** | A reaction throws its last mark on to the {n} nearest monsters within {r} steps. | En reaksjon kaster det siste merket sitt videre til de {n} nærmeste monstrene innen {r} skritt. | n 2 · r 3 | 1 | team · needs 'reaction' | any two elements | 8.5 |
| `fourwinds` n | element | **Four Winds** | **Fire vinder** | Every other attack leaves a mark, a new one each time: fire, frost, storm, wild. | Annethvert angrep setter et merke, et nytt hver gang: ild, frost, torden, villskap. | every 2 | 1 | tips | fast weapons: flint, ravn, naal, linnea | 8.5 |
| `starfall` n | style | **Starfall** | **Stjernefall** | For every {n#} monster the team fells, a star falls where they stand thickest. | For hvert {n#} monster laget feller, faller det en stjerne der de står tettest. | n 25 · mul 8 · r 3 | 1 | team | everybody, best on full roads | 8 |
| `lasthope` n | hearth | **Defiance** | **Trass** | While the Hearth has less than half its health, Wardens work {rate%} faster, and towers hit that much harder. | Når Stjerneilden har under halvparten av helsa igjen, jobber vokterne {rate%} raskere, og tårnene slår tilsvarende hardere. | rate .35 | 1 | team · not at full health | when it has already hurt | 7 |
| `glasshearth` n | pact | **Brittle Flame** | **Skjør ild** | The Hearth loses {hp%} of its health for good. All Wardens do {dmg%} more damage. | Stjerneilden mister {hp%} av helsa for godt. Alle voktere gjør {dmg%} mer skade. | hp .25 · dmg .25 | 1 | team · Hearth above 50 % | teams that let nothing through | 8 |
| `comeandgetit` n | pact | **Come and Get It** | **Bare kom** | From now on {more%} more monsters come. Take two more blessings at once. | Fra nå av kommer det {more%} flere monstre. Ta to velsignelser til med en gang. | more .12 · n 2 | 1 | team · needs 'early' | the bold, early | 8 |

**Dropped** (their ids stay free, an old checkpoint that names one ignores it): `longgrain whetstone nightcap deeppockets` were dull; `ricochet` is `stormtip` and `splitquill` now; `waltz` lost to `fullturn`; `baton` is the star `wolf6`; `advance` is `readymade`; `openpurse stakes tollbar` were bookkeeping; `readinglight` is part of the Hearth's second step. The 24 forms (`evo`) live in `heroes.md` and are no cards any more: `EVO_ROUND` and `evo` go.

### 3.7 Who is offered what
`charmFits` as today (max, heroes, `not`, `team` = nobody else in the team has it), plus `needs`:

| needs | true when |
|---|---|
| `soldiers` | `toybox` or `pins` stands, or a Tinn is in the team |
| `element` | the team has at least one element |
| `reaction` | the team has at least two |
| marks X + Y | the team has both |
| `flyers` | a kind with `alt > 0` is still to come: `ROSTERS[s.levelId]`, waves after this one; Endless: always |
| `wake` | this Warden knows the awakening of a tower in hand, and may awaken one more |
| `early` | as today: wave ≤ 40 % of W, Endless before wave 8 |
| steady heroes | `HEROES[h].steady` |
| tips | `sulphurtip coldthread stormtip thorntip fourwinds` exclude each other |

*The team has an element* = a standing tower with it, a Warden whose weapon or learnt ability has it, or one of the cards `sulphurtip hotpennies` (fire), `coldthread snowbead` (frost), `stormtip woolsocks` (storm), `thorntip lavendersachet perfume` (wild), `fourwinds` (all). One pure function `teamElements(s): number` (bits) in `content/growth.ts`; the wave card may use it too.

### 3.8 What they do, exactly
Only where the text is not enough. Everything hits walkers and flyers alike, and bosses in full, unless it says otherwise.

| id | rule |
|---|---|
| `waxstring` | adds to the rate like steady aim does, so it is worth more to those without steady aim |
| `quickfingers` | `cd × .86` per copy for a, b, c |
| `thrift` | four copies in a team at most |
| the four weapon marks | every third **attack** (a counter on `HeroX`, not reset between targets) marks what it hits, at most the 3 nearest. Abilities do not count and do not mark. The mark is that of `towers.md` 1, with its length and its pause after a reaction. A Warden whose weapon already has an element may take another one and will then react alone |
| `sulphurtip` | one layer of burning, 5.4 per s at level 1, grows with `heroGrowth`. Does not stack with itself |
| `stormtip` | from the first monster hit to the nearest within 3.5 u. No mark on the second |
| `thorntip` | only monsters with this Warden's wild mark; two thorns (`ProjectileKind 'thorn'`, 18 u/s, seeking), .7 B each |
| `huntluck` | a kill by the cast itself, its zone or its burning within 4 s. Not the great ability. Per cast at most 6 |
| `opening` | first cast of a, b or c after the wave has begun, ×1.6 on all its damage; its cooldown is set to .5 s, a charge is given back |
| `knowenemy` | the multiplier for weak goes from 1.3 to 1.5, bosses 1.2 to 1.4. Everybody's damage, towers too |
| `splitquill` | as today: at the next nearest within range, not the same one. Saga throws a splinter of light, 8 u; tora, embla, ylva and ravn as `heroes.md` 7, with this card's {mul} |
| `lavendersachet` | zone `mist` along the dash, r 2.5, 1.6 B over its 4 s to whoever stands in it all the time, wild mark on entering and every 2 s |
| `opening`, `combo`, `overflow`, `huntluck` | may not bring a cooldown under `HeroX.least` (`heroes.md` 2.2 rule 7); with `opening` the ability rests at least as long as its effect lasts |
| `steadyhand` | from `STEADY.t`; pierce does nothing for `tora`, who gets +28 % alone |
| `firstimpression` | once per monster and Warden (bit per slot on the mob, as today). Not the abilities |
| `pinningneedle` | weapon hits only. Shown as a short white cut; the monster falls as it otherwise would |
| `woolsocks` | copies shorten the way: 9 u, 4.5 u. 1.6 B each, r 7 from the target. Dashing counts |
| `hotpennies` | 1.8 B shared by three sparks, r 10. At most 6 coins per second count |
| `spotter` | towers within 9 u of **you** take your last target (weapon or ability, 3 s) if they can reach it and may hit it. A tower under two such Wardens follows the last hit. ×1.22 on that target only |
| `masterkey` | {b} = the name of the Warden's second ability (Q). On its first press: every tower within 9 u of the Warden is shaken loose and gets `TowerX.free = 8`. Does not add up, starts over |
| `lampkeeper` | team members may each have it; `heal` counts twice at most |
| `thermal` | half the steam's damage to all others within 2.5 u. They lose no marks |
| `fuse` | radius ×1.3, damage ×1.35 |
| `tinderwood` | jumps +3, time ×1.5 |
| `glassheart` | ×1.18 from everything for as long as `crackT` runs (`towers.md` 1). Bosses too |
| `deeproots` | +1 s, and the nearest monster within 2.5 u is held for half as long. Bosses are slowed 1 s longer, never held |
| `perfume` | +2 seeds, each sets the wild mark. Seeds from seeds: no |
| `alchemy` | `w.extra(1, x, z)`: a silver coin of 1 falls where it happened (magnet and `hotpennies` work on it). 14 per wave for the team |
| `longshot` `pointblank` | distance Warden to monster when it is hit. Weapon only. For `embla` from **her**, not the dragon |
| `skypiercer` | `bringDown(m, 1.8)` of `heroes.md` 2.2. One clock for the Warden, not per monster |
| `combo` | the third different one within 8 s of the first. `−3 s` on a, b and c, charges fill by 3 s. Then the count starts anew |
| `oldmagic` | only towers this Warden awakens or has awakened |
| `readymade` | `Hero.ready = 3`, one less each time a new tower that **you** ordered is finished (roads too). The worth of level 2 is not paid back when it is taken down |
| `fullturn` | the heavy stroke, r 3.4 all round |
| `longway` | on the way back ×1.25, +6 % per monster on the way out, at most +30 % more |
| `appetite` | splash r ×1.4; each fifth bite 2 B and its mark goes on all it touches |
| `packhunt` | both have hit the same monster within 2 s: ×1.28 for both until 2 s after the last |
| `frombehind` | the multiplier from behind ×1.25; a kill from behind sets `dashCd = 0` |
| `sparehands` | the fan stands symmetrically round `aim`, .17 rad between shots. Copies: every 2nd |
| `snowbead` | bosses are not frozen, they get the mark |
| `fulldraw` | as today: after 1.8 s of standing still the next shot is the big one; then the clock falls back to the steady mark, so a Warden who keeps standing gets one about every 1.4 s. Pierce 99 |
| `papercrane` | 1 B every .8 s, r 12, at the strongest the Warden is not aiming at. It carries the weapon's mark if there is one. Two copies: two lights |
| `bigbuttons` | as today; the second copy .9 |
| `echo` | {echo} = `HeroDef.echo`: linnea b · saga a · rune b · tinn a · flint b · naal b · tora c · embla b · ylva c · ravn c. Same place, .9 s later, ×.7 in damage and time, no movement of the Warden, no cooldown |
| `overflow` | the three cooldowns go to 0, charges are filled |
| `gilder` | odds add up, three copies at most. Goes **beside** the purse below: it is what the card is |
| coins on the side | everything that pays besides bounty, mine, wave bonus, stars and `gilder` goes through `w.extra(n, x, z)` and shares **25 coins a wave for the whole team** (`towers.md` 7.3): `alchemy`, `pinningneedle`, Window Seat, Bounty, Good Manners, Pickpocket, the towers' own. No card, talent or way has a purse of its own |
| `grandfatherclock` | everything a tower does by time, also soldiers and mines |
| `chainreaction` | the mark of the **second** element goes on the two nearest within 3 u that can take one. If that makes a new reaction it happens .15 s later. At most three links |
| `fourwinds` | the order never changes; a counter of its own. So the second and fourth mark usually make a reaction: steam, then spark seeds |
| `starfall` | counts every monster the team fells, those born on the road as half. At 25: the thickest place on the island (`crowd()`), ring `tell` r 3 for .7 s, then 8 B of the owner to all within 3. Shown to all. Light, no mark |
| `lasthope` | Hearth below 50 % of its **full** health: +.35 rate for all Wardens, and `hard .35` for all towers and soldiers (`heroes.md` 2.2 rule 8: the strongest counts). On and off at once |
| `glasshearth` | full health ×.75, health at most that. Ember and stars reckon with the new full health. B ×1.25 for all Wardens |
| `comeandgetit` | `count × 1.12` from the next wave composed (the card of the next wave is drawn again). They pay and weigh as usual. The same Warden gets two more hands at once, one after the other, ordinary odds, never a bargain. The time starts again at 45 s. New `Draft.more: number[]` |

### 3.9 Two that do more together
`PAIRS` in `content/summary.ts`, all rewritten. They raise the odds (3.3) and show a line under the card.

| | | EN | NO |
|---|---|---|---|
| sharpeye | snowbead | More critical hits, more frozen monsters. | Flere kritiske treff, flere frosne monstre. |
| steadyhand | fulldraw | Both pay for standing still. | Begge lønner seg når du står stille. |
| longshot | fulldraw | The long shot, and the strong one. | Det lange skuddet, og det sterke. |
| restless | woolsocks | You are walking anyway. | Du går jo likevel. |
| feltsoles | woolsocks | Faster feet, more sparks. | Raskere føtter, flere gnister. |
| afterdash | feltsoles | Dash more often, and be quick more often. | Byks oftere, og vær rask oftere. |
| lavendersachet | feltsoles | More dashes, more mist. | Flere byks, mer tåke. |
| splitquill | firstimpression | The second shot often meets somebody new. | Det andre skuddet møter ofte en ny. |
| firstimpression | pinningneedle | One opens, the other closes. | Den ene åpner, den andre lukker. |
| pointblank | sparehands | The whole fan lands on those who stand close. | Hele vifta treffer den som står tett på. |
| bigbuttons | fulldraw | Three times the shot, three times the burst. | Tre ganger skuddet, tre ganger smellet. |
| quickfingers | combo | Three in a row comes round sooner. | Tre på rad kommer fortere rundt. |
| quickfingers | echo | Twice as much, more often. | Dobbelt opp, oftere. |
| pocketwatch | overflow | The great one opens the door for the rest, more often. | Den store åpner døra for resten, oftere. |
| pocketwatch | oilcan | Both charge the great ability. | Begge lader den store evnen. |
| overflow | combo | All three ready, and all three in a row. | Alle tre klare, og alle tre på rad. |
| opening | huntluck | A strong start that soon comes round again. | En sterk start som snart kommer igjen. |
| collector | oldmagic | Saving for the great tower makes you strong meanwhile. | Mens du sparer til det store tårnet, blir du sterk av det. |
| hotpennies | gilder | Large coins count too. | Store mynter teller også. |
| hotpennies | alchemy | Reactions drop coins, coins make reactions. | Reaksjoner slipper mynter, mynter lager reaksjoner. |
| fourwinds | chainreaction | Four marks to pass on. | Fire merker å kaste videre. |
| alchemy | chainreaction | Every link in the chain pays. | Hvert ledd i kjeden betaler. |
| coldthread | glassheart | Your frost is half of what shatters them. | Frosten din er halve jobben med å splintre dem. |
| sulphurtip | thermal | Your fire is half of every cloud of steam. | Ilden din er halvparten av hver dampsky. |
| stormtip | fuse | Your lightning is half of every blast. | Lynet ditt er halvparten av hvert smell. |
| thorntip | tinderwood | Dry thorns burn best. | Tørre torner brenner best. |
| thorntip | deeproots | Your thorns grow into roots when it freezes. | Tornene dine blir røtter når det fryser. |
| stormtip | perfume | Your lightning makes the seeds fly. | Lynet ditt får frøene til å fly. |
| glasshearth | lasthope | The first brings you closer to the second. | Den første bringer deg nærmere den andre. |
| lampkeeper | glasshearth | Somebody ought to stay by it now. | Noen bør bli stående ved den nå. |
| comeandgetit | starfall | More monsters, more stars. | Flere monstre, flere stjerner. |
| parade | sewingkit | Soldiers with better shields and a better tune. | Soldater med bedre skjold og bedre sang. |
| spotter | masterkey | Towers beside you hear both. | Tårn ved siden av deg hører begge. |
| grandfatherclock | masterkey | Nothing stops them now. | Nå er det ingenting som stopper dem. |
| skypiercer | fullturn | Brought down, they stand within reach of the blade. | Nede på bakken er de innen rekkevidde av bladet. |

### 3.10 How a card looks, and how a blessing shows
**Card.** Ink plate with a slanted top edge, 15 × 21rem, the picture on a dark blue sky in the upper half, rarity as the metal of the frame (bronze dull, silver with a cold highlight, gold with a slow sweep), kind as a small light in its colour at the upper left. Number key at the bottom. What you have already: small copies in a row below.

**Picture.** One drawn icon, 64 × 64 view box, two line weights, one fill in the kind's colour. Ids and motif:

`blade` edge of a sword with one glint (brasstip) · `swift` three hands in a fan, one line (waxstring) · `eye` an eye with a star for pupil (sharpeye) · `feet` a winged boot (feltsoles) · `mind` a spark above a brow (quickfingers) · `risingstar` a star going up, three strokes under it (pocketwatch) · `scales` scales, a coin and a stone (thrift) · `shield` a round shield with oak rings (sewingkit) · `drop` a drop with a star inside (oilcan) · `fire` an arrowhead in flame (sulphurtip) · `frost` an arrowhead in rime (coldthread) · `storm` an arrowhead with a bolt through it (stormtip) · `wild` an arrowhead with thorns (thorntip) · `trail` a footprint and an arrow turning back (huntluck) · `gate` a gate standing ajar, light through it (opening) · `book` an open book with two arrows, up and down (knowenemy) · `split` one line that becomes two (splitquill) · `mist` a curl of mist with a leaf (lavendersachet) · `rooted` two boots with roots (steadyhand) · `wind` a ribbon of wind round a running leg (restless) · `first` a burst with a 1 of light in it (firstimpression) · `dash` a lung of light, three speed lines (afterdash) · `sparks` a sole with sparks (woolsocks) · `mercy` a thin blade straight down (pinningneedle) · `hoard` a claw on a heap of coins (collector) · `hotcoin` a coin with a glowing edge (hotpennies) · `banner` a banner and two notes (parade) · `point` a pointing hand, a tower behind it (spotter) · `horn` a horn with three strokes (masterkey) · `hearth` a small figure before a great star (lampkeeper) · `steam` a cloud of steam with a drop (thermal) · `fuse` an open keg with a spark above it (fuse) · `wildfire` a leaf with its edge on fire (tinderwood) · `crack` a sheet of ice with a foot-shaped crack (glassheart) · `root` a root holding an ankle (deeproots) · `seed` five seeds flying from a pod (perfume) · `alchemy` a flask with a coin in it (alchemy) · `falcon` a falcon's head in profile (longshot) · `close` two blades crossed close (pointblank) · `skyfall` a wing with an arrow down (skypiercer) · `three` three stars on one line (combo) · `awake` a stone face opening one eye (oldmagic) · `blocks` three cut stones, one still hanging (readymade) · `circle` a blade drawn all the way round (fullturn) · `ink` a blot with two small ones (indelible) · `hammer` a hammer on a curved path home (longway) · `jaws` a small dragon's mouth, wide open (appetite) · `paw` a paw and a spear point (packhunt) · `dagger` a cloak seen from behind, a knife in it (frombehind) · `fan` four arrows in a fan (sparehands) · `iceheart` a heart of cut ice (snowbead) · `fulldraw` a bow drawn to the ear (fulldraw) · `wisp` a small light with two eyes (papercrane) · `burst` a star that comes apart (bigbuttons) · `echo` the same shape three times, fainter (echo) · `overflow` a cup that runs over with light (overflow) · `nugget` a hand with one gold finger (gilder) · `gears` a tower leaning into three lines of wind (grandfatherclock) · `chain` three rings, a spark jumping between (chainreaction) · `winds` a cross of four marks in a wheel (fourwinds) · `starfall` a star coming down on a hill (starfall) · `defy` a raised fist before a low flame (lasthope) · `brittle` a flame of cracked glass (glasshearth) · `drum` a hand beckoning (comeandgetit)

**On the Warden.** Today's little things on belt and ankles go (`src/view/figures/charms.ts`: `ITEMS`, `MOUNT`, `PAIRS`, `CRANE`). Instead each blessing is a **small star** in a slow ring at hip height, r .55, in the colour of its kind, gold ones 1.5 times as large, at most 10 shown, newest first. One instanced draw for all Wardens (quad, additive, 40 at most). When a card does something, its star flares for .3 s. The familiar (`papercrane`) is the one that leaves the ring.
**Taken.** The card turns to light and goes into the ring, .35 s. Sound `bless_0 bless_1 bless_2`: one, two and three bells. A partner line: the two stars shine at once.

### 3.11 The bot
Replaces the sum in `bot.ts draft()`: `v = worth × fit × (1 + .12 · copies) + range(0, 1.2)`, the largest wins. `worth` becomes a field of `CharmDef`, so it is written once.

| fit | |
|---|---|
| a weapon mark that gives the team a reaction it lacks | 1.5; no reaction possible at all: .6 |
| `coin` kind after half the waves | .5 |
| steady cards for a bot that dodges | .85 |
| `lasthope` | Hearth below 60 %: 1.5, else .6 |
| `glasshearth` | no damage in the last three waves: 1.2, else 0 |
| `comeandgetit` | Hearth ≥ 90 % and no damage in the last two waves: 1, else 0 |
| `collector` | 0: bots spend |
| `oldmagic` | 1.4 when it has the gold for an awakening within two waves |
| `combo` | .7 |

The middling bot (`build < .8`) picks at random, as today.

---

## 4. The Hearth's three steps
Costs, health, reach, slowing and burning are **unchanged** (`LAMP_STEPS`), and so are ember, jaws and flare. The card `readinglight` is gone; what it did sits in step 2, at 6 %.

| step | icon | name EN / NO | cost | health | light r | slow | burn | new |
|---|---|---|---|---|---|---|---|---|
| 1 | `hearth1` | Clear Light / Klart lys | 130 | +10 | 7 | 25 % | | monsters in the light cannot hide (shades) |
| 2 | `hearth2` | Ring of Light / Lysring | 230 | +15 | 8.5 | 30 % | 4 | monsters in the light take 6 % more from everything |
| 3 | `hearth3` | Twin Star / Tvillingstjerne | 370 | +25 | 10 | 35 % | 8 | spare star: blazes up once |

| | EN | NO |
|---|---|---|
| 1 | {hp} more health. Monsters within {r} steps walk {dazzle%} slower, and none of them can hide. | {hp} mer helse. Monstre innen {r} skritt går {dazzle%} saktere, og ingen av dem kan gjemme seg. |
| 2 | {hp} more health. The light reaches {r} steps and burns. Everything in it takes {expose%} more damage. | {hp} mer helse. Lyset når {r} skritt og brenner. Alt som står i det, tar {expose%} mer skade. |
| 3 | {hp} more health. The light reaches {r} steps and burns twice as hot. A second star is born above the first, and lights it again if it goes out. Once. | {hp} mer helse. Lyset når {r} skritt og brenner dobbelt så varmt. En ny stjerne blir født over den første og tenner den igjen hvis den slokner. Én gang. |

Drawn by `src/view/hearth` (rings `r1 r2 r3`, steps, spare star): `hearth.improve(level, spare)`. On the ground `D.LAMPLIGHT` at r, as today, in ice blue. Sound `lamp_up`, `lamp_flare` as today. When the spare star is used: "The twin star lit it again." / "Tvillingstjernen tente den igjen."

Bot: as today (`bot.ts` 135, `gain = [40, 74, 130]`, the second raised to 82).

---

## 5. Stardust / Stjernestøv

### 5.1 What a run pays
```ts
export const DUST = { v0: 1.2, v1: .15, win: 10, star: 2, mini: 3, final: 5, far: 10, daily: 40, weekly: 120, page: 10, level: 15,
  diff: { calm: .75, proper: 1, infestation: 1.4 }, first: { calm: 30, proper: 60, infestation: 90 }, least: 5 };
// p = place of the island on the map, 1..12 · cleared = waves cleared while this player was there
waves  = (v0 + v1 · (p − 1)) · cleared
won    = win + p                                          // campaign and daily, only when won
stars  = star · stars                                     // campaign, this run's 0..3, also when nothing new
chests = mini · chests of small bosses + final if won     // Endless: mini for every boss wave
run    = round((waves + won + stars + chests) · diff)     // at least 5; but 0 if fewer than 2 waves were cleared
```
Counted for each player alone, the same for a team of one or four.

| place | island | W | per wave | won, 3 stars | won, 2 stars | lost at two thirds | Calm, 3 stars | Full Invasion, 2 stars | Full Invasion, lost |
|---|---|---|---|---|---|---|---|---|---|
| 1 | cove | 10 | 1.20 | 37 | **35** | 10 (6) | 28 | 49 | 14 |
| 2 | mill | 11 | 1.35 | 41 | **39** | 12 (7) | 31 | 54 | 17 |
| 3 | stave | 12 | 1.50 | 45 | **43** | 15 (8) | 34 | 60 | 21 |
| 4 | aurora | 12 | 1.65 | 48 | **46** | 16 (8) | 36 | 64 | 23 |
| 5 | garden | 12 | 1.80 | 51 | **49** | 17 (8) | 38 | 68 | 24 |
| 6 | temple | 12 | 1.95 | 53 | **51** | 19 (8) | 40 | 72 | 26 |
| 7 | oasis | 12 | 2.10 | 56 | **54** | 20 (8) | 42 | 76 | 28 |
| 8 | raincity | 12 | 2.25 | 59 | **57** | 21 (8) | 44 | 80 | 29 |
| 9 | forge | 12 | 2.40 | 62 | **60** | 22 (8) | 46 | 84 | 31 |
| 10 | aquarium | 12 | 2.55 | 65 | **63** | 23 (8) | 48 | 88 | 33 |
| 11 | clouds | 12 | 2.70 | 67 | **65** | 25 (8) | 51 | 92 | 34 |
| 12 | workshop | 14 | 2.85 | 76 | **74** | 29 (9) | 57 | 103 | 40 |

So a minute is worth about the same everywhere (3.3 to 4.5 stardust), a little more further out, and a lost run about a third of a won one on the same island. Playing an old island again pays in full. Nobody has to grind the last one.

### 5.2 Once only
| | stardust |
|---|---|
| an island won for the first time on Calm · Proper · Full Invasion | 30 · 60 · 90. A harder one pays the easier ones not yet paid at the same time: first win on Proper 90, first on Full Invasion after Proper 90. 180 per island, 2160 in all |
| a lost run that got far (60 % of the waves, `FAR`) on an island not yet saved, first time | 10, and a star on account in the Constellations as today |
| a feat | 30 to 100 each, section 11. 2310 in all |
| a monster written into the bestiary | 10. Twenty-six pages, 260 in all |
| a Warden's mastery, levels 3 5 7 9 11 13 15 17 19 | 15 each, 135 per Warden, 1350 in all |

### 5.3 Island of the day, Endless, Night Horde
- **Island of the day**: waves, victory and chests as its island on Proper, no stars. The first finished run of the day (won or lost, at least 2 waves) **+40**.
- **Island of the week** (12.3): as its island on Full Invasion, no stars. The first **win** of the week **+120**.
- **Endless**: waves and boss chests all the way, no limit. Example: temple, wave 30 reached: 29 × 1.95 + 4 chests × 3 = 69.
- **Night Horde** pays no stardust. It has its own purse.

### 5.4 Rules
- Banked when the run ends, when Endless is left, and when somebody **quits**: then as a lost run with the waves cleared so far. The question in the pause menu says it: "Leave the island? You take {n} stardust with you." / "Forlate øya? Du tar med deg {n} stjernestøv." With 0: "Leave the island? Nothing to take with you yet." / "Forlate øya? Ennå er det ingenting å ta med."
- **Late**: `Hero.since` = waves already cleared when the seat was taken. `cleared = waves cleared − since`. Small-boss chests after that only. Victory, stars and first time in full, as today.
- **Left on the way** and did not come back: banked at home when leaving, as a lost run.
- Two tabs, two machines: the last one writes, as today.
- It is shown as a small four-pointed star with a tail, colour `#9fe4ff`, always with the number. Never confuse with gold: gold is round.
- No way to buy it, no timers, nothing that runs out.

---

## 6. The Armoury / Våpenkammeret

Opens after the first finished run (10.1). Texts of the page: 6.6.

### 6.1 Learning a tower
Everybody starts with four: `watch thimble pins globe`. Twenty are learned, in any order within what is open.

| tier | opens when saved | price | towers | sum |
|---|---|---|---|---|
| start | | | watch thimble pins globe | 0 |
| 1 | from the start | **80** | falcon toybox lavender brazier | 320 |
| 2 | 1 island | **120** | moneybox wind runes lens pylon | 600 |
| 3 | 3 islands | **160** | leyden musicbox moonwell mortar roost pixie | 960 |
| 4 | 5 islands | **200** | titan souls orrery portal hex | 1000 |
| | | | | **2880** |

Islands on account (`almost`) count, as for towers today. What is closed is shown as an outline with "After {n} islands" / "Etter {n} øyer".

Why these: tier 1 answers the first three problems (something flies, something must stop them, they come in crowds, they come too many at once), tier 2 is the first plans (money, pushing, ambush, one strong target, neighbours), tier 3 specialists, tier 4 what changes how a board is built.

**What it means in play.** Out of what is learned each player puts together a hand, and in a team each builds from their own (`towers.md` 3.6). The Island of the day has its own fixed hand for everybody, learned or not: that is how one tries a tower. `towersAfter()` and `HEROES[h].stars` for towers go.

### 6.2 Mastering a tower: five steps
The same five for all towers, in order. What is fun comes first: the awakening is the **first** step, and the second way is the last.

| step | name EN / NO | what it does | worth |
|---|---|---|---|
| 1 | Awakening / Oppvåkning | You may awaken it (level 5), as often as you like. You also build it 8 % cheaper. | the big one: about 5, once, and .4 per tower in the hand |
| 2 | Two Ways / To veier | You choose one of two properties for it. Change it here whenever you like. (`towers.md` has the two) | .5 per tower |
| 3 | Regalia / Pynt | It wears gold and your colours, and counts the monsters it has felled. For show only. | 0 |
| 4 | Signature / Signatur | When it is awake, its great moment does one thing more. (`TowerDef.sig`) | 1 for the one that is awake |
| 5 | Masterwork / Mesterverk | It has both ways at once, and what they used to cost falls away. | .5 per tower |

| step | EN | NO |
|---|---|---|
| 1 | You can awaken it when it is fully grown. You also build it {cost%} cheaper. | Du kan vekke det når det er fullt utbygd. Du bygger det også {cost%} billigere. |
| 2 | Choose one of two. You can change your mind here. | Velg én av to. Du kan ombestemme deg her. |
| 3 | Gold edges, a banner in your colour, and a count of everything it has felled. It does nothing for you but look good. | Gullkanter, et banner i din farge og en teller for alt det har felt. Det gjør ingen nytte, men det er pent. |
| 4 | When it is awake, its great moment does one thing more: | Når det er våkent, gjør det store øyeblikket én ting til: |
| 5 | Both ways at once, and neither of them costs you anything. | Begge veiene på én gang, og ingen av dem koster deg noe. |

Under step 4 stands the tower's own line (`TowerDef.sig`), and so it does under the act on a tower that has it.

**Before the first step.** The **Ballista** (`watch`) has step 1 from the start, for everybody: the first evening should show what an awakening is. And every other tower you have learned may be awakened **once** without it, from the second island on: the permission is free, the coins are as usual (`towers.md` 2.2). `profile.tasted: TowerId[]` remembers which have been used up.

### 6.3 What the steps cost
| tier | 1 | 2 | 3 | 4 | 5 | one tower | all of the tier |
|---|---|---|---|---|---|---|---|
| start and 1 (8 towers) | 40 | 50 | 30 | 50 | 70 | 240 | 1880 (the Ballista's first is free) |
| 2 (5) | 50 | 60 | 35 | 60 | 75 | 280 | 1400 |
| 3 (6) | 55 | 65 | 40 | 65 | 95 | 320 | 1920 |
| 4 (5) | 65 | 75 | 45 | 75 | 100 | 360 | 1800 |
| | | | | | | | **7000** |

The look is cheaper than what stands before and after it: nobody should be made to buy a hat to get to the real thing.
**Everything**: learning 2880 + steps 7000 + Embla 350 = **10 230**.

### 6.4 A Warden for stardust
Embla, **350** (`heroes.md` 1.3). Bought here, on a shelf of her own: "Embla, and something that bites" / "Embla, og noe som biter".

### 6.5 In the simulation
- `Tower.by: number` = slot of whoever ordered it (`-1` none), `Tower.craft: number` = that player's steps in this tower **when it was ordered**: 0 to 5, and with way 2 chosen 12, 13, 14 for the steps 2, 3, 4 (step 5 has both ways, so it needs no second number). Stored in the tower: it survives that the builder leaves or the host changes, and nobody's tower changes under them. `stepsOf(craft)` and `wayOf(craft)` read it (`contracts.md` A2.3).
- The 8 % of step 1: price for the one who orders, by their own sign (`priceOf`, `contracts.md` A2.3). Who pours in the coins does not matter.
- Who may **awaken** is whoever stands there, by their **own** sign for this tower: 1 to 5, 12 to 14 or `w`; it then counts as theirs (`by` changes). One awake per player (two with `hammer6`). Full rule: `towers.md` 2.2.
- The ways, the signature and the masterwork are read from `craft` in the tower's own rules.
- Player card and `PlayerSetup`: `craft: string`, 24 characters in the order of `TOWER_IDS`, each one of

| sign | `Hero.craft` and `Tower.craft` | means |
|---|---|---|
| `0` | 0 | no step |
| `1` to `5` | 1 to 5 | steps, way 1 |
| `c` `d` `e` | 12 13 14 | 2, 3, 4 steps, way 2 |
| `w` | 0 | no step, but the first awakening is still free |

  Cleaned by `/^[0-5cdew]{24}$/`, otherwise `CRAFT0` = `'1'` and 23 × `'0'`. Made by `craftOf(p: Profile): string` in `content/growth.ts`: a tower not learned `0`; learned, `mastery` 0, not in `tasted` and at least one island saved: `w`.

### 6.6 The page
Layout (menus own the style): left the 24 towers in their four tiers, 6 × 4, each a small turning tower on a slab of cloud, in full colour when learned, as a dark outline with a price when open, as a fainter one when closed. Five small lights under each for the steps. Right, the chosen one: large, turning, at the level of the step you hover (step 1 shows it awake, step 3 in regalia, step 5 with the parts of both ways), air or ground, element, one line, and the five steps as a stair with price and button. Top right the stardust.

- **Learn**: hold .5 s or Enter. The outline fills with light from the foot up (.8 s), colour comes, sound `learn` (stone on stone, then a bell), it says its name. It goes straight into the hand if there is room.
- **Step**: one light comes on, `master_1` … `master_5`, each one tone higher. Step 1: the tower wakes for 3 s on the spot. Step 2 opens two plates, one for each way.
- What you can afford has a soft edge of light. Nothing blinks.
- A **next goal** may be pinned (one): it is shown on the result page with a bar. Default: the cheapest open tower you do not have.
- Nothing can be sold back. Except way 1 or 2, which is free to change.
- Keys: arrows, Enter, Esc; pad A, B, LB and RB between tiers. Everything works at 360 × 640.

| key | EN | NO |
|---|---|---|
| armoury.title | The Armoury | Våpenkammeret |
| armoury.sub | You take the knowledge with you. The stones are on every island. | Kunnskapen tar du med deg. Stein er det nok av på hver øy. |
| armoury.have | {n} stardust | {n} stjernestøv |
| armoury.learn | Learn for {n} | Lær for {n} |
| armoury.learned | Learned | Lært |
| armoury.short | {n} more to go | {n} igjen |
| armoury.after | After {n} islands | Etter {n} øyer |
| armoury.afterOne | After the first island | Etter den første øya |
| armoury.steps | Mastery | Mestring |
| armoury.step | Step {n} of 5 | Trinn {n} av 5 |
| armoury.way | Your choice: {name} | Ditt valg: {name} |
| armoury.goal | Save for this | Spar til dette |
| armoury.done | Mastered. There is no more to learn about this one. | Mestret. Det er ikke mer å lære om dette. |
| armoury.first | Your first stardust. Choose a tower to learn. | Ditt første stjernestøv. Velg et tårn du vil lære deg. |
| armoury.felled | Felled by yours: {n} | Felt av dine: {n} |
| armoury.taste | You may awaken it once without this. | Du kan vekke det én gang uten dette. |
| armoury.all | You know them all. They know you too. | Du kan alle. De kjenner deg også. |

The count for `armoury.felled`: `profile.felled: Partial<Record<TowerId, number>>`, from `Tower.kills` of towers with `by` = me. Shown from step 3.

---

## 7. How fast it goes

A model player who starts from nothing, wins about half the runs on new islands, tries the Island of the day every twelfth run, and sometimes goes back on Full Invasion. Average of 60 players, 3.5 to 4.4 runs an hour, menus included.

| after | runs | won | islands saved | stars | stardust so far | towers learned | steps taken | best Warden |
|---|---|---|---|---|---|---|---|---|
| 1 hour | 4 | 2 | 2 | 4 | 420 | 7 | 1 | 3 |
| 3 hours | 13 | 7 | 6 | 13 | 1 430 | 10, and Embla | 6 | 6 |
| 10 hours | 42 | 21 | 12 | 33 | 4 050 | 20 | 27 | 10 |
| 20 hours | 82 | 42 | 12 | 46 | 6 860 | all | 64 of 119 | 14 |
| 33 hours | 135 | 69 | 12 | 57 | 10 350 | all | all | 18 |
| 45 hours | 184 | 93 | 12 | 62 | 13 230 | all | all | 20 |

**Three different awakenings seen within three hours** is the goal behind the free first ones: the Ballista in the first run, and one new kind in about every second run from the second island on.

After that: stars up to 108, Wardens to 20, Endless, the day's island, the Island of the week. Stardust beyond 10 230 has nothing to buy, and the page says so kindly (`armoury.all`).

Where it comes from at 30 hours: runs 5050, first wins 1980, feats 1580, days 400, mastery 400, bestiary 260.

**The first twelve runs**, one likely evening and the next:

| run | island | how | stardust | in all | and then |
|---|---|---|---|---|---|
| 1 | cove | won, 2 stars | 35 + first time 90 + Still Burning 30 + a page 10 | 165 | the Armoury opens: `brazier` and `falcon`, 80 each. Tier 2 opens |
| 2 | mill | lost at 7 of 11, to bats in wave 8 | 12 + got far 10 | 187 | a star on account. Something new was awakened at the end, without having been learned |
| 3 | mill | won, 1 star | 37 + 90 + page 10 + Warden level 3: 15 | 339 | the Constellations open (3 stars). One tower from tier 2 for 120. Island of the day opens |
| 4 | stave | lost at 5 of 12 | 8 | 347 | the first talent is waiting (level 4) |
| 5 | stave | won, 2 stars, with a friend | 43 + 90 + Good Company 30 + page 10 | 520 | Tora (4 stars). Tier 3 opens: one for 160 |
| 6 | cove again | won, 3 stars | 37 + Not a Scratch 40 + Let Them Work 40 + Warden 15 | 652 | step 1 for a favourite, 40. The rest is saved |
| 7 | aurora | lost at 8 of 12 | 16 + 10 + page 10 | 688 | |
| 8 | aurora | won, 1 star | 44 + 90 + Four Lights 30 + page 10 | 862 | Flint (7 stars). Embla for 350, or two more towers |
| 9 | the day's: temple | lost at 7 | 17 + 40 | 919 | |
| 10 | garden | won, 2 stars | 49 + 90 + First Pages 30 + Lighthouse 40 + 2 pages + Warden 15 | 1 163 | tier 4 opens. 200 for a great one |
| 11 | temple | lost at 9 of 12 | 21 + 10 + Good Morning 30 | 1 224 | two steps, 50 each |
| 12 | temple | won, 2 stars | 51 + 90 | 1 365 | Tinn (10 stars). Nine or ten towers, five Wardens, four awakenings seen |

Something new can be bought after nearly every run for the first ten hours, and after every second or third later. If a test shows two evenings in a row with nothing to buy: lower the steps, not the learning.

---

## 8. The Constellations / Stjernebildene

### 8.1 Rules
- 45 stars in seven figures round the Pole Star. Each costs 1 to 6 of the stars you have won on the islands.
- The **Pole Star** (.5, .5) is lit from the start. A star can be lit when the one before it is lit (`from`).
- Each figure ends in two large stars that **exclude each other**: you have the one or the other.
- Putting one out gives all its stars back, and everything that hung on it. Free, always, in the menus. Not during a run.
- Sum with all 108 stars: bow 17, wolf 13, crown 18, hammer 17, ship 13, flame 15, owl 15 = **108** with one end in each.
- Stars on account (`benchStars`) count, as today.
- *each* = only your Warden. *team* = for everybody, once, no matter how many have it.

Texts of the seven figures:

| id | EN | NO | about EN / NO | colour |
|---|---|---|---|---|
| bow | The Bow | Buen | how you strike / slik du slår til | `#ffb45c` |
| wolf | The Wolf | Ulven | how you move / slik du beveger deg | `#9fd0e8` |
| crown | The Crown | Kronen | your abilities / evnene dine | `#c9a4ff` |
| hammer | The Hammer | Hammeren | towers / tårn | `#ff8a6a` |
| ship | The Ship | Skipet | gold / gull | `#ffd35c` |
| flame | The Flame | Flammen | the Hearth / Stjerneilden | `#7fdcff` |
| owl | The Owl | Ugla | blessings / velsignelser | `#9be6a8` |

### 8.2 The map
Positions in a square 0 to 1, x to the right, y **down**. Checked: no two closer than .09.

**The Bow / Buen**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `bow1` | Pole Star |  | each | 1 | .365 | .365 | **Firm Grip** | **Fast grep** | Your weapon does 6 % more damage. | Våpenet ditt gjør 6 % mer skade. | dmg .06 | 1.5 |
| `bow2` | bow1 |  | each | 2 | .235 | .385 | **Far Reach** | **Lang rekkevidde** | You reach 10 % further. | Du når 10 % lenger. | range .10 | 1 |
| `bow3` | bow1 |  | each | 2 | .35 | .225 | **Lucky Strike** | **Heldig treff** | 6 % better odds of a critical hit. | 6 % større sjanse for et kritisk treff. | crit .06 | 1.5 |
| `bow4` | bow2 |  | each | 3 | .105 | .335 | **Calm Breath** | **Rolig pust** | Stand still, and your aim steadies in 0.2 seconds instead of 0.4. Saga, Embla, Ylva and Ravn hit 30 % harder with every third blow instead. | Står du stille, blir siktet støtt på 0,2 sekunder i stedet for 0,4. Saga, Embla, Ylva og Ravn slår i stedet 30 % hardere med hvert tredje slag. | t .2, chop .30 | 2 |
| `bow5` | bow3 |  | each | 3 | .3 | .115 | **Open Wound** | **Åpent sår** | Your critical hits make the mark on a monster last anew, and the next reaction there hits 25 % harder. | De kritiske treffene dine fornyer merket på et monster, og neste reaksjon der slår 25 % hardere. | react .25 | 2 |
| `bow6` | bow5 | bow7 | each | 6 | .165 | .085 | **Borrowed Rune** | **Lånt rune** | Your weapon takes the element of the nearest tower within 8 steps. Every third hit leaves its mark. | Våpenet ditt låner elementet til det nærmeste tårnet innen 8 skritt. Hvert tredje treff setter merket. | r 8, every 3 | 4 |
| `bow7` | bow4 | bow6 | each | 6 | .065 | .215 | **Persistence** | **Stahet** | Every hit on the same monster does 4 % more than the one before, up to 40 %. Change target, and it starts over. | Hvert treff på det samme monsteret gjør 4 % mer enn det forrige, opptil 40 %. Bytter du mål, begynner det på nytt. | step .04, cap .40 | 4 |

**The Wolf / Ulven**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `wolf1` | Pole Star |  | each | 1 | .355 | .505 | **Light Paws** | **Lette poter** | Walk 6 % faster. | Du går 6 % raskere. | speed .06 | 0.5 |
| `wolf2` | wolf1 |  | each | 2 | .25 | .475 | **Quick to Turn** | **Kjapp i vendingen** | Dash again 20 % sooner. | Du kan bykse igjen 20 % tidligere. | dash .20 | 1 |
| `wolf3` | wolf1 |  | each | 2 | .265 | .58 | **A Good Nose** | **God nese** | Coins and drops of light come to you from 50 % further away. | Mynter og lysdråper kommer til deg fra 50 % lenger unna. | pickup .50 | 1 |
| `wolf4` | wolf3 |  | each | 2 | .16 | .61 | **Warm Hands** | **Varme hender** | Jammed towers beside you come loose 70 % faster, and cannot be jammed again for 8 seconds. | Tårn som har satt seg fast, løsner 70 % raskere når du står ved dem, og kan ikke sette seg fast igjen på 8 sekunder. | free .70, safe 8 | 1.5 |
| `wolf5` | wolf2 | wolf6 | each | 6 | .125 | .445 | **Close Shave** | **På nære nippet** | Every monster you dash past makes your three quick abilities ready 0.4 seconds sooner, 4 monsters at most. | Hvert monster du bykser forbi, gjør de tre raske evnene dine klare 0,4 sekunder tidligere, høyst 4 monstre. | s .4, n 4, r 1.8 | 4 |
| `wolf6` | wolf4 | wolf5 | each | 6 | .05 | .56 | **Pack Leader** | **Flokkleder** | Towers and soldiers within 8 steps of you work 12 % faster. | Tårn og soldater innen 8 skritt fra deg jobber 12 % raskere. | rate .12, r 8 | 3.5 |

**The Crown / Kronen**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `crown1` | Pole Star |  | each | 1 | .5 | .34 | **Rising Light** | **Stigende lys** | Every new level charges your great ability by 15 %. | Hvert nytt nivå lader den store evnen med 15 %. | charge .15 | 1.5 |
| `crown2` | crown1 |  | each | 3 | .55 | .24 | **Quick Study** | **Lærenem** | You begin with one more point for your abilities. | Du begynner med ett poeng ekstra til evnene. | points 1 | 2.5 |
| `crown3` | crown1 |  | each | 2 | .45 | .24 | **Swift Hand** | **Rask hånd** | Your first ability is ready 12 % sooner. | Den første evnen din er klar 12 % tidligere. | a .12 | 1.5 |
| `crown4` | crown2 |  | each | 4 | .585 | .145 | **Change of Heart** | **Ombestemt** | Between waves you may take back all your points and place them anew. | Mellom bølgene kan du ta tilbake alle poengene og sette dem på nytt. |  | 1 |
| `crown5` | crown3 |  | each | 2 | .415 | .145 | **No Harm Done** | **Like klar** | An ability that hits nobody is ready again in half the time. | En evne som ikke treffer noen, er klar igjen på halve tida. | miss .5 | 1 |
| `crown6` | crown5 | crown7 | each | 6 | .44 | .045 | **Double Edge** | **Tveegget** | Your first ability can be used twice before it has to rest. | Den første evnen din kan brukes to ganger før den må hvile. | charges +1 | 4 |
| `crown7` | crown4 | crown6 | each | 6 | .56 | .045 | **Two Stars** | **To stjerner** | Your great ability can be charged twice over, so that you have one to save. | Den store evnen kan lades dobbelt, så du har én å spare på. | charge max 2 | 3.5 |

**The Hammer / Hammeren**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `hammer1` | Pole Star |  | team | 1 | .635 | .365 | **Good Ground** | **God grunn** | A tower you take down gives back all that it cost. | Et tårn du river, gir tilbake alt det kostet. | sell 1 | 1 |
| `hammer2` | hammer1 |  | team | 3 | .725 | .285 | **Stonecutters** | **Steinhoggere** | Improving towers costs 7 % less. | Å forbedre tårn koster 7 % mindre. | cost .07 | 2 |
| `hammer3` | hammer1 |  | team | 2 | .755 | .39 | **Oak Beams** | **Eikebjelker** | Barricades and soldiers have 20 % more health. | Sperringer og soldater har 20 % mer helse. | hp .20 | 1.5 |
| `hammer4` | hammer2 |  | each | 4 | .81 | .205 | **The Ninth** | **Den niende** | Your hand holds nine kinds of tower. | Hånda di har plass til ni tårntyper. | hand 9 | 1 |
| `hammer5` | hammer3 |  | each | 2 | .87 | .335 | **Old Words** | **Gamle ord** | Awakening a tower costs 15 % less. | Å vekke et tårn koster 15 % mindre. | cost .15 | 1.5 |
| `hammer6` | hammer5 | hammer7 | each | 5 | .945 | .245 | **Two Thrones** | **To troner** | You may have two awakened towers. The second costs half as much again. | Du kan ha to våkne tårn. Det andre koster halvannen gang så mye. | n 2, mul 1.5 | 5 |
| `hammer7` | hammer4 | hammer6 | each | 5 | .77 | .095 | **Old Friends** | **Gamle venner** | The second tower you build of a kind costs no more than the first. | Det andre tårnet du bygger av samme slag, koster ikke mer enn det første. | same 2 | 4.5 |

**The Ship / Skipet**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `ship1` | Pole Star |  | team | 1 | .645 | .505 | **A Small Chest** | **Et lite skrin** | 25 more coins to begin with. | 25 flere mynter fra start. | gold 25 | 1 |
| `ship2` | ship1 |  | team | 3 | .755 | .49 | **Full Hold** | **Full last** | Another 50 coins to begin with. | 50 mynter til fra start. | gold 50 | 2.5 |
| `ship3` | ship1 |  | team | 2 | .735 | .59 | **Fair Wind** | **God bør** | A wave called early pays 60 % more. | En bølge du kaller inn før tida, betaler 60 % mer. | early .60 | 1 |
| `ship4` | ship3 |  | team | 2 | .84 | .615 | **Finders Keepers** | **Finnerlønn** | A thief you catch drops 8 coins more than it took. | En tyv dere tar, slipper 8 mynter mer enn den stjal. | gold 8 | 0.5 |
| `ship5` | ship2 | ship6 | each | 5 | .875 | .47 | **The First Stone** | **Første stein** | The first tower you build on an island is free, up to a price of 100. | Det første tårnet du bygger på en øy, er gratis, opptil en pris på 100. | gold 100 | 4.5 |
| `ship6` | ship4 | ship5 | team | 5 | .945 | .555 | **Interest** | **Renter** | After every wave the team earns 6 % of what it has not spent, 20 coins at most. | Etter hver bølge tjener laget 6 % av det dere ikke har brukt, høyst 20 mynter. | share .06, cap 20 | 4 |

**The Flame / Flammen**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `flame1` | Pole Star |  | team | 1 | .5 | .655 | **Thick Crystal** | **Tykk krystall** | The Hearth has 10 more health. | Stjerneilden har 10 mer helse. | hp 10 | 1.5 |
| `flame2` | flame1 |  | team | 2 | .445 | .745 | **Careful Hands** | **Varsomme hender** | Improving the Hearth costs 20 % less. | Å forbedre Stjerneilden koster 20 % mindre. | cost .20 | 1 |
| `flame3` | flame2 |  | team | 4 | .425 | .85 | **It Heals** | **Den gror** | The Hearth mends by 3 after every wave. | Stjerneilden leges med 3 etter hver bølge. | heal 3 | 2.5 |
| `flame4` | flame1 |  | team | 2 | .56 | .745 | **Long Light** | **Langt lys** | The Hearth gives light from the start, 5 steps around. Monsters in it cannot hide, and walk 15 % slower. | Stjerneilden lyser fra start, 5 skritt rundt. Monstre i lyset kan ikke skjule seg, og de går 15 % saktere. | r 5, slow .15 | 2 |
| `flame5` | flame4 | flame6 | team | 6 | .575 | .86 | **Wrath** | **Vrede** | Whoever bites the Hearth is struck by lightning from it, at most once every 4 seconds. | Den som biter Stjerneilden, får et lyn tilbake, høyst hvert 4. sekund. | dmg 40, icd 4 | 3.5 |
| `flame6` | flame3 | flame5 | team | 6 | .475 | .945 | **Feed the Flame** | **Mate ilden** | Between waves you may give the Hearth coins: 50 coins mend 10 health, and 15 more each time. | Mellom bølgene kan du gi mynter til Stjerneilden: 50 mynter leger 10 helse, og prisen øker med 15 for hver gang. | gold 50, more 15, hp 10 | 3.5 |

**The Owl / Ugla**

| id | from | or | for | stars | x | y | EN | NO | text EN | text NO | numbers | worth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `owl1` | Pole Star |  | each | 1 | .365 | .64 | **A Second Look** | **Et blikk til** | Your first new draw in every run is free. | Den første nye trekningen på hver øy er gratis. | free 1 | 0.5 |
| `owl2` | owl1 |  | each | 3 | .27 | .715 | **Golden Feather** | **Gullfjær** | Gold blessings come 50 % more often. | Gullvelsignelser kommer 50 % oftere. | luck .50 | 2 |
| `owl3` | owl1 |  | each | 2 | .345 | .765 | **Good Memory** | **God hukommelse** | You may keep one card you did not take. It is there again next time. | Du kan ta vare på ett kort du ikke valgte. Det ligger der igjen neste gang. | keep 1 | 1 |
| `owl4` | owl2 |  | each | 5 | .175 | .79 | **Wide Wings** | **Brede vinger** | Choose between four blessings instead of three. | Velg mellom fire velsignelser i stedet for tre. | n 1 | 3.5 |
| `owl5` | owl4 | owl6 | each | 4 | .195 | .91 | **Greedy Owl** | **Grådig ugle** | Once in every run you may take two cards at the same draft. | Én gang på hver øy kan du ta to kort i samme trekning. | n 1 | 4 |
| `owl6` | owl3 | owl5 | each | 4 | .32 | .885 | **Proud Owl** | **Stolt ugle** | You may turn the cards down and take 70 coins instead. | Du kan takke nei til kortene og ta 70 mynter i stedet. | gold 70 | 3 |

### 8.3 Exactly
| id | rule |
|---|---|
| bow1 | adds to `dmg` like `brasstip` |
| bow2 | weapon range ×1.10. Close fighters too. Not abilities |
| bow4 | `HEROES[h].steady`: `steadyT` .4 → .2. The other four: every third attack ×1.30; for `saga` that is the heavy stroke |
| bow5 | sets the mark's time back to full, and a note on the mob (`ripe`): the next reaction on it does ×1.25, whoever makes it. Abilities count when they hit critically |
| bow6 | nearest standing tower within 8 u **with an element**, looked up every .5 s. Marks as the weapon cards do (3.8). If you hold one of those cards, the card decides, and this star gives +10 % weapon damage instead. The weapon glows in the element's colour |
| bow7 | counts on the first monster an attack hits. ×(1 + .04 · hits before), at most ×1.40. New target: 0. Falls with the monster. A thin ring round the target fills as it grows |
| wolf4 | as `loosen` today (`free · 1.5`), and the tower cannot be jammed for 8 s |
| wolf5 | during a dash, every monster within 1.8 u of the line: −.4 s on a, b and c, at most 4 per dash. Also charges |
| wolf6 | `aura` of today's foreman with .12, r 8, soldiers too. Counts among what stands (the cap of 2.6 in `towers.md` 7.3). Two in a team do not add up: the stronger counts |
| crown1 | `rCharge + .15` at each of the eleven levels |
| crown2 | `extra = 1` in 2.6. Spent when you like, from the first second |
| crown3 | a: `cd × .88` |
| crown4 | in the calm: the button "Take back my points" / "Ta tilbake poengene mine" by the abilities. All ranks back to the start, forms open again. Cooldowns stand. Once per calm. Command `{ t: 'unrank' }` |
| crown3 to crown6 | keep to the floor of `heroes.md` 2.2 rule 7 |
| crown5 | the cast hit nobody and did nothing for a tower or Warden: the cooldown is halved. Checked when the cast's effect ends, at most 1 s after |
| crown6 | `aMax + 1`. One at a time comes back. Adds to charges from forms |
| crown7 | `rCharge` goes to 2. A cast takes 1. The tile shows a second, thinner ring. Two Wild Hunts in a row is allowed |
| hammer1 | as `receipts` today |
| hammer4 | the hand has nine places; the ninth is empty in the hand page until the star is lit, and is skipped when it is put out |
| hammer5 | price of level 5 ×.85 for the one who awakens it. Multiplies with `oldmagic` |
| hammer6 | two awake. The second costs ×1.5 |
| hammer7 | the surcharge for towers of the same kind counts from the third as if it were the second |
| ship1, ship2 | starting gold, team, once |
| ship4 | on top of what the thief carried, dropped where it falls. Only thieves that have taken something |
| ship5 | `Hero.free0`: the first tower **you** order costs `max(0, price − 100)`; it is used up when that tower is finished. Taken down it gives back what was paid |
| ship6 | when a wave is cleared: `min(20, floor(gold · .06))`, before the bonus. Team, once |
| flame4 | r 5, slow 15 %, no burning. From step 1 on the step's own numbers count |
| flame5 | 40 damage · `w.hpMul`, like the Hearth's burning; leaves the mark of storm; the biter only. Bosses at the Hearth too |
| flame6 | at the Hearth in the calm, when it is hurt: digit **1** the next step, digit **2** mending; the plate shows both. Mending is poured like a tower: 50 coins → 10 health, +15 coins each time in the run. Team: anybody may |
| owl1 | `freeRerolls 1` |
| owl2 | `luck .5` in 3.2 and 3.4 |
| owl3 | in the draft: a small feather on each card, or the action `sell` (X, pad X) on the chosen one. One kept at a time. Command `{ t: 'keep', id }`. It takes one of the places next time, if it still fits |
| owl5 | in the draft: button "Take two" / "Ta to", action `c` (E, pad RB), once per run. After the first, the rest stay on the table for a second pick. `Hero.twice` |
| owl6 | in the draft: button "{n} coins instead" / "{n} mynter i stedet", action `b` (Q) or `ready`. The coins go to the team. Nobody else loses their cards |

### 8.4 From the workbench of today
Old ids are unknown to the new table, so their stars come back by themselves (`mendPerks`), and the one friendly sentence is shown (`world.md` `bench.tidied`). For the one who wonders where a favourite went:

| before | now | before | now |
|---|---|---|---|
| yew1, yew2 (+22 %) | bow1, bow7 | purse1, purse2 (+110) | ship1, ship2 (+75), ship5 |
| metronome | bow4 | earlybird | ship3 |
| warmup | crown1, crown7 | discount | hammer2 |
| soles, tumble, loosen | wolf1, wolf2, wolf4 | receipts, longerpins | hammer1, hammer3 |
| bowyer | bow7 | wick1, lampdeal, wick2 | flame1, flame2, flame3 |
| foreman | wolf6 | reroll, fourth, luck | owl1, owl4, owl2 |
| magnet | wolf3 | | |

Plain percent is now the small change at the start of a figure. The ends are rules.

### 8.5 The page
- **Not everything at once.** A figure with a star you can light now or soon (`from` lit and its price at most 3 above what you have free) is drawn in full. The others are faint outlines without words, and come forward when you point at them or move to them. With the first stars only the Bow, the Crown and the Ship are likely to stand there in full: that is meant.
- **Suggest** has the focus the first three times the page is opened (`seen: sky1 sky2 sky3`), so Enter is a good answer.
- A night sky that is the island sky turned to night. The square map in the middle, 45 stars, lines of the figures as thin chalk; behind each figure a faint drawn picture of the thing (bow, wolf's head, crown, hammer, ship, flame, owl), alpha .07 dark, .22 when the figure has an end lit.
- Star size by cost: r = 8 + 2.2 · cost px at 1000 px. Dark ones a ring. Can be lit: the ring breathes. Lit: white core, colour of the figure, line to the one before filled with light. Ends: eight points, gold.
- The two ends of a figure have a thin dotted line between them with a small "or" / "eller" in the middle. Lighting one while the other is lit asks nothing: the other goes out, its stars are back, the line swings over.
- Point at one: a plate beside it with name, text, cost, each or team, and for a dark one what it needs. Click or Enter lights it, again puts it out. If others hang on it: "This puts out {n} more." / "Dette slukker {n} til." and a second click.
- Top: "{n} of {m} stars to place" / "{n} av {m} stjerner å plassere". Buttons: **Suggest** / **Foreslå** (lights in the order of 8.6 as far as the stars reach, from what you have), **Put all out** / **Slukk alle** (asks once).
- Keys: arrows go to the nearest star in that direction, Enter, Esc, Tab between figures. Pad the same with stick and A. On a narrow screen one figure at a time, swipe between, a small whole map on top.
- Sound: `star_lit` one glass tone, pitch from the star's place in its figure (a pentatonic row, each figure its own octave half), so that a whole figure plays a little tune; `star_end` the chord; `star_out` the tone backwards, soft.
- Cost: one instanced draw for stars, one for lines. Nothing loads.

| key | EN | NO |
|---|---|---|
| sky.sub | Stars you have won, put where you want them. Move them whenever you like. | Stjerner du har vunnet, satt der du vil ha dem. Flytt dem når du vil. |
| sky.each | For your Warden | For vokteren din |
| sky.team | For the whole team | For hele laget |
| sky.needs | Light {name} first | Tenn {name} først |
| sky.or | or | eller |
| sky.short | {n} more stars | {n} stjerner til |
| sky.account | {n} of them on account | {n} av dem på forskudd |
| sky.full | Every star is in its place. | Hver stjerne er på plass. |

### 8.6 A good order for most people
Also what the button uses and the test profiles are cut from. Number = stars used so far.

```ts
export const SUGGEST = [
  'crown1', /* 1 */ 'ship1', /* 2 */ 'bow1', /* 3 */ 'crown2', /* 6 */ 'ship2', /* 9 */ 'owl1', /* 10 */ 'hammer1', /* 11 */
  'hammer2', /* 14 */ 'owl2', /* 17 */ 'owl4', /* 22 */ 'flame1', /* 23 */ 'flame4', /* 25 */ 'bow2', /* 27 */ 'bow4', /* 30 */
  'bow7', /* 36 */ 'crown4', /* 40 */ 'crown7', /* 46 */ 'hammer3', /* 48 */ 'hammer5', /* 50 */ 'hammer6', /* 55 */ 'wolf1', /* 56 */
  'wolf3', /* 58 */ 'wolf4', /* 60 */ 'wolf6', /* 66 */ 'flame5', /* 72 */ 'ship5', /* 77 */ 'owl5', /* 81 */ 'bow3', /* 83 */
  'bow5', /* 86 */ 'crown3', /* 88 */ 'crown5', /* 90 */ 'flame2', /* 92 */ 'flame3', /* 96 */ 'hammer4', /* 100 */ 'owl3', /* 102 */
  'ship3', /* 104 */ 'ship4', /* 106 */ 'wolf2', /* 108 */ 
];
```
At 6: `crown1 ship1 bow1 crown2`, what a newcomer should have after two islands.

---

## 9. A Warden's mastery, 1 to 20

Experience for the Warden you played in Guard the Hearth. Night Horde has its own number (`swarm.heroes[id].xp`) with its own gifts; the hero page shows both, with the picture of each game.

```ts
run = round((10 · cleared + (won ? 30 + 5 · stars : 0)) · { calm: .8, proper: 1, infestation: 1.25 }[difficulty])   // Endless: 10 · cleared, at most 400 · daily: as Proper, stars 0
need(n) = 60 + 35 · n          // from level n to n + 1, n = 1..19, 7790 in all
```

| level | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| needs | 95 | 130 | 165 | 200 | 235 | 270 | 305 | 340 | 375 | 410 | 445 | 480 | 515 | 550 | 585 | 620 | 655 | 690 | 725 |
| in all | 95 | 225 | 390 | 590 | 825 | 1095 | 1400 | 1740 | 2115 | 2525 | 2970 | 3450 | 3965 | 4515 | 5100 | 5720 | 6375 | 7065 | 7790 |

A win with two stars on a twelve-wave island gives 160, a loss after seven waves 70. Level 4 comes after about 4 runs with the same Warden, 8 after 12, 12 after 26, 20 after about 60.

| level | gives |
|---|---|
| 4, 8, 12, 16, 20 | a **talent**: one of two (of three at 12), free to change between runs. What they are: `heroes.md` 4 |
| 2, 6, 10, 14, 18, 20 | looks: frame, outfit, greeting, outfit, trail, title and gold thread. `heroes.md` 5 |
| 3, 5, 7, 9, 11, 13, 15, 17, 19 | **15 stardust** |

- The tab for talents and looks on a Warden's page is there from **that** Warden's level 4 (10.1).
- A talent level without a choice made takes none; the hero page and the result page say "A talent is waiting" / "Et talent venter".
- The Warden lent out on the Island of the day, or borrowed for one run (`heroes.md` 1.3), earns too, also if you do not have them yet. It is there when they join you.
- On the hero page: the level in a six-sided plate, a bar, and the whole ladder of twenty as a slim row where one can look ahead. Nothing hidden.

Texts: `hero.mastery` "Mastery {n}" / "Mestring {n}" · `hero.toNext` "{n} to level {m}" / "{n} til nivå {m}" · `hero.top` "Level 20. {title}." / "Nivå 20. {title}." · `hero.talent` "Choose a talent" / "Velg et talent" · `hero.change` "Change" / "Bytt".

---

## 10. What is open, and the result page

### 10.1 Pages open one after the other
`src/content/opens.ts` (new, pure), read by the title screen, the map, the lobby, the result page and nobody else:
```ts
export type Page = 'armoury' | 'hand' | 'sky' | 'feats' | 'daily' | 'weekly';
export function opens(p: Profile): Record<Page, boolean>;
export const talentsOpen = (p: Profile, h: HeroId): boolean => masteryLevel(p.heroXp[h] ?? 0) >= 4;
```
| page | opens when |
|---|---|
| Play, Night Horde, Play together, the Wardens, the Bestiary, How to play, Settings | always |
| `armoury` | `p.runs >= 1` |
| `feats` | `p.runs >= 1` |
| `hand` | nine towers or more are known (four and five learned): until then the hand is everything you have, and there is nothing to choose |
| `sky` (the Constellations) | two islands saved |
| `daily` (Island of the day) | `p.runs >= 3` |
| `weekly` (Island of the week) | all twelve islands saved |
| talents and looks of a Warden | that Warden has level 4 |

What is closed is **not shown at all**: no lock, no grey plate, no "opens when". When a page opens it is one of the plates of block 3 below, or a gift on the title screen (`world.md` 5.3), once. `runs` is today's counter of finished runs; the move (13.2) lifts it to at least 3 for everybody who has played before, so nobody loses a page they know.

### 10.2 The result page

Keeps the poster (sentence, three stars, numbers, team, advice). The column "New" becomes three blocks that run once, in order, in about 4 s. Any key or click shows all at once. Reduced motion: all at once.

**1. Stardust.** Lines come one by one (.18 s each, tick `dust_tick`), the sum counts up beside them, and ends with `dust_sum` (a handful of glass). Only lines that are not 0. Once-only things stand lower, in gold.

| kind | EN | NO |
|---|---|---|
| waves | {n} waves | {n} bølger |
| won | The island saved | Øya reddet |
| stars | Stars | Stjerner |
| chests | Chests | Kister |
| diff | Calm −25 % · Full Invasion +40 % | Rolig −25 % · Full invasjon +40 % |
| first | First time here | Første gang her |
| far | You got far | Du kom langt |
| daily | The first of the day | Dagens første |
| pages | In the bestiary: {name} | I monsterboka: {name} |
| feats | {name} | {name} |
| warden | {name}, level {n} | {name}, nivå {n} |

The `diff` line is what is left when the rounded lines above are taken from `run`, so the sum always agrees.

**2. Your Warden.** Face, name, level; the bar fills from where it was (`.9 s`, over each level with `level_up` soft); under it what the level gave, or what the next gives: "Level {n}: a talent" / "Nivå {n}: et talent".

**3. What now.** **One** plate, large, a button to its page: the first that applies of
1. a new Warden ("{name} joins you" / "{name} blir med deg")
2. a page that has just opened (10.1), with its own line: armoury "Your first stardust. Learn a tower." / "Ditt første stjernestøv. Lær deg et tårn." · hand "You know more towers than you can carry." / "Du kan flere tårn enn du kan ta med." · sky "Stars to place. They do more than shine." / "Stjerner å plassere. De gjør mer enn å skinne." · daily "There is a new island every day." / "Det er en ny øy hver dag." · weekly "Two rules at once, every week." / "To regler på én gang, hver uke."
3. a tower can be learned for what you have: the pinned goal, otherwise the cheapest ("{name} can be learned" / "{name} kan læres")
4. "{n} stars to place" / "{n} stjerner å plassere"
5. a talent is waiting
6. a step can be paid: "{name} can be awakened" / "{name} kan vekkes" for the first step, otherwise "{name}: {step}"
7. the goal with its bar: "{name}: {n} to go" / "{name}: {n} igjen"

The rest that applies lies folded under **More** / **Mer**, closed, with its number. The next island and Endless are buttons of the page itself (`world.md` 5.13), not plates.

**After the very first run** the page shows only the sentence, the stars, block 1 with its sum, and this one plate. Block 2, the numbers, the team table and More come from the second run on.

Feats, pages and unlocks are all in block 1 or 3. **Nothing is cut off silently**: more than nine lines in block 1, and the rest become one: "and {n} more" / "og {n} til", which opens on click.

A lost run shows exactly the same blocks. That is the point of it.

In a team everybody sees their own. Beside each in the team list: the Warden's level.

`RunGains` becomes: today's fields, plus `dust: { kind: DustKind; n: number; id?: string; level?: number }[]`, `dustSum: number`, `xp: { hero: HeroId; before: number; after: number }`, `talents: number` (levels reached that offer one). `heroes` and `towers` stay (`towers` only from the migration). The silent banking of Endless (`game.ts:215`) uses the same function and shows a note "{n} stardust" / "{n} stjernestøv" in the corner.

---

## 11. Feats / Bragder

47. Ids of the 31 stay. Who has one keeps it, also when it has become harder. Stardust once, when it is earned (or at the move, section 13). Secret ones are marked. *Test* only where it is new.

| id | EN | NO | text EN | text NO | stardust | test |
|---|---|---|---|---|---|---|
| `firstlight` | **Still Burning** | **Den brenner ennå** | Save your first island. | Redd den første øya. | 30 | as today |
| `untouched` | **Not a Scratch** | **Ikke en ripe** | Win with the Hearth untouched on Proper. | Vinn med urørt Stjerneild på Ordentlig. | 40 | as today |
| `closecall` secret | **Down to the Embers** | **Nede i glørne** | Win with 5 health or less left in the Hearth. | Vinn med 5 eller mindre igjen av helsa til Stjerneilden. | 30 | as today |
| `shelf1` | **Four Lights** | **Fire lys** | Save four islands. | Redd fire øyer. | 30 | as today |
| `shelf2` | **Eight Lights** | **Åtte lys** | Save eight islands. | Redd åtte øyer. | 50 | as today |
| `shelf3` | **The Whole Sky** | **Hele himmelen** | Save all twelve islands. | Redd alle tolv øyene. | 100 | as today |
| `exterminator` | **They Brought Friends** | **De tok med venner** | Win on Full Invasion. | Vinn på Full invasjon. | 50 | as today |
| `stars50` | **Stargazer** | **Stjernekikker** | Collect 50 stars. | Samle 50 stjerner. | 50 | as today |
| `stars108` | **Every Last One** | **Hver eneste en** | Collect all 108 stars. | Samle alle de 108 stjernene. | 100 | as today |
| `fourfigures` | **Ten Wardens** | **Ti voktere** | Win with each of the ten Wardens. | Vinn med hver av de ti vokterne. | 80 | `heroWins` > 0 for all `HERO_IDS`; who has it, keeps it |
| `pin5` | **The First Pages** | **De første sidene** | Write five monsters into the bestiary. | Skriv inn fem monstre i monsterboka. | 30 | as today |
| `pinall` | **The Whole Book** | **Hele boka** | Write every monster into the bestiary. | Skriv inn alle monstrene i monsterboka. | 100 | `pinned === ENEMY_IDS.length` (26); who has it, keeps it |
| `kills5000` | **Quiet Down There** | **Stille der nede** | Fell 5000 monsters. | Fell 5000 monstre. | 50 | as today |
| `nobow` | **Let Them Work** | **La dem jobbe** | Win with the towers doing nine tenths of the damage. | Vinn der tårnene gjør ni tideler av skaden. | 40 | as today |
| `bowonly` | **Hands On** | **Egen innsats** | Win with the Wardens doing more damage than the towers. | Vinn der vokterne gjør mer skade enn tårnene. | 40 | as today |
| `minimalist` | **Less Is More** | **Mindre er mer** | Win on Proper with six towers or fewer standing. | Vinn på Ordentlig med seks tårn eller færre stående. | 40 | as today |
| `oneofeach` | **The Whole Hand** | **Hele hånda** | Win with eight different kinds of tower standing. | Vinn med åtte ulike tårntyper stående. | 30 | as today |
| `impatient` | **Come On Then** | **Kom igjen, da** | Call eight waves early in one run. | Kall inn åtte bølger før tida i samme runde. | 30 | as today |
| `hoarder` | **Dragon at Heart** | **Drage innerst inne** | Win with 500 coins unspent. | Vinn med 500 ubrukte mynter. | 30 | as today |
| `sturdy` | **Safe Hands** | **Trygge hender** | Win on Proper without a thief getting away with a single coin. | Vinn på Ordentlig uten at en tyv slipper unna med én eneste mynt. | 40 | as today |
| `toymaker` | **What Does This Do** | **Hva gjør denne** | Use an island's wonder ten times in one run. | Bruk underverket på en øy ti ganger i samme runde. | 30 | as today (`mechs`) |
| `endless20` | **Sleepless** | **Søvnløs** | Reach wave 20 in Endless. | Nå bølge 20 i Endeløs. | 40 | as today |
| `endless35` | **The Long Watch** | **Den lange vakta** | Reach wave 35 in Endless. | Nå bølge 35 i Endeløs. | 80 | as today |
| `company` | **Good Company** | **Godt selskap** | Win together with friends. | Vinn sammen med venner. | 30 | as today |
| `firstaid` | **On the Spot** | **På flekken** | Free thirty jammed towers. | Løsne tretti tårn som har satt seg fast. | 30 | as today |
| `greatlens` | **Lighthouse** | **Fyrtårn** | Win with all three steps on the Hearth. | Vinn med alle tre trinnene på Stjerneilden. | 40 | as today |
| `evolved` | **New Tricks** | **Nye triks** | Win with a form chosen for all four abilities. | Vinn med en form valgt for alle fire evnene. | 50 | `won && aF bF cF rF all > 0`; who has it, keeps it |
| `partners` | **Well Mixed** | **Godt blandet** | Set off 150 reactions in one run. | Sett i gang 150 reaksjoner i samme runde. | 40 | `r.reactions >= 150`; who has it, keeps it |
| `oil100` | **Every Drop** | **Hver dråpe** | Mend the Hearth by a hundred with drops of light you fetched. | Leg Stjerneilden med hundre i alt, med lysdråper du har hentet. | 30 | as today |
| `secondwind` secret | **Not Today** | **Ikke i dag** | Win after the Hearth has blazed up again. | Vinn etter at Stjerneilden har blusset opp igjen. | 40 | as today |
| `daily7` | **A Regular** | **Stamgjest** | Play the Island of the day on seven different days. | Spill Dagens øy på sju ulike dager. | 40 | as today |
| `awake` n | **Good Morning** | **God morgen** | Awaken a tower. | Vekk et tårn. | 30 | `r.woken.length > 0` |
| `awake10` n | **Everybody Up** | **Alle mann opp** | Awaken ten different kinds of tower. | Vekk ti ulike tårntyper. | 80 | `p.woken.length >= 10` |
| `sixways` n | **All Six** | **Alle seks** | Set off all six reactions in one run. | Sett i gang alle seks reaksjonene i samme runde. | 40 | `r.reactKinds === 63` |
| `grounded` n | **No Flying Here** | **Flyging forbudt** | Fell 500 flying monsters. | Fell 500 flygende monstre. | 50 | sum of `kills[e]` with `alt > 0` ≥ 500 |
| `dragondown` n | **Out of Breath** | **Tom for pust** | Beat the Ash Dragon. | Slå Askedragen. | 50 | `r.won && byType.dragon > 0` |
| `tooclose` n | **Their Own Powder** | **Sitt eget krutt** | Fell ten monsters in one run with the kegs of powder goblins. | Fell ti monstre i samme runde med kaggene til kruttgoblinene. | 30 | `r.kegs >= 10` |
| `hero10` n | **An Old Hand** | **Gammel i gamet** | Reach level 10 with a Warden. | Nå nivå 10 med en vokter. | 40 | `masteryLevel >= 10` for one |
| `hero20` n | **Songs Will Be Sung** | **Det skal synges om dette** | Reach level 20 with a Warden. | Nå nivå 20 med en vokter. | 100 | `masteryLevel >= 20` for one |
| `learn12` n | **Good With Stone** | **God med stein** | Learn twelve towers. | Lær deg tolv tårn. | 40 | `p.learned.length >= 12` |
| `learn24` n | **Master Builder** | **Byggmester** | Learn all twenty-four towers. | Lær deg alle de tjuefire tårnene. | 100 | `p.learned.length >= 24` |
| `master1` n | **A Masterwork** | **Et mesterverk** | Take one tower all five steps. | Ta ett tårn gjennom alle fem trinnene. | 50 | one `mastery >= 5` |
| `figure1` n | **The Last Star in the Figure** | **Siste stjerne i bildet** | Light a constellation all the way to its end. | Tenn et stjernebilde helt til enden. | 40 | owns one of the 14 ends |
| `spotless6` n | **Spotless** | **Plettfri** | Win with the Hearth untouched on six islands on Proper. | Vinn med urørt Stjerneild på seks øyer på Ordentlig. | 60 | six with `stars.proper === 3` or `stars.infestation === 3` |
| `invasion6` n | **Bad Neighbourhood** | **Dårlig nabolag** | Win on six islands on Full Invasion. | Vinn på seks øyer på Full invasjon. | 80 | six with `stars.infestation > 0` |
| `aroundfire` n | **Four Round the Fire** | **Fire rundt ilden** | Win as a team of four. | Vinn som et lag på fire. | 40 | `r.won && r.players === 4` |
| `forgot` n secret | **Forgot Something** | **Glemte noe** | Win with your first ability alone, and no points in the others. | Vinn med bare den første evnen, uten poeng i de andre. | 40 | `r.won`, `bR cR rR` all 0 |

Sum 2310; the 31 old ones 1440.

`RunSummary` needs: `woken: TowerId[]` (kinds I awakened), `reactions: number`, `reactKinds: number` (six bits, in the order steam blast wildfire shatter iceroots seeds), `kegs: number`, `ranks: [a, b, c, r]`, `forms: [a, b, c, r]`, `since: number`, `chests: number`, `towersBy: { type: TowerId; kills: number }[]`. `GameState.stats` gets `reactions`, `reactKinds`, `kegs`, `chests`; `Hero.woke: string` (ids with commas) or the flag on the tower with `by`. Profile: `woken: TowerId[]`.

---

## 12. Difficulties, rules of the day

### 12.1 Difficulties
Numbers unchanged here (`monsters.md` 9 and the tuning in `contracts.md` F own them).

| id | EN | NO | text EN | text NO |
|---|---|---|---|---|
| calm | Calm | Rolig | They come a few at a time and seem a little unsure. | De kommer noen få om gangen og virker litt usikre. |
| proper | Proper | Ordentlig | The way it is meant to be. Bring a plan. | Slik det er ment å være. Ta med en plan. |
| infestation | Full Invasion | Full invasjon | They have told everyone they know. Bring friends, or a very good plan. | De har sagt det til alle de kjenner. Ta med venner, eller en svært god plan. |

Shown with each: "Stardust ×{n}" / "Stjernestøv ×{n}" (0.75, 1, 1.4; Norwegian decimal comma). Locked Full Invasion: "Win here on Proper first." / "Vinn her på Ordentlig først."

### 12.2 Rules of the day
Sixteen with their ids and numbers, two new at the end of `LIST`. *Mood* as today. `dailySpecimen` picks from the list, so the rules of past dates change; nobody can see past dates, and the scores are kept by date.

| id | EN | NO | text EN | text NO | numbers |
|---|---|---|---|---|---|
| haste | Late for Supper | Sent ute til kvelds | Monsters are a third faster and a fifth weaker. | Monstrene er en tredel raskere og en femdel svakere. | as today |
| thickshell | Stolen Armour | Stjålne rustninger | Every monster has a little extra armour. Coins are worth more. | Alle monstre har litt ekstra panser. Myntene er mer verdt. | as today |
| longnight | The Long Night | Den lange natta | It is already dark. {lens} gives little, but monsters pay better. | Det er allerede mørkt. {lens} gir lite, men monstrene betaler bedre. | as today |
| cheapbrass | Masons in a Good Mood | Murere i godt humør | Towers cost a fifth less. Nobody wants them back. | Tårn koster en femdel mindre. Ingen vil ha dem tilbake. | as today |
| openwindow | Good Flying Weather | Flyvær | Every wave has something in the air. | Hver bølge har noe i lufta. | as today; flyers from the island's roster, `bats` if it has none |
| lightfingers | Thieves' Night | Tyvenatt | Every wave brings thieves. Coins are worth more, for as long as you have them. | Hver bølge har med seg tyver. Myntene er mer verdt, så lenge du har dem. | as today |
| thinglass | Thin Flame | Tynn flamme | The Hearth has half its health. Coins are worth more. | Stjerneilden har halv helse. Myntene er mer verdt. | as today |
| magnifier | Giants | Kjemper | Half as many monsters, all of them far too large. | Halvparten så mange monstre, og alle er altfor store. | as today |
| fullhouse | The Whole Family | Hele slekta | Far more monsters, each of them rather frail. | Langt flere monstre, alle nokså skrøpelige. | as today |
| generous | Generous Stars | Rause stjerner | A blessing after every wave. | En velsignelse etter hver bølge. | `draftEvery: 1` |
| inflation | Short of Stone | Lite stein | Every tower makes the next one dearer. Coins are worth a good deal more. | Hvert tårn gjør det neste dyrere. Myntene er mye mer verdt. | as today |
| waxedfloor | Light Air | Lett luft | Everybody moves faster. You most of all. | Alle beveger seg raskere. Du mest av alle. | as today |
| dampstrings | Heavy Arms | Tunge armer | Wardens are a third weaker, towers a fifth stronger. | Vokterne er en tredel svakere, tårnene en femdel sterkere. | as today |
| solo | The Wardens' Day | Vokternes dag | Wardens are half again as strong, towers a quarter weaker. | Vokterne er halvannen gang så sterke, tårnene en firedel svakere. | as today |
| fineyear | Year of Crowns | Kroneår | Crowned monsters everywhere. Somebody has been generous with the gold. | Kronede monstre overalt. Noen har vært rause med gullet. | as today |
| nobreaks | No Time for Tea | Ikke tid til te | Half as long between waves. | Halvparten så lang tid mellom bølgene. | as today |
| chargedair `n` | Charged Air | Ladet luft | Reactions hit twice as hard, and marks last twice as long. | Reaksjoner slår dobbelt så hardt, og merker varer dobbelt så lenge. | mood 0, `react: 2, markT: 2` |
| quickwits `n` | Well Rested | Uthvilt | Your quick abilities are ready in half the time. Monsters have slept well too, and have more health. | De raske evnene dine er klare på halve tida. Monstrene har også sovet godt, og har mer helse. | mood 0, `cd: .5, hp: 1.18`, a b c only |

New fields in `MutatorMods`, all ×, default 1: `react`, `markT`, `cd`.

Island of the day: the Warden of the day is lent to all (`heroes.md` 1.3). Hand of the day: `dailyHand(day)` in `towers.md` 3.5. Everybody's `craft` there is exactly `1` for all eight, whatever they own: an awakening is possible for a beginner too, no ways and no signatures for anybody, and the scores can be compared.

### 12.3 Island of the week / Ukas øy
The one new thing behind the tenth hour. Opens with the twelfth island. `weekSpecimen(week, levels)` beside `dailySpecimen` in `content/mutators.ts`, `week` = ISO week, `2027-W01`, changes Monday 00:00 UTC like the day does at midnight.
- One of the twelve islands, never the same two weeks in a row, on the numbers of **Full Invasion**, and **two** rules of 12.2 at once, drawn from `hash('week:' + week)`. Pairs that are never drawn: `dampstrings`+`solo`, `haste`+`waxedfloor`, `cheapbrass`+`inflation`, `magnifier`+`fullhouse`, `magnifier`+`fineyear`, `thinglass`+`nobreaks`.
- Your **own** Warden, hand, steps and stars: this is where all of it is for something. That is also why the day's island is not like this.
- `RunSetup.mode 'daily'`, `date` = the week key. The best score lies in `profile.daily[week]`; `daily7` counts only keys without `W`.
- Stardust: 5.3.

| key | EN | NO |
|---|---|---|
| week.title | Island of the week | Ukas øy |
| week.sub | Two rules at once, and everybody they know. Bring what you have. | To regler på én gang, og alle de kjenner. Ta med det du har. |
| week.done | Saved this week. Your best: {n} | Reddet denne uka. Din beste: {n} |
| week.left | New island in {n} days | Ny øy om {n} dager |

---

## 13. What is saved, and how old saves come over

### 13.1 Format
Key, version and export word stay: `vitrine.save.v1`, `v: 1`, `VITRINE1.…`. New fields only.

```ts
export interface Profile {                                  // today's fields stay, except where noted
  perks: string[];                                          // now the lit stars, in the order they were lit. Name kept: it is on the wire
  /** 4 = has been through the move to round four. Only `migrateProfile` writes it */ gen: number;
  dust: number; /** ever earned */ dustAll: number;
  learned: TowerId[];                                       // without the four everybody has
  mastery: Partial<Record<TowerId, number>>;                // 0..5, watch is never below 1
  ways: Partial<Record<TowerId, 1 | 2>>;                    // steps 2 to 4; missing = 1
  tasted: TowerId[];                                        // the free first awakening has been used (6.2)
  borrowed: HeroId[];                                       // has been along for its one free run (heroes.md 1.3)
  heroXp: Partial<Record<HeroId, number>>;
  talents: Partial<Record<HeroId, string[]>>;
  outfit: Partial<Record<HeroId, number>>;
  bought: HeroId[];
  woken: TowerId[]; felled: Partial<Record<TowerId, number>>;
  hands: TowerId[];                                         // the hand last used, 8 or 9 (towers.md may want more than one)
  goal: string;                                             // '' | 't:<tower>' | 'm:<tower>' | 'h:embla'
  lastForm: Partial<Record<HeroId, number[]>>;              // [a, b, c, r] 0..2: the form last taken, shown with a small mark on its plate
}
```
`Settings`: `autoPoints: boolean` (false). The other new ones are `controls.md` 15.

`emptyProfile()`: `gen: 0`, numbers 0, lists and maps empty. A fresh start goes through `migrate(null)` like everything else and comes out with `gen: 4` and nothing moved.

**Cleaning in `migrate()`**, in the style of the lines there: `dust`, `dustAll`, `heroXp`, `felled` whole numbers 0 to 10⁷, `dustAll ≥ dust`; `learned`, `woken`, `hands`, `bought`, `tasted`, `borrowed` only known ids, no doubles; `mastery` 0 to 5; `ways` 1 or 2; `outfit` 0 to 2; `talents` only ids that exist for that Warden and that the level allows, one per level; `perks` through `mendPerks`; `goal` must match a known id, else ''.

`mendPerks` and `canBuyPerk` get the new table: `requires` = `from`, `not` = the other end. Nothing else changes in them.

### 13.2 The move, once
The steps in `migrate(raw)` (`src/ui/store.ts`), in this order, because the merge would otherwise fill in what it is meant to find missing:
1. `const was = { gen: raw?.profile?.gen ?? 0, bindsV: raw?.settings?.bindsV ?? 0 }`, read from the **raw** object.
2. The ordinary merge with `defaultSave()` as the base (`gen: 0`, `bindsV: 0` there) and the cleaning of 13.1.
3. `mendSettings(settings, was.bindsV)` (`controls.md` 15).
4. `const { profile, notes, moved } = migrateProfile(profile, was.gen)`: with `was.gen >= 4` it changes nothing. Otherwise the table below, and `gen = 4`. `moved` = there was something to move. `notes` = what the card below says.
5. `moved` and the key `vitrine.save.v1.r3` empty: the raw text is written there.

What `migrateProfile` does to an old save:

| from | to | rule |
|---|---|---|
| `runs` | `max(3, runs)` | every page that was there before stays open (10.1) |
| `levels`, `kills`, `wins`, `time`, `coins`, `built`, `wavesCleared`, `earlyCalls`, `freed`, `oil`, `daily`, `heroWins` | the same | untouched |
| `achievements` | the same | untouched, and each pays its stardust (11) |
| `levels[*].stars` | stardust | for each island the hardest difficulty with a star: 30, 90 or 180 (the easier ones are in it) |
| `levels[*].far` | nothing | the star on account is still there |
| `kills` | stardust | 10 for each of the nineteen old kinds that is full (`isPinned`) |
| saved islands `n` (+1 on account) | `learned` | free: n ≥ 1 `toybox`, 2 `lavender`, 3 `moneybox`, 4 `lens`, 5 `leyden`, 6 `musicbox`. (`globe` has everybody) |
| `heroWins[h]` | `heroXp[h]` | `min(1400, 140 · wins)`: level 8 at most. Levels 3, 5 and 7 reached this way pay their 15 |
| stars | heroes | whoever was open under the old thresholds (Tinn 4, Flint 10, Naal 18 stars) goes into `bought` and stays. Tora, Ylva and Ravn may be open at once (`heroes.md` 1.3) |
| `perks` | empty | all stars free. `seen` gets `TIDIED` |
| Endless, records, `swarm` | the same | untouched |
| `gen` | 4 | |
| `goal`, `hands` | the cheapest open tower; `watch thimble pins globe` and what was learned, up to 8 | |

`dust = dustAll =` the sum. Rescue: the raw text from before the move is written once to `vitrine.save.v1.r3`. It is never read by the game; the export button on the settings page offers it as "Save from before the islands rose" / "Lagring fra før øyene steg".

**A tab with the old version that is still open.** Every time the new version saves, it writes the same text under `vitrine.save.v1.r4` too. If a save **without** `gen: 4` is read while that key holds one **with** it, an old tab has written over us. Then nothing is moved again: the profile and the settings are taken from the r4 key, and what the old tab has won is added with `mergeMax(ours, theirs)`: numbers the larger one, lists both together, maps key by key, everything else ours; `swarm` the same way. First wins and feats that are new after it are paid like in the table above. Tested with an r4 save and an old save that has one island more.

An imported old export goes the way of the table, not of the r4 key.

**First time in the menus after the move**, one card, not three: title "The islands have risen" / "Øyene har steget". Text: "Everything you have won is still yours. Your {s} stars are free to place again, and what you did before has become {d} stardust for the Armoury." / "Alt du har vunnet, er fortsatt ditt. De {s} stjernene dine kan plasseres på nytt, og det du har gjort før, er blitt til {d} stjernestøv i Våpenkammeret." Buttons: **The Constellations / Stjernebildene**, **The Armoury / Våpenkammeret**, **Later / Senere**. With 0 stars and 0 dust it is not shown. `bench.tidied` is then not shown as well. New Wardens come after it, one at a time.

### 13.3 Three examples
They lie as whole saves in `tests/golden/saves/fresh.json`, `middling.json`, `full.json` (F2 writes them from the lines here), and the tests read those.

**Fresh.** Nothing stored: `emptyProfile()`. Four towers, three Wardens, 0 stardust, no card.

**Middling.** Saved cove to temple on Proper (two stars each, 12 stars), nothing on Calm or Full Invasion, oasis lost in wave 9 of 12 (`far` .667). Perks `yew1 purse1 soles receipts` (9 stars). Wins: Linnea 9, Saga 4, Tinn 1. Seven monsters full. Feats: firstlight untouched shelf1 nobow oneofeach impatient pin5 greatlens evolved firstaid company.

| | |
|---|---|
| first wins | 6 × 90 = 540 |
| feats | 30 + 40 + 30 + 40 + 30 + 30 + 30 + 40 + 50 + 30 + 30 = 380 |
| pages | 7 × 10 = 70 |
| Wardens | Linnea 1260 = level 7 (45), Saga 560 = level 4 (15), Tinn 140 = level 2 |
| **stardust** | **1 050** |
| towers | watch thimble pins globe + toybox lavender moneybox lens leyden musicbox (6 islands and one on account): all ten of before |
| open to learn | all four tiers |
| stars | 12 + 1 on account = 13, all free (9 came back) |
| Wardens | Tinn and Flint as before, and Tora (4 stars) |
| what it buys | three new towers (say 120, 160 and 200), Embla (350), and the awakening of four favourites |

**Full.** 108 stars, all 31 feats, nineteen full pages, wins Linnea 40, Saga 25, Rune 22, Tinn 20, Flint 18, Naal 30.

| | |
|---|---|
| first wins | 12 × 180 = 2 160 |
| feats | 1 440 |
| pages | 190 |
| Wardens | six at 1400 = level 8, 45 each = 270 |
| **stardust** | **4 060** |
| towers | the ten of before |
| stars | 108, all free: every figure to one of its ends |
| Wardens | the six, and Tora; Ylva if 100 flyers have been felled; Ravn if one island is untouched on Proper. Embla for 350 |
| what it buys | all fourteen new towers (2 160), Embla (350), and 1 550 over for steps: every tower awakened, with some over |

Nobody is poorer: every tower, Warden, star, record and feat is there, and the new things are within reach the same evening without everything being open at once.

---

## 14. On the line
| where | new | size |
|---|---|---|
| `GameState` | `xp` (whole), `level` 1–12, `xpLost` (host and checkpoint only) | 3 bytes, group 2 |
| `Hero` | ranks, forms, points: `controls.md`. Here: `since` 0–255, `ready` 0–3 (readymade), `free0` bool (true until ship5 has been used), `twice` bool (owl5 used), `kept` string (owl3), `woke` string, `craft` string (24 signs), `buy` bits (what the stars say about prices) | `contracts.md` A1.3 and A4; change rarely |
| `Hero.rCharge` | 0–2 instead of 0–1 (crown7) | same width, half the steps |
| `Tower` | `by` −1–3, `craft` 0–5, 12–14 (4 bits) | 1 byte, at birth |
| `Draft` | `more: number[]`, `chest: boolean` | |
| `Command` | `{ t: 'unrank' }`, `{ t: 'keep', id }`, `{ t: 'twice' }`, `{ t: 'pass' }` (`rank` is `controls.md`'s) | whitelist in `cleanCommand` |
| `SimEvent` | `{ e: 'levelup', level }`, `{ e: 'boon', why }` (2.5), `{ e: 'rank', by, slot, rank, form }`, `{ e: 'chest', x, z }`, `{ e: 'chestopen', x, z }`, `{ e: 'lampmend', by }` (flame6) | |
| player card, `PlayerSetup`, `LobbyProfile` | `perks` (the lit stars), `craft: string` (24), `talents: string[]`, `outfit`, `hand: TowerId[]`, `mastery: number` (level of the Warden, for the seat) | cleaned in `net/names.ts` |
| `ZoneKind` `mist starfall` · `ProjectileKind` `thorn starling` · `BurstKind` `star` | | |
| `PROTOCOL` | 4 → 5 (once, for all of round four) | |

- `cleanProfile`: `perks` must also be **known** ids and must fit the stars on the card: `mendPerks(perks, stars)`. (Today only the pattern is checked.)
- The card is sent at joining, when Warden, hand or stars change, **and when a room goes back to the lobby or starts again after a run**: today `Game.again()` plays on with the old one. One helper `playerCard(store)`; the host asks for it with `{ m: 'card?' }` when a new run begins and waits at most 1 s.
- New words go at the **end** of `WORDS`: all card, star, feat, tower, hero and ability ids that travel. About 190 of the 309 free places.
- `Checkpoint.more` is unchanged: `rng rounds drafts`. The purse `per` is reckoned at wave start; `bonus` is always used up before a calm.

---

## 15. Strength, and what to turn

### 15.1 One run, good bot, Proper, alone, at the last wave
In worth, 0 = today's Warden and towers without a workbench.

| | today | round four, fresh | round four, full |
|---|---|---|---|
| blessings (and forms) | 3 × 4.5 + 2 forms × 7 = 27 | 6.5 × 5.5 = 36 | 7 × 6.5 = 45 |
| abilities, four instead of two, with ranks | 0 | +12 | +15 |
| level instead of wave | 0 | 0 | 0 |
| awakening | | +5 | +6 |
| reactions, weak and tough | | +6 | +9 |
| Constellations (was: workbench) | 0 to 45 | 0 | about 68 |
| Armoury | | 0 | 10 |
| talents | | 0 | 8 |
| | 27 (to 72) | 59 | 161 |

So the fresh one is about 30 above today's fresh, which is what the islands must be made harder by (`tune` in `monsters.md` 9, fitted in `contracts.md` F): fit `tune` with the **fresh** profile on islands 1 to 3, with **mid** on 4 to 8, with **mid and full** on 9 to 12. Worth does not add up in a straight line at the top: today's 45 of workbench gave 6 points of win rate.

### 15.2 Test profiles
```ts
// tools/balance.mjs --save fresh|mid|full
fresh: { perks: [], learned: [], craft: CRAFT0, talents: none }
mid:   { perks: SUGGEST.slice(0, 19),                // 50 stars, about 22 hours
         learned: falcon toybox lavender brazier moneybox wind lens leyden, craft: 4 for watch brazier leyden lens, 2 for the rest, talents: levels 4 and 8 }
full:  { perks: SUGGEST, learned: all, craft: 5 for all, talents: all five }
```
Hand in each: what `towers.md` suggests for the island.

### 15.3 What must come out
| | |
|---|---|
| good bot, full − fresh, average of 12 islands | +10 to +15 points. If more: lower the seven pairs of ends by a fifth first, then `ship2`, then the ways of the towers (steps 2 and 5) |
| fresh, good bot, cove mill stave on Proper | ≥ 60 % |
| full, good bot, forge to workshop on Proper | ≤ 85 % |
| no single blessing in winning runs more than 1.6 times as often as in losing ones, 400 runs | else its number −15 % |
| each blessing chosen | none under 20 % of the times it is offered to a bot with `worth` blind (random) and win-rate neutral within ±4 points |
| levels | exactly 2.4 in 40 seeds, 1 to 4 players, Calm and Full Invasion |
| stardust per hour, good bot | 150 to 220 for a won run in a row |

### 15.4 Knobs, in this order
Levels too slow or fast: `XP_FULL` (only that). Too strong late: `heroGrowth` .055 → .05. Drafts too many: `draftEvery` stays, the chest's `g` down. Saving too slow: `DUST.v0`. Never touch the limits 3, 5, 8: texts and hints lean on them.

---

## 16. Order of work and tests
1. `content/growth.ts` and the level in the simulation with ranks fixed at 2: bench equal to today within 3 points.
2. Points, limits, `suggest`, bot. 3. `draftAfter`, chest, cards renamed and dropped (no new ones yet). 4. New cards, kind by kind; reactions last. 5. Profile fields, the move, stardust, result page. 6. Armoury. 7. Constellations. 8. Mastery and talents. 9. Feats, rules of the day, texts.

Each of 3 to 8 can be finished and shipped alone; until 7 is there the old workbench stays open, and until 6 is there all learned towers follow the old rule.

Tests (`tests/growth.test.ts`, `tests/save-r4.test.ts`, beside today's):
- `purse` sums to 1700 at 60 % of wave W − 1 for W 10, 11, 12, 14, within 3. The table in 2.4 as a snapshot.
- A run where every monster is felled and one where every thief gets away end at the same level after each calm.
- `ORDER`: twelve letters, no limit broken, each slot 1 to 4. `suggest` never returns a slot `mayRank` refuses, for 500 random Wardens.
- Host gone in the calm after wave 5: level, xp, ranks, forms, points, blessings the same on the new host.
- 64 cards: EN and NO, every `{x}` filled, no dash longer than a hyphen, no exclamation mark, no word from `world.md` 1.2, each offered at least once in 300 runs, `charmFits` never lets a dead one through (each card changes `heroMods`, `teamMods` or a listed rule).
- 45 stars: sum with one end each = 108; each has a way to the Pole Star; no two within .085; `mendPerks` of any random list costs no more than the stars there are.
- Prices: the sums in 6.3 (7000, and 10 230 for everything). No step cheaper than nothing, no tower without five. `craftOf` for 500 random profiles passes `/^[0-5cdew]{24}$/`, and `w` only from the second island on.
- `opens`: a table of eight profiles from nothing to everything; never closes again what was open.
- First draft: for each of the five Wardens without an element and each of the 24 towers standing alone with an element: a weapon mark that reacts with it is on the table, never its own.
- The week: 200 weeks, never a forbidden pair, never the same island twice running.
- The move: the three saves of 13.3, **through `migrate()`** and not only through `migrateProfile`, give 0, 1 050 and 4 060. Twice in a row gives the same as once. An r4 save plus an old tab's save: nothing bought is lost, the new island is there, paid once. `swarm` is byte for byte the same. 200 damaged saves come through without an exception, and no number is NaN.
- `applyRun` pays a first win once, a feat once, a page once; the sum of `dust` lines = `dustSum` = the change in `profile.dust`.
- All islands of the day for 400 dates: eight kinds, at least two that reach the air.

## 17. Said to the others
- `controls.md`: agreed as written. The sentence by the plates when a limit is in the way is in 2.7. `unspent` swell at each calm is in 2.7. The cards in Guard take the same extra actions as in the Horde: `r` draw again, `sell` keep (owl3), `c` take two (owl5), `b` or `ready` coins instead (owl6). Each only when the star is lit, each also a button.
- `heroes.md`: assumptions in its section 0 hold as they stand, including 4 ranks. Its section 7 is overruled where it differs: `restless steadyhand fulldraw` go by `HeroDef.steady`, `bigbuttons` to the five who shoot and Ravn, `masterkey` and `echo` use the slots in 3.8 here. Its extra shots for `splitquill` stand. The optional new ones are `longway appetite packhunt frombehind`. Needs from there: `HeroDef.echo` (list in 3.8), `HeroDef.element`. `dash12b` and `wolf5` work together.
- `monsters.md`: `xp` weight table in 2.1; bosses 12 each; sapper's keg kills must be told apart (`HitSrc 'keg'`).
- `towers.md`: two ways per tower, `Tower.kills`, `Tower.by`, what the great moment is; the hand; the hand of the day is `towers.md` 3.5.
- Elements: `mark(m, el, by)`, time of a mark, pause, names of the six in the order of 11; hooks for the seven reaction cards, `bow5`, `chargedair`.
- `world.md`, `monsters.md`: feats (11), rules of the day (12.2) and difficulties (12.1) here replace the names and texts tried there. `pinall` needs all 26 for those who do not have it yet. The twin star fits.
- `monsters.md` 9 and `contracts.md` F: `tune` is fitted after level, draft and chest are in, with the profiles of 15.2. Purses need the plan of a wave before it starts, which is there today (`compose`).
