/** From simulation events to sound: who speaks, how loudly, from where, and who has to wait. */
import type { Bank } from './bank';
import { clamp, Rand } from './dsp/core';
import type { InstId } from './dsp/instruments';
import { CUT, OPEN, SFX } from './dsp/sfx';
import { settle, type Mix } from './mix';
import type { Music } from './music';
import { isBoss } from './scores';
import { planGates, type GateStyle } from '@/kit/gates/plan';
import { loadDef } from '@/levels';
import { SWING_HIT } from '@/content/heroes';
import { EF, type BurstKind, type EnemyId, type GameState, type HeroId, type LevelId, type SimEvent, type TowerId } from '@/sim/types';

export interface Listener { x: number; z: number; dist: number; yaw: number /* degrees */ }
interface Opt { x?: number; z?: number; g?: number; rate?: number; delay?: number; send?: number; prio?: number /* 0 chatter … 3 must be heard */; cut?: number; vary?: number; from?: number /* start this far into the recording */ }
/** Crowd control per sound: least seconds between starts, most at once. */
const LIMIT: Record<string, [number, number]> = {
  hit_chitin: [0.045, 4], hit_lint: [0.05, 4], hit_shell: [0.05, 4], hit_crit: [0.09, 3], hit_frost: [0.32, 2], hit_spark: [0.06, 3], hit_melee: [0.07, 3], thorn: [0.09, 2],
  die_pop: [0.035, 6], die_poof: [0.045, 5], die_flutter: [0.06, 4], die_heavy: [0.09, 3], die_spore: [0.12, 2], split: [0.08, 2], shield_break: [0.1, 2],
  bow_long: [0.05, 4], bow_cross: [0.05, 4], bow_match: [0.05, 4], bow_needle: [0.05, 4], watch_shot: [0.05, 4], pin_fan: [0.07, 3], long_shot: [0.08, 3], thimble_shot: [0.06, 4], thimble_land: [0.05, 4], bead_land: [0.04, 4], iron_slam: [0.12, 2], moth_land: [0.08, 3], moth_throw: [0.08, 3],
  leyden_zap: [0.07, 4], static_pulse: [0.15, 2], globe_pulse: [0.45, 2], frost_burst: [0.2, 2], lav_puff: [0.18, 3], rain_hit: [0.035, 5], web_land: [0.1, 2], spit: [0.09, 3], coin_drop: [0.06, 3], coin_slot: [0.035, 4], chew: [0.16, 3], lamp_hit: [0.28, 2], mech_warn: [0.5, 2], mech_tram: [8, 1], mech_pass: [0.6, 2], toy_march: [0.8, 1], step: [0.09, 3], step_tin: [0.09, 3], spawn_big: [0.5, 1], ui_hover: [0.03, 3], ui_dial: [0.02, 4], squeak: [0.4, 1], gate: [0.3, 3],
  hit_blade: [0.06, 3], saga_sweep: [0.08, 3], saga_chop: [0.12, 2], saga_shard: [0.07, 3], rune_cast: [0.08, 3], ink_land: [0.07, 3], ink_splash: [0.09, 3], rune_write: [0.12, 3], rune_sign: [0.07, 4],
  sw_musket: [0.07, 3], sw_snip: [0.09, 2], sw_top: [0.16, 2], sw_marble: [0.08, 3], sw_plane: [0.09, 3], sw_cuckoo: [0.3, 2], sw_button: [0.06, 3], sw_light: [0.5, 1], sw_boom: [0.09, 3], sw_many: [0.13, 3], sw_hurt: [0.13, 2], sw_jar: [0.07, 3],
  thief_jingle: [0.16, 2], thief_grab: [0.12, 2], coin_rain: [0.1, 3], unjam: [0.08, 3], jam_glue: [0.2, 2], jam_web: [0.2, 2], jam_sting: [0.2, 2], jam_dust: [0.25, 2], jam_knock: [0.2, 2], evo_keg: [0.09, 3], evo_zip: [0.12, 2],
};
export const LINT = new Set<EnemyId>(['dustbunny', 'dustling', 'moth', 'larva', 'mold', 'mouse', 'hawkmoth']), SHELL = new Set<EnemyId>(['pillbug', 'stag', 'weevil', 'hornet', 'centipede']), WINGS = new Set<EnemyId>(['moth', 'hornet']);
export const DEATH: Record<EnemyId, [id: string, rate: number, g: number]> = {
  silverfish: ['die_pop', 1.35, 0.7], beetle: ['die_pop', 1, 1], dustbunny: ['die_poof', 0.9, 1], dustling: ['die_poof', 1.4, 0.7], moth: ['die_flutter', 1, 1], pillbug: ['die_pop', 0.72, 1.15], ant: ['die_pop', 1.2, 0.8], earwig: ['die_pop', 0.85, 1], larva: ['die_poof', 1.05, 1], woodworm: ['die_pop', 0.9, 0.9],
  weevil: ['die_pop', 0.8, 1.05], mold: ['die_spore', 1, 1], hornet: ['die_flutter', 0.8, 1.25], stag: ['die_heavy', 1, 1], spiderling: ['die_pop', 1.5, 0.65], spider: ['die_boss', 1.05, 1], centipede: ['die_boss', 1, 1], mouse: ['die_boss', 0.9, 1], hawkmoth: ['die_boss', 0.95, 1],
};
const BUILT: Record<TowerId, string> = { watch: 'built_wood', thimble: 'built_metal', globe: 'built_glass', lens: 'built_glass', leyden: 'built_glass', lavender: 'built_metal', toybox: 'built_wood', musicbox: 'built_wood', moneybox: 'built_metal', pins: 'built_metal' };
const BOW: Record<HeroId, string> = { linnea: 'bow_long', tinn: 'bow_cross', flint: 'bow_match', naal: 'bow_needle', saga: 'saga_shard', rune: 'rune_cast' };
const MADE: Record<BurstKind, string> = { seam: 'saga_seam', shards: 'saga_whole', splash: 'ink_splash', blot: 'rune_blot', sign: 'rune_sign' };
/** What each diorama's mechanism sounds like: while it gathers itself, and when it goes. Several pieces may sound together: [effect, delay, gain]. */
type Cue = readonly [id: string, delay: number, g: number][];
const T = (id: string, g = 1, delay = 0): Cue[number] => [id, delay, g];
const MECH: Record<string, { warn?: Cue; go: Cue; chime?: true }> = {
  tide: { go: [T('mech_water')] }, gust: { go: [T('mech_wind', 1.25)] }, bell: { go: [T('mech_heavy', 0.35)] }, icebreak: { warn: [T('mech_saw')], go: [T('mech_ice')] }, lanterns: { go: [T('mech_lantern')], chime: true }, sluice: { warn: [T('mech_stone', 0.75)], go: [T('mech_water')] }, sandstorm: { warn: [T('mech_wind', 0.7)], go: [T('mech_sand', 1.2), T('mech_wind', 0.5, 0.2)] },
  tram: { warn: [T('mech_tram')], go: [T('mech_pass')] }, hammer: { go: [T('mech_heavy', 1.15)] }, pump: { go: [T('mech_bubbles', 1.2)] }, storm: { warn: [T('mech_wind', 0.8)], go: [T('mech_storm')] }, glue: { go: [T('mech_glue')] }, tape: { go: [T('mech_tape')] }, toy: { go: [T('mech_toy')] },
};
const MECH_LEVEL: Record<LevelId, string> = { cove: 'tide', mill: 'gust', stave: 'bell', aurora: 'icebreak', garden: 'lanterns', temple: 'sluice', oasis: 'sandstorm', raincity: 'tram', forge: 'hammer', aquarium: 'pump', clouds: 'storm', workshop: 'toy', testbed: 'toy' };
/** Unknown ids fall back to what the diorama is about. */
export const mechCue = (id: string, level: LevelId): string => { const k = id.replace(/[\d_-]+$/, ''); return k in MECH ? k : MECH_LEVEL[level]; };
const CORE = ['ui_', 'hit_', 'die_pop', 'die_poof', 'coin_', 'hammer', 'built_', 'ratchet', 'lamp_hit', 'dash', 'step', 'cutin', 'thief_', 'jam_', 'unjam', 'coin_rain', 'watch_shot', 'heartbeat', 'sell'];
/** What a gate is made of, by ear: [recording, pitch]. A shell is thin stone, a jar is thinner still, a mine door is wood with iron on it. */
export const GATE: Record<GateStyle, readonly [string, number]> = {
  tunnel: ['gate_stone', 1], culvert: ['gate_stone', 0.92], idol: ['gate_stone', 0.82], drain: ['gate_metal', 1.1], jar: ['gate_stone', 1.28], shell: ['gate_stone', 1.18], burrow: ['gate_soft', 0.9], hedge: ['gate_soft', 1.12], nest: ['gate_soft', 1.2], cloud: ['gate_soft', 1], log: ['gate_wood', 0.9], hatch: ['gate_wood', 1.06], crate: ['gate_wood', 1.16],
  mousehole: ['gate_wood', 1.2], loft: ['gate_wood', 1], hollow: ['gate_wood', 0.84], mine: ['gate_metal', 0.9], pipe: ['gate_metal', 1.18], furnace: ['gate_metal', 0.8], vent: ['gate_metal', 1.24], wreck: ['gate_metal', 0.86], ice: ['gate_ice', 1], book: ['gate_paper', 1], lantern: ['gate_paper', 1.2],
};
interface Door { id: string; rate: number; x: number; z: number }
/** The rolled gesture of an ability after its evolution: laid over the ordinary one. */
export const EVO: Record<string, Cue> = {
  cloudburst: [T('evo_thunder')], followingrain: [T('evo_thunder', 0.4), T('dash', 0.9, 0.3), T('dash', 0.8, 0.75)], herd: [T('evo_hooves', 1.1, 0.1)], frostriders: [T('evo_frost', 1, 0.15), T('evo_hooves', 0.4, 0.3)], doubleload: [T('q_tinn', 0.7, 0.35)], naileddown: [T('evo_nails', 1, 0.14)], reserves: [T('drum_roll', 1.3, 0.3), T('toy_march', 1.4, 0.9)], powderkegs: [T('evo_keg', 0.4, 0.35), T('built_wood', 0.8, 0.5)],
  twostrokes: [T('bow_match', 1, 0.1)], slowburn: [T('evo_ember', 1.1, 0.15)], midsummer: [T('evo_ember', 1, 0.3), T('evo_keg', 0.5, 0.25)], beacon: [T('evo_ember', 1, 0.4), T('lamp_up', 0.6, 0.1)], overlock: [T('evo_sew', 1, 0.08)], drawstring: [T('evo_zip', 1, 0.1)], lining: [T('evo_quilt', 1, 0.15)], tailorsrush: [T('evo_snip', 1, 0.1), T('evo_sew', 0.6, 0.45)],
  goldwire: [T('evo_zip', 0.8, 0.22)], goodasnew: [T('hit_crit', 0.8, 0.2), T('saga_shard', 1.2, 0.3)], dinnerservice: [T('r_saga', 0.5, 1.15)], strongermended: [T('lamp_up', 0.45, 3.35)], ellipsis: [T('ink_splash', 0.9, 0.5), T('ink_splash', 0.8, 1), T('ink_splash', 0.7, 1.5)], exclamation: [T('hit_crit', 1, 0.06), T('iron_throw', 1, 0.02)], epilogue: [T('q_rune', 0.6, 0.9)], errata: [T('ui_page', 1.8, 0.4), T('rune_write', 1.4, 0.7)],
};
/** evolutions of the great ability; the others belong to the small one */
const GREAT = new Set(['herd', 'frostriders', 'reserves', 'powderkegs', 'midsummer', 'beacon', 'lining', 'tailorsrush', 'dinnerservice', 'strongermended', 'epilogue', 'errata']);
export const BOSS_SFX: Partial<Record<EnemyId, string>> = { spider: 'boss_spider', centipede: 'boss_centipede', mouse: 'boss_mouse', hawkmoth: 'boss_hawkmoth' };
export const uiKeys = (): string[] => Object.keys(SFX).filter((k) => k.startsWith('ui_')).flatMap(keys);
export const keys = (id: string): string[] => Array.from({ length: SFX[id].n }, (_, v) => `s:${id}:${v}`);

