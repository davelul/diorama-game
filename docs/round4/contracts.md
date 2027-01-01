# CONTRACTS: how the seven designs become one program

For the engineers. Read this file first, then `docs/ROUND4.md`, then the design file(s) your package names. Nobody needs to ask anybody: what is not here stands in a design file, and what stands in two places is settled here.

## 0. How to read this

| question | who answers |
|---|---|
| numbers, names, player texts, behaviour, looks | the seven design files |
| names of types, fields, functions, files; who owns a file; order of work | **this file**. Where a design file says another file name or signature, this one wins |
| a number on a hero's card against the shape table in `controls.md` 7.2 | `heroes.md` |
| the Night Horde | `horde.md` over `controls.md` 16, `heroes.md` 8, `monsters.md` 10 and `world.md` 4.15 |
| blessings, feats, rules of the day, difficulties | `growth.md` over all others |

Words in code: the old ids stay (`lamp`, `pest`, `charm`, `perk`, `wave`), because the wire, the saves and the tests know them. Only what the player reads is new. New code uses: hero, ability, form, mark, reaction, hand, awakening (`wake`), island.

Three rules for everybody:
1. **Only your own files.** Part D has the list. A change you need in somebody else's file goes into your final report under `needs:` (file, exact line, why); the lead puts them in at the next join (D3). Until then work round it inside your own file.
2. **One thing, one file.** Tower, Warden, island and group of pictures each have their own, and a registry finds them. No new `switch` over ids, no new chain of `if (id === …)`.
3. **The host simulates, guests draw.** Nothing in `src/sim` may read the clock, `Math.random`, the DOM or three.js. Random numbers in a run come from `w.rng`, in the order of the tick. Anything a guest must see is in `GameState` or is a `SimEvent`.

Commands that must be green before you hand in: `npm run typecheck`, `npx vitest run <your tests>`, and once at the end `npm test`.

---

# A. Types

Everything in A is put in by the foundation (C) in one go, so that the wire changes once. **who writes → who reads** stands behind each field.

## A1. `src/sim/types.ts`

### A1.1 Names
```ts
export type HeroId = 'linnea' | 'saga' | 'rune' | 'tinn' | 'flint' | 'naal' | 'tora' | 'embla' | 'ylva' | 'ravn';
export type TowerId = 'watch' | 'thimble' | 'globe' | 'lens' | 'leyden' | 'lavender' | 'toybox' | 'musicbox' | 'moneybox' | 'pins'
  | 'falcon' | 'roost' | 'brazier' | 'wind' | 'titan' | 'runes' | 'orrery' | 'moonwell' | 'souls' | 'portal' | 'pixie' | 'pylon' | 'hex' | 'mortar';
// EnemyId: the nineteen of today, then
  | 'bats' | 'balloon' | 'wyvern' | 'knight' | 'shade' | 'sapper' | 'dragon';
export const HERO_IDS, TOWER_IDS, ENEMY_IDS;      // the same order as above. NEVER reordered: index = bits on the wire, and a hand is 24 bits in the order of TOWER_IDS

export type ElementId = 'fire' | 'frost' | 'storm' | 'wild';
/** index = the code in Enemy.mark, Tower.lent, Hero.petEl, Deal.el; 0 = none */
export const ELEMENTS = ['', 'fire', 'frost', 'storm', 'wild'] as const;
export const elCode = (e: ElementId | ''): number => ELEMENTS.indexOf(e);

export type AbilitySlot = 'a' | 'b' | 'c' | 'r';
export const SLOTS: readonly AbilitySlot[] = ['a', 'b', 'c', 'r'];     // Hero.hold, Hero.again: 1 + index here, 0 = none
export type Form = 0 | 1 | 2;
export type AbilityId = 'rootarrow' | 'arrowrain' | 'huntmark' | 'hunt' | 'goldseam' | 'risingcut' | 'answer' | 'shards' | 'inkline' | 'fullstop' | 'strikeout' | 'chapter'
  | 'punchbolt' | 'anchorbolt' | 'onmymark' | 'holdline' | 'flareup' | 'strike' | 'wisp' | 'bonfire' | 'haulin' | 'stitch' | 'lifeline' | 'patchwork'
  | 'calledhome' | 'temper' | 'rod' | 'greathammer' | 'fetch' | 'breath' | 'swallow' | 'ride' | 'leap' | 'seize' | 'howl' | 'fimbul' | 'shadowstep' | 'tradeplaces' | 'blackout' | 'fourofhim';

export type TowerLevel = 1 | 2 | 3 | 4 | 5;       // 4 = a branch, 5 = that branch awake
export const BRANCH_LEVEL = 4, TOP_LEVEL = 5;     // nobody writes 4 or 5 as a roof any more
export type WaveTheme = 'mixed' | 'rush' | 'column' | 'armour' | 'air' | 'hunt' | 'siege' | 'debut' | 'miniboss' | 'boss' | 'wall' | 'drop';   // moved here from sim/waves.ts, which re-exports it
```

### A1.2 Flags
Each word below is a bit; a flag travels as a whole number, limit `1 << 29`.
```ts
EF += {
  HIDDEN: 1 << 22,   // shade out of sight                          M1 → spot(), view, assist
  LOW: 1 << 23,      // within reach of everything now              M1, H1 (lift, bringDown) → hits(), towers, view
  GUARD: 1 << 24,    // the door is up                              M1 → damage, assist, view
  HUNTED: 1 << 25,   // Linnea's mark                               H1 → assist, view; damage reads Mob.huntT
  BLINDED: 1 << 26,  //                                             H1 states → enemies.ts, bosses.ts (what it forbids: heroes.md 2.2), view
  TOAD: 1 << 27,     // Hex Totem: bites, throws, steals, heals, digs, jumps nothing and holds no door     T3 → enemies.ts, view
}
HF += {
  AIMING: 4,         // looks where the player points (atk 1, 2)    A1 → figures
  RIDING: 512, CATCHING: 1024, FOUR: 2048, TIED: 4096, EMPTYHAND: 8192,      // embla saga ravn naal tora: their own files → figures
}
```
16 and 4 in `HF` were free; 16 stays free.

