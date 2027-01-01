/** Owns every effect subsystem of a run and the few verbs the recipes are written in. */
import * as THREE from 'three';
import type { ViewCtx } from '../types';
import { initAtlas } from './atlas';
import { Arcs } from './arcs';
import { FX, Flashes, Ground, col, rnd, syncFx, vfxSettings, len2, len3 } from './common';
import { Debris, type DebrisDef } from './debris';
import { Decals } from './decals';
import { Ribbons, RB } from './ribbons';
import { Overlay } from './overlay';
import { cellsOf, solidsOf } from './looks';
import { givenShapes, lightShapes, richShapes } from './shapes';
import { Solids } from './solids';
import { M, Sprites, type SpriteDef } from './sprites';
import { Texts } from './text';

interface Bolt { n: number; p: Float32Array; w: number; t: number; dur: number; c: THREE.Color; a: number; seed: number }
/** a stroke laid down once: a shot that is already over, a sweep of a brush. Runs from a to b, then its tail follows */
interface Stroke { ax: number; ay: number; az: number; bx: number; by: number; bz: number; w: number; c: THREE.Color; t: number; dur: number; kind: number }
interface Trail { key: number; n: number; p: Float32Array /* x,y,z,age */; w: number; c: THREE.Color; life: number; kind: number; glow: number; alpha: number; used: boolean }
interface Fluid { heightAt(x: number, z: number): number | null; splash?(x: number, z: number, r?: number, strength?: number): void; disturb?(x: number, z: number, vx: number, vz: number, r?: number, amount?: number): void }
const TRAIL_N = 22, BOLT_W = [1.5, 1.05, 0.7, 0.45];
export const FWD = { x: 0, z: 1 };

export class Core {
  readonly scene: THREE.Scene; readonly ground: Ground; readonly sprites: Sprites; readonly light: Solids; readonly rich: Solids; readonly debris: Debris; readonly decals: Decals; readonly ribbons: Ribbons; readonly texts: Texts; readonly flashes: Flashes; readonly overlay: Overlay; /** sheets swept by a blade */ readonly arcs: Arcs;
  /** colour of kicked-up dust here: the diorama's bounce colour, bleached */
  readonly dust = new THREE.Color('#cdbfa6'); readonly dustDark = new THREE.Color('#8d7c63');
  private bolts: Bolt[] = []; private strokes: Stroke[] = []; private trails: Trail[] = []; private timers: { t: number; f: () => void }[] = []; private due: (() => void)[] = []; private oldBolts: Bolt[] = []; private oldStrokes: Stroke[] = [];
  /** fluids of this diorama (`group.userData.water` / `.stream`), so what falls in makes real waves */
  private fluids: { b: Fluid; kind: 'water' | 'lava' | 'stream' }[] = []; private pokes = 0;
  /** seconds covered by this frame */
  dt = 0;
  constructor(readonly ctx: ViewCtx) {
    initAtlas(cellsOf()); const more = givenShapes(solidsOf()), s = this.scene = ctx.engine.scene, q = ctx.engine.quality.particles; FX.uFx.value = 0;
    this.ground = new Ground(ctx.def); this.sprites = new Sprites(s, q); this.light = new Solids(s, [...lightShapes(), ...more], 900, 'fx-light'); this.rich = new Solids(s, [...richShapes(), ...more], 520, 'fx-rich');
    this.debris = new Debris(this.ground, this.light, this.rich); this.decals = new Decals(s, this.ground); this.ribbons = new Ribbons(s); this.arcs = new Arcs(s); this.texts = new Texts(s); this.flashes = new Flashes(ctx.engine); this.overlay = new Overlay(s, ctx.engine.camera);
    ctx.art?.group?.traverse((o) => { const w = (o.userData.water ?? o.userData.stream) as Fluid | undefined; if (w && typeof w.heightAt === 'function') this.fluids.push({ b: w, kind: o.userData.stream ? 'stream' : /lava/.test(o.name) ? 'lava' : 'water' }); });
  }
  get now(): number { return FX.uFx.value; }
  /** run something a little later (rare, scripted effects only) */
  later(delay: number, f: () => void): void { this.timers.push({ t: this.now + delay, f }); }
  y(x: number, z: number): number { return this.ground.surface(x, z); }
  /** something falls in: moves the solver there (0.4 arrow, 1 stone, 3 barrel, 5 cannonball) and says what it fell into, '' = dry or unknown */
  plop(x: number, z: number, r: number, strength: number): '' | 'water' | 'lava' | 'stream' {
    for (const f of this.fluids) { if (f.b.heightAt(x, z) === null) continue; if (f.b.splash && this.pokes < 24) { this.pokes++; f.b.splash(x, z, r, strength); } return f.kind; } return '';
  }
  /** something wades through, with its velocity */
  wade(x: number, z: number, vx: number, vz: number, r: number): void { if (this.pokes < 24) for (const f of this.fluids) if (f.b.disturb && f.b.heightAt(x, z) !== null) { this.pokes++; f.b.disturb(x, z, vx, vz, r); return; } }

