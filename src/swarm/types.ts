/**
 * THE contract of the second game, Nattsverm / Night Swarm (docs/SWARM.md): between its rules, pictures, interface, sound and network.
 * The rules are pure TypeScript (no three.js, no DOM). `SwarmState` stays plain data (structured-clonable). Add fields if you must; never rename or remove without checking every reader.
 * Conventions as in src/sim/types.ts: 30 steps a second, forward for angle a is [sin a, cos a], everything that moves carries its place of the previous step (px, pz), times are seconds of the run.
 */
import type { AbilityId, EnemyId, HeroId } from '@/sim/types';
export { TICK } from '@/sim/types';
export type { AbilityId, EnemyId, HeroId };
/** where a figure wants to go: a direction no longer than 1; and what the hand does, in the words of the tower game (src/sim/types.ts): one packet for both */
export interface MoveInput { mx: number; mz: number;
  /** where the hand points, radians */ aim?: number; /** how far away that is, units */ dist?: number;
  /** 2: the figure's own weapon goes toward the hand. Everything else: it chooses for itself, as all the others always do */ atk?: 0 | 1 | 2 | 3;
  /** the ability that is being aimed: 0 none, 1 a, 4 r */ hold?: 0 | 1 | 2 | 3 | 4; /** id of the monster the hand means, 0 = none */ focus?: number }

// ------------------------------------------------------------------------------------------------ names of things
export type StageId = 'meadow' | 'pines' | 'fells' | 'dunes' | 'cinders' | 'attic';
export const STAGE_IDS: StageId[] = ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'];
/** The first six and the last four belong to a figure each; the rest is found. */
export type WeaponId =
  | 'longbow' | 'opener' | 'quill' | 'matches' | 'needle' | 'musket'
  | 'mortar' | 'globe' | 'lens' | 'leyden' | 'censer' | 'toybox' | 'musicbox' | 'pins'
  | 'iron' | 'lantern' | 'top' | 'scissors' | 'marbles' | 'planes' | 'cuckoo' | 'buttons'
  | 'sledge' | 'glo' | 'icespear' | 'ravenknives';
export const WEAPON_IDS: WeaponId[] = ['longbow', 'opener', 'quill', 'matches', 'needle', 'musket', 'mortar', 'globe', 'lens', 'leyden', 'censer', 'toybox', 'musicbox', 'pins', 'iron', 'lantern', 'top', 'scissors', 'marbles', 'planes', 'cuckoo', 'buttons', 'sledge', 'glo', 'icespear', 'ravenknives'];
export type PassiveId =
  | 'whetstone' | 'clockwork' | 'magnifier' | 'spool' | 'bellows' | 'candle' | 'slippers' | 'patch' | 'honey' | 'thimble' | 'horseshoe' | 'clover' | 'ledger' | 'primer' | 'mirror' | 'coat';
export const PASSIVE_IDS: PassiveId[] = ['whetstone', 'clockwork', 'magnifier', 'spool', 'bellows', 'candle', 'slippers', 'patch', 'honey', 'thimble', 'horseshoe', 'clover', 'ledger', 'primer', 'mirror', 'coat'];
/** Curiosities: one of each per figure and night, each with an effect of its own (content/relics.ts). */
export type RelicId = string;

// ------------------------------------------------------------------------------------------------ the state
export type SwarmPhase = 'play' | 'draft' /* the world stands still while cards are on the table */ | 'chest' /* … while a chest opens */ | 'victory' | 'defeat';
export interface SwarmState {
  tick: number; /** seconds of play; stands still during drafts and chests */ time: number;
  stage: StageId; night: number /* 1..10, how hard */; mode: SwarmMode; seed: number; vows: string[];
  phase: SwarmPhase;
  /** when morning comes, seconds; after that the run is won, or goes on without end for those who stay out */ dawn: number;
  /** 0 dusk … 0.5 the darkest … 1 sunrise: drives the light of the arena */ day: number;
  /** the whole party climbs together */ level: number; xp: number; xpNext: number;
  /** 1 or 2, 0 = paused */ speed: number;
  heroes: SwarmHero[]; foes: Foe[]; shots: Shot[]; areas: Area[]; helpers: Helper[]; drops: Drop[]; crates: Crate[]; shrines: Shrine[];
  draft: SwarmDraft | null; chest: ChestShow | null; shop: ShopState | null;
  /** what the night is up to right now, '' = nothing special */ event: SwarmEventId | ''; eventT: number /* seconds left */; /** the place to hold during a siege, p = 0..1 */ spot: { x: number; z: number; r: number; p: number } | null;
  /** foe ids of living bosses */ bosses: number[];
  kills: number; score: number;
  stats: SwarmStats;
}
export type SwarmMode = 'night' | 'endless' | 'daily';
export interface SwarmStats { time: number; kills: number; byType: Partial<Record<EnemyId, number>>; elites: number; bosses: number; gold: number; chests: number; crates: number; shrines: number; evolved: WeaponId[]; level: number; downs: number; revives: number; events: number; maxCombo: number; /** found the arena's secret */ secret?: boolean; /** who hurt whom last, per slot */ hurtBy?: (EnemyId | '')[]; /** boons taken */ boons?: number; /** relics taken, all players */ relics?: RelicId[]; /** cards dealt again */ rerolls?: number }

