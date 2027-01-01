/**
 * What a night sounds like (the Night Horde). Four hundred monsters and six weapons a Warden could be a wall of noise, so everything that comes in heaps is gathered first and said once:
 * hits and deaths are counted between two breaths and become one sound, louder and fuller the more they were; near things and one's own come first; and there are never more than NIGHT_VOICES at once.
 */
import type { Situation } from './arranger';
import type { Bank } from './bank';
import { clamp, smooth01 } from './dsp/core';
import { SFX } from './dsp/sfx';
import { BOSS_SFX, DEATH, keys, REACT, skin, type Effects } from './effects';
import type { Mix } from './mix';
import type { Music } from './music';
import { isBoss, type BossId } from './scores';
import { wrapAngle } from '@/core/math';
import { HERO_IDS, type EnemyId, type HeroId } from '@/sim/types';
import { BOSS_AT, CASTS } from '@/swarm/content/nights';
import { FF, type DropKind, type HelperKind, type HurtSrc, type StageId, type SwarmEvent, type SwarmEventId, type SwarmState, type WeaponId } from '@/swarm/types';

export const NIGHT_VOICES = 24;
/** seconds between two gathered hits, deaths, bangs and crits: [when it is calm, how much longer when it pours] */ const GAP = { hit: [0.075, 0.075], die: [0.06, 0.1], many: [0.14, 0.13], boom: [0.08, 0.11], crit: [0.13, 0.17], fire: [0.09, 0.09] } as const;
interface Heap { n: number; x: number; z: number; d: number; own: boolean; g: number; rate: number }
type Say = readonly [id: string, g: number, rate: number];
/** What is heard by day as well is 5 dB softer here: a weapon speaks a hundred times a minute, and there are six of them. */ const DAY = 0.56;
/** Each weapon's own small word. */
export const FIRE: Record<WeaponId, Say | null> = {
  longbow: ['bow_long', DAY, 1], opener: ['saga_sweep', DAY, 1], quill: ['rune_cast', DAY, 1], matches: ['bow_match', DAY, 1.05], needle: ['bow_needle', DAY, 1], musket: ['sw_musket', 1, 1], sledge: ['hammer_throw', DAY, 1], glo: ['glo_bite', DAY, 1], icespear: ['spear_thrust', DAY, 1], ravenknives: ['knife_throw', DAY, 1],
  mortar: ['sw_fall', 0.95, 1], globe: ['globe_pulse', 0.45, 1.1], lens: ['sw_light', 0.8, 1.3], leyden: ['leyden_zap', DAY, 1], censer: ['lav_puff', DAY, 1], toybox: ['knight_call', 0.8, 1] /* when it is taken; the knights shoot for themselves, see `helpers` */, musicbox: null /* plays notes, see below */, pins: ['pin_fan', DAY, 1], iron: ['sw_whistle', 0.95, 1], lantern: ['sw_light', 0.8, 1],
  top: ['sw_top', 1, 1], scissors: ['sw_snip', 1, 1], marbles: ['sw_marble', 1, 1], planes: ['sw_plane', 1, 1], cuckoo: ['sw_cuckoo', 0.9, 1], buttons: ['sw_button', 1, 1],
};
/** Where it ends with a bang, and what kind. */
export const BOOM: Partial<Record<HurtSrc, Say>> = {
  mortar: ['sw_burst', 1, 1], iron: ['iron_slam', 0.8, 1], quill: ['ink_splash', 0.7, 0.9], matches: ['sw_boom', 0.45, 1.2], globe: ['frost_burst', DAY, 1], needle: ['evo_zip', DAY, 1], leyden: ['static_pulse', DAY, 1], musicbox: ['sw_light', 1, 1.3], toybox: ['titan_hit', DAY, 1.2], censer: ['lav_puff', 0.8, 0.75],
  buttons: ['coin_rain', 0.5, 1], opener: ['saga_seam', DAY, 1], lantern: ['sw_light', 1.1, 0.75], sledge: ['hammer_home', 0.8, 1], event: ['lamp_flare', 0.8, 1.1],
};
/** a sapper goes up, whoever lit him */ const KEG: Say = ['bang', 0.75, 1.1];
/** Where the one ability comes down. */
export const LANDS: Record<HeroId, Say> = { linnea: ['root_land', 0.6, 1], saga: ['cast_saga_a', 0.3, 1.1], rune: ['ink_splash', 0.6, 0.9], tinn: ['sw_boom', 0.6, 1.1], flint: ['flareup', 0.7, 1], naal: ['evo_zip', 0.6, 1], tora: ['hammer_down', 0.7, 1], embla: ['glo_bite', 0.9, 0.9], ylva: ['leap_land', 0.8, 1], ravn: ['knife_throw', 0.6, 0.9] };
/** What a blow of it sounds like on whoever gets it. '' = has been heard already; what is missing here sounds like the one who is hit. */
const HIT: Partial<Record<HurtSrc, string>> = { opener: 'hit_blade', scissors: 'hit_blade', sledge: 'hammer_hit', quill: 'ink_land', globe: 'hit_frost', leyden: 'hit_spark', buttons: 'sw_button', marbles: 'sw_marble', pins: 'thorn', glo: '', cuckoo: '', mortar: '', iron: '', lens: '', burn: '', poison: '', censer: '', arena: '', lantern: '', musicbox: '', cast: '', react: '' };
/** A use that is not like the others (`step`, see docs/swarm-arms.md). */
const STEP: Record<string, Say> = { opener3: ['saga_chop', DAY, 1], musket1: ['sw_musket', 0.85, 1.15], globe2: ['frost_burst', DAY, 1.1], cuckoo9: ['sw_cuckoo', 1.15, 0.75], buttons1: ['coin_drop', 0.9, 0.8], glo2: ['glo_spit', DAY, 1], glo3: ['glo_spit', 0.4, 0.8] };
const HAPPENS: Partial<Record<SwarmEventId, Say>> = { rush: ['evo_hooves', 1.1, 1.1], ring: ['boss_stir', 0.8, 1.2], thief: ['thief_grab', 1, 1], cloud: ['mech_wings', 0.9, 1.2], eclipse: ['boss_stir', 1, 0.9], hunt: ['evo_hooves', 1, 0.9], siege: ['drum_roll', 1.2, 1], calm: ['lav_puff', 0.8, 0.8] };
/** What an island does by itself: [effect, how loud, how fast, when]. */
const TRICK: Record<string, readonly [string, number, number, number][]> = {
  hay: [['mech_fire', 0.9, 1.1, 0], ['mech_stone', 0.55, 1.15, 0.1]], gust: [['mech_groan', 0.9, 1, 0], ['mech_wind', 1.1, 1, 0.3]], sandwall: [['mech_voice', 0.9, 1, 0], ['mech_sand', 1.1, 1, 0.1], ['mech_wind', 0.5, 1, 0.3]], train: [['mech_growl', 0.9, 1, 0], ['mech_pass', 0.9, 1, 0.7]], geyser: [['mech_snort', 0.9, 1.1, 0], ['mech_fire', 0.8, 1.1, 0.15], ['sw_boom', 0.7, 0.85, 0.18]],
};
/** What comes out of whom when he strikes for himself: bow strings, teeth. The stone guard's blow is a bang, Glo's are told one by one, and a copy has no voice of its own. */
const HELPS: Partial<Record<HelperKind, Say>> = { tin: ['bow_long', 0.3, 1.3], drummer: ['bow_long', 0.3, 1.2], guard: ['bow_long', 0.3, 1.2], grim: ['grim_bite', DAY, 1] };
/** and how he arrives */
const COMES: Partial<Record<HelperKind, Say>> = { tin: ['knight_call', 0.8, 1], nutcracker: ['stone_up', 0.6, 1.1], drummer: ['knight_call', 0.8, 0.75], guard: ['knight_call', 0.7, 1], glo: ['glo_chirp', 0.8, 1], grim: ['grim_bite', 0.5, 0.9] };
const GOOD = new Set<DropKind>(['sugar', 'mushroom', 'cloak', 'lens2x', 'ward']);
/** the tiny ones are half as loud in the crowd */ const TINY = new Set<EnemyId>(['silverfish', 'dustling', 'spiderling']);

