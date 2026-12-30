/** The cut front edge: what a paviour never sees. Two lit rooms, a drain that works, and four hundred years of things people dropped. */
import { anchor, ball, bottle, box, cyl, lathe, pot, ring, stone, tube, wheel, type Batch, type V3 } from '@/kit';
import { HZ } from './plan';
import { DRIPS } from './town';
import type { Panes, SceneName } from './rooms';

function vault(b: Batch, P: Panes, x: number, y: number, w: number, h: number, scene: SceneName, tint: string): void {
  const r = w / 2, n = Math.round(r * 3.14 / 0.2), leg = h - r; b.at([x, y, HZ + 0.02], 0, () => {
    P.add(b, { w, h, arch: true, scene, tint, lit: 1.0, curtain: null, dark: true }, 0.02); for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI; b.add(box(0.24, (Math.PI * (r + 0.12)) / n - 0.012, 0.2, { bevel: 0.02 }), 'brick', { at: [Math.cos(a) * (r + 0.1), leg + Math.sin(a) * (r + 0.1), 0.04], rot: [0, 0, a], color: '#9a5442', jitter: 0.16 }); }
    for (const s of [-1, 1]) for (let k = 0; k < Math.round(leg / 0.13); k++) b.add(box(0.24, 0.118, 0.2, { bevel: 0.016 }), 'brick', { at: [s * (r + 0.1), 0.065 + k * 0.13, 0.04], color: '#9a5442', jitter: 0.16 }); b.add(box(w + 0.56, 0.1, 0.26, { bevel: 0.025 }), 'granite', { at: [0, -0.05, 0.05], color: '#8b8580' });
  });
}
export function under(b: Batch, P: Panes): void {
  const R = b.rng, z = HZ + 0.02; vault(b, P, 9.4, -2.5, 2.1, 1.55, 'rat', '#ffbe70'); vault(b, P, -20.4, -2.75, 1.7, 1.3, 'mole', '#ffcf8c');
  // water main with a valve wheel and a joint that has always wept
  const pipe = (p: V3[], r: number, c: string): void => { b.add(tube(p, r, { around: 12, seg: 40, smooth: false }), 'iron', { color: c }); }; pipe([[-5.6, -0.95, z], [4.6, -0.95, z], [5.1, -0.95, z]], 0.15, '#3d4a48'); pipe([[5.0, -0.95, z], [5.0, -2.9, z]], 0.13, '#3d4a48'); for (const x of [-3.2, -0.4, 2.4]) b.add(cyl(0.2, 0.2, 0.14, 14).rot(0, 0, Math.PI / 2), 'iron', { at: [x, -0.95, z], color: '#4a5856' }); b.add(ball(0.21, 12), 'iron', { at: [5.0, -0.95, z], color: '#4a5856' }); b.add(ring(0.2, 0.026, 20, 6).rot(Math.PI / 2, 0, 0), 'enamel', { at: [1.0, -0.95, z + 0.32], color: '#b3241c' }); for (const a of [0, 1.05, 2.1]) b.add(box(0.38, 0.026, 0.026, { bevel: 0.006 }), 'enamel', { at: [1.0, -0.95, z + 0.32], rot: [0, 0, a], color: '#b3241c' }); b.add(cyl(0.035, 0.035, 0.24, 8).rot(Math.PI / 2, 0, 0), 'iron', { at: [1.0, -0.95, z + 0.1] }); DRIPS.push({ x: -0.4, y: -1.12, z: z + 0.16, ground: -3.3 });
  pipe([[13.0, -0.5, z], [21.8, -0.5, z], [22.3, -0.5, z]], 0.07, '#7a5a34'); pipe([[-29, -0.62, z], [-14.2, -0.62, z]], 0.08, '#5a4a3a');
  // dropped, buried, forgotten
  b.at([15.4, -1.75, HZ - 0.02], [0.1, 0.3, 0.75], () => pot(b, { kind: 'urn', h: 0.75 })); b.at([18.1, -2.35, HZ + 0.0], [0, 0, -0.5], () => anchor(b, { h: 1.25, chain: false })); b.at([-25.2, -1.8, HZ + 0.0], [0, 0, 0.35], () => wheel(b, { r: 0.55, spokes: 8 })); b.at([-15.6, -1.35, HZ + 0.03], [0, 0, 1.2], () => bottle(b, { h: 0.42, color: '#3f7a5a' })); b.at([21.9, -1.6, HZ + 0.03], [0, 0, -1.9], () => bottle(b, { h: 0.36, color: '#7a5a2a' })); b.at([25.4, -2.1, HZ - 0.05], [Math.PI / 2, 0.2, 0], () => { b.add(lathe([[0.62, 0], [0.6, 0.04], [0.2, 0.12], [0.16, 0.2], [0, 0.22]], 26), 'wood.old', { color: '#7a5f44' }); b.add(lathe([[0.17, 0.1], [0.15, 0.2], [0, 0.27]], 16), 'iron.rusty'); b.add(ring(0.61, 0.025, 28, 5), 'iron.rusty', { at: [0, 0.03, 0] }); });
  // a duck, for the archaeologists
  b.at([-17.6, -2.05, HZ + 0.06], [0, 1.2, 0.3], () => { b.add(ball(0.17, 12, 0.75).warp((p) => { p[2] *= 1.3; }).smooth(), 'lacquer', { color: '#e8b82a' }); b.add(ball(0.1, 10), 'lacquer', { at: [0, 0.18, 0.13], color: '#e8b82a' }); b.add(cyl(0.05, 0.02, 0.08, 8).rot(Math.PI / 2, 0, 0), 'lacquer', { at: [0, 0.165, 0.22], color: '#d8622a' }); });
  for (let k = 0; k < 46; k++) { const x = R.range(-28.5, 28.5); if ((x > -13.4 && x < -5.8) || Math.abs(x - 9.4) < 1.7 || Math.abs(x + 20.4) < 1.5) continue; const s = R.range(0.12, 0.34); b.add(stone(s, s * 0.7, s * 0.6, { rng: R }), R.chance(0.3) ? 'brick' : 'granite', { at: [x, R.range(-3.0, -1.0), HZ - 0.02], color: R.pick(['#8a857e', '#766f68', '#94614c']) }); }
}
