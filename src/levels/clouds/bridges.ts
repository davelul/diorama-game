/** Ten bridges. Everything that hangs is one mesh with one shader: it swings in the wind and gives under the feet of whoever crosses. */
import * as THREE from 'three';
import { patchMaterial, depthMaterialFor } from '@/render/patch';
import { Batch, ball, beam, box, kitSolid, lantern, lathe, plank, rope, sheet, tube, type Built, type V3 } from './kit';
import { uberPatch } from '@/kit/materials/uber';
import { BEND } from '@/kit/grass';
import { clamp01, lerp } from '@/core/math';
import { TWELVE } from './craft';
import { DECKS, deckY, ground, plots, shore, type Deck } from './land';

const yawOf = (k: Deck): number => Math.atan2(-k.uz, k.ux);
/** deck frame → world: u along, v to the side, h above the planks */
const at = (k: Deck, u: number, v: number, h: number): V3 => { const t = clamp01(u / (2 * k.half) + 0.5); return [k.x + k.ux * u + k.uz * v, deckY(k, t) + h, k.z + k.uz * u - k.ux * v]; };
/** a board across the deck, tipped with the slope */
const lay = (k: Deck, p: V3, slope: number, skew: number): THREE.Matrix4 => { const c = Math.cos(skew), s = Math.sin(skew), ux = k.ux * c + k.uz * s, uz = k.uz * c - k.ux * s, cs = Math.cos(slope), sn = Math.sin(slope); const Z = new THREE.Vector3(ux * cs, sn, uz * cs), X = new THREE.Vector3(uz, 0, -ux), Y = new THREE.Vector3().crossVectors(Z, X); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(...p); };
const WOODS = ['#dcae7c', '#cf9f6c', '#e4bb8b', '#c69462', '#d8ab7a'];