### A1.3 Hero
Out: `qCd`, `qCdMax`. In (numbers that are never null, so `net/revive.ts` carries them over by itself):
```ts
// --- abilities ---
aCd: number; aCdMax: number; bCd: number; bCdMax: number; cCd: number; cCdMax: number;   // seconds           sim/cast.ts → dials, bot, predictor
aN: number; bN: number; cN: number;          // charges ready now; 0 for an ability that has none               hero files → dials
aR: number; bR: number; cR: number; rR: number;     // rank 0..4, 0 = not taken                                 sim/xp.ts → everybody
aF: number; bF: number; cF: number; rF: number;     // form 0..2                                                sim/xp.ts → everybody
/** 0..1; up to 2 with the star crown7 */ rCharge: number;
hold: number;                                // which ability the player is aiming: 0, 1 + slot                 sim (from MoveInput) → figures, petStep
points: number;                              // not spent                                                       sim/xp.ts only → plates, bot
again: number; againT: number;               // second press: 1 + slot, seconds left                            hero files → Aimer, dials
againX: number; againZ: number;              // where it goes: the hammer, the copy                             hero files → aim picture
// --- motion, predicted ---
over: boolean;                               // in the air or a shadow: stepHeroMotion does not slide           sim/move.ts
dashD: number;                               // length of this hero's dash, u (4.4; Ravn 5.4; dash12a × 1.33)   sim/heroes/dash.ts → startDash on both sides
dashN: number;                               // dashes in store: 1, or 0..2 with dash12b                        sim/move.ts
// --- companion: Glo, Grim ---
petX: number; petZ: number; petDir: number;  // stands at the hero when there is none                           sim/heroes/{embla,ylva}.ts, petStep → view
petS: number;                                // 0 follows 1 attacks 2 carries 3 holds 4 swallows 5 is ridden
petEl: number;                               // code of ELEMENTS
// --- what the player brought ---
hand: number;                                // 24 bits in the order of TOWER_IDS                                join → radial, bot, allowed()
since: number;                               // waves already cleared when the seat was taken, 0..255            join → progress
ready: number;                               // towers left that come at level 2 (readymade), 0..3               cards → plots, draft
free0: boolean;                              // the free tower of star ship5 is still to come                    plots
twice: boolean;                              // star owl5 is used up                                             draft
kept: string;                                // the card kept by star owl3, '' = none                            draft
woke: string;                                // kinds this player has awakened, ids with commas                  plots → RunSummary.woken
```
`mark`ing, companions and hammers need nothing else on the hero. `HeroX` (host only) is in B1.

### A1.4 Enemy, Tower, Zone, Draft, GameState, RunStats
```ts
Enemy += {
  mark: number;      // 0..4, element it wears                                         sim/elements.ts → view, assist gold, Glo
  grip: number;      // 0 none 1 held 2 lifted 3 down 4 lured 5 in claws or jaws       sim/states.ts → view
}
EnemyAct += 'pant';  JamKind += 'rime';

Tower: level: TowerLevel;
Tower += {
  by: number;        // −1..3, slot of whoever ordered it (an awakening: who woke it)  plots → ring, hammer4/6, felled
  craft: number;     // that player's steps in it when it was ordered: 0..5, 13..15 = step 3..5 with way 2        plots → towerStats, sheets
  mode: number;      // 0 first 1 strongest 2 flyers; pylon: 0..3 = fire frost storm wild       command mode → pick.ts, pylon, ring
  act: number;       // 0..1 how near the great moment is; written every 15 ticks, only level 5          core.ts → ring at its foot
  lent: number;      // 0..4, the element a pylon gives it                               pylon → elementOf, view
}
Zone += {
  len?: number;      // whole length of a line or band, along dir                       inkline rod flamewall
  path?: number; v?: number;     // moving ones: road, u per s along it, minus = against the traffic            drake ball
  p?: number;        // rune: 0 common, 1 great; rod: id of its partner
}                    // dir is there; seam keeps r = half its length

Draft += { more: number[] /* per slot: cards still to take after this one (owl5) */; chest: boolean };
GameState += {
  xp: number; level: number /* 1..12 */; xpLost: number;       // sim/xp.ts → ring round the portrait, mayRank
  nextTheme: WaveTheme;                                        // written where nextWave is → wave card, strip
};
// GameState.unlocked stays: the union of all hands. Only tools and old tests may read it; a player's own right to build is Hero.hand
RunStats += {
  reactions: number; reactKinds: number /* bit k = reaction k seen */; react: number[] /* six counts */; reactDmg: number;   // elements.ts
  kegs: number;      // felled by a sapper's bang                                      pests → achievements
  chests: number;    //                                                                draft → dust
};
```
Order of the six everywhere, index = `k`: `steam blast wildfire shatter iceroots seeds`.

### A1.5 Kinds (append, keep the order)
```ts
ProjectileKind += 'hammer' | 'knife' | 'anchor' | 'hook' | 'raven' | 'rootarrow' | 'wave'             // heroes
                | 'falcon' | 'soul' | 'pixie' | 'rocket' | 'star' | 'nugget' | 'seed'                 // towers, reactions
                | 'thorn' | 'starling';                                                               // blessings
ZoneKind += 'thicket' | 'inkline' | 'wisp' | 'rod' | 'signal' | 'blackout' | 'winter' | 'ice' | 'thunder' | 'hammer'
          | 'drake' | 'rune' | 'flamewall' | 'ball' | 'mist' | 'starfall';
SoldierKind += 'copy' | 'icewolf' | 'ghost' | 'rider';
BurstKind += 'liftoff' | 'landing' | 'flare' | 'overload' | 'burp' | 'icebreak' | 'star';
export type HitSrc = 'arrow' | … | 'ink' | 'hammer' | 'knife' | 'bite' | 'spear' | 'shadow' | 'react' | 'curse' | 'keg';   // a name of its own now; world.ts re-exports it
```
`windup` is the act of every wind-up (balloon uses `summon`, dragon `dive windup gust pant`). Nobody adds a kind in a package: what is missing goes under `needs:`.

### A1.6 MoveInput, Command
```ts
/** Sent every tick. Missing optional fields mean 0: then everything is as before round four, to the letter. */
export interface MoveInput { mx: number; mz: number; pour: boolean; focus: number;
  aim?: number;                  // radians, 1024 steps                 Aimer → basic.ts, startDash, landing, petStep
  dist?: number;                 // u, eighths, 0..31.875
  atk?: 0 | 1 | 2 | 3;           // 0 own (bots, silent guests) 1 rest 2 aimed 3 glance
  hold?: 0 | 1 | 2 | 3 | 4;      // the ability being aimed
}
Command −= 'q' | 'r'
Command +=
  | { t: 'cast'; slot: AbilitySlot; x?: number; z?: number; id?: number }   // bound. x, z: where the hand pointed; id: monster or tower, −1 − slot = a friend
  | { t: 'rank'; slot: AbilitySlot; form?: 1 | 2 }                          // form only for the third rank
  | { t: 'unrank' }                                                         // star crown4: all points back, once per calm
  | { t: 'mode'; plot: number; mode: number }                               // 0..3
  | { t: 'keep'; id: string } | { t: 'twice' } | { t: 'pass' };             // stars owl3, owl5, owl6, while cards are on the table
```
`{ t: 'pass' }` = coins instead of a card.

