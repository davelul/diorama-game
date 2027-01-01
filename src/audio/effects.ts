/**
 * From simulation events to sound: who speaks, how loudly, from where, and who has to wait.
 *
 * Who speaks stands in the tables below: a new monster, tower or Warden is a row there and a recording in dsp/books. What nobody has recorded is silence.
 * Who has to wait, in this order: a sound's own limit (`limit` in the books), its bus (BUSES), the number of voices at once (`cap`), and then whoever matters least (`prio`).
 */
import type { Bank } from './bank';
import { clamp, Rand } from './dsp/core';
import type { InstId } from './dsp/instruments';
import { noteKey } from './dsp/render';
import { CUT, limitOf, OPEN, SFX } from './dsp/sfx';
import { settle, type Mix } from './mix';
import type { Music } from './music';
import { isBoss } from './scores';
import { planGates, type GateStyle } from '@/kit/gates/plan';
import { loadDef } from '@/levels';
import { CHARMS } from '@/content/charms';
import { ENEMIES, type KinId } from '@/content/enemies';
import { abilityOf, SWING_HIT } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { BRANCH_LEVEL, EF, HF, SLOTS, TOP_LEVEL, TOWER_IDS, type AbilitySlot, type EnemyId, type GameState, type Hero, type HeroId, type LevelId, type SimEvent, type TowerId } from '@/sim/types';
import { skyUi } from '@/view/boards';

export interface Listener { x: number; z: number; dist: number; yaw: number /* degrees */ }
interface Opt {
  x?: number; z?: number; g?: number; rate?: number; delay?: number; send?: number; prio?: number /* 0 chatter … 3 must be heard */; cut?: number; vary?: number; from?: number /* start this far into the recording */;
  /** which of its recordings, instead of any */ v?: number; /** −1..1 instead of where it is */ pan?: number; /** and there it travels while it sounds */ to?: number; /** shares its room with others (BUSES) */ bus?: 'react' | 'wake' | 'sky'; /** of the interface: nobody steps back for it */ soft?: boolean;
}
/** How many of a kind at once, whatever they are called. */
const BUSES = { react: 3, wake: 2, sky: 2 } as const;
type Say = readonly [id: string, rate: number, g: number];

/* ------------------------------------------------------------------ who sounds like what */
/** Struck by an arrow or the like: what its family is made of. */
const SKIN: Record<KinId, Say> = { gloom: ['hit_wisp', 1, 1], goblin: ['hit_hide', 1, 1], slime: ['hit_soft', 1, 1], wing: ['hit_hide', 1.2, 0.9], stone: ['hit_stone', 1, 1] };
const ODD_SKIN: Partial<Record<EnemyId, Say>> = { wyvern: ['hit_scale', 1, 1], dragon: ['hit_scale', 0.82, 1.1], centipede: ['hit_stone', 0.85, 1.1] };
export const skin = (t: EnemyId): Say => ODD_SKIN[t] ?? SKIN[ENEMIES[t]?.kin ?? 'goblin'];
/** does its blow sound of stone or scales, or does it give */
const hard = (t: EnemyId): boolean => { const k = skin(t)[0]; return k === 'hit_stone' || k === 'hit_scale'; };
export const DEATH: Record<EnemyId, Say> = {
  silverfish: ['die_wisp', 1.2, 0.75], spiderling: ['die_wisp', 1.5, 0.65], shade: ['die_wisp', 0.8, 1.1],
  beetle: ['die_yelp', 1.1, 1], ant: ['die_yelp', 1.1, 0.8], earwig: ['die_yelp', 1.2, 1], larva: ['die_yelp', 1, 1], weevil: ['die_yelp', 0.85, 1.05], mold: ['die_yelp', 0.7, 1.05], knight: ['die_yelp', 0.8, 1.05], sapper: ['die_yelp', 1.25, 0.85],
  dustbunny: ['die_blop', 1, 1], dustling: ['die_blop', 1.5, 0.7], pillbug: ['die_crumble', 1.2, 1], woodworm: ['die_crumble', 1.1, 0.9], stag: ['die_crumble', 0.7, 1.25],
  moth: ['die_flap', 1.25, 0.9], bats: ['die_flap', 1.5, 0.7], hornet: ['die_flap', 1, 1.15], wyvern: ['die_flap', 0.65, 1.25], balloon: ['damp', 1.3, 1],
  spider: ['die_boss', 1.05, 1], centipede: ['die_boss', 1, 1], mouse: ['die_boss', 0.9, 1], hawkmoth: ['die_boss', 0.95, 1], dragon: ['die_boss', 0.85, 1.05],
};
/** And this on top of it: the ground gets somebody heavy, the goblins are out of a balloon, the Shaman's brew spills. */
const ALSO: Partial<Record<EnemyId, Say>> = { stag: ['die_heavy', 1, 0.8], wyvern: ['die_heavy', 1.1, 0.8], mold: ['die_spore', 1, 0.7], balloon: ['die_flap', 0.7, 0.8], mouse: ['king_laugh', 0.8, 1] };
export const BOSS_SFX: Partial<Record<EnemyId, string>> = { spider: 'boss_spider', centipede: 'boss_centipede', mouse: 'boss_mouse', hawkmoth: 'boss_hawkmoth', dragon: 'boss_dragon' };
const WINGS = new Set<EnemyId>(['moth', 'hornet', 'wyvern', 'dragon']), LEGS = new Set<EnemyId>(['spider', 'spiderling', 'centipede']);

const BUILT: Record<TowerId, string> = {
  watch: 'built_stone', thimble: 'built_stone', toybox: 'built_stone', musicbox: 'built_stone', moneybox: 'built_stone', pins: 'built_stone', falcon: 'built_stone', titan: 'built_stone', runes: 'built_stone', wind: 'built_stone', pixie: 'built_stone', hex: 'built_stone',
  globe: 'built_ice', moonwell: 'built_ice', orrery: 'built_ice', lens: 'built_ice', pylon: 'built_ice', lavender: 'built_dark', leyden: 'built_dark', roost: 'built_dark', brazier: 'built_dark', souls: 'built_dark', portal: 'built_dark', mortar: 'built_dark',
};
/** The ordinary attack, as it leaves the hand. Saga's and Ylva's are `swing`, Glo's is `impact`. */
const BOW: Record<HeroId, string> = { linnea: 'bow_long', tinn: 'bow_cross', flint: 'bow_match', naal: 'bow_needle', saga: 'saga_shard', rune: 'rune_cast', tora: 'hammer_throw', embla: 'glo_spit', ylva: 'spear_thrust', ravn: 'knife_throw' };
/** Six pairs of elements, in the order of RunStats.react (towers.md 1.4). */
export const REACT = ['react_steam', 'react_blast', 'react_fire', 'react_shatter', 'react_roots', 'react_seeds'] as const;

/** What an island's wonder sounds like: while it gathers itself, and when it goes. Several pieces may sound together: [effect, delay, gain]. */
type Cue = readonly [id: string, delay: number, g: number][];
const T = (id: string, g = 1, delay = 0): Cue[number] => [id, delay, g];
const MECH: Record<string, { warn?: Cue; go: Cue; chime?: true }> = {
  tide: { go: [T('mech_water')] }, gust: { go: [T('mech_wind', 1.25), T('mech_groan', 0.8, 0.1)] }, bell: { go: [T('mech_heavy', 0.35), T('mech_brass', 0.9, 3.1)] }, icebreak: { warn: [T('mech_gong')], go: [T('mech_ice')] }, lanterns: { go: [T('mech_lantern')], chime: true },
  sluice: { warn: [T('mech_stone', 0.75)], go: [T('mech_water')] }, sandstorm: { warn: [T('mech_wind', 0.7), T('mech_voice', 1, 0.3)], go: [T('mech_sand', 1.2), T('mech_wind', 0.5, 0.2)] }, tram: { warn: [T('mech_tram'), T('mech_growl', 0.7, 0.9)], go: [T('mech_pass')] },
  hammer: { go: [T('mech_heavy', 1.15), T('mech_snort', 0.9, 0.25)] }, pump: { warn: [T('mech_conch')], go: [T('mech_whale', 0.9), T('mech_bubbles', 1.2, 0.4)] }, storm: { warn: [T('mech_wings'), T('mech_wind', 0.8, 0.5)], go: [T('mech_storm')] }, glue: { go: [T('mech_glue')] }, tape: { go: [T('mech_tape')] },
};
const MECH_LEVEL: Record<LevelId, string> = { cove: 'tide', mill: 'gust', stave: 'bell', aurora: 'icebreak', garden: 'lanterns', temple: 'sluice', oasis: 'sandstorm', raincity: 'tram', forge: 'hammer', aquarium: 'pump', clouds: 'storm', workshop: 'glue', testbed: 'glue' };
/** Unknown ids fall back to what the island is about. */
export const mechCue = (id: string, level: LevelId): string => { const k = id.replace(/[\d_-]+$/, ''); return k in MECH ? k : MECH_LEVEL[level]; };
/** What a gate is made of, by ear: [recording, pitch]. A shell is thin stone, a jar is thinner still, a mine door is wood with iron on it; the last four are the throats, arches and rifts of Skyhearth. */
export const GATE: Record<GateStyle | 'arch' | 'skull' | 'rift' | 'maw', readonly [string, number]> = {
  tunnel: ['gate_stone', 1], culvert: ['gate_stone', 0.92], idol: ['gate_stone', 0.82], drain: ['gate_metal', 1.1], jar: ['gate_stone', 1.28], shell: ['gate_stone', 1.18], burrow: ['gate_soft', 0.9], hedge: ['gate_soft', 1.12], nest: ['gate_soft', 1.2], cloud: ['gate_soft', 1], log: ['gate_wood', 0.9], hatch: ['gate_wood', 1.06], crate: ['gate_wood', 1.16],
  mousehole: ['gate_wood', 1.2], loft: ['gate_wood', 1], hollow: ['gate_wood', 0.84], mine: ['gate_metal', 0.9], pipe: ['gate_metal', 1.18], furnace: ['gate_metal', 0.8], vent: ['gate_metal', 1.24], wreck: ['gate_metal', 0.86], ice: ['gate_ice', 1], book: ['gate_paper', 1], lantern: ['gate_paper', 1.2],
  arch: ['gate_stone', 0.88], skull: ['gate_stone', 0.76], rift: ['gate_ice', 0.7], maw: ['gate_stone', 0.95],
};
interface Door { id: string; rate: number; x: number; z: number }
/** What a form adds to its ability: laid over the ordinary gesture. */
export const EVO: Record<string, Cue> = {
  cloudburst: [T('evo_thunder')], followingrain: [T('evo_thunder', 0.4), T('dash', 0.9, 0.3), T('dash', 0.8, 0.75)], herd: [T('evo_hooves', 1.1, 0.1)], frostriders: [T('evo_frost', 1, 0.15), T('evo_hooves', 0.4, 0.3)], doubleload: [T('cast_tinn_a', 0.7, 0.35)], naileddown: [T('evo_nails', 1, 0.14)], reserves: [T('drum_roll', 1.3, 0.3), T('toy_march', 1.4, 0.9)], powderkegs: [T('evo_keg', 0.4, 0.35), T('anchor_down', 0.5, 0.5)],
  twostrokes: [T('bow_match', 1, 0.1)], slowburn: [T('evo_ember', 1.1, 0.15)], midsummer: [T('evo_ember', 1, 0.3), T('evo_keg', 0.5, 0.25)], beacon: [T('evo_ember', 1, 0.4), T('lamp_up', 0.6, 0.1)], overlock: [T('evo_sew', 1, 0.08)], drawstring: [T('evo_zip', 1, 0.1)], lining: [T('evo_quilt', 1, 0.15)], tailorsrush: [T('evo_snip', 1, 0.1), T('evo_sew', 0.6, 0.45)],
  goldwire: [T('evo_zip', 0.8, 0.22)], goodasnew: [T('hit_crit', 0.8, 0.2), T('saga_shard', 1.2, 0.3)], dinnerservice: [T('cast_saga_r', 0.5, 1.15)], strongermended: [T('lamp_up', 0.45, 3.35)], ellipsis: [T('ink_splash', 0.9, 0.5), T('ink_splash', 0.8, 1), T('ink_splash', 0.7, 1.5)], exclamation: [T('hit_crit', 1, 0.06), T('iron_throw', 1, 0.02)], epilogue: [T('cast_rune_b', 0.6, 0.9)], errata: [T('ui_page', 1.8, 0.4), T('rune_write', 1.4, 0.7)],
  /* new with the forty abilities: only where the form is something else to the ear as well */
  threeshoots: [T('cast_linnea_a', 0.5, 0.1)], whitehot: [T('evo_ember', 0.8, 0.1)], tautthread: [T('evo_zip', 0.7, 0.2)], threecorners: [T('cast_naal_c', 0.5, 0.18)], thunderhead: [T('evo_thunder', 0.8, 1.1)], livewire: [T('leyden_zap', 0.9, 0.3)], betweentwo: [T('leyden_zap', 0.9, 0.25)], twoontheanvil: [T('hammer_hit', 0.8, 0.5)],
  scorched: [T('evo_ember', 1, 0.5)], bothclaws: [T('glo_bite', 1, 0.25)], icecrown: [T('ice_break', 0.5, 0.36)], answered: [T('cast_ylva_c', 0.4, 1.4)], thepack: [T('grim_bite', 1, 0.5), T('grim_bite', 0.9, 0.72)], longwinter: [T('evo_frost', 0.8, 0.4)], twoofhim: [T('cast_ravn_a', 0.7, 0.16)], outonwings: [T('cast_ravn_r', 0.35, 1.2)], longnight: [T('cast_ravn_c', 0.5, 0.5)],
};
/** forms of the great ability among the evolutions of round three; the others belong to the small ones */
const GREAT = new Set(['herd', 'frostriders', 'reserves', 'powderkegs', 'midsummer', 'beacon', 'lining', 'tailorsrush', 'dinnerservice', 'strongermended', 'epilogue', 'errata']);

