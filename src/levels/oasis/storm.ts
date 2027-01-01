/**
 * The sandstorm. First the Sand Spirit looks in over the back rim and draws breath (spirit.ts): the player, who looks down on the market, sees its shadow slide over the sand with two stars for eyes, and the sand running toward it.
 * Then, in four parts: a wall that stands outside the island, its foot as a flat bank that rolls over the ground, grains in the air, and a thin layer left on the roofs afterwards.
 * Rule: over the land nothing that flies covers more than a whisper. What tells where the front is lies on the ground, under everything that lives, and is one layer, so it can never add up (all of it drawn by haze.ts).
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER } from '@/render/shared';
import { setWorldTop } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, damp, smooth } from '@/core/math';
import { hazeMat, type Haze } from './haze';
import { Spirit } from './spirit';
import { height, plots, pool, roads, rock } from './land';

type Phase = 'warn' | 'active' | 'idle';
/** where the shadow of the face comes in over the back rim, and where it comes to rest: on the open sand inside the long bend of the road, where nothing stands that would cut it up */
const SHADE = { from: [8.0, -25.0], to: [-10.6, -2.0], r: 6.3 } as const;

export class Sandstorm {
  readonly group = new THREE.Group();
  /** 0 calm … 1 full storm: drives light, spindrift, cloth */ k = 0;
  /** how much is left of the footprints */ trace = 1;
  private phase: Phase = 'idle'; private prog = 0; private clock = 99; private dust = 0; private shown = -1;
  private u = { uK: { value: 0 }, uFront: { value: 60 }, uWall: { value: 0 }, uGust: { value: 0 }, uFace: { value: new THREE.Vector4(SHADE.from[0], SHADE.from[1], SHADE.r, 0) }, uFace2: { value: new THREE.Vector4(0, 0, 0, 0) } };
  readonly spirit: Spirit;
  constructor(engine: Engine) { this.spirit = new Spirit(engine.quality.name === 'low' ? 0.7 : 1); this.group.add(this.wall(engine.quality.name === 'low' ? 46 : engine.quality.name === 'medium' ? 66 : 90), this.skin(), this.grains(Math.round(520 * Math.max(0.4, engine.quality.particles))), this.spirit.mesh); this.group.name = 'sandstorm'; }
  private mesh(kind: Haze, g: THREE.BufferGeometry, order: number, name: string): THREE.Mesh { const o = new THREE.Mesh(g, hazeMat(kind, this.u)); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = order; o.name = name; return o; }