function hanging(b: Batch, k: Deck, i: number): void {
  const road = k.bridge!.kind === 'road', R = b.rng, L = k.half * 2, W = k.w + (road ? 0.18 : 0.1), pw = road ? 0.50 : 0.42, n = Math.round((L + 0.5) / (pw + 0.05)), rr = road ? 0.07 : 0.055;
  // planks: none quite the same
  for (let j = 0; j < n; j++) { const u = -k.half - 0.25 + ((j + 0.5) / n) * (L + 0.5), a = at(k, u - 0.1, 0, 0), c = at(k, u + 0.1, 0, 0), sl = Math.atan2(c[1] - a[1], 0.2), p = at(k, u, R.range(-0.05, 0.05), -0.04 + R.range(-0.012, 0.012)), w = pw * R.range(0.92, 1.04);
    b.add(plank(W * R.range(0.965, 1.03), w, 0.10, { rng: R }), 'wood', { m: lay(k, p, sl + R.range(-0.02, 0.02), R.range(-0.025, 0.025)), color: WOODS[(j * 7 + i * 3) % 5], jitter: 0.04, wear: 0 }); }
  // cables under, rails over, hangers between
  const line = (v: number, h: number, dip: number, r: number, over: number, col?: string): void => { const pts: V3[] = [], m = 16; for (let q = 0; q <= m; q++) { const t = q / m, u = lerp(-k.half - over, k.half + over, t); pts.push(at(k, u, v, h - dip * 4 * t * (1 - t))); } b.add(tube(pts, r, { around: 6, rope: true, caps: false }), 'rope', { color: col }); };
  const rail = road ? 1.02 : 0.98, e = k.half + 0.42;
  for (const s of [-1, 1]) { const v = s * (W / 2 - 0.02), vt = s * (W / 2 + 0.13); line(v - s * 0.12, -0.12, 0, rr * 1.35, 0.42, '#9c8058'); line(vt, rail, 0.14, rr, 0.42); if (road) line(vt - s * 0.03, rail * 0.55, 0.09, rr * 0.7, 0.42, '#b89a6c');
    const m = Math.round(L / (road ? 1.15 : 0.9)); for (let q = 0; q <= m; q++) { const t = q / m, u = lerp(-k.half, k.half, t) , dip = 0.14 * 4 * t * (1 - t), top = at(k, u, vt, rail - dip), foot = at(k, u, v, -0.09); b.add(tube([top, foot], rr * 0.6, { around: 5, rope: true, caps: false, smooth: false }), 'rope', { color: '#bfa274' }); b.add(ball(rr * 1.5, 6), 'rope', { at: top, color: '#a98a5a' }); } }
  void e; if (!road) for (const s of [-1, 1]) { const vt = s * (W / 2 + 0.13), m = Math.round(L / 0.42); for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, u = lerp(-k.half, k.half, t), dip = 0.14 * 4 * t * (1 - t), p = at(k, u, vt + s * 0.03, rail - dip - 0.03), w = 0.27, h = 0.30; b.at(p, yawOf(k), () => b.add(sheet(1, 1, (x, y): V3 => [(x - 0.5) * w, -y * h, 0], { thick: 0.012 }), 'silk', { color: TWELVE[(q + i * 5 + (s > 0 ? 6 : 0)) % 12], jitter: 0 })); } }
}
/** gate posts, stays, pegs: the part that stands still */
function anchors(b: Batch, k: Deck, i: number): void {
  const road = k.bridge!.kind === 'road', W = k.w + (road ? 0.18 : 0.1), hp = road ? 1.35 : 1.2, r = road ? 0.115 : 0.085; for (const e of [-1, 1]) {
    const tops: V3[] = []; for (const s of [-1, 1]) { const p = at(k, e * (k.half + 0.42), s * (W / 2 + 0.13), 0), y0 = ground(p[0], p[2]) - 0.5, y1 = p[1] + hp; b.add(lathe([[r * 1.15, 0], [r * 1.1, 0.5], [r, 0.62], [r * 0.95, y1 - y0 - 0.12], [r * 1.12, y1 - y0 - 0.06], [r * 1.12, y1 - y0]], 9), 'wood.dark', { at: [p[0], y0, p[2]], color: '#9c6242' }); b.add(lathe([[0, 0], [r * 1.3, 0], [r * 1.35, 0.05], [r * 0.7, 0.12], [r * 0.35, 0.17], [r * 0.5, 0.23], [0, 0.31]], 12), 'brass.polished', { at: [p[0], y1, p[2]] }); for (const h of [road ? 1.02 : 0.98, -0.02]) b.add(lathe([[r * 1.25, -0.05], [r * 1.42, 0], [r * 1.25, 0.05]], 9, { bevel: 0 }), 'rope', { at: [p[0], p[1] + h, p[2]], color: '#b79663' }); tops.push([p[0], y1 - 0.12, p[2]]);
      // the peg stands in turf, never on a building site
      const far = road ? 1.75 : 1.4, pegs = [[far, 0.42], [far * 0.75, 0.9], [far * 0.5, 1.2], [far * 0.45, 0.42], [0.35, 1.1], [0.15, 0.6]].map(([u, v]) => at(k, e * (k.half + u), s * (W / 2 + v), 0)), g = pegs.find((q) => plots.every((o) => o.kind === 'path' || Math.hypot(o.x - q[0], o.z - q[2]) > 1.62) && shore(q[0], q[2]) < -0.15) ?? pegs[5], gy = ground(g[0], g[2]); b.add(rope([p[0], y1 - 0.2, p[2]], [g[0], gy + 0.08, g[2]], 0.03, 0.03), 'rope'); b.add(beam([g[0], gy - 0.2, g[2]], [g[0] + k.ux * e * 0.1, gy + 0.2, g[2] + k.uz * e * 0.1], 0.07), 'wood.dark'); }
    void tops; const A = at(k, e * (k.half + 0.3), 0, 0); b.add(box(0.34, 0.16, W + 0.1, { bevel: 0.03, rng: b.rng, wobble: 0.01 }), 'wood.dark', { at: [A[0], A[1] - 0.1, A[2]], rot: yawOf(k), color: '#a06a48' });
    if (road || e > 0) { const s = e, p = at(k, e * (k.half + 0.42), s * (W / 2 + 0.13), hp - 0.02); b.at(p, yawOf(k) + (s > 0 ? Math.PI : 0), () => { b.add(tube([[0, -0.1, 0], [0, 0.0, 0.2], [0, 0.02, 0.36]], 0.018, { around: 5 }), 'brass'); lantern(b, { at: [0, 0.0, 0.36], kind: 'hang', swing: true, light: road && (i + (e > 0 ? 1 : 0)) % 2 === 0 ? 1.15 : 0 }); }); }
  }
}
export interface Bridges { group: THREE.Group; still(b: Batch): void; dispose(): void }
/** posts go into the level's big batch, the hanging part gets its own mesh */
export function buildBridges(): Bridges {
  const b = new Batch({ seed: 'bridges', ground: null, ao: 0.7 }); DECKS.forEach((k, i) => { if (k.bridge) hanging(b, k, i); }); const built: Built = b.build(), mesh = built.group.children[0] as THREE.Mesh, g = mesh.geometry;
  // where each vertex hangs: along 0..1, sideways, above the planks, which bridge
  const P = g.getAttribute('position'), n = P.count, A = new Float32Array(n * 4), dir = new Float32Array(n * 2), H = DECKS.filter((k) => k.bridge); for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let bd = 1e9; H.forEach((k, j) => { const dx = x - k.x, dz = z - k.z, u = dx * k.ux + dz * k.uz, v = dx * k.uz - dz * k.ux, d = Math.max(0, Math.abs(u) - k.half - 0.3) + Math.max(0, Math.abs(v) - k.w / 2); if (d < bd) { bd = d; const t = clamp01(u / (2 * k.half) + 0.5); A[i * 4] = t; A[i * 4 + 1] = v; A[i * 4 + 2] = Math.max(0, y - deckY(k, t)); A[i * 4 + 3] = j * 1.7 + (k.bridge!.kind === 'rope' ? 100 : 0); dir[i * 2] = k.uz; dir[i * 2 + 1] = -k.ux; } }); }
  g.setAttribute('aHang', new THREE.BufferAttribute(A, 4)); g.setAttribute('aSide', new THREE.BufferAttribute(dir, 2));
  const z = (): { value: THREE.Vector4 } => ({ value: new THREE.Vector4() }), mat = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), uberPatch({}, { uKitPlain: z(), uKitTint: z(), uKitPlainTop: z() }), {
    key: 'cloudbridge', uniforms: { uBend: BEND }, vertexPars: 'attribute vec4 aHang; attribute vec2 aSide; uniform vec4 uBend[8];',
    vertexPos: /* glsl */`float loose = step(50.0, aHang.w), ph = aHang.w*2.3, e = 4.0*aHang.x*(1.0 - aHang.x), ws = 0.35 + uWind.z + uWind.w*(0.5 + 0.5*sin(uTime*0.37 + ph));
      float swing = sin(uTime*1.15 + ph)*0.6 + sin(uTime*1.93 + ph*1.7 + aHang.x*3.0)*0.4; float up = sin(uTime*1.6 + ph + aHang.x*4.0)*0.012*e*ws;
      float roll = swing*mix(0.010, 0.020, loose)*ws; transformed.xz += aSide*e*(swing*mix(0.018, 0.035, loose)*ws + aHang.z*(roll*2.2 + 0.018*sin(uTime*2.7 + aHang.x*9.0 + ph)*ws)); transformed.y += up - aHang.y*roll*e*0.6;
      for (int i = 0; i < 8; i++) { vec4 w = uBend[i]; if (w.w <= 0.0) continue; vec2 d = position.xz - w.xz; float k = exp(-dot(d, d)/mix(1.1, 0.8, loose))*step(abs(position.y - w.y), 2.0)*min(1.0, e*2.5); transformed.y -= k*mix(0.035, 0.06, loose)*(1.0 - 0.6*clamp(aHang.z, 0.0, 1.0)); }` });
  mat.name = 'cloudbridge'; mat.userData.sways = true; const src = kitSolid(); (mat as unknown as { defaultAttributeValues: object }).defaultAttributeValues = (src as unknown as { defaultAttributeValues: object }).defaultAttributeValues; mat.onBeforeRender = src.onBeforeRender;
  mesh.material = mat; const dm = depthMaterialFor(mat); (dm as unknown as { defaultAttributeValues: object }).defaultAttributeValues = (mat as unknown as { defaultAttributeValues: object }).defaultAttributeValues; mesh.customDepthMaterial = dm; mesh.name = 'bridges';
  return { group: built.group, still(q) { DECKS.forEach((k, i) => { if (k.bridge) anchors(q, k, i); }); }, dispose() { built.dispose(); mat.dispose(); dm.dispose(); } };
}