/** Flags of a figure. */
export const SHF = { DASHING: 1, INVULNERABLE: 2, FRENZY: 4, GIANT: 8, CLOAKED: 16, ULT_READY: 32, REVIVING: 64, SLOWED: 128 } as const;
export interface SwarmHero {
  id: number /* slot 0..3 */; playerId: string; name: string; hero: HeroId; color: number;
  x: number; z: number; px: number; pz: number; dir: number; pdir: number; /** where the weapon points */ aim: number; moving: number;
  /** down: lies and waits; friends stand in the circle to help. gone: the player has left the table */ state: 'alive' | 'down' | 'gone';
  hp: number; maxHp: number; shield: number; hurtT: number; /** 0..1 how far a friend has come with helping */ reviveP: number; /** seconds until the light goes out for good */ downT: number; /** second chances left */ lives: number;
  dashT: number; dashCd: number; dashCdMax: number; dashDir: number; dashV: number; speed: number; stillT: number;
  /** the great ability: 0..1 charge */ ult: number; ultT: number /* >0 while it lasts */;
  /** the one ability: the moment it is ready again, 0 = it is, and how long it takes in all. Moments, not countdowns: they are told once, and cost nothing on the line while time passes */ aAt: number; aMax: number; /** until this moment a second press means something else (home, back), 0 = it does not */ againAt: number;
  shotT: number; /** seconds of the current swing or draw of the figure's own weapon */ shotPeriod: number; /** counts the strikes of a chain, for the animation */ combo: number;
  weapons: OwnedWeapon[]; passives: OwnedPassive[]; relics: RelicId[]; buffs: Buff[];
  /** everything worked out, for the interface (content/stats.ts) */ stats: HeroStats;
  flags: number; kills: number; damage: number; taken: number; healed: number; gold: number; revived: number;
  rerolls: number; banishes: number; skips: number;
  /** the time from which the figure's next weapon may evolve */ evoFrom: number;
  /** which shrine or stall is within reach, -1 none */ near: number;
}
export interface OwnedWeapon { id: WeaponId; level: number /* 1..8 */; evolved: boolean; cd: number; cdMax: number; damage: number /* done so far */; kills: number; /** free for the weapon's own use */ a: number; b: number }
export interface OwnedPassive { id: PassiveId; level: number /* 1..5 */ }
export interface HeroStats {
  /** multipliers, 1 = plain */ might: number; haste: number /* 1.25 = a quarter more often */; area: number; reach: number /* speed of flying things */; lasting: number; speed: number; luck: number; greed: number; growth: number; magnet: number; curse: number /* more and tougher foes, more of everything */;
  /** added */ amount: number; armour: number; regen: number /* per second */; crit: number /* 0..1 */; critMul: number; revives: number;
  /** added to weapons that send something */ pierce: number;
  /** multipliers, 1 = plain */ knock: number; ails: number /* burn and poison per second */; mending: number /* all healing */; dash: number /* seconds until the next dash */; ult: number /* charge */;
}
export type BuffId = 'frenzy' | 'giant' | 'cloak' | 'double' /* glimmers count twice */ | 'shield' | 'haste' | 'wrath' | 'light';
export interface Buff { id: BuffId; t: number /* left */; dur: number; v: number }

