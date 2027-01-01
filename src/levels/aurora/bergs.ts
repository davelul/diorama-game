/** Everything built of broken ice: pressure ridges with tilted slabs, the glacier's snout with its seracs, icicles. */
import * as THREE from 'three';
import { Batch, box, lathe, stone, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { Path } from '@/sim/path';
import { RIDGES, bayD, cleftD, glacierD, surface } from './land';
import { blockMaterial, mergeGeometry } from './ice';
import { Cutter, skirt } from './snowfield';

/** thin (0..1 = lets light through), extra snow, distance to an upright edge, distance to the top edge */
type Tag = [number, number, number?, number?];
function tagged(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, tag: (p: THREE.Vector3, i: number) => Tag): THREE.BufferGeometry { const o = new THREE.BufferGeometry(); o.setAttribute('position', (g.attributes.position as THREE.BufferAttribute).clone()); const nn = g.attributes.normal as THREE.BufferAttribute, n3 = new Float32Array(nn.count * 3); for (let i = 0; i < nn.count; i++) { n3[i * 3] = nn.getX(i); n3[i * 3 + 1] = nn.getY(i); n3[i * 3 + 2] = nn.getZ(i); } o.setAttribute('normal', new THREE.BufferAttribute(n3, 3)); o.setIndex(g.index!.clone()); if (m) o.applyMatrix4(m); const p = o.attributes.position, a = new Float32Array(p.count * 4), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = tag(v, i); a.set([t[0], t[1], t[2] ?? 9, t[3] ?? 9], i * 4); } o.setAttribute('aIce', new THREE.BufferAttribute(a, 4)); return o; }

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
  // the glacier's snout: seracs. Cloven columns, no two neighbours of a height, that narrow upward and lean out over the fjord; a slanting head with snow on it
  const TALL = [1.42, 0.62, 1.0, 0.46, 1.22, 0.78]; interface Col { x: number; z: number; h: number; dx: number; dz: number; sx: number; sz: number; taper: number; /** the way its crest runs, and how steep it is */ cx: number; cz: number; roof: number }
  const seeds: Col[] = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const x = 13.4 + i * 3.1 + (j & 1) * 1.55 + R.range(-0.7, 0.7), z = -26.1 + j * 1.8 + R.range(-0.5, 0.5), d = glacierD(x, z); if (d < 0.1) continue; const back = smooth(0, 8, d), gate = smooth(-3.2, -0.8, cleftD(x, z)), h = (2.3 + 3.3 * back) * TALL[(i * 2 + j * 5 + (j >> 1)) % 6] * R.range(0.9, 1.12) + 0.5, lean = lerp(0.10, 0.34, smooth(6.5, 0.4, d)) * R.range(0.7, 1.35) * (1 - 0.7 * gate); seeds.push({ x, z, h, dx: -lean * 0.55, dz: lean, sx: R.range(-0.42, 0.30), sz: R.range(-0.50, 0.05), taper: R.range(0.30, 0.56), cx: Math.cos(i * 2.3 + j), cz: Math.sin(i * 2.3 + j), roof: R.range(0.25, 0.95) * (0.5 + 0.5 * Math.min(1, h / 4)) }); }
  const flat = (g: THREE.BufferGeometry): THREE.BufferGeometry => { const q = g.toNonIndexed(); q.computeVertexNormals(); q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); g.dispose(); return q; };
  for (const s of seeds) {
    const c = Cutter.grid(s.x - 3.2, s.z - 3.2, s.x + 3.2, s.z + 3.2, 0.64).cut((x, z) => 3.15 - Math.hypot(x - s.x, z - s.z)).cut((x, z) => glacierD(x, z)).cut((x, z) => rim(x, z) - 0.05); if (!c.tri.length) continue; const gap = (0.03 + 0.10 * noise2(s.x, s.z)) * smooth(7, 2, glacierD(s.x, s.z)) + 0.005;
    const planes: ((x: number, z: number) => number)[] = []; for (const q of seeds) { const dx = q.x - s.x, dz = q.z - s.z, l = Math.hypot(dx, dz); if (q === s || l > 6.4) continue; const f = (x: number, z: number): number => l / 2 - gap - ((x - s.x) * dx + (z - s.z) * dz) / l; planes.push(f); c.cut(f); } c.pack(); if (c.tri.length < 6) continue;
    // how far a place on the outline is from the next corner: every cut but the one it lies on
    const all = [...planes, (x: number, z: number): number => rim(x, z) - 0.05], corner = (x: number, z: number): number => { let a = 9, b = 9; for (const f of all) { const v = Math.abs(f(x, z)); if (v < a) { b = a; a = v; } else if (v < b) b = v; } return b; };
    const base = surface(s.x, s.z), topY = (x: number, z: number): number => base + Math.max(0.9, s.h + 0.3 * s.roof + ((x - s.x) * s.sx + (z - s.z) * s.sz) - s.roof * Math.abs((x - s.x) * s.cz - (z - s.z) * s.cx + 0.25)), bend = (x: number, y: number, z: number): V3 => { const t = Math.max(0, y - base), k = 1 - s.taper * Math.min(1, t / s.h) ** 1.3; return [s.x + (x - s.x) * k + s.dx * t, y, s.z + (z - s.z) * k + s.dz * t]; };
    const n = c.x.length, T = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(bend(c.x[i], topY(c.x[i], c.z[i]), c.z[i]), i * 3); T.setAttribute('position', new THREE.BufferAttribute(pos, 3)); T.setIndex(c.tri);
    const side = skirt(c, c.rim(), topY, () => base - 0.5, { rows: 3 }), P = side.attributes.position, A = side.attributes.aTop, e1: number[] = [], e2: number[] = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); e1.push(corner(x, z)); e2.push(A.getX(i) - y); P.setXYZ(i, ...bend(x, y, z)); } side.deleteAttribute('aTop'); side.deleteAttribute('aExtra'); side.setAttribute('aE', new THREE.Float32BufferAttribute(e1.flatMap((v, i) => [v, e2[i]]), 2));
    // two tones of ice, old and blue or young and pale
    const pale = noise2(s.x * 1.7, s.z * 1.7 + 4) > 0.5 ? R.range(0.60, 0.78) : R.range(0.06, 0.20), F = flat(side), G = flat(T), fe = F.attributes.aE; out.push(tagged(F, null, (_, i) => [pale, 0, fe.getX(i), fe.getY(i)]), tagged(G, null, () => [pale, 1])); F.dispose(); G.dispose();
  }
  const mesh = new THREE.Mesh(mergeGeometry(out), blockMaterial()); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'broken-ice'; return mesh;
}
/** icicles hanging from points; one little model, many places */
export function icicles(b: Batch, pts: V3[], len: [number, number] = [0.08, 0.34]): void {
  const R = b.rng; const spots: { at: V3; rot: V3; scale: V3 }[] = []; for (const p of pts) for (let k = 0; k < 2; k++) { const l = lerp(len[0], len[1], R.next() ** 2); spots.push({ at: [p[0] + R.range(-0.12, 0.12), p[1], p[2] + R.range(-0.03, 0.03)], rot: [0, R.next() * 6, 0], scale: [0.6 + l, l, 0.6 + l] }); }
  b.instanced(spots, (q) => { q.add(lathe([[0, 0], [0.035, -0.02], [0.026, -0.4], [0.012, -0.8], [0, -1]], 6, { bevel: 0 }), 'ice', { color: '#d8f0fa', top: 'none' }); }, { ground: null, castShadow: false, ao: 0 });
}
