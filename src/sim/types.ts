/**
 * THE contract between simulation, view, UI, audio and network.
 * The sim is pure TypeScript (no three.js, no DOM). `GameState` must stay plain data (structured-clonable).
 * Add fields if you must; never rename or remove without checking every reader.
 */
export const TICK = 1 / 30;

export type HeroId = 'linnea' | 'tinn' | 'flint' | 'naal';
export type TowerId = 'watch' | 'thimble' | 'globe' | 'lens' | 'leyden' | 'lavender' | 'toybox' | 'musicbox' | 'moneybox' | 'pins';
export type EnemyId =
  | 'silverfish' | 'beetle' | 'dustbunny' | 'dustling' | 'moth' | 'pillbug' | 'ant' | 'earwig' | 'larva' | 'woodworm'
  | 'weevil' | 'mold' | 'hornet' | 'stag' | 'spiderling' | 'spider' | 'centipede' | 'mouse' | 'hawkmoth';
export type LevelId = 'cove' | 'mill' | 'stave' | 'aurora' | 'garden' | 'temple' | 'oasis' | 'raincity' | 'forge' | 'aquarium' | 'clouds' | 'workshop' | 'testbed';
export type Difficulty = 'calm' | 'proper' | 'infestation';
export type GameMode = 'campaign' | 'endless' | 'daily';
export type Branch = '' | 'a' | 'b';

export const HERO_IDS: HeroId[] = ['linnea', 'tinn', 'flint', 'naal'];
export const TOWER_IDS: TowerId[] = ['watch', 'thimble', 'globe', 'lens', 'leyden', 'lavender', 'toybox', 'musicbox', 'moneybox', 'pins'];
export const ENEMY_IDS: EnemyId[] = ['silverfish', 'beetle', 'dustbunny', 'dustling', 'moth', 'pillbug', 'ant', 'earwig', 'larva', 'woodworm', 'weevil', 'mold', 'hornet', 'stag', 'spiderling', 'spider', 'centipede', 'mouse', 'hawkmoth'];

/** Enemy status bit flags (Enemy.flags). */
export const EF = {
  SLOWED: 1, FROZEN: 2, BURNING: 4, POISONED: 8, STUNNED: 16, BURROWED: 32, ROLLING: 64, SHIELDED: 128,
  STITCHED: 256, ASLEEP: 512, ATTACKING: 1024, ELITE: 2048, CONFUSED: 4096, STUCK: 8192, BRITTLE: 16384, HEALING: 32768,
  /** still in the dark of its gate: cannot be seen, targeted or harmed (docs/RULES2.md) */ INSIDE: 65536,
} as const;
/** Hero status bit flags (Hero.flags). */
export const HF = { STEADY: 1, DASHING: 2, SHIELDED: 4, HASTE: 8, INVULN: 16, POURING: 32, NEAR_FULL_ULT: 64 } as const;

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
  hp: number; maxHp: number; shield: number;
  state: 'alive' | 'down' | 'gone';
  downT: number;            // seconds until auto-revive
  reviveP: number;          // 0..1 progress of a teammate reviving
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
  pourP: number;            // 0..1 progress of the current pour at nearPlot
  kills: number; damage: number; coins: number; revives: number; built: number;
  // --- motion (everything `stepHeroMotion` in sim/move.ts needs, so clients can predict) ---
  speed: number;            // max walking speed right now, after charms, webs, dust...
  dashDir: number; dashV: number;   // direction and speed of the current dash / knockback
  stillT: number;           // seconds standing still (steady aim from 0.4 s)
  rerolls: number;          // draft rerolls used this run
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
export type EnemyAct = '' | 'windup' /* about to charge */ | 'charge' | 'spit' | 'summon' | 'eat' | 'sweep' /* tail / legs */ | 'gust' /* wings: dust storm */ | 'dim' /* darkens the lights */ | 'dive' | 'curl' | 'roar' /* phase change */ | 'steal' | 'jam' | 'chew' /* at the Lamp or a barricade */;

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
  disabledT: number;             // >0 while jammed/webbed
  boost: number;                 // attack speed multiplier currently received from music boxes etc.
  range: number;
  builtT: number;                // sim time of build or last upgrade
  invested: number;              // coins spent, for refund
  kills: number; damage: number;
  beams: number[];               // enemy ids currently hit by beam(s) (lens)
}

export type ProjectileKind =
  | 'arrow' | 'bolt' | 'firearrow' | 'needle' | 'pin' | 'longshot' | 'button' | 'bead' | 'iron' | 'mothball' | 'web' | 'spit' | 'rainarrow' | 'spark';
export interface Projectile {
  id: number; kind: ProjectileKind;
  x: number; y: number; z: number; px: number; py: number; pz: number;   // y is absolute world height
  vx: number; vy: number; vz: number;
  owner: number;            // hero slot, or 100+tower id, or -1 enemy
  crit: boolean;
}
export type PickupKind = 'coin' | 'bigcoin' | 'heart' | 'spark';
export interface Pickup { id: number; kind: PickupKind; x: number; z: number; px: number; pz: number; value: number; bornT: number; to: number /* hero slot it flies to, -1 idle */ }
export type SoldierKind = 'tin' | 'nutcracker' | 'drummer' | 'guard' | 'stag' /* spectral hunt */;
export interface Soldier { id: number; kind: SoldierKind; owner: number; x: number; z: number; px: number; pz: number; dir: number; pdir: number; hp: number; maxHp: number; shotT: number; moving: number; ttl: number }
export type ZoneKind = 'fire' | 'smoke' | 'drowsy' | 'frost' | 'spore' | 'web' | 'rainarrows' | 'static' | 'sticky' | 'dust' | 'mech';
/** Lingering ground effect. */
export interface Zone { id: number; kind: ZoneKind; x: number; z: number; r: number; t: number; dur: number; owner: number }
/** Runtime state of a diorama mechanism. */
export interface Mech { id: string; cd: number; cdMax: number; warnT: number /* >0: telegraphing, seconds left */; activeT: number /* >0 while acting */; uses: number }