/* ------------------------------------------------------------------ what is baked when */
/** Recordings with a melody are made in D. They are played in the key of the island, and never a little beside it. */
export const KEYED = new Set(('lamp_up lamp_flare lamp_ember hearth_run hearth_out map_wake mech_warn mech_gong mech_conch mech_brass mech_whale built_ice orb_hit ley_switch well rune_go pixie_out knight_call horn_air wake_up wake_lens wake_musicbox wake_orrery wake_runes wake_moonwell wake_souls wake_pylon wake_toybox wake_pixie'
  + ' level_up learn master_1 master_2 master_3 master_4 master_5 star_lit star_end star_out dust_sum bless_0 bless_1 bless_2 rank_up form_take ab_ready ab_great answer_catch cast_linnea_c cast_flint_c cast_naal_c cast_tora_b cast_ravn_b sw_cuckoo sw_light sw_burst spear_tip').split(' '));
const ALL = Object.keys(SFX), like = (re: RegExp): string[] => ALL.filter((k) => re.test(k));
/** what any run needs from the first wave on … */ const FIRST = /^(ui_|ab_|auto_|rank_|hit_(hide|soft|stone|wisp|crit|frost|spark|melee)|die_(yelp|blop|wisp|heavy)|coin_|hammer$|built_|ratchet|lamp_hit|dash|step$|cutin|thief_|heartbeat|sell$|mech_warn)/;
/** … and what may take a little longer */ const LATER = /^(form_take|level_up|bless_|lamp_|jam_|unjam|oil_drop|chest_|react_|hearth_|sink|horn_air|shield_break|web_land|hit_blade|boss_(land|stir)|die_(boss|crumble|flap)|loop_(fire|skitter|wings))/;
/** the rest comes with whoever is there */
const HERO_SND: Record<HeroId, RegExp> = {
  linnea: /^(cast_linnea_|bow_(long|draw)|root_land|rain_hit)/, saga: /^(cast_saga_|saga_|answer_)/, rune: /^(cast_rune_|rune_(?!lay|go)|ink_)/, tinn: /^(cast_tinn_|bow_cross|anchor_|drum_roll|toy_(march|lid)|step_tin)/, flint: /^(cast_flint_|bow_match|flareup|wisp_burst|evo_keg)/,
  naal: /^(cast_naal_|bow_needle|lifeline_cut|evo_zip)/, tora: /^(cast_tora_|hammer_(?!home)|leyden_zap)/, embla: /^(cast_embla_|glo_|dragon_land)/, ylva: /^(cast_ylva_|spear_thrust|grim_bite|leap_land|ice_break)/, ravn: /^(cast_ravn_|knife_)/,
};
const TOWER_SND: Record<TowerId, RegExp> = {
  watch: /^(watch_shot|long_shot|pin_fan)/, thimble: /^(thimble_|bead_land|iron_)/, globe: /^(globe_pulse|frost_burst)/, lens: /^(lens_flare|loop_lens|loop_sizzle)/, leyden: /^(leyden_zap|static_pulse)/, lavender: /^(lav_puff|moth_)/, toybox: /^(toy_|nut_crack|drum_roll|knight_call)/, musicbox: /^$/, moneybox: /^(money_clink|mine_pick|iron_throw|titan_hit)/, pins: /^(thorn|wall_|chew)/,
  falcon: /^falcon_/, roost: /^drake_/, brazier: /^fire_lick/, wind: /^gust/, titan: /^(titan_hit|stone_up)/, runes: /^rune_(lay|go)/, orrery: /^(orb_hit|loop_moons|mortar_burst)/, moonwell: /^well/, souls: /^soul_/, portal: /^port_/, pixie: /^pixie_/, pylon: /^(ley_switch|loop_ley|leyden_zap)/, hex: /^(hex_word|toad)/, mortar: /^mortar_/,
};
const PEST_SND: Partial<Record<EnemyId, RegExp>> = {
  ant: /^loop_march/, dustbunny: /^split/, weevil: /^(spit|web_)/, mold: /^die_spore/, knight: /^hit_door/, sapper: /^(bang|damp|loop_fuse)/, balloon: /^(damp|rope|loop_burner)/, bats: /^loop_bats/, shade: /^shade_/, wyvern: /^(hit_scale|wyvern_cry|iron_throw)/, stag: /^(spawn_big|horns|iron_throw)/, spiderling: /^loop_legs/,
  spider: /^(boss_spider|loop_legs|web_|split)/, centipede: /^(boss_centipede|loop_legs|iron_throw|spawn_big)/, mouse: /^(boss_mouse|king_|iron_throw|spawn_big|chew)/, hawkmoth: /^(boss_hawkmoth|loop_hawk|shade_in|mech_wind|split|iron_throw)/, dragon: /^(boss_dragon|dragon_|hit_scale|loop_pant|loop_bats|mech_wings|iron_throw)/,
};
export const uiKeys = (): string[] => like(/^(ui_|map_wake)/).flatMap(keys);
/** the recordings of a sound; none for a name nobody has recorded */
export const keys = (id: string): string[] => Array.from({ length: SFX[id]?.n ?? 0 }, (_, v) => `s:${id}:${v}`);
/** Everything a run with these could ask for, and everything that comes with no one in particular: for the test that no recording is forgotten. */
export const baked = (): Set<string> => new Set([...like(FIRST), ...like(LATER), ...[...Object.values(HERO_SND), ...Object.values(TOWER_SND), ...Object.values(PEST_SND)].flatMap((re) => like(re!)), ...TOWER_IDS.map((t) => `wake_${t}`), 'wake_up', ...Object.values(MECH).flatMap((m) => [...(m.warn ?? []), ...m.go].map((q) => q[0])), ...Object.values(GATE).map((g) => g[0]), ...Object.values(EVO).flatMap((c) => c.map((q) => q[0])), 'map_wake', 'learn', ...like(/^(master_|star_|dust_)/)]);
/** A name without a recording is silence, never an error. Whoever writes the game hears of it once. */
const unheard = new Set<string>();
const missing = (id: string): false => { if (import.meta.env?.DEV && !unheard.has(id)) { unheard.add(id); console.warn(`no sound called ${id}`); } return false; };
/** Something in the key of D that is heard faster or slower goes by fourths and fifths: then it still fits. */
const STEPS = [0.5, 0.6674, 0.7492, 1, 1.3348, 1.4983, 2], tuned = (r: number): number => STEPS.reduce((a, b) => (Math.abs(Math.log(b / r)) < Math.abs(Math.log(a / r)) ? b : a));
/** semitones up, the fifth and the octave early: a row of catches, a row of stars */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19], up = (n: number): number => 2 ** (PENTA[clamp(n, 0, 8)] / 12);

/** A bed that follows the state of play: started on demand, tuned and panned while it runs. */
interface Loop { src: AudioBufferSourceNode; g: GainNode; pan: StereoPannerNode; quiet: number }
/** how somebody's abilities stood when last looked at */
interface Ready { cd: number[]; n: number[]; r: number; used: number[] }

export class Effects {
  /** voices at once; the Night Horde makes do with fewer */ cap = 36;
  listener: Listener = { x: 0, z: 0, dist: 46, yaw: 0 };
  /** for so long everything but one thing is softer */ under: { until: number; but: string; g: number } | null = null;
  private voices: { id: string; end: number; prio: number; g: GainNode; bus?: string }[] = []; private last = new Map<string, number>(); private heat = new Map<string, { v: number; t: number }>(); private loops = new Map<string, Loop>(); private r = new Rand(77);
  private level: LevelId | null = null; private doors: Door[] = []; private home = { x: 0, z: 0 }; private claimed = new Set<string>();
  /** the players at this screen */ private mine: readonly number[] = [];
  /* what was true when we last looked, so that we hear when it changes */
  private types = new Map<number, EnemyId>(); private spots = new Map<number, { x: number; z: number }>(); private hp = new Map<number, number>(); private feet = new Map<number, { x: number; z: number; d: number }>(); private soldiers = new Set<number>(); private stuck = new Map<number, number>(); private loaded = new Set<number>(); private hidden = new Set<number>();
  private zones: Map<number, { kind: string; x: number; z: number; owner: number; p: number }> | null = null; private works = new Map<number, { shotT: number; mode: number; lit: boolean }>(); private flying = new Map<number, { owner: number; x: number; z: number }>(); private ready = new Map<number, Ready>(); private casts = new Map<number, { slot: AbilitySlot; t: number }>(); private caughtN = new Map<number, number>();
  private beat = 0; private streak = { n: 0, t: -9, next: 0 }; private thud = 0; private marching = 0; private loopT = 0; private lastPhrase = -9; private roared = -9; private jingle = 0; private pours = { n: 0, t: -9 }; private pace = 1; private bitten = -9; private picks = 0; private chirp = 0; private fuses: { n: number; t: number } = { n: 0, t: -9 };
  /** wings beyond the gate, for a moment after the horn */ private air: { x: number; z: number; from: number; to: number; bats: boolean } | null = null;
  constructor(private readonly mix: Mix, private readonly bank: Bank, private readonly music: Music) {}

  /* ---------------------------------------------------------------- what has to be there */
  /** Most likely sounds first. Wardens, towers and monsters bring their own as soon as they are seen (attend). */
  prepare(scene: 'menu' | LevelId): void {
    this.bank.want(uiKeys(), 1); this.claimed.clear(); if (scene === 'menu') { this.claim('menu', like(/^(learn|master_|star_|dust_|level_up)/), 6); return; }
    this.level = scene; this.reset(); this.doors = []; this.claim('first', like(FIRST), 3); this.claim('later', like(LATER), 6);
    const own = (scene === 'workshop' ? ['glue', 'tape'] : [MECH_LEVEL[scene]]).flatMap((k) => [...(MECH[k].warn ?? []), ...MECH[k].go]).map((q) => q[0]); this.claim('mech', [...new Set(own)], 6);
    void loadDef(scene).then((d) => {
      if (this.level !== scene) return; this.home = { x: d.lamp.x, z: d.lamp.z }; this.doors = planGates(d).map((g) => ({ id: GATE[g.style]?.[0] ?? 'gate_stone', rate: GATE[g.style]?.[1] ?? 1, x: g.x, z: g.z })); this.bank.want([...new Set(this.doors.map((q) => q.id))].flatMap(keys), 4);
    }).catch(() => undefined);
  }
  /** Once for every reason to want something. */
  private claim(why: string, ids: readonly string[] | RegExp, prio: number): void { if (this.claimed.has(why)) return; this.claimed.add(why); this.bank.want((ids instanceof RegExp ? like(ids) : ids).flatMap(keys), prio); }
  /** Who is here, who is about to be, and what they are going to say. */
  private attend(s: GameState): void {
    for (const h of s.heroes) {
      this.claim(`h:${h.hero}`, HERO_SND[h.hero], 3); this.melodies(h.hero); for (const k of SLOTS) { const f = h[`${k}F`]; if (f > 0) this.extra(abilityOf(h.hero, k).forms[f - 1]?.id ?? ''); }
      if (h.hand) TOWER_IDS.forEach((t, i) => { if (h.hand >> i & 1) this.claim(`t:${t}`, TOWER_SND[t], 7); });
    }
    for (const t of s.towers) { this.claim(`t:${t.type}`, TOWER_SND[t.type], 3); if (t.level >= BRANCH_LEVEL) this.claim(`w:${t.type}`, [`wake_${t.type}`, 'wake_up'], 7); }
    for (const w of s.nextWave) this.pest(w.enemy, 6);
  }
  pest(t: EnemyId, prio: number): void { const re = PEST_SND[t]; if (re && !this.claimed.has(`p:${t}`)) this.claim(`p:${t}`, re, prio); }
  private extra(form: string): void { const cue = EVO[form]; if (cue) this.claim(`e:${form}`, [...new Set(cue.map((q) => q[0]))], 5); if (form === 'midsummer' || form === 'powderkegs') this.claim('e:keg', ['evo_keg'], 5); }
  /** Three of them sing on instruments an island need not have, or deeper than it needs. */
  melodies(h: HeroId): void {
    const song = ({ embla: ['flute', 70, 92], ravn: ['pizz', 50, 80], tora: ['horn', 36, 50] } as Partial<Record<HeroId, [InstId, number, number]>>)[h]; if (!song || this.claimed.has(`m:${h}`)) return; this.claimed.add(`m:${h}`);
    const [inst, lo, hi] = song, n: string[] = []; for (let m = lo; m < hi; m++) { const k = noteKey(inst, m); if (!n.includes(k)) n.push(k); } this.bank.want(n, 7);
  }
  private reset(): void {
    for (const m of [this.types, this.spots, this.hp, this.feet, this.soldiers, this.loaded, this.stuck, this.hidden, this.works, this.flying, this.ready, this.casts, this.caughtN]) m.clear();
    this.streak = { n: 0, t: -9, next: 0 }; this.roared = -9; this.zones = null; this.air = null; this.fuses = { n: 0, t: -9 };
  }

