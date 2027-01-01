/** Two ravens, large and slow, that have gone round this wood since before there was a church in it. One of them remembers, the other one thinks. */
import * as THREE from 'three';
import { Batch, ball, extrude, lathe, tube, type Built, type V3 } from '@/kit';
import { GOLD } from '@/levels/clouds/craft';
import { Passer } from '../kit/isle';
import { HALF } from './land';

function raven(b: Batch, eye: string, ph: number): void {
  const INK = '#2a2c50', SHEEN = '#46589c', EDGE = '#6f8ad0';
  b.add(tube([[0, 0.05, -1.5], [0, 0.0, -0.6], [0, 0.0, 0.5], [0, 0.16, 1.25], [0, 0.30, 1.7]], (t) => 0.10 + 0.42 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.8), { around: 12, seg: 16 }), 'matte', { color: INK, jitter: 0 }); b.add(ball(0.33, 12, 0.92), 'matte', { at: [0, 0.36, 1.78], color: INK, jitter: 0 }); b.add(tube([[0, 0.38, 2.0], [0, 0.36, 2.35], [0, 0.18, 2.68]], (t) => 0.17 * (1 - 0.85 * t), { around: 8 }), 'matte', { color: '#4a4a60' }); b.add(lathe([[0.40, -0.05], [0.44, 0.02], [0.38, 0.09]], 16), 'brass.polished', { at: [0, 0.16, 1.2], rot: [Math.PI / 2 - 0.3, 0, 0], color: GOLD }); for (const s of [-1, 1]) b.add(ball(0.085, 8), ['glow.always', { emissive: 2.4 }], { at: [s * 0.24, 0.46, 1.92], color: eye });
  for (let i = 0; i < 5; i++) b.add(extrude([[-0.16, 0], [0.16, 0], [0.24, 1.0], [0, 1.28], [-0.24, 1.0]], 0.03, { bevel: 0 }), 'matte', { at: [(i - 2) * 0.10, 0.05 - Math.abs(i - 2) * 0.015, -1.15], rot: [-Math.PI / 2, 0, (i - 2) * -0.17], color: i % 2 ? SHEEN : INK, jitter: 0 });
  for (const s of [-1, 1]) b.node('wing' + s, [s * 0.34, 0.16, 0.35], 0, (n) => {
    n.add(extrude([[0, 0.42], [s * 1.1, 0.62], [s * 2.1, 0.44], [s * 2.7, 0.05], [s * 1.9, -0.45], [s * 0.9, -0.85], [0, -0.95]], 0.05, { bevel: 0.01 }), 'matte', { rot: [-Math.PI / 2 * -1, 0, 0], color: INK, jitter: 0 });
    for (let i = 0; i < 7; i++) { const f = i / 6, a = -0.25 + f * 1.75, L = 1.25 + 0.55 * Math.sin(f * 2.4), x = s * (1.1 + 1.5 * Math.min(1, f * 1.25)), z = -0.35 + 0.42 * f; n.add(extrude([[-0.13, 0], [0.13, 0], [0.17, L * 0.75], [0.0, L], [-0.14, L * 0.78]], 0.028, { bevel: 0 }), 'matte', { at: [x, -0.02 - i * 0.008, z] as V3, rot: [-Math.PI / 2, s * a * -1, 0], color: i % 2 ? SHEEN : INK, jitter: 0 }); }
    n.add(tube([[0, 0.03, 0.42], [s * 1.1, 0.05, 0.62], [s * 2.1, 0.03, 0.44], [s * 2.72, 0.0, 0.04]], 0.06, { around: 6 }), 'matte', { color: EDGE, jitter: 0 });
  }, (o, t) => { const k = Math.sin(t * 1.9 + ph), glide = 0.5 + 0.5 * Math.sin(t * 0.31 + ph * 2); o.rotation.z = s * (0.10 + (0.16 + 0.42 * glide) * k); o.rotation.y = s * 0.10 * Math.cos(t * 1.9 + ph) * glide; });
}
export class Ravens {
  readonly groups: THREE.Group[] = []; private built: Built[] = []; private way: Passer[] = [];
  constructor() { [['#8fe8ff', 0, 96, 0.02, -1.2], ['#ffd27a', 2.1, 96, 0.075, -3.0]].forEach(([eye, ph, every, from, y], i) => { const b = new Batch({ seed: 'raven' + i, ground: null, ao: 0 }); raven(b, eye as string, ph as number); const u = b.build(); u.group.scale.setScalar(1.55 - i * 0.12); u.group.name = 'raven'; this.built.push(u); this.groups.push(u.group); this.way.push(new Passer(u.group, { rx: HALF + 9 + i * 3.5, rz: HALF + 8 + i * 3.5, y: y as number, lift: 1.3, every: every as number, from: from as number, bank: 0.2 })); }); }
  update(dt: number, t: number, night: number): void { for (const u of this.built) u.update(dt, t, night); for (const w of this.way) w.update(t); }
  dispose(): void { for (const u of this.built) u.dispose(); }
}