export class Night {
  private stage: StageId = 'meadow'; private hits = new Map<string, Heap>(); private booms = new Map<string, Heap>(); private pour = 0; private boomT = 0; private crits = 0; private critAt = { x: 0, z: 0 }; private dead: { type: keyof typeof DEATH; x: number; z: number; d: number; scale: number }[] = []; private hitT = 0; private dieT = 0; private loopT = 0; private duckT = 0; private roared = -9; private smooth = 0.05; private gone = -1; private frenzy = false; private climb = { n: 0, t: -9, next: 0 }; private hp = 1; private foreseen = 0; private dawned = false; private toys = new Map<number, number>(); private feet = { x: 0, z: 0, d: 0 };
  /** what is in the air that nobody tells of: tops that bounce, hammers on their way back, cranes */ private air = new Map<number, { kind: string; dir: number; n: number; x: number; z: number; owner: number }>(); private cranes = 0; private homed = -9; private breath = -9; private kinds = new Map<number, EnemyId>(); private reach = new Map<number, number>(); private known = new Set<string>(); private can = { a: true, r: 0 };
  sit: Situation = { mode: 'build', intensity: 0.05, night: 0.4 };
  constructor(private readonly mix: Mix, private readonly bank: Bank, private readonly music: Music, private readonly fx: Effects) {}

  /** What a night needs, the most likely first; nothing of it depends on the island but its own trick. */
  static needs(stage: StageId): string[] { return [...new Set([...Night.first(), ...Night.common(stage), ...HERO_IDS.flatMap(Night.warden), ...Object.values(BOSS_SFX), /* and what comes with whoever needs it */ 'loop_bats', 'loop_burner', 'loop_fuse'])].filter((k) => SFX[k]); }
  private static first(): string[] { return ['hit_hide', 'hit_wisp', 'hit_soft', 'hit_stone', 'hit_crit', 'die_yelp', 'die_blop', 'die_wisp', 'die_flap', 'die_crumble', 'sw_many', 'sw_hurt', 'step', 'dash', 'ui_page', 'ui_card', 'ui_pin', 'ui_stamp', 'ui_dial', 'ab_wait', 'coin_drop', 'sw_jar']; }
  private static common(stage: StageId): string[] {
    const said = (r: object): string[] => Object.values(r).flatMap((s: Say | null) => (s ? [s[0]] : [])), rest = ['loop_swarm', 'loop_skitter', 'loop_wings', 'loop_fire', 'loop_lens', 'loop_legs', 'loop_hawk', 'die_heavy', 'die_spore', 'damp', 'sw_crane', 'spear_tip', 'sw_boom', 'sw_chest', 'sw_down', 'shield_break', 'spawn_big', 'boss_stir', 'boss_land', 'die_boss', 'cutin', 'magnet', 'evo_keg', 'mech_warn', 'bang', 'split', 'spit', 'lamp_up', 'fire_lick', 'ab_great', ...REACT, 'hearth_out', 'king_laugh', 'wyvern_cry', 'iron_throw', 'evo_hooves'];
    return [...said(FIRE), ...said(BOOM), ...said(STEP), ...Object.values(HIT).filter((k) => k), ...said(HELPS), ...said(COMES), ...rest, ...said(HAPPENS), ...(TRICK[{ meadow: 'hay', pines: '', fells: 'gust', dunes: 'sandwall', cinders: 'geyser', attic: 'train' }[stage]] ?? []).map((q) => q[0]), ...Object.keys(SFX).filter((k) => k.startsWith('ui_'))];
  }
  private static warden(h: HeroId): string[] { return [`cast_${h}_a`, `cast_${h}_r`, LANDS[h][0], ...(h === 'tinn' ? ['step_tin'] : h === 'tora' ? ['hammer_throw', 'hammer_catch'] : h === 'ravn' ? ['knife_back'] : [])]; }
  prepare(stage: StageId): void {
    this.stage = stage; this.hits.clear(); this.booms.clear(); this.pour = 0; this.dead = []; this.crits = 0; this.smooth = 0.05; this.gone = -1; this.frenzy = false; this.foreseen = 0; this.dawned = false; this.toys.clear(); this.climb = { n: 0, t: -9, next: 0 }; this.roared = -9; this.sit = { mode: 'build', intensity: 0.05, night: 0.4 };
    this.air.clear(); this.kinds.clear(); this.reach.clear(); this.known.clear(); this.can = { a: true, r: 0 }; this.fx.under = null; const want = (ids: string[], p: number): void => this.bank.want(ids.filter((k) => SFX[k]).flatMap(keys), p); want(Night.first(), 3); want(Night.common(stage), 4); want((CASTS[stage]?.bosses ?? []).flatMap((b) => BOSS_SFX[b] ?? []), 6);
  }
  /** the Wardens of this night, and whoever joins them */
  private meet(s: SwarmState): void { for (const h of s.heroes) if (!this.known.has(h.hero)) { this.known.add(h.hero); this.bank.want(Night.warden(h.hero).filter((k) => SFX[k]).flatMap(keys), 4); this.fx.melodies(h.hero); } }

