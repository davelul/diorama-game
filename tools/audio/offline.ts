/** Renders the real sound engine on an OfflineAudioContext, optionally driven by a real run. Loaded by tools/audio-render.mjs. */
import { AudioEngine } from '@/audio';
import type { Situation } from '@/audio/arranger';
import { Bank } from '@/audio/bank';
import type { SceneId } from '@/audio/music';
import { planFor } from '@/audio/plan';
import { airOf } from '@/audio/ambience';
import { SFX } from '@/audio/dsp/sfx';
import { shotVariants } from '@/audio/dsp/ambience';
import { scoreById, scoreFor, type BossId } from '@/audio/scores';
import { loadDef } from '@/levels';
import { TOWER_IDS, type GameState, type HeroId, type LevelId, type SimEvent } from '@/sim/types';

export interface Job { name: string; scene: SceneId; secs: number; vol?: { music?: number; sfx?: number; ambience?: number }; /** [from second, state of play, how much of the boss is gone (absent = no boss)] */ sits?: [number, Situation, number?][]; /** have this boss's band ready */ boss?: BossId; /** switch a piece of the desk off */ dry?: boolean; /** keep only the decks' buses that match */ only?: string; calls?: [number, string, unknown?][]; sim?: { level?: LevelId; wave?: number; heroes?: HeroId[]; gold?: number; skip?: number; mode?: string; day?: number; cheats?: [string, number?][] } }
export interface Result { name: string; sr: number; ch: Float32Array[]; wall: number; steps: number; reduction: number[]; log: string[]; bytes: number; voices: number }
/** index = order of `mech` events in a `calls` job */ const MECHS = ['bell', 'tide', 'gust', 'icebreak', 'lanterns', 'sluice', 'sandstorm', 'tram', 'hammer', 'pump', 'storm', 'glue', 'tape', 'tram2'];
const banks = new Map<number, Bank>(); const SR = 48000;
export async function render(j: Job): Promise<Result> {
  const bank = banks.get(SR) ?? new Bank(SR); banks.set(SR, bank); const sc = scoreFor(j.scene), k = planFor(sc); const ctx = new OfflineAudioContext(2, Math.ceil(j.secs * SR), SR); bank.attach(ctx);
  const need = [...k.first, ...k.calm, ...(j.scene === 'menu' ? [] : k.rest), `i:${sc.room}`]; if (j.vol?.ambience !== 0) { const a = airOf(j.scene); need.push(...a.beds.map((b) => `b:${b.id}`), ...a.shots.flatMap((s) => Array.from({ length: shotVariants(s.id) }, (_, v) => `a:${s.id}:${v}`))); } if (j.sim || j.calls) need.push(...Object.keys(SFX).flatMap((id) => Array.from({ length: SFX[id].n }, (_, v) => `s:${id}:${v}`)));
  if (j.boss) { const id = `${j.boss}@${sc.id}`, p = planFor(scoreById(id)); need.push(...p.first, ...p.calm, ...p.rest); void bank.plan(id); } if (j.sim || j.calls) void bank.plan(sc.id);
  bank.want(need, 0); await bank.ready(need, 240000);
  const en = new AudioEngine(); en.setVolumes({ master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8, ...j.vol }); en.setScene(j.scene); en.attach(ctx, bank); await new Promise((r) => setTimeout(r, 60)); while (bank.pending) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 60));
  let sim: { state: GameState; tick(): SimEvent[] } | null = null; const log: string[] = [];
  if (j.sim) {
    const { Sim } = await import('@/sim/sim'), { Bot, COMPETENT } = await import('@/sim/bot'); const o = j.sim, def = await loadDef(o.level ?? 'cove'), hs = o.heroes ?? ['linnea']; const S = new Sim({ levelId: def.id, mode: 'campaign', difficulty: 'proper', seed: 5, mutators: [], unlockedTowers: TOWER_IDS, players: hs.map((h, i) => ({ playerId: `p${i}`, name: h, hero: h, color: i, perks: [] })) }, def); const bots = hs.map((_, i) => new Bot(def, i, COMPETENT, 3 + i));
    const tick = (): SimEvent[] => S.step(bots.map((b) => b.input), bots.flatMap((b, i) => b.think(S.state).map((cmd) => ({ slot: i, cmd })))) as SimEvent[]; const cheat = (what: string, v?: number): void => { S.step(bots.map((b) => b.input), [{ slot: 0, cmd: { t: 'cheat', what, v } }]); };
    if (o.gold) cheat('gold', o.gold); for (let i = 0; i < (o.skip ?? 0) * 30; i++) { tick(); S.state.lampHp = Math.max(S.state.lampHp, S.state.lampMaxHp * 0.6); } if (o.wave) { cheat('wave', o.wave); } if (o.day !== undefined) cheat('day', o.day); for (const [w, v] of o.cheats ?? []) cheat(w, v); sim = { state: S.state, tick };
  }
  const D = 1536 / SR; let steps = 0, acc = 0, red = [0, 0], voices = 0, stepMs = 0, poly = 0, polyMax = 0; const count: Record<string, number> = {};
  const todo = [...(j.calls ?? [])].sort((a, b) => a[0] - b[0]); const plays: Record<string, [number, number]> = {}, was = en.fx!.play.bind(en.fx); en.fx!.play = (id, o) => { const ok = was(id, o), p = (plays[id] ??= [0, 0]); p[ok ? 0 : 1]++; return ok; };
  const step = (t: number): void => {
    const a = performance.now(); while (todo.length && todo[0][0] <= t + D / 2) { const [, what, arg] = todo.shift()!; const m = en.music as unknown as Record<string, (x: unknown) => void>, f = en.fx!; if (what === 'entrance') en.music!.entrance(...(arg as [BossId, number])); else if (what in m && typeof m[what] === 'function') m[what](arg); else if (what === 'ui') f.ui(...(arg as [string, number?])); else if (what === 'event') en.onEvents((Array.isArray(arg) ? arg : [arg]) as SimEvent[], { towers: [{ id: 1, plot: 0, x: 3, z: 0, type: 'watch', level: 2, branch: '', jam: '' }], plots: [{ poured: 5, cost: 10 }], heroes: [{ charms: [] }], enemies: [], gates: [], speed: 1, mechs: MECHS.map((id) => ({ id })), lampMaxHp: 100, time: 0, wave: 1, waves: 12, phase: 'wave' } as unknown as GameState, [0]); else f.play(what, (arg as object) ?? {}); }
    if (sim) { acc += D; while (acc > 1 / 30) { acc -= 1 / 30; const ev = sim.tick(); for (const e of ev) { count[e.e] = (count[e.e] ?? 0) + 1; if (['wave', 'waveclear', 'boss', 'phase', 'draft', 'mech', 'q', 'r', 'lamp', 'entrance', 'gate', 'steal', 'escaped', 'jam', 'free', 'lampup', 'flare'].includes(e.e)) log.push(`${t.toFixed(1)} ${e.e} ${'wave' in e ? e.wave : 'type' in e ? e.type : ''}`); } en.onEvents(ev, sim.state, [0]); } const h = sim.state.heroes[0]; en.setListener(h.x, h.z, 46, 0); en.update(sim.state, D); if (Math.abs(t % 5) < D) log.push(`${t.toFixed(0)}s w${sim.state.wave} ${sim.state.phase} n${sim.state.enemies.length} int${en.situation.intensity.toFixed(2)} day${sim.state.day.toFixed(2)} lamp${(sim.state.lampHp / sim.state.lampMaxHp).toFixed(2)} tw${sim.state.towers.length}`); }
    else if (j.scene === 'menu') en.update(null, D); else { let s: Situation = { mode: 'build', intensity: 0.2, night: 0 }, gone = -1; for (const [at, q, g] of j.sits ?? []) if (t >= at) { s = q; gone = g ?? -1; } en.music!.update(s, gone); en.air!.update(s.night, 46, D); }
    if (t > 1) red = en.mix!.meters.map((m, i) => Math.min(red[i], m.reduction)); poly += en.mix!.playing; polyMax = Math.max(polyMax, en.mix!.playing); voices = Math.max(voices, (en.fx as unknown as { voices: unknown[] }).voices.length); steps++; stepMs += performance.now() - a;
  };
  if (j.dry) en.mix!.musicSend.disconnect(); if (j.only) { const re = new RegExp(j.only), d = (en.music as unknown as { deck: { ch: Map<string, { pan: AudioNode }> } }).deck; for (const [k, c] of d.ch) if (!re.test(k)) c.pan.disconnect(); } step(0); const next = (i: number): void => { const t = i * D; if (t >= j.secs) return; void ctx.suspend(t).then(() => { try { step(t); } catch (e) { log.push('ERR ' + String((e as Error).stack)); } next(i + 1); void ctx.resume(); }); }; next(1);
  const w0 = performance.now(), out = await ctx.startRendering(), wall = performance.now() - w0; log.push(JSON.stringify(count), 'played/refused ' + Object.entries(plays).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', '), `notes sounding or queued: mean ${(poly / steps).toFixed(1)} max ${polyMax}`, `js ${stepMs.toFixed(0)}ms in ${steps} steps`); return { name: j.name, sr: SR, ch: [out.getChannelData(0), out.getChannelData(1)], wall, steps: stepMs, reduction: red, log, bytes: bank.bytes, voices };
}
/** A lighter transport than JSON for sixty seconds of stereo. */
export async function renderB64(j: Job): Promise<Omit<Result, 'ch'> & { pcm: string[] }> { const { ch, ...r } = await render(j); const pcm = ch.map((c) => { const b = new Uint8Array(c.buffer, c.byteOffset, c.byteLength); let s = ''; for (let i = 0; i < b.length; i += 32766) s += btoa(String.fromCharCode(...b.subarray(i, i + 32766))); return s; }); return { ...r, pcm }; }