  /** n sprites thrown out of a point: `out` horizontal speed, `up` vertical speed, both randomised; r = start radius */
  puff(d: SpriteDef, n: number, x: number, y: number, z: number, out: number, up: number, r = 0.1, size = 1, c1?: THREE.Color | null, c2?: THREE.Color | null, delay = 0, life = 1): void {
    for (let i = this.sprites.count(n); i > 0; i--) { const a = Math.random() * 6.2832, k = Math.sqrt(Math.random()), v = out * rnd(0.35, 1); const cx = Math.cos(a), cz = Math.sin(a); this.sprites.emit(d, x + cx * r * k, y + rnd(-0.3, 0.3) * r, z + cz * r * k, cx * v, up * rnd(0.4, 1.15), cz * v, size, c1, c2, delay * rnd(0.6, 1.2), life); }
  }
  /** n sprites evenly on a circle, moving outward (or tangentially with `swirl`) */
  wheel(d: SpriteDef, n: number, x: number, z: number, r: number, h: number, out: number, up: number, swirl = 0, size = 1, c1?: THREE.Color | null, c2?: THREE.Color | null, delay = 0, life = 1): void {
    const m = this.sprites.count(n), o = Math.random() * 6.28; for (let i = 0; i < m; i++) { const a = o + (i + rnd(-0.35, 0.35)) / m * 6.2832, cx = Math.cos(a), cz = Math.sin(a), sm = d.mode === M.SMOKE || d.mode === M.FLAME, k = sm ? rnd(0.45, 1.2) : rnd(0.75, 1.15), px = x + cx * r, pz = z + cz * r; this.sprites.emit(d, px, this.y(px, pz) + h, pz, (cx * out - cz * swirl) * k, up * k, (cz * out + cx * swirl) * k, sm ? size * rnd(0.55, 1.25) : size, c1, c2, delay * rnd(0.7, 1.3), life); }
  }
  toss(d: DebrisDef, n: number, x: number, y: number, z: number, out: number, up: number, c1: THREE.Color | readonly THREE.Color[], c2?: THREE.Color, size = 1, delay = 0): void {
    const q = Math.min(1, 0.4 + this.sprites.k * 0.6); for (let i = Math.max(1, Math.round(n * q)); i > 0; i--) { const a = Math.random() * 6.2832, v = out * rnd(0.3, 1), c = Array.isArray(c1) ? (c1 as THREE.Color[])[(Math.random() * c1.length) | 0] : c1 as THREE.Color; this.debris.spawn(d, x + Math.cos(a) * 0.1, y, z + Math.sin(a) * 0.1, Math.cos(a) * v, up * rnd(0.55, 1.1), Math.sin(a) * v, c, c2 ?? c, size, delay * rnd(0.85, 1.1)); }
  }
  /** forked lightning from a to b */
  bolt(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: THREE.Color, w = 0.07, dur = 0.24, forks = 2): void {
    const L = len3(bx - ax, by - ay, bz - az); if (L < 0.05) return; const mk = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number, ww: number, a: number): Float32Array => {
      const b = this.bolts.length > 40 ? this.bolts.shift()! : this.oldBolts.pop() ?? { p: new Float32Array(33 * 3) } as Bolt; b.n = n; b.w = ww; b.t = 0; b.dur = dur; b.c = c; b.a = a; b.seed = Math.random() * 100; const p = b.p, l = len3(x1 - x0, y1 - y0, z1 - z0); p[0] = x0; p[1] = y0; p[2] = z0; p[n * 3] = x1; p[n * 3 + 1] = y1; p[n * 3 + 2] = z1;
      for (let s = n; s > 1; s >>= 1) for (let i = s >> 1; i < n; i += s) { const h = l * 0.17 * s / n * 1.5, j = (i - (s >> 1)) * 3, k = (i + (s >> 1)) * 3, o = i * 3; for (let q = 0; q < 3; q++) p[o + q] = (p[j + q] + p[k + q]) / 2 + rnd(-h, h) * (q === 1 ? 0.8 : 1); } this.bolts.push(b); return p; };
    const p = mk(ax, ay, az, bx, by, bz, 16, w, 1); for (let f = 0; f < forks; f++) { const i = 3 + Math.floor(Math.random() * 10), o = i * 3, l = L * rnd(0.18, 0.4), a = Math.random() * 6.28; mk(p[o], p[o + 1], p[o + 2], p[o] + Math.cos(a) * l + (bx - ax) / L * l, Math.max(this.ground.y(p[o], p[o + 2]) + 0.1, p[o + 1] - rnd(0, l)), p[o + 2] + Math.sin(a) * l + (bz - az) / L * l, 8, w * 0.5, 0.55); }
  }
  /** a hard streak along a line, gone in `dur` */
  streak(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, c: THREE.Color, dur = 0.2): void { this.addStroke(ax, ay, az, bx, by, bz, w, c, dur, RB.STREAK); }
  /** one sweep of a broad brush */
  stroke(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, c: THREE.Color, dur = 0.5): void { this.addStroke(ax, ay, az, bx, by, bz, w, c, dur, RB.LIGHT); }
  private addStroke(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, c: THREE.Color, dur: number, kind: number): void {
    const s = this.strokes.length > 24 ? this.strokes.shift()! : this.oldStrokes.pop() ?? ({} as Stroke); s.ax = ax; s.ay = ay; s.az = az; s.bx = bx; s.by = by; s.bz = bz; s.w = w; s.c = c; s.t = 0; s.dur = dur; s.kind = kind; this.strokes.push(s);
  }
  /** feed a moving ribbon; call every frame while the thing moves. It fades by itself afterwards. */
  trail(key: number, x: number, y: number, z: number, w: number, c: THREE.Color, life: number, kind: number = RB.STREAK, glow = 0, alpha = 1): void {
    let t: Trail | undefined; for (const q of this.trails) if (q.key === key && q.n > 0) { t = q; break; } if (!t) { t = this.trails.find((q) => q.n === 0); if (!t) { if (this.trails.length >= 70) return; t = { p: new Float32Array(TRAIL_N * 4) } as Trail; this.trails.push(t); } t.key = key; t.n = 0; }
    t.w = w; t.c = c; t.life = life; t.kind = kind; t.glow = glow; t.alpha = alpha; t.used = true; const p = t.p; const m = t.n - 1; if (t.n > 1 && len3(p[m * 4] - x, p[m * 4 + 1] - y, p[m * 4 + 2] - z) > 6) t.n = 0;
    if (t.n > 1) { const o = (t.n - 2) * 4, step = life / (TRAIL_N - 3); if (p[o + 3] < step) { const e = (t.n - 1) * 4; p[e] = x; p[e + 1] = y; p[e + 2] = z; p[e + 3] = 0; return; } }
    if (t.n >= TRAIL_N) { p.copyWithin(0, 4); t.n--; } const e = t.n * 4; p[e] = x; p[e + 1] = y; p[e + 2] = z; p[e + 3] = 0; t.n++;
  }
  /** a hanging thread between two points, for this frame */
  thread(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: THREE.Color, w = 0.035, sag = 0.12, glow = 0, wob = 0): void {
    this.ribbons.begin(RB.THREAD, w, c, 1, glow); const L = len2(bx - ax, bz - az), n = 9; for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * t * (1 - t), k = Math.sin(this.now * 9 + i * 1.3) * wob * s; this.ribbons.pt(ax + (bx - ax) * t + k, ay + (by - ay) * t - s * sag * L, az + (bz - az) * t + k * 0.6); }
  }
  flash(x: number, y: number, z: number, c: string | THREE.Color, i: number, r: number, dur = 0.25, flick = 0): void { this.flashes.add(x, y, z, c, i, r, dur, flick); }

  begin(dt: number): void { this.dt = dt; this.pokes = 0; this.sprites.k = this.ctx.engine.quality.particles; FX.uFx.value += dt; syncFx(this.ctx.engine); const b = col(this.ctx.engine.atmo.bounce); this.dust.setRGB(0.4 + b.r * 0.4, 0.34 + b.g * 0.4, 0.265 + b.b * 0.4); this.dustDark.copy(this.dust).multiplyScalar(0.55); }
  /** simulate what lives on the CPU and upload everything */
  end(dt: number): void {
    if (this.timers.length) { let w = 0; const n = this.now, due = this.due; due.length = 0; for (const t of this.timers) if (t.t <= n) due.push(t.f); else this.timers[w++] = t; this.timers.length = w; for (const f of due) f(); }
    this.debris.update(dt); let w = 0;
    for (const b of this.bolts) { // four drawings: thick, jagged again, a dark one, a last thin line
      b.t += dt; if (b.t >= b.dur) { this.oldBolts.push(b); continue; } this.bolts[w++] = b; const calm = vfxSettings.reduceFlashes, n = Math.min(3, Math.floor(b.t / b.dur * 4)), step = calm ? 0 : n, wd = b.w * (calm ? 1.2 * (1 - b.t / b.dur) : BOLT_W[n]), j = 0.10 * step;
      this.ribbons.begin(RB.BOLT, wd, b.c, 1, calm || n !== 2 ? 1 : 0); for (let i = 0; i <= b.n; i++) { const o = i * 3, q = i > 0 && i < b.n ? j : 0; this.ribbons.pt(b.p[o] + Math.sin(b.seed + i * 5 + step * 3) * q, b.p[o + 1] + Math.cos(b.seed + i * 3 + step * 5) * q, b.p[o + 2] + Math.sin(b.seed * 2 + i * 4 + step) * q, 1, (i === 0 || i === b.n ? 0.25 : 0.55 + 0.75 * Math.abs(Math.sin(b.seed + i * 2.7))) * (b.a < 1 ? 1 - i / b.n * 0.8 : 1)); }
    } this.bolts.length = w; w = 0;
    for (const s of this.strokes) { s.t += dt; const k = s.t / s.dur; if (k >= 1) { this.oldStrokes.push(s); continue; } this.strokes[w++] = s; const hd = Math.min(1, k * 3.4), tl = Math.max(0, (k - 0.3) / 0.7), n = 10; this.ribbons.begin(s.kind, s.w * (s.kind === RB.STREAK ? 1 - k * 0.75 : 1), s.c, 1, 1, (s.ax * 7.3 + s.bz) % 1); for (let i = 0; i <= n; i++) { const u = i / n, t = tl * tl + (hd - tl * tl) * u; if (hd <= tl * tl) break; this.ribbons.pt(s.ax + (s.bx - s.ax) * t, s.ay + (s.by - s.ay) * t, s.az + (s.bz - s.az) * t, s.kind === RB.STREAK ? 1 : (0.35 + 0.65 * u) * (1 - k * 0.55), Math.sqrt(Math.sin(Math.PI * Math.min(0.985, 0.04 + u * 0.95)))); } } this.strokes.length = w;
    for (const t of this.trails) { if (!t.n) continue; const p = t.p; let s = 0; for (let i = 0; i < t.n; i++) { p[i * 4 + 3] += dt; if (p[i * 4 + 3] > t.life) s = i + 1; } if (s) { p.copyWithin(0, s * 4, t.n * 4); t.n -= s; } if (t.n < 2) { if (!t.used) t.n = 0; t.used = false; continue; } t.used = false; this.ribbons.begin(t.kind, t.w, t.c, t.alpha, t.glow, t.key * 0.37 % 1); for (let i = 0; i < t.n; i++) { const a = 1 - p[i * 4 + 3] / t.life, hd = Math.min(1, (t.n - 1 - i) / 4), nose = Math.sqrt(hd * (2 - hd)); this.ribbons.pt(p[i * 4], p[i * 4 + 1], p[i * 4 + 2], a * a * (0.25 + 0.75 * nose), (0.25 + 0.75 * a) * nose); } }
    this.flashes.update(dt); this.overlay.update(dt); this.sprites.flush(); this.decals.flush(dt); this.ribbons.flush(); this.arcs.flush(dt); this.texts.flush(dt); this.light.flush(); this.rich.flush();
  }
  dispose(): void { this.overlay.dispose(); this.sprites.dispose(); this.light.dispose(); this.rich.dispose(); this.decals.dispose(); this.ribbons.dispose(); this.arcs.dispose(); this.texts.dispose(); this.ground.dispose(); this.timers.length = 0; }
}