/** A bed that follows the state of play: started on demand, tuned and panned while it runs. */
interface Loop { src: AudioBufferSourceNode; g: GainNode; pan: StereoPannerNode; quiet: number }

export class Effects {
  /** voices at once; Night Swarm makes do with fewer */ cap = 36;
  listener: Listener = { x: 0, z: 0, dist: 46, yaw: 0 }; private voices: { id: string; end: number; prio: number; g: GainNode }[] = []; private last = new Map<string, number>(); private heat = new Map<string, { v: number; t: number }>(); private loops = new Map<string, Loop>(); private types = new Map<number, EnemyId>(); private spots = new Map<number, { x: number; z: number }>(); private hp = new Map<number, number>(); private feet = new Map<number, { x: number; z: number; d: number }>(); private soldiers = new Set<number>(); private beat = 0; private streak = { n: 0, t: -9, next: 0 }; private thud = 0; private marching = 0; private loopT = 0; private lastPhrase = -9; private r = new Rand(77); private level: LevelId | null = null; private warned = 0; private loaded = new Set<number>(); private stuck = new Map<number, number>(); private doors: Door[] = []; private roared = -9; private jingle = 0; private pours = { n: 0, t: -9 }; private pace = 1;
  constructor(private readonly mix: Mix, private readonly bank: Bank, private readonly music: Music) {}

  /** Most likely sounds first. */
  prepare(scene: 'menu' | LevelId): void {
    const all = Object.keys(SFX), core = all.filter((k) => CORE.some((c) => k.startsWith(c))), ui = all.filter((k) => k.startsWith('ui_')); this.bank.want(ui.flatMap(keys), 1); if (scene === 'menu') return; this.level = scene; this.reset(); this.doors = []; void loadDef(scene).then((d) => { if (this.level === scene) { this.doors = planGates(d).map((g) => ({ id: GATE[g.style]?.[0] ?? 'gate_stone', rate: GATE[g.style]?.[1] ?? 1, x: g.x, z: g.z })); this.bank.want([...new Set(this.doors.map((q) => q.id))].flatMap(keys), 4); } }).catch(() => undefined); this.bank.want(core.flatMap(keys), 3); this.bank.want(all.filter((k) => k.startsWith('bow_')).flatMap(keys), 3); const here = new Set((scene === 'workshop' ? ['glue', 'tape'] : [MECH_LEVEL[scene]]).flatMap((k) => [...(MECH[k].warn ?? []), ...MECH[k].go]).map((q) => q[0])); this.bank.want(all.filter((k) => !core.includes(k) && !k.startsWith('loop_') && !k.startsWith('gate_') && !k.startsWith('evo_') && (!k.startsWith('mech_') || k === 'mech_warn' || here.has(k))).flatMap(keys), 6); this.bank.want(all.filter((k) => k.startsWith('loop_')).flatMap(keys), 7);
  }
  private reset(): void { this.types.clear(); this.spots.clear(); this.hp.clear(); this.feet.clear(); this.soldiers.clear(); this.streak = { n: 0, t: -9, next: 0 }; this.loaded.clear(); this.stuck.clear(); this.roared = -9; }