  /** puffs, big at the foot, boiling upward: a cumulus the colour of a brick, cut out of paper in two tones, the ones behind drawn first */
  private wall(n: number): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), R = new Rng('haboob'); Array.from({ length: n }, (_, i) => [-38 + (76 * (i + R.range(-0.4, 0.4))) / n, Math.pow(R.next(), 1.5), R.next(), R.next()]).sort((p, q) => q[1] * 3.5 + q[2] * 5 - p[1] * 3.5 - p[2] * 5).forEach((p, i) => a.set(p, i * 4)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    return this.mesh('haboob', g, 20, 'haboob');
  }
  /** a skin just above the ground that carries everything the storm does to it; a whisper of streaming sand on an ordinary afternoon. aD.x = 1 on open sand, 0 on roads and round plots: they stay readable */
  private skin(): THREE.Mesh {
    const way = roads.flatMap((r) => Array.from({ length: Math.ceil(r.length / 0.5) }, (_, i) => r.at(i * 0.5))).map((p) => ({ x: p.x, z: p.z }));
    const S = 0.75, nx = Math.round(60 / S) + 1, nz = Math.round(52 / S) + 1, P: number[] = [], A: number[] = [], I: number[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = -30 + i * S, z = -26 + j * S; let q = 9, c = 9; for (const p of way) q = Math.min(q, (p.x - x) ** 2 + (p.z - z) ** 2); for (const p of plots) c = Math.min(c, Math.hypot(p.x - x, p.z - z));
      P.push(x, height(x, z) + 0.12, z); A.push(smooth(1.2, 2.4, Math.sqrt(q)) * smooth(1.3, 2.3, c), (rock(x, z) > -0.8 ? 0 : 1) * smooth(0.95, 1.15, pool(x, z)) * smooth(0, 2.2, Math.min(30 - Math.abs(x), 26 - Math.abs(z))), 0, 0); }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, h = (k: number): number => A[k * 4 + 1]; if (h(a) + h(a + 1) + h(a + nx) + h(a + nx + 1) <= 0) continue; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); return this.mesh('skin', g, 2, 'sand skin');
  }
  /** grains drawn out by speed */
  private grains(n: number): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), R = new Rng('grains'); for (let i = 0; i < n * 4; i++) a[i] = R.next(); g.setAttribute('aD', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    return this.mesh('grains', g, 21, 'grains');
  }

  set(phase: Phase, progress: number): void { if (phase !== this.phase) { this.clock = 0; this.phase = phase; } this.prog = progress; }
  /** call after engine.setDay, before drawing */
  update(dt: number, dur = 8): void {
    this.clock += dt; const c = this.clock, u = this.u; let want = 0, front = 60, wall = 0;
    if (this.phase === 'warn') { const p = Math.max(this.prog, 0); want = 0.4 * smooth(0.45, 1, p); front = 40 - 13 * p; wall = smooth(0, 0.7, p); }                                    // it stands up behind the dunes
    else if (this.phase === 'active') { const s = Math.max(this.prog * dur, 0); want = 1; front = 27 - s * 19; wall = 1 - smooth(1.6, 3.6, s) * 0.85; if (front < -46) wall = 0; }          // and walks across the table
    this.k = damp(this.k, want, want > this.k ? 1.5 : 0.62, dt); const k = this.k; u.uK.value = k; u.uFront.value = front; u.uWall.value = damp(u.uWall.value, wall, 5, dt); u.uGust.value = (u.uGust.value + dt * (1 + 5.2 * k)) % 4096;
    this.trace = k > 0.6 ? Math.max(0, this.trace - dt * 0.35) : Math.min(1, this.trace + dt * 0.02);
    this.dust = this.phase === 'active' ? Math.min(1, this.dust + dt * 0.16) : Math.max(0, this.dust - dt * 0.028); const d = Math.round(clamp01(this.dust) * 40) / 40; if (d !== this.shown) { this.shown = d; if (d > 0) setWorldTop('sand', d * 0.26, '#ecc28a'); else setWorldTop('none', 0); }
    // the shadow: it slides in from the back while the face rises, stops over the market while the mouth opens, and is blown apart when it lets go
    const F = u.uFace.value, G = u.uFace2.value, blow = this.phase === 'active' ? Math.max(this.prog * dur, 0) : -1, p = this.phase === 'warn' ? clamp01(this.prog) : blow >= 0 ? 1 : 0, q = smooth(0.05, 0.62, p), up = blow >= 0 ? 1 - smooth(0.2, 1.3, blow) : smooth(0.02, 0.2, p);
    F.set(SHADE.from[0] + (SHADE.to[0] - SHADE.from[0]) * q + 0.5 * Math.sin(c * 0.9), SHADE.from[1] + (SHADE.to[1] - SHADE.from[1]) * q, SHADE.r * (0.86 + 0.14 * q + 0.03 * Math.sin(c * 2.2)), this.phase === 'idle' ? 0 : up); G.set(smooth(0.46, 0.8, p), smooth(0.3, 0.46, p), blow > 0 ? clamp01(blow / 1.3) : 0.5 * (1 - smooth(0.0, 0.22, p)), this.phase === 'warn' ? smooth(0.18, 0.5, p) : 0);
    this.spirit.update(this.phase === 'warn' ? clamp01(this.prog) : -1, this.phase === 'active' ? Math.max(this.prog * dur, 0) : -1);
    this.group.children[0].visible = u.uWall.value > 0.01; this.group.children[2].visible = k > 0.02;
  }
  dispose(): void { setWorldTop('none', 0); for (const o of this.group.children as THREE.Mesh[]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }
}