  /* ---------------------------------------------------------------- one voice */
  /** tuned notes that still ring */ private rings: number[] = [];
  /** how many are sounding, noises and notes together */ get busy(): number { const now = this.mix.now; let n = 0; for (const v of this.voices) if (v.end > now) n++; if (this.rings.length) this.rings = this.rings.filter((t) => t > now); return n + this.rings.length; }
  place(x: number, z: number): { g: number; pan: number; far: number } {
    const L = this.listener, dx = x - L.x, dz = z - L.z, a = L.yaw * Math.PI / 180, right = dx * Math.cos(a) - dz * Math.sin(a), d = Math.hypot(dx, dz), R = Math.max(10, L.dist * 0.5); return { g: (1 / (1 + (d / (R * 1.15)) ** 2)) * clamp((46 / Math.max(14, L.dist)) ** 0.4, 0.75, 1.35), pan: clamp(right / R, -1, 1) * 0.72, far: clamp(d / R, 0, 1.6) };
  }
  /** From D to the key of the island: never further than a tritone. */
  get key(): number { return 2 ** ((((this.music.tonic(62) - 62 + 18) % 12) - 6) / 12); }
  /** Make room without cutting anybody off in mid-wave. */
  private hushVoice(g: GainNode): void { const now = this.mix.now; settle(g.gain, now); g.gain.setTargetAtTime(0, now, 0.012); }
  private retire(v: Effects['voices'][number] | undefined): void { if (!v) return; this.hushVoice(v.g); this.voices.splice(this.voices.indexOf(v), 1); }
  play(id: string, o: Opt = {}): boolean {
    const spec = SFX[id]; if (!spec) return missing(id); const now = this.mix.now, t = now + (o.delay ?? 0), lim = limitOf(id), prio = o.prio ?? 1; if (t - (this.last.get(id) ?? -9) < lim[0]) return false;
    const b = this.bank.get(`s:${id}:${o.v ?? this.mix.variant(id, spec.n)}`) ?? this.bank.get(`s:${id}:0`); if (!b) { this.bank.want(keys(id), 3); return false; }
    let same = 0, bus = 0; for (let i = this.voices.length - 1; i >= 0; i--) { const v = this.voices[i]; if (v.end < now) this.voices.splice(i, 1); else { if (v.id === id) same++; if (o.bus && v.bus === o.bus) bus++; } }
    if (same >= lim[1]) { if (prio < 2) return false; this.retire(this.voices.find((q) => q.id === id)); } if (o.bus && bus >= (o.bus === 'react' && this.cap < 30 ? 2 : BUSES[o.bus])) { if (prio < 3) return false; this.retire(this.voices.find((q) => q.bus === o.bus)); }
    if (this.busy >= this.cap) { let k = -1; this.voices.forEach((v, i) => { if (v.prio < prio && (k < 0 || v.prio < this.voices[k].prio)) k = i; }); if (k < 0) { if (prio < 3) return false; k = 0; } this.retire(this.voices[k]); }
    // a crowd gets quieter per head, or two hundred goblins become a machine gun
    const h = this.heat.get(id) ?? { v: 0, t: now }; h.v = h.v * Math.exp(-(now - h.t) / 0.5) + 1; h.t = now; this.heat.set(id, h); const crowd = 1 / (1 + 0.16 * Math.max(0, h.v - 1.5));
    const p = o.x === undefined ? { g: 1, pan: 0, far: 0 } : this.place(o.x, o.z!), g = (o.g ?? 1) * (prio > 2 ? Math.max(0.6, p.g) : p.g) * (prio >= 2 ? 1 : crowd * this.r.range(0.84, 1.12)) * (this.under && !o.soft && now < this.under.until && id !== this.under.but ? this.under.g : 1); if (g < 0.02) return false;
    const c = this.mix.ctx, a = c.createGain(), s = c.createBufferSource(), sung = KEYED.has(id), rate = (o.rate ?? 1) * (sung ? this.key : 2 ** ((this.r.next() - 0.5) * (o.vary ?? 1.2) / 12)), life = b.buf.duration / rate; s.buffer = b.buf; s.playbackRate.value = rate; a.gain.value = g;
    let head: AudioNode = s; const cut = o.cut ?? (p.far > 0.9 ? 15000 - 6000 * p.far : 0); if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.4; s.connect(f); head = f; } head.connect(a);
    let end: AudioNode = a; const pan = o.pan ?? p.pan; if (Math.abs(pan) > 0.03 || o.to !== undefined) { const q = c.createStereoPanner(); q.pan.value = pan; if (o.to !== undefined) { q.pan.setValueAtTime(pan, t); q.pan.linearRampToValueAtTime(o.to, t + life); } a.connect(q); end = q; } end.connect(prio >= 2 ? this.mix.sfx : this.mix.chat); if (prio > 2 && !o.soft) this.mix.hush(-6, 0.45);
    const sd = o.send ?? 0.12 + 0.16 * p.far; let w: GainNode | null = null; if (sd > 0.01) { w = c.createGain(); w.gain.value = sd; end.connect(w).connect(this.mix.sfxSend); }
    const from = o.from ?? 0; if (from > 0.01) { a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.setTargetAtTime(g, t, 0.015); } s.start(t, from); s.onended = () => { end.disconnect(); w?.disconnect(); }; this.last.set(id, t); this.voices.push({ id, end: t + life - from / rate, prio, g: a, bus: o.bus }); return true;
  }
  /** a tuned note on the effects bus */
  tone(inst: InstId, midi: number, delay: number, vel: number, x?: number, z?: number, send = 0.25): void {
    if (this.busy >= this.cap) return; const c = this.mix.ctx, g = c.createGain(), q = c.createStereoPanner(), w = c.createGain(), p = x === undefined ? { g: 1, pan: 0 } : this.place(x, z!); g.gain.value = 0.35 + 0.65 * p.g; q.pan.value = p.pan; w.gain.value = send; g.connect(q).connect(this.mix.sfx); q.connect(w).connect(this.mix.sfxSend);
    const from = this.mix.now, end = this.mix.note(g, inst, midi, from + delay, 0.5, vel) ? Math.min(this.mix.until, from + delay + 6) : from; this.rings.push(end); setTimeout(() => { q.disconnect(); w.disconnect(); }, (end - from) * 1000 + 400);
  }
  ok(id: string, gap: number): boolean { const now = this.mix.now; if (now - (this.last.get(id) ?? -9) < gap) return false; this.last.set(id, now); return true; }

  /* ---------------------------------------------------------------- the interface */
  /** `n` can also come with the name, 'star_lit:12': uiBus passes on nothing but a name. */
  ui(what: string, n = 0): void {
    const [id, place] = what.split(':'); if (place !== undefined) n = Number(place) || 0;
    const ui = (k: string, g = 1, rate = 1, delay = 0): void => { this.play(k, { g, rate, delay, prio: 3, send: 0.05, vary: 0.4, soft: true }); };
    switch (id) {
      case 'hover': ui('ui_hover'); break; case 'press': case 'click': ui('ui_click'); break; case 'deny': case 'denied': case 'ui_deny': ui('ui_denied'); break; case 'unlock': ui('ui_lock'); break;
      case 'coin': ui('coin_slot'); this.tone('button', this.music.safe(79, 3)[2], 0.01, 0.4); break; case 'type': ui('ui_dial', 0.75, 0.8 + Math.random() * 0.15); break; case 'tie': ui('ui_card'); ui('ui_pin', 0.7, 1, 0.11); break; case 'tick': ui('ui_dial', 0.55, 0.62); break;
      case 'star': { const s = this.music.safe(this.music.tonic(72), 9), k = clamp(n, 0, 2); ui('ui_stamp', 0.8); [0, 2, 4].forEach((d, i) => { this.tone('glock', Math.min(104, s[clamp(k * 2 + d - 1 + (k === 0 ? 1 : 0), 0, 8)] + 12), 0.02 + i * 0.07, 0.75 - i * 0.1); }); this.tone('crystal', s[Math.min(8, k * 2)], 0.02, 0.9); break; }
      // one figure of the sky after the other, each half an octave further up, and each star one step on: a whole figure plays a little tune
      case 'star_lit': case 'star_out': { const fig = Math.floor(n / 10), at = n % 10; ui(id, 1, up(at) * (fig % 2 ? 1.4983 / 2 : 1) * (fig > 3 ? 1.3348 : 1)); break; }
      case 'ab_ready': ui(id, 1, [1, 1.12, 1.26][clamp(n, 0, 2)]); break; case 'ab_last': ui('ab_ready', 0.5, 0.8); break; case 'level_up': this.play(id, { prio: 3, send: 0.2, soft: true, g: 0.7, v: n >= 12 ? 1 : 0 }); break;
      case 'map_wake': case 'learn': case 'star_end': case 'form_take': this.play(id, { prio: 3, send: 0.3, soft: true }); break;
      case 'horn_air': this.skyHorn(false); break; case 'horn_air_low': this.skyHorn(true); break;
      default: if (SFX[id]) ui(id); else if (SFX[`ui_${id}`]) ui(`ui_${id}`); else missing(id);
    }
  }
  /** Wings are coming: three notes from the side they come from, and then the wings themselves, still behind the gate. */
  private skyHorn(low: boolean): void {
    const now = this.mix.now, R = skyUi.routes.filter((q) => q.state !== 'none').sort((a, b) => (a.state === 'soon' ? 0 : 1) - (b.state === 'soon' ? 0 : 1) || Math.max(0, a.eta) - Math.max(0, b.eta))[0], d = R ? this.doors[R.gate] : undefined, pan = d ? Math.sign(this.place(d.x, d.z).pan) * 0.4 : 0;
    this.play('horn_air', { prio: 3, pan, send: 0.3, rate: low ? 0.7492 : 1, bus: 'sky' }); this.mix.duck(-2.9, 1.4); if (!low && d && R) this.air = { x: d.x, z: d.z, from: now + 0.9, to: now + 4.2, bats: R.kinds.length > 0 && R.kinds.every((k) => k.enemy === 'bats') };
  }

  /* ---------------------------------------------------------------- simulation events */
  onEvents(ev: readonly SimEvent[], s: GameState, local: readonly number[]): void {
    this.mine = local; const mine = (by: number): boolean => local.includes(by), who = (by: number): number => (mine(by) || by < 0 ? 1 : 0.55), tower = (plot: number): { x: number; z: number } => { const t = s.towers.find((q) => q.plot === plot); return t ?? this.spots.get(plot) ?? this.listener; }, spot = (id: number): { x?: number; z?: number } => { const t = s.towers.find((q) => q.id === id); return t ? { x: t.x, z: t.z } : {}; };
    this.pace = Math.max(0.5, s.speed || 1); const early = ev.some((e) => e.e === 'waveclear') && ev.some((e) => e.e === 'wave');
    for (const e of ev) switch (e.e) {
      case 'spawn': this.types.set(e.id, e.type); this.pest(e.type, 3); if (e.type === 'stag') this.play('spawn_big', { x: e.x, z: e.z, g: 0.8 }); break;
      case 'hit': this.hit(e, s); break;
      case 'die': {
        if (this.loaded.delete(e.id)) this.caught(e.x, e.z); this.hidden.delete(e.id); const p = { x: e.x, z: e.z }, [id, rate, g] = DEATH[e.type], boss = id === 'die_boss', big = e.scale > 1.3 && !boss, also = ALSO[e.type];
        this.play(id, { ...p, rate: rate * (e.scale > 1 ? 1 / Math.sqrt(e.scale) : 1), g, prio: boss ? 3 : 1, vary: boss ? 1 : 3 }); if (also) this.play(also[0], { ...p, rate: also[1], g: also[2], delay: 0.06, prio: boss ? 2 : 1 }); else if (big) this.play('die_heavy', { ...p, rate: 1.15, g: 0.6 });
        if (boss) { this.mix.duck(-9, 1.5, 2.5); this.music.chime(6, 0.9, 0.55, 'glock'); } this.types.delete(e.id); break;
      }
      case 'split': this.play('split', { x: e.x, z: e.z }); break;
      case 'shieldbreak': this.play('shield_break', { x: e.x, z: e.z }); break;
      case 'shot': this.shot(e, s, who); break;
      case 'impact': this.impact(e, s); break;
      case 'swing': this.swing(e, s, who(e.by)); break;
      case 'chain': { const p = e.pts[0]; this.play('leyden_zap', { x: p[0], z: p[2], g: e.tower > 0 ? 1 : 0.6, rate: 1 + 0.02 * e.pts.length }); break; }
      case 'pulse': this.pulse(e, s); break;
      case 'tower': this.tower(e); break;
      case 'wake': this.wake(e, s); break;
      case 'react': { const id = REACT[e.k]; if (id) this.play(id, { x: e.x, z: e.z, bus: 'react', g: 0.55 + 0.45 * who(e.by), vary: 1.6 }); break; }
      case 'build': {
        const p = tower(e.plot), g = who(e.by), c = this.music.chordTones(this.mix.now, 74, 4); this.claim(`t:${e.tower}`, TOWER_SND[e.tower], 2); this.play('hammer', { ...p, prio: 2, g }); this.play(BUILT[e.tower], { ...p, delay: 0.62, prio: 2, g }); if (e.tower === 'pins') this.play('wall_grow', { ...p, delay: 0.7, prio: 2, g });
        this.tone('crystal', c[0], 0.64, 0.6, p.x, p.z); this.tone('crystal', c[2], 0.76, 0.7, p.x, p.z); break;
      }
      case 'upgrade': {
        const p = tower(e.plot), g = who(e.by), n = 2 + e.level, c = this.music.chordTones(this.mix.now + 0.5, 76, 8); if (e.level >= TOP_LEVEL) { this.claim(`w:${e.tower}`, [`wake_${e.tower}`, 'wake_up'], 2); this.play('wake_up', { ...p, prio: 3, g: 0.5 + 0.5 * g, send: 0.35 }); this.mix.duck(-4, 0.9, 1.4); } else this.play('ratchet', { ...p, prio: 2, g });
        for (let i = 0; i < n; i++) this.tone('glock', c[Math.min(7, i)], 0.52 + i * 0.075, 0.5 + 0.05 * i, p.x, p.z, 0.4); if (e.level >= BRANCH_LEVEL) { this.tone('crystal', c[0], 0.52, 0.8, p.x, p.z, 0.4); this.tone('crystal', c[2], 0.53, 0.7, p.x, p.z, 0.4); } break;
      }
      case 'sell': this.play('sell', { ...tower(e.plot), prio: 2 }); break;
      case 'broke': this.play('wall_fall', { ...tower(e.plot), prio: 2 }); break;
      case 'jam': { const t = s.towers.find((q) => q.id === e.tower), p = t ? { x: t.x, z: t.z } : {}; if (e.kind) this.play(`jam_${e.kind}`, { ...p, prio: 3, vary: 0.8 }); if (this.ok('jamnote', 0.25)) { const c = this.music.safe(this.music.tonic(67), 4); [2, 1, 0].forEach((k, i) => this.tone('crystal', c[k], 0.16 + i * 0.13, 0.62 - 0.08 * i, t?.x, t?.z, 0.15)); } if (t) this.stuck.set(t.id, this.mix.now + 2.4); break; }
      case 'free': { this.stuck.delete(e.tower); const p = spot(e.tower), g = e.by >= 0 ? who(e.by) : 0.6; this.play('unjam', { ...p, g, prio: 2, vary: 0.5 }); if (this.ok('freenote', 0.2)) { const c = this.music.safe(this.music.tonic(67), 4); [0, 1, 2, 3].slice(0, e.by >= 0 ? 4 : 2).forEach((k, i) => this.tone('crystal', c[k], 0.24 + i * 0.075, (0.5 + 0.08 * i) * g, p.x, p.z, 0.25)); } break; }
      case 'pour': {
        if (e.plot < 0) { const k = this.pours, now = this.mix.now; if (now - k.t > 1.2) k.n = 0; k.t = now; const c = this.music.safe(76, 8); this.play('coin_slot', { g: who(e.by), rate: 1.18, prio: 2, vary: 0.3 }); if (this.ok('pournote', 0.09)) this.tone('crystal', c[Math.min(7, k.n++ >> 1)], 0, 0.42 * who(e.by), undefined, undefined, 0.35); break; }
        const q = s.plots[e.plot], f = q && q.cost > 0 ? clamp(q.poured / q.cost, 0, 1) : 1; const p = tower(e.plot); this.play('coin_slot', { ...p, g: who(e.by), rate: 0.86 + 0.42 * f, prio: 2, vary: 0.3 }); break;
      }
      case 'coin': this.play('coin_drop', { x: e.x, z: e.z, prio: 0, delay: 0.08, g: 0.8 }); break;
      case 'pickup': this.pickup(e, who); break;
      case 'income': this.play('money_clink', { ...spot(e.tower), delay: Math.random() * 0.12 }); break;
      case 'lamp': {
        const heavy = e.dmg / Math.max(1, s.lampMaxHp), life = clamp(s.lampHp / Math.max(1, s.lampMaxHp), 0, 1); this.play('lamp_hit', { x: e.x, z: e.z, g: clamp(0.5 + heavy * 9, 0.5, 1.15), rate: 0.7 + 0.3 * life, v: (life < 0.5 ? 2 : 0) + this.r.int(0, 1), prio: 3, vary: 0.2 });
        this.mix.duck(heavy > 0.03 ? -6 : -3, 0.3, 0.9, 0.015); if (this.ok('lampnote', 0.6)) { const k = this.music.safe(84, 2); this.tone('glock', k[1], 0.06, 0.62, e.x, e.z, 0.3); this.tone('glock', k[0], 0.19, 0.72, e.x, e.z, 0.3); } break;
      }
      case 'jaws': [0, 0.34].forEach((k) => this.play('heartbeat', { prio: 3, g: 1, send: 0, vary: 0, delay: k * e.dur, rate: 1 + k * 0.3 })); break;
      case 'lampup': this.lampUp(e.level, who(e.by)); break;
      case 'flare': this.flare(e.x, e.z); break;
      case 'ember': { this.play('lamp_ember', { x: e.x, z: e.z, prio: 3, send: 0.4 }); this.mix.duck(-7, 1.6, 2.6); const k = this.music.safe(this.music.tonic(50), 4); [k[3], k[1], k[0]].forEach((m, i) => this.music.play('horn', m, this.mix.now + 0.45 + i * 0.42, i === 2 ? 1.5 : 0.4, 0.5 - 0.05 * i)); break; }
      case 'lampmend': this.music.chordTones(this.mix.now, 79, 3).forEach((m, i) => this.tone('crystal', m, i * 0.08, 0.34 * who(e.by), this.home.x, this.home.z, 0.5)); break;
      case 'gate': this.gate(s, e); break;
      case 'entrance': this.entrance(s, e); break;
      case 'wave': if (early) this.music.early(); else this.music.waveHorn(!!e.boss); break;
      case 'waveclear': if (!early && (s.wave < s.waves || s.phase !== 'victory')) this.music.waveClear(e.perfect); break;
      case 'boss': {
        const b = BOSS_SFX[e.type], m = s.enemies.find((q) => q.id === e.id), p = m ? { x: m.x, z: m.z } : {}, air = ENEMIES[e.type].alt > 0; this.pest(e.type, 1); this.roared = this.mix.now; if (!air) this.play('boss_land', { ...p, prio: 3, send: 0.35, vary: 0, rate: e.type === 'spider' ? 1.1 : 1 });
        if (b) { this.mix.duck(-4, 1.1, 1.6); this.play(b, { ...p, prio: 3, delay: air ? 0 : 0.22, send: 0.3, vary: 0, g: air ? 0.8 : 0.6 }); } break;
      }
      case 'act': this.act(e, s); break;
      case 'tell': if (this.types.get(e.id) === 'sapper') break; this.play('mech_warn', { x: e.x, z: e.z, g: 0.55, rate: tuned(clamp(1.1 / Math.max(0.5, e.dur), 0.7, 1.5)), prio: 2 }); break;
      case 'bang': { const p = { x: e.x, z: e.z }; if (!e.ok) { this.play('damp', { ...p, prio: 2, g: 0.9 }); break; } this.play('bang', { ...p, prio: 2, rate: clamp(1.15 - e.r * 0.05, 0.85, 1.1), send: 0.25 }); if (this.ok('bangduck', 0.8)) this.mix.duck(-4, 0.2, 0.8, 0.015); break; }
      case 'steal': { this.loaded.add(e.id); const p = { x: e.x, z: e.z }; this.play('thief_grab', { ...p, prio: 3, g: 1, vary: 0.6 }); if (this.types.get(e.id) === 'mouse') this.play('king_laugh', { ...p, prio: 2, delay: 0.42 }); this.mix.duck(-3, 0.35, 0.8, 0.02); break; }
      case 'escaped': { this.loaded.delete(e.id); this.play('thief_gone', { x: e.x, z: e.z, prio: 3, vary: 0.3 }); const c = this.music.safe(this.music.tonic(62), 4); [2, 1, 0].forEach((k, i) => this.tone('harp', c[k], 0.5 + i * 0.16, 0.7 - 0.1 * i, e.x, e.z, 0.4)); break; }
      case 'heal': {
        if (e.what === 'enemy') break; if (e.what === 'tower' && s.towers.find((q) => q.id === e.id)?.type === 'pins') { this.play('wall_grow', { x: e.x, z: e.z, g: 0.8, prio: 1 }); break; }
        if (this.ok(`heal_${e.what}`, 0.6)) this.music.safe(74, 4).slice(0, e.what === 'lamp' ? 3 : 2).forEach((m, i) => this.tone('crystal', m, 0.1 + i * 0.12, e.what === 'lamp' ? 0.5 : 0.36, e.x, e.z, 0.5)); break;
      }
      case 'charmfx': this.charm(e, who(e.by)); break;
      case 'phase': if (e.phase === 'victory') this.won(); else if (e.phase === 'defeat') this.lost(); break;
      case 'dash': this.play('dash', { x: e.x, z: e.z, g: who(e.by) }); break;
      case 'cast': this.cast(e, s, mine(e.by), who(e.by)); break;
      case 'burst': this.burst(e, s, who(e.by)); break;
      // nine signs climb nine steps, and the last one brings the horn
      case 'sign': { this.play('rune_write', { x: e.x, z: e.z, g: who(e.by), vary: 1 }); const L = this.music.safe(this.music.tonic(62), 9), m = L[Math.min(8, e.n % 9)]; this.tone('harp', m, e.dur, 0.7 * who(e.by), e.x, e.z, 0.4); if (e.last) [0, 2, 4].forEach((k) => this.music.play('horn', L[k] > 72 ? L[k] - 12 : L[k], this.mix.now + e.dur, 1, 0.55 * who(e.by))); break; }
      case 'levelup': this.play('level_up', { prio: 3, v: e.level === 12 ? 1 : 0, send: 0.25, soft: true }); this.mix.duck(-3, 0.5, 0.9); break;
      case 'boon': { const c = this.music.chordTones(this.mix.now, 81, 4); [0, 2, 3].forEach((k, i) => this.tone('glock', c[k], 0.05 + i * 0.09, 0.5, undefined, undefined, 0.4)); break; }
      case 'rank': { const own = mine(e.by), form = e.form > 0 && e.rank === 3; if (form) this.extra(abilityOf(s.heroes[e.by]?.hero ?? 'linnea', e.slot).forms[e.form - 1]?.id ?? ''); this.play(form ? 'form_take' : 'rank_up', { prio: own ? 3 : 1, g: own ? 1 : 0.4, send: 0.2, soft: true }); break; }
      case 'chest': this.play('chest_land', { x: e.x, z: e.z, prio: 3, send: 0.25, soft: true }); break;
      case 'chestopen': { this.play('chest_open', { x: e.x, z: e.z, prio: 3, send: 0.3, soft: true }); const c = this.music.safe(this.music.tonic(60), 6); [0, 3, 5].forEach((k, i) => this.tone('bell', Math.min(74, c[k]), 0.2 + i * 0.11, 0.42, e.x, e.z, 0.5)); break; }
      case 'mechwarn': this.mechWarn(s, e.index, e.dur); break;
      case 'mech': this.mech(s, e.index); break;
      case 'draft': this.music.draft(); this.play('ui_page', { prio: 3, delay: 0.1 }); break;
      case 'charm': { this.extra(e.id); const own = mine(e.by); this.play(`bless_${clamp(CHARMS[e.id]?.rarity ?? 0, 0, 2)}`, { prio: own ? 3 : 1, g: own ? 1 : 0.35, send: 0.3, soft: true }); break; }
      case 'ping': { const c = this.music.safe(81, 5), d = [[0, 2], [2, 0], [0, 0], [2, 4]][e.kind & 3]; d.forEach((i, k) => this.tone('glock', c[i], k * 0.13, 0.8, e.x, e.z, 0.4)); break; }
      case 'denied': if (mine(e.by)) this.play('ui_denied', { prio: 3, soft: true }); break;
    }
  }

  /* ---- blows and shots */
  private hit(e: Extract<SimEvent, { e: 'hit' }>, s: GameState): void {
    const p = { x: e.x, z: e.z, prio: 0 }, t = this.types.get(e.id) ?? 'beetle', [id, rate, g] = skin(t); if (e.g) { this.play('hit_door', { ...p, prio: 1, vary: 2 }); return; }
    if (e.crit) { this.play('hit_crit', { ...p, prio: 1 }); if (this.ok('crit', 0.12)) this.tone('button', this.r.pick(this.music.chordTones(this.mix.now, 86, 3)), 0.012, 0.42, e.x, e.z); if (e.src !== 'hammer' && e.src !== 'knife') return; }
    switch (e.src) {
      case 'arrow': case 'bolt': case 'needle': this.play(id, { ...p, g: g * (e.src === 'bolt' ? 1.25 : 1), rate: rate * (e.src === 'needle' ? 1.12 : 1), vary: 3 }); break;
      case 'spear': this.play(id, { ...p, g: g * 1.1, rate: rate * 0.92, vary: 2 }); break; case 'hammer': this.play('hammer_hit', { ...p, prio: 1, vary: 0.6 }); break;
      case 'knife': this.play(id, { ...p, g: g * 0.8, rate: rate * 1.25, vary: 3 }); if (this.behind(e, s)) this.play('knife_back', { ...p, prio: 1, g: 0.9, vary: 1.5 }); break;
      case 'bite': this.bite(e, s); break; case 'shadow': this.play('hit_blade', { ...p, rate: 0.84, g: 0.9, vary: 2 }); break;
      case 'frost': this.play('hit_frost', { ...p, g: 0.55 }); break; case 'melee': this.play('hit_melee', p); break; case 'thorn': this.play('thorn', p); break; case 'blade': this.play('hit_blade', { ...p, rate: hard(t) ? 0.82 : 1, vary: 3 }); break; default: break;
    }
  }
  /** Did one of Ravn's knives come from where it does not look? */
  private behind(e: { id: number; x: number; z: number }, s: GameState): boolean { const m = s.enemies.find((q) => q.id === e.id); if (!m) return false; for (const h of s.heroes) if (h.hero === 'ravn') { const d = Math.hypot(e.x - h.x, e.z - h.z) || 1; if (((e.x - h.x) * Math.sin(m.dir) + (e.z - h.z) * Math.cos(m.dir)) / d > 0.3) return true; } return false; }
  /** Three have teeth or claws: Grim, a falcon and Glo, who has said so already (impact). */
  private bite(e: { x: number; z: number }, s: GameState): void {
    const p = { x: e.x, z: e.z }; if (this.mix.now - this.bitten < 0.05) return; for (const h of s.heroes) if (h.hero === 'ylva' && Math.hypot(h.petX - e.x, h.petZ - e.z) < 2.6) { this.play('grim_bite', { ...p, vary: 1.6 }); return; }
    if (s.towers.some((t) => t.type === 'falcon')) this.play('falcon_hit', { ...p, vary: 2 }); else if (s.heroes.some((h) => h.hero === 'embla')) this.play('glo_bite', p);
  }
  private shot(e: Extract<SimEvent, { e: 'shot' }>, s: GameState, who: (n: number) => number): void {
    const p = { x: e.x, z: e.z };
    if (e.owner >= 0 && e.owner < 100) {
      const h = s.heroes[e.owner], g = who(e.owner), c = this.casts.get(e.owner), casting = !!c && this.mix.now - c.t < 0.3; if (!h) return;
      // what an ability throws is in the voice of the ability
      if (casting && e.kind !== 'arrow' && e.kind !== 'firearrow' && e.kind !== 'needle' && e.kind !== 'ink') return;
      switch (e.kind) { case 'arrow': case 'bolt': case 'firearrow': case 'needle': case 'ink': case 'shard': case 'hammer': case 'knife': this.play(BOW[h.hero], { ...p, g, prio: 1, vary: 0.8 }); break; case 'starling': case 'seed': case 'thorn': case 'spark': this.play('dash', { ...p, g: 0.3 * g, rate: 1.6 }); break; default: break; } return;
    }
    const tw = e.owner >= 100 ? s.towers.find((t) => t.id === e.owner - 100) : null;
    switch (e.kind) {
      case 'pin': case 'arrow': this.play(tw?.branch === 'b' ? 'pin_fan' : 'watch_shot', p); break; case 'longshot': this.play('long_shot', p); break; case 'button': this.play('thimble_shot', { ...p, rate: 1 - 0.04 * ((tw?.level ?? 1) - 1) }); break; case 'iron': this.play('iron_throw', p); break; case 'mothball': this.play('moth_throw', p); break;
      case 'falcon': this.play('falcon_out', { ...p, vary: 1 }); break; case 'soul': this.play('soul_out', p); break; case 'pixie': this.play('pixie_out', { ...p, vary: 0 }); break; case 'rocket': this.play('mortar_up', p); break; case 'nugget': this.play('iron_throw', { ...p, g: 0.7, rate: 1.3 }); break;
      case 'web': this.play('web_shot', { ...p, prio: 2 }); break; case 'spit': this.play('spit', p); break; default: break;
    }
  }
  private impact(e: Extract<SimEvent, { e: 'impact' }>, s: GameState): void {
    const p = { x: e.x, z: e.z };
    switch (e.kind) {
      case 'button': this.play('thimble_land', { ...p, vary: 2 }); break; case 'bead': this.play('bead_land', { ...p, prio: 0, vary: 2 }); break; case 'iron': this.play('iron_slam', { ...p, prio: 2 }); if (this.ok('slamduck', 1.5)) this.mix.duck(-3, 0.15, 0.7, 0.02); break; case 'mothball': this.play('moth_land', p); break;
      case 'web': case 'spit': this.play('web_land', { ...p, rate: e.kind === 'spit' ? 1.3 : 1 }); break; case 'rainarrow': this.play('rain_hit', { ...p, prio: 0, vary: 4 }); break; case 'rootarrow': this.play('root_land', { ...p, prio: 1 }); break; case 'ink': this.play('ink_land', { ...p, vary: 2.5 }); break; case 'shard': this.play('hit_blade', { ...p, prio: 0, rate: 1.2 }); break;
      // Glo's teeth when there is a Glo; otherwise a spark of Flint's
      case 'spark': if (s.heroes.some((h) => h.hero === 'embla' && Math.hypot(h.petX - e.x, h.petZ - e.z) < 3)) { this.bitten = this.mix.now; this.play('glo_bite', { ...p, vary: 1.4 }); } else this.play('hit_spark', { ...p, prio: 0 }); break;
      case 'firearrow': this.play('hit_spark', { ...p, prio: 0, rate: 0.9 }); break; case 'hammer': if (this.ok('greathammer', 1)) this.mix.duck(-6, 0.3, 1.2, 0.015); break; case 'pixie': this.play('pixie_hit', { ...p, prio: 0 }); break;
      case 'rocket': case 'star': this.play(s.towers.some((t) => t.type === 'mortar') ? 'mortar_burst' : 'orb_hit', { ...p, rate: e.kind === 'star' ? 1.15 : 1, vary: 2 }); break; case 'nugget': this.play('coin_rain', { ...p, prio: 2, g: 0.6 }); this.play('titan_hit', { ...p, g: 0.5 }); break; default: break;
    }
  }
  private swing(e: Extract<SimEvent, { e: 'swing' }>, s: GameState, g: number): void {
    const p = { x: e.x, z: e.z, g }; if (s.heroes[e.by]?.hero === 'ylva') { this.play('spear_thrust', { ...p, vary: 1 }); return; }
    // the recording of the chop has its own way down; if the blade is quicker or slower than that, it starts further in
    if (e.step === 3) this.play('saga_chop', { ...p, prio: 2, from: Math.max(0, 0.17 - SWING_HIT[3]), vary: 0.6 }); else this.play('saga_sweep', { ...p, rate: e.step === 2 ? 0.9 : e.step === 4 ? 1.22 : 1.02, vary: 0.8 });
  }
  private burst(e: Extract<SimEvent, { e: 'burst' }>, s: GameState, g: number): void {
    const p = { x: e.x, z: e.z }, hero = s.heroes[e.by]?.hero, cast = this.casts.get(e.by), since = cast ? this.mix.now - cast.t : 99, loud = 0.4 + 0.6 * g;
    switch (e.kind) {
      case 'seam': case 'shards': {
        // what she has caught goes back, in a line or all round; only what she fell into herself becomes whole again
        if ((this.caughtN.get(e.by) ?? 0) > 0 && !((s.heroes[e.by]?.flags ?? 0) & HF.CATCHING) && (e.kind === 'seam' || e.r < 6)) { this.caughtN.delete(e.by); this.play('answer_back', { ...p, g: loud, prio: 2, send: 0.3, vary: 0.3 }); break; }
        this.play(e.kind === 'seam' ? 'saga_seam' : 'saga_whole', { ...p, g: loud, prio: 2, send: 0.3, vary: 0.3 }); if (e.kind === 'shards') this.whole(g); else if (this.ok('seamnote', 0.4)) this.music.chordTones(this.mix.now, 79, 3).forEach((m, i) => this.tone('glock', m, 0.012 * i, 0.5 * g, e.x, e.z, 0.4)); break;
      }
      case 'splash': this.play('ink_splash', { ...p, g: 0.8, vary: 2 }); break; case 'blot': this.play('rune_blot', { ...p, g: loud, prio: 2, send: 0.3, vary: 0.3 }); break; case 'sign': this.play('rune_sign', { ...p, g: loud, vary: 2 }); break;
      case 'liftoff': if (hero !== 'embla' || since > 1) this.play('dash', { ...p, g: 0.6, rate: 0.78 }); break;
      case 'landing': if (hero === 'tinn') this.play('anchor_down', { ...p, g: loud, prio: 2, vary: 1 }); else if (hero === 'tora') this.play('hammer_down', { ...p, g: loud * (e.r > 4 ? 0.8 : 1), rate: e.r > 4 ? 0.86 : 1, prio: 2, vary: 0.8 }); else if (hero === 'embla' && e.r === 2 && cast?.slot === 'r') this.play('dragon_land', { ...p, g: 0.5 * loud, rate: 1.4, prio: 2 }); else this.play('die_heavy', { ...p, g: 0.5, rate: 1.2, vary: 2 }); break;
      // one fire after the other goes up: each a little lower; or the wisp has had enough
      case 'flare': { const now = this.mix.now, k = this.fuses; if (hero === 'flint' && this.zones && [...this.zones.values()].some((z) => z.kind === 'wisp' && Math.hypot(z.x - e.x, z.z - e.z) < 1.2)) { this.play('wisp_burst', { ...p, g: loud, prio: 2 }); break; } if (now - k.t > 0.4) k.n = 0; k.t = now; this.play('flareup', { ...p, g: loud, rate: 1.12 * 0.95 ** k.n, delay: 0.028 * k.n, prio: 2, vary: 0.4 }); k.n++; break; }
      case 'overload': this.play('leyden_zap', { ...p, g: 1.3 * loud, rate: 0.72, prio: 2, send: 0.3 }); this.play('hammer_hit', { ...p, g: loud, rate: 0.75, prio: 2 }); break; case 'star': this.play('leyden_zap', { ...p, g: 0.5 * loud, rate: 1.3 }); break;
      case 'burp': this.play('glo_burp', { ...p, g: loud, prio: 2 }); break; case 'icebreak': this.play('ice_break', { ...p, g: loud * clamp(0.6 + e.r * 0.07, 0.7, 1.1), rate: clamp(1.25 - e.r * 0.05, 0.8, 1.15), prio: 2, send: 0.28, vary: 0.8 }); break;
    }
  }

  /* ---- abilities */
  private cast(e: Extract<SimEvent, { e: 'cast' }>, s: GameState, own: boolean, g: number): void {
    const now = this.mix.now, p = { x: e.x, z: e.z }, id = `cast_${e.hero}_${e.slot}`; this.casts.set(e.by, { slot: e.slot, t: now }); if (own) { const R = this.ready.get(e.by); if (R) R.used[SLOTS.indexOf(e.slot)] = now; } if (e.hero === 'saga' && e.slot === 'c') this.caughtN.delete(e.by);
    // the second press: what was sent out comes back
    if (e.again) { if (e.hero === 'tora') this.play('hammer_throw', { ...p, g: 1.3 * g, rate: 0.78, prio: 2, send: 0.25 }); else if (e.hero === 'embla') this.play('glo_chirp', { ...p, g, prio: 2 }); else this.play(id, { ...p, g: 0.75 * g, rate: 1.1, prio: 2 }); return; }
    if (e.slot !== 'r') {
      this.play(id, { ...p, g, prio: 2, send: 0.25, vary: 0.6 }); if (e.hero === 'ylva' && e.slot === 'a') this.play('leap_land', { x: e.tx, z: e.tz, g, prio: 2, delay: shapeOf('leap', e.form, Math.max(1, e.rank)).delay / this.pace, vary: 1 });
      if (id === 'cast_ravn_c') { this.mix.duck(-4, 0.6, 0.6, 0.03); this.mix.hush(-4, 0.6); } this.evolved(s, e, g); return;
    }
    if (own) { this.play('cutin', { prio: 3, send: 0.2, vary: 0.2 }); const c = this.music.chordTones(now + CUT, 64, 6); c.slice(0, 5).forEach((m, i) => this.tone(i % 2 ? 'glock' : 'harp', i % 2 ? m + 24 > 98 ? m + 12 : m + 24 : m, CUT + i * 0.018, 0.75 - 0.06 * i, undefined, undefined, 0.35)); }
    this.play(id, { ...p, delay: own ? CUT : 0, g: 0.35 + 0.65 * g, prio: 3, send: 0.35, vary: 0.2 }); this.mix.duck(-5, 1.0, 1.8); this.ult(e.hero); this.evolved(s, e, g);
  }
  private evolved(s: GameState, e: Extract<SimEvent, { e: 'cast' }>, g: number): void {
    const own = new Set<string>(); if (e.form > 0) own.add(abilityOf(e.hero, e.slot).forms[e.form - 1].id); for (const id of s.heroes[e.by]?.charms ?? []) if (EVO[id] && CHARMS[id]?.evo && GREAT.has(id) === (e.slot === 'r')) own.add(id);
    for (const id of own) { for (const [k, delay, v] of EVO[id] ?? []) this.play(k, { x: e.x, z: e.z, delay, g: v * g, prio: 2, send: 0.3, vary: 0.4 }); if (id === 'beacon') { const c = this.music.safe(this.music.tonic(60), 5); [0, 2, 4].forEach((d, i) => { this.music.play('horn', Math.min(76, c[d]), this.mix.now + 0.35 + i * 0.19, i === 2 ? 0.9 : 0.17, 0.6 * g); }); } }
  }
  /** Blessings and talents that show themselves are heard too, each by one small word. */
  private charm(e: Extract<SimEvent, { e: 'charmfx' }>, g: number): void {
    const p = { x: e.x, z: e.z };
    // each one she catches rings a step higher
    if (e.id === 'answer') { const n = this.caughtN.get(e.by) ?? 0; this.caughtN.set(e.by, n + 1); this.play('answer_catch', { ...p, g, rate: up(n), prio: 2 }); return; } if (e.id === 'lifeline') { this.play('lifeline_cut', { ...p, g, prio: 1 }); return; } if (e.id === 'temper' || !this.ok('cfx_' + e.id, 0.16)) return;
    switch (e.id) {
      case 'fulldraw': this.play('bow_cross', { ...p, g: 0.9 * g, rate: 0.8 }); this.play('hit_crit', { ...p, g: 0.8 * g, delay: 0.05 }); break; case 'pinningneedle': this.play('hit_melee', { ...p, g: 1.1 * g, rate: 0.9 }); this.tone('button', this.music.safe(86, 2)[0], 0.02, 0.5 * g, e.x, e.z); break;
      case 'echo': { const c = this.music.chordTones(this.mix.now, 81, 3); this.tone('glock', c[0], 0, 0.42 * g, e.x, e.z, 0.5); this.tone('glock', c[0], 0.17, 0.24 * g, e.x, e.z, 0.7); break; } case 'masterkey': this.play('unjam', { ...p, g: 0.55 * g, rate: 1.15 }); break;
      case 'midsummer': case 'powderkegs': this.play('evo_keg', { ...p, g: (e.id === 'midsummer' ? 0.7 : 1) * g, rate: e.id === 'midsummer' ? 1.25 : 1, prio: 2, vary: 2 }); break; case 'starfall': this.play('shield_break', { ...p, g: 0.9 * g, rate: 0.8, prio: 2 }); [3, 2, 0].forEach((k, i) => this.tone('glock', this.music.chordTones(this.mix.now, 84, 4)[k], i * 0.05, 0.5 * g, e.x, e.z, 0.5)); break;
      case 'stitch': this.play('evo_zip', { ...p, g: (e.r > 2 ? 0.6 : 0.4) * g, rate: 1.2 }); break; case 'ravn8a': this.play('knife_back', { ...p, g, rate: 0.9 }); break; case 'motheriswatching': this.play('cast_embla_b', { ...p, g: 0.9 * g, rate: 0.7, prio: 2, send: 0.3 }); break;
      default: this.tone('button', this.r.pick(this.music.safe(84, 4)), 0, 0.35 * g, e.x, e.z);
    }
  }
  /** Each great gesture gets two bars' worth of melody in the island's own key. */
  ult(h: HeroId): void {
    const t = this.mix.now, k = this.music.tonic(62), s = this.music.safe(k, 8), M = this.music, low = (m: number): number => (m > 65 ? m - 12 : m);
    switch (h) {
      case 'linnea': [0, 2, 3].forEach((i, n) => M.play('horn', s[i], t + 0.12 + n * 0.2, n === 2 ? 1.3 : 0.2, 0.7)); break; case 'tinn': [0, 0, 2].forEach((i, n) => M.play('horn', s[i], t + 0.95 + n * 0.11, n === 2 ? 0.7 : 0.09, 0.65)); break;
      case 'naal': s.forEach((m, i) => { M.play('harp', m, t + 0.1 + i * 0.09, 1.5, 0.6); if (i % 2) M.play('crystal', m + 12, t + 0.14 + i * 0.09, 1, 0.5); }); break; case 'saga': [7, 5, 4, 2, 0].forEach((i, n) => M.play('crystal', s[i] + 12, t + 0.1 + n * 0.07 + n * n * 0.012, 0.9, 0.6 - 0.05 * n)); break; case 'rune': [0, 1, 0].forEach((i, n) => M.play('horn', low(s[i]), t + 0.12 + n * 0.26, n === 2 ? 1.2 : 0.24, 0.55)); break;
      // up like sparks, and the last one stays
      case 'flint': { const L = M.safe(k, 13); L.forEach((m, i) => { const at = t + 0.1 + 1.1 * (i / 12) ** 0.85; M.play('harp', m, at, 0.5, 0.5 + 0.02 * i); if (i % 3 === 0 || i === 12) M.play('glock', Math.min(98, m + 12), at, 0.5, 0.42); }); M.play('horn', low(L[0]), t + 1.2, 0.9, 0.55); break; }
      // two notes as low as brass goes, and the drum under the second
      case 'tora': { const d = M.tonic(38), a = d + 7 > 46 ? d - 5 : d + 7; M.play('horn', a, t + 0.12, 0.34, 0.8); M.play('horn', d, t + 0.55, 1.5, 0.9); this.mix.hit(this.mix.sfx, 'taiko', t + 0.55, 0.9); this.mix.hit(this.mix.sfx, 'boom', t + 0.55, 0.6); break; }
      // a flute, and then the brass has understood what it was about
      case 'embla': { const L = M.safe(k + 12, 8); [0, 2, 4, 3, 5].forEach((i, n) => M.play('flute', L[i], t + 0.14 + n * 0.17, n === 4 ? 0.6 : 0.16, 0.7)); [0, 2, 4].forEach((i, n) => M.play('horn', Math.min(74, s[i]), t + 1.0 + n * 0.2, n === 2 ? 1.3 : 0.19, 0.6 + 0.06 * n)); break; }
      // strings lie low over the snow, one horn a long way off
      case 'ylva': [0, 2, 4].forEach((i) => M.play('strings', low(s[i]), t + 0.1, 2.6, 0.5)); M.play('horn', low(s[2]), t + 0.7, 0.4, 0.5); M.play('horn', s[4] > 74 ? s[4] - 12 : s[4], t + 1.15, 1.4, 0.55); break;
      // four of him, and each has his own string
      case 'ravn': [[0, 0], [2, 1], [4, 2], [7, 3]].forEach(([i, n]) => { for (let r = 0; r < 3; r++) M.play('pizz', s[i], t + 0.12 + n * 0.13 + r * 0.52, 0.3, 0.72 - 0.18 * r); }); break;
    }
  }
  /** The pieces are one again: the chord she fell apart from, all at once. */
  private whole(g: number): void { const t = this.mix.now + 0.27, c = this.music.safe(this.music.tonic(55), 6); [0, 2, 4].forEach((k) => this.music.play('horn', c[k], t, 0.9, 0.55 * g)); [0, 2, 4, 5].forEach((k, i) => this.music.play('crystal', c[k] + 24, t + i * 0.03, 1, 0.6 * g)); }

  /* ---- towers */
  private pulse(e: Extract<SimEvent, { e: 'pulse' }>, s: GameState): void {
    const t = s.towers.find((q) => q.id === e.tower), p = { x: e.x, z: e.z };
    switch (e.type) {
      case 'globe': this.play(t?.branch === 'a' ? 'frost_burst' : 'globe_pulse', p); break; case 'leyden': this.play('static_pulse', p); break; case 'lavender': this.play('lav_puff', p); break; case 'toybox': this.play('toy_lid', p); break; case 'pins': this.play('thorn', { ...p, g: 1.2 }); break;
      case 'musicbox': {
        const now = this.mix.now; if (now - this.lastPhrase < (t?.branch === 'b' ? 1.6 : 2.6)) break; this.lastPhrase = now; const c = this.mix.ctx, g = c.createGain(), q = c.createStereoPanner(), w = c.createGain(), a = this.place(e.x, e.z); g.gain.value = 0.62 * (0.4 + 0.6 * a.g); q.pan.value = a.pan; w.gain.value = 0.35;
        g.connect(q).connect(this.mix.sfx); q.connect(w).connect(this.mix.sfxSend); this.music.phrase(t?.branch ?? '', g); setTimeout(() => { q.disconnect(); w.disconnect(); }, 9000); break;
      }
      default: break;
    }
  }
  private tower(e: Extract<SimEvent, { e: 'tower' }>): void {
    const p = { x: e.x, z: e.z }, woke = this.mix.now - (this.last.get(`woke${e.id}`) ?? -9) < 2.5;
    switch (e.k) {
      case 'gust': if (!woke) { const all = e.x === e.x2 && e.z === e.z2; this.play('gust', { ...p, rate: all ? 0.86 : 1, g: all ? 1.15 : 1 }); } break; case 'quake': this.play('titan_hit', { ...p, prio: 2, g: woke ? 0.6 : 1 }); if (!woke) this.play('stone_up', { ...p, delay: 0.62, g: 0.7 }); break;
      case 'mend': this.play('well', p); break; case 'soul': this.play(e.r > 0 ? 'soul_in' : 'soul_out', { ...p, g: e.r > 3 ? 1.1 : 0.9 }); break; case 'port': this.play('port_in', { ...p, prio: 1 }); this.play('port_out', { x: e.x2, z: e.z2, delay: 0.12, prio: 1 }); break; case 'ley': if (!woke) this.play('leyden_zap', { ...p, g: 0.5, rate: 0.8 }); break; case 'toad': this.play('toad', { ...p, vary: 3 }); break;
    }
  }
  /** A great moment. The world makes room, by as much as the one who speaks asks for. */
  private wake(e: Extract<SimEvent, { e: 'wake' }>, s: GameState): void {
    const t = s.towers.find((q) => q.id === e.id); if (!t) return; const again = this.mix.now - (this.last.get(`woke${e.id}`) ?? -9) < 6; this.last.set(`woke${e.id}`, this.mix.now); if (!this.play(`wake_${t.type}`, { x: t.x, z: t.z, prio: 3, bus: 'wake', send: 0.32, vary: 0.2, g: again ? 0.7 : 1 })) return;
    if (t.type === 'globe') { this.mix.duck(-14, 0.3, 0.9, 0.05); this.mix.hush(-16, 0.3); } else if (t.type === 'musicbox') { this.mix.duck(-4, 4, 1.5); this.mix.hush(-4, 4); } else this.mix.duck(-3, 1, 1.4);
  }

  /* ---- gates, bosses, the Hearth */
  /** Heavy things move behind the wall for as long as the gate has left; the recording is entered where it fits. For a boss it stands open a breath too early, and nothing comes. */
  private gate(s: GameState, e: Extract<SimEvent, { e: 'gate' }>): void {
    const d = this.doors[e.gate]; if (!d) return; const boss = !!s.gates[e.gate]?.boss && isBoss(e.type), rate = d.rate * (boss ? 0.85 : 1), left = e.dur / this.pace - (boss ? 0.65 : 0), from = Math.max(0, OPEN - left * rate), wait = Math.max(0, left - OPEN / rate); if (!this.ok('gate', 0.12)) return;
    this.play(d.id, { x: d.x, z: d.z, rate, from, delay: wait, prio: 2, vary: 0.25, send: 0.3, g: boss ? 1.15 : clamp(0.62 + 0.05 * e.n, 0.62, 1) });
  }
  private entrance(s: GameState, e: Extract<SimEvent, { e: 'entrance' }>): void {
    const dur = e.dur / this.pace, p = { x: e.x, z: e.z }, rate: Partial<Record<EnemyId, number>> = { mouse: 0.85, spider: 1.15, hawkmoth: 1.3, dragon: 0.75 }; this.pest(e.type, 1); if (isBoss(e.type)) this.music.entrance(e.type, dur); this.mix.hush(-7, Math.max(0.5, dur - 0.2)); this.play('boss_stir', { ...p, prio: 3, delay: Math.max(0.1, dur - 3.7), send: 0.15, cut: 1500, g: 0.8, vary: 0.4, rate: rate[e.type] ?? 1 });
  }
  /** Felled with the loot still on it. */
  private caught(x: number, z: number): void { this.play('coin_rain', { x, z, prio: 3, vary: 0.6, g: 1.05 }); const c = this.music.safe(this.music.tonic(72), 6); [0, 1, 2, 3, 4].forEach((k, i) => this.tone('glock', Math.min(100, c[k] + 12), 0.05 + i * 0.06, 0.55 + 0.05 * i, x, z, 0.4)); }
  /** Every ring round the Hearth takes one more note along. */
  private lampUp(level: number, g: number): void {
    const n = clamp(level, 1, 6), c = this.music.safe(this.music.tonic(62, true), 9, true), t = 0.44, first = this.ok('lampup', 2.6), v = first ? 1 : 0.72; this.play('lamp_up', { prio: 3, send: 0.4, g: (0.62 + 0.18 * g) * v }); if (first) this.mix.duck(-6, 1.1, 1.6); for (let i = 0; i < 3 + n; i++) this.tone('harp', c[Math.min(8, i)], t + i * 0.06, (0.55 + 0.03 * i) * v, undefined, undefined, 0.5); [0, 2, 4].forEach((k, i) => { this.tone('crystal', c[Math.min(8, k + 2)] + 12, t + (3 + n) * 0.06 + i * 0.012, 0.72 * v, undefined, undefined, 0.5); });
    if (first) [[0, 0], [2, 1], [4, 2], [5, 3]].slice(0, 1 + (n >> 1)).forEach(([k, i]) => { this.music.play('horn', c[k] > 70 ? c[k] - 12 : c[k], this.mix.now + t + 0.05 * i, 1.1, 0.5 + 0.05 * n); });
  }
  /** Out, almost. The twin star takes everything with it. */
  private flare(x: number, z: number): void {
    this.play('lamp_flare', { x, z, prio: 3, send: 0.45, g: 1.05 }); this.mix.duck(-13, 1.1, 2.6, 0.02); this.mix.hush(-12, 1.4); const c = this.music.safe(this.music.tonic(50, true), 9, true), t = this.mix.now + 0.3; [0, 2, 4, 6].forEach((k, i) => { this.music.play('horn', c[k] < 50 ? c[k] + 12 : Math.min(c[k], 74), t + i * 0.014, 2.0, 0.85 - 0.08 * i); });
    c.forEach((m, i) => { this.music.play('harp', m + 12, t + 0.08 + i * 0.045, 2, 0.75); if (i % 2 === 0) this.music.play('crystal', m + 24, t + 0.5 + i * 0.06, 1, 0.6); });
  }
  /** The light runs out from the Hearth over the land, and the glass runs along with it. */
  private won(): void { const p = this.place(this.home.x, this.home.z).pan, to = p > 0 ? -0.6 : 0.6; this.music.victory(); this.silence(); this.play('hearth_run', { prio: 3, pan: p, to, send: 0.4 }); }
  /** It goes out, and the island with it. What blows goes on blowing (index.ts). */
  private lost(): void { this.silence(); this.mix.duck(-14, 1.4, 3, 0.2); this.play('hearth_out', { x: this.home.x, z: this.home.z, prio: 3, send: 0.45 }); this.play('sink', { prio: 3, delay: 0.9, send: 0.25, vary: 0 }); this.music.defeat(); }
  /** Coins climb a ladder for as long as you keep collecting. */
  private pickup(e: Extract<SimEvent, { e: 'pickup' }>, who: (n: number) => number): void {
    const g = who(e.by); if (e.kind === 'oil') { this.play('oil_drop', { x: e.x, z: e.z, g: 0.5 + 0.5 * g, prio: 2 }); const c = this.music.chordTones(this.mix.now, 67, 4); [0, 1, 2].forEach((i) => this.tone('crystal', c[i], 0.12 + i * 0.09, 0.6 * g, e.x, e.z)); return; } if (e.kind === 'spark') { this.music.safe(88, 3).forEach((m, i) => this.tone('glock', m, i * 0.045, 0.4 * g, e.x, e.z)); return; }
    const now = this.mix.now, k = this.streak; if (now - k.t > 1.3) k.n = 0; k.t = now; const at = Math.max(now, k.next); if (at - now > 0.3) return; k.next = at + 0.055; const L = this.music.safe(74, 12), n = k.n++, i = n < 11 ? n : 8 + (n % 4); this.tone('button', L[Math.min(L.length - 1, i)], at - now, (e.kind === 'bigcoin' ? 0.95 : 0.7) * g, e.x, e.z, 0.12); if (e.kind === 'bigcoin' || n % 6 === 5) this.tone('glock', Math.min(104, L[Math.min(L.length - 1, i)] + (e.kind === 'bigcoin' ? 0 : 12)), at - now + 0.012, 0.3 * g, e.x, e.z, 0.3);
  }

  /* ---- what monsters do */
  private act(e: Extract<SimEvent, { e: 'act' }>, s: GameState): void {
    const p = { x: e.x, z: e.z }, t = this.types.get(e.id), roar = t && BOSS_SFX[t], dur = e.dur / this.pace;
    switch (e.act) {
      case 'windup': if (t === 'sapper' || t === 'dragon') break; if (t === 'wyvern') { this.play('wyvern_cry', { ...p, prio: 2, vary: 1 }); break; } if (t === 'stag') this.play('horns', { ...p, prio: 2 }); this.play('spawn_big', { ...p, g: 1.1, prio: 2, rate: 1.1 }); break;
      case 'charge': case 'dive': this.play('iron_throw', { ...p, g: 1.6, prio: 2, rate: 1.2 }); if (t === 'mouse') this.play('king_laugh', { ...p, prio: 2 }); if (t === 'dragon') { const m = s.enemies.find((q) => q.id === e.id); this.play('dragon_land', { x: m?.x ?? e.x, z: m?.z ?? e.z, prio: 3, delay: Math.max(0, dur - 0.02), send: 0.3, vary: 0.3 }); } break;
      case 'sweep': this.play('iron_throw', { ...p, g: 1.7, prio: 2, rate: 0.85, delay: dur * 0.4 }); break; case 'gust': if (t === 'dragon' && e.dur > 1.5) { this.play('dragon_breath', { ...p, prio: 3, send: 0.25, vary: 0.3 }); this.mix.duck(-4, 1.6, 1.2); } else this.play(t === 'dragon' ? 'mech_wings' : 'mech_wind', { ...p, g: 1, prio: 2, rate: 1.1 }); break;
      // one rope after the other, as they come down
      case 'summon': if (t === 'balloon') for (let i = 0; i < 3; i++) this.later((0.5 + i * 0.45) / this.pace, 'rope', { ...p, g: 0.9, vary: 2 }); else this.play(t === 'mouse' ? 'king_laugh' : 'split', { ...p, g: 1.2, prio: 2, rate: 0.8 }); break;
      case 'eat': this.play('chew', { ...p, g: 1.8, prio: 2, rate: 0.7 }); this.play('chew', { ...p, g: 1.6, prio: 2, rate: 0.75, delay: 0.5 }); break; case 'roar': if (roar && this.mix.now - this.roared > 4) { this.roared = this.mix.now; this.play(roar, { ...p, g: 0.75, prio: 3, rate: 1.12, send: 0.3 }); this.mix.duck(-6, 0.9, 2); } else if (t === 'larva') this.play('shield_break', { ...p, g: 0.8 }); break;
      case 'dim': this.play('shade_in', { ...p, g: 2.4, prio: 2, rate: 0.5, send: 0.4 }); break; case 'curl': this.play('hit_stone', { ...p, g: 1.1, rate: 0.7 }); break; default: break;
    }
  }
  private mechAt(s: GameState, i: number): { kind: string; cue: (typeof MECH)[string] } { const kind = mechCue(s.mechs[i]?.id ?? '', this.level ?? s.levelId); return { kind, cue: MECH[kind] }; }
  private mechWarn(s: GameState, i: number, dur: number): void {
    const { kind, cue } = this.mechAt(s, i); if (kind !== 'tram') this.play('mech_warn', { rate: tuned(clamp(1.4 / Math.max(0.7, dur), 0.55, 1.4)), prio: 2, g: cue.warn ? 0.5 : 1 }); for (const [id, delay, g] of cue.warn ?? []) this.play(id, { delay, g, prio: 3, send: 0.3, vary: 0.3 });
  }
  private mech(s: GameState, i: number): void {
    const { kind, cue } = this.mechAt(s, i); for (const [id, delay, g] of cue.go) this.play(id, { delay, g, prio: 3, send: 0.3, vary: 0.4 });
    if (kind === 'bell') { const k = Math.max(48, this.music.tonic(55)); [0, 1.35, 2.7].forEach((d, n) => { this.tone('bell', k, d, 1 - n * 0.18, undefined, undefined, 0.7); this.tone('bell', k - 5 < 48 ? k + 7 : k - 5, d + 0.02, 0.4, undefined, undefined, 0.7); }); }
    if (cue.chime) this.music.safe(this.music.tonic(67), 5).forEach((m, n) => this.tone('crystal', m, [0.04, 0.26, 0.45, 0.62, 0.84][n], 0.62, undefined, undefined, 0.45)); if (kind !== 'tram') this.mix.duck(-4, kind === 'bell' ? 2 : 0.9, kind === 'bell' ? 2 : 1.8);
  }

  /* ---------------------------------------------------------------- things that sound for as long as they are true */
  /** `id` may carry a number, 'loop_fuse#1': then there are two of them. */
  loop(id: string, g: number, x: number, z: number, rate = 1, tau = 0.12): void {
    let L = this.loops.get(id); const now = this.mix.now;
    if (!L) {
      if (g < 0.01) return; const key = `s:${id.split('#')[0]}:0`, b = this.bank.get(key); if (!b) { this.bank.want([key], 3); return; } const c = this.mix.ctx, src = c.createBufferSource(), a = c.createGain(), pan = c.createStereoPanner(); src.buffer = b.buf; src.loop = true; if (b.loop) { src.loopStart = b.loop[0]; src.loopEnd = b.loop[1]; } a.gain.value = 0; src.playbackRate.value = rate;
      src.connect(a).connect(pan).connect(this.mix.sfx); src.start(now, Math.random() * b.buf.duration); src.onended = () => { pan.disconnect(); }; L = { src, g: a, pan, quiet: now }; this.loops.set(id, L);
    }
    const p = this.place(x, z), v = g * p.g; L.g.gain.setTargetAtTime(v, now, v > L.g.gain.value ? tau : tau * 2.2); L.pan.pan.setTargetAtTime(p.pan, now, 0.1); L.src.playbackRate.setTargetAtTime(rate, now, 0.08); if (v > 0.01) L.quiet = now; else if (now - L.quiet > 3) { settle(L.g.gain, now); L.g.gain.setTargetAtTime(0, now, 0.05); L.src.stop(now + 0.4); this.loops.delete(id); }
  }
  silence(): void { const now = this.mix.now; for (const [k, L] of this.loops) { settle(L.g.gain, now); L.g.gain.setTargetAtTime(0, now, 0.15); L.src.stop(now + 1.2); this.loops.delete(k); } this.queue.length = 0; }
  /** Something that will only be said if it is still the case by then: a limit counts from when it sounds, and a break forgets it. */
  private queue: { t: number; id: string; o: Opt }[] = [];
  private later(wait: number, id: string, o: Opt): void { this.queue.push({ t: this.mix.now + wait, id, o }); }

  update(s: GameState, dt: number): void {
    const now = this.mix.now; if (s.phase === 'victory' || s.phase === 'defeat') return;
    for (let i = this.queue.length - 1; i >= 0; i--) if (now >= this.queue[i].t) { const [q] = this.queue.splice(i, 1); this.play(q.id, q.o); }
    for (const t of s.towers) { let q = this.spots.get(t.plot); if (!q) this.spots.set(t.plot, (q = { x: 0, z: 0 })); q.x = t.x; q.z = t.z; if (t.type === 'pins') { const h = this.hp.get(t.id); if (h !== undefined && t.hp < h - 0.01) this.play('chew', { x: t.x, z: t.z, prio: 1, vary: 3 }); this.hp.set(t.id, t.hp); } }
    // footsteps, by distance walked
    for (const h of s.heroes) { const f = this.feet.get(h.id); if (!f) { this.feet.set(h.id, { x: h.x, z: h.z, d: 0 }); continue; } const d = Math.hypot(h.x - f.x, h.z - f.z); f.x = h.x; f.z = h.z; if (h.state !== 'alive' || d > 1.5 || h.dashT > 0 || h.flags & HF.RIDING) continue; f.d += d; if (f.d > 1.25) { f.d = 0; this.play(h.hero === 'tinn' ? 'step_tin' : 'step', { x: h.x, z: h.z, prio: 0, send: 0.02, vary: 3 }); } }
    // whoever comes out of the Knights' Hall; ghosts, wolves, copies and riders have been heard already
    const sold = new Set<number>(); let marching = 0; for (const q of s.soldiers) {
      sold.add(q.id); if (!this.soldiers.has(q.id)) { const p = { x: q.x, z: q.z, delay: 0.02 }; if (q.kind === 'tin') { this.play('toy_lid', p); if (this.ok('called', 7)) this.play('knight_call', { ...p, delay: 0.25, prio: 1 }); } else if (q.kind === 'drummer') this.play('drum_roll', p); else if (q.kind === 'nutcracker') this.play('nut_crack', p); }
      if (q.kind !== 'stag' && q.kind !== 'ghost' && q.kind !== 'icewolf' && q.kind !== 'copy' && q.moving > 0.2) marching++;
    }
    this.soldiers = sold; this.marching -= dt; if (marching && this.marching <= 0) { this.marching = 1.6; const q = s.soldiers.find((k) => k.moving > 0.2)!; this.play('toy_march', { x: q.x, z: q.z, g: 0.55, prio: 0 }); }
    this.loopT -= dt; if (this.loopT > 0) return; const step = 0.08 - this.loopT; this.loopT = 0.08; if (this.ok('attend', 0.5)) this.attend(s); this.watch(s, now); this.beds(s, now, step);
    // whoever is stuck goes on complaining, quietly
    for (const [id, t] of this.stuck) if (now > t) { const q = s.towers.find((k) => k.id === id); if (!q?.jam) { this.stuck.delete(id); continue; } this.stuck.set(id, now + 2.6 + this.r.next()); this.play('jam_knock', { x: q.x, z: q.z, g: 0.22, prio: 1, rate: 1.3, vary: 4 }); }
    const life = s.lampHp / Math.max(1, s.lampMaxHp); if (s.phase === 'wave' && life < 0.35 && now > this.beat) { this.beat = now + 0.62 + life * 1.5; this.play('heartbeat', { prio: 3, g: 1.15 - life, send: 0, vary: 0 }); }
  }

  /** Much of what towers do is no event: a rune is suddenly there and then it is gone, a flame is lit, a dragon is out. Whoever comes into a running game hears none of what was there before. */
  private watch(s: GameState, now: number): void {
    const was = this.zones, is: NonNullable<Effects['zones']> = new Map(), has = (id: number): boolean => s.towers.some((t) => t.id === id);
    for (const z of s.zones) {
      is.set(z.id, { kind: z.kind, x: z.x, z: z.z, owner: z.owner, p: z.p }); const p = { x: z.x, z: z.z }, fresh = !!was && !was.has(z.id);
      if (z.kind === 'rune') { if (fresh) this.play('rune_lay', { ...p, prio: 0 }); } else if (z.kind === 'drake') { if (fresh && z.p !== 1) this.play('drake_out', p); if (was && z.t > 0.25 && this.ok(`drake${z.id}`, 1.2)) this.play('drake_fire', { ...p, g: z.p === 1 ? 1.2 : 1, rate: z.p === 1 ? 0.8 : 1 }); } else if (z.kind === 'twister' && was && this.ok(`twist${z.id}`, 1.1)) this.play('gust', { ...p, g: 0.7, rate: 0.84 });
    }
    if (was) for (const [id, q] of was) if (q.kind === 'rune' && !is.has(id) && has(q.owner - 100) && s.phase === 'wave') this.play('rune_go', { x: q.x, z: q.z, g: q.p ? 1.25 : 1, rate: q.p ? 0.7492 : 1, prio: 1 }); this.zones = is;
    let box: { x: number; z: number } | null = null;
    for (const t of s.towers) {
      const p = { x: t.x, z: t.z }, k = this.works.get(t.id), lit = t.type === 'brazier' ? t.ramp > 0.35 : t.type === 'lens' ? t.beams.length > 0 : false; if (!k) { this.works.set(t.id, { shotT: t.shotT, mode: t.mode, lit }); continue; }
      if (t.shotT !== k.shotT) { k.shotT = t.shotT; if (t.type === 'orrery') this.play('orb_hit', { ...p, prio: 0 }); else if (t.type === 'hex') this.play('hex_word', p); } if (t.mode !== k.mode) { k.mode = t.mode; if (t.type === 'pylon') this.play('ley_switch', { ...p, v: t.mode & 3, prio: 2 }); }
      if (lit !== k.lit && (t.type === 'lens' || lit || t.ramp < 0.05)) { k.lit = lit; if (lit && this.ok(`lit${t.id}`, 1.5)) this.play(t.type === 'lens' ? 'lens_flare' : 'fire_lick', { ...p, g: t.type === 'lens' ? 1 : 1.1 }); } if (t.type === 'moneybox' && !t.jam) box ??= t;
    }
    if (box && now > this.picks) { if (this.picks) this.play('mine_pick', { x: box.x, z: box.z, prio: 0, vary: 2 }); this.picks = now + this.r.range(6, 14); }
    // the hammer that was out is in her hand again
    for (const q of s.projectiles) if (q.kind === 'hammer' && q.owner >= 0 && q.owner < 100) this.flying.set(q.id, { owner: q.owner, x: q.x, z: q.z });
    if (this.flying.size) { const out = new Set(s.projectiles.map((q) => q.id)); for (const [id, q] of this.flying) if (!out.has(id)) { this.flying.delete(id); const h = s.heroes[q.owner]; if (h && Math.hypot(h.x - q.x, h.z - q.z) < 3.4) this.play('hammer_catch', { x: h.x, z: h.z, g: this.mine.includes(q.owner) ? 1 : 0.55, vary: 1 }); } }
    for (const h of s.heroes) if (h.hero === 'embla' && h.petS === 0 && !(h.flags & HF.RIDING)) { if (now > this.chirp) { if (this.chirp) this.play('glo_chirp', { x: h.petX, z: h.petZ, prio: 0, vary: 2 }); this.chirp = now + this.r.range(14, 30); } }
    for (const slot of this.mine) { const h = s.heroes[slot]; if (h) this.charged(h, now, !!s.draft?.options[slot]?.length); }
  }
  /** The player's own abilities: back after a while, one more in store, and the great one. Nothing of it while there are cards to choose from. */
  private charged(h: Hero, now: number, cards: boolean): void {
    const cd = [h.aCd, h.bCd, h.cCd], most = [h.aCdMax, h.bCdMax, h.cCdMax], n = [h.aN, h.bN, h.cN], R = this.ready.get(h.id); if (!R) { this.ready.set(h.id, { cd, n, r: h.rCharge, used: [-9, -9, -9, -9] }); return; }
    for (let i = 0; i < 3; i++) {
      const more = n[i] > R.n[i], one = more && R.n[i] > 0, back = R.cd[i] > 0 && cd[i] <= 0; if (most[i] <= 3 || cards || now - R.used[i] < 0.5 || (!more && !(back && n[i] === 0))) continue;
      this.play('ab_ready', { prio: 3, soft: true, send: 0.08, g: one ? 0.5 : 1, rate: one ? 0.8 : [1, 1.12, 1.26][i] });
    }
    if (h.rCharge >= 1 && R.r < 1 && h.rR > 0 && !cards) this.play('ab_great', { prio: 3, soft: true, send: 0.3 }); R.cd = cd; R.n = n; R.r = h.rCharge;
  }

  /** Sums over the island: wings, feet, fire, and the towers that hum. */
  private beds(s: GameState, now: number, step: number): void {
    type Sum = [n: number, x: number, z: number, k: number]; const L = this.listener, sum = (): Sum => [0, 0, 0, 0], lens = sum(), wing = sum(), skit = sum(), hawk = sum(), legs = sum(), fire = sum(), march = sum(), moons = sum(), ley = sum(), pant = sum();
    const put = (a: Sum, x: number, z: number, w: number): void => { const d = Math.hypot(x - L.x, z - L.z), k = w / (1 + (d / (L.dist * 0.4)) ** 2); a[0] += w; a[1] += x * k; a[2] += z * k; a[3] += k; }, at = (a: Sum): [number, number] => (a[3] > 1e-4 ? [a[1] / a[3], a[2] / a[3]] : [L.x, L.z]), far = (e: { x: number; z: number }): number => Math.hypot(e.x - L.x, e.z - L.z), soft = (n: number, k: number): number => 1 - Math.exp(-n / k);
    let ramp = 0, mouse: { x: number; z: number; v: number } | null = null, sack: { x: number; z: number } | null = null, flock: { x: number; z: number } | null = null, burner: { x: number; z: number } | null = null, goblins = 0, pace = 0, wire = 0; const fuses: { x: number; z: number }[] = [];
    for (const t of s.towers) switch (t.type) { case 'lens': if (t.beams.length) { put(lens, t.x, t.z, 1); ramp = Math.max(ramp, t.ramp); } break; case 'brazier': if (t.ramp > 0.05) put(fire, t.x, t.z, 1.1 * t.ramp); break; case 'orrery': if (!t.jam) put(moons, t.x, t.z, 1); break; case 'pylon': if (!t.jam) { put(ley, t.x, t.z, 1); wire = Math.max(wire, t.level); } break; default: break; }
    for (const e of s.enemies) {
      this.types.set(e.id, e.type); if (e.flags & EF.INSIDE) continue; if (e.flags & EF.LOADED) { this.loaded.add(e.id); sack ??= e; } if (e.flags & EF.BURNING) put(fire, e.x, e.z, 0.25);
      if (e.type === 'shade') { const gone = !!(e.flags & EF.HIDDEN); if (gone !== this.hidden.has(e.id)) { if (gone) this.hidden.add(e.id); else this.hidden.delete(e.id); this.play(gone ? 'shade_in' : 'shade_out', { x: e.x, z: e.z }); } if (gone) continue; }
      if (e.type === 'mouse') { mouse = { x: e.x, z: e.z, v: e.speed }; continue; } const still = e.flags & (EF.FROZEN | EF.STUNNED | EF.ASLEEP);
      if (e.type === 'hawkmoth') put(hawk, e.x, e.z, 1); else if (e.type === 'bats') { if (!flock || far(e) < far(flock)) flock = e; } else if (e.type === 'balloon') { if (!burner || far(e) < far(burner)) burner = e; } else if (e.type === 'dragon' && e.act === 'pant') put(pant, e.x, e.z, 1); else if (WINGS.has(e.type)) put(wing, e.x, e.z, e.type === 'dragon' ? 4 : e.type === 'hornet' || e.type === 'wyvern' ? 1.8 : 1);
      else if (LEGS.has(e.type)) put(legs, e.x, e.z, (e.type === 'spiderling' ? 0.14 : 1) * clamp(e.speed / 3, 0.2, 1.4)); else if (e.type === 'sapper' && e.act === 'windup') fuses.push(e); else if (e.alt >= 0 && !still) { if (e.type === 'ant') { goblins++; pace += e.speed; put(march, e.x, e.z, 1); } put(skit, e.x, e.z, 1); }
    }
    for (const z of s.zones) if (z.kind === 'fire') put(fire, z.x, z.z, 0.8); else if (z.kind === 'flamewall') put(fire, z.x, z.z, 2);
    if (this.air) { if (now > this.air.to) this.air = null; else if (now > this.air.from) { if (this.air.bats) flock ??= this.air; else put(wing, this.air.x, this.air.z, 3); } }
    const t2 = this.music.tonic(40) - 45, key = 2 ** ((t2 > 1 ? t2 - 12 : t2) / 12), troop = goblins >= 6 ? soft(goblins, 7) : 0, W = this.key;
    this.loop('loop_lens', lens[0] ? (0.35 + 0.65 * ramp) * Math.min(1.4, lens[0] ** 0.5) : 0, ...at(lens), key * 2 ** ((ramp - 1) * 5 / 12), 0.1); this.loop('loop_sizzle', lens[0] ? 0.3 + 0.8 * ramp : 0, ...at(lens), 0.9 + 0.2 * ramp, 0.1); this.loop('loop_wings', soft(wing[0], 4) * 1.15, ...at(wing), 1, 0.3); this.loop('loop_skitter', soft(skit[0], 14), ...at(skit), 0.92 + 0.16 * soft(skit[0], 20), 0.3);
    this.loop('loop_hawk', hawk[0] ? 0.9 : 0, ...at(hawk), 1, 0.4); this.loop('loop_legs', Math.min(1, legs[0]), ...at(legs), 0.7 + 0.45 * Math.min(1.4, legs[0]), 0.2); this.loop('loop_fire', soft(fire[0], 1.4), ...at(fire), 1, 0.2); this.loop('loop_march', troop, ...at(march), clamp(pace / Math.max(1, goblins) / 2.4, 0.7, 1.4), 0.4);
    this.loop('loop_bats', flock ? 1 : 0, flock?.x ?? L.x, flock?.z ?? L.z, 1, 0.25); this.loop('loop_burner', burner ? 1 : 0, burner?.x ?? L.x, burner?.z ?? L.z, 1, 0.3); this.loop('loop_pant', pant[0] ? 1 : 0, ...at(pant), 1, 0.3); for (let i = 0; i < 2; i++) { const f = fuses[i]; this.loop(`loop_fuse#${i}`, f ? 1.2 : 0, f?.x ?? L.x, f?.z ?? L.z, 1, 0.05); }
    // the moons turn and the stones hum, in the key of the island: softer in a fight, and never more than one voice each. A Ley Stone hums a fifth higher for every level
    const calm = s.phase === 'wave' ? 0.7 : 1; this.loop('loop_moons', moons[0] ? 0.8 * calm : 0, ...at(moons), W, 0.5); this.loop('loop_ley', ley[0] ? 0.8 * calm / (1 + 0.16 * (wire - 1)) : 0, ...at(ley), W * [1, 1, 1.5, 2.25, 3, 3][clamp(wire, 0, 5)], 0.5);
    if (sack && now > this.jingle) { this.jingle = now + 0.34 + 0.2 * this.r.next(); this.play('thief_jingle', { x: sack.x, z: sack.z, prio: 2, vary: 2 }); }
    if (mouse) { this.thud += mouse.v * step; if (this.thud > 1.9) { this.thud = 0; this.play('king_step', { x: mouse.x, z: mouse.z, prio: 2, vary: 1.5 }); } }
  }
}