  /** how hard it pours, 0..1 */ private get k(): number { return 1 - Math.exp(-this.pour / 70); }
  private gap(of: keyof typeof GAP): number { return GAP[of][0] + GAP[of][1] * this.k; }
  private heap(m: Map<string, Heap>, id: string, x: number, z: number, n: number, own: boolean, g = 1, rate = 1): void {
    const L = this.fx.listener, d = Math.hypot(x - L.x, z - L.z), h = m.get(id); this.pour += Math.min(4, n); if (!h) { m.set(id, { n, x, z, d, own, g, rate }); return; } h.n += n; if (own && !h.own || own === h.own && d < h.d) { h.d = d; h.x = x; h.z = z; h.own = own; h.g = g; h.rate = rate; }
  }
  /** one's own first, then the near and the many */
  private top(m: Map<string, Heap>): [string, Heap] { const w = (h: Heap): number => (h.own ? 3 : 1) * h.n ** 0.5 / (1 + h.d * 0.1); const r = [...m].sort((a, b) => w(b[1]) - w(a[1]))[0]; m.clear(); return r; }

  events(ev: readonly SwarmEvent[], s: SwarmState, slot: number): void {
    const { fx, music, mix } = this, L = fx.listener, now = mix.now, mine = (by: number): boolean => by === slot, who = (by: number): number => (mine(by) ? 1 : by < 0 ? 0.8 : 0.42), chord = (lo: number, n: number): number[] => music.chordTones(now, lo, n), run = (ks: number[], lo: number, gap: number, v: number, inst: 'kalimba' | 'glock' | 'harp' | 'crystal' = 'kalimba', x?: number, z?: number): void => { const c = music.safe(music.tonic(lo), 9); ks.forEach((k, i) => fx.tone(inst, c[k], i * gap, v, x, z, 0.35)); };
    for (const e of ev) switch (e.e) {
      case 'hit': { const own = HIT[e.src]; if (own === '') break; let [id, rate, g] = own ? [own, 1, 1] : skin(this.kinds.get(e.id) ?? 'beetle'); if (e.src === 'icespear' && this.atTip(s, e.x, e.z)) { id = 'spear_tip'; rate = g = 1; } else if (e.src === 'ravenknives' && fx.ok('sw_back', 0.05) && this.behind(s, e.id)) { id = 'knife_back'; rate = 1; g = DAY; } this.heap(this.hits, id, e.x, e.z, Math.max(1, e.n), false, g, rate); if (e.crit) { this.crits++; this.critAt = e; } break; }
      case 'die': { const d = Math.hypot(e.x - L.x, e.z - L.z); this.pour += 2; if (this.dead.length < 200) this.dead.push({ type: e.type, x: e.x, z: e.z, d, scale: e.scale }); if (e.flags & FF.THIEF) fx.play('coin_rain', { x: e.x, z: e.z, prio: 2 }); break; }
      case 'fire': this.fire(e, who(e.by), mine(e.by)); break;
      case 'boom': { if (e.src === 'sledge' && e.evolved) this.homed = now; const [id, g, rate] = (e.src === 'cast' ? LANDS[s.heroes[e.by]?.hero] : e.src === 'event' && e.r < 5 ? KEG : BOOM[e.src]) ?? ['sw_boom', 0.9, clamp(1.35 - 0.09 * e.r, 0.75, 1.25)]; this.heap(this.booms, id, e.x, e.z, 1, mine(e.by), g * (0.35 + 0.65 * who(e.by)) * (e.evolved ? 1.1 : 1), rate * (e.evolved ? 0.92 : 1)); break; }
      case 'chain': { const p = e.pts[0]; if (p) fx.play(e.src === 'needle' ? 'evo_zip' : 'leyden_zap', { x: p[0], z: p[1], g: DAY * who(e.by), rate: 1 + 0.015 * e.pts.length, prio: mine(e.by) ? 1 : 0 }); break; }
      case 'drop': if (e.kind === 'chest' || e.kind === 'goldchest') run([0, 2, 4], 74, 0.08, 0.45, 'glock', e.x, e.z); break;
      case 'pickup': this.pickup(e, who(e.by), run); break;
      case 'level': if (fx.ok('sw_level', 0.6)) music.levelUp(e.level); break;
      case 'draft': fx.play('ui_page', { prio: 3, delay: 0.12, send: 0.05 }); break;
      case 'pick': if (mine(e.by)) { /* wood and leather for what is hung on the belt, a stamp for what one fights with, strings for what is given */ const k = e.choice.kind; fx.play(k === 'weapon' ? 'ui_stamp' : 'ui_pin', { prio: 3, send: 0.05 }); const w = k === 'weapon' ? FIRE[e.choice.id as WeaponId] : null; if (w) fx.play(w[0], { prio: 2, delay: 0.16, g: w[1] * 1.3, rate: w[2] }); else if (k === 'relic' || k === 'boon') run([0, 2, 4, 5], 57, 0.07, 0.5, 'harp'); else if (e.choice.kind === 'gold') fx.play('coin_drop', { prio: 2 }); } break;
      case 'evolve': if (mine(e.by)) { fx.play('lamp_up', { prio: 3, vary: 0, g: 0.7, send: 0.4 }); music.evolve(); } else run([0, 2, 4, 6], 69, 0.07, 0.4, 'crystal'); break;
      case 'chest': { const dur = Math.max(1.4, s.chest?.dur || 2.5); fx.play('sw_chest', { prio: 3, vary: 0.2, send: 0.25, g: mine(e.by) ? 1 : 0.6 }); music.prizes(e.n, dur); break; }
      case 'hurt': { const h = s.heroes[e.by], heavy = h ? clamp(e.dmg / Math.max(1, h.maxHp) * 6, 0, 1) : 0.4; fx.play('sw_hurt', { x: e.x, z: e.z, g: (0.62 + 0.45 * heavy) * (mine(e.by) ? 1 : 0.4), rate: 1.1 - 0.16 * heavy, prio: mine(e.by) ? 3 : 1, vary: 1 }); if (mine(e.by) && heavy > 0.6) mix.duck(-4, 0.2, 0.7, 0.02); break; }
      case 'heal': if (mine(e.by) && e.v >= 4 && fx.ok('sw_heal', 1.2)) run([0, 2, 3], 72, 0.09, 0.36); break;
      case 'shieldhit': if (fx.ok('sw_ward', 0.18)) fx.play('shield_break', { g: 0.55 * who(e.by), rate: 1.35, prio: 2 }); break;
      case 'slip': { const h = s.heroes[e.by]; if (h) fx.play('knife_back', { x: h.x, z: h.z, g: 0.42 * who(e.by), rate: 0.9, prio: mine(e.by) ? 2 : 0 }); break; }
      case 'down': fx.play('sw_down', { x: e.x, z: e.z, prio: 3, g: 0.5 + 0.5 * who(e.by), send: 0.3 }); mix.duck(mine(e.by) ? -10 : -5, 1.2, 2.2, 0.03); run([4, 2, 1, 0], 62, 0.16, mine(e.by) ? 0.62 : 0.42, 'harp'); break;
      case 'up': fx.play('sw_light', { x: e.x, z: e.z, prio: 3, g: 1.2, rate: 0.9 }); run([0, 2, 3, 5, 7], 62, 0.075, 0.6, 'harp'); if (mine(e.by) || mine(e.who)) music.chime(4, 0.36, 0.5, 'crystal'); break;
      case 'out': run([2, 1, 0], 60, 0.24, 0.5, 'harp'); break;
      case 'dash': fx.play('dash', { x: e.x, z: e.z, g: who(e.by), prio: mine(e.by) ? 2 : 0 }); break;
      case 'ult': if (mine(e.by)) fx.play('cutin', { prio: 3, send: 0.2, vary: 0.2, g: 0.8 }); mix.duck(-5, 1, 1.8); break; // what she does comes with the cast
      case 'cast': {
        const g = 0.4 + 0.6 * who(e.by), own = mine(e.by), home = Math.hypot(e.tx - e.x, e.tz - e.z); if (own) this.can.a = false;
        if (e.slot === 'r') { fx.play(`cast_${e.hero}_r`, { x: e.x, z: e.z, delay: own ? 0.087 : 0, g, prio: 3, send: 0.35, vary: 0.2 }); if (own) fx.ult(e.hero); break; }
        const h = s.heroes[e.by], back = e.hero === 'tora' && !!h && Math.hypot(h.x - e.tx, h.z - e.tz) < 0.3 && home > 0.5; fx.play(back ? 'hammer_throw' : `cast_${e.hero}_a`, { x: e.x, z: e.z, g: 0.75 * g, prio: own ? 2 : 1, vary: 0.6 }); break;
      }
      case 'react': { const id = REACT[e.k]; if (id) fx.play(id, { x: e.x, z: e.z, g: 0.5 * (0.5 + 0.5 * who(e.by)), bus: 'react', vary: 1.6 }); break; }
      case 'relicfx': if (mine(e.by) && fx.ok('sw_relic', 0.35)) { const c = chord(81, 3); fx.tone('crystal', c[0], 0, 0.42, e.x, e.z, 0.4); fx.tone('glock', c[1], 0.07, 0.34, e.x, e.z, 0.5); if (e.r > 3) fx.play('sw_boom', { x: e.x, z: e.z, g: 0.7 }); } break;
      case 'buff': if (mine(e.by)) { run(e.id === 'giant' ? [0, 1, 2] : e.id === 'cloak' ? [4, 2, 5] : [0, 2, 4, 6], e.id === 'giant' ? 50 : 67, 0.055, 0.5, e.id === 'giant' ? 'harp' : 'crystal'); if (e.id === 'giant') fx.play('spawn_big', { prio: 2, g: 0.8, rate: 1.1 }); else fx.play('sw_light', { prio: 2, rate: e.id === 'frenzy' || e.id === 'haste' ? 1.33 : 1 }); } break;
      case 'crate': fx.play('sw_jar', { x: e.x, z: e.z, prio: 1, vary: 3, rate: this.stage === 'meadow' ? 0.8 : 1 }); break;
      case 'shrine': {
        if (e.what === 'start') { fx.play('mech_warn', { g: 0.45 }); break; } if (e.what === 'lost') { run([2, 1, 0], 64, 0.15, 0.4, 'harp'); break; } if (e.what === 'used') { fx.play('coin_drop', { prio: 2 }); run([0, 3], 60, 0.1, 0.45, 'harp'); break; }
        // a flame catches, and three notes go up; where there was a curse on it they go down first, and then back
        fx.play('fire_lick', { prio: 3, g: 1.1 }); fx.play('lamp_up', { prio: 3, g: 0.45, vary: 0, send: 0.4, delay: 0.1 }); if (e.kind === 'cursed') run([4, 2, 0, 2, 4], 62, 0.16, 0.6, 'harp'); else run([0, 2, 4], 62, 0.12, 0.65, 'harp'); break;
      }
      case 'event': this.happens(e, run); break;
      case 'eventend': if (e.won) { music.chime(6, 0.05, 0.55, 'harp'); music.chime(4, 0.3, 0.45); } else if (e.id !== 'calm' && e.id !== 'rain' && e.id !== 'cloud' && e.id !== 'eclipse') run([3, 1, 0], 60, 0.15, 0.4, 'harp'); break;
      case 'warn':
        if (e.what === 'boss') { if (isBoss(e.type)) music.entrance(e.type, e.dur); mix.hush(-7, Math.max(0.5, e.dur - 0.2)); fx.play('boss_stir', { prio: 3, delay: Math.max(0.1, e.dur - 3.7), send: 0.15, cut: 1500, g: 0.8, vary: 0.4 }); }
        else if (e.what === 'elite') { fx.play('spawn_big', { prio: 2, g: 0.8 }); const k = music.tonic(50); fx.tone('horn', k, 0.05, 0.5); fx.tone('horn', k + 7, 0.3, 0.55); } else if (e.what === 'dark') { fx.play('boss_stir', { prio: 3, g: 0.8, cut: 1200, rate: 0.9 }); mix.duck(-5, 1.4, 2.5); } else run([0, 4, 2, 5], 60, 0.3, 0.6, 'harp'); break;
      case 'boss': { const b = BOSS_SFX[e.type]; this.roared = now; fx.play('boss_land', { x: e.x, z: e.z, prio: 3, send: 0.35, vary: 0 }); if (b) { mix.duck(-4, 1.1, 1.6); fx.play(b, { x: e.x, z: e.z, prio: 3, delay: 0.22, send: 0.3, vary: 0, g: 0.6 }); } break; }
      case 'bossdown': fx.play('die_boss', { x: e.x, z: e.z, prio: 3, vary: 0.5 }); mix.duck(-9, 1.4, 2.4); music.chime(6, 0.9, 0.55); break;
      case 'act': this.act(e, s); break;
      case 'tell': if (Math.hypot(e.x + Math.sin(e.dir) * e.len / 2 - L.x, e.z + Math.cos(e.dir) * e.len / 2 - L.z) < e.r + e.len / 2 + 2.5 && fx.ok('sw_tell', 0.9)) /* only what is meant for oneself */ fx.play('mech_warn', { x: e.x, z: e.z, g: 0.42, rate: e.dur < 0.9 ? 1.5 : 1, prio: 1 }); break;
      case 'burst': fx.play(e.what !== 'foe' ? 'sw_boom' : e.r < 2 ? 'die_spore' : 'bang', { x: e.x, z: e.z, g: 0.9, rate: clamp(1.3 - 0.07 * e.r, 0.75, 1.2), prio: 1 }); break;
      case 'arena': this.trick(e.what, e.x, e.z, e.dur); break;
      case 'phase': if (e.phase === 'victory') { this.dawned = true; music.dawn(); fx.silence(); } else if (e.phase === 'play' && this.dawned) { this.dawned = false; music.setScene(`night-${s.stage}`); /* they are staying */ } else if (e.phase === 'defeat') { fx.silence(); fx.play('sw_down', { prio: 3, g: 0.7, rate: 0.85 }); fx.play('hearth_out', { prio: 3, g: 0.8, send: 0.4 }); music.defeat(); } break;
      case 'ping': run([[0, 2], [2, 0], [0, 0], [2, 4]][e.kind & 3], 81, 0.13, 0.7, 'glock', e.x, e.z); break;
      case 'denied': if (!mine(e.by)) break; if (e.slot || e.why === 'cooldown') { if (fx.ok('sw_wait', 0.4)) fx.play('ab_wait', { prio: 3, soft: true }); } else fx.play('ui_denied', { prio: 3 }); break;
    }
  }
  private fire(e: Extract<SwarmEvent, { e: 'fire' }>, g: number, own: boolean): void {
    const { fx, music, mix } = this, p = { x: e.x, z: e.z }, prio = own ? 1 : 0;
    if (e.weapon === 'musicbox') { /* a harp of light */ if (!fx.ok('sw_note', 0.11)) return; const c = music.chordTones(mix.now, e.evolved ? 57 : 62, 6), at = (k: number): number => Math.min(96, c[k % 6]), i = e.step * 2 + (this.climb.n & 1); fx.tone('harp', at(i), 0, (e.evolved ? 0.62 : 0.52) * g, p.x, p.z, 0.35); fx.tone('crystal', at(i) + (at(i) < 88 ? 12 : 0), 0.03, 0.3 * g, p.x, p.z, 0.4); if (e.evolved) fx.tone('harp', at(i + 2), 0.07, 0.42 * g, p.x, p.z, 0.35); return; }
    if (e.weapon === 'icespear') this.reach.set(e.by, e.r); if (e.weapon === 'glo' && e.evolved && e.step === 3) this.breath = mix.now + 0.9;
    // while time stands still nothing else is as loud as the bell, until its last stroke
    if (e.weapon === 'cuckoo' && e.evolved) { if (e.step === 9) fx.under = null; else { fx.under = { until: mix.now + 1.3, but: 'sw_cuckoo', g: 0.4 }; mix.duck(-8, 1.1, 0.6, 0.05); } }
    if (!fx.ok(`sw_f_${e.weapon}${own ? '' : '_'}`, e.weapon === 'censer' ? 0.9 : this.gap('fire') * (own ? 1 : 2))) return; let say = FIRE[e.weapon]; if (e.step) say = STEP[`${e.weapon}${e.step}`] ?? say; if (!say) return;
    const [id, v, rate] = say, o = { ...p, g: v * g * (e.evolved ? 1.08 : 1) * (1 - 0.3 * this.k), rate: rate * (e.evolved ? 0.9 : 1), prio }; fx.play(id, { ...o, delay: e.weapon === 'mortar' ? 0.25 : 0 }); if (e.weapon === 'scissors' && own) fx.play(id, { ...o, g: o.g * 0.7, rate: o.rate * 1.26, delay: 0.72 }); // home again, a third higher
  }
  /** the last stretch of the spear is where it bites */
  private atTip(s: SwarmState, x: number, z: number): boolean { for (const h of s.heroes) { const r = this.reach.get(h.id); if (r && h.state === 'alive') { const d = Math.hypot(x - h.x, z - h.z); if (d > r - 1.5 && d < r + 1.2) return true; } } return false; }
  private behind(s: SwarmState, id: number): boolean { const m = s.foes.find((f) => f.id === id); return !!m && s.heroes.some((h) => h.hero === 'ravn' && Math.abs(wrapAngle(Math.atan2(m.x - h.x, m.z - h.z) - m.dir)) < 1.3); }
  /** Glimmers climb a ladder; whoever stops to breathe begins at the bottom again. However many come at once, only one is heard every fifteenth of a second. */
  private pickup(e: Extract<SwarmEvent, { e: 'pickup' }>, g: number, run: (ks: number[], lo: number, gap: number, v: number, inst?: 'kalimba' | 'glock' | 'harp' | 'crystal', x?: number, z?: number) => void): void {
    const { fx, music, mix } = this, now = mix.now, k = this.climb, at = { x: e.x, z: e.z };
    if (e.kind === 'glim1' || e.kind === 'glim2' || e.kind === 'glim3') {
      if (now - k.t > 0.85) k.n = 0; k.t = now; if (now < k.next) return; const big = e.kind !== 'glim1', n = k.n++; k.next = now + 0.062 + Math.min(0.03, n * 0.0006); const S = music.safe(music.tonic(74), 13), i = n < 13 ? n : 8 + ((n * 3) % 5); fx.tone('button', Math.min(100, S[i]), 0, (big ? 0.62 : 0.46) * (0.45 + 0.55 * g) * (n > 20 ? 0.75 : 1), e.x, e.z, 0.14); if (big || (n > 0 && n % 8 === 0)) fx.tone('glock', Math.min(98, S[i] + (S[i] > 86 ? 0 : 12)), 0.01, e.kind === 'glim3' ? 0.42 : 0.26, e.x, e.z, 0.35); return;
    }
    if (e.kind === 'coin') fx.play('coin_drop', { ...at, g: 0.7 * g, rate: 1.1 }); else if (e.kind === 'purse') { fx.play('coin_rain', { ...at, g: 0.65 * g, prio: 2 }); run([0, 2, 4], 74, 0.06, 0.45 * g, 'glock'); } else if (e.kind === 'jam') run([0, 1, 2, 4], 67, 0.08, 0.5 * g); else if (e.kind === 'magnet') fx.play('magnet', { ...at, prio: 2, g: 0.6 + 0.5 * g });
    else if (e.kind === 'firework') { fx.play('evo_keg', { ...at, prio: 3, g: 1.1 }); fx.play('lamp_flare', { ...at, prio: 3, g: 0.7, delay: 0.08, rate: 1.15 }); mix.duck(-5, 0.6, 1.4, 0.02); } else if (e.kind === 'bell') { [0, 0.5].forEach((d, n) => fx.tone('bell', Math.max(60, music.tonic(60)), d, 0.95 - 0.35 * n, undefined, undefined, 0.7)); fx.play('frost_burst', { ...at, prio: 2, delay: 0.05 }); } else if (GOOD.has(e.kind)) fx.play('ui_pin', { prio: 2 });
  }
  private happens(e: Extract<SwarmEvent, { e: 'event' }>, run: (ks: number[], lo: number, gap: number, v: number, inst?: 'kalimba' | 'glock' | 'harp' | 'crystal') => void): void {
    const say = HAPPENS[e.id]; if (say) this.fx.play(say[0], { prio: 3, g: say[1], rate: say[2], send: 0.3, vary: 0.3 }); if (e.id === 'rush' || e.id === 'siege' || e.id === 'hunt' || e.id === 'ring') this.music.waveHorn(e.id === 'hunt'); if (e.id === 'rain') { run([8, 7, 5, 6, 4, 5, 3, 2], 74, 0.09, 0.42, 'glock'); } else if (e.id === 'calm') run([0, 2, 4, 2], 67, 0.2, 0.42); else if (e.id === 'eclipse') this.mix.duck(-7, 1.6, 3);
  }
  private act(e: Extract<SwarmEvent, { e: 'act' }>, s: SwarmState): void {
    const { fx, mix } = this, f = s.foes.find((q) => q.id === e.id), boss = !!f && !!(f.flags & FF.BOSS), p = { x: e.x, z: e.z, prio: boss ? 2 : 0 }, g = boss ? 1.2 : 0.7, roar = f && BOSS_SFX[f.type]; if (!boss && !fx.ok('sw_act_' + e.act, 0.22)) return;
    switch (e.act) { case 'windup': if (f?.type === 'sapper') break; /* his match is heard as long as it burns */ fx.play('spawn_big', { ...p, g: 0.85 * g, rate: boss ? 1 : 1.25 }); break; case 'charge': case 'dive': case 'sweep': fx.play('iron_throw', { ...p, g: 1.2 * g, rate: e.act === 'sweep' ? 0.85 : 1.15 }); if (f?.type === 'mouse') fx.play('king_laugh', p); else if (f?.type === 'wyvern') fx.play('wyvern_cry', p); break; case 'spit': fx.play('spit', { ...p, g }); break; case 'summon': fx.play('split', { ...p, g, rate: 0.8 }); break; case 'gust': fx.play('dash', { ...p, g: 1.4 * g, rate: 0.7 }); break; case 'burst': fx.play('mech_warn', { ...p, g: 0.4, rate: 1.5 }); break; case 'burrow': fx.play('sw_many', { ...p, g: 0.8, rate: 0.7 }); break;
      case 'roar': if (roar && mix.now - this.roared > 4) { this.roared = mix.now; fx.play(roar, { ...p, g: 0.75, prio: 3, rate: 1.1, send: 0.3 }); mix.duck(-6, 0.9, 2); } break; default: break; }
  }
  /** what the arena does by itself */
  private trick(what: string, x: number, z: number, dur: number): void {
    const { fx, music, mix } = this, o = { prio: 3, send: 0.3, vary: 0.3 }; if (!fx.ok('sw_trick', what === 'geyser' ? 0.3 : 0.6)) return;
    if (what === 'bell') { const k = Math.max(60, music.tonic(60)); [0, 1.4, 2.8].filter((d) => d < dur + 1).forEach((d, n) => fx.tone('bell', k, d, 1 - 0.2 * n, x, z, 0.8)); mix.duck(-5, 1.6, 2); return; }
    const here = what === 'hay' || what === 'geyser'; for (const [id, g, rate, delay] of TRICK[what] ?? [['sw_boom', 0.9, 1, 0]]) fx.play(id, { ...o, ...(here || id === 'mech_pass' ? { x, z } : {}), g, rate, delay });
  }

