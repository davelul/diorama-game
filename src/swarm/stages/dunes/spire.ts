/**
 * The tower that runs upward. Of the minaret that stood here only the lower half is stone. The rest is sand, climbing round and round to where the tower used to end, and it carries the missing stones with it: one day it will be finished.
 * The stream is one mesh with strands that are drawn (and move) in the shader; the stones that ride on it are two nodes of the batch.
 */
import * as THREE from 'three';
import { rest } from '../kit/isle';
import { Batch, ball, box, cyl, lathe, type V2 } from '@/kit';
import { U } from '@/render/shared';
import { patchMaterial } from '@/render/patch';
import { noise2, smooth } from '@/core/math';
import { rune } from '../kit/runes';
import { GLASS, height } from './land';

const T = 6.2832, PALE = '#ecd3aa', WARM = '#dfc09c', DEEP = '#c9a084', BLUE = '#3a6ea8', GOLD = '#e8b352';
const Y = (): number => height(GLASS.x, GLASS.z + 2.4);
export const SPIRE_TOP = 12.4;
/** radius of the stream at height y */
const R = (y: number): number => 0.62 + 2.75 * Math.exp(-y * 0.72) + 0.50 * smooth(3.5, 7.5, y) * smooth(12.5, 9.5, y) + 0.9 * smooth(10.4, 12.2, y);
export function spire(b: Batch): void {
  const R0 = b.rng; b.at([GLASS.x, Y() - 0.25, GLASS.z], [0.02, 0.3, -0.03], () => {
    // the stump: courses with a bite taken out of them, a belt of blue tiles, the door the sand comes in by
    for (let k = 0; k < 6; k++) { const r = 2.35 - 0.09 * k, n = 12, y = 0.1 + k * 0.78; for (let i = 0; i < n; i++) { const a = ((i + (k % 2) * 0.5) / n) * T, gone = k > 1 && Math.cos(a - 0.5) > 1.25 - 0.26 * k; if (gone || (k < 3 && Math.abs(Math.sin(a / 2)) < 0.24)) continue; b.add(box(((T * r) / n) * 0.985, 0.76, 0.62, { bevel: 0.06, wobble: 0.02, rng: R0 }), k === 3 ? 'terracotta.glazed' : 'sandstone', { at: [Math.sin(a) * r, y + 0.38, Math.cos(a) * r], rot: [0, a, R0.range(-0.015, 0.015)], color: k === 3 ? (i % 2 ? BLUE : '#58a6b4') : k % 2 ? PALE : WARM, jitter: 0.05 }); } }
    b.add(lathe([[0, 0], [3.0, 0], [3.0, 0.28], [2.7, 0.42], [0, 0.42]], 26, { bevel: 0.05 }), 'sandstone', { at: [0, -0.18, 0], color: DEEP });
    for (const s of [-1, 1]) b.at([s * 1.02, 0.2, 2.42], [0, s * 0.35, 0], () => { b.add(box(0.5, 2.5, 0.6, { bevel: 0.06 }), 'sandstone', { at: [0, 1.25, 0], color: DEEP }); b.at([0, 1.5, 0.31], 0, () => rune(b, s > 0 ? 4 : 2, 0.62, { color: '#ffe08a', w: 0.16, deep: 0.05 })); }); b.add(box(2.9, 0.5, 0.7, { bevel: 0.07 }), 'sandstone', { at: [0, 2.9, 2.45], rot: [0, 0, 0.03], color: PALE });
    // stones that are on their way up
    const block = (q: Batch, a: number, r: number, y: number, w: number, c: string, glaze = false): void => { q.add(box(w, 0.62, 0.52, { bevel: 0.06, wobble: 0.03, rng: R0 }), glaze ? 'terracotta.glazed' : 'sandstone', { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [R0.range(-0.25, 0.25), a + R0.range(-0.3, 0.3), R0.range(-0.25, 0.25)], color: c }); };
    b.node('rising1', [0, 0, 0], 0, (q) => { for (let i = 0; i < 9; i++) block(q, i * 2.4, 2.05 - 0.05 * i, 4.2 + i * 0.46, 0.95 - 0.03 * i, i % 3 === 1 ? BLUE : i % 2 ? PALE : WARM, i % 3 === 1); }, (o, t) => { o.rotation.y = -t * 0.16; o.position.y = rest(o).y + 0.16 * Math.sin(t * 0.7); });
    // the head of the tower, whole, waiting for the rest
    b.node('rising2', [0, 0, 0], 0, (q) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * T; if (i % 5 === 3) continue; q.add(box(1.02, 0.66, 0.5, { bevel: 0.06 }), 'sandstone', { at: [Math.sin(a) * 1.62, 8.9, Math.cos(a) * 1.62], rot: [0, a, 0], color: i % 2 ? PALE : WARM }); } for (let i = 0; i < 5; i++) { const a = (i / 5) * T + 0.3; q.add(cyl(0.16, 0.13, 1.3, 8), 'sandstone', { at: [Math.sin(a) * 1.35, 9.25, Math.cos(a) * 1.35], color: PALE }); }
      q.add(lathe([[1.2, 0], [1.72, 0], [1.72, 0.20], [1.5, 0.34], [1.2, 0.34]], 20, { bevel: 0.04 }), 'sandstone', { at: [0, 10.5, 0], color: DEEP }); const dome: V2[] = [[1.42, 0], [1.62, 0.42], [1.46, 0.98], [0.92, 1.5], [0.36, 1.86], [0.12, 2.3], [0, 2.34]]; q.add(lathe(dome, 20, { crease: 60 }), 'terracotta.glazed', { at: [0, 10.84, 0], color: '#3f86b4' }); q.add(ball(0.20, 10), 'gold', { at: [0, 13.25, 0], color: GOLD }); q.add(lathe([[0, 0], [0.09, 0.1], [0, 0.8]], 8), 'gold', { at: [0, 13.4, 0], color: GOLD }); }, (o, t) => { o.rotation.y = -t * 0.07; o.position.y = rest(o).y + 0.22 * Math.sin(t * 0.5 + 1) - 0.1; o.rotation.z = 0.03 * Math.sin(t * 0.33); });
    b.light([0, 5.2, 3.0], { color: '#ffdf9a', intensity: 22, radius: 13, night: 1, flicker: 0.03, priority: 1.6 });
  });
}
/** the stream itself */
export class Rising {
  readonly mesh: THREE.Mesh;
  constructor(low: boolean) {
    const nu = low ? 18 : 30, nv = low ? 26 : 46, H = SPIRE_TOP, P: number[] = [], I: number[] = [], A: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const y = (j / nv) * H, a = (i / nu) * T, lump = 1 + 0.16 * Math.sin(a * 3 - y * 1.1) + 0.10 * (noise2(Math.sin(a) * 1.4 + 3, y * 0.5 + Math.cos(a)) - 0.5), r = R(y) * lump; P.push(Math.sin(a) * r, y, Math.cos(a) * r); A.push(i / nu, j / nv); if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), { key: 'dunes-rising', uniforms: { tNoise2: U.tNoise }, vertexPars: 'attribute vec2 aQ; varying vec2 vQ2;',
      vertexPos: /* glsl */`vQ2 = aQ; { float y = position.y, w = .5*sin(y*.9 - uTime*1.5) + .5*sin(y*.53 - uTime*.9 + 2.); float k = smoothstep(2., 8., y); transformed.xz += vec2(sin(y*.5 - uTime*.6), cos(y*.43 - uTime*.5))*.22*k; transformed.xz *= 1. + .07*w*k; }`,
      fragPars: 'uniform sampler2D tNoise2; varying vec2 vQ2; float rEdge;',
      fragColor: /* glsl */`{ float y = vQ2.y*${H.toFixed(1)}, a = vQ2.x; vec2 q = vec2(a*3. - y*.17, y*.085 - uTime*.16); float n = texture2D(tNoise2, q*vec2(1., 1.)).r, f = texture2D(tNoise2, q*vec2(3., 1.6) + .3).g, w = fwidth(n) + .012, d = n*.72 + f*.28;
        // strands that climb: shade, body, light, and a bright grain here and there
        vec3 c = mix(vec3(.62, .36, .24), vec3(.90, .62, .36), smoothstep(.40 - w, .40 + w, d)); c = mix(c, vec3(1.0, .82, .52), smoothstep(.55 - w, .55 + w, d)); c = mix(c, vec3(1.15, 1.02, .74), smoothstep(.66 - w, .66 + w, d)*.85);
        float hole = smoothstep(.40, 1., vQ2.y)*.50 + smoothstep(.93, 1., vQ2.y)*.5; if (d < hole*.92 - .02) discard; rEdge = smoothstep(.06, .0, d - hole*.92 + .02)*step(.01, hole); diffuseColor.rgb = mix(c, vec3(1.2, 1.05, .72), rEdge*.6)*mix(vec3(1.), vec3(.50, .58, .86), uNight*.75); }`,
      fragEmissive: 'totalEmissiveRadiance += diffuseColor.rgb*vec3(1., .72, .36)*uNight*(.16 + .30*vQ2.y);' });
    m.name = 'dunes-rising'; m.userData.ink = 0.25; m.userData.noWet = true; this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'rising sand'; this.mesh.position.set(GLASS.x, Y() - 0.1, GLASS.z); this.mesh.rotation.set(0.02, 0.3, -0.03); this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.userData.noContact = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
