/** The cutting mat: big calm squares, a few long cuts, paler where the work is done. */
import * as THREE from 'three';
import type { ArtContext } from '../types';
import { CROSSING, MAT, local } from './land';
import { CM, SERIF, canvas, lineMat, put, texture } from './print';

const GX = 20.3125, GZ = 14.0625; // the printed field, 65 × 45 cm
/** Rounded slab with metric coordinates on every vertex. */
function slab(hx: number, hz: number, r: number, h: number): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], UV: number[] = [], A: number[] = [], I: number[] = [], n = 8; const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number): void => { P.push(x, y, z); N.push(nx, ny, nz); UV.push(x / (2 * hx) + 0.5, 0.5 - z / (2 * hz)); A.push(x, z); };
  const out: [number, number, number, number][] = []; for (const [sx, sz, a0] of [[1, 1, 0], [1, -1, Math.PI / 2], [-1, -1, Math.PI], [-1, 1, Math.PI * 1.5]]) for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); out.push([sx * (hx - r) + Math.sin(a) * r, sz * (hz - r) + Math.cos(a) * r, Math.sin(a), Math.cos(a)]); }
  const b = 0.035, prof: [number, number, number, number][] = [[-b, h, 0, 1], [-b * 0.3, h - b * 0.3, 0.7, 0.7], [0, h - b, 1, 0], [0, 0, 1, 0]]; const R = prof.length, C = out.length; for (const [x, z, nx, nz] of out) for (const [o, y, a, c] of prof) push(x + nx * o, y, z + nz * o, nx * a, c, nz * a);
  for (let i = 0; i < C; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, c = ((i + 1) % C) * R + j; I.push(a, a + 1, c, c, a + 1, c + 1); } const c0 = P.length / 3; push(0, h, 0, 0, 1, 0); for (let i = 0; i < C; i++) I.push(c0, i * R, ((i + 1) % C) * R);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aPos', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); return g;
}

export function cuttingMat(ctx: ArtContext, group: THREE.Group): void {
  const rng = ctx.rng.fork('mat'), W = ctx.quality.name === 'high' || ctx.quality.name === 'ultra' ? 2560 : 1792, px = W / (MAT.hx * 2), H = Math.round(MAT.hz * 2 * px), [cv, c] = canvas(W, H, '#000000'); c.globalCompositeOperation = 'lighter'; const R = '#ff0000', X = (u: number): number => (u + MAT.hx) * px, Y = (v: number): number => (v + MAT.hz) * px; const cm = CM * px;
  // figures along all four sides, every ten centimetres
  const f = 0.8 * px, num = (s: string, x: number, y: number, turn = 0): void => { c.save(); c.translate(x, y); c.rotate(turn); put(c, s, 0, f * 0.35, { size: f, font: SERIF, weight: 760, align: 'center', color: R }); c.restore(); };
  for (let i = 10; i < 65; i += 10) { num(String(i), X(-GX + i * CM), Y(GZ + 0.95)); num(String(65 - i), X(-GX + i * CM), Y(-GZ - 0.95), Math.PI); } for (let j = 10; j < 45; j += 10) { num(String(j), X(-GX - 0.95), Y(GZ - j * CM)); num(String(45 - j), X(GX + 0.95), Y(GZ - j * CM)); }
  // one quarter circle and two slanted lines, for people who like to be sure
  c.strokeStyle = R; c.lineWidth = 0.09 * px; c.lineCap = 'round'; c.save(); c.beginPath(); c.rect(X(-GX), Y(-GZ), GX * 2 * px, GZ * 2 * px); c.clip(); c.globalAlpha = 0.62; for (const r of [10, 15]) { c.beginPath(); c.arc(X(GX), Y(GZ), r * cm, Math.PI, Math.PI * 1.5); c.stroke(); } for (const a of [30, 45, 60]) { const q = Math.PI + (a * Math.PI) / 180; c.beginPath(); c.moveTo(X(GX) + Math.cos(q) * 10 * cm, Y(GZ) + Math.sin(q) * 10 * cm); c.lineTo(X(GX) + Math.cos(q) * 15 * cm, Y(GZ) + Math.sin(q) * 15 * cm); c.stroke(); } c.restore();
  // the maker's plate
  put(c, 'SKJÆREMATTE', X(-13.6), Y(-10.4), { size: 1.5 * px, font: SERIF, weight: 780, color: R, track: 0.06 * px }); put(c, 'TÅLER ALT UNNTATT MUSA', X(-13.55), Y(-9.35), { size: 0.72 * px, font: SERIF, weight: 700, color: R, track: 0.05 * px });
  // knife work: a dozen long cuts with a taper at each end
  c.fillStyle = '#00ff00'; const cut = (x: number, y: number, a: number, l: number, w: number): void => { c.save(); c.translate(X(x), Y(y)); c.rotate(a); c.beginPath(); c.moveTo((-l / 2) * px, 0); c.quadraticCurveTo(0, -w * px, (l / 2) * px, 0); c.quadraticCurveTo(0, w * px, (-l / 2) * px, 0); c.fill(); c.restore(); };
  for (const [x, y, a, l] of [[-9.5, 6.0, 0.02, 7], [-8.7, 6.5, 0.05, 5], [1.5, -4.6, 0.8, 5], [2.3, -4.8, 0.84, 6.5], [13.5, 8.2, -0.06, 6], [-3.0, 11.2, 1.52, 4.4], [16.5, -9.5, 2.3, 5.5], [-15.5, -2.0, 1.6, 6], [6.0, 12.0, 0.03, 8], [18.6, 3.2, 1.5, 4], [-1.5, -11.0, 0.5, 4]] as const) cut(x, y, a, l, 0.05);
  // rubbed paler where hands have been: a few flat shapes with a drawn edge
  c.fillStyle = '#0000ff'; const rub = (x: number, y: number, r: number): void => { const ph = rng.next() * 6; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, k = r * (0.8 + 0.14 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 5 + ph * 2)), m = r * (0.8 + 0.14 * Math.sin((a - 0.22) * 3 + ph) + 0.08 * Math.sin((a - 0.22) * 5 + ph * 2)) * 1.02; if (i) c.quadraticCurveTo(X(x + Math.cos(a - 0.22) * m), Y(y + Math.sin(a - 0.22) * m * 0.8), X(x + Math.cos(a) * k), Y(y + Math.sin(a) * k * 0.8)); else c.moveTo(X(x + Math.cos(a) * k), Y(y + Math.sin(a) * k * 0.8)); } c.fill(); };
  { const [u, v] = local(MAT, CROSSING.x, CROSSING.z); rub(u, v, 6.4); } for (const [x, y, r] of [[-12, -6, 3.2], [-6, 12, 2.6], [12, 10, 3], [17, -9, 2.8]] as const) rub(x, y, r);
  const m = lineMat(texture(cv, { srgb: false, aniso: 16, full: true }), { base: '#2f8c78', inkA: '#d6f0c4', inkB: '#1c5a58', stain: '#4aa68c', kind: 'mat', rough: 0.8, ink: 0.5 }); const o = new THREE.Mesh(slab(MAT.hx, MAT.hz, 1.0, MAT.h), m); o.position.set(MAT.x, 0, MAT.z); o.rotation.y = MAT.rot; o.receiveShadow = true; o.castShadow = true; o.name = 'mat'; group.add(o);
}
