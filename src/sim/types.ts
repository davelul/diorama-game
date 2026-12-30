/**
 * THE contract between simulation, view, UI, audio and network.
 * The sim is pure TypeScript (no three.js, no DOM). `GameState` must stay plain data (structured-clonable).
 * Add fields if you must; never rename or remove without checking every reader.
 */
export const TICK = 1 / 30;

export type HeroId = 'linnea' | 'saga' | 'rune' | 'tinn' | 'flint' | 'naal';
export type TowerId = 'watch' | 'thimble' | 'globe' | 'lens' | 'leyden' | 'lavender' | 'toybox' | 'musicbox' | 'moneybox' | 'pins';
export type EnemyId =
  | 'silverfish' | 'beetle' | 'dustbunny' | 'dustling' | 'moth' | 'pillbug' | 'ant' | 'earwig' | 'larva' | 'woodworm'
  | 'weevil' | 'mold' | 'hornet' | 'stag' | 'spiderling' | 'spider' | 'centipede' | 'mouse' | 'hawkmoth';
export type LevelId = 'cove' | 'mill' | 'stave' | 'aurora' | 'garden' | 'temple' | 'oasis' | 'raincity' | 'forge' | 'aquarium' | 'clouds' | 'workshop' | 'testbed';
export type Difficulty = 'calm' | 'proper' | 'infestation';
export type GameMode = 'campaign' | 'endless' | 'daily';
export type Branch = '' | 'a' | 'b';

export const HERO_IDS: HeroId[] = ['linnea', 'saga', 'rune', 'tinn', 'flint', 'naal'];
export const TOWER_IDS: TowerId[] = ['watch', 'thimble', 'globe', 'lens', 'leyden', 'lavender', 'toybox', 'musicbox', 'moneybox', 'pins'];
export const ENEMY_IDS: EnemyId[] = ['silverfish', 'beetle', 'dustbunny', 'dustling', 'moth', 'pillbug', 'ant', 'earwig', 'larva', 'woodworm', 'weevil', 'mold', 'hornet', 'stag', 'spiderling', 'spider', 'centipede', 'mouse', 'hawkmoth'];

/** Enemy status bit flags (Enemy.flags). */
export const EF = {
  SLOWED: 1, FROZEN: 2, BURNING: 4, POISONED: 8, STUNNED: 16, BURROWED: 32, ROLLING: 64, SHIELDED: 128,
  STITCHED: 256, ASLEEP: 512, ATTACKING: 1024, ELITE: 2048, CONFUSED: 4096, STUCK: 8192, BRITTLE: 16384, HEALING: 32768,
  /** still in the dark of its gate: cannot be seen, targeted or harmed (docs/RULES2.md) */ INSIDE: 65536,
  /** out of the gate and in plain sight, but bows and towers hold their fire until it is `GATE_GRACE` further on */ FRESH: 131072,
  /** carries coins that are yours: a thief on its way out, a mouse with full cheeks */ LOADED: 262144,
  /** one of the last ones: it has noticed, and hurries */ HURRY: 524288,
  /** blinded by the Lamp's light: slow */ DAZZLED: 1048576,
  /** wet with Rune's ink: when it falls, the ink splashes onto its neighbours */ INKED: 2097152,
} as const;
/** Hero status bit flags (Hero.flags). */
export const HF = { STEADY: 1, DASHING: 2, HASTE: 8, POURING: 32, NEAR_FULL_ULT: 64, /** close to a jammed tower and shaking it free */ FREEING: 128, /** Saga is in pieces: a whirl of porcelain, SHARDS_R wide (content/heroes.ts) */ SHARDS: 256 } as const;

