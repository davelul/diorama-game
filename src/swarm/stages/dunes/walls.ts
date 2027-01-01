/**
 * The desert gets up, and it has hands. Cel puffs in rows, the colour of a brick, walk along the lanes the rules have drawn; before them the sand begins to run, and behind them a few grains take their time.
 * One draw call for all puffs, however many walls there are (at most three).
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER } from '@/render/shared';
import { Rng } from '@/core/rng';
import { smooth } from '@/core/math';
import { KIND, MAX_WALLS, haze } from './haze';
import { height } from './land';

const MAX = MAX_WALLS; interface Wall { x: number; z: number; dir: number; len: number; r: number; t: number; dur: number; warn: number; on: boolean }
export class SandWalls {
  readonly mesh: THREE.Mesh; private walls: Wall[] = Array.from({ length: MAX }, () => ({ x: 0, z: 0, dir: 0, len: 46, r: 6, t: 0, dur: 1, warn: 1, on: false })); private uA = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }; private uB = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) };
  /** 0..1 how much is on the move: spindrift and grass may listen */ k = 0;
  constructor(engine: Engine) {
    const per = engine.quality.name === 'low' ? 22 : engine.quality.name === 'medium' ? 34 : 46, paws = 5, one = per + paws + 1, n = one * MAX, R = new Rng('walls of sand'), a = new Float32Array(n * 4), w = new Float32Array(n); for (let q = 0; q < MAX; q++) { a.set([0, 0, -1, 0], q * one * 4); w[q * one] = q; /* first what it does to the ground, then the wall itself */ Array.from({ length: per }, (_, i) => [((i + 0.5 + R.range(-0.4, 0.4)) / per) * 2 - 1, Math.pow(R.next(), 1.4), R.next(), R.next()]).sort((p, s) => p[1] - s[1]).reverse().forEach((p, i) => { a.set(p, (q * one + 1 + i) * 4); w[q * one + 1 + i] = q; }); /* and last, over the crest, the hands: seed 2 + k */ for (let i = 0; i < paws; i++) { a.set([((i + 0.5 + R.range(-0.22, 0.22)) / paws) * 1.8 - 0.9, R.range(0.0, 0.35), 2 + R.next() * 0.99, R.next()], (q * one + 1 + per + i) * 4); w[q * one + 1 + per + i] = q; } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(w, 1)); g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, haze(KIND.WALL, { uA: this.uA, uB: this.uB }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 6; this.mesh.name = 'walls of sand'; this.mesh.visible = false;
  }
  /** the ground has been marked: x, z where the wall gets up, `len` how far it will walk */
  rise(x: number, z: number, dir: number, len: number, r: number, warn: number): void { const w = this.walls.find((q) => !q.on) ?? this.walls[0]; Object.assign(w, { x, z, dir, len, r, warn, dur: 0, t: -warn, on: true }); }
  /** it walks: the wall that has been waiting there, or a new one */
  walk(x: number, z: number, dir: number, len: number, r: number, dur: number): void { let w = this.walls.find((q) => q.on && q.dur === 0 && Math.hypot(q.x - x, q.z - z) < 3); if (!w) { this.rise(x, z, dir, len, r, 0.01); w = this.walls.find((q) => q.on && q.dur === 0 && Math.hypot(q.x - x, q.z - z) < 3); } if (w) Object.assign(w, { x, z, dir, len, r, dur, t: 0 }); }
  update(dt: number): void {
    let k = 0; this.walls.forEach((w, i) => {
      const A = this.uA.value[i], B = this.uB.value[i]; if (!w.on) { B.z = 0; return; } w.t += dt; const total = w.dur || 1e9, end = 0.9; if (w.dur === 0 && w.t > 1.5) w.on = false; if (w.dur && w.t > w.dur + end) { w.on = false; B.z = 0; return; }
      const go = w.dur ? Math.min(1.04, w.t / total) * w.len : 0, x = w.x + Math.sin(w.dir) * go, z = w.z + Math.cos(w.dir) * go, up = w.dur ? 1 : smooth(-w.warn, -0.05, w.t) * 0.7, down = w.dur ? smooth(w.dur + end, w.dur - 0.4, w.t) : w.t > 0 ? smooth(1.5, 0.4, w.t) : 1;
      A.set(x, height(x, z), z, w.dir); B.set(w.r * 0.98, up * (0.5 + 0.5 * down), Math.min(1, up * 1.6) * down, 0); k = Math.max(k, up * down);
    }); this.k = k; this.mesh.visible = k > 0.004;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
