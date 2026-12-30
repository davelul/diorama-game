/** What lies about below the smithy: bridges made of whatever was at hand, the chain somebody dropped, tools set upright in the ash like headstones, basalt, and what stands on the desk round the slab: spent matches, ladles for the drip, a skyline cut out of black paper. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, extrude, lathe, ring, stone, tube, type V2, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { TAU, lerp, noise2, smooth } from '@/core/math';
import { basaltMaterial, columnGeometry } from '@/levels/forge/rock';
import { drift } from './smithy';
import { BRIDGES, COLUMNS, GRAVES, HALF, LINKS, VENTS, at3, deckY, height, meltD } from './land';

const IRON = '#5b6ea2', IRON_D = '#3f4a7c', STEEL = '#8fa2cc', RED = '#b8604c', WOOD = '#b98358', N = { top: 'none' } as const, ASH = { top: 'ash', topAmount: 0.7 } as const;
export function bridges(b: Batch): void {
  for (const o of BRIDGES) { const p = deckY(o, -o.len / 2), q = deckY(o, o.len / 2), L = o.len, W = o.w, R = new Rng('bridge' + o.x);
    if (o.kind === 'stone') { b.at([o.x, 0, o.z], o.yaw, () => { const n = 9, s = L / n; for (let i = 0; i < n; i++) { const u = (i + 0.5) * s - L / 2, y = deckY(o, u), t = Math.atan2(deckY(o, u + 0.2) - deckY(o, u - 0.2), 0.4); b.add(box(W, 0.5, s + 0.03, { bevel: 0.07, wobble: 0.03, rng: R }), 'stone', { at: [0, y - 0.25, u], rot: [-t, 0, 0], color: ['#7a83b0', '#6d76a6', '#8790ba'][i % 3], ...N }); for (const e of [1, -1]) b.add(box(0.36, 0.36, s * 0.94, { bevel: 0.07, wobble: 0.03, rng: R }), 'stone', { at: [e * (W / 2 - 0.12), y + 0.12, u], rot: [-t, 0, 0], color: i % 2 ? '#8f98c0' : '#7a83b0', ...ASH }); }
      for (const e of [1, -1]) for (const v of [1, -1]) b.add(stone(0.95, 0.9, 0.8, { rng: R, round: 0.2 }), 'stone', { at: [e * W / 2, deckY(o, v * L / 2) + 0.05, v * (L / 2 - 0.1)], color: '#8790ba', ...ASH }); }); continue; }
    b.at([o.x, (p + q) / 2, o.z], o.yaw, () => b.at([0, 0, 0], [-Math.atan2(q - p, L), 0, 0], () => {
      if (o.kind === 'file') { b.add(box(W, 0.32, L, { bevel: 0.07 }), 'iron', { at: [0, -0.16, 0], color: IRON, ...N }); for (let i = 0; i < 13; i++) { const z = lerp(-L / 2 + 0.5, L / 2 - 0.5, i / 12); b.add(box(W * 1.02, 0.05, 0.13), 'iron', { at: [0, 0.015, z], rot: 0.32, color: i % 2 ? STEEL : IRON_D, ...N }); } b.add(tube([[0, -0.1, L / 2 - 0.1], [0.1, 0.04, L / 2 + 1.2], [0.06, 0.1, L / 2 + 2.0]], (t) => 0.42 - 0.26 * t, { around: 8 }), 'iron', { color: IRON_D, ...N }); }
      else if (o.kind === 'saw') { const pts: V2[] = [[W / 2, -L / 2], [W / 2, L / 2], [-W / 2 + 0.3, L / 2]]; for (let i = 0; i < 9; i++) { const z = lerp(L / 2, -L / 2, (i + 0.5) / 9); pts.push([-W / 2 - 0.28, z + L / 18 - 0.08], [-W / 2 + 0.3, z - L / 18 + 0.02]); } b.add(extrude(pts, 0.16, { bevel: 0.03 }).rot(Math.PI / 2, 0, 0).scale(1, 1, 1), 'steel', { at: [0, -0.05, 0], color: '#8a8fae', ...N }); b.add(box(0.5, 0.36, L + 0.3, { bevel: 0.08 }), 'wood', { at: [W / 2 - 0.1, 0.04, 0], color: RED, ...ASH }); for (const z of [-2, 0, 2]) b.add(cyl(0.12, 0.12, 0.44, 8), 'brass', { at: [W / 2 - 0.1, -0.14, z], ...N }); }
      else { b.add(box(W * 0.8, 0.34, L - 0.4, { bevel: 0.09 }), 'iron', { at: [0, -0.17, 0], color: IRON, ...N }); b.add(box(W * 0.44, 0.06, L - 2.6, { bevel: 0.03 }), 'iron', { at: [0, 0.01, 0], color: IRON_D, ...N }); for (const e of [1, -1]) { b.add(cyl(W * 0.56, W * 0.56, 0.36, 18), 'iron', { at: [0, -0.35, e * (L / 2 - 0.5)], color: STEEL, ...N }); for (const v of [1, -1]) b.add(box(0.62, 0.4, 1.5, { bevel: 0.1 }), 'iron', { at: [v * W * 0.40, -0.16, e * (L / 2 + 0.7)], rot: v * e * 0.12, color: STEEL, ...N }); } }
    }));
  }
}
/** the chain runs in and out of the ash; every other link lies flat */
export function chain(b: Batch): void {
  const P = LINKS.map(([x, z]) => new THREE.Vector3(x, 0, z)), C = new THREE.CatmullRomCurve3([new THREE.Vector3(-13.6, 0, 36), ...P, new THREE.Vector3(20.4, 0, 28.6)]), n = 19, v = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; C.getPointAt(u, v); C.getTangentAt(u, t); const up = i % 2 === 0, bury = 0.5 + 0.5 * Math.sin(i * 1.05 + 0.8), yaw = Math.atan2(t.x, t.z), g = ring(0.92, 0.27, 20, 8).scale(1, 1, 1.42); b.add(g, i % 5 === 2 ? 'iron.rusty' : 'iron', { at: at3(v.x, v.z, up ? lerp(-0.35, 0.55, bury) : lerp(-0.28, 0.12, bury)), rot: up ? [0.16 * Math.sin(i * 2.1), yaw, Math.PI / 2 - 0.12] : [0.10 * Math.sin(i), yaw, 0.12 * Math.cos(i * 1.7)], color: i % 5 === 2 ? '#a0604e' : i % 3 ? IRON : '#6b7db0', ...ASH });
    if (up && bury > 0.3) drift(b, at3(v.x + 0.5, v.z + 0.2, -0.04), 1.5, 1.0, 0.32, yaw, i + 40); }
  // the hook it hung from
  b.at(at3(20.8, 27.6, 0.2), [0.2, 0.8, 0.3], () => { b.add(tube([[0, 0, -1.4], [0, 0.1, 0], [0.9, 0.2, 1.2], [2.1, 0.3, 0.9], [2.2, 0.4, -0.3]], (k) => 0.32 - 0.14 * k * k, { around: 9 }), 'iron', { color: IRON, ...ASH }); });
}
export function graves(b: Batch): void {
  GRAVES.forEach(([x, z, rot, kind], i) => { drift(b, at3(x, z, -0.05), 1.5, 1.2, 0.5, i, i + 60); b.at(at3(x, z), [0.06 * Math.sin(i * 3), rot, 0.09 * Math.cos(i * 2.3)], () => {
    if (kind === 0) { b.add(tube([[0, -0.3, 0], [0.04, 1.6, 0], [0, 3.2, 0]], 0.17, { around: 8 }), 'wood', { color: WOOD, ...N }); b.add(box(1.7, 0.75, 0.75, { bevel: 0.1 }), 'iron', { at: [0, 3.2, 0], color: IRON, ...ASH }); b.add(box(0.2, 0.86, 0.86, { bevel: 0.06 }), 'iron', { at: [0.8, 3.2, 0], color: STEEL, ...N }); }
    else if (kind === 1) { b.add(box(0.8, 3.4, 0.26, { bevel: 0.06, taper: 0.1 }), 'iron', { at: [0, 1.5, 0], color: IRON, ...N }); for (let k = 0; k < 7; k++) b.add(box(0.84, 0.07, 0.30), 'iron', { at: [0, 0.7 + k * 0.36, 0], rot: [0, 0, 0.35], color: IRON_D, ...N }); b.add(cyl(0.26, 0.20, 1.1, 10), 'wood', { at: [0, 3.2, 0], color: RED, ...N }); b.add(ring(0.24, 0.05, 12, 6), 'brass', { at: [0, 3.25, 0], ...N }); }
    else if (kind === 2) for (const s of [1, -1]) b.add(tube([[s * 0.5, -0.2, 0], [s * 0.18, 1.4, 0], [-s * 0.16, 1.9, 0], [-s * 0.55, 3.0, 0], [-s * 0.48, 3.9, 0]], (t) => 0.15 - 0.03 * t, { around: 7 }), 'iron', { at: [0, 0, s * 0.08], color: s > 0 ? IRON : '#6b7db0', ...N });
    else if (kind === 3) { b.add(box(0.56, 3.0, 0.26, { bevel: 0.07 }), 'iron', { at: [0, 1.4, 0], color: IRON, ...N }); b.add(cyl(0.72, 0.72, 0.32, 14).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 3.0, -0.16], color: STEEL, ...N }); for (const s of [1, -1]) b.add(box(0.44, 0.95, 0.32, { bevel: 0.07 }), 'iron', { at: [s * 0.5, 3.55, 0], rot: [0, 0, -s * 0.12], color: STEEL, ...ASH }); }
    else if (kind === 4) { const pts: V2[] = [], T = 18; for (let k = 0; k < T; k++) { const a = (k / T) * TAU, e = ((k + 0.72) / T) * TAU; pts.push([Math.cos(a) * 1.72, Math.sin(a) * 1.72], [Math.cos(e) * 2.05, Math.sin(e) * 2.05]); } b.add(extrude(pts, 0.14, { bevel: 0.03 }), 'steel', { at: [0, 0.95, 0], color: STEEL, ...N }); b.add(cyl(0.42, 0.42, 0.24, 14).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 0.95, -0.12], color: IRON_D, ...N }); }
    else { b.add(box(0.5, 2.0, 0.4, { bevel: 0.08 }), 'iron', { at: [0, 0.8, 0], color: STEEL, ...N }); b.add(cyl(0.3, 0.34, 1.2, 10), 'wood', { at: [0, 1.75, 0], color: WOOD, ...N }); b.add(cyl(0.42, 0.36, 0.3, 10), 'iron', { at: [0, 2.9, 0], color: IRON_D, ...ASH }); }
  }); });
  // one small violet lamp each, by those that are missed
  for (const i of [0, 1, 3, 6]) { const [x, z] = GRAVES[i]; b.add(cyl(0.17, 0.14, 0.36, 8), 'glow', { at: at3(x + 1.0, z + 0.9, 0), color: '#c79aff', ...N }); b.add(cyl(0.2, 0.05, 0.14, 8), 'iron', { at: at3(x + 1.0, z + 0.9, 0.36), color: IRON_D, ...N }); }
  b.light(at3(-46.5, 32, 2.2), { color: '#b98cff', intensity: 15, radius: 10, night: 1, flicker: 0.02, priority: 1.4 });
}
/** the iron collars of the vents */
export function vents(b: Batch): void { b.instanced(VENTS.map(([x, z], i) => ({ at: [x, height(x, z) , z] as V3, rot: [0, i * 1.3, 0] as V3, scale: [1, 1, 1] as V3 })), (q) => { q.add(ring(0.92, 0.17, 22, 7), 'iron', { at: [0, 0.10 + 0.30, 0], color: '#6b7db0', ...N }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; q.add(cyl(0.11, 0.11, 0.16, 6), 'brass', { at: [Math.sin(a) * 0.92, 0.48, Math.cos(a) * 0.92], color: '#c99a4e', ...N }); } }, { ground: null }); }