/** Flags of a foe (the pests of src/view/pests, in great numbers). */
export const FF = { ELITE: 1, BOSS: 2, FROZEN: 4, SLOWED: 8, BURNING: 16, POISONED: 32, STUNNED: 64, INKED: 128, ASLEEP: 256, SHIELDED: 512, /** coming out of the ground or over the rim: can neither hurt nor be hurt yet */ RISING: 1024, /** runs away with a bag of gold */ THIEF: 2048, WINDUP: 4096, CHARGING: 8192, CURLED: 16384, GOLDEN: 32768 } as const;
export type FoeAct = '' | 'windup' | 'charge' | 'spit' | 'summon' | 'sweep' | 'gust' | 'dive' | 'curl' | 'roar' | 'burst' | 'burrow';
export interface Foe {
  id: number; type: EnemyId; x: number; z: number; px: number; pz: number; dir: number; pdir: number; alt: number;
  hp: number; maxHp: number; scale: number; flags: number; hitT: number; bornT: number; /** distance walked, drives the legs */ walk: number; speed: number;
  act: FoeAct; actT: number; actD: number;
  /** element on somebody with a name: 0 none, 1 fire, 2 frost, 3 storm, 4 wild, 5 = takes none for a while */ mark?: number;
}

/** Things that fly or roll. They move in a straight line unless the kind says otherwise; `h` is the height above the ground. */
export type ShotKind =
  | 'arrow' | 'splitarrow' | 'wave' /* the golden wave of the letter opener */ | 'ink' | 'matches' | 'needle' | 'ball' | 'shell' | 'bead' | 'pin' | 'top' | 'scissors' | 'marble' | 'plane' | 'crane' | 'button' | 'note' | 'iron' | 'soldierball' | 'sledge' /* lies on the ground with speed 0 and h 0 */ | 'knife' | 'icewind'
  | 'spit' | 'web' | 'sting' | 'spore' /* the last four are the foes' */;
export interface Shot { id: number; kind: ShotKind; owner: number /* slot, -1 = foes */; x: number; z: number; px: number; pz: number; h: number; ph: number; dir: number; speed: number; r: number; bornT: number; life: number /* seconds in all */; evolved: boolean; crit: boolean }
/** Places where something goes on. Attached ones (`to` >= 0) follow that figure; the state carries their current place anyway. */
export type AreaKind =
  | 'fire' | 'smoke' | 'mothball' | 'frost' | 'blizzard' | 'lantern' | 'lighthouse' /* a turning beam: dir, len */ | 'lens' /* beam: dir, len, r = half width */ | 'sunmirror' | 'blot' /* draws foes in */ | 'seam' | 'thread' /* from (x,z) along dir, len */ | 'notes' /* a ring that runs outward: r grows */ | 'pinsring' /* orbiting pins: v = how many, dir = turn */ | 'glue' | 'light' /* a lit shrine */ | 'winter' | 'inkline' /* (x,z) is its middle, len the whole of it, dir the way it runs */
  | 'web' | 'spores' | 'dust' | 'lava' | 'ice' /* the last five belong to foes and arenas and hurt or slow figures */;
export interface Area { id: number; kind: AreaKind; owner: number; to: number; x: number; z: number; px: number; pz: number; r: number; dir: number; pdir: number; len: number; v: number; bornT: number; dur: number; evolved: boolean }
export type HelperKind = 'tin' | 'nutcracker' | 'drummer' | 'guard' | 'stag' | 'magpie' /* the trader */ | 'glo' | 'grim' | 'copy';
export interface Helper { id: number; kind: HelperKind; owner: number; x: number; z: number; px: number; pz: number; dir: number; pdir: number; moving: number; shotT: number; bornT: number; ttl: number }

