/**
 * The wind that lives in the mill, when it has been woken: a face drawn with a thin brush, its hair streaming behind it. Two of them leave the mill, one down the road it knows, one along the brook.
 * Half transparent lines only, so that road, monsters and towers stay readable through it; over in two seconds.
 */
import * as THREE from 'three';
import type { V2 } from '@/kit';
import type { Engine } from '@/render/engine';
import { smooth } from '@/core/math';
import { LAYER } from '@/render/shared';
import { breath } from './air';
import { BROOK, P as ROADS } from './land';

const TAU = Math.PI * 2;
const arc = (x: number, y: number, r: number, a0: number, a1: number, n = 10, ky = 1): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.sin(a) * r, y + Math.cos(a) * r * ky]; });
/** the strokes: points and width. He blows to the right */
const FACE: [V2[], number][] = [
  [arc(0, 0, 2.35, 2.5, 5.9, 22, 0.94), 0.2], [arc(0, 0, 2.35, -0.38, 0.9, 9, 0.94), 0.2], // the round of the face, open where the breath goes out
  // hair: long strands that stream back from the brow, away from the breath
  [[[-0.5, 2.5], [-1.9, 3.0], [-3.6, 2.9], [-5.3, 3.35], [-6.9, 3.1]], 0.2], [[[-1.3, 2.15], [-2.7, 2.35], [-4.3, 2.0], [-6.1, 2.3]], 0.17], [[[-1.95, 1.55], [-3.3, 1.5], [-4.9, 1.05], [-6.6, 1.3], [-7.8, 1.05]], 0.19], [[[-2.3, 0.75], [-3.5, 0.55], [-4.9, 0.1], [-6.0, 0.2]], 0.15], [[[0.35, 2.55], [-0.7, 3.25], [-2.3, 3.75], [-4.1, 3.75]], 0.15],
  [[[-1.35, 1.05], [-0.75, 0.82], [-0.28, 0.5]], 0.25], [[[1.45, 1.0], [0.95, 0.8], [0.52, 0.5]], 0.25], [arc(-0.86, 0.28, 0.38, 1.7, 4.6, 6, 0.6), 0.15], [arc(1.0, 0.28, 0.38, 1.7, 4.6, 6, 0.6), 0.15], // brows, eyes screwed up
  [arc(-1.45, -0.62, 0.62, 2.0, 5.2, 8), 0.13], [arc(1.55, -0.62, 0.62, 1.1, 4.3, 8), 0.13], [arc(0.12, -0.95, 0.4, 0, TAU, 12), 0.17], // cheeks, a mouth that blows
  [[[0.5, -1.4], [1.5, -2.3], [2.7, -2.6], [4.1, -2.35]], 0.15], [[[0.1, -1.6], [0.5, -2.8], [1.5, -3.5], [2.9, -3.55]], 0.17], [[[-0.3, -1.45], [-0.7, -2.5], [-0.4, -3.5], [0.5, -4.1]], 0.14],
];
/** a few points become a soft line */
function soft(l: V2[]): V2[] {
  if (l.length > 5) return l; const o: V2[] = []; for (let i = 0; i < l.length - 1; i++) { const p = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]]; for (let k = 0; k < 6; k++) { const t = k / 6; o.push([0, 1].map((q) => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t * t * t)) as V2); } } o.push(l[l.length - 1]); return o;
}
function strokes(): THREE.BufferGeometry {
  const pos: number[] = [], ai: number[] = [], idx: number[] = []; FACE.forEach(([raw, w], s) => {
    const l = soft(raw), n = l.length, shut = Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 1e-3, at = pos.length / 3, late = (s % 5) * 0.05;
    l.forEach((c, i) => { const p = l[i ? i - 1 : shut ? n - 2 : 0], q = l[i < n - 1 ? i + 1 : shut ? 1 : n - 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = i / (n - 1), h = shut ? w * 0.5 : w * (0.06 + 0.56 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.7)); for (const v of [-1, 1]) { pos.push(c[0] - ((q[1] - p[1]) / d) * h * v, c[1] + ((q[0] - p[0]) / d) * h * v, 0); ai.push(2, t, v, late); } if (i < n - 1) idx.push(at + i * 2, at + i * 2 + 2, at + i * 2 + 1, at + i * 2 + 1, at + i * 2 + 2, at + i * 2 + 3); });
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(ai, 4)); g.setIndex(idx); return g;
}

export class WindFace {
  readonly group = new THREE.Group(); private u = { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector3() } }; private m = breath(this.u); private k = 9;
  constructor() { const g = strokes(); for (let i = 0; i < 2; i++) { const o = new THREE.Mesh(g, this.m); o.frustumCulled = false; o.name = 'wind face'; o.layers.set(LAYER.FX); this.group.add(o); } this.group.visible = false; }
  blow(): void { this.k = 0; }
  update(engine: Engine, dt: number): void {
    if (this.k > 1) { this.group.visible = false; return; } this.k += dt / 2.3; const k = Math.min(1, this.k), e = 1 - (1 - k) * (1 - k), s = smooth(0, 0.18, k); this.group.visible = k < 1; this.u.uT.value += dt; this.u.uK.value = Math.min(1, k * 4.5) * smooth(1, 0.7, k);
    this.group.children.forEach((o, i) => {
      if (i) { const r = ROADS[0], q = r.at(r.length - 28 - 31 * e); o.position.set(q.x, 5.4 + 0.5 * Math.sin(k * 7), q.z); } // down the road, away from the mill
      else { const t = 7.4 + 3.1 * e, n = Math.floor(t), f = t - n, a = BROOK[n], b = BROOK[n + 1]; o.position.set(a[0] + (b[0] - a[0]) * f, 4.4 + 0.4 * Math.sin(k * 6), a[1] + (b[1] - a[1]) * f); } // over the water, towards the edge
      o.quaternion.copy(engine.camera.quaternion); o.rotateZ((i ? 0.1 : -0.2) + 0.05 * Math.sin(k * 13)); o.scale.set((i ? -1 : 1) * s, s * (0.95 + 0.05 * Math.sin(k * 15)), s);
    });
  }
  dispose(): void { (this.group.children[0] as THREE.Mesh).geometry.dispose(); this.m.dispose(); }
}