/** Basalt: bundles on one honeycomb, and low broken steps along the melt. */
export function basalt(): { mesh: THREE.InstancedMesh; dispose(): void } {
  const R = 0.56, dx = R * Math.sqrt(3), dz = R * 1.5, ms: THREE.Matrix4[] = [], q = new THREE.Quaternion(), r = new Rng('cinders-basalt'), put = (x: number, z: number, top: number): void => { q.setFromEuler(new THREE.Euler(r.range(-0.015, 0.015), 0, r.range(-0.015, 0.015))); const len = top - height(x, z) + 1.4; ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, top, z), q, new THREE.Vector3(R * 0.985, len, R * 0.985))); };
  const m = Math.ceil(HALF / dz); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const x = (i + (j & 1) * 0.5) * dx, z = j * dz; if (Math.abs(x) > HALF - 0.7 || Math.abs(z) > HALF - 0.7) continue; let up = -9; for (const [cx, cz, rr, h] of COLUMNS) { const d = Math.hypot(x - cx, z - cz) / rr; if (d < 1) up = Math.max(up, h * (0.30 + 0.70 * (1 - d * d)) * (0.72 + 0.42 * noise2(x * 0.9 + cx, z * 0.9)) ); else if (d < 1.3 && r.next() < 0.45) up = Math.max(up, 0.10 + 0.16 * r.next()); }
    const e = meltD(x, z); if (e < -0.35 && e > -1.25 && noise2(x * 0.16 + 9, z * 0.16) > 0.54 && !BRIDGES.some((b) => Math.hypot(b.x - x, b.z - z) < 4.6)) up = Math.max(up, 0.06 + 0.26 * r.next()); if (up > -1) put(x, z, height(x, z) + up); }
  const g = columnGeometry(), mat = basaltMaterial(), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((k, i) => mesh.setMatrixAt(i, k)); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'columns'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}

