/** createWater(): simulated, refracting, foaming, caustic-casting body of water cut to the diorama's slab. */
import * as THREE from 'three';
import type { Bounds } from '@/levels/types';
import type { Engine } from '../engine';
import { LAYER, U, BLACK_TEX } from '../shared';
import { clamp, lerp, smooth } from '@/core/math';
import { Caustics, Fields, Readback } from './fields';
import { guarded } from './gpu';
import { laceTexture } from './lace';
import { WATER_PRESETS, type SwellOptions, type WaterKind, type WaterLook } from './presets';
import { Ripples } from './ripples';
import { FRAG_PARS, VERT_PARS, fluidUniforms } from './shading';
import { Swe, MAX_WAVES, type EdgeKind, type Splat } from './swe';
import { Spray } from './spray';
import { perimeter, pull, sdf } from './bounds';

/** Solid thing standing in the water; becomes part of the solver's bed. `top` = world height of its top (default: far above water). */
export type Obstacle = ({ x: number; z: number; r: number } | { x: number; z: number; hx: number; hz: number; rot?: number }) & { top?: number };
export type EdgeName = '-x' | '+x' | '-z' | '+z';
export interface WaterOptions extends Partial<Omit<WaterLook, 'swell'>> {
  kind?: WaterKind;
  /** ground height under (and around) the water, world units. Usually def.height or your terrain function. */
  bed: (x: number, z: number) => number;
  waterY: number;
  /** cut outline of the diorama. Water is trimmed to it and gets a resin-clear side wall where it meets the edge. */
  bounds: Bounds;
  /** part of the diorama to simulate, [x0, z0, x1, z1]; default = everything. Tighter = finer waves. */
  rect?: [number, number, number, number];
  obstacles?: Obstacle[];
  swell?: Partial<SwellOptions> | null;
  /** per side: 'swell' (waves enter), 'open' (waves leave), 'wall' (waves bounce). Default: worked out from the bed and swell direction. */
  edges?: Partial<Record<EdgeName, EdgeKind>>;
  /** steady current through open sides in u/s, positive = into the diorama */
  flow?: Partial<Record<EdgeName, number>>;
  /** draw the cut side (default true) */
  side?: boolean;
  /** solver cells on the long side; default from quality and `cell` */
  cells?: number;
  /** publish to U.tCaustics / U.tWater (default true; only one water per level can) */
  global?: boolean;
  /** highest the water is ever expected to reach above waterY, for culling dry ground (default 2.6) */
  runup?: number;
}
export interface Source { x: number; z: number; r: number; /** volume u³/s, negative = drain */ rate: number; vx: number; vz: number; foam: number; enabled: boolean }

export class Water {
  readonly group = new THREE.Group();
  readonly look: WaterLook; readonly rect: THREE.Vector4;
  /** mutable list of springs and drains */
  readonly sources = new Set<Source>();
  /** current still-water level (animated by setLevel) */
  level: number;
  readonly swe: Swe; readonly fields: Fields; readonly ripples: Ripples; readonly caustics: Caustics; private read: Readback; private spray: Spray | null;
  readonly uniforms: Record<string, THREE.IUniform>;
  private waves: { kx: number; kz: number; om: number; ph: number; a: number; gw: number; gp: number }[] = [];
  private t = 0; private goal: number; private rate = 0; private surges: { t: number; dur: number; amt: number }[] = [];
  /** 0..: multiplies incoming swell; animate for calm/storm */
  swellScale = 1; private swellNow = 1; rippleScale = 1;
  private obstacles = new Map<string, Obstacle>(); private baseBed: Float32Array; private nImp = 0; private rendered = true; private idle = 0; private frames = 0;
  private hook: (r: THREE.WebGLRenderer, dt: number) => void; private disposed = false; private dtAcc = 0;