### A1.7 SimEvent
```ts
SimEvent −= 'q' | 'r'
SimEvent +=
  /** An ability goes off. x, z the hero, tx, tz the landing. again = the second press. Cut-in only for slot r, not again. */
  | { e: 'cast'; by: number; hero: HeroId; slot: AbilitySlot; rank: number; form: Form; x: number; z: number; tx: number; tz: number; dir: number; again: boolean }
  /** Two elements met on monster id. n = monsters hurt beside it. */
  | { e: 'react'; k: number; id: number; x: number; y: number; z: number; by: number; n: number }
  /** An awakened tower winds up; the blow lands t seconds later. */
  | { e: 'wake'; id: number; t: number; x: number; z: number; x2: number; z2: number; r: number }
  | { e: 'tower'; k: TowerFx; id: number; x: number; z: number; x2: number; z2: number; r: number }
  | { e: 'levelup'; level: number }
  | { e: 'rank'; by: number; slot: AbilitySlot; rank: number; form: Form }
  | { e: 'chest'; x: number; z: number } | { e: 'chestopen'; x: number; z: number }
  | { e: 'lampmend'; by: number }                                                  // star flame6: three steps done, it mends by itself
  | { e: 'bang'; x: number; z: number; r: number; by: number; ok: boolean };       // a sapper's keg; ok false = damp
export type TowerFx = 'gust' | 'quake' | 'mend' | 'soul' | 'port' | 'ley' | 'toad';
'hit'    += g?: number          // 1 = caught by a raised door
'tell'   += road?: number; s?: number      // the strip follows that road from s on, len long
'denied'.why += 'target' | 'hand'
```
`port`: a monster goes from x, z to x2, z2. Besides, `net/client.ts` places any monster that is more than 6 u from where the last picture had it at once instead of sliding it (wind, portal, trade, Full Stop).

### A1.8 Setup
```ts
export interface PlayerSetup { playerId: string; name: string; hero: HeroId; color: number; perks: string[] /* lit stars */;
  hand: TowerId[];       // up to 9, the wish of the player; cleaned by hands(setup)          lobby → join
  craft: string;         // 24 signs in the order of TOWER_IDS: 0–5, d e f = 3 4 5 with way 2
  talents: string[];     // at most 5
  outfit: 0 | 1 | 2; mastery: number /* 1..20, for the seat */ }
RunSetup: unlockedTowers?: TowerId[]   // stays: tests and bots. If set, it stands in for "learned" AND for the hand of everybody who brought none
```
Helper in `src/sim/setup.ts` for tests, tools, labs: `player(p: Partial<PlayerSetup>): PlayerSetup` with `hand []`, `craft CRAFT0`, `talents []`, `outfit 0`, `mastery 1`. An **empty hand** means every tower in `unlocked`, so all old tests and bots go on as before. `CRAFT0` = `'2' + '0'.repeat(23)`.

---

## A2. Content

### A2.1 Abilities and Wardens: `src/content/heroes/def.ts`
```ts
export type R4 = readonly [number, number, number, number];
export interface AbilityDef { id: AbilityId; hero: HeroId; slot: AbilitySlot; name: L; desc: L /* {x} from n */;
  element: ElementId | '';            // the mark it leaves
  cd: R4;                             // seconds; r: seconds of fighting to charge, the same four times
  n: Readonly<Record<string, R4>>;    // mul, r, dur … by rank
  shape: ShapeSpec;                   // = SHAPES[id], typed in content/shapes.ts and nowhere else
  charges?: number;                   // stored at once, when more than one without a form
  forms: readonly [FormDef, FormDef] }
export interface FormDef { id: string; name: L; desc: L; v: Readonly<Record<string, number>>; shape?: Partial<ShapeSpec> /* = FORM_SHAPES[id] */; element?: ElementId }
export interface TalentDef { id: string; level: 4 | 8 | 12 | 16 | 20; name: L; desc: L; v: Readonly<Record<string, number>> }
export type HeroUnlock = { kind: 'start' } | { kind: 'stars' | 'flyers' | 'dust' | 'unhurt'; n: number };
export interface HeroDef {
  id: HeroId; name: L; role: L; title: L /* at mastery 20, heroes.md 5 */; desc: L; bow: { name: L; desc: L };
  speed range dmg period arrow arrowSpeed crit critMul pierce bounce bounceMul ap burn burnT knock splash? splashR? ratings      // as today
  element: ElementId | '';            // of the ordinary attack
  melee: boolean; steady: boolean; air: boolean /* the ordinary attack reaches flyers well: all but saga. airCover, lobby */;
  behind?: number; home?: number; tip?: number;          // ravn × from behind · tora speed of the way home · ylva × at the tip
  dash?: { dist?: number; cd?: number; over?: boolean }; // heroes.md 2.8; the rest in sim/heroes/dash.ts
  echo: AbilitySlot;                  // what the blessing echo repeats
  abilities: readonly [AbilityId, AbilityId, AbilityId, AbilityId];
  unlock: HeroUnlock }
```
Out: `HeroDef.object`, `.q`, `.r`, `.stars`, and the table `ABILITY` (its numbers move into `AbilityDef.n`). One file per Warden exports `hero`, `abilities` (four), `talents` (eleven: two at 4 8 16 20, three at 12 from `content/heroes/dash12.ts`). `content/heroes/index.ts` merges them to `HEROES`, `ABILITIES: Record<AbilityId, AbilityDef>`, `TALENTS: Record<string, TalentDef & { hero: HeroId | '' }>`. Import path `@/content/heroes` stays.

### A2.2 Shapes: `src/content/shapes.ts`
`Shape`, `ShapeSpec` exactly as in `controls.md` 7.2, where the table of forty rows is. Two tables: `SHAPES: Record<AbilityId, readonly [ShapeSpec, ShapeSpec, ShapeSpec, ShapeSpec]>` (made with a helper `s4(base, { r: [3, 3.4, 3.6, 4] })`) and `FORM_SHAPES: Record<string, Partial<ShapeSpec>>`. `shapeOf(ability, form, rank)` is the only reader.

### A2.3 Towers: `src/content/towers/def.ts`
```ts
TowerStats += { push: number; arc: number /* degrees, 360 = all round */; cap: number; quick: number; hit: number; free: number };      // 0 in ZERO, meaning: towers.md 9.1
export interface Wake { name: L; desc: L; cost: number; every: number /* s of wave time */; power: number /* × dmg dps hp income, towers.md 2.2 */; v: Readonly<Record<string, number>> }
export interface Way { name: L; desc: L; v: Readonly<Record<string, number>> }
export interface TowerDef { id: TowerId; name: L; desc: L; air: boolean; ground: boolean; levels: [TowerLevelDef, TowerLevelDef, TowerLevelDef]; a: BranchDef; b: BranchDef;   // as today
  element: ElementId | ''; branchElement?: { a?: ElementId | ''; b?: ElementId | '' };
  plot: 'std' | 'path' | 'both'; light?: true; modes?: readonly number[] /* missing = it chooses itself */;
  wake: { a: Wake; b: Wake }; ways: readonly [Way, Way]; sig: L; regalia: L; tier: 0 | 1 | 2 | 3 | 4 /* growth.md 6.1 */ }
export function towerStats(type: TowerId, level: number, branch?: Branch, craft?: number): TowerStats;   // 5 = the branch × power; ways put in here where they are plain numbers
export const stepsOf = (craft: number): number => craft % 10;   export const wayOf = (craft: number): 0 | 1 | 2 => (stepsOf(craft) < 3 ? 0 : craft >= 10 ? 2 : 1);
```
Where a sheet has the same act for both branches, `a` and `b` are the same object. Out: `object`, `unlock`, `towersAfter`. `elementOf(t: Pick<Tower, 'type' | 'branch' | 'level' | 'lent'> | TowerId): ElementId | ''` lives in `content/towers/index.ts` (content may not read sim code; `sim/elements.ts` re-exports it).

