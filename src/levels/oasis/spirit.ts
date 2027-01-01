/**
 * The Sand Spirit: a face twelve units wide that rises out of the dunes behind the island, leans in over the rim, breathes in, and lets go. One relief, one draw call, made of nothing but sand:
 * the form is solved once (hooded brow, closed eyes that open, cheeks, a mouth that grows), the surface runs all the time, and toward the edge it is only grains.
 * It is there during the warning and the first breath of the storm; otherwise it is not drawn at all.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { clamp01, lerp, smooth } from '@/core/math';
import { hazeMat } from './haze';
import { ground } from './land';

const W = 7.4, H = 8.0, sm = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; }, bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; return q < 1 ? Math.sqrt(1 - q) : 0; }, hill = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
/** how far the relief stands out at (x, y); g = how far the mouth has opened */
function relief(x0: number, y: number, g: number): number {
  const x = Math.abs(x0); let z = 3.4 * bump(x, y, 0, 0.3, 6.5, 7.0);
  z += 0.85 * hill(x, y, 2.0, 2.95 - 0.06 * x, 2.2, 0.60) + 0.4 * hill(x, y, 3.4, 3.3, 1.2, 0.7);                                        // brows, drawn together
  z -= 0.90 * hill(x, y, 2.15, 1.30, 1.55, 0.95); z = sm(z, 2.45 * bump(x, y, 2.15, 1.20, 1.55, 1.05) + 0.72, 0.5);                         // the sockets, and the eyeballs in them
  z += 1.5 * hill(x, y, 0, lerp(0.2, 0.2, g), 0.42, 1.5) + 0.85 * hill(x, y, 0, -0.95, 0.62, 0.42) + 0.5 * hill(x, y, 0.55, -1.05, 0.3, 0.26);   // the nose
  z += 0.75 * hill(x, y, 3.1, -0.9 + 0.2 * g, 1.25, 1.0) - 0.45 * g * hill(x, y, 3.2, -2.4, 1.0, 1.3);                                      // cheeks, sucked in as it breathes
  const mw = lerp(1.75, 1.45, g), mh = lerp(0.10, 1.70, g), my = -2.75 - 0.55 * g, q = Math.hypot((x / (mw + 0.5)), (y - my) / (mh + 0.5)); z += 0.75 * Math.exp(-((q - 1) ** 2) / 0.07); const inn = Math.hypot(x / mw, (y - my) / mh); z -= (0.6 + 3.0 * g) * smooth(1.05, 0.55, inn);
  z -= 0.5 * hill(x, y, 0.95, -0.55, 0.28, 0.9) + 0.4 * hill(x, y, 0, 3.0, 0.45, 0.5);                                                          // the folds beside the nose, the furrow between the brows
  return (z + 0.5 * hill(x, y, 0, -5.3, 1.3, 0.8)) * 1.3;
}
export class Spirit {
  readonly mesh: THREE.Mesh; private u = { uRise: { value: 0 }, uOpen: { value: 0 }, uGone: { value: 0 }, uStare: { value: 0 } };
  constructor(fine: number) {
    const nx = Math.round(56 * fine), ny = Math.round(64 * fine), P: number[] = [], Q: number[] = [], A: number[] = [], I: number[] = [], e = 0.06; const nrm = (x: number, y: number, g: number): number[] => { const a = (relief(x + e, y, g) - relief(x - e, y, g)) / (2 * e), b = (relief(x, y + e, g) - relief(x, y - e, g)) / (2 * e), l = Math.hypot(a, b, 1); return [-a / l, -b / l, 1 / l]; };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-W, W, i / nx), y = lerp(-H, H, j / ny), z0 = relief(x, y, 0), z1 = relief(x, y, 1); P.push(x, y, z0); A.push(...nrm(x, y, 0)); Q.push(...nrm(x, y, 1), z1); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I);
    const o = new THREE.Mesh(g, hazeMat('spirit', this.u, { depthWrite: true })); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 19; o.name = 'sand spirit'; o.userData.noFit = true; this.mesh = o; o.visible = true; this.place(0);
  }
  /** it stands behind the back edge, a little to the right, upright, and looks at the middle of the market */
  private place(k: number): void { const o = this.mesh, x = 12.2, z = -32.0; o.position.set(x, lerp(-10.5, ground(13, -25) + 6.4, k), z + 5.2 * k); o.rotation.set(lerp(-0.25, 0.24, k), -0.14, 0); o.scale.setScalar(1.14); }
  /** warn: 0..1 through the warning (−1 otherwise); blow: seconds since the storm let go (−1 otherwise) */
  update(warn: number, blow: number): void {
    const u = this.u, o = this.mesh; if (warn < 0 && (blow < 0 || blow > 1.7)) { o.visible = false; return; } o.visible = true; const p = warn >= 0 ? warn : 1, b = blow >= 0 ? blow : 0;
    const rise = smooth(0.0, 0.42, p); u.uRise.value = rise; u.uOpen.value = smooth(0.46, 0.80, p) * (1 - 0.25 * smooth(0, 0.3, b)); u.uStare.value = smooth(0.36, 0.48, p); u.uGone.value = clamp01(b / 1.6) ** 1.5; this.place(rise); o.position.z += 7 * (b / 1.7) ** 2; o.position.x -= 1.2 * (b / 1.7) ** 2;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