/** Everything that moves carries previous-tick px/pz(/py) so the view can interpolate: lerp(px, x, alpha). */
export interface Hero {
  id: number;               // slot 0..3
  playerId: string;         // peer id or 'local0'...
  name: string;
  hero: HeroId;
  color: number;            // 0..3 player colour index
  x: number; z: number; px: number; pz: number;
  dir: number; pdir: number;   // facing, radians, 0 = +Z, PI/2 = +X  (forward = [sin(dir), cos(dir)])
  aim: number;              // aim direction (bow), same convention
  moving: number;           // 0..1 normalised speed
  state: 'alive' | 'gone';   // heroes cannot be hurt; 'gone' = the player has left the table
  shotT: number;            // sim time of the last shot (for bow animation)
  shotPeriod: number;       // current seconds between shots
  targetId: number;         // enemy id or 0
  range: number;
  dashT: number;            // >0 while dashing
  dashCd: number; dashCdMax: number;
  qCd: number; qCdMax: number;
  rCharge: number;          // 0..1
  flags: number;            // HF
  charms: string[];         // charm ids, repeated when stacked
  nearPlot: number;         // plot index the hero is standing at, or -1
  nearMech: number;         // mechanism index in reach, or -1
  nearLamp: boolean;        // close enough to the Lamp to improve it (and at no plot)
  pourP: number;            // 0..1 progress of the current pour at nearPlot, or at the Lamp
  kills: number; damage: number; coins: number; built: number;
  freed: number;            // jammed towers this hero has shaken free
  oil: number;              // Lamp health mended with the oil this hero fetched
  // --- motion (everything `stepHeroMotion` in sim/move.ts needs, so clients can predict) ---
  speed: number;            // max walking speed right now, after charms, webs, dust...
  dashDir: number; dashV: number;   // direction and speed of the current dash / knockback
  stillT: number;           // seconds standing still (steady aim from 0.4 s)
  rerolls: number;          // draft rerolls used this run
  step: number;             // Saga: the current stroke of her chain: 1 left, 2 right, 3 the heavy chop, 0 at rest
}

export interface Enemy {
  id: number; type: EnemyId;
  x: number; z: number; px: number; pz: number;
  dir: number; pdir: number;
  alt: number;              // height above ground: >0 flying, <0 burrowed
  hp: number; maxHp: number; shield: number; maxShield: number;
  path: number;             // index into LevelDef.paths (or airPaths when flying)
  s: number;                // arc length travelled along the path
  lane: number;             // lateral offset, units
  speed: number;            // current speed (units/s) after effects
  walk: number;             // accumulated distance, drives leg animation
  flags: number;            // EF
  scale: number;
  hitT: number;             // sim time of the last damage (for flash)
  bornT: number;
  act: EnemyAct;            // special action being performed ('' = just walking)
  actT: number;             // sim time the action started
  actD: number;             // its duration in seconds
}
/** Special actions, for animation. Each harmful one is preceded by a 'tell' event with the area it will hit. */
export type EnemyAct = '' | 'windup' /* about to charge */ | 'charge' | 'spit' | 'summon' | 'eat' | 'sweep' /* tail / legs */ | 'gust' /* wings: dust storm */ | 'dim' /* darkens the lights */ | 'dive' | 'curl' | 'roar' /* phase change, and the bow a boss takes in front of its gate */ | 'steal' /* a thief fills its pockets */ | 'jam' /* a saboteur stings a tower */ | 'chew' /* at the Lamp or a barricade */;

/** Why a tower stands still: gummed up by a weevil, webbed by a spider, stung by a hornet, dust in the works, knocked out of true by a heavy boss. */
export type JamKind = '' | 'glue' | 'web' | 'sting' | 'dust' | 'knock';
export interface Tower {
  id: number; plot: number; type: TowerId;
  level: 1 | 2 | 3 | 4; branch: Branch;
  x: number; z: number;
  hp: number; maxHp: number;     // only `pins` really takes damage; others stay full
  aim: number; pitch: number;    // turret direction
  targetId: number;
  shotT: number;                 // sim time of last shot/pulse
  period: number;                // seconds between shots/pulses
  ramp: number;                  // 0..1 (lens heat, leyden charge...)
  disabledT: number;             // >0 while out of action
  jam: JamKind;                  // what holds it, '' when it works
  boost: number;                 // attack speed multiplier currently received from music boxes etc.
  range: number;
  builtT: number;                // sim time of build or last upgrade
  invested: number;              // coins spent, for refund
  kills: number; damage: number;
  beams: number[];               // enemy ids currently hit by beam(s) (lens)
}

export type ProjectileKind =
  | 'arrow' | 'bolt' | 'firearrow' | 'needle' | 'pin' | 'longshot' | 'button' | 'bead' | 'iron' | 'mothball' | 'web' | 'spit' | 'rainarrow' | 'spark'
  /** Rune: a drop of ink that finds its own way */ | 'ink' /** Saga: a splinter of porcelain, flies straight: the extra shots that charms give her */ | 'shard';
