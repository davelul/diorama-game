/** Everything built of broken ice: pressure ridges with tilted slabs, the glacier's snout with its seracs, icicles. */
import * as THREE from 'three';
import { Batch, box, lathe, stone, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { Path } from '@/sim/path';
import { RIDGES, bayD, glacierD, surface } from './land';
import { blockMaterial, mergeGeometry } from './ice';
import { Cutter, skirt } from './snowfield';

/** thin (0..1 = lets light through), extra snow */
type Tag = [number, number];
function tagged(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, tag: (p: THREE.Vector3) => Tag): THREE.BufferGeometry { const o = new THREE.BufferGeometry(); o.setAttribute('position', (g.attributes.position as THREE.BufferAttribute).clone()); const nn = g.attributes.normal as THREE.BufferAttribute, n3 = new Float32Array(nn.count * 3); for (let i = 0; i < nn.count; i++) { n3[i * 3] = nn.getX(i); n3[i * 3 + 1] = nn.getY(i); n3[i * 3 + 2] = nn.getZ(i); } o.setAttribute('normal', new THREE.BufferAttribute(n3, 3)); o.setIndex(g.index!.clone()); if (m) o.applyMatrix4(m); const p = o.attributes.position, a = new Float32Array(p.count * 2), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = tag(v); a[i * 2] = t[0]; a[i * 2 + 1] = t[1]; } o.setAttribute('aIce', new THREE.BufferAttribute(a, 2)); return o; }