/** glim1–3 are the glimmers of light one climbs by; the rest is found, not earned. */
export type DropKind = 'glim1' | 'glim2' | 'glim3' | 'coin' | 'purse' | 'chest' | 'goldchest' | 'jam' /* heals */ | 'magnet' /* fetches every glimmer */ | 'firework' /* clears the screen */ | 'bell' /* freezes all */ | 'sugar' /* frenzy */ | 'mushroom' /* giant */ | 'cloak' | 'lens2x' /* double */ | 'ward' /* shield */;
export interface Drop { id: number; kind: DropKind; x: number; z: number; px: number; pz: number; value: number; bornT: number; to: number /* slot it flies to, -1 */ }
export interface Crate { id: number; kind: string /* the arena decides what it looks like */; x: number; z: number; hp: number; hitT: number }
/** lamp: stand in its circle until it burns, then choose a boon. cursed: pays with a relic, calls elites. scales: gives something, takes something. fountain: heals once. stall: the magpie sells for gold. egg: opens for the one who finds all of them. */
export type ShrineKind = 'lamp' | 'cursed' | 'scales' | 'fountain' | 'stall' | 'secret';
export interface Shrine { id: number; kind: ShrineKind; x: number; z: number; r: number; state: 'idle' | 'busy' | 'done'; p: number /* 0..1 */; t: number /* seconds until it is ready again, -1 never */; by: number }

// ------------------------------------------------------------------------------------------------ choosing
export type ChoiceKind = 'weapon' | 'passive' | 'evolve' | 'relic' | 'boon' /* a buff for the rest of the night, content/boons.ts */ | 'gold' | 'heal';
export interface Choice { kind: ChoiceKind; id: string; /** the level it will have */ level: number; fresh: boolean /* not owned yet */; rarity: 0 | 1 | 2 | 3; v?: number; /** in gold (the stall); -1 = sold */ price?: number; /** the scales take something for it: `health` = share of all health (v 0.2), a weapon or passive (id) loses v levels, or gold */ take?: { kind: 'health' | 'weapon' | 'passive' | 'gold'; id?: string; v: number } }
/** `seq` numbers the hands dealt: a command that answers an old one is ignored. All players choose at the same time. */
export interface SwarmDraft { seq: number; why: 'level' | 'lamp' | 'cursed' | 'scales' | 'start' | 'stall' | 'boss' /* a curiosity the first great pest has left behind */; options: Choice[][] /* per slot */; picked: (number | null)[] /* index, -1 skipped */; t: number /* seconds left in company, -1 alone */; more: number /* hands still waiting after this one */ }
export interface ChestShow { seq: number; by: number; x: number; z: number; prizes: Choice[] /* 1, 3 or 5, handed out already */; gold: number; t: number; dur: number }
export interface ShopState { seq: number; by: number; offers: Choice[]; t: number }
export type SwarmEventId = 'rush' | 'ring' | 'thief' | 'cloud' | 'eclipse' | 'hunt' | 'rain' /* it rains glimmers */ | 'siege' | 'calm';

// ------------------------------------------------------------------------------------------------ what players send
export type SwarmCommand =
  | { t: 'dash' } | { t: 'ult' } /* = cast r without a place */ | { t: 'cast'; slot: 'a' | 'r'; /** the hand's place; missing = the game chooses */ x?: number; z?: number; /** whom it means */ id?: number }
  | { t: 'pick'; seq: number; i: number } | { t: 'reroll'; seq: number } | { t: 'banish'; seq: number; i: number } | { t: 'skip'; seq: number }
  | { t: 'use' } /* the shrine or stall within reach */ | { t: 'buy'; seq: number; i: number } | { t: 'close'; seq: number } /* chest or stall */
  | { t: 'stay' } /* after victory: stay out, endless */ | { t: 'speed'; v: number } | { t: 'ping'; x: number; z: number; kind: number }
  | { t: 'cheat'; what: string; v?: number; id?: string } /* development only */;

