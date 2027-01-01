/** All baked sounds. Asks a worker for what is missing, most urgent first, and forgets what no scene needs. */
import type { Sound } from './dsp/core';
import type { InstId } from './dsp/instruments';
import { INST, nameOf } from './dsp/instruments';
import { renderKey, zoneOf } from './dsp/render';
import { planFor, type Plan } from './plan';
import { scoreById } from './scores';

export interface Baked { buf: AudioBuffer; loop?: [number, number] }
interface Entry { sound: Sound | null; baked: Baked | null; bytes: number; used: number }
type Reply = { key: string; sound?: Sound; plan?: Plan; error?: string };

export class Bank {
  private ctx: BaseAudioContext | null = null; private have = new Map<string, Entry>(); private queue: Set<string>[] = []; private busy = new Map<string, number>(); private workers: Worker[] = []; private fallback = false; private started = false; private clock = 0; private waiting: { keys: Set<string>; done: () => void }[] = []; private bad = new Set<string>(); private plans = new Map<string, { p: Promise<Plan>; ok: (p: Plan) => void }>();
  bytes = 0; bakeMs = 0;
  constructor(readonly rate = 48000, private readonly maxWorkers = 2) {}
  attach(ctx: BaseAudioContext): void { this.ctx = ctx; for (const e of this.have.values()) if (e.sound) this.adopt(e); }
  private adopt(e: Entry): void {
    if (!this.ctx || !e.sound) return; const s = e.sound, b = this.ctx.createBuffer(s.ch.length, s.ch[0].length, Math.round(s.sr)); s.ch.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i)); e.baked = { buf: b, loop: s.loop }; e.sound = null;
  }
  /** Lower `prio` is baked first. */
  want(keys: Iterable<string>, prio = 5): void {
    for (const k of keys) { const e = this.have.get(k); if (e) { e.used = ++this.clock; continue; } if (this.busy.has(k) || this.bad.has(k)) continue; let old = -1; this.queue.forEach((q, i) => { if (q.has(k)) old = i; }); if (old >= 0) { if (old <= prio) continue; this.queue[old].delete(k); } (this.queue[prio] ??= new Set()).add(k); }
    this.pump();
  }
  /** Forget pending work that is no longer interesting. */
  cancel(prio: number): void { this.queue[prio]?.clear(); }
  has(key: string): boolean { return this.have.has(key); }
  get(key: string): Baked | null { const e = this.have.get(key); if (!e) return null; e.used = ++this.clock; if (!e.baked) this.adopt(e); return e.baked; }
  /** Nearest baked pitch of an instrument, preferring the exact zone. */
  note(as: InstId, midi: number): { b: Baked; rate: number } | null {
    const inst = nameOf(as), z = zoneOf(inst, midi), st = INST[inst].step; for (const d of [0, st, -st, 2 * st, -2 * st]) { const b = this.get(`n:${inst}:${z + d}`); if (b) { if (d) this.want([`n:${inst}:${z}`], 4); return { b, rate: 2 ** ((midi - z - d) / 12) }; } }
    this.want([`n:${inst}:${z}`], 3); return null;
  }
  ready(keys: string[], timeoutMs = 8000): Promise<void> {
    const left = new Set(keys.filter((k) => !this.have.has(k) && !this.bad.has(k))); if (!left.size) return Promise.resolve(); return new Promise((res) => { const w = { keys: left, done: res }; this.waiting.push(w); setTimeout(() => { this.waiting = this.waiting.filter((x) => x !== w); res(); }, timeoutMs); });
  }
  /** Everything a score will ask for. */
  plan(id: string): Promise<Plan> { let e = this.plans.get(id); if (!e) { let ok: (p: Plan) => void = () => undefined; const p = new Promise<Plan>((r) => { ok = r; }); e = { p, ok }; this.plans.set(id, e); this.want([`plan:${id}`], 0); } return e.p; }
  get pending(): number { return this.busy.size + this.queue.reduce((a, q) => a + (q?.size ?? 0), 0); }
  /** Keep memory below `cap` bytes, dropping the least recently used first. */
  prune(cap: number, keep: (key: string) => boolean): void {
    if (this.bytes <= cap) return; const old = [...this.have].filter(([k]) => !keep(k)).sort((a, b) => a[1].used - b[1].used); for (const [k, e] of old) { if (this.bytes <= cap) break; this.have.delete(k); this.bytes -= e.bytes; }
  }

  private next(): string | null { for (const q of this.queue) if (q) for (const k of q) { q.delete(k); return k; } return null; }
  private start(): void {
    if (this.started) return; this.started = true;
    try {
      const n = Math.max(1, Math.min(this.maxWorkers, Math.floor((navigator.hardwareConcurrency || 2) / 2) - 1)); for (let i = 0; i < n; i++) { const w = new Worker(new URL('./dsp/worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<Reply>) => { this.finish(e.data); }; w.onerror = () => { this.degrade(); }; this.workers.push(w); }
    } catch { this.degrade(); }
  }
  /** No worker here (old browser, strict policy): bake the small things on this thread, between frames. */
  private degrade(): void { if (this.fallback) return; this.fallback = true; for (const w of this.workers) w.terminate(); this.workers = []; for (const k of this.busy.keys()) (this.queue[0] ??= new Set()).add(k); this.busy.clear(); this.pump(); }
  private pump(): void {
    if (!this.pending) return; this.start(); if (this.fallback) { this.slow(); return; }
    this.workers.forEach((w, i) => { let n = 0; for (const v of this.busy.values()) if (v === i) n++; for (; n < 2; n++) { const k = this.next(); if (!k) return; this.busy.set(k, i); w.postMessage({ key: k, sr: k[0] === 'i' && this.ctx ? this.ctx.sampleRate : this.rate }); } });
  }
  private ticking = false;
  private slow(): void {
    if (this.ticking) return; this.ticking = true; const step = (): void => { const k = this.next(); if (!k) { this.ticking = false; return; } if (k.startsWith('plan:')) this.finish({ key: k, plan: planFor(scoreById(k.slice(5))) }); else if (k[0] === 'b') { this.finish({ key: k, error: 'too large to bake here' }); } else try { this.finish({ key: k, sound: renderKey(k, k[0] === 'i' && this.ctx ? this.ctx.sampleRate : this.rate / 2) }); } catch (e) { this.finish({ key: k, error: String(e) }); } setTimeout(step, 24); }; setTimeout(step, 0);
  }
  private finish(r: Reply): void {
    this.busy.delete(r.key); if (r.plan) { this.plans.get(r.key.slice(5))?.ok(r.plan); this.pump(); return; } if (r.sound) { const bytes = r.sound.ch.length * r.sound.ch[0].length * 4, e: Entry = { sound: r.sound, baked: null, bytes, used: ++this.clock }; this.have.set(r.key, e); this.bytes += bytes; this.adopt(e); } else this.bad.add(r.key);
    for (const w of [...this.waiting]) { w.keys.delete(r.key); if (!w.keys.size) { this.waiting.splice(this.waiting.indexOf(w), 1); w.done(); } } this.pump();
  }
  dispose(): void { for (const w of this.workers) w.terminate(); this.workers = []; this.have.clear(); this.queue = []; this.busy.clear(); }
}