/** rim = distance to the edge of the island, positive inside */
export function brokenIce(rim: (x: number, z: number) => number): THREE.Mesh {
  const R = new Rng('ridge'), out: THREE.BufferGeometry[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  const slab = (x: number, z: number, y: number, w: number, h: number, d: number, rx: number, ry: number, rz: number): void => { if (rim(x, z) < 0.3) return; const g = box(w, h, d, { bevel: Math.min(0.06, h * 0.22), wobble: Math.min(w, d) * 0.10, rng: R, seg: 1 }).toBuffer(); Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); M.compose(P.set(x, y, z), Q, S); const t = clamp01(1.25 - h * 1.8); out.push(tagged(g, M, (v) => [t * smooth(-0.3, h, v.y - y + 0.2) * 0.8 + 0.12, 0])); g.dispose(); };
  for (const r of RIDGES) {
    const p = new Path(r.pts, 1), n = Math.round(p.length * 1.5); for (let i = 0; i < n; i++) { const s = ((i + R.next()) / n) * p.length, e = Math.min(1, s / 1.4, (p.length - s) / 1.4), q = R.range(-1, 1), c = p.at(s, q * r.w * 0.85), k = e * (1 - q * q * 0.6) * R.range(0.55, 1.15); const w = R.range(0.95, 1.95) * (0.5 + 0.5 * e), h = R.range(0.28, 0.52), d = R.range(0.8, 1.4) * (0.55 + 0.45 * e), yaw = Math.atan2(c.tx, c.tz) + R.range(-0.9, 0.9), up = R.chance(0.45) ? R.range(0.75, 1.35) : R.range(0.1, 0.6); slab(c.x, c.z, surface(c.x, c.z) + r.h * k * 0.40 - 0.08, w, h, d, (R.chance(0.5) ? 1 : -1) * up, yaw, R.range(-0.35, 0.35)); }
    for (let i = 0; i < n * 0.6; i++) { const s = R.range(0, p.length), c = p.at(s, R.range(-1.6, 1.6) * r.w), k = R.range(0.20, 0.38); if (bayD(c.x, c.z) > -0.2 || rim(c.x, c.z) < 0.3) continue; const g = stone(k * 1.3, k, k, { rng: R, round: 0.05, rough: 0.02, detail: 1, cuts: 4 }).toBuffer(); M.makeRotationY(R.next() * 6).setPosition(c.x, surface(c.x, c.z) + k * 0.25, c.z); out.push(tagged(g, M, () => [0.7, 0])); g.dispose(); }
  }
  // brash along the bay's edge
  for (let i = 0, k = 0; i < 900 && k < 26; i++) { const x = R.range(9, 30), z = R.range(12.5, 26), b = bayD(x, z); if (b > -0.1 || b < -0.75 || Math.abs(x) > 29.6 || z > 25.6) continue; k++; slab(x, z, surface(x, z) + 0.06, R.range(0.5, 1.0), R.range(0.14, 0.24), R.range(0.35, 0.7), R.range(-0.3, 0.3), R.range(0, 6), R.range(-0.3, 0.3)); }
  // the glacier's snout: columns that lean out over the fjord
  const seeds: { x: number; z: number; h: number; dx: number; dz: number; sx: number; sz: number }[] = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) { const x = 13.6 + i * 2.9 + (j & 1) * 1.45 + R.range(-0.5, 0.5), z = -26.0 + j * 1.65 + R.range(-0.45, 0.45), d = glacierD(x, z); if (d < 0.1) continue; const back = smooth(0, 9, d); const h = (2.0 + 3.9 * back) * (0.72 + 0.56 * noise2(x * 0.31, z * 0.4 + 3)) + (d < 3 ? R.range(-0.7, 1.1) : R.range(-0.3, 0.5)); const lean = smooth(3.4, 0.2, d) * R.range(0.05, 0.22); seeds.push({ x, z, h, dx: -lean * 0.5, dz: lean, sx: d < 3 ? R.range(-0.55, 0.55) : 0.06, sz: d < 3 ? R.range(-0.7, 0.1) : -0.1 }); }
  for (const s of seeds) {
    const c = Cutter.grid(s.x - 3.0, s.z - 3.0, s.x + 3.0, s.z + 3.0, 0.5).cut((x, z) => 2.95 - Math.hypot(x - s.x, z - s.z)).cut((x, z) => glacierD(x, z)).cut((x, z) => rim(x, z) - 0.05); if (!c.tri.length) continue; const gap = (0.05 + 0.14 * noise2(s.x, s.z)) * smooth(7, 2, glacierD(s.x, s.z)) + 0.005;
    for (const q of seeds) { const dx = q.x - s.x, dz = q.z - s.z, l = Math.hypot(dx, dz); if (q === s || l > 6.0) continue; c.cut((x, z) => l / 2 - gap - ((x - s.x) * dx + (z - s.z) * dz) / l); } c.pack(); if (c.tri.length < 6) continue;
    const base = surface(s.x, s.z), topY = (x: number, z: number): number => base + s.h + 0.20 * (noise2(x * 0.5, z * 0.5) - 0.5) + ((x - s.x) * s.sx + (z - s.z) * s.sz), n = c.x.length; const T = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = c.x[i]; pos[i * 3 + 1] = topY(c.x[i], c.z[i]); pos[i * 3 + 2] = c.z[i]; nr[i * 3 + 1] = 1; } T.setAttribute('position', new THREE.BufferAttribute(pos, 3)); T.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); T.setIndex(c.tri); T.computeVertexNormals();
    const side = skirt(c, c.rim(), topY, () => base - 0.5, { rows: 3, relief: (x, y, z) => 0.18 * (noise2(x * 0.9 + z * 0.7, y * 0.5) - 0.5) }); side.deleteAttribute('aTop'); side.deleteAttribute('aExtra'); side.computeVertexNormals();
    const pale = R.range(0.05, 0.5), shear = (): Tag => [pale, 0.1]; for (const g of [T, side]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) - base) / 3; p.setX(i, p.getX(i) + s.dx * t); p.setZ(i, p.getZ(i) + s.dz * t); } out.push(tagged(g, null, shear)); g.dispose(); }
  }
  const mesh = new THREE.Mesh(mergeGeometry(out), blockMaterial()); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'broken-ice'; return mesh;
}
/** icicles hanging from points; one little model, many places */
export function icicles(b: Batch, pts: V3[], len: [number, number] = [0.08, 0.34]): void {
  const R = b.rng; const spots: { at: V3; rot: V3; scale: V3 }[] = []; for (const p of pts) for (let k = 0; k < 2; k++) { const l = lerp(len[0], len[1], R.next() ** 2); spots.push({ at: [p[0] + R.range(-0.12, 0.12), p[1], p[2] + R.range(-0.03, 0.03)], rot: [0, R.next() * 6, 0], scale: [0.6 + l, l, 0.6 + l] }); }
  b.instanced(spots, (q) => { q.add(lathe([[0, 0], [0.035, -0.02], [0.026, -0.4], [0.012, -0.8], [0, -1]], 6, { bevel: 0 }), 'ice', { color: '#d8f0fa', top: 'none' }); }, { ground: null, castShadow: false, ao: 0 });
}