export interface Projectile {
  id: number; kind: ProjectileKind;
  x: number; y: number; z: number; px: number; py: number; pz: number;   // y is absolute world height
  vx: number; vy: number; vz: number;
  owner: number;            // hero slot, or 100+tower id, or -1 enemy
  crit: boolean;
}
/** oil: a drop of lamp oil, mends the Lamp by `value` when a hero fetches it */
export type PickupKind = 'coin' | 'bigcoin' | 'oil' | 'spark';
export interface Pickup { id: number; kind: PickupKind; x: number; z: number; px: number; pz: number; value: number; bornT: number; to: number /* hero slot it flies to, -1 idle */ }
export type SoldierKind = 'tin' | 'nutcracker' | 'drummer' | 'guard' | 'stag' /* spectral hunt */;
export interface Soldier { id: number; kind: SoldierKind; owner: number; x: number; z: number; px: number; pz: number; dir: number; pdir: number; hp: number; maxHp: number; shotT: number; moving: number; ttl: number }
export type ZoneKind = 'fire' | 'smoke' | 'drowsy' | 'frost' | 'spore' /* mends pests, wears down soldiers */ | 'web' /* silk over the road: soldiers caught in it cannot strike */ | 'rainarrows' | 'static' | 'sticky' | 'dust' /* towers in it work at half speed */ | 'mech'
  /** Rune, Full Stop: draws pests to its middle until it closes */ | 'blot' /** Rune: ink that stays on the road, slows and stains */ | 'ink'
  /** Saga, Gold Seam: a line in the air, x, z = its middle, r = half its length, dir = its direction. Lasts longer as Gold Wire, and cuts whoever crosses it */ | 'seam';
/** Lingering ground effect. */
export interface Zone { id: number; kind: ZoneKind; x: number; z: number; r: number; t: number; dur: number; owner: number; /** only lines (seam) */ dir?: number }
/** Runtime state of a diorama mechanism. */
export interface Mech { id: string; /** a periodic one that is ready and only waits for company in its area */ waiting?: boolean; cd: number; cdMax: number; warnT: number /* >0: telegraphing, seconds left */; activeT: number /* >0 while acting */; uses: number }

/** Pouring state of a plot (index = LevelDef.plots). `want` is what coins poured here will become. */
export interface PlotState { want: TowerId | ''; branch: Branch; /** true when `want` upgrades the standing tower */ up: boolean; poured: number; cost: number }

/** The Lamp as something to improve. Stand at it (`Hero.nearLamp`) and pour, or send `{ t: 'lamp' }`. Names, words and numbers of the steps: content/lamp.ts. */
export interface LampState { level: number /* 0..3 */; poured: number; cost: number /* of the next step, 0 = finished */; r: number /* reach of the light that dazzles and burns, 0 = plain light */; spare: boolean /* step 3: it will flare up once instead of going out */; /** in good health when this wave began, and no boss in it: the Lamp comes down to an ember instead of going out */ holds?: boolean; /** has been down to an ember since this moment (state.time), 0 = has not come to that */ ember?: number }
/** One per road, then one per air route: gates[def.paths.length + i]. What is about to come out of it. */
export interface Gate { next: EnemyId | ''; eta: number /* seconds until it steps into the light, -1 = nothing more this wave */; left: number /* still to come out of here this wave */; boss: boolean }

export interface Draft { round: number; options: string[][] /* per hero slot: charm ids */; picked: (string | null)[]; t: number /* seconds left, -1 = takes all the time you need (alone) */; price: number[] /* per slot: gold for a reroll, 0 = free, -1 = none left */ }

export type Phase = 'build' | 'wave' | 'victory' | 'defeat';
export interface GameState {
  tick: number; time: number;
  levelId: LevelId; mode: GameMode; difficulty: Difficulty; seed: number; mutators: string[];
  phase: Phase;
  wave: number;             // 1-based number of the current wave, or of the next one while building
  waves: number;            // total (Infinity is encoded as 9999 in endless)
  buildT: number;           // seconds left of build phase; -1 = waits for a player
  ready: boolean[];         // per hero slot, wants to start the wave
  day: number;              // 0..1 continuous time of day for the atmosphere (sim eases it with wave progress)
  gold: number; goldEarned: number;
  lampHp: number; lampMaxHp: number; lampHitT: number;
  lampShield: number;       // temporary extra health (Patchwork)
  lamp: LampState;
  gates: Gate[];
  dim: number;              // 0..1 how much the Hawkmoth is darkening the lights
  plots: PlotState[];       // what is being poured into each plot
  prices: { build: number; upgrade: number; sell: number; lamp: number; /** on the bonus for calling a wave early */ early?: number };   // multipliers on list prices / refund share (see content/towers.ts and lamp.ts helpers)
  heroes: Hero[]; enemies: Enemy[]; towers: Tower[]; projectiles: Projectile[]; pickups: Pickup[]; soldiers: Soldier[]; zones: Zone[]; mechs: Mech[];
  draft: Draft | null;
  waveLeft: number;         // enemies left to spawn + alive in this wave
  waveSize: number;
  canCall: boolean;         // everything is out of the gates and few are left: `ready` calls the next wave on top of them
  bossId: number;           // enemy id of a living boss, or 0
  nextWave: { enemy: EnemyId; count: number; path: number }[];   // preview for UI
  speed: number;            // 1 or 2 (host-controlled fast forward), 0 = paused
  stars: number;            // filled in on victory
  score: number;
  unlocked: TowerId[];      // towers that may be built this run
  stats: RunStats;
}