/** Pouring state of a plot (index = LevelDef.plots). `want` is what coins poured here will become. */
export interface PlotState { want: TowerId | ''; branch: Branch; /** true when `want` upgrades the standing tower */ up: boolean; poured: number; cost: number }

export interface Draft { round: number; options: string[][] /* per hero slot: charm ids */; picked: (string | null)[]; t: number /* seconds left */; price: number[] /* per slot: gold for a reroll, 0 = free, -1 = none left */ }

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
  dim: number;              // 0..1 how much the Hawkmoth is darkening the lights
  plots: PlotState[];       // what is being poured into each plot
  prices: { build: number; upgrade: number; sell: number };   // multipliers on list prices / refund share (see content/towers.ts helpers)
  heroes: Hero[]; enemies: Enemy[]; towers: Tower[]; projectiles: Projectile[]; pickups: Pickup[]; soldiers: Soldier[]; zones: Zone[]; mechs: Mech[];
  draft: Draft | null;
  waveLeft: number;         // enemies left to spawn + alive in this wave
  waveSize: number;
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
  bosses: number; elites: number; sold: number; early: number /* waves called early */; mechs: number /* mechanism uses by heroes */; downs: number; spent: number;
}

/** Continuous input, sent every tick. mx/mz in world space, magnitude 0..1. */
export interface MoveInput { mx: number; mz: number; pour: boolean; focus: number /* enemy id to prioritise or 0 */ }

export type Command =
  | { t: 'select'; plot: number; tower: TowerId; branch?: Branch }   // choose what to build at plot (or the branch to upgrade to); coins pour while MoveInput.pour
  | { t: 'build'; plot: number; tower: TowerId }       // instant build if affordable
  | { t: 'upgrade'; plot: number; branch?: Branch }
  | { t: 'sell'; plot: number }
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

export type SimEvent =
  | { e: 'spawn'; id: number; type: EnemyId; x: number; z: number }
  | { e: 'hit'; id: number; x: number; y: number; z: number; dmg: number; crit: boolean; src: 'arrow' | 'bolt' | 'fire' | 'needle' | 'blast' | 'frost' | 'beam' | 'spark' | 'smoke' | 'melee' | 'mech' | 'thorn' }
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
  | { e: 'jam'; tower: number; dur: number }
  | { e: 'pour'; plot: number; by: number }                                            // one coin poured (visual)
  | { e: 'coin'; x: number; z: number; value: number }                                 // dropped
  | { e: 'pickup'; kind: PickupKind; x: number; z: number; value: number; by: number }
  | { e: 'income'; tower: number; value: number }
  | { e: 'lamp'; dmg: number; x: number; z: number }
  | { e: 'wave'; wave: number; boss: EnemyId | null }
  | { e: 'waveclear'; wave: number; bonus: number; perfect: boolean }
  | { e: 'boss'; id: number; type: EnemyId }
  | { e: 'act'; id: number; act: EnemyAct; x: number; z: number; dur: number }          // special action starts
  /** Telegraph on the ground: the area will hurt after `dur` seconds. r = radius; when `len` > 0 it is a lane from (x,z) toward `dir`, r wide each side. */
  | { e: 'tell'; id: number; x: number; z: number; r: number; dir: number; len: number; dur: number }
  | { e: 'steal'; id: number; x: number; z: number; value: number }                    // a pest pockets coins
  | { e: 'heal'; what: 'hero' | 'lamp' | 'enemy'; id: number; x: number; z: number; value: number }
  | { e: 'charmfx'; by: number; id: string; x: number; z: number; r: number }          // a charm did something visible
  | { e: 'phase'; phase: Phase }
  | { e: 'dash'; by: number; x: number; z: number; dir: number }
  | { e: 'q'; by: number; hero: HeroId; x: number; z: number; dir: number }
  | { e: 'r'; by: number; hero: HeroId; x: number; z: number; dir: number }
  | { e: 'herohit'; by: number; dmg: number; x: number; z: number }
  | { e: 'herodown'; by: number; x: number; z: number }
  | { e: 'herorevive'; by: number; x: number; z: number }
  | { e: 'mechwarn'; index: number; dur: number }
  | { e: 'mech'; index: number; by: number }
  | { e: 'draft'; round: number }
  | { e: 'charm'; by: number; id: string }
  | { e: 'ping'; by: number; x: number; z: number; kind: number }
  | { e: 'denied'; by: number; why: 'gold' | 'cooldown' | 'locked' };

export interface PlayerSetup { playerId: string; name: string; hero: HeroId; color: number; perks: string[] /* workbench unlocks */ }
export interface RunSetup { levelId: LevelId; mode: GameMode; difficulty: Difficulty; seed: number; mutators: string[]; players: PlayerSetup[]; unlockedTowers?: TowerId[]; /** the first wave waits until it is called: somebody's very first run */ patient?: boolean }