// ------------------------------------------------------------------------------------------------ what happened (view, sound, interface)
export type HurtSrc = WeaponId | 'ult' | 'relic' | 'burn' | 'poison' | 'event' | 'arena' | 'cast' /* the ability */ | 'react' /* two elements on a crowned one */;
export type SwarmEvent =
  /** hits are many: `n` foes at once may share one event with the sum */
  | { e: 'hit'; id: number; x: number; z: number; dmg: number; crit: boolean; src: HurtSrc; n: number }
  | { e: 'die'; id: number; type: EnemyId; x: number; z: number; dir: number; scale: number; flags: number; by: number; src: HurtSrc }
  | { e: 'fire'; by: number; weapon: WeaponId; evolved: boolean; x: number; z: number; dir: number; r: number; arc: number /* sweeps: opening in radians */; step: number /* of a chain */ }
  | { e: 'boom'; by: number; src: HurtSrc; evolved: boolean; x: number; z: number; r: number }
  | { e: 'chain'; by: number; pts: [number, number][]; evolved: boolean; /** missing = lightning */ src?: HurtSrc }
  | { e: 'drop'; id: number; kind: DropKind; x: number; z: number }
  | { e: 'pickup'; kind: DropKind; x: number; z: number; value: number; by: number }
  | { e: 'level'; level: number } | { e: 'draft'; seq: number }
  | { e: 'pick'; by: number; choice: Choice } | { e: 'evolve'; by: number; weapon: WeaponId } | { e: 'chest'; by: number; n: number; x: number; z: number }
  | { e: 'hurt'; by: number; dmg: number; x: number; z: number; from: number } | { e: 'heal'; by: number; v: number } | { e: 'shieldhit'; by: number } | { e: 'slip'; by: number } /* a blow went through Ravn and out the other side */
  | { e: 'down'; by: number; x: number; z: number } | { e: 'up'; by: number; who: number /* who helped, -1 = a second chance */; x: number; z: number } | { e: 'out'; by: number }
  | { e: 'dash'; by: number; x: number; z: number; dir: number } | { e: 'ult'; by: number; hero: HeroId; x: number; z: number; dir: number } | { e: 'cast'; by: number; hero: HeroId; slot: 'a' | 'r'; x: number; z: number; /** where it lands */ tx: number; tz: number; dir: number } | { e: 'relicfx'; by: number; id: RelicId; x: number; z: number; r: number }
  | { e: 'buff'; by: number; id: BuffId; dur: number }
  | { e: 'crate'; id: number; kind: string; x: number; z: number } | { e: 'shrine'; id: number; kind: ShrineKind; what: 'start' | 'lit' | 'lost' | 'used' }
  | { e: 'event'; id: SwarmEventId; dur: number; x: number; z: number; dir: number } | { e: 'eventend'; id: SwarmEventId; won: boolean }
  | { e: 'warn'; what: 'boss' | 'elite' | 'dawn' | 'dark'; type: EnemyId | ''; dur: number }
  | { e: 'boss'; id: number; type: EnemyId; x: number; z: number } | { e: 'bossdown'; id: number; type: EnemyId; x: number; z: number }
  | { e: 'act'; id: number; act: FoeAct; x: number; z: number; dur: number }
  /** the ground shows where it will hurt in `dur` seconds: a circle, or a lane when len > 0 */
  | { e: 'tell'; id: number; x: number; z: number; r: number; dir: number; len: number; dur: number }
  | { e: 'burst'; what: 'foe' | 'arena'; x: number; z: number; r: number }
  | { e: 'arena'; what: string; x: number; z: number; r: number; dur: number; /** lanes: heading and length */ dir?: number; len?: number } /* the arena's own trick, see StageDef.trick */
  | { e: 'phase'; phase: SwarmPhase } | { e: 'ping'; by: number; x: number; z: number; kind: number } | { e: 'denied'; by: number; why: 'gold' | 'cooldown' | 'full'; slot?: 'a' | 'r' | 'dash' }
  /** two elements have met on somebody with a name: 0 steam, 1 blast, 2 wildfire, 3 shatter, 4 iceroots, 5 seeds */ | { e: 'react'; k: number; x: number; z: number; by: number };

// ------------------------------------------------------------------------------------------------ beginning a night
/** What a player brings from the workbench: levels of permanent improvements, unlocked things. Checked by the host against the known ids and limits. */
export interface SwarmKit { meta: Record<string, number>; mastery: number /* of the chosen figure */; trait: number /* 0 none, 1..3 */; weapons: WeaponId[]; passives: PassiveId[]; relics: RelicId[] }
export interface SwarmPlayer { playerId: string; name: string; hero: HeroId; color: number; kit: SwarmKit }
export interface SwarmSetup { game: 'swarm'; stage: StageId; night: number; mode: SwarmMode; seed: number; vows: string[]; players: SwarmPlayer[] }

// ------------------------------------------------------------------------------------------------ sessions: what the page drives, alone, as host or as guest
export interface SwarmSession {
  readonly state: SwarmState; readonly slot: number; readonly isHost: boolean; /** 0..1 between the previous step and the current one */ readonly alpha: number; paused: boolean;
  setInput(m: MoveInput): void; send(c: SwarmCommand): void; update(dt: number): void; drain(): SwarmEvent[]; dispose(): void;
}