### A2.4 The rest
```ts
EnemyDef −= latin;  EnemyDef += { kin: KinId; weak: ElementId; tough: ElementId | ''; xp?: number /* weight where it is not its cost */ }
export type KinId = 'goblin' | 'slime' | 'stone' | 'gloom' | 'wing';
WaveGroup += { lane?: number };                                     // −1 0 1, the shield wall
CharmDef += { worth: number /* percent, growth.md 3 */; needs?: string /* what charmFits asks */ };  CharmDef −= evo;
CharmKind = 'plain' | 'style' | 'ability' | 'element' | 'reaction' | 'tower' | 'coin' | 'hearth' | 'own' | 'pact';
export const RETIRED_CHARMS: readonly string[];                     // read from old checkpoints, never dealt, never crash
PerkDef = { id: string; figure: 'bow' | 'wolf' | 'crown' | 'hammer' | 'ship' | 'flame' | 'owl'; name: L; desc: L; cost: number; from?: string /* was requires */; not?: string; x: number; y: number; v: Record<string, number> };
MutatorMods += { react: number; markT: number; cd: number };        // 1 in NO_MODS
DifficultyDef: fields as today, words new.
```

---

## A3. What is saved and carried
`Profile`, `RunSummary`, `RunGains`: `growth.md` 13.1, 10 and 11, word for word; `emptyProfile()` has `gen: 4`. `Settings`: `controls.md` 15.1, and `flightPaths: 'always' | 'build' | 'off'` (`'always'`), `autoPoints: boolean` (`false`), `bindsV: 4`. Out: `clickMove`.
```ts
export interface CleanProfile { name; hero; color; perks; stars; towers /* = learned */; cleared; kit?;          // as today
  hand: TowerId[]; craft: string; talents: string[]; outfit: 0 | 1 | 2; mastery: number }                        // net/names.ts
LobbyProfile += the same five, all optional;   LobbyPlayer += hand, mastery, outfit, ready as today
/** the one place a card is made from a save */ export function playerCard(store: Store): LobbyProfile;          // src/ui/card.ts
```
`cleanProfile`: `hand` known, no doubles, ≤ 9 · `craft` by `/^[0-5d-f]{24}$/`, else `CRAFT0` · `talents` known, one per level, ≤ 5 · `perks` through `mendPerks(perks, stars)` · `outfit` 0..2 · `mastery` 1..20.

---

## A4. The wire (`src/net/schema.ts`, `protocol.ts`, `value.ts`)
One change for the whole round: `PROTOCOL` 4 → **5**, swarm `VERSION` 1 → **2**. Both move in the foundation, and not again.

**Tables.** Cost is per group: an unchanged group is one bit, a changed one at least a bit per field. So what changes every tick sits apart from what changes once a minute. (This moves some fields from the group `controls.md` and `heroes.md` name.)

| table | row | group |
|---|---|---|
| heroes | `aCd bCd cCd` `q` 60 with `down(…)` · `hold` `i` · `dashN` `i` | 1 |
| | `aCdMax bCdMax cCdMax` `q` 60 · `aN bN cN aR bR cR rR aF bF cF rF points` `i` · `again` `i`, `againT` `q` 60 `down`, `againX againZ` `q` 16 · `over` `b` · `dashD` `q` 64 · `hand since ready` `i` · `free0 twice` `b` | 3 |
| | `petX petZ` `q` 64 lerp · `petDir` `a` lerp · `petS petEl` `i` | **4, new** |
| | `rCharge` `q` **512** (0..2) | 2 |
| | `kept`, `woke` | extras |
| enemies | `mark` `i`, `grip` `i` | 1 |
| towers | `act` `q` 32, `mode` `i`, `lent` `i` | 1 |
| | `by` `i` default −1, `craft` `i` | 2 |
| zones | `dir` `a`, `len` `q` 32, `path` `i` default −1, `v` `q` 8, `p` `i` | 2, new |

A field that is in the layout always comes out on the other side: on a guest `Zone.path` is −1 and `hit.g` is 0 where the host had nothing. Test with `z.path! >= 0`, not with `!== undefined`.

**Events** (index = code): 0–10 as today; `hit` gets a last field `g` `i`; then
```ts
/* 11 */ layout('cast', [...xz, ['by','i',1,0], ['hero','e',HERO_IDS,0], ['slot','e',SLOTS,0], ['rank','i',1,0], ['form','i',1,0], ['tx','q',8,0], ['tz','q',8,0], ['dir','a',0,0], ['again','b',1,0]], ['e']),
/* 12 */ layout('react', [...xyz, ['k','i',1,0], ['id','i',1,0], ['by','i',1,0], ['n','i',1,0]], ['e']),
/* 13 */ layout('wake', [...xz, ['id','i',1,0], ['t','q',60,0], ['x2','q',8,0], ['z2','q',8,0], ['r','q',16,0]], ['e']),
/* 14 */ layout('tower', [...xz, ['k','e',TFX,0], ['id','i',1,0], ['x2','q',8,0], ['z2','q',8,0], ['r','q',16,0]], ['e']),
```
All other new events are generic (31). `PROJ ZONE SOLD BURST SRC ACT JAM` append in the order of A1.5; `SRC` becomes typed `HitSrc[]`.

**Input packet**: `controls.md` 4.2, bit by bit. **Commands**: `isBound` = `dash`, `cast`. `cleanCommand`: `cast` as `controls.md` 7.1; `mode` whole 0..3; `keep` as `charm`; `unrank twice pass` bare; `rank` slot of four, form 1, 2 or left out.
**Words**: `ENEMY_IDS HERO_IDS TOWER_IDS` stand first in `WORDS` and grow by themselves; every other id that is sent again and again as a string goes at the **end**, grouped: cards (64), stars (45), themes, mutators, new field names. Abilities, forms and feats never travel, talents only once, in the setup: they stay out. A test holds the sum at ≤ 512; what is over would silently cost ten times as much.
**Control**: host → guests `{ t: 'card?' }` before a new run; they answer with their card; after 1 s the host starts with what it has.
**Checkpoint**: unchanged in shape. `capture` and `revive` stop reading private fields: `sim.memory(): { rng, rounds, drafts }` and `sim.recall(state, memory)`. Towers carry `by craft mode lent` straight and `act` → `actCd`.

---

# B. Between the packages

Every function here exists from the foundation on, under this name in this file, as the real thing or as a stub that does nothing harmful. So you can call it on your first day, and it begins to work when its owner hands in.

## B0. Registries: one thing, one file