  /** Once a frame: say what has been gathered, follow the crowd, and tell the band how things stand. Returns how much of the boss is gone, -1 = none. */
  update(s: SwarmState, dt: number, slot: number): number {
    const { fx, mix } = this, L = fx.listener, now = mix.now, over = s.phase === 'victory' || s.phase === 'defeat'; if (over) { this.hits.clear(); this.booms.clear(); this.dead.length = 0; return -1; }
    this.hitT -= dt; this.dieT -= dt; this.boomT -= dt; this.pour *= Math.exp(-dt / 0.9); const k = this.k, gentle = 0.9 - 0.32 * k; // the harder it pours, the softer each drop
    if (this.crits && fx.ok('sw_crit', this.gap('crit'))) { fx.play('hit_crit', { x: this.critAt.x, z: this.critAt.z, prio: 1, g: (0.7 + 0.08 * Math.min(3, this.crits)) * gentle }); this.crits = 0; }
    if (this.boomT <= 0 && this.booms.size) { this.boomT = this.gap('boom'); const [id, h] = this.top(this.booms); fx.play(id, { x: h.x, z: h.z, g: h.g * gentle * Math.min(1.2, 0.85 + 0.08 * Math.log2(h.n)), rate: h.rate, prio: h.own ? 1 : 0, vary: 1.8 }); }
    if (this.hitT <= 0 && this.hits.size) { this.hitT = this.gap('hit'); const [id, h] = this.top(this.hits); fx.play(id, { x: h.x, z: h.z, g: Math.min(1.1, 0.55 + 0.14 * Math.log2(h.n)) * gentle, prio: 0, vary: 3 }); }
    if (this.dieT <= 0 && this.dead.length) { this.dieT = this.gap('die'); const D = this.dead.sort((a, b) => a.d - b.d), n = D.length, one = D[0]; if (n >= 5) { let x = 0, z = 0; for (const q of D) { x += q.x; z += q.z; } fx.play('sw_many', { x: x / n, z: z / n, g: Math.min(1.25, 0.55 + 0.15 * Math.log2(n)) * gentle, prio: 1, vary: 2.5 }); this.dieT = this.gap('many'); } for (const q of n >= 5 ? [one] : D.slice(0, 2)) { const [id, rate, g] = DEATH[q.type]; if (id === 'die_boss') continue; const big = q.scale > 1.3; fx.play(big ? 'die_heavy' : id, { x: q.x, z: q.z, rate: (big ? 1.15 : rate) / Math.sqrt(Math.max(1, q.scale)), g: 0.85 * g * gentle, prio: big ? 1 : 0, vary: 3 }); } D.length = 0; }
    this.duckT -= dt; if (this.duckT <= 0) { this.duckT = 0.25; if (fx.busy > 13) mix.duck(-2.5, 0.35, 0.8, 0.12); }
    const me = s.heroes[slot]; if (me && me.state === 'alive') { const f = this.feet, d = Math.hypot(me.x - f.x, me.z - f.z); f.x = me.x; f.z = me.z; if (d < 1.5 && me.dashT <= 0) f.d += d; if (f.d > 2.1) { f.d = 0; if (k < 0.75) fx.play(me.hero === 'tinn' ? 'step_tin' : 'step', { x: me.x, z: me.z, prio: 0, send: 0.02, g: 0.8 - 0.55 * k, vary: 3 }); } this.hp = clamp(me.hp / Math.max(1, me.maxHp), 0, 1); }
    this.loopT -= dt; if (this.loopT <= 0) {
      this.loopT = 0.12; const A = { all: [0, 0, 0, 0], wing: [0, 0, 0, 0], legs: [0, 0, 0, 0], hawk: [0, 0, 0, 0], fire: [0, 0, 0, 0], lens: [0, 0, 0, 0], bats: [0, 0, 0, 0], burner: [0, 0, 0, 0], fuse: [0, 0, 0, 0] }, put = (a: number[], x: number, z: number, w: number): void => { const k = w / (1 + ((x - L.x) ** 2 + (z - L.z) ** 2) / 90); a[0] += k; a[1] += x * k; a[2] += z * k; }, at = (a: number[]): [number, number] => (a[0] > 1e-3 ? [L.x + (a[1] / a[0] - L.x) * 0.5, L.z + (a[2] / a[0] - L.z) * 0.5] : [L.x, L.z]), soft = (n: number, k: number): number => 1 - Math.exp(-n / k);
      this.kinds.clear(); for (const f of s.foes) { this.kinds.set(f.id, f.type); fx.pest(f.type, 5); if (f.flags & (FF.FROZEN | FF.STUNNED | FF.ASLEEP | FF.RISING)) continue; if (f.type === 'centipede' || f.type === 'spider') put(A.legs, f.x, f.z, clamp(f.speed / 3, 0.3, 1.4)); else if (f.type === 'hawkmoth') put(A.hawk, f.x, f.z, 1); else if (f.type === 'bats') put(A.bats, f.x, f.z, 1); else if (f.type === 'balloon') put(A.burner, f.x, f.z, 1); else if (f.type === 'sapper' && f.act === 'windup') put(A.fuse, f.x, f.z, 1); else if (f.type === 'moth' || f.type === 'hornet' || f.type === 'wyvern' || f.type === 'dragon') put(A.wing, f.x, f.z, 1); else put(A.all, f.x, f.z, TINY.has(f.type) ? 0.5 : 1); }
      for (const a of s.areas) if (a.kind === 'fire' || a.kind === 'lava') put(A.fire, a.x, a.z, 0.5); else if (a.kind === 'lens' || a.kind === 'sunmirror' || a.kind === 'lighthouse' || a.kind === 'lantern') put(A.lens, a.x, a.z, a.kind === 'lighthouse' ? 0.4 : a.kind === 'lantern' ? 0.12 : 0.8);
      this.meet(s); this.flights(s, now, slot); this.helpers(s, slot); this.ready(s, slot);
      const n = A.all[0], tone = this.music.tonic(40) - 45, key = 2 ** ((tone > 1 ? tone - 12 : tone) / 12), still = s.phase === 'play' ? 1 : 0; fx.loop('loop_swarm', still * soft(n, 60) * 1.6, ...at(A.all), 0.88 + 0.3 * soft(n, 120), 0.4); fx.loop('loop_skitter', still * soft(n, 18) * (1 - 0.55 * soft(n, 90)), ...at(A.all), 0.92 + 0.2 * soft(n, 60), 0.3); fx.loop('loop_wings', still * soft(A.wing[0], 6) * 0.95, ...at(A.wing), 1, 0.3); fx.loop('loop_legs', still * Math.min(1, A.legs[0]), ...at(A.legs), 0.7 + 0.45 * Math.min(1.4, A.legs[0]), 0.2); fx.loop('loop_hawk', still * Math.min(0.9, A.hawk[0]), ...at(A.hawk), 1, 0.4); fx.loop('loop_fire', still * soft(A.fire[0], 1.6) * 0.9, ...at(A.fire), 1, 0.25); for (const [k, a, n, g] of [['loop_bats', A.bats, 3, 1], ['loop_burner', A.burner, 1, 0.8], ['loop_fuse', A.fuse, 1, 1.2]] as const) fx.loop(k, still * soft(a[0], n) * g, ...at(a), 1, 0.2); fx.loop('loop_lens', still * soft(A.lens[0], 1.2) * 0.6, ...at(A.lens), key, 0.2); const nest = now < this.breath ? s.helpers.find((q) => q.kind === 'glo') : null; fx.loop('loop_fire#glo', nest ? 0.22 : 0, nest?.x ?? L.x, nest?.z ?? L.z, 1.15, 0.15);
    }
    this.read(s, dt); return this.gone;
  }
  /** Nobody tells of a top that bounces, a hammer that comes back or a crane that takes off: one has to look. */
  private flights(s: SwarmState, now: number, slot: number): void {
    const fx = this.fx, seen = new Set<number>(); for (const q of s.shots) {
      if (q.kind !== 'top' && q.kind !== 'sledge' && q.kind !== 'crane') continue; seen.add(q.id); const was = this.air.get(q.id), g = q.owner === slot ? 1 : 0.45; if (!was) { this.air.set(q.id, { kind: q.kind, dir: q.dir, n: 0, x: q.x, z: q.z, owner: q.owner }); if (q.kind === 'crane' && ++this.cranes % 10 === 1) fx.play('sw_crane', { x: q.x, z: q.z, g, prio: 1 }); continue; }
      if (q.kind === 'top' && Math.abs(wrapAngle(q.dir - was.dir)) > 0.7) { was.n++; fx.play('sw_top', { x: q.x, z: q.z, g: 0.6 * g * (1 - 0.3 * this.k), rate: Math.min(1.7, 1.06 ** was.n), prio: 0, vary: 0.3 }); } was.dir = q.dir; was.x = q.x; was.z = q.z;
    }
    for (const [id, q] of this.air) if (!seen.has(id)) { this.air.delete(id); const h = q.kind === 'sledge' ? s.heroes[q.owner] : null; if (h && h.state === 'alive' && now - this.homed > 0.3 && Math.hypot(h.x - q.x, h.z - q.z) < 3.6) fx.play('hammer_catch', { x: h.x, z: h.z, g: DAY * (q.owner === slot ? 1 : 0.45), prio: q.owner === slot ? 1 : 0 }); }
  }
  private helpers(s: SwarmState, slot: number): void {
    const fx = this.fx; for (const q of s.helpers) {
      const was = this.toys.get(q.id), g = q.owner === slot ? 1 : 0.5, p = { x: q.x, z: q.z, prio: 0 }; this.toys.set(q.id, q.shotT); if (was === undefined) { const c = COMES[q.kind]; if (c && fx.ok(`sw_new_${q.kind}`, q.kind === 'tin' ? 2.5 : 1)) fx.play(c[0], { ...p, g: c[1] * g, rate: c[2], prio: 1 }); } else if (q.shotT > was) { const c = HELPS[q.kind]; if (c && fx.ok(`sw_by_${q.kind}`, 0.16)) fx.play(c[0], { ...p, g: c[1] * g, rate: c[2] }); }
    } if (this.toys.size > 60) this.toys.clear();
  }
  /** One soft tick when the ability is back, and a chord held under one's breath when the great one is. */
  private ready(s: SwarmState, slot: number): void { const h = s.heroes[slot]; if (!h) return; const a = s.time >= h.aAt; if (a && !this.can.a && h.aMax > 0) this.fx.play('ui_dial', { prio: 3, soft: true, g: 0.8, rate: 0.9 }); this.can.a = a; if (h.ult >= 1 && this.can.r < 1 && s.time > 2) this.fx.play('ab_great', { prio: 3, soft: true, g: 0.6, send: 0.3 }); this.can.r = h.ult; }
  /** How far into the night, how many of them, how well is it going: that is what the band plays by. */
  private read(s: SwarmState, dt: number): void {
    const m = clamp(s.time / Math.max(60, s.dawn), 0, 1), crowd = 1 - Math.exp(-s.foes.length / 110), want = clamp(0.03 + 0.6 * m ** 0.8 + 0.27 * crowd * smooth01(s.time / 60) + 0.12 * (1 - this.hp) ** 2 + (s.eventT > 0 && s.event !== 'calm' ? 0.07 : 0) - (s.event === 'calm' ? 0.2 : 0), 0, 1); this.smooth += (want - this.smooth) * (1 - Math.exp(-dt / (want > this.smooth ? 2.5 : 6)));
    const id = s.bosses[0], boss = id === undefined ? null : s.foes.find((f) => f.id === id); this.gone = boss && isBoss(boss.type) ? clamp(1 - boss.hp / Math.max(1, boss.maxHp), 0, 1) : -1; const late = s.mode === 'endless' && s.time > s.dawn ? (s.time - s.dawn) % 300 > 170 : s.time > s.dawn - 130; this.frenzy = late && s.event !== 'calm';
    // the band of the next great one waits in the wings from a minute before
    const cast = CASTS[s.stage]?.bosses; if (cast && this.foreseen < BOSS_AT.length && s.time > BOSS_AT[this.foreseen] - 60) { const b = cast[this.foreseen++]; if (s.time < BOSS_AT[this.foreseen - 1] && isBoss(b) && this.gone < 0) this.music.foresee(b as BossId); }
    const d = clamp(s.day, 0, 1); this.sit = { mode: s.time < 24 || (s.event === 'calm' && this.smooth < 0.6) ? 'build' : this.frenzy ? 'boss' : 'wave', intensity: this.smooth, night: smooth01((d + 0.12) / 0.3) * (1 - smooth01((d - 0.9) / 0.1)) };
  }
}
