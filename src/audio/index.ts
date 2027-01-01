/** Public face of the sound department. Every call is a harmless no-op until `init()` has run after a user gesture. */
import { ENEMIES } from '@/content/enemies';
import { EF, type EnemyId, type GameState, type LevelId, type SimEvent } from '@/sim/types';
import type { StageId, SwarmEvent, SwarmState } from '@/swarm/types';
import { Ambience } from './ambience';
import type { Situation } from './arranger';
import { Bank } from './bank';
import { clamp, smooth01 } from './dsp/core';
import { Effects, keys, uiKeys } from './effects';
import { Mix, NOMINAL, type Volumes } from './mix';
import { Music, type SceneId } from './music';
import { isBoss, isNight, scoreFor, type BossId } from './scores';
import { Night, NIGHT_VOICES } from './swarm';

export type { Volumes } from './mix';
/** 0 in daylight, 1 in the blue of night; the last breath of the day curve is dawn again. */
export const nightAt = (day: number): number => smooth01((day - 0.52) / 0.24) * (1 - smooth01((day - 0.92) / 0.07));

/** does it have wings, and use them */
const flies = (t: EnemyId): boolean => { const d = ENEMIES[t]; return !!d && (d.alt > 0 || d.tags.includes('air')); };

export class AudioEngine {
  private vol: Volumes = { ...NOMINAL }; private mute = false; private ctx: BaseAudioContext | null = null; private booting: Promise<void> | null = null; private scene: SceneId | null = null; private lastScene: SceneId | null = null; private hushed = false; private smooth = 0.2; private lampT = -99; private gone = -1; private wings = 0; private over = false; private time: number | undefined; private danger = false; private plan: unknown = null; private next: BossId | null = null; private sit: Situation = { mode: 'build', intensity: 0.2, night: 0 };
  private live: AudioContext | null = null;
  /** A sleeping context has a frozen clock: anything started now would all sound at once later. */
  private get awake(): boolean { return !!this.mix && (!this.live || this.live.state === 'running'); }
  bank: Bank | null = null; mix: Mix | null = null; music: Music | null = null; fx: Effects | null = null; air: Ambience | null = null; private night: Night | null = null; private slot = 0; private pane: 'glass' | 'ajar' | '' = '';