export interface RunStats {
  kills: number; leaked: number; built: number; time: number;
  byType: Partial<Record<EnemyId, number>>;   // kills per pest, for the specimen drawer
  perfect: number;          // waves without a scratch on the Lamp
  lampDmg: number;          // total damage the Lamp took
  lampBy: Partial<Record<EnemyId, number>>;   // … and who did it, for the report
  bosses: number; elites: number; sold: number; early: number /* waves called early */; mechs: number /* mechanism uses by heroes */; spent: number;
  stolen: number /* coins that got away with a thief */; freed: number /* towers shaken free */; oil: number /* Lamp health mended with oil */;
}

/** Continuous input, sent every tick. mx/mz in world space, magnitude 0..1. */
export interface MoveInput { mx: number; mz: number; pour: boolean; focus: number /* enemy id to prioritise or 0 */ }

export type Command =
  | { t: 'select'; plot: number; tower: TowerId; branch?: Branch }   // choose what to build at plot (or the branch to upgrade to); coins pour while MoveInput.pour
  | { t: 'build'; plot: number; tower: TowerId }       // instant build if affordable
  | { t: 'upgrade'; plot: number; branch?: Branch }
  | { t: 'sell'; plot: number }
  | { t: 'lamp' }                                      // instant next step of the Lamp if affordable and a hero stands at it
  | { t: 'dash' }
  | { t: 'q'; x?: number; z?: number }
  | { t: 'r'; x?: number; z?: number }
  | { t: 'mech'; index: number }
  | { t: 'ready'; on: boolean }
  | { t: 'charm'; id: string }
  | { t: 'reroll' }
  | { t: 'ping'; x: number; z: number; kind: number }
  | { t: 'speed'; v: number }
  | { t: 'cheat'; what: string; v?: number };          // dev only