| what | the list (nobody edits it) | your file | exports |
|---|---|---|---|
| a Warden in words and numbers | `content/heroes/index.ts` | `content/heroes/<hero>.ts` | `hero`, `abilities`, `talents` |
| a Warden's rules | `sim/heroes/index.ts` `HERO_SIM` | `sim/heroes/<hero>.ts` | `sim: HeroSim` (B5) |
| a tower in words and numbers | `content/towers/index.ts` | `content/towers/<tower>.ts` | `tower: TowerDef` |
| a tower's rules | `sim/towers/index.ts` `TOWER_SIM` | `sim/towers/<tower>.ts` | `sim: TowerSim` (B6) |
| a new monster's rules | `sim/monsters/index.ts` `MONSTER_SIM` | `sim/monsters/<id>.ts` | `sim: MonsterSim` (B7) |
| a zone, a kind of soldier | `sim/zones.ts`, `sim/soldiers.ts` ask the three lists above | in the file of whoever makes it | fields `zones`, `soldiers` |
| how a Warden's or tower's doings look | `view/fx/looks.ts` | `view/fx/looks/<hero or tower>.ts` | `look: Look` (B9) |
| a tower's body | `view/towers/toys/index.ts` | `view/towers/toys/<tower>.ts` | `build: Build` |
| a monster's body | `view/pests/bodies.ts` | `view/pests/bodies/<id>.ts` | `body: () => PestModel` |
| a Warden's body | `view/figures/specs.ts` | `view/figures/<hero>.ts` | the `HeroSpec`, as today |
| words | `ui/strings.ts` lays the parts together to `S` | `ui/words/<topic>.ts` | `words`, an object of sections |
| icons | `ui/icons.ts` | `ui/icons/<topic>.ts` | `art: Record<string, string>` |
| styles | `ui/style/index.ts` | `ui/style/<page>.css` | |
| sounds | `audio/dsp/sfx.ts` | `audio/dsp/books/<topic>.ts` | `book: Record<string, SfxSpec>` |

- The lists in `sim` are read at play time, never while modules load: files there import each other in circles, as `shots.ts` and `heroes.ts` do today.
- **Private memory.** What only your file needs to remember about a Warden, a tower or a monster does not go into `world.ts`: `const mem = memory(() => ({ … }))` from `sim/memory.ts` (a `WeakMap`, the same helper as in `swarm/sim/arms/common.ts`), then `mem(x).field`. It is lost with the host. What must survive a change of host stands in A1.3 and A1.4 and nowhere else.
- A section of `S` has one home. Two packages never write the same key; `ui/strings.ts` throws in dev when two parts bring the same one.

## B1. `World` and what hangs on it (`src/sim/world.ts`, closed after the foundation)

```ts
World += {
  spot(x, z, r, slot?): Mob[];            // query() without EF.HIDDEN. For CHOOSING a target. query() stays for everything that HITS an area, a line or a spot
  under(x, z, r): Mob[];                  // those in the earth, for titan
  origin: { x: number; z: number; on: boolean }; muted: boolean;      // monsters.md 4. from(x, z, f) and mute(f) set them, run f and put them back
  deal: Deal; with<T>(d: Partial<Deal>, f: () => T): T;               // B2
  per: number;                            // experience per weight point of this wave                  xp.ts
  killer: 'keg' | '';                     // what onKill should count beside the kill                   sapper.ts, B7
}
```
**Query slots.** The buffers go from 4 to 8, and each belongs to somebody, so that no loop is pulled away under another one: 0 shots · 1 Wardens · 2 monsters · 3 `blast` and zones · 4 abilities · 5 towers · 6 elements · 7 yours, inside a callback. Still copy (`[...]`) before you deal damage in a loop.

**`damage()` in this order.** Nobody changes it; each step is a function in somebody's file.

| | step | where |
|---|---|---|
| 1 | dead, in the gate, fresh, in the earth (but `mech`): 0 | world |
| 2 | `mark(w, m, el, by, great)` unless `dot`, `shared`, `deal.el` 0 or `src` is `react mech keg` | `elements.ts` |
| 3 | × brittle (the highest of all sources counts, they never add up) × 1.4 asleep × `taken(w, m)` | `states.ts` |
| 4 | × the door: `doorMul(w, m)`, and `g: 1` on the event. Not when `muted` | `monsters/knight.ts` |
| 5 | armour: `m.armour × (crackT > t ? (boss ? .6 : .3) : 1) × (wyvern and LOW ? .5 : 1)`, rolling + 8, curled + 25, less `ap`; dragon out of breath: 0 | world |
| 6 | × `elementMul(w, m, el)` | `elements.ts` |
| 7 | shield, health, credit, event, linked ones, death | world, as today |

`el` in 2 and 6 = `deal.el`, or if that is −1 `elementOf(tower)` or `weaponEl(w, x)` of `by`. **Direction** for 4: `origin` if it is on, else the place of `by`.

**Fields on `Mob`.** All are in the foundation with the value "never" (`-1`, `0`, `null`).

| fields | written by | read by |
|---|---|---|
| `markT markBy last reactT crackT ripe` | elements | elements, damage, bless |
| `rootT liftT downT downImm lureT lx lz deafT huntT huntBy huntK blindT movedT moved` | states | states, enemies, bosses, aim, damage |
| `past: Float32Array` (8 × path, s, x, z) | states, each .5 s, only while a Rune is in the team | strikeout |
| `plan veilT guardT lowT` | monsters | monsters, flags |
| `arch orbT gustT toadT toadAgain` | portal orrery wind hex | the same |
| `xp` | xp | xp |
| `armour base haste …` as today | | |