  /** Call from a user gesture. Safe to call again: it also wakes a context the browser has put to sleep. */
  init(): Promise<void> {
    if (this.ctx) { this.wake(); return Promise.resolve(); } return (this.booting ??= (async () => {
      const AC = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!AC) return;
      try { const ctx = new AC({ latencyHint: 0.04 /* 'interactive' means buffers of 10 ms: on a busy machine we counted hundreds of dropouts with it, and ten with these */ }); this.attach(ctx); this.live = ctx; document.addEventListener('visibilitychange', () => { if (document.hidden) { this.mix?.curtain(false); setTimeout(() => { if (document.hidden) void ctx.suspend(); }, 150); } else this.wake(); }); addEventListener('pointerdown', () => { this.wake(); }, { passive: true, capture: true }); this.wake(); } catch (e) { console.warn('[audio] silent:', e); }
    })());
  }
  private wake(): void { const c = this.ctx as AudioContext | null; if (c && 'resume' in c && c.state !== 'running' && !(typeof document !== 'undefined' && document.hidden)) void (c as AudioContext).resume().then(() => { this.mix?.curtain(true); }).catch(() => undefined); else if (typeof document !== 'undefined' && !document.hidden) this.mix?.curtain(true); }
  /** Build the desk on any context; tests hand in an offline one. */
  attach(ctx: BaseAudioContext, bank = this.bank ?? this.newBank()): void {
    this.ctx = ctx; this.bank = bank; bank.attach(ctx); this.mix = new Mix(ctx, bank); this.music = new Music(this.mix, bank); this.fx = new Effects(this.mix, bank, this.music); this.air = new Ambience(this.mix, bank); this.night = new Night(this.mix, bank, this.music, this.fx); this.mix.setVolumes(this.vol, this.mute, true); this.lastScene = null; if (this.scene) this.enter(this.scene);
  }
  private newBank(): Bank { const small = typeof navigator !== 'undefined' && ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 3; return new Bank(small ? 32000 : 48000); }
  private enter(id: SceneId): void { const fx = this.fx!, same = id === this.lastScene; this.lastScene = id; fx.silence(); if (isNight(id)) { fx.cap = NIGHT_VOICES; this.night!.prepare(id.slice(6) as StageId); } else { fx.cap = 36; fx.prepare(id); } this.music!.setScene(id); if (!same) this.air!.setScene(id); }

  get muted(): boolean { return this.mute; }
  set muted(m: boolean) { this.mute = m; this.mix?.setVolumes({}, m); }
  setVolumes(v: Partial<Volumes>): void { Object.assign(this.vol, v); this.mix?.setVolumes(this.vol, this.mute); }
  setScene(id: SceneId): void { if (this.pane) { this.pane = ''; this.mix?.glass(false); } this.scene = id; this.smooth = 0.2; this.gone = -1; this.wings = 0; this.over = false; this.air?.fall(false); this.danger = false; this.plan = this.next = null; if (this.mix) this.enter(id); else this.foresee(id); }
  /** Optional: call when a level starts loading, and its instruments are ready by the time the curtain goes up. */
  prepare(id: SceneId): void { this.foresee(id); }
  /** Before the first gesture: no sound allowed yet, but the instruments can be built already. */
  private foresee(id: SceneId): void { if (typeof Worker === 'undefined' || typeof navigator === 'undefined' || (navigator.webdriver && !this.mix)) return; const b = (this.bank ??= this.newBank()); void b.plan(scoreFor(id).id).then((p) => { b.want(p.first, 2); b.want(uiKeys(), 3); b.want(p.calm, 4); if (isNight(id)) b.want(Night.needs(id.slice(6) as StageId).slice(0, 45).flatMap(keys), 5); }); }
  /** What the camera looks at, how far away it is, and its heading in degrees; `time` = the clock the picture moves by, seconds: the whale sings when it passes. */
  setListener(x: number, z: number, dist: number, yaw = 0, time?: number): void { this.time = time; const L = this.fx?.listener; if (L) { L.x = x; L.z = z; L.dist = dist; L.yaw = yaw; } }
  /** hover, press, stamp, dial, open, close, deny, coin, type, tie, switch, tick, star (n = 0..2), page, card, lock, pin */
  ui(id: string, n = 0): void { if (this.awake) this.guard(() => this.fx?.ui(id, n)); }
  onEvents(events: readonly SimEvent[], state: GameState, localSlots: readonly number[]): void { if (events.length && this.awake) this.guard(() => { for (const e of events) if (e.e === 'lamp' && e.dmg > 0) this.lampT = state.time; this.fx?.onEvents(events, state, localSlots); }); }
  /** `null` = menu, paused or photo mode: ducks, never stops. */
  update(s: GameState | null, dt: number): void {
    if (!this.awake) return; this.guard(() => {
      const hush = !s && this.scene !== 'menu'; if (hush !== this.hushed) { this.hushed = hush; this.mix!.glass(hush); if (hush) this.fx!.silence(); }
      if (s) { this.read(s, dt); this.fx!.update(s, dt); } else if (this.scene === 'menu') { this.sit = { mode: 'build', intensity: 0, night: 0.35 }; this.gone = -1; } this.music!.update(this.sit, this.gone); this.air!.update(this.sit.night, this.fx!.listener.dist, dt, this.time);
    });
  }
  /* The Night Horde comes in by its own door; setListener, ui, setVolumes and setScene('menu') on the way out are the same for both games. */
  /** Instead of setScene when a night begins (and prepareSwarm when its arena starts loading). */
  enterSwarm(stage: StageId): void { this.pane = ''; this.mix?.glass(false); this.setScene(`night-${stage}`); }
  prepareSwarm(stage: StageId): void { this.foresee(`night-${stage}`); }
  onSwarm(events: readonly SwarmEvent[], state: SwarmState, slot: number): void { this.slot = slot; if (events.length && this.awake) this.guard(() => this.night!.events(events, state, slot)); }
  /** Every frame; `null` = paused: ducks, never stops. While cards or a chest are on the table the band plays on behind a door that is ajar. */
  updateSwarm(s: SwarmState | null, dt: number): void {
    if (!this.awake || !this.scene || !isNight(this.scene)) return; this.guard(() => {
      const pane = !s ? 'glass' : s.phase === 'draft' || s.phase === 'chest' ? 'ajar' : ''; if (pane !== this.pane) { this.pane = pane; this.mix!.glass(pane === 'ajar' ? 'ajar' : pane === 'glass'); if (pane === 'glass') this.fx!.silence(); }
      if (s) { this.gone = this.night!.update(s, dt, this.slot); this.sit = this.night!.sit; } this.music!.update(this.sit, this.gone); this.air!.update(this.sit.night, this.fx!.listener.dist, dt, this.time);
    });
  }
  /** How exciting is it, really? */
  private read(s: GameState, dt: number): void {
    let crowned = 0, heavy = 0, up = 0; for (const e of s.enemies) { if (e.flags & EF.INSIDE) continue; if (e.flags & EF.ELITE) crowned = 0.09; else if (ENEMIES[e.type]?.cost >= 3.5) heavy = 0.06; if (flies(e.type)) up++; }
    const run = clamp(s.wave / Math.min(12, s.waves), 0, 1), crowd = 1 - Math.exp(-s.enemies.length / 16), hurt = (1 - s.lampHp / Math.max(1, s.lampMaxHp)) * 0.15 + 0.28 * Math.exp(-Math.max(0, s.time - this.lampT) / 5);
    // the last wave is the last wave, also while it is still small
    const want = s.phase === 'wave' ? clamp(Math.max(0.1 + 0.42 * run + 0.42 * crowd + hurt + Math.max(crowned, heavy), s.wave >= s.waves ? 0.55 : 0), 0, 1) : 0.15; this.smooth += (want - this.smooth) * (1 - Math.exp(-dt / (want > this.smooth ? 1.6 : 4.5)));
    // wings: the layer is there from the first one, whole from six; while the next wave is waiting it is a rumour
    const air = up ? 0.7 + 0.06 * Math.min(5, up - 1) : s.phase === 'build' && s.nextWave.some((w) => flies(w.enemy)) ? 0.45 : 0; this.wings += (air - this.wings) * (1 - Math.exp(-dt / (air > this.wings ? 0.8 : 3)));
    // the island's own dark music is for the Hearth being nearly out; a boss brings its own
    const life = s.lampHp / Math.max(1, s.lampMaxHp); this.danger = s.phase === 'wave' && (this.danger ? life < 0.45 : life < 0.32); if (this.danger) this.air!.brace();
    if ((s.phase === 'defeat') !== this.over) { this.over = s.phase === 'defeat'; this.air!.fall(this.over); if (this.over) this.mix!.hush(-12, 5); }
    const boss = s.bossId ? s.enemies.find((e) => e.id === s.bossId) : null; this.gone = s.bossId ? (boss ? clamp(1 - boss.hp / Math.max(1, boss.maxHp), 0, 1) : Math.max(0, this.gone)) : -1;
    if (s.phase === 'build' && s.nextWave !== this.plan) { this.plan = s.nextWave; this.next = null; for (const w of s.nextWave) if (isBoss(w.enemy)) this.next = w.enemy; } if (this.next) this.music!.foresee(this.next);
    this.sit = { mode: s.draft ? 'draft' : s.phase === 'wave' ? (this.danger || s.bossId ? 'boss' : 'wave') : 'build', intensity: this.smooth, night: nightAt(s.day), air: this.wings < 0.05 ? 0 : this.wings };
  }
  /** Sound must never take the game down with it. */
  private guard(f: () => void): void { try { f(); } catch (e) { if (this.oops++ < 5) console.warn('[audio]', e); } }
  private oops = 0;
  get situation(): Situation { return this.sit; }
}
export const audio = new AudioEngine();