  /* ---------------------------------------------------------------- one voice */
  /** tuned notes that still ring */ private rings: number[] = [];
  /** how many are sounding, noises and notes together */ get busy(): number { const now = this.mix.now; let n = 0; for (const v of this.voices) if (v.end > now) n++; if (this.rings.length) this.rings = this.rings.filter((t) => t > now); return n + this.rings.length; }
  place(x: number, z: number): { g: number; pan: number; far: number } {
    const L = this.listener, dx = x - L.x, dz = z - L.z, a = L.yaw * Math.PI / 180, right = dx * Math.cos(a) - dz * Math.sin(a), d = Math.hypot(dx, dz), R = Math.max(10, L.dist * 0.5); return { g: (1 / (1 + (d / (R * 1.15)) ** 2)) * clamp((46 / Math.max(14, L.dist)) ** 0.4, 0.75, 1.35), pan: clamp(right / R, -1, 1) * 0.72, far: clamp(d / R, 0, 1.6) };
  }
  /** Make room without cutting anybody off in mid-wave. */
  private hushVoice(g: GainNode): void { const now = this.mix.now; settle(g.gain, now); g.gain.setTargetAtTime(0, now, 0.012); }
  play(id: string, o: Opt = {}): boolean {
    const spec = SFX[id]; if (!spec) return false; const now = this.mix.now, t = now + (o.delay ?? 0), lim = LIMIT[id], prio = o.prio ?? 1; if (lim && t - (this.last.get(id) ?? -9) < lim[0]) return false;
    const b = this.bank.get(`s:${id}:${this.mix.variant(id, spec.n)}`) ?? this.bank.get(`s:${id}:0`); if (!b) { this.bank.want(keys(id), 3); return false; } let same = 0; for (let i = this.voices.length - 1; i >= 0; i--) { const v = this.voices[i]; if (v.end < now) this.voices.splice(i, 1); else if (v.id === id) same++; }
    if (lim && same >= lim[1]) { if (prio < 2) return false; const v = this.voices.find((q) => q.id === id)!; this.hushVoice(v.g); this.voices.splice(this.voices.indexOf(v), 1); }
    if (this.busy >= this.cap) { let k = -1; this.voices.forEach((v, i) => { if (v.prio < prio && (k < 0 || v.prio < this.voices[k].prio)) k = i; }); if (k < 0) { if (prio < 3) return false; k = 0; } if (this.voices[k]) { this.hushVoice(this.voices[k].g); this.voices.splice(k, 1); } }
    // a crowd gets quieter per head, or two hundred beetles become a machine gun
    const h = this.heat.get(id) ?? { v: 0, t: now }; h.v = h.v * Math.exp(-(now - h.t) / 0.5) + 1; h.t = now; this.heat.set(id, h); const crowd = 1 / (1 + 0.16 * Math.max(0, h.v - 1.5)); const p = o.x === undefined ? { g: 1, pan: 0, far: 0 } : this.place(o.x, o.z!); const g = (o.g ?? 1) * (prio > 2 ? Math.max(0.6, p.g) : p.g) * (prio >= 2 ? 1 : crowd * this.r.range(0.84, 1.12)); if (g < 0.02) return false;
    const c = this.mix.ctx, a = c.createGain(), s = c.createBufferSource(), rate = (o.rate ?? 1) * 2 ** ((this.r.next() - 0.5) * (o.vary ?? 1.2) / 12); s.buffer = b.buf; s.playbackRate.value = rate; a.gain.value = g; let head: AudioNode = s; const cut = o.cut ?? (p.far > 0.9 ? 15000 - 6000 * p.far : 0); if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.4; s.connect(f); head = f; } head.connect(a); let end: AudioNode = a; if (Math.abs(p.pan) > 0.03) { const q = c.createStereoPanner(); q.pan.value = p.pan; a.connect(q); end = q; } end.connect(prio >= 2 ? this.mix.sfx : this.mix.chat); if (prio > 2 && !id.startsWith('ui_')) this.mix.hush(-6, 0.45); const sd = o.send ?? 0.12 + 0.16 * p.far; let w: GainNode | null = null; if (sd > 0.01) { w = c.createGain(); w.gain.value = sd; end.connect(w).connect(this.mix.sfxSend); }
    const from = o.from ?? 0; if (from > 0.01) { a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.setTargetAtTime(g, t, 0.015); } s.start(t, from); s.onended = () => { end.disconnect(); w?.disconnect(); }; this.last.set(id, t); this.voices.push({ id, end: t + (b.buf.duration - from) / rate, prio, g: a }); return true;
  }
  /** a tuned note on the effects bus */
  tone(inst: InstId, midi: number, delay: number, vel: number, x?: number, z?: number, send = 0.25): void {
    if (this.busy >= this.cap) return; const c = this.mix.ctx, g = c.createGain(), q = c.createStereoPanner(), w = c.createGain(), p = x === undefined ? { g: 1, pan: 0 } : this.place(x, z!); g.gain.value = 0.35 + 0.65 * p.g; q.pan.value = p.pan; w.gain.value = send; g.connect(q).connect(this.mix.sfx); q.connect(w).connect(this.mix.sfxSend); const from = this.mix.now, end = this.mix.note(g, inst, midi, from + delay, 0.5, vel) ? Math.min(this.mix.until, from + delay + 6) : from; this.rings.push(end); setTimeout(() => { q.disconnect(); w.disconnect(); }, (end - from) * 1000 + 400);
  }

  /* ---------------------------------------------------------------- the interface */
  ui(id: string, n = 0): void {
    const ui = (k: string, g = 1, rate = 1): void => { this.play(k, { g, rate, prio: 3, send: 0.05, vary: 0.4 }); };
    switch (id) {
      case 'hover': ui('ui_hover'); break; case 'press': case 'click': ui('ui_click'); break; case 'stamp': ui('ui_stamp'); break; case 'dial': ui('ui_dial'); break; case 'open': ui('ui_open'); break; case 'close': ui('ui_close'); break; case 'deny': case 'denied': ui('ui_denied'); break;
      case 'coin': { ui('coin_slot'); this.tone('button', this.music.safe(79, 3)[2], 0.01, 0.4); break; } case 'type': ui('ui_dial', 0.75, 0.8 + Math.random() * 0.15); break; case 'tie': ui('ui_card'); this.play('ui_pin', { g: 0.7, prio: 3, delay: 0.11, send: 0.05 }); break; case 'switch': ui('ui_switch'); break; case 'tick': ui('ui_dial', 0.55, 0.62); break;
      case 'star': { const s = this.music.safe(this.music.tonic(72), 9), k = clamp(n, 0, 2); ui('ui_stamp', 0.8); [0, 2, 4].forEach((d, i) => { this.tone('glock', Math.min(104, s[clamp(k * 2 + d - 1 + (k === 0 ? 1 : 0), 0, 8)] + 12), 0.02 + i * 0.07, 0.75 - i * 0.1); }); this.tone('mbox', s[Math.min(8, k * 2)], 0.02, 0.9); break; }
      case 'page': ui('ui_page'); break; case 'card': ui('ui_card'); break; case 'lock': case 'unlock': ui('ui_lock'); break; case 'pin': ui('ui_pin'); break;
    }
  }

  /* ---------------------------------------------------------------- simulation events */
  onEvents(ev: readonly SimEvent[], s: GameState, local: readonly number[]): void {
    const mine = (by: number): boolean => local.includes(by), who = (by: number): number => (mine(by) || by < 0 ? 1 : 0.55); const tower = (plot: number): { x: number; z: number } => { const t = s.towers.find((q) => q.plot === plot); return t ?? this.spots.get(plot) ?? this.listener; };
    this.pace = Math.max(0.5, s.speed || 1); const early = ev.some((e) => e.e === 'waveclear') && ev.some((e) => e.e === 'wave');
    for (const e of ev) switch (e.e) {
      case 'spawn': this.types.set(e.id, e.type); if (e.type === 'stag') this.play('spawn_big', { x: e.x, z: e.z, g: 0.8 }); break;
      case 'hit': this.hit(e); break;
      case 'die': {
        if (this.loaded.delete(e.id)) this.caught(e.x, e.z);
        const [id, rate, g] = DEATH[e.type]; const big = e.scale > 1.3 && !id.includes('boss'); this.play(big ? 'die_heavy' : id, { x: e.x, z: e.z, rate: (big ? 1.15 : rate) * (e.scale > 1 ? 1 / Math.sqrt(e.scale) : 1), g: g * (big ? 0.8 : 1), prio: id === 'die_boss' ? 3 : 1, vary: 3 }); if (id === 'die_boss') { this.mix.duck(-9, 1.5, 2.5); if (e.type === 'mouse') this.play('squeak', { x: e.x, z: e.z, delay: 0.05, prio: 2 }); this.music.chime(6, 0.9, 0.55, 'glock'); } this.types.delete(e.id); break;
      }
      case 'split': this.play('split', { x: e.x, z: e.z }); break;
      case 'shieldbreak': this.play('shield_break', { x: e.x, z: e.z }); break;
      case 'shot': this.shot(e, s, who); break;
      case 'impact': this.impact(e); break;
      case 'chain': { const p = e.pts[0]; this.play('leyden_zap', { x: p[0], z: p[2], g: e.tower > 0 ? 1 : 0.6, rate: 1 + 0.02 * e.pts.length }); break; }
      case 'pulse': this.pulse(e, s); break;
      case 'build': { const p = tower(e.plot), k = BUILT[e.tower]; this.play('hammer', { ...p, prio: 2, g: who(e.by) }); this.play(k, { ...p, delay: 0.62, prio: 2, g: who(e.by) }); const c = this.music.chordTones(this.mix.now, 74, 4); this.tone('kalimba', c[0], 0.64, 0.6, p.x, p.z); this.tone('kalimba', c[2], 0.76, 0.7, p.x, p.z); break; }
      case 'upgrade': { const p = tower(e.plot); this.play('ratchet', { ...p, prio: 2, g: who(e.by) }); const n = 2 + e.level, c = this.music.chordTones(this.mix.now + 0.5, 76, 8); for (let i = 0; i < n; i++) this.tone('glock', c[Math.min(7, i)], 0.52 + i * 0.075, 0.5 + 0.05 * i, p.x, p.z, 0.4); if (e.level === 4) { this.tone('mbox', c[0], 0.52, 0.8, p.x, p.z, 0.4); this.tone('mbox', c[2], 0.53, 0.7, p.x, p.z, 0.4); } break; }
      case 'sell': this.play('sell', { ...tower(e.plot), prio: 2 }); break;
      case 'broke': this.play('broke', { ...tower(e.plot), prio: 2 }); break;
      case 'jam': { const t = s.towers.find((q) => q.id === e.tower), p = t ? { x: t.x, z: t.z } : {}; this.play(`jam_${e.kind}`, { ...p, prio: 3, vary: 0.8 }); if (this.ok('jamnote', 0.25)) { const c = this.music.safe(this.music.tonic(67), 4); [2, 1, 0].forEach((k, i) => this.tone('kalimba', c[k], 0.16 + i * 0.13, 0.62 - 0.08 * i, t?.x, t?.z, 0.15)); } if (t) this.stuck.set(t.id, this.mix.now + 2.4); break; }
      case 'free': { this.stuck.delete(e.tower); const t = s.towers.find((q) => q.id === e.tower), g = e.by >= 0 ? who(e.by) : 0.6; this.play('unjam', { ...(t ? { x: t.x, z: t.z } : {}), g, prio: 2, vary: 0.5 }); if (this.ok('freenote', 0.2)) { const c = this.music.safe(this.music.tonic(67), 4); [0, 1, 2, 3].slice(0, e.by >= 0 ? 4 : 2).forEach((k, i) => this.tone('kalimba', c[k], 0.24 + i * 0.075, (0.5 + 0.08 * i) * g, t?.x, t?.z, 0.25)); } break; }
      case 'pour': {
        if (e.plot < 0) { const k = this.pours, now = this.mix.now; if (now - k.t > 1.2) k.n = 0; k.t = now; const c = this.music.safe(76, 8); this.play('coin_slot', { g: who(e.by), rate: 1.18, prio: 2, vary: 0.3 }); if (this.ok('pournote', 0.09)) this.tone('mbox', c[Math.min(7, k.n++ >> 1)], 0, 0.42 * who(e.by), undefined, undefined, 0.35); break; }
        const q = s.plots[e.plot], f = q && q.cost > 0 ? clamp(q.poured / q.cost, 0, 1) : 1; const p = tower(e.plot); this.play('coin_slot', { ...p, g: who(e.by), rate: 0.86 + 0.42 * f, prio: 2, vary: 0.3 }); break; }
      case 'coin': this.play('coin_drop', { x: e.x, z: e.z, prio: 0, delay: 0.08, g: 0.8 }); break;
      case 'pickup': this.pickup(e, who); break;
      case 'income': { const t = s.towers.find((q) => q.id === e.tower); this.play('money_clink', { ...(t ? { x: t.x, z: t.z } : {}), delay: Math.random() * 0.12 }); break; }
      case 'lamp': { const heavy = e.dmg / Math.max(1, s.lampMaxHp); this.play('lamp_hit', { x: e.x, z: e.z, g: clamp(0.5 + heavy * 9, 0.5, 1.15), prio: 3, vary: 0.2 }); this.mix.duck(heavy > 0.03 ? -6 : -3, 0.3, 0.9, 0.015); if (this.ok('lampnote', 0.6)) { const k = this.music.safe(84, 2); this.tone('glock', k[1], 0.06, 0.62, e.x, e.z, 0.3); this.tone('glock', k[0], 0.19, 0.72, e.x, e.z, 0.3); } break; }
      case 'lampup': this.lampUp(e.level, who(e.by)); break;
      case 'flare': this.flare(e.x, e.z); break;
      case 'ember': { this.play('lamp_ember', { x: e.x, z: e.z, prio: 3, vary: 0, send: 0.4 }); this.mix.duck(-7, 1.6, 2.6); const k = this.music.safe(this.music.tonic(50), 4); [k[3], k[1], k[0]].forEach((m, i) => this.music.play('horn', m, this.mix.now + 0.45 + i * 0.42, i === 2 ? 1.5 : 0.4, 0.5 - 0.05 * i)); break; }
      case 'gate': this.gate(s, e); break;
      case 'entrance': this.entrance(s, e); break;
      case 'wave': if (early) this.music.early(); else this.music.waveHorn(!!e.boss); break;
      case 'waveclear': if (!early && (s.wave < s.waves || s.phase !== 'victory')) this.music.waveClear(e.perfect); break;
      case 'boss': { const b = BOSS_SFX[e.type], m = s.enemies.find((q) => q.id === e.id), p = m ? { x: m.x, z: m.z } : {}; this.roared = this.mix.now; this.play('boss_land', { ...p, prio: 3, send: 0.35, vary: 0, rate: e.type === 'hawkmoth' ? 1.25 : e.type === 'spider' ? 1.1 : 1 }); if (b) { this.mix.duck(-4, 1.1, 1.6); this.play(b, { ...p, prio: 3, delay: 0.22, send: 0.3, vary: 0, g: 0.6 }); } break; }
      case 'act': this.act(e); break;
      case 'tell': this.play('mech_warn', { x: e.x, z: e.z, g: 0.55, rate: clamp(1.1 / Math.max(0.5, e.dur), 0.8, 1.7), prio: 2 }); break;
      case 'steal': this.loaded.add(e.id); this.play('thief_grab', { x: e.x, z: e.z, prio: 3, g: 1, vary: 0.6 }); this.play('squeak', { x: e.x, z: e.z, g: 0.8, delay: 0.42, rate: 1.25 }); this.mix.duck(-3, 0.35, 0.8, 0.02); break;
      case 'escaped': { this.loaded.delete(e.id); this.play('thief_gone', { x: e.x, z: e.z, prio: 3, vary: 0.3 }); const c = this.music.safe(this.music.tonic(62), 4); [2, 1, 0].forEach((k, i) => this.tone('harp', c[k], 0.5 + i * 0.16, 0.7 - 0.1 * i, e.x, e.z, 0.4)); break; }
      case 'heal': if (e.what === 'lamp') { const c = this.music.safe(74, 4); c.slice(0, 3).forEach((m, i) => this.tone('kalimba', m, 0.1 + i * 0.12, 0.5, e.x, e.z, 0.5)); } break;
      case 'charmfx': this.charm(e, who(e.by)); break;
      case 'phase': if (e.phase === 'victory') { this.music.victory(); this.silence(); } else if (e.phase === 'defeat') { this.play('broke', { prio: 3, g: 0.8, rate: 0.8 }); this.music.defeat(); this.silence(); } break;
      case 'dash': this.play('dash', { x: e.x, z: e.z, g: who(e.by) }); break;
      case 'q': this.play(`q_${e.hero}`, { x: e.x, z: e.z, g: who(e.by), prio: 2, send: 0.25 }); this.evolved(s, e.by, 'q', e.x, e.z, who(e.by)); break;
      case 'r': { const own = mine(e.by); if (own) { this.play('cutin', { prio: 3, send: 0.2, vary: 0.2 }); const c = this.music.chordTones(this.mix.now + CUT, 64, 6); c.slice(0, 5).forEach((m, i) => this.tone(i % 2 ? 'glock' : 'harp', i % 2 ? m + 24 > 98 ? m + 12 : m + 24 : m, CUT + i * 0.018, 0.75 - 0.06 * i, undefined, undefined, 0.35)); }
        this.play(`r_${e.hero}`, { x: e.x, z: e.z, delay: own ? CUT : 0, g: 0.35 + 0.65 * who(e.by), prio: 3, send: 0.35, vary: 0.2 }); this.mix.duck(-5, 1.0, 1.8); this.ult(e.hero); this.evolved(s, e.by, 'r', e.x, e.z, who(e.by)); break; }
      // the recording of the chop has its own way down; if the blade is quicker or slower than that, it starts further in
      case 'swing': if (e.step === 3) { const lands = 0.17, from = Math.max(0, lands - SWING_HIT[3]); this.play('saga_chop', { x: e.x, z: e.z, g: who(e.by), prio: 2, from, vary: 0.6 }); } else this.play('saga_sweep', { x: e.x, z: e.z, g: who(e.by), rate: e.step === 2 ? 0.9 : 1.02, vary: 0.8 }); break;
      case 'burst': { const id = MADE[e.kind], big = e.kind === 'seam' || e.kind === 'shards' || e.kind === 'blot'; this.play(id, { x: e.x, z: e.z, g: big || e.kind === 'sign' ? 0.4 + 0.6 * who(e.by) : 0.8, prio: big ? 2 : 1, send: big ? 0.3 : 0.18, vary: big ? 0.3 : 2 }); if (e.kind === 'shards') this.whole(who(e.by)); if (e.kind === 'seam' && this.ok('seamnote', 0.4)) this.music.chordTones(this.mix.now, 79, 3).forEach((m, i) => this.tone('glock', m, 0.012 * i, 0.5 * who(e.by), e.x, e.z, 0.4)); break; }
      // nine signs climb nine steps, and the last one brings the horn
      case 'sign': { this.play('rune_write', { x: e.x, z: e.z, g: who(e.by), vary: 1 }); const L = this.music.safe(this.music.tonic(62), 9), m = L[Math.min(8, e.n % 9)]; this.tone('harp', m, e.dur, 0.7 * who(e.by), e.x, e.z, 0.4); if (e.last) [0, 2, 4].forEach((k) => this.music.play('horn', L[k] > 72 ? L[k] - 12 : L[k], this.mix.now + e.dur, 1, 0.55 * who(e.by))); break; }
      case 'mechwarn': this.mechWarn(s, e.index, e.dur); break;
      case 'mech': this.mech(s, e.index); break;
      case 'draft': this.music.draft(); this.play('ui_page', { prio: 3, delay: 0.1 }); break;
      case 'charm': { const cue = EVO[e.id]; if (cue) this.bank.want(cue.flatMap(([k]) => keys(k)), 3); } if (e.id === 'midsummer' || e.id === 'powderkegs') this.bank.want(keys('evo_keg'), 3); if (mine(e.by)) { this.play('ui_pin', { prio: 3 }); this.music.chime(4, 0.06, 0.5, 'mbox'); } break;
      case 'ping': { const c = this.music.safe(81, 5), d = [[0, 2], [2, 0], [0, 0], [2, 4]][e.kind & 3]; d.forEach((i, k) => this.tone('glock', c[i], k * 0.13, 0.8, e.x, e.z, 0.4)); break; }
      case 'denied': if (mine(e.by)) this.play('ui_denied', { prio: 3 }); break;
    }
  }
  ok(id: string, gap: number): boolean { const now = this.mix.now; if (now - (this.last.get(id) ?? -9) < gap) return false; this.last.set(id, now); return true; }
  private hit(e: Extract<SimEvent, { e: 'hit' }>): void {
    const p = { x: e.x, z: e.z, prio: 0 }, t = this.types.get(e.id) ?? 'beetle'; if (e.crit) { this.play('hit_crit', { ...p, prio: 1 }); if (this.ok('crit', 0.12)) this.tone('button', this.r.pick(this.music.chordTones(this.mix.now, 86, 3)), 0.012, 0.42, e.x, e.z); return; }
    switch (e.src) { case 'arrow': case 'bolt': case 'needle': this.play(LINT.has(t) ? 'hit_lint' : SHELL.has(t) ? 'hit_shell' : 'hit_chitin', { ...p, g: e.src === 'bolt' ? 1.25 : 1, rate: e.src === 'needle' ? 1.12 : 1, vary: 3 }); break; case 'frost': this.play('hit_frost', { ...p, g: 0.55 }); break; case 'melee': this.play('hit_melee', p); break; case 'thorn': this.play('thorn', p); break; case 'blade': this.play('hit_blade', { ...p, rate: SHELL.has(t) ? 0.82 : 1, vary: 3 }); break; default: break; }
  }
  private shot(e: Extract<SimEvent, { e: 'shot' }>, s: GameState, who: (n: number) => number): void {
    const p = { x: e.x, z: e.z }; if (e.owner >= 0 && e.owner < 100) { const h = s.heroes[e.owner]; const id = h ? BOW[h.hero] : 'bow_long'; if (e.kind === 'arrow' || e.kind === 'bolt' || e.kind === 'firearrow' || e.kind === 'needle' || e.kind === 'ink' || e.kind === 'shard') this.play(id, { ...p, g: who(e.owner), prio: 1, vary: 0.8 }); return; }
    const tw = e.owner >= 100 ? s.towers.find((t) => t.id === e.owner - 100) : null;
    switch (e.kind) { case 'pin': this.play(tw?.branch === 'b' ? 'pin_fan' : 'watch_shot', p); break; case 'longshot': this.play('long_shot', p); break; case 'button': this.play('thimble_shot', { ...p, rate: 1 - 0.04 * ((tw?.level ?? 1) - 1) }); break; case 'iron': this.play('iron_throw', p); break; case 'mothball': this.play('moth_throw', p); break; case 'web': this.play('web_shot', { ...p, prio: 2 }); break; case 'spit': this.play('spit', p); break; default: break; }
  }
  private impact(e: Extract<SimEvent, { e: 'impact' }>): void {
    const p = { x: e.x, z: e.z };
    switch (e.kind) { case 'button': this.play('thimble_land', { ...p, vary: 2 }); break; case 'bead': this.play('bead_land', { ...p, prio: 0, vary: 2 }); break; case 'iron': this.play('iron_slam', { ...p, prio: 2 }); if (this.ok('slamduck', 1.5)) this.mix.duck(-3, 0.15, 0.7, 0.02); break; case 'mothball': this.play('moth_land', p); break; case 'web': case 'spit': this.play('web_land', { ...p, rate: e.kind === 'spit' ? 1.3 : 1 }); break; case 'rainarrow': this.play('rain_hit', { ...p, prio: 0, vary: 4 }); break; case 'spark': this.play('hit_spark', { ...p, prio: 0 }); break; case 'ink': this.play('ink_land', { ...p, vary: 2.5 }); break; case 'shard': this.play('hit_blade', { ...p, prio: 0, rate: 1.2 }); break; default: break; }
  }
  private pulse(e: Extract<SimEvent, { e: 'pulse' }>, s: GameState): void {
    const t = s.towers.find((q) => q.id === e.tower), p = { x: e.x, z: e.z };
    switch (e.type) {
      case 'globe': this.play(t?.branch === 'a' ? 'frost_burst' : 'globe_pulse', p); break; case 'leyden': this.play('static_pulse', p); break; case 'lavender': this.play('lav_puff', p); break; case 'toybox': this.play('toy_lid', p); break;
      case 'musicbox': { const now = this.mix.now; if (now - this.lastPhrase < (t?.branch === 'b' ? 1.6 : 2.6)) break; this.lastPhrase = now; const c = this.mix.ctx, g = c.createGain(), q = c.createStereoPanner(), w = c.createGain(), a = this.place(e.x, e.z); g.gain.value = 0.62 * (0.4 + 0.6 * a.g); q.pan.value = a.pan; w.gain.value = 0.35; g.connect(q).connect(this.mix.sfx); q.connect(w).connect(this.mix.sfxSend); this.music.phrase(t?.branch ?? '', g); setTimeout(() => { q.disconnect(); w.disconnect(); }, 9000); break; }
      default: break;
    }
  }
  /** Heavy things move behind the wall for as long as the gate has left; the recording is entered where it fits. For a boss it stands open a breath too early, and nothing comes. */
  private gate(s: GameState, e: Extract<SimEvent, { e: 'gate' }>): void {
    const d = this.doors[e.gate]; if (!d) return; const boss = !!s.gates[e.gate]?.boss && isBoss(e.type), rate = d.rate * (boss ? 0.85 : 1), left = e.dur / this.pace - (boss ? 0.65 : 0), from = Math.max(0, OPEN - left * rate), wait = Math.max(0, left - OPEN / rate); if (!this.ok('gate', 0.12)) return;
    this.play(d.id, { x: d.x, z: d.z, rate, from, delay: wait, prio: 2, vary: 0.25, send: 0.3, g: boss ? 1.15 : clamp(0.62 + 0.05 * e.n, 0.62, 1) });
  }
  private entrance(s: GameState, e: Extract<SimEvent, { e: 'entrance' }>): void {
    const dur = e.dur / this.pace, p = { x: e.x, z: e.z }; if (isBoss(e.type)) this.music.entrance(e.type, dur); this.mix.hush(-7, Math.max(0.5, dur - 0.2)); this.play('boss_stir', { ...p, prio: 3, delay: Math.max(0.1, dur - 3.7), send: 0.15, cut: 1500, g: 0.8, vary: 0.4, rate: e.type === 'mouse' ? 0.85 : e.type === 'spider' ? 1.15 : e.type === 'hawkmoth' ? 1.3 : 1 });
  }
  /** Felled with the loot still on it. */
  private caught(x: number, z: number): void { this.play('coin_rain', { x, z, prio: 3, vary: 0.6, g: 1.05 }); const c = this.music.safe(this.music.tonic(72), 6); [0, 1, 2, 3, 4].forEach((k, i) => this.tone('glock', Math.min(100, c[k] + 12), 0.05 + i * 0.06, 0.55 + 0.05 * i, x, z, 0.4)); }
  /** Every step up the Lamp takes one more note along. */
  private lampUp(level: number, g: number): void {
    const n = clamp(level, 1, 6), c = this.music.safe(this.music.tonic(62, true), 9, true), t = 0.44, first = this.ok('lampup', 2.6), v = first ? 1 : 0.72; this.play('lamp_up', { prio: 3, vary: 0, send: 0.4, g: (0.62 + 0.18 * g) * v }); if (first) this.mix.duck(-6, 1.1, 1.6); for (let i = 0; i < 3 + n; i++) this.tone('harp', c[Math.min(8, i)], t + i * 0.06, (0.55 + 0.03 * i) * v, undefined, undefined, 0.5); [0, 2, 4].forEach((k, i) => { this.tone('mbox', c[Math.min(8, k + 2)] + 12, t + (3 + n) * 0.06 + i * 0.012, 0.72 * v, undefined, undefined, 0.5); });
    if (first) [[0, 0], [2, 1], [4, 2], [5, 3]].slice(0, 1 + (n >> 1)).forEach(([k, i]) => { this.music.play('horn', c[k] > 70 ? c[k] - 12 : c[k], this.mix.now + t + 0.05 * i, 1.1, 0.5 + 0.05 * n); });
  }
  /** Out, almost. The spare flame takes everything with it. */
  private flare(x: number, z: number): void {
    this.play('lamp_flare', { x, z, prio: 3, vary: 0, send: 0.45, g: 1.05 }); this.mix.duck(-13, 1.1, 2.6, 0.02); this.mix.hush(-12, 1.4); const c = this.music.safe(this.music.tonic(50, true), 9, true), t = this.mix.now + 0.3; [0, 2, 4, 6].forEach((k, i) => { this.music.play('horn', c[k] < 50 ? c[k] + 12 : Math.min(c[k], 74), t + i * 0.014, 2.0, 0.85 - 0.08 * i); }); c.forEach((m, i) => { this.music.play('harp', m + 12, t + 0.08 + i * 0.045, 2, 0.75); if (i % 2 === 0) this.music.play('mbox', m + 24, t + 0.5 + i * 0.06, 1, 0.6); });
  }
  private evolved(s: GameState, by: number, slot: 'q' | 'r', x: number, z: number, g: number): void {
    const own = s.heroes[by]?.charms; if (!own) return; for (const id of own) { const cue = EVO[id]; if (!cue || GREAT.has(id) !== (slot === 'r')) continue; for (const [k, delay, v] of cue) this.play(k, { x, z, delay, g: v * g, prio: 2, send: 0.3, vary: 0.4 }); if (id === 'beacon') { const c = this.music.safe(this.music.tonic(60), 5); [0, 2, 4].forEach((d, i) => { this.music.play('horn', Math.min(76, c[d]), this.mix.now + 0.35 + i * 0.19, i === 2 ? 0.9 : 0.17, 0.6 * g); }); } }
  }
  /** Charms that show themselves are heard too, each by one small word. */
  private charm(e: Extract<SimEvent, { e: 'charmfx' }>, g: number): void {
    const p = { x: e.x, z: e.z }; if (!this.ok('cfx_' + e.id, 0.16)) return;
    switch (e.id) {
      case 'fulldraw': this.play('bow_cross', { ...p, g: 0.9 * g, rate: 0.8 }); this.play('hit_crit', { ...p, g: 0.8 * g, delay: 0.05 }); break; case 'pinningneedle': this.play('hit_melee', { ...p, g: 1.1 * g, rate: 0.9 }); this.tone('button', this.music.safe(86, 2)[0], 0.02, 0.5 * g, e.x, e.z); break;
      case 'echo': { const c = this.music.chordTones(this.mix.now, 81, 3); this.tone('glock', c[0], 0, 0.42 * g, e.x, e.z, 0.5); this.tone('glock', c[0], 0.17, 0.24 * g, e.x, e.z, 0.7); break; } case 'masterkey': this.play('unjam', { ...p, g: 0.55 * g, rate: 1.15 }); break;
      case 'perfume': this.play('lav_puff', { ...p, g: 1.2 * g }); this.play('hit_spark', { ...p, g, delay: 0.04 }); break; case 'midsummer': case 'powderkegs': this.play('evo_keg', { ...p, g: (e.id === 'midsummer' ? 0.7 : 1) * g, rate: e.id === 'midsummer' ? 1.25 : 1, prio: 2, vary: 2 }); break;
      case 'stitch': this.play('evo_zip', { ...p, g: 0.45 * g, rate: 1.2 }); break; default: this.tone('button', this.r.pick(this.music.safe(84, 4)), 0, 0.35 * g, e.x, e.z);
    }
  }
  /** Coins climb a ladder for as long as you keep collecting. */
  private pickup(e: Extract<SimEvent, { e: 'pickup' }>, who: (n: number) => number): void {
    const g = who(e.by); if (e.kind === 'oil') { this.play('oil_drop', { x: e.x, z: e.z, g: 0.5 + 0.5 * g, prio: 2 }); const c = this.music.chordTones(this.mix.now, 67, 4); [0, 1, 2].forEach((i) => this.tone('kalimba', c[i], 0.12 + i * 0.09, 0.6 * g, e.x, e.z)); return; } if (e.kind === 'spark') { this.music.safe(88, 3).forEach((m, i) => this.tone('glock', m, i * 0.045, 0.4 * g, e.x, e.z)); return; }
    const now = this.mix.now, k = this.streak; if (now - k.t > 1.3) k.n = 0; k.t = now; const at = Math.max(now, k.next); if (at - now > 0.3) return; k.next = at + 0.055; const L = this.music.safe(74, 12), n = k.n++, i = n < 11 ? n : 8 + (n % 4); this.tone('button', L[Math.min(L.length - 1, i)], at - now, (e.kind === 'bigcoin' ? 0.95 : 0.7) * g, e.x, e.z, 0.12); if (e.kind === 'bigcoin' || n % 6 === 5) this.tone('glock', Math.min(104, L[Math.min(L.length - 1, i)] + (e.kind === 'bigcoin' ? 0 : 12)), at - now + 0.012, 0.3 * g, e.x, e.z, 0.3);
  }
  private act(e: Extract<SimEvent, { e: 'act' }>): void {
    const p = { x: e.x, z: e.z }, t = this.types.get(e.id), roar = t && BOSS_SFX[t];
    switch (e.act) { case 'windup': this.play('spawn_big', { ...p, g: 1.1, prio: 2, rate: 1.1 }); break; case 'charge': case 'dive': this.play('iron_throw', { ...p, g: 1.6, prio: 2, rate: 1.2 }); if (t === 'mouse') this.play('squeak', { ...p, prio: 2 }); break; case 'sweep': this.play('iron_throw', { ...p, g: 1.7, prio: 2, rate: 0.85, delay: e.dur * 0.4 }); break; case 'gust': this.play('mech_wind', { ...p, g: 1, prio: 2, rate: 1.1 }); break; case 'summon': this.play('split', { ...p, g: 1.2, prio: 2, rate: 0.8 }); break; case 'eat': this.play('chew', { ...p, g: 1.8, prio: 2, rate: 0.7 }); this.play('chew', { ...p, g: 1.6, prio: 2, rate: 0.75, delay: 0.5 }); break; case 'roar': if (roar && this.mix.now - this.roared > 4) this.play(roar, { ...p, g: 0.75, prio: 3, rate: 1.12, send: 0.3 }); if (this.mix.now - this.roared > 4) this.mix.duck(-6, 0.9, 2); break; case 'dim': this.play('r_naal', { g: 1.5, prio: 2, rate: 0.6 }); break; case 'curl': this.play('hit_shell', { ...p, g: 1, rate: 0.7 }); break; default: break; }
  }
  /** Each great gesture gets two bars' worth of melody in the level's own key. */
  ult(h: HeroId): void { const k = this.music.tonic(62), s = this.music.safe(k, 8); if (h === 'linnea') { [0, 2, 3].forEach((i, n) => this.music.play('horn', s[i], this.mix.now + 0.12 + n * 0.2, n === 2 ? 1.3 : 0.2, 0.7)); } else if (h === 'tinn') [0, 0, 2].forEach((i, n) => this.music.play('horn', s[i], this.mix.now + 0.95 + n * 0.11, n === 2 ? 0.7 : 0.09, 0.65)); else if (h === 'naal') s.forEach((m, i) => { this.music.play('harp', m, this.mix.now + 0.1 + i * 0.09, 1.5, 0.6); if (i % 2) this.music.play('mbox', m + 12, this.mix.now + 0.14 + i * 0.09, 1, 0.5); }); else if (h === 'saga') [7, 5, 4, 2, 0].forEach((i, n) => this.music.play('mbox', s[i] + 12, this.mix.now + 0.1 + n * 0.07 + n * n * 0.012, 0.9, 0.6 - 0.05 * n)); else if (h === 'rune') [0, 1, 0].forEach((i, n) => this.music.play('horn', s[i] - (s[i] > 65 ? 12 : 0), this.mix.now + 0.12 + n * 0.26, n === 2 ? 1.2 : 0.24, 0.55)); }
  /** The pieces are one again: the chord she fell apart from, all at once. */
  private whole(g: number): void { const t = this.mix.now + 0.27, c = this.music.safe(this.music.tonic(55), 6); [0, 2, 4].forEach((k) => this.music.play('horn', c[k], t, 0.9, 0.55 * g)); [0, 2, 4, 5].forEach((k, i) => this.music.play('mbox', c[k] + 24, t + i * 0.03, 1, 0.6 * g)); }
  private mechAt(s: GameState, i: number): { kind: string; cue: (typeof MECH)[string] } { const kind = mechCue(s.mechs[i]?.id ?? '', this.level ?? s.levelId); return { kind, cue: MECH[kind] }; }
  private mechWarn(s: GameState, i: number, dur: number): void {
    const { kind, cue } = this.mechAt(s, i); if (kind !== 'tram') this.play('mech_warn', { rate: clamp(1.4 / Math.max(0.7, dur), 0.55, 1.4), prio: 2, vary: 0, g: cue.warn ? 0.5 : 1 }); for (const [id, delay, g] of cue.warn ?? []) this.play(id, { delay, g, prio: 3, send: 0.3, vary: 0.3 });
  }
  private mech(s: GameState, i: number): void {
    const { kind, cue } = this.mechAt(s, i); for (const [id, delay, g] of cue.go) this.play(id, { delay, g, prio: 3, send: 0.3, vary: 0.4 });
    if (kind === 'bell') { const k = Math.max(48, this.music.tonic(55)); [0, 1.35, 2.7].forEach((d, n) => { this.tone('bell', k, d, 1 - n * 0.18, undefined, undefined, 0.7); this.tone('bell', k - 5 < 48 ? k + 7 : k - 5, d + 0.02, 0.4, undefined, undefined, 0.7); }); }
    if (cue.chime) this.music.safe(this.music.tonic(67), 5).forEach((m, n) => this.tone('kalimba', m, [0.04, 0.26, 0.45, 0.62, 0.84][n], 0.62, undefined, undefined, 0.45)); if (kind !== 'tram') this.mix.duck(-4, kind === 'bell' ? 2 : 0.9, kind === 'bell' ? 2 : 1.8);
  }

  /* ---------------------------------------------------------------- things that sound for as long as they are true */
  loop(id: string, g: number, x: number, z: number, rate = 1, tau = 0.12): void {
    let L = this.loops.get(id); const now = this.mix.now; if (!L) { if (g < 0.01) return; const b = this.bank.get(`s:${id}:0`); if (!b) { this.bank.want([`s:${id}:0`], 3); return; } const c = this.mix.ctx, src = c.createBufferSource(), a = c.createGain(), pan = c.createStereoPanner(); src.buffer = b.buf; src.loop = true; if (b.loop) { src.loopStart = b.loop[0]; src.loopEnd = b.loop[1]; } a.gain.value = 0; src.connect(a).connect(pan).connect(this.mix.sfx); src.start(now, Math.random() * b.buf.duration); src.onended = () => { pan.disconnect(); }; L = { src, g: a, pan, quiet: now }; this.loops.set(id, L); }
    const p = this.place(x, z), v = g * p.g; L.g.gain.setTargetAtTime(v, now, v > L.g.gain.value ? tau : tau * 2.2); L.pan.pan.setTargetAtTime(p.pan, now, 0.1); L.src.playbackRate.setTargetAtTime(rate, now, 0.08); if (v > 0.01) L.quiet = now; else if (now - L.quiet > 3) { settle(L.g.gain, now); L.g.gain.setTargetAtTime(0, now, 0.05); L.src.stop(now + 0.4); this.loops.delete(id); }
  }
  silence(): void { const now = this.mix.now; for (const [k, L] of this.loops) { settle(L.g.gain, now); L.g.gain.setTargetAtTime(0, now, 0.15); L.src.stop(now + 1.2); this.loops.delete(k); } }
  update(s: GameState, dt: number): void {
    const now = this.mix.now, L = this.listener; if (s.phase === 'victory' || s.phase === 'defeat') return; for (const t of s.towers) { let q = this.spots.get(t.plot); if (!q) this.spots.set(t.plot, (q = { x: 0, z: 0 })); q.x = t.x; q.z = t.z; if (t.type === 'pins') { const h = this.hp.get(t.id); if (h !== undefined && t.hp < h - 0.01) this.play('chew', { x: t.x, z: t.z, prio: 1, vary: 3 }); this.hp.set(t.id, t.hp); } }
    // footsteps, by distance walked
    for (const h of s.heroes) { const f = this.feet.get(h.id); if (!f) { this.feet.set(h.id, { x: h.x, z: h.z, d: 0 }); continue; } const d = Math.hypot(h.x - f.x, h.z - f.z); f.x = h.x; f.z = h.z; if (h.state !== 'alive' || d > 1.5 || h.dashT > 0) continue; f.d += d; if (f.d > 1.25) { f.d = 0; this.play(h.hero === 'tinn' ? 'step_tin' : 'step', { x: h.x, z: h.z, prio: 0, send: 0.02, vary: 3 }); } }
    const sold = new Set<number>(); let marching = 0; for (const q of s.soldiers) { sold.add(q.id); if (!this.soldiers.has(q.id) && q.kind !== 'stag' && q.kind !== 'guard') this.play(q.kind === 'tin' ? 'toy_lid' : q.kind === 'drummer' ? 'drum_roll' : 'nut_crack', { x: q.x, z: q.z, delay: 0.02 }); if (q.kind !== 'stag' && q.moving > 0.2) marching++; } this.soldiers = sold; this.marching -= dt; if (marching && this.marching <= 0) { this.marching = 1.6; const q = s.soldiers.find((k) => k.moving > 0.2)!; this.play('toy_march', { x: q.x, z: q.z, g: 0.55, prio: 0 }); }
    this.loopT -= dt; if (this.loopT > 0) return; const step = 0.08 - this.loopT; this.loopT = 0.08;
    // sums over the table: burning glasses, wings, feet, fire
    const A = { lens: [0, 0, 0, 0], wing: [0, 0, 0, 0], skit: [0, 0, 0, 0], hawk: [0, 0, 0, 0], legs: [0, 0, 0, 0], fire: [0, 0, 0, 0] }; const put = (a: number[], x: number, z: number, w: number): void => { const d = Math.hypot(x - L.x, z - L.z), k = w / (1 + (d / (L.dist * 0.4)) ** 2); a[0] += w; a[1] += x * k; a[2] += z * k; a[3] += k; }; const at = (a: number[]): [number, number] => (a[3] > 1e-4 ? [a[1] / a[3], a[2] / a[3]] : [L.x, L.z]); let ramp = 0; let mouse: { x: number; z: number; v: number } | null = null;
    for (const t of s.towers) if (t.type === 'lens' && t.beams.length) { put(A.lens, t.x, t.z, 1); ramp = Math.max(ramp, t.ramp); }
    let sack: { x: number; z: number } | null = null; for (const e of s.enemies) { this.types.set(e.id, e.type); if (e.flags & EF.INSIDE) continue; if (e.flags & EF.LOADED) { this.loaded.add(e.id); sack ??= e; } if (e.type === 'mouse') { mouse = { x: e.x, z: e.z, v: e.speed }; continue; } if (e.type === 'hawkmoth') put(A.hawk, e.x, e.z, 1); else if (e.type === 'centipede') put(A.legs, e.x, e.z, clamp(e.speed / 3, 0.2, 1.4)); else if (WINGS.has(e.type)) put(A.wing, e.x, e.z, e.type === 'hornet' ? 1.8 : 1); else if (e.alt >= 0 && !(e.flags & (EF.FROZEN | EF.STUNNED | EF.ASLEEP))) put(A.skit, e.x, e.z, 1); if (e.flags & EF.BURNING) put(A.fire, e.x, e.z, 0.25); } for (const z of s.zones) if (z.kind === 'fire') put(A.fire, z.x, z.z, 0.8);
    const tone = this.music.tonic(40) - 45, key = 2 ** ((tone > 1 ? tone - 12 : tone) / 12); const soft = (n: number, k: number): number => 1 - Math.exp(-n / k); this.loop('loop_lens', A.lens[0] ? (0.35 + 0.65 * ramp) * Math.min(1.4, A.lens[0] ** 0.5) : 0, ...at(A.lens), key * 2 ** ((ramp - 1) * 5 / 12), 0.1); this.loop('loop_sizzle', A.lens[0] ? 0.3 + 0.8 * ramp : 0, ...at(A.lens), 0.9 + 0.2 * ramp, 0.1); this.loop('loop_wings', soft(A.wing[0], 4) * 1.15, ...at(A.wing), 1, 0.3); this.loop('loop_skitter', soft(A.skit[0], 14), ...at(A.skit), 0.92 + 0.16 * soft(A.skit[0], 20), 0.3); this.loop('loop_hawk', A.hawk[0] ? 0.9 : 0, ...at(A.hawk), 1, 0.4); this.loop('loop_legs', Math.min(1, A.legs[0]), ...at(A.legs), 0.7 + 0.45 * Math.min(1.4, A.legs[0]), 0.2); this.loop('loop_fire', soft(A.fire[0], 1.4), ...at(A.fire), 1, 0.2);
    if (sack && now > this.jingle) { this.jingle = now + 0.34 + 0.2 * this.r.next(); this.play('thief_jingle', { x: sack.x, z: sack.z, prio: 2, vary: 2 }); }
    // whoever is stuck goes on complaining, quietly
    for (const [id, t] of this.stuck) if (now > t) { const q = s.towers.find((k) => k.id === id); if (!q?.jam) { this.stuck.delete(id); continue; } this.stuck.set(id, now + 2.6 + this.r.next()); this.play('jam_knock', { x: q.x, z: q.z, g: 0.22, prio: 1, rate: 1.3, vary: 4 }); }
    if (mouse) { this.thud += mouse.v * step; if (this.thud > 1.9) { this.thud = 0; this.play('mouse_step', { x: mouse.x, z: mouse.z, prio: 2, vary: 1.5 }); } }
    const life = s.lampHp / Math.max(1, s.lampMaxHp); if (s.phase === 'wave' && life < 0.35 && now > this.beat) { this.beat = now + 0.62 + life * 1.5; this.play('heartbeat', { prio: 3, g: 1.15 - life, send: 0, vary: 0 }); }
    // the last seconds before the lid opens
    if (s.phase === 'build' && s.buildT > 0 && s.buildT < 5) { const n = Math.ceil(s.buildT); if (n !== this.warned) { this.warned = n; this.play('ui_dial', { prio: 2, g: 0.9, rate: n === 1 ? 0.78 : 0.6, vary: 0 }); } } else this.warned = 0;
  }
}