export type BurstKind = 'seam' | 'shards' | 'splash' | 'blot' | 'sign';
export type SimEvent =
  | { e: 'spawn'; id: number; type: EnemyId; x: number; z: number }
  | { e: 'hit'; id: number; x: number; y: number; z: number; dmg: number; crit: boolean; src: 'arrow' | 'bolt' | 'fire' | 'needle' | 'blast' | 'frost' | 'beam' | 'spark' | 'smoke' | 'melee' | 'mech' | 'thorn' /* Saga's strokes, seam and shards */ | 'blade' /* everything of Rune's */ | 'ink' }
  | { e: 'die'; id: number; type: EnemyId; x: number; y: number; z: number; dir: number; scale: number; by: number }
  | { e: 'split'; x: number; z: number }
  | { e: 'shieldbreak'; id: number; x: number; z: number }
  | { e: 'shot'; owner: number; kind: ProjectileKind; x: number; y: number; z: number; dir: number }
  | { e: 'impact'; kind: ProjectileKind; x: number; y: number; z: number; r: number }
  | { e: 'chain'; pts: [number, number, number][]; tower: number }                 // lightning polyline, world space
  | { e: 'pulse'; tower: number; type: TowerId; x: number; z: number; r: number }
  | { e: 'build'; plot: number; tower: TowerId; by: number }
  | { e: 'upgrade'; plot: number; tower: TowerId; level: number; branch: Branch; by: number }
  | { e: 'sell'; plot: number; gold: number; by: number }
  | { e: 'broke'; plot: number }                                                       // barricade destroyed
  | { e: 'jam'; tower: number; dur: number; kind: JamKind }
  | { e: 'free'; tower: number; by: number }                                           // works again; by = hero who shook it loose, -1 = by itself
  | { e: 'pour'; plot: number; by: number }                                            // one coin poured (visual)
  | { e: 'coin'; x: number; z: number; value: number }                                 // dropped
  | { e: 'pickup'; kind: PickupKind; x: number; z: number; value: number; by: number }
  | { e: 'income'; tower: number; value: number }
  | { e: 'lamp'; dmg: number; x: number; z: number }
  | { e: 'lampup'; level: number; by: number }
  | { e: 'ember'; x: number; z: number }                                               // out of health in a wave that should not have been the end (LampState.holds): until the wave is over it glows, and whatever bites it burns up
  | { e: 'jaws'; id: number; type: EnemyId; x: number; z: number; dur: number }         // a boss has reached the Lamp and will take a large bite of it in so many seconds, then turn back for another round
  | { e: 'flare'; x: number; z: number; r: number }                                    // the spare flame: instead of going out the Lamp blazes up once
  | { e: 'wave'; wave: number; boss: EnemyId | null }
  | { e: 'waveclear'; wave: number; bonus: number; perfect: boolean }
  | { e: 'boss'; id: number; type: EnemyId }                                           // it has stepped out of the gate
  /** A gate (index as in GameState.gates) opens in `dur` seconds, for `n` of `type` and whatever comes along. At the start of a wave and after every longer pause. */
  | { e: 'gate'; gate: number; type: EnemyId; n: number; dur: number }
  /** A boss is behind this gate; in `dur` seconds it is through the opening at (x,z), stops for a bow (act 'roar') and then walks on. */
  | { e: 'entrance'; id: number; type: EnemyId; gate: number; x: number; z: number; dir: number; dur: number }
  | { e: 'act'; id: number; act: EnemyAct; x: number; z: number; dur: number }          // special action starts
  /** Telegraph on the ground: the area will hurt after `dur` seconds. r = radius; when `len` > 0 it is a lane from (x,z) toward `dir`, r wide each side.
   *  Heroes are never in danger; `towers` lists the ids of the towers that will be out of action if nothing stops it. */
  | { e: 'tell'; id: number; x: number; z: number; r: number; dir: number; len: number; dur: number; towers: number[] }
  | { e: 'steal'; id: number; x: number; z: number; value: number }                    // a pest pockets coins; felling it gives them back
  | { e: 'escaped'; id: number; x: number; z: number; value: number }                  // a thief reached a gate with them
  | { e: 'heal'; what: 'lamp' | 'enemy' | 'tower'; id: number; x: number; z: number; value: number }
  | { e: 'charmfx'; by: number; id: string; x: number; z: number; r: number }          // a charm did something visible
  | { e: 'phase'; phase: Phase }
  | { e: 'dash'; by: number; x: number; z: number; dir: number }
  | { e: 'q'; by: number; hero: HeroId; x: number; z: number; dir: number }
  | { e: 'r'; by: number; hero: HeroId; x: number; z: number; dir: number }
  /** Saga's stroke begins (nothing flies). step 1 = left sweep, 2 = right sweep back, 3 = overhead chop; arc = half angle; dur = seconds to the next one; up = she leaps at a flyer. Damage follows after SWING_HIT[step] seconds. */
  | { e: 'swing'; by: number; step: number; x: number; z: number; dir: number; reach: number; arc: number; dur: number; up: boolean }
  /** Something of Saga's or Rune's goes off: her seam (r = half its length, along dir), her being whole again, an inked pest that fell, the blot closing, a sign landing. */
  | { e: 'burst'; kind: BurstKind; x: number; z: number; r: number; dir: number; by: number }
  /** Rune, The Last Chapter: sign number n is written over (x,z) and lands in `dur` seconds. */
  | { e: 'sign'; by: number; n: number; x: number; z: number; r: number; dur: number; last: boolean }
  | { e: 'mechwarn'; index: number; dur: number }
  | { e: 'mech'; index: number; by: number }
  | { e: 'draft'; round: number }
  | { e: 'charm'; by: number; id: string }
  | { e: 'ping'; by: number; x: number; z: number; kind: number }
  | { e: 'denied'; by: number; why: 'gold' | 'cooldown' | 'locked' };

export interface PlayerSetup { playerId: string; name: string; hero: HeroId; color: number; perks: string[] /* workbench unlocks */ }
export interface RunSetup { levelId: LevelId; mode: GameMode; difficulty: Difficulty; seed: number; mutators: string[]; players: PlayerSetup[]; unlockedTowers?: TowerId[]; /** the first wave waits until it is called: somebody's very first run */ patient?: boolean }