  constructor(readonly engine: Engine, readonly o: WaterOptions) {
    const q = engine.quality, r = engine.renderer, b = o.bounds, kind = o.kind ?? 'sea', base = WATER_PRESETS[kind];
    const look = this.look = { ...base } as WaterLook; for (const k of Object.keys(base) as (keyof WaterLook)[]) if (k !== 'swell' && (o as any)[k] !== undefined) (look as any)[k] = (o as any)[k];
    look.swell = o.swell === null ? null : base.swell || o.swell ? { ...(base.swell ?? { dir: 0, amp: 0.1, period: 3, sets: 0.6 }), ...(o.swell ?? {}) } : null;
    this.level = this.goal = o.waterY;
    const bx = b.type === 'rect' ? b.hx : b.r, bz = b.type === 'rect' ? b.hz : b.r;
    // --- domain: requested part of the slab, plus a hidden margin wherever it reaches the cut edge so wave makers stay out of sight
    let [x0, z0, x1, z1] = o.rect ?? [-bx, -bz, bx, bz];
    const deep = (x: number, z: number): number => o.waterY - o.bed(x, z);
    const probe = (e: number): number => { let s = 0, n = 0; for (let i = 1; i < 24; i++) { const f = i / 24, x = e === 0 ? x0 + 0.2 : e === 1 ? x1 - 0.2 : lerp(x0, x1, f), z = e === 2 ? z0 + 0.2 : e === 3 ? z1 - 0.2 : lerp(z0, z1, f); const d = deep(x, z); if (d > 0) s += d; n++; } return s / n; };
    const names: EdgeName[] = ['-x', '+x', '-z', '+z'], inward = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const sd = look.swell ? [Math.sin((look.swell.dir * Math.PI) / 180), Math.cos((look.swell.dir * Math.PI) / 180)] : [0, 0];
    const atEdge = [x0 <= -bx + 0.5, x1 >= bx - 0.5, z0 <= -bz + 0.5, z1 >= bz - 0.5], mean = names.map((_, i) => probe(i));
    const edges = names.map((n, i): EdgeKind => {
      const e = o.edges?.[n]; if (e) return e; if (o.flow?.[n]) return 'open'; if (!atEdge[i] || mean[i] < 0.25 || !look.swell) return 'wall';
      const d = sd[0] * inward[i][0] + sd[1] * inward[i][1]; return d > 0.3 ? 'swell' : d < -0.3 ? 'open' : 'wall';
    }) as [EdgeKind, EdgeKind, EdgeKind, EdgeKind];
    const zone = 3.2, m = edges.map((e, i) => (e !== 'wall' && atEdge[i] ? zone * 0.8 : 0)); x0 -= m[0]; x1 += m[1]; z0 -= m[2]; z1 += m[3];
    const w = x1 - x0, d = z1 - z0, cells = o.cells ?? Math.round(clamp(Math.max(w, d) / look.cell * (q.water / 256), 64, q.water * 1.15)), dx = Math.max(w, d) / cells;
    const nx = Math.max(16, Math.ceil(w / dx)), nz = Math.max(16, Math.ceil(d / dx)); this.rect = new THREE.Vector4(x0, z0, nx * dx, nz * dx);
    const bed = this.baseBed = new Float32Array(nx * nz); let maxDepth = 0.5;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dx, k = dx * 0.25; const y = 0.25 * (o.bed(x - k, z - k) + o.bed(x + k, z - k) + o.bed(x - k, z + k) + o.bed(x + k, z + k)); bed[j * nx + i] = y; maxDepth = Math.max(maxDepth, o.waterY - y); }
    maxDepth = Math.min(maxDepth, 9);
    this.swe = new Swe({ x: x0, z: z0, w: nx * dx, d: nz * dx, nx, nz, dx, y0: o.waterY, gravity: look.gravity, friction: look.friction, bed: bed.slice(), edges, zone, maxDepth }, r);
    names.forEach((n, i) => (this.swe.u.uEdgeFlow.value as THREE.Vector4).setComponent(i, o.flow?.[n] ?? 0));
    (o.obstacles ?? []).forEach((ob, i) => this.obstacles.set('#' + i, ob)); this.bakeObstacles();
    // --- swell: a few components around the main one; near-equal frequencies beat into sets and lulls
    if (look.swell) {
      const se = edges.map((e, i) => (e === 'swell' ? mean[i] : 0)), h0 = Math.max(0.6, Math.max(...se)), s = look.swell; const om0 = (Math.PI * 2) / s.period, c = Math.sqrt(look.gravity * h0);
      const spec = [[1, 0, 1], [0.86, 0.10, 0.5 * s.sets], [1.13, -0.13, 0.45 * s.sets], [0.55, 0.22, 0.32 * s.sets], [1.62, -0.3, 0.16], [2.35, 0.42, 0.09]]; const norm = Math.hypot(...spec.map((x) => x[2]));
      spec.forEach(([f, a, amp], i) => { const om = om0 * f, k = om / c, an = Math.atan2(sd[0], sd[1]) + a; this.waves.push({ kx: Math.sin(an) * k, kz: Math.cos(an) * k, om, ph: i * 2.1, a: (s.amp * amp) / norm, gw: 0.11 + 0.037 * i, gp: i * 1.7 }); });
    }
    // --- derived fields
    const lace = laceTexture(r, q.name === 'low' ? 512 : 1024);
    this.fields = new Fields(this.swe, q.water >= 384 ? 1.5 : 2, lace); (this.fields.u.uLife.value as THREE.Vector3).set(0.5, look.foamLife, 14); this.fields.u.uAmt.value = look.foam;
    const rd = sd[0] || sd[1] ? sd : [U.uWind.value.x, U.uWind.value.y];
    this.ripples = new Ripples({ size: q.water >= 256 ? 256 : 128, waves: q.name === 'low' ? 20 : 32, tileA: 12.7, tileB: 3.9, dir: [rd[0], rd[1]], spread: look.spread, depth: Math.max(0.6, maxDepth * 0.6), gravity: look.gravity });
    const uRip = { value: new THREE.Vector2(look.ripple, 0) };
    this.caustics = new Caustics(this.fields, { texA: this.ripples.texA, texB: this.ripples.texB, tileA: 12.7, tileB: 3.9 }, { size: q.name === 'low' ? 384 : q.water >= 512 ? 1280 : 896, grid: q.name === 'low' ? 144 : q.water >= 512 ? 448 : 300, sunDir: U.uSunDir, ripple: uRip, strength: look.caustics, disperse: 0.035 });
    const lo = Math.min(o.waterY - 3, o.waterY - maxDepth); this.read = new Readback(this.fields, 96, lo, o.waterY + 5 - lo, !!r.getContextAttributes()?.preserveDrawingBuffer);
    // --- meshes
    this.uniforms = fluidUniforms(look, lace, {
      tSurf: { value: this.fields.surface.texture }, tFlow: { value: this.fields.flow.texture }, tFoamF: { value: this.fields.foam.read.texture }, tRipA: { value: this.ripples.texA }, tRipB: { value: this.ripples.texB }, tCau: { value: this.caustics.rt.texture },
      uRect: { value: this.rect }, uRip, uTile: { value: new THREE.Vector2(12.7, 3.9) }, uBnd: { value: b.type === 'rect' ? new THREE.Vector4(b.hx, b.hz, b.r, 0) : new THREE.Vector4(b.r, b.r, b.r, 1) }, uDx: { value: dx }, uLevel: { value: o.waterY }, uT: { value: 0 }, uAmp: { value: Math.max(0.12, (look.swell?.amp ?? 0.08) * 1.6) }, uFoamTint: { value: new THREE.Color(0.93, 0.965, 0.97) },
    });
    this.group.name = 'water'; this.group.add(this.buildTop(b, o)); if (o.side !== false) { const s = this.buildSide(b, o); if (s) this.group.add(s); }
    this.spray = look.spray > 0 ? new Spray(this, Math.round(6000 * q.particles * Math.min(1.5, look.spray) / 64) * 64) : null; if (this.spray) this.group.add(this.spray.object);
    if (o.global !== false) { U.tCaustics.value = this.caustics.rt.texture; U.tWater.value = this.fields.surface.texture; U.uCausticsRect.value.copy(this.rect); U.uWaterY.value = o.waterY; }
    this.hook = (rr, dt) => this.gpu(rr, dt); engine.preRender.add(this.hook);
  }

  // ------------------------------------------------------------------ API
  /** Animate waves/level. Call once per frame from your level's update(); GPU work itself runs in engine.preRender. */
  update(dt: number, _t = 0): void {
    if (dt <= 0) return; this.t += dt;
    const k = 1 - Math.exp(-dt * 0.7); this.swellNow += (this.swellScale - this.swellNow) * k;
    let surge = 0; for (const s of this.surges) { s.t += dt; surge += s.amt * smooth(0, 0.22, s.t / s.dur) * smooth(1, 0.55, s.t / s.dur); } this.surges = this.surges.filter((s) => s.t < s.dur);
    const prev = this.level; const step = this.rate * dt; this.level = Math.abs(this.goal - this.level) <= Math.abs(step) || this.rate === 0 ? this.goal : this.level + step;
    const eff = this.level - this.o.waterY + surge, before = this.swe.level; this.swe.level = eff;
    // closed basins have no open edge to bring the tide in, so wet cells rise directly; seas get a share of it to keep up
    const open = this.swe.cfg.edges.some((e) => e !== 'wall'); this.swe.u.uRise.value = open ? ((this.level - prev) / dt) * 0.8 : (eff - before) / dt;
    this.uniforms.uLevel.value = this.level; if (this.o.global !== false) U.uWaterY.value = this.level;
    for (const s of this.sources) if (s.enabled && s.rate) this.push({ x: s.x, z: s.z, r: s.r, dh: (s.rate * dt) / (Math.PI * s.r * s.r / 3), vx: s.vx * dt * 6, vz: s.vz * dt * 6, foam: s.foam * dt, radial: 0, hat: 0 });
    this.uniforms.uRip.value.x = this.look.ripple * this.rippleScale * (0.7 + 0.6 * U.uWind.value.z) ;
    this.spray?.update(dt);
  }
  private push(s: Splat): void { this.swe.splat(s); this.nImp++; }
  /** Something fell in: a crown of water, ring waves, foam. strength 1 ≈ a thrown stone, 5 ≈ a cannonball */
  splash(x: number, z: number, r = 0.8, strength = 1): void { this.push({ x, z, r: r * 1.5, dh: -0.10 * strength, vx: 0, vz: 0, foam: 0.35 * Math.min(2.5, strength), radial: 0.45 * strength, hat: 1 }); this.spray?.burst(x, z, r, strength); }
  /** Something moves through the water (wading hero, boat hull). Call every frame with its velocity in u/s. */
  disturb(x: number, z: number, vx: number, vz: number, r = 0.6, amount = 1): void {
    const sp = Math.hypot(vx, vz); if (sp < 0.05) return; const k = Math.min(1, 0.22 * amount), f = r * 0.7, ux = vx / sp, uz = vz / sp;
    this.push({ x: x + ux * f, z: z + uz * f, r, dh: 0.016 * sp * amount, vx: vx * k, vz: vz * k, foam: 0.03 * sp * amount, radial: 0, hat: 0 }); this.push({ x: x - ux * f, z: z - uz * f, r, dh: -0.016 * sp * amount, vx: vx * k * 0.5, vz: vz * k * 0.5, foam: 0.02 * sp * amount, radial: 0, hat: 0 });
  }
  /** Drop foam without moving water (paddle wheels, wakes). */
  addFoam(x: number, z: number, r: number, amount: number): void { this.push({ x, z, r, dh: 0, vx: 0, vz: 0, foam: amount, radial: 0, hat: 0 }); }
  /** Tidal surge: level swells by `amount` units over `seconds` and falls back. */
  surge(amount: number, seconds = 6): void { this.surges.push({ t: 0, dur: seconds, amt: amount }); }
  /** Permanently raise/lower the still level, over `seconds`. */
  setLevel(y: number, seconds = 0): void { this.goal = y; this.rate = seconds > 0 ? (y - this.level) / seconds : 0; if (seconds <= 0) this.rate = (y - this.level) * 60; }
  addSource(s: { x: number; z: number; r?: number; rate: number; vx?: number; vz?: number; foam?: number }): Source { const q: Source = { x: s.x, z: s.z, r: s.r ?? 1, rate: s.rate, vx: s.vx ?? 0, vz: s.vz ?? 0, foam: s.foam ?? 0, enabled: true }; this.sources.add(q); return q; }
  /** Add, move or remove (null) a solid: sluice gates, sinking crates, drawbridges. Rebuilds the bed, so do it on change, not every frame. */
  setObstacle(id: string, ob: Obstacle | null): void { if (ob) this.obstacles.set(id, ob); else this.obstacles.delete(id); this.bakeObstacles(); this.swe.bedDirty = true; }
  /** Water surface height at a world position; null where dry or outside. 1–3 frames old. */
  heightAt(x: number, z: number): number | null { if (!this.inside(x, z) || this.o.bed(x, z) > this.level + 0.8) return null; return this.sampleEta(x, z); }
  /** Surface normal (unit, y up) into `out`; pairs with heightAt for bobbing things. `span` = footprint of the floating thing. */
  normalAt(x: number, z: number, out: THREE.Vector3, span = 0.8): THREE.Vector3 { const e = span; return out.set(this.sampleEta(x - e, z) - this.sampleEta(x + e, z), 2 * e, this.sampleEta(x, z - e) - this.sampleEta(x, z + e)).normalize(); }
  /** foam 0..1 at a position (for audio, footprints…) */
  foamAt(x: number, z: number): number { return this.sample(this.read.foam, x, z); }
  private inside(x: number, z: number): boolean { const R = this.rect; return x > R.x && x < R.x + R.z && z > R.y && z < R.y + R.w; }
  private sample(a: Float32Array, x: number, z: number): number { const R = this.rect, n = this.read.nx, m = this.read.nz; const fx = clamp(((x - R.x) / R.z) * n - 0.5, 0, n - 1.001), fz = clamp(((z - R.y) / R.w) * m - 0.5, 0, m - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * n + i; return lerp(lerp(a[k], a[k + 1], u), lerp(a[k + n], a[k + n + 1], u), v); }
  private sampleEta(x: number, z: number): number { return this.read.ready ? this.sample(this.read.eta, x, z) : this.level; }
  dispose(): void {
    if (this.disposed) return; this.disposed = true; this.engine.preRender.delete(this.hook); this.group.removeFromParent(); this.group.traverse((c) => { const m = c as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
    if (U.tCaustics.value === this.caustics.rt.texture) { U.tCaustics.value = BLACK_TEX; U.tWater.value = BLACK_TEX; U.uCausticsRect.value.set(0, 0, 1, 1); U.uWaterY.value = -1000; }
    this.spray?.dispose(); this.read.dispose(); this.caustics.dispose(); this.ripples.dispose(); this.fields.dispose(); this.swe.dispose();
  }

  // ------------------------------------------------------------------ internals
  private bakeObstacles(): void {
    const c = this.swe.cfg, bed = c.bed; bed.set(this.baseBed);
    for (const ob of this.obstacles.values()) {
      const top = ob.top ?? this.o.waterY + 6, round = 'r' in ob, cs = round ? 1 : Math.cos(ob.rot ?? 0), sn = round ? 0 : Math.sin(ob.rot ?? 0), R = round ? ob.r : Math.hypot(ob.hx, ob.hz), pad = c.dx * 0.55;
      const i0 = Math.max(0, Math.floor((ob.x - R - c.x) / c.dx) - 1), i1 = Math.min(c.nx - 1, Math.ceil((ob.x + R - c.x) / c.dx) + 1), j0 = Math.max(0, Math.floor((ob.z - R - c.z) / c.dx) - 1), j1 = Math.min(c.nz - 1, Math.ceil((ob.z + R - c.z) / c.dx) + 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = c.x + (i + 0.5) * c.dx - ob.x, z = c.z + (j + 0.5) * c.dx - ob.z; let hit: boolean;
        if ('r' in ob) hit = Math.hypot(x, z) < Math.max(ob.r, pad); else hit = Math.abs(x * cs - z * sn) < Math.max(ob.hx, pad) && Math.abs(x * sn + z * cs) < Math.max(ob.hz, pad);
        if (hit) bed[j * c.nx + i] = Math.max(bed[j * c.nx + i], top);
      }
    }
  }
  private pushWaves = (h: number): void => {
    this.dtAcc += h; const W = this.swe.u.uWave.value as THREE.Vector4[];
    for (let i = 0; i < MAX_WAVES; i++) { const w = this.waves[i]; if (!w) { W[i].set(1, 0, 0, 0); continue; } w.ph += w.om * h; W[i].set(w.kx, w.kz, w.ph, w.a * this.swellNow * (0.78 + 0.32 * (this.look.swell?.sets ?? 0) * Math.sin(this.dtAcc * w.gw * 6.283 + w.gp))); }
  };
  private gpu(r: THREE.WebGLRenderer, dt: number): void {
    if (dt <= 0) return; const imp = this.nImp > 0; this.nImp = 0;
    // When frames are stepped without being drawn (headless fast-forward, background tab catch-up) skip the purely visual passes.
    const skip = !this.rendered && this.idle++ < 8; if (!skip) this.idle = 0; this.rendered = false; this.frames++;
    guarded(r, () => {
      this.swe.step(r, Math.min(dt, 0.1), this.pushWaves); this.fields.update(r, dt, imp, this.t);
      this.ripples.advance(dt); this.uniforms.uT.value = this.t; this.uniforms.tFoamF.value = this.fields.foam.read.texture;
      this.spray?.gpu(r, dt);
      if (!skip) { this.ripples.render(r); this.caustics.strength = this.look.caustics * (0.3 + 0.7 * smooth(0.12, 0.6, U.uSunDir.value.y)); this.caustics.render(r); }
      this.read.tick(r);
    });
  }

  private buildTop(b: Bounds, o: WaterOptions): THREE.Mesh {
    const c = this.swe.cfg, q = this.engine.quality, st = q.water >= 512 ? 1.2 : q.name === 'high' ? 0.8 : 1, nx = Math.ceil(c.nx / st), nz = Math.ceil(c.nz / st), sx = c.w / nx, sz = c.d / nz, lim = this.level + (o.runup ?? 2.6);
    const keep = new Uint8Array(nx * nz), id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), diag = Math.hypot(sx, sz); const pos: number[] = [], idx: number[] = [];
    const wetAt = (x: number, z: number): boolean => { const i = clamp(Math.floor((x - c.x) / c.dx), 0, c.nx - 1), j = clamp(Math.floor((z - c.z) / c.dx), 0, c.nz - 1); return this.baseBed[j * c.nx + i] < lim; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = c.x + (i + 0.5) * sx, z = c.z + (j + 0.5) * sz; if (sdf(b, x, z) < diag * 0.72 && wetAt(x, z)) keep[j * nx + i] = 1; }
    const inset = 0.012;
    const vert = (i: number, j: number): number => { const k = j * (nx + 1) + i; if (id[k] >= 0) return id[k]; const x = c.x + i * sx, z = c.z + j * sz; let [px, pz] = pull(b, x, z, inset); px = clamp(px, c.x + 0.01, c.x + c.w - 0.01); pz = clamp(pz, c.z + 0.01, c.z + c.d - 0.01); id[k] = pos.length / 3; pos.push(px, smooth(0, 1.2, -sdf(b, px, pz) - inset), pz); return id[k]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (keep[j * nx + i]) { const a = vert(i, j), bb = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1); if ((i + j) & 1) idx.push(a, d, bb, bb, d, e); else idx.push(a, d, e, a, e, bb); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const m = new THREE.Mesh(g, waterMaterial(this.uniforms, q.ssr ? (q.name === 'ultra' ? 26 : 18) : 0, q.name !== 'low')); m.frustumCulled = false; m.receiveShadow = true; m.layers.set(LAYER.REFRACT); m.renderOrder = 1; m.name = 'water-top';
    m.onBeforeRender = () => { this.rendered = true; }; return m;
  }
  private buildSide(b: Bounds, o: WaterOptions): THREE.Mesh | null {
    const P = perimeter(b, 0.14, 0.012), c = this.swe.cfg, lim = this.level + (o.runup ?? 2.6); const pos: number[] = [], nor: number[] = [], bot: number[] = [], idx: number[] = []; let any = false;
    P.forEach((p) => { const inR = p.x > c.x && p.x < c.x + c.w && p.z > c.z && p.z < c.z + c.d; const y = inR ? o.bed(p.x, p.z) : 1e3; for (let v = 0; v < 2; v++) { pos.push(p.x, v, p.z); nor.push(p.nx, 0, p.nz); bot.push(y - 0.015); } });
    for (let i = 0; i < P.length - 1; i++) { if (Math.min(bot[i * 4 / 2], bot[i * 2 + 2]) > lim) continue; any = true; const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    if (!any) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aBed', new THREE.Float32BufferAttribute(bot, 1)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const m = new THREE.Mesh(g, sideMaterial(this.uniforms, this.engine.quality.name !== 'low')); m.frustumCulled = false; m.receiveShadow = true; m.layers.set(LAYER.REFRACT); m.renderOrder = 2; m.name = 'water-side'; return m;
  }
}

const FIELD_PARS = /* glsl */`
uniform sampler2D tSurf, tFlow, tRipA, tRipB; uniform vec4 uRect; uniform vec2 uRip, uTile; uniform float uDx, uLevel, uT, uAmp;
const mat2 ROT = mat2(0.8,0.6,-0.6,0.8);
/** cubic B-spline lookup from four bilinear taps: smooth silhouettes from a coarse grid */
vec4 bspline(sampler2D t, vec2 uv, vec2 n){ vec2 p = uv*n-0.5, i = floor(p), f = p-i, f2 = f*f, f3 = f2*f, w0 = (1.0-f)*(1.0-f)*(1.0-f)/6.0, w1 = (4.0-6.0*f2+3.0*f3)/6.0, w3 = f3/6.0, w2 = 1.0-w0-w1-w3;
  vec2 g0 = w0+w1, g1 = w2+w3, a = (i-0.5+w1/g0)/n, b = (i+1.5+w3/g1)/n; return g0.y*(g0.x*textureLod(t,a,0.0)+g1.x*textureLod(t,vec2(b.x,a.y),0.0))+g1.y*(g0.x*textureLod(t,vec2(a.x,b.y),0.0)+g1.x*textureLod(t,b,0.0)); }
float ripAmp(float h){ return uRip.x*mix(0.35,1.0,smoothstep(0.03,0.8,h)); }
`;

function waterMaterial(u: Record<string, THREE.IUniform>, ssrSteps: number, fancy: boolean): THREE.ShaderMaterial {
  const defines: Record<string, string | number> = {}; if (ssrSteps) defines.SSR = ssrSteps; if (fancy) defines.FANCY = 1;
  const m = new THREE.ShaderMaterial({
    name: 'water-top', lights: true, uniforms: u, defines, transparent: true, depthWrite: true, side: THREE.FrontSide,
    vertexShader: VERT_PARS + FIELD_PARS + /* glsl */`
      uniform sampler2D tFoamF, tLace; varying vec2 vP; varying float vCrest;
      void main(){
        vec2 p = position.xz; float inner = position.y; vec2 uv = (p-uRect.xy)/uRect.zw; vec4 w = bspline(tSurf,uv,uRect.zw/uDx), f = textureLod(tFlow,uv,0.0);
        float a = ripAmp(w.g); vec4 ra = textureLod(tRipA,p/uTile.x,0.0), rb = textureLod(tRipB,ROT*p/uTile.y,0.0);
        vec4 Fv = textureLod(tFoamF,uv,0.0); float hv = textureLod(tLace,(p-f.zw*(fract(uT*0.42)-0.5)*2.38)*0.215,2.0).g;
        float y = w.r + (ra.x*a + rb.x*a*0.35)*step(0.001,w.g) + min(Fv.r,1.0)*(hv-0.25)*0.22*smoothstep(0.05,0.35,w.g)*inner;
        // crests outrun troughs: lean steep fronts forward so breakers get a lip
        float st = smoothstep(0.18,0.9,length(f.xy)); vec2 lip = f.zw*0.20*st*smoothstep(0.05,0.3,w.g); float ll = length(lip); lip *= min(1.0, 1.35*uDx/max(ll,1e-4))*inner;
        vP = p; vCrest = y-uLevel; place(vec3(p.x+lip.x, y, p.y+lip.y), 0.05*(1.0-smoothstep(0.12,0.4,w.g)), 0.10);
      }`,
    fragmentShader: FRAG_PARS + FIELD_PARS + /* glsl */`
      uniform sampler2D tFoamF, tCau; uniform vec3 uFoamTint; varying vec2 vP; varying float vCrest;
      vec2 rainRings(vec2 p, float t){ vec2 g = vec2(0.0); for (int i=0;i<2;i++){ vec2 c = floor(p), H = fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453); vec2 q = fract(p)-0.5-(H-0.5)*0.4; float k = fract(t*(0.8+0.4*H.y)+H.x), d = length(q)+1e-4, x = d-k*0.45; g += q/d*sin(x*55.0)*smoothstep(0.10,0.0,abs(x))*(1.0-k)*step(H.y,0.35+uRain*0.65); p = p*1.43+17.3; t += 0.41; } return g; }
      void main(){
        vec2 uv = (vP-uRect.xy)/uRect.zw; vec4 w = texture(tSurf,uv), f = texture(tFlow,uv), F = texture(tFoamF,uv); float h = w.g;
        vec2 suv = gl_FragCoord.xy/uResolution; float fz = -vV.z, zo = sceneZ(suv), gap = zo-fz;
        float film = smoothstep(0.001,0.022,h);
        float tol = 1.0-smoothstep(0.12,0.4,h); if (film <= 0.0 || gap < -0.09*tol-0.004) discard;
        vec3 V = normalize(cameraPosition-vW);
        // --- small waves, carried by the current (two overlapping resets hide the stretch)
        vec4 lo = texture(tLace, vP*0.021+uT*0.004*uWind.xy);
        float ph = uT*0.42+lo.a*1.7, p0 = fract(ph), p1 = fract(ph+0.5), wt = abs(p0*2.0-1.0); vec2 vel = f.zw;
        vec2 o0 = vel*(p0-0.5)*2.38, o1 = vel*(p1-0.5)*2.38;
        float coh = mix(1.0, sqrt(wt*wt+(1.0-wt)*(1.0-wt)), smoothstep(0.1,0.9,length(o0-o1)));
        vec4 a0 = texture(tRipA,(vP-o0)/uTile.x), a1 = texture(tRipA,(vP-o1)/uTile.x), b0 = texture(tRipB,ROT*(vP-o0)/uTile.y), b1 = texture(tRipB,ROT*(vP-o1)/uTile.y);
        vec2 as = mix(a0.yz,a1.yz,wt)/coh, bs = mix(b0.yz,b1.yz,wt)/coh; vec2 vr = mix(vec2(a0.w-dot(a0.yz,a0.yz),b0.w-dot(b0.yz,b0.yz)), vec2(a1.w-dot(a1.yz,a1.yz),b1.w-dot(b1.yz,b1.yz)), wt);
        float gust = mix(0.55,1.45,smoothstep(0.30,0.72, texture(tLace, vP*0.013-uT*0.011*uWind.xy).a));
        float R = ripAmp(h)*gust; float RB = R*1.15;
        vec2 s = f.xy + as*R + (bs*ROT)*RB;
      #ifdef FANCY
        vec4 c0 = texture(tRipB,(vP-mix(o0,o1,step(0.5,wt)))*2.6/uTile.y+0.3); s += c0.yz*RB*0.75; vr.y += max(0.0,c0.w-dot(c0.yz,c0.yz))*0.56;
      #endif
        if (uRain > 0.01) s += rainRings(vP*1.7, uT)*uRain*0.32*smoothstep(0.3,0.1,fwidth(vP.x)+fwidth(vP.y));
        float var = max(0.0,vr.x)*R*R + max(0.0,vr.y)*RB*RB + 0.012*(1.0-smoothstep(0.0,0.22,h)) + uRain*0.004; // swash is never a mirror
        vec3 N = normalize(vec3(-s.x,1.0,-s.y)); float nv = dot(N,V); if (nv < 0.03) { N = normalize(N+V*(0.03-nv)); nv = 0.03; }
        float sh = getShadowMask()*cloudShadow(vW); vec3 skyAmb = skyFloor(); float a2 = sq(sq(uRough+0.22*clamp(F.r+F.g*0.4,0.0,1.0)))+var*2.0; a2 = clamp(a2, 1e-5, 0.35);
        vec3 lg, ld; lamps(N,V,a2,lg,ld);
        // --- through the surface
        vec3 rd = refract(-V,N,0.7502); vec2 hit; float path = refractTrace(vW, rd, clamp(h/max(-rd.y,0.25)*1.5+0.2,0.0,14.0), h/max(-rd.y,0.3), suv, fz, hit);
        path *= smoothstep(-0.05,0.06,gap); vec3 bg = texture(tOpaque,hit).rgb;
        vec3 col = body(bg, path, path*max(-rd.y,0.0), V, mix(0.35,1.0,sh), skyAmb, ld);
        // --- light carried through thin crests toward the eye, strongest looking into the sun
        float crest = clamp(vCrest/uAmp,0.0,1.6); float steep = smoothstep(0.08,0.75,length(f.xy));
        vec3 Lf = normalize(uSunDir+N*0.45); float back = pow(clamp(dot(V,-normalize(vec3(Lf.x,Lf.y*0.35,Lf.z))),0.0,1.0),2.5);
        float thin = crest*(0.35+0.65*steep)*smoothstep(0.1,0.5,h);
        col += uSss*uSunColor*RECIPROCAL_PI*(back*1.5+0.16)*thin*mix(0.3,1.0,sh)*(1.0-0.5*nv) + uSss*skyAmb*0.35*thin;
        // --- mirror
        vec3 Rr = reflect(-V,N); Rr.y = abs(Rr.y)+0.015; Rr = normalize(Rr); float rough = sqrt(sqrt(a2));
        float fr = 0.02+0.98*pow(1.0-nv,5.0)/(1.0+rough*3.0); vec3 env = skyRad(Rr, rough);
        float lace = 0.0; 
      #ifdef SSR
        if (F.r < 0.9) { vec4 sr = ssr(vW, Rr, fz); env = mix(env, sr.rgb, sr.a); }
      #endif
        col = mix(col, env, fr);
        vec3 H = normalize(uSunDir+V); col += uSunColor*sh*min(ggx(N,H,uSunDir,V,max(a2,mix(0.00008,0.0004,uNight))),16.0)*smoothstep(0.0,0.05,h)*mix(1.0,0.5,uNight) + min(lg,vec3(12.0));
        // --- foam: lace that thins into filaments, froth where it is fresh
        vec2 q0 = (vP-o0)*0.215, q1 = (vP-o1)*0.215+0.37; vec4 l0 = texture(tLace,q0), l1 = texture(tLace,q1); vec4 l = mix(l0,l1,wt);
        float D = lacePattern(l); vec4 fine = texture(tLace, mix(q0,q1,step(0.5,wt))*3.7+0.11);
        D = clamp(D+(fine.b-0.4)*0.16, 0.0, 1.0);
        float soft = 0.09+0.12*smoothstep(25.0,90.0,length(vV));
        float th = mix(0.93,0.10,pow(clamp(F.g,0.0,1.0),0.75)); float cov = smoothstep(th-soft*0.4,th+soft,D)*smoothstep(0.02,0.16,F.g);
        float froth = smoothstep(0.62-0.72*clamp(F.r,0.0,1.25), 1.02-0.62*clamp(F.r,0.0,1.25), 0.35*D+0.45*fine.b+0.35*fine.g)*smoothstep(0.02,0.2,F.r);
        // milky bubbles below the surface around whitewater
        float milk = clamp(F.r*0.55+F.g*0.16,0.0,0.7);
        vec3 fl = uSunColor*sh*(0.30+0.70*clamp(dot(N,uSunDir),0.0,1.0))*RECIPROCAL_PI + skyAmb*1.05 + ld*1.4;
        col = mix(col, uFoamTint*mix(vec3(1.0),uSss*1.1+0.35,0.55)*fl*0.75, milk*smoothstep(0.02,0.25,h));
        float foam = clamp(max(cov*0.92,froth),0.0,1.0);
        vec2 qq = mix(q0,q1,step(0.5,wt)); vec4 lm = mix(l0,l1,step(0.5,wt)); float body0 = lm.r*0.6+lm.g*0.3+fine.b*0.35;
      #ifdef FANCY
        vec4 lx = texture(tLace,qq+vec2(0.006,0.0)), lz = texture(tLace,qq+vec2(0.0,0.006)); vec4 fx = texture(tLace,(qq+vec2(0.006,0.0))*3.7+0.11), fy = texture(tLace,(qq+vec2(0.0,0.006))*3.7+0.11);
        vec2 gr = vec2(lx.r*0.6+lx.g*0.3+fx.b*0.35, lz.r*0.6+lz.g*0.3+fy.b*0.35)-body0; vec3 Nf = normalize(N-vec3(gr.x,0.0,gr.y)*mix(0.55,1.25,clamp(F.r,0.0,1.0)));
      #else
        vec3 Nf = N;
      #endif
        float wrap = clamp((dot(Nf,uSunDir)+0.25)/1.25,0.0,1.0); float ao = mix(0.55,1.0,clamp(body0*0.9+0.25,0.0,1.0));
        vec3 through = uSss*uSunColor*sh*RECIPROCAL_PI*0.35*(1.0-wrap);             // light bleeding through the froth
        vec3 fc = uFoamTint*(uSunColor*sh*wrap*RECIPROCAL_PI*1.02 + skyAmb*ao + ld*1.4) + through;
        float thinF = mix(0.72,0.97,clamp(F.r*1.5+smoothstep(th,th+soft*2.0,D),0.0,1.0));
        col = mix(col, fc, foam*thinF);
        float al = max(film*smoothstep(-0.07*tol-0.002,0.0,gap), foam*film);
        gl_FragColor = vec4(col*al, al);
      }`,
  });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation; return m;
}

/** The cut face: polished resin. Refracted view into the block, light shafts, depth gradient, bright meniscus. */
function sideMaterial(u: Record<string, THREE.IUniform>, fancy: boolean): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    name: 'water-side', lights: true, uniforms: u, defines: fancy ? { FANCY: 1, SHAFTS: '9.0' } : { SHAFTS: '4.0' }, transparent: true, depthWrite: true, side: THREE.FrontSide,
    vertexShader: VERT_PARS + FIELD_PARS + /* glsl */`
      attribute float aBed; varying vec3 vN; varying vec2 vY; varying float vSl;
      void main(){ vec2 p = position.xz, uv = (p-uRect.xy)/uRect.zw; vec4 w = bspline(tSurf,uv,uRect.zw/uDx);
        float a = ripAmp(w.g), y = w.r + (textureLod(tRipA,p/uTile.x,0.0).x*a + textureLod(tRipB,ROT*p/uTile.y,0.0).x*a*0.35)*step(0.001,w.g);
        float bed = min(aBed, 50.0); float top = max(bed, y); if (w.g < 0.004) top = bed; vN = normal; vY = vec2(bed, top); vec3 P = vec3(p.x, mix(bed,top,position.y), p.y); place(P, 0.0, 0.0); }`,
    fragmentShader: FRAG_PARS + FIELD_PARS + /* glsl */`
      uniform sampler2D tCau, tFoamF; varying vec3 vN; varying vec2 vY;
      vec4 cau(vec3 P, float lod){ vec2 uv = (P.xz-uRect.xy)/uRect.zw; vec4 w = texture(tSurf,uv); float bed = w.r-max(w.g,0.02), k = clamp((P.y-bed)/max(w.g,0.05),0.0,1.0);
        vec3 r = refract(-normalize(vec3(uSunDir.x,max(uSunDir.y,0.28),uSunDir.z)),vec3(0,1,0),0.75); vec2 q = (P.xz+r.xz/-r.y*max(0.0,P.y-bed)-uRect.xy)/uRect.zw; return vec4(mix(textureLod(tCau,q,lod).rgb,vec3(1.0),k*0.7),w.r); }
      void main(){
        float dTop = vY.y-vW.y, dBot = vW.y-vY.x, H = vY.y-vY.x; if (H < 0.004) discard;
        vec3 V = normalize(cameraPosition-vW), N = normalize(vN); vec2 suv = gl_FragCoord.xy/uResolution; float fz = -vV.z;
        // polished by hand: the faintest waviness in the face
        vec4 pol = texture(tLace, vec2(dot(vW.xz,vec2(N.z,-N.x)), vW.y)*0.06); N = normalize(N + vec3(N.z,0.0,-N.x)*(pol.a-0.5)*0.05 + vec3(0,(pol.g-0.4)*0.012,0));
        float nv = max(dot(N,V),0.02), sh = getShadowMask()*cloudShadow(vW); vec3 skyAmb = skyFloor(); vec3 lg, ld; lamps(N,V,0.004,lg,ld);
        vec3 rd = refract(-V,N,0.7502); vec2 hit; float path = refractTrace(vW, rd, 12.0, min(12.0,H*1.2/max(-rd.y,0.1)), suv, fz, hit); vec3 bg = texture(tOpaque,hit).rgb;
        // march the block: shafts of refracted sunlight
        float mu = max(0.4,uSunDir.y), L = min(path, 7.0), dt = L/SHAFTS; vec3 acc = vec3(0.0), Tr = vec3(1.0);
        float ph = 0.6+0.4*phaseHG(dot(-V,uSunDir),0.4);
        for (float i=0.0;i<SHAFTS;i+=1.0){ vec3 P = slabFold(vW+rd*dt*(i+0.5)); vec4 c = cau(P, 1.6+i*0.35); float dep = max(0.0,c.a-P.y); vec3 shaft = mix(vec3(1.0),c.rgb*c.rgb*0.9+0.2*c.rgb,0.9);
          vec3 li = uSunColor*RECIPROCAL_PI*mix(0.4,1.0,sh)*max(uSunDir.y,0.15)*ph*shaft*exp(-uAbsorb*dep*0.9/mu) + skyAmb*exp(-uAbsorb*dep*0.7) + ld*0.7;
          vec3 st = exp(-(uAbsorb*0.8+uDense*0.8)*dt); acc += Tr*uScatter*li*(1.0-exp(-uDense*dt*1.15)); Tr *= st; }
        float depH = max(0.0, dTop+max(-rd.y,0.0)*path); vec3 col = bg*exp(-uAbsorb*(path+depH*0.5/mu))*(1.0-0.45*(1.0-exp(-uDense*path))) + acc;
        // glow just under the surface, where light enters
        float glow = exp(-dTop*2.6); col += uSss*(uSunColor*sh*0.10*ph+skyAmb*0.25)*glow;
        // foam seen in section: bubbles hanging below the line
        vec4 F = texture(tFoamF,(vW.xz-uRect.xy)/uRect.zw); float fm = clamp(F.r+F.g*0.5,0.0,1.0); vec4 bub = texture(tLace, vec2(dot(vW.xz,vec2(N.z,-N.x)), vW.y)*0.55); 
        float bb = smoothstep(0.75-0.5*fm*exp(-dTop*3.5), 1.0, bub.b)*fm*exp(-dTop*3.0); vec3 fl = uSunColor*sh*0.6*RECIPROCAL_PI+skyAmb+ld; col = mix(col, fl*0.9, bb*0.8);
        float fr = 0.03+0.97*pow(1.0-nv,5.0); vec3 Rr = reflect(-V,N); col = mix(col, skyRad(normalize(vec3(Rr.x,abs(Rr.y)+0.05,Rr.z)),0.15), fr);
        col += uSunColor*sh*ggx(N,normalize(uSunDir+V),uSunDir,V,0.003)*0.6 + lg;
        // meniscus: a bright lens of water clinging to the face, with a dark refracted line below it
        float px = fwidth(vW.y)+1e-4, ml = smoothstep(0.045+px,0.018,dTop)*smoothstep(-px,px*0.5,dTop); float dk = smoothstep(0.03,0.055,dTop)*smoothstep(0.13+px,0.06,dTop);
        col *= 1.0-0.32*dk; col = mix(col, (uSunColor*mix(0.35,1.0,sh)*0.42+skyAmb*1.6+ld*2.0)*mix(vec3(1.0),uSss+0.45,0.35), ml*0.82);
        col += (skyAmb*0.35+uSss*uSunColor*0.05*sh)*smoothstep(0.05+px,0.0,dBot)*0.6;
        gl_FragColor = vec4(col,1.0);
      }`,
  });
  return m;
}