/** on the desk: matches somebody struck and dropped, two ladles under the drip */
export function desk(b: Batch, y0: number, reach: number): void {
  const e = HALF + reach, match = (x: number, z: number, yaw: number, L: number, burnt: number, lit = false): void => { b.at([x, y0 + 0.42, z], yaw, () => { b.add(box(L * (1 - burnt), 0.72, 0.72, { bevel: 0.08 }), 'wood', { at: [-L * burnt / 2, 0, 0], color: '#d9b487', ...N }); b.add(tube([[L * (0.5 - burnt), 0, 0], [L * (0.5 - burnt * 0.5), 0.16, 0.1], [L * 0.5, 0.05, 0.42]], (t) => 0.36 - 0.10 * t, { around: 7 }), 'coal', { color: '#3a3552', ...N }); b.add(ball(0.62, 9, 1.15), 'coal', { at: [L * 0.5, 0.12, 0.42], color: lit ? '#6a3a44' : '#332f4a', ...N }); }); };
  match(-12, e + 5.4, 0.22, 21, 0.34); match(9, e + 8.6, -0.14, 24, 0.22); match(-e - 6, 20, 1.35, 22, 0.4); match(-e - 9, -8, 1.75, 20, 0.25); match(e + 6, 24, 1.8, 23, 0.3); match(e + 9.6, -22, 1.4, 21, 0.45);
  for (const [x, z] of [[-35, e + 2.1], [33.4, e + 2.1]] as const) b.at([x, y0, z], 0, () => { b.add(lathe([[0, 0.3], [1.6, 0.35], [2.1, 1.0], [2.25, 2.0], [2.42, 2.05], [2.42, 2.35], [2.05, 2.35], [1.95, 1.7], [0, 1.65]], 20), 'iron', { color: IRON_D, ...N }); b.add(cyl(1.96, 1.96, 0.1, 18), 'glow.always', { at: [0, 1.75, 0], color: '#ff9436', ...N }); b.add(tube([[2.2, 1.8, 0.4], [5, 3.0, 1.2], [8.4, 3.4, 1.9]], 0.2, { around: 7 }), 'iron', { color: IRON_D, ...N }); b.light([0, 3.2, 0.6], { color: '#ff7c30', intensity: 12, radius: 8, night: 0, flicker: 0.05, priority: 0.8 }); });
}
/** the works beyond the hill, cut out of black paper: chimneys, a wheel, a few windows still lit */
export function skyline(b: Batch, y0: number, reach: number): void {
  const e = HALF + reach, R = new Rng('works'); const card = (z: number, x0: number, L: number, H: number, col: string, lit: string, seed: number): void => { const pts: V2[] = [[-L / 2, 0]]; let x = -L / 2, k = 0; const wins: V2[] = []; while (x < L / 2 - 1) { const t = (x + L / 2) / L, env = smooth(0, 0.12, t) * smooth(1, 0.88, t), kind = (k * 7 + seed) % 5, w = kind === 1 ? R.range(1.8, 2.6) : R.range(5, 9), h = H * env * (kind === 1 ? R.range(0.85, 1) : R.range(0.32, 0.55)) + 1.5, q = Math.min(L / 2, x + w);
      if (kind === 1) pts.push([x + 0.25, h * 0.94], [x - 0.1, h * 0.94], [x - 0.1, h], [q + 0.1, h], [q + 0.1, h * 0.94], [q - 0.25, h * 0.94]); else if (kind === 3) { const n = 3; for (let i = 0; i < n; i++) { const a = lerp(x, q, i / n), c = lerp(x, q, (i + 1) / n); pts.push([a, h * 0.8], [a + 0.1, h * 1.12], [c, h * 0.8]); } } else pts.push([x, h], [(x + q) / 2, h * 1.18], [q, h]); if (kind !== 1 && env > 0.5) for (let i = 0; i < 3; i++) if (R.next() < 0.55) wins.push([lerp(x, q, (i + 0.5) / 3), h * 0.5]); x = q; k++; }
    pts.push([L / 2, 0]); b.at([x0, y0, z], 0, () => { b.add(extrude(pts.reverse(), 0.2), 'paper', { color: col, ...N, jitter: 0 }); for (const [wx, wy] of wins) b.add(box(0.9, 1.3, 0.06), 'glow', { at: [wx, wy, 0.14], color: lit, ...N }); }); };
  card(-e - 10, -6, 132, 26, '#5c5288', '#ffb070', 1); card(-e - 6, 12, 108, 18, '#453f72', '#ff9a50', 3); card(-e - 2.4, -16, 82, 11, '#332f5a', '#ffb45c', 4);
}