**`HeroX`**, new: `talents: ReadonlySet<string>` · `attacks: number` (of the weapon, never set back: the weapon cards count with it) · `reactT: number, quick: number` (elements) · `free: number` (jam help, as today in `m.free`) · `seen: { focus: Mob | null; x: number; z: number; aimed: boolean }` (what the hand points at this tick, `heroes/basic.ts`) · `mul: number` (on everything it deals: `glasshearth`, `dampstrings` …). Out: `strike dart shards again qx qz` (they live in the Wardens' own files now).

**`TowerX`**, new: `el: number` (own, or lent, or tempered: what its hits carry, set by `core.ts` each step) · `reach: number` (×, pylon and signal) · `hit: number` (×, pylon.b) · `quick reactT` · `signal: { x: number; z: number; t: number; rate: number } | null` (Tinn) · `temper: { t: number; rate: number } | null` (Tora) · `safeT: number` (cannot be jammed until) · `actCd: number` · `store: number` (souls, charges; travels as `ramp`) · `passT: number`.

`ZoneX`, `Shot`, `SoldierX`, `later[]`: each keeps the `deal` that held when it was made (B2).

---

## B2. Elements (`src/sim/elements.ts`, T1)

```ts
/** What is being dealt, beside the number. Whoever makes a shot, a zone, a soldier or an after() passes it on without thinking about it. */
export interface Deal { el: number /* −1 = look it up from `by`, 0 = none, 1..4 */; great: { left: number } | null }
```
- An ability or an act opens one `great: { left: 12 }` in `cast.ts` or `wake.ts`. Everything it sets off, also seconds later, eats of the same twelve.
- Only where the element differs from the owner's you write `w.with({ el: 2 }, () => w.damage(…))`. Wardens' abilities never have to: `cast.ts` sets `deal.el` from `AbilityDef.element` (or the form's).

```ts
export const MARK, REACT, REACTIONS;                                        // towers.md 1.3, 1.4
export function mark(w: World, m: Mob, el: number, by: number, great: Deal['great']): void;
export function react(w: World, m: Mob, k: number, by: number): void;       // the blow itself falls one tick later (w.after(0)), so that the hit that caused it is over
export function spend(m: Mob): boolean;                                     // takes the mark away, no reaction, no pause. true if there was one
export function elementMul(w: World, m: Mob, el: number): number;           // 1 when el is 0
export function renew(m: Mob): void;                                        // bow5
export { elementOf, elCode } from '@/content/towers';
```
Numbers that cards, stars and the rule of the day change come in as `w.team.react: ReactMods` and `w.mut.react, markT` (B8). `react` tells `bless.reaction(w, k, m, by)` and counts in `stats`.

---

## B3. Where things land (`src/sim/landing.ts`, `aim.ts`, `move.ts`, A1)

Signatures exactly as in `controls.md` 6, 7.3, 7.4 and 7.5:
```ts
landing(g, h, slot, form, rank, at, mark, out?): Landing;  landing2(l): Landing | null;  copyAt(l, i, out): Landing;
hits(l, S, x, z, body, up, low, id, path): boolean;  chosen(l, S, list): AimFoe[] | Mob[];
settle(spec, at, foes, towers): Mark | null;  assist(foes, hero, aim, ray, o): number;  autoAim(w, h, slot): { x; z; id };
groundOf(def: LevelDef, towers): Ground;                         // the same object for host, guest, preview and bot
within(w: World, l: Landing, S: ShapeSpec): Mob[];               // A1, sim only: query + hits + chosen in one. Ability files call this and never reckon distances themselves
```
`move.ts`: `startDash(h, input)`, `pushHero`, `stepHeroMotion` as today, and `castMove(h, l, ab, rank, form): void`: the only way an ability moves a Warden. It is called by `cast.ts` on the host and by `net/predict.ts` on the guest; **a Warden's file never sets `h.x`**. Exceptions, host only: Trade Places. While `petS === 5` (ride) `stepHeroMotion` walks without walls at ×1.35; `petStep(h, input, dt)` is in `sim/pets.ts` (H3) and called from the same two places.

---

## B4. Casting (`src/sim/cast.ts`, A1)

```ts
export interface Cast {
  slot: AbilitySlot; ab: AbilityDef; rank: number; form: string /* '' or the id of the form */;
  l: Landing; l2: Landing | null; mark: { mob?: Mob; tower?: TowerX; hero?: HeroX } | null;
  B: number /* bowDamage at the cast × mul */; mul: number /* 1; echo .7, opening 1.6 */; again: boolean; echo: boolean;
  n(key: string): number;              // ab.n[key] at this rank
  v(key: string, or?: number): number; // the chosen form's number, or `or`
}
export function castCommand(w: World, x: HeroX, c: Command & { t: 'cast' }): void;
export function tickCasts(w: World, x: HeroX): void;                             // dials, charges, windows
export function window(x: HeroX, slot: AbilitySlot, sec: number, px: number, pz: number): void;   // "may be pressed again": Hero.again againT againX againZ
export function startCd(w: World, x: HeroX, slot: AbilitySlot): void;            // for abilities whose rest begins later (Called Home: at the catch)
export function refund(x: HeroX, slot: AbilitySlot, sec: number): void;          // talents, huntluck, wolf5, combo
export function ready(x: HeroX, slot: AbilitySlot): boolean;
export const maxCharges: (x: HeroX, slot: AbilitySlot) => number;                // ab.charges, form, talent, star crown6
```
What `cast.ts` does, so that no Warden's file has to: rank 0, cooldown, charge, the early press (`left ≤ .10`) · `settle` and `landing` · `denied` · `castMove` · `shotT`, `aim` · rest: `cd[rank] × x.m.q × (slot a: x.m.a) × w.mut.cd × (form or talent: v.cd)`; slot r: `rCharge −= 1` · the event `cast` · `deal` · `bless.cast` before and `bless.castEnd` after · the echo (the same function again with `echo: true`, without `castMove`) · `again`: calls `HeroSim.again`. It never knows what an ability does.

`cast` returns `'later'` when the file will call `startCd` itself.

---

## B5. A Warden's rules (`src/sim/heroes/<hero>.ts`: H1, H2, H3)

```ts
export interface HeroSim {
  /** the ordinary attack. Missing: the straight or seeking shot of heroes/basic.ts */
  basic?(w: World, x: HeroX, a: Attack): void;
  /** on top of basic.ts, per hit of the weapon: behind, tip, queue, third stroke. Returns the damage */
  hit?(w: World, x: HeroX, m: Mob, dmg: number, s: Shot | null): number;
  cast: Partial<Record<AbilitySlot, (w: World, x: HeroX, c: Cast) => void | 'later'>>;
  again?(w: World, x: HeroX, c: Cast): void;
  /** every tick while the run is on, also in the calm */ tick?(w: World, x: HeroX): void;
  kill?(w: World, x: HeroX, m: Mob): void;
  dash?(w: World, x: HeroX, at: 'go' | 'end'): void;
  /** the Warden leaves the table: pets home, copies gone */ off?(w: World, x: HeroX): void;
  zones?: Partial<Record<ZoneKind, ZoneSim>>; soldiers?: Partial<Record<SoldierKind, SoldierSim>>;
  /** heroes.md 6: the condition of a slot, where it has its own. Missing: the value of autoAim. From GameState only */
  bot?: Partial<Record<AbilitySlot, (s: GameState, h: Hero, at: { x: number; z: number; id: number; value: number }, def: LevelDef) => boolean>>;
}
/** one attack, made ready by basic.ts: whom, where, how hard. heroes/basic.ts fires it or hands it to `basic` */
export interface Attack { target: Mob | null; aim: number; px: number; pz: number /* the hand's point */; aimed: boolean; dmg: number; steady: boolean; big: boolean /* Full Draw */; n: number /* x.attacks */ }
```
`heroes/core.ts` (A1): `bowDamage(w, x)`, `rateOf(w, x)`, `weaponEl(w, x): number`, `tickHero`. `heroes/dash.ts` (H1): `dashOf(hero, talents): { dist; cd; n; over }` writes `Hero.dashD dashCdMax dashN`. `talent(x, id): boolean` and `T(id): Record<string, number>` read a talent and its numbers.

### States (`src/sim/states.ts`, H1). Everybody uses these, nobody writes `slowT` or `kb` to get the same effect.
```ts
root(w, m, dur, boss?: { mul: number; dur: number }): number;      // seconds it will hold, 0 = refused
lift(w, m, dur, dmg, r): boolean;    bringDown(w, m, dur, pace = .4): boolean;    lure(w, m, x, z, dur): boolean;    blind(w, m, dur): void;
putBack(w, m, dist, share?: { boss?: number; heavy?: number }): number;     // u it was really moved; holds rules 1 to 3 of heroes.md 2.2
hunt(w, m, by, k, dur): void;    taken(w, m): number;              // what everybody's hits are multiplied with: hunted, in the dark, back turned, held in the thread
stepStates(w, m, speed): number | null;                            // called by enemies.ts before think(); null = the state moves it itself (lifted, lured, down)
isFree(m): boolean;                                                // may it throw, steal, heal, dig, hold a door: !blinded && !toad && !lifted
```
`w.stun(m, dur, kind)` and `w.confuse` stay in world.

---

## B6. A tower's rules (`src/sim/towers/<tower>.ts`: T1, T2, T3)

```ts
export interface TowerSim {
  /** each step while it works. Cooldown, rate, range and jams are seen to already */
  step(w: World, x: TowerX, b: Bench): void;
  /** before everybody's step: what it gives to towers and Wardens near it. x.rate x.reach x.hit x.quick x.el of others, h.aura */ aid?(w: World, x: TowerX): void;
  /** each step while it is stuck */ stuck?(w: World, x: TowerX): void;
  /** built, raised, other way: everything of its own starts anew */ fresh?(w: World, x: TowerX): void;
  gone?(w: World, x: TowerX): void;
  /** the wave is over */ calm?(w: World, x: TowerX): void;
  kill?(w: World, x: TowerX, m: Mob, by: number): void;      // somebody fell within its range (souls, moneybox)
  act?: ActSim | { a: ActSim; b: ActSim };
  zones?: …; soldiers?: …;                                   // as in B5
}
export interface Bench { range: number; y: number; out: number /* muzzle */; D: number /* everything on damage: rules of the day × hit */; by: number; way: 0 | 1 | 2; list(slot?: number): Mob[] /* spot() in range, made once a step */ }
/** the great act. wake.ts keeps the clock, asks ready() every 3 steps, sends `wake`, and calls go() when the wind-up is over, with a great deal open */
export interface ActSim { warn: number; ready(w: World, x: TowerX, b: Bench): Goal | null; go(w: World, x: TowerX, b: Bench, g: Goal): void; sig?(w: World, x: TowerX, b: Bench, g: Goal): void /* step 5; comes by itself */ }
export interface Goal { x: number; z: number; x2: number; z2: number; r: number; m?: Mob }
```
`towers/pick.ts` (T1): `pick(w, x, list, score?): Mob | null` = Tinn's signal, then the follower card, then `Tower.mode`, then `score`; `thickest(w, x, list, r, air)`; `front(w, x)`. `towers/core.ts` (T1): `makeTower refresh removeTower jamTower releaseTower damageBarricade tdmg chain near(w, x, r) coverOf(w, x, r)`. `refresh(w, x, heal)` splits in two: `restat(w, x)` (numbers only, for cards and stars that come in the middle of a run) and `fresh` (soldiers, zone, heat).

`sim/plots.ts` (T1): `allowed(w, slot, plot, tower)`, `plotCosts`, `pour`, `instant`, `sell`, `setMode`, `mayWake(w, x, slot): 'ok' | 'asleep' | 'taken'`. On ordering it calls `bless.order(w, x, tower)` for the price and the level.

---

## B7. Monsters (`src/sim/monsters/<id>.ts`, M1)

```ts
export interface MonsterSim { born?(w, m): void; think(w, m, speed, mul): number; felled?(w, m, by): void; step?(w, m): void /* every tick, also stunned */ }
```
The nineteen of today stay in `enemies.ts` and `bosses.ts`. `enemies.ts` asks `MONSTER_SIM` first. It exports `surface(w, m)` (out of the earth, now), `letGo(w, m)` (drops loot, crew, seat), `free` = `isFree(m)` from states before every throw, jam, theft, healing, digging, holding of a door.
Flags `HIDDEN LOW GUARD` are set in `updateMobs` from `monsters/shade.ts hidden(w, m)`, `low(w, m)` = an airborne kind with `!isAir(m)`, or lifted, and `monsters/knight.ts guarding(w, m)`.

Zones and soldiers that are not of today:
```ts
export interface ZoneSim { beat?: number /* seconds between two calls of hit, default .5 */; step?(w, z: ZoneX, dt): void; hit?(w, z: ZoneX, m: Mob): void; end?(w, z: ZoneX): void; flat?: boolean /* reaches only the ground */; shape?: 'disc' | 'line' /* r wide each side of len along dir */ }
export interface SoldierSim { think(w, s: SoldierX): void; holds?: boolean; hurt?: boolean /* can be hurt */ }
```
`zones.ts` and `soldiers.ts` do the walking through lists, the clock, the ending and `with(deal)`.

---

## B8. Growth in the run (G1)

`sim/xp.ts`
```ts
waveStart(w, plan: WavePlan): void;  born(w, m, planned: boolean): void;  felled(w, m): void;  lost(w, m): void;  waveDone(w): void;
startRanks(w, x): void;  addRank(w, x, slot, form?): void;  takeBack(w, x): void;
```
`sim/draft.ts`: `openDraft draftTick deal pick reroll keep twice pass chest catchUp` and `memory() recall()` for checkpoints.

`sim/bless.ts`: the one place where cards **and** stars act in a fight. Called from fixed spots; an engineer who needs one more asks for it.

| function | called from |
|---|---|
| `attack(w, x, a: Attack): void` | `basic.ts`, once per attack, before it flies: extra shots, fans, weapon marks |
| `hit(w, x, m, dmg, s): number` | `basic.ts onHit`, every hit of the weapon |
| `kill(w, by, m): void` | `sim.onKill` |
| `cast(w, x, c): void` · `castEnd(w, x, c, met: boolean): void` | `cast.ts`; `met` = it reached somebody or something |
| `dash(w, x, at)` · `coin(w, x, value)` · `step(w, x)` | `sim.ts` |
| `reaction(w, k, m, by)` | `elements.ts` |
| `order(w, x, tower, price): { price; level }` | `plots.ts` |
| `bite(w, m)` · `calm(w)` · `wave(w)` | `lamp.ts`, `sim.ts` |

**`HeroMods`** (`sim/mods.ts`). Names others may read; everything else there is G1's own:
`speed range dmg rate crit critMul ap pierce bounce bounceMul splash splashR steadyT steadyRate steadyPierce steadyDmg restless split splitMul pickup free options freeRerolls luck ult dash` as today · `q` (× rest of a, b, c) · `a` (× rest of a) · `charges` (extra on a) · `rMax` 1 or 2 · `echo echoDelay` · `points` (extra at the start) · `hand` 8 or 9 · `wakes` 1 or 2 · `wakeCost wakeMul2` · `act` (× time between acts) · `same2: boolean` (hammer7) · `chop` (every third attack).
**`TeamMods`**: today's without the dropped cards, and `react: ReactMods` · `weak` (+ on the multiplier for weak) · `lasthope`.
```ts
export interface ReactMods { steamR: number; steamMul: number; blastR: number; blastDmg: number; fireN: number; fireT: number; crackMul: number; holdT: number; holdNext: number; seedN: number; seedMark: boolean; chain: number; coins: number }   // neutral: 0 0 1 1 0 1 1 0 0 0 false 0 0
```

`content/growth.ts`: the names in `growth.md` 2.11 and 3.1, and `teamElements(s: GameState): number` (bits 1 2 4 8 = fire frost storm wild).

---

## B9. What is seen

```ts
// src/view/fx/looks.ts
export interface Look {
  /** the ability goes off, also the second press. loud: 1 = mine, .55 = a friend's */ cast?(c: Core, e: Ev<'cast'>, v: ViewCtx, loud: number): void;
  wake?(c: Core, e: Ev<'wake'>, v: ViewCtx): void;                         // the wind-up; the blow is drawn by `after: e.t`
  tower?(c: Core, e: Ev<'tower'>, v: ViewCtx): void;
  shots?: Partial<Record<ProjectileKind, (c: Core, p: Projectile, t: Track, v: ViewCtx) => void>>;     // each frame
  zones?: Partial<Record<ZoneKind, (c: Core, z: Zone, k: number, v: ViewCtx) => void>>;                // each frame, k = 0..1 of its time
  bursts?: Partial<Record<BurstKind, (c: Core, e: Ev<'burst'>, v: ViewCtx, loud: number) => void>>;
  each?(c: Core, v: ViewCtx, x: Hero | Tower): void;                       // each frame for every one that stands: beams, threads, moons
  /** small bodies, made while loading. Name → builder; `solid('hammer')` gives the number for c.light.push */ solids?: Record<string, { tris: number; make(b: ShapeBuilder): void }>;
}
```
`vfx.ts`, `projectiles.ts` and `zones.ts` ask the looks first and go on as today for what nobody has taken over. Nothing in a look may make a material, a light or a texture. `react(c, k, x, y, z, r)` for the six reactions: `view/fx/react.ts` (T4), also used at night with another r.

**Towers**: `Variant` 1..7 (6 = a awake, 7 = b awake), `variantOf(level, branch)`. `Frame` gets `act: number` (`Tower.act`), `waking: number` (1 → 0 during the wind-up), `lent: number`, `gold: boolean` (`craft ≥ 4`), `color: number` (player colour of `by`). `awaken(b, …)` from `masonry.ts` is laid on by T4.
**Monsters**: `PestView` gets `mark grip veil guard low toad pauseT`. `EF.TOAD` swaps the body for the toad mesh (M2).
**Figures**: `FigInput` gets `look: boolean` (AIMING), `hold: 0..4`, `empty: boolean`, `ride: boolean`; `PerfName` `a b c r ride hello2`, out `q`. Pets: `view/pets.ts` (H5), one instanced mesh for all Glos, one for all Grims, used by both games.

**What hangs on monsters** (marks, brackets, rings, lines, pause) is drawn by M4 in `view/enemies.ts` and `view/pests/overlay.ts`, and only there. Input: `Enemy.mark`, flags, and two boards that others write, as `plotUi` is today:
```ts
// src/view/boards.ts (foundation)
export const aimUi: AimUi;                                                        // controls.md 8.1. A2 writes, M4 (brackets), view/aim.ts (ground) and cursor read
export const pauseUi: { ids: Set<number>; until: number; hero: boolean };          // hit pause, controls.md 13.1. A2 writes
export const skyUi: { routes: SkyRoute[]; filled: number /* skyRing(id) */ };      // M4 writes: ribbon, card, arrow, horn
```

**View systems** that the foundation puts into `GameView` empty: `createAim` (A2) · `createSkyways` (M4) · `createPets` (H5) · `createGrowth` (U3: chest, level, ring of blessings) · `EndScene` (W1):
```ts
export interface EndScene { start(won: boolean): void; update(dt: number): boolean /* true = show the report */; skip(): void; reset(): void }   // src/view/endings.ts
```

---

## B10. Warnings (M4) and who else uses them
`game/skynews.ts`: `skyNews`, `airCover` as in `monsters.md` 12.2, `reachesAir(t: Pick<Tower, 'type' | 'branch' | 'level'>): boolean` in `content/towers/index.ts`. The HUD part is `ui/hud/wavebox.ts`, `ui/hud/edge.ts`, `ui/hud/skybanner.ts`. The badges wing and ground: `airBadge(tower): string` in `ui/icons/air.ts`, used by the ring, the hand, the Armoury, the map, the Bestiary and the lobby, so that they look the same everywhere. The horn: `uiBus.sound('horn_air')`, panned by S2.

---

## B11. Pages and the save
- `ui/card.ts`: `playerCard(store): LobbyProfile` (A3). Called by `flow.players()`, `Game.again()`, on `{ t: 'card?' }`, and after every change on a page while a room is open.
- `ui/settings-save.ts` (A2): `mendSettings(raw): Settings`, called by `store.migrate`. `content/progress.ts` (G2): `migrateProfile(raw): { profile; notes: string[] }`, called once by the same. `store.ts` itself is closed.
- `content/dust.ts` (G2): `DUST dustOf(summary) priceOf(tower, step) SUGGEST masteryLevel(xp) masteryNeed(n) talentsFor(level)`. `applyRun` stays in `progress.ts` and is the only thing that changes a profile after a run; pages change it through `buyTower buyStep setWay buyHero lightStar putOut setTalent setOutfit setHand` in the same file, each `(p: Profile, …) => Profile | null` (null = not allowed). No page writes a field itself.
- `content/hand.ts` (G2): `suggestHand dailyHand hands(setup: RunSetup): TowerId[][]`, `checks(hand, roster): { air: number; crowd; shell; hold; react; road }` for the five words.
- Pages are classes on `Screen` as today: `HandScreen ArmouryScreen` new. Each registers itself in `ui/screens/index.ts` (foundation), so that `flow.open('armoury')` works from anywhere.
- Live pictures on pages: `Showcase` (U1) asks `game/show-tower.ts` (U2) and `game/show-ability.ts` (U3): `{ enter(scene, rect), frame(dt), leave() }`.

## B12. Sound (S1, S2)
Nobody outside `src/audio` plays a sound of the world: the simulation sends events and S2 listens (`cast_<hero>_<slot>`, `wake_<tower>`, `tower`, `react`, `levelup`, `rank`, `chest…`, `bang`). Interface sounds go through `uiBus.sound(id)`. If you need an id that is in no design file, put it under `needs:`; a missing id is silence, never an error (test in E). S1 owns notes, instruments, rooms, beds; S2 effects and who triggers them.

## B13. Islands (W1 → W2, W3, W4)
`world.md` 3.2 and 3.3 word for word; all additions are optional and come first, in the time of the foundation, since nothing else touches `kit/island`. A level hands over `LevelArt.island` and takes `far` from `ArtContext`. Levels never touch `view`, `render` or `kit`.

## B14. Night Horde (N1, N2)
Shared, not copied: `core/input`, `game/aimer.ts` with a second `AimerWorld` (`swarm/aim-night.ts`, N1; the one for Guard is `game/aim-guard.ts`, A2), `content/shapes.ts`, `sim/landing.ts`, `view/aim.ts` (A2 makes it with the two constructors `createAim(ctx)` and `createNightAim(ctx)`), `view/pets.ts`, `view/fx/react.ts`, `ui/hud/touch.ts`, bodies, figures. Nothing in `src/sim` except `landing.ts` and `types.ts` may be imported by `src/swarm/sim`.
