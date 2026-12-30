/** Books: an open atlas one can walk on, with the whole journey drawn in it, and closed ones with cloth covers and big titles. */
import * as THREE from 'three';
import { Batch, box, extrude, sheet, type V2, type V3 } from '@/kit';
import type { Rng } from '@/core/rng';
import { Path } from '@/sim/path';
import type { ArtContext } from '../types';
import { ATLAS, NOTE, SLIM, STACK, STACK_LOW, height, local, pageY, paths, type Slab } from './land';
import { clothPrint, coverStrip } from './rules';
import { SERIF, canvas, lineMat, paperMat, put, texture, type Ctx } from './print';

/** Edges of paper: aPos = (along the edge, leaf number). Hundreds of leaves, no two quite flush. */
export class Leaves {
  private P: number[] = []; private N: number[] = []; private A: number[] = []; private I: number[] = [];
  /** grid of points with leaf coordinates */
  grid(nu: number, nv: number, f: (u: number, v: number) => { p: V3; n: V3; a: [number, number] }): void { const o = this.P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); this.P.push(...q.p); this.N.push(...q.n); this.A.push(...q.a); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; const e = (k: number): THREE.Vector3 => new THREE.Vector3(this.P[k * 3], this.P[k * 3 + 1], this.P[k * 3 + 2]); const n = e(a + 1).sub(e(a)).cross(e(b).sub(e(a))), nn = new THREE.Vector3(this.N[a * 3], this.N[a * 3 + 1], this.N[a * 3 + 2]); if (n.dot(nn) > 0) this.I.push(a, a + 1, b + 1, a, b + 1, b); else this.I.push(a, b + 1, a + 1, a, b, b + 1); } }
  mesh(): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aPos', new THREE.Float32BufferAttribute(this.A, 2)); g.setIndex(this.I);
    const m = lineMat(texture(canvas(4, 4, '#000')[0], { srgb: false }), { base: '#f3e4bf', inkA: '#000000', inkB: '#000000', stain: '#b98a5c', kind: 'leaves', rough: 0.88 });
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.name = 'leaves'; return o;
  }
}

// ------------------------------------------------------------------ the map: twelve places on two pages
const INK = '#3b4070', PAPER = '#fbf0d2', SEA = '#8ed4d2', FOAM = '#d3f2e6', LAND = '#d8e29a', HILL = '#a9cf86', SAND = '#f3dda0';
type Pen = Ctx; const TAU = Math.PI * 2;
/** closed curve through points */
function blob(c: Pen, p: V2[]): void { const n = p.length; c.beginPath(); for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], m: V2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) c.moveTo(m[0], m[1]); else c.quadraticCurveTo(a[0], a[1], m[0], m[1]); } c.closePath(); }
const poly = (c: Pen, p: V2[], fill?: string, line = 0.06): void => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.stroke(); } };
const disc = (c: Pen, x: number, y: number, r: number, fill: string, line = 0.06): void => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.stroke(); } };
/** the drawings stand on y = 0 and are about two units high */
const SIGHTS: Record<string, (c: Pen) => void> = {
  cove(c) { poly(c, [[-0.9, 0.1], [-0.5, -0.25], [0.6, -0.3], [1.0, 0.1]], '#8f9bb8'); poly(c, [[-0.3, -0.25], [-0.2, -1.6], [0.2, -1.6], [0.3, -0.25]], '#ffffff'); poly(c, [[-0.27, -0.6], [-0.24, -0.95], [0.24, -0.95], [0.27, -0.6]], '#e2503c', 0); poly(c, [[-0.22, -1.25], [-0.2, -1.5], [0.2, -1.5], [0.22, -1.25]], '#e2503c', 0); poly(c, [[-0.26, -1.6], [0.26, -1.6], [0.18, -1.95], [-0.18, -1.95]], '#ffd65a'); poly(c, [[-0.3, -1.95], [0, -2.3], [0.3, -1.95]], '#e2503c'); poly(c, [[0.5, -0.28], [0.5, -0.7], [0.75, -0.95], [1.0, -0.7], [1.0, 0.0]], '#e2503c'); },
  mill(c) { poly(c, [[-0.45, 0], [-0.3, -1.2], [0.3, -1.2], [0.45, 0]], '#fff6de'); poly(c, [[-0.38, -1.2], [0, -1.65], [0.38, -1.2]], '#c9643c'); c.save(); c.translate(0, -1.2); c.rotate(0.35); for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); poly(c, [[-0.03, 0], [-0.03, -1.05], [0.25, -1.05], [0.25, -0.3], [0.03, -0.3], [0.03, 0]], '#ffffff', 0.045); } c.restore(); },
  stave(c) { for (const [w, y0, y1] of [[0.85, 0, -0.75], [0.6, -0.75, -1.3], [0.34, -1.3, -1.8]] as const) { poly(c, [[-w * 0.72, y0], [-w * 0.72, y1 + 0.35], [w * 0.72, y1 + 0.35], [w * 0.72, y0]], '#8a5a3c', 0.05); poly(c, [[-w, y1 + 0.42], [-w * 0.45, y1], [w * 0.45, y1], [w, y1 + 0.42]], '#5c4a58'); } poly(c, [[-0.14, -1.8], [0, -2.6], [0.14, -1.8]], '#5c4a58'); for (const x of [-1.25, 1.2]) poly(c, [[x - 0.32, 0.1], [x, -1.0], [x + 0.32, 0.1]], '#4f9a6a'); },
  aurora(c) { c.save(); c.globalAlpha = 0.9; for (const [k, col] of [[0, '#5fe0b4'], [1, '#8a9cf0']] as const) { c.strokeStyle = col; c.lineWidth = 0.24; c.beginPath(); c.moveTo(-1.5, -1.9 - k * 0.32); c.bezierCurveTo(-0.6, -2.7 - k * 0.3, 0.3, -1.3 - k * 0.3, 1.5, -2.1 - k * 0.3); c.stroke(); } c.restore(); c.strokeStyle = INK; poly(c, [[-1.4, 0.1], [-0.6, -1.25], [-0.15, -0.6], [0.45, -1.5], [1.4, 0.1]], '#7f9cd8'); poly(c, [[-0.6, -1.25], [-0.85, -0.82], [-0.62, -0.92], [-0.42, -0.78], [-0.35, -0.9]], '#ffffff', 0.04); poly(c, [[0.45, -1.5], [0.15, -1.03], [0.42, -1.1], [0.62, -0.95], [0.8, -0.93]], '#ffffff', 0.04); },
  garden(c) { disc(c, 0.55, -1.75, 0.42, '#fff1b8'); poly(c, [[-0.75, 0], [-0.68, -1.15], [-0.5, -1.15], [-0.5, 0]], '#e2503c'); poly(c, [[0.5, 0], [0.5, -1.15], [0.68, -1.15], [0.75, 0]], '#e2503c'); poly(c, [[-0.8, -0.82], [0.8, -0.82], [0.8, -0.98], [-0.8, -0.98]], '#e2503c'); poly(c, [[-1.1, -1.42], [-0.9, -1.12], [0.9, -1.12], [1.1, -1.42]], '#e2503c'); },
  temple(c) { for (const [w, y] of [[1.15, 0], [0.88, -0.36], [0.6, -0.72]] as const) poly(c, [[-w, y], [-w + 0.1, y - 0.36], [w - 0.1, y - 0.36], [w, y]], '#c9c08c'); poly(c, [[-0.36, -1.08], [-0.36, -1.6], [0.36, -1.6], [0.36, -1.08]], '#c9c08c'); poly(c, [[-0.55, -1.6], [0, -1.95], [0.55, -1.6]], '#5fae7a'); poly(c, [[-0.12, -1.08], [-0.12, -1.42], [0.12, -1.42], [0.12, -1.08]], INK, 0); },
  oasis(c) { c.beginPath(); c.ellipse(0, 0, 1.15, 0.3, 0, 0, TAU); c.fillStyle = '#5fc4d8'; c.fill(); c.lineWidth = 0.06; c.stroke(); for (const [x, h, k] of [[-0.45, 1.5, -0.25], [0.35, 1.1, 0.3]] as const) { c.strokeStyle = '#a9713e'; c.lineWidth = 0.15; c.beginPath(); c.moveTo(x, -0.1); c.quadraticCurveTo(x, -h * 0.6, x + k, -h); c.stroke(); c.strokeStyle = INK; for (let i = 0; i < 6; i++) { const a = -Math.PI + (i / 5) * Math.PI; c.beginPath(); c.ellipse(x + k + Math.cos(a) * 0.35, -h + Math.sin(a) * 0.22 + 0.08, 0.4, 0.12, a, 0, TAU); c.fillStyle = '#4fa85c'; c.fill(); c.lineWidth = 0.035; c.stroke(); } } },
  raincity(c) { for (const [x, w, h, col] of [[-1.0, 0.55, 1.2, '#7f8cc0'], [-0.45, 0.6, 2.0, '#6673b0'], [0.15, 0.5, 1.5, '#8a97cc'], [0.65, 0.6, 2.25, '#6673b0']] as const) { poly(c, [[x, 0], [x, -h], [x + w, -h], [x + w, 0]], col); c.fillStyle = '#ffd970'; for (let y = 0.3; y < h - 0.2; y += 0.42) for (const e of [0.25, 0.65]) c.fillRect(x + w * e - 0.06, -y - 0.12, 0.13, 0.2); } },
  forge(c) { poly(c, [[-1.3, 0], [-0.35, -1.5], [0.35, -1.5], [1.3, 0]], '#7a5a72'); poly(c, [[-0.35, -1.5], [-0.12, -1.2], [-0.2, -0.6], [0.0, -0.9], [0.12, -0.35], [0.22, -1.1], [0.35, -1.5]], '#ff8a3c', 0.045); for (const [x, y, r] of [[0.0, -1.85, 0.26], [0.35, -2.15, 0.32], [-0.05, -2.4, 0.24]] as const) disc(c, x, y, r, '#efe6ee', 0.045); },
  aquarium(c) { c.beginPath(); c.moveTo(-1.2, -0.7); c.bezierCurveTo(-0.7, -1.5, 0.6, -1.4, 0.85, -0.75); c.lineTo(1.35, -1.15); c.lineTo(1.3, -0.25); c.lineTo(0.85, -0.6); c.bezierCurveTo(0.5, 0.05, -0.8, 0.1, -1.2, -0.7); c.closePath(); c.fillStyle = '#ff9a6a'; c.fill(); c.lineWidth = 0.07; c.stroke(); disc(c, -0.75, -0.8, 0.13, '#ffffff', 0.05); disc(c, -0.77, -0.8, 0.05, INK, 0); c.fillStyle = '#ffffff'; c.fillRect(-0.2, -1.22, 0.16, 1.04); for (const [x, y, r] of [[-1.4, -1.3, 0.12], [-1.25, -1.65, 0.17], [-1.5, -1.95, 0.1]] as const) disc(c, x, y, r, '#e8fbff', 0.04); },
  clouds(c) { c.beginPath(); c.moveTo(-1.3, 0); c.arc(-0.85, -0.3, 0.42, Math.PI * 0.75, Math.PI * 1.6); c.arc(-0.1, -0.6, 0.55, Math.PI * 1.1, Math.PI * 1.85); c.arc(0.75, -0.35, 0.42, Math.PI * 1.35, Math.PI * 0.25); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 0.06; c.stroke(); disc(c, 0.0, -1.75, 0.5, '#ff7a5c'); poly(c, [[-0.42, -1.45], [-0.14, -1.0], [0.14, -1.0], [0.42, -1.45]], undefined, 0.04); poly(c, [[-0.16, -1.0], [0.16, -1.0], [0.13, -0.78], [-0.13, -0.78]], '#c98a4a', 0.045); },
};
const NAMES: [string, string, number, number, number][] = [ // which, what it is called, where
  ['cove', 'Kystfyret', -6.75, 5.1, 1.0], ['mill', 'Kornmølla', -3.9, 5.9, 0.95], ['clouds', 'Skyøyene', -6.4, -0.55, 0.8], ['stave', 'Stavkirken', -1.75, -1.0, 0.72],
  ['aurora', 'Nordlyset', 2.4, -4.55, 0.95], ['raincity', 'Regnbyen', 6.5, -4.3, 0.85], ['garden', 'Månehagen', 2.3, -0.75, 0.85], ['forge', 'Smia', 7.0, -0.75, 0.75], ['oasis', 'Oasen', 1.9, 6.3, 0.95], ['temple', 'Tempelet', 4.6, 6.4, 0.85], ['aquarium', 'Akvariet', 7.0, 6.55, 0.72],
];
function atlasMap(px: number, rng: Rng): HTMLCanvasElement {
  const W = 16.4, D = 15.4, [cv, c] = canvas(Math.round(W * px), Math.round(D * px), PAPER); c.scale(px, px); c.translate(W / 2, D / 2); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK;
  for (const s of [-1, 1]) { // each page: a frame, the sea, a coast
    const x0 = s < 0 ? -7.75 : 0.55, w = 7.2; c.save(); c.beginPath(); c.rect(x0, -7.15, w, 14.3); c.fillStyle = SEA; c.fill(); c.clip();
    c.strokeStyle = FOAM; c.lineWidth = 0.07; for (let i = 0; i < 16; i++) { const x = x0 + rng.next() * w, y = -7 + ((i + rng.next()) / 16) * 14; c.beginPath(); c.moveTo(x - 0.5, y); c.quadraticCurveTo(x - 0.25, y - 0.22, x, y); c.quadraticCurveTo(x + 0.25, y + 0.22, x + 0.5, y); c.stroke(); }
    const L: V2[][] = s < 0 ? [[[-9, -8], [-1.2, -8], [0.4, -5.2], [-0.2, -2.8], [0.6, 0], [0.4, 3.0], [-0.9, 4.2], [-1.6, 6.4], [-3.6, 7.0], [-5.4, 6.3], [-5.2, 4.4], [-6.9, 3.4], [-8.4, 1.8]], [[-7.7, 5.0], [-6.8, 4.6], [-5.9, 5.0], [-6.0, 5.6], [-6.9, 5.9], [-7.7, 5.6]]] : [[[-0.6, -4.6], [0.8, -6.6], [3.2, -6.9], [5.0, -6.1], [6.8, -6.9], [9, -6.2], [9, 1.2], [7.6, 3.6], [5.6, 4.4], [6.2, 5.6], [5.4, 7.0], [3.4, 6.8], [1.6, 7.4], [-0.6, 6.4]]];
    for (const p of L) { blob(c, p); c.strokeStyle = FOAM; c.lineWidth = 0.75; c.stroke(); } for (const p of L) { blob(c, p); c.fillStyle = LAND; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.07; c.stroke(); } c.strokeStyle = INK;
    if (s > 0) { c.save(); blob(c, L[0]); c.clip(); c.fillStyle = SAND; blob(c, [[0.4, 4.6], [3.4, 4.4], [4.0, 6.0], [3.0, 8.0], [-1, 8.0], [-0.6, 5.0]]); c.fill(); c.restore(); }
    // hills and woods between the places
    const hill = (x: number, y: number, r: number): void => { c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fillStyle = HILL; c.fill(); c.lineWidth = 0.055; c.stroke(); }, fir = (x: number, y: number): void => poly(c, [[x - 0.2, y], [x, y - 0.62], [x + 0.2, y]], '#5aa66c', 0.045);
    for (const [x, y, r] of (s < 0 ? [[-7.0, 2.2, 0.7], [-6.2, 2.45, 0.5], [-3.0, 4.2, 0.55]] : [[4.4, -5.6, 0.55], [5.0, -5.35, 0.42], [4.6, -1.0, 0.6], [5.3, -0.8, 0.42], [6.9, 1.6, 0.6]]) as V3[]) hill(x, y, r); for (const [x, y] of (s < 0 ? [[-3.5, -0.9], [-3.1, -0.65], [-3.75, -0.45], [-5.0, 3.6], [-4.6, 3.8], [-1.1, 5.0], [-0.8, 4.4]] : [[1.1, -2.6], [1.5, -2.35], [0.95, -2.1], [6.1, 3.5], [6.5, 3.25], [1.2, -5.5]]) as V2[]) fir(x, y);
    c.restore(); c.strokeStyle = INK; c.lineWidth = 0.09; c.strokeRect(x0, -7.15, w, 14.3); c.lineWidth = 0.035; c.strokeRect(x0 - 0.16, -7.31, w + 0.32, 14.62);
  }
  for (const [id, name, x, y, k] of NAMES) { c.save(); c.translate(x, y); c.save(); c.scale(k, k); c.strokeStyle = INK; SIGHTS[id](c); c.restore(); c.strokeStyle = PAPER; c.lineWidth = 0.16; c.font = `italic 700 0.56px ${SERIF}`; c.textAlign = 'center'; c.fillStyle = INK; if (id !== 'cove' && id !== 'clouds') c.strokeStyle = LAND; else c.strokeStyle = SEA; if (id === 'oasis') c.strokeStyle = SAND; const Y = id === 'cove' ? 1.28 : 0.62; c.strokeText(name, 0, Y); c.fillText(name, 0, Y); c.restore(); }
  // the road, wide and pale, with a dotted red line on each side: somebody has marked the way to the lamp
  const p = new Path(paths[2].pts, 3), lane = (off: number, s0: number, s1: number): void => { c.beginPath(); let go = false; for (let s = s0; s < s1; s += 0.3) { const q = p.at(s), [u, v] = local(ATLAS, q.x, q.z), [u1, v1] = local(ATLAS, q.x + q.tx, q.z + q.tz), x = u - (v1 - v) * off, y = v + (u1 - u) * off; if (go) c.lineTo(x, y); else { c.moveTo(x, y); go = true; } } };
  c.lineCap = 'butt'; lane(0, 2.4, 30); c.strokeStyle = '#f9ecc6'; c.lineWidth = 3.3; c.stroke(); c.lineCap = 'round'; c.strokeStyle = '#e2503c'; c.lineWidth = 0.13; c.setLineDash([0.42, 0.42]); for (const o of [-1.42, 1.42]) { lane(o, 3.2, 30); c.stroke(); } c.setLineDash([]);
  // which way? the compass knows only one direction
  c.save(); c.translate(4.35, -3.05); c.scale(0.8, 0.8); c.strokeStyle = INK; disc(c, 0, 0, 0.95, PAPER); for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); poly(c, [[0, 0], [0.26, -0.26], [0, k === 0 ? -1.5 : -0.8], [-0.26, -0.26]], k === 0 ? '#e2503c' : '#8f9bd0', 0.05); } c.restore();
  return cv;
}

export function atlas(ctx: ArtContext, group: THREE.Group, b: Batch, leaves: Leaves): void {
  const rng = ctx.rng.fork('atlas'), px = ctx.quality.name === 'low' ? 84 : ctx.quality.name === 'medium' ? 120 : 160; const E = 8.2, D = ATLAS.hz, g0 = new THREE.Group(); g0.position.set(ATLAS.x, 0, ATLAS.z); g0.rotation.y = ATLAS.rot; group.add(g0);
  const buckle = (u: number, v: number): number => 0.035 * Math.sin(v * 0.9 + u * 0.35) * Math.min(1, Math.abs(u) / 3) + 0.03 * Math.sin(u * 1.3 + 2) * Math.abs(v / D) ** 2;
  // printed spread
  const nu = 72, nv = 14, P: number[] = [], UV: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = (i / nu) * 2 - 1, u = E * Math.sign(t) * Math.abs(t) ** 1.15, v = (j / nv) * 2 * D - D; P.push(u, pageY(u) + buckle(u, v), v); UV.push(u / (2 * E) + 0.5, 0.5 - v / (2 * D)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = a + nu + 1; I.push(a, q, a + 1, a + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, paperMat(texture(atlasMap(px, rng), { aniso: 16 }))); m.castShadow = m.receiveShadow = true; m.name = 'atlas-pages'; g0.add(m);
  // fanned fore-edges, head and tail
  const f = new THREE.Vector3(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ATLAS.rot); const W = (u: number, y: number, v: number): V3 => { f.set(u, y, v).applyQuaternion(q); return [f.x + ATLAS.x, f.y, f.z + ATLAS.z]; }, Nn = (x: number, y: number, z: number): V3 => { f.set(x, y, z).normalize().applyQuaternion(q); return [f.x, f.y, f.z]; };
  for (const s of [-1, 1]) {
    leaves.grid(14, 10, (a, v) => { const u = s * (E + (ATLAS.hx - E) * a), z = (v * 2 - 1) * (D - 0.02 - 0.05 * a), dy = (pageY(u + 0.05) - pageY(u - 0.05)) / 0.1; return { p: W(u, pageY(u) + buckle(u, z) * (1 - a), z), n: Nn(-dy, 1, 0), a: [z, a * 150] }; });
    for (const e of [-1, 1]) leaves.grid(30, 3, (a, t) => { const u = s * ATLAS.hx * a, top = pageY(u) + buckle(u, e * D) * (a < 0.75 ? 1 : 0); return { p: W(u, 0.2 + (top - 0.2) * t, e * (D - 0.02)), n: Nn(0, 0, e), a: [u, t * 170] }; });
  }
  // boards, spine, ribbon
  b.at([ATLAS.x, 0, ATLAS.z], ATLAS.rot, () => { for (const s of [-1, 1]) b.add(box(10.9, 0.18, 2 * D + 0.7, { bevel: 0.05, grain: 'z' }), 'linen', { at: [s * 5.85, 0.09, 0], color: '#2f5f96' }); b.add(box(1.1, 0.1, 2 * D + 0.6), 'linen', { at: [0, 0.05, 0], color: '#28507e' });
    b.add(sheet(3, 22, (u, v) => { const z = 6.4 + v * 5.2, y = z < D ? pageY(0.06) + 0.05 + 0.10 * v : Math.max(0.03, pageY(0.06) + 0.1 - (z - D) * 1.6 - (z > D ? 0.1 : 0)); return [(u - 0.5) * 0.42 + 0.25 * Math.sin(z * 1.1), y, z]; }, { thick: 0.015 }), 'silk', { color: '#e2503c' }); });
}

// ------------------------------------------------------------------ closed books
interface Volume { s: Slab; y0: number; cover: string; cloth: 'linen' | 'leather'; spine: 1 | -1; board?: number; over?: number; band?: string }
function volume(b: Batch, leaves: Leaves, o: Volume): void {
  const { s, y0 } = o, t = o.board ?? 0.16, ov = o.over ?? 0.2, h = s.h - y0; const W = s.hx * 2, D = s.hz * 2, sp = o.spine;
  b.at([s.x, y0, s.z], s.rot, () => {
    for (const y of [t / 2, h - t / 2]) b.add(box(W, t, D, { bevel: 0.05, grain: 'z' }), o.cloth, { at: [0, y, 0], color: o.cover, aligned: true });
    // rounded back with raised bands
    const R: V2[] = []; const n = 10; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (Math.PI * i) / n; R.push([Math.cos(a) * 0.42, Math.sin(a) * (h / 2)]); } for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + (Math.PI * i) / n; R.push([Math.cos(a) * 0.30 - 0.05, Math.sin(a) * (h / 2 - 0.1)]); }
    b.add(extrude(R, D - 0.02, { smooth: 40 }), o.cloth, { at: [sp * (s.hx - 0.02), h / 2, 0], rot: [0, sp > 0 ? 0 : Math.PI, 0], color: o.cover }); for (const z of [-0.36, -0.2, 0.2, 0.36]) b.add(extrude(R.map(([x, y]) => [x * 1.12 + 0.03, y * 1.01] as V2), 0.16, { smooth: 40 }), o.cloth, { at: [sp * (s.hx - 0.02), h / 2, z * D], rot: [0, sp > 0 ? 0 : Math.PI, 0], color: o.cover });
    // the hollow back is closed with a strip of cloth in the colour of the headband
    const hb = h / 2 - t, M: V2[] = [[-ov - 0.12, -hb]]; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 8; M.push([Math.cos(a) * 0.27 - 0.02, Math.sin(a) * hb]); } M.push([-ov - 0.12, hb]); b.add(extrude(M, (s.hz - ov) * 2 + 0.012, { smooth: 40 }), 'linen', { at: [sp * (s.hx - 0.02), h / 2, 0], rot: [0, sp > 0 ? 0 : Math.PI, 0], color: o.band ?? '#ffe0a0' });
  });
  const f = new THREE.Vector3(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot); const P = (u: number, y: number, v: number): V3 => { f.set(u, y, v).applyQuaternion(q); return [f.x + s.x, f.y + y0, f.z + s.z]; }, N = (x: number, z: number): V3 => { f.set(x, 0, z).applyQuaternion(q); return [f.x, f.y, f.z]; }; const nL = Math.round((h - 2 * t) * 78), hx = s.hx - ov, hz = s.hz - ov;
  for (const e of [-1, 1]) leaves.grid(12, 4, (a, v) => { const y = t + v * (h - 2 * t); return { p: P(sp * (hx + 0.05) - sp * a * (2 * hx), y, e * hz), n: N(0, e), a: [a * W, v * nL] }; });
  leaves.grid(14, 6, (a, v) => { const y = t + v * (h - 2 * t), c = 0.16 * Math.sin(Math.PI * v); return { p: P(-sp * (hx - c), y, (a * 2 - 1) * hz), n: N(-sp, 0), a: [a * D, v * nL] }; });
}

/** What is stamped on the covers, in one sheet. */
interface Stamp { u0: number; v0: number; u1: number; v1: number }
export class Foil {
  readonly S = 2048; private cv: HTMLCanvasElement; c: Ctx; private y = 0; private x = 0; private row = 0; private P: number[] = []; private N: number[] = []; private UV: number[] = []; private I: number[] = [];
  constructor() { [this.cv, this.c] = canvas(this.S, this.S); }
  area(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void): Stamp { if (this.x + w > this.S) { this.x = 0; this.y += this.row + 6; this.row = 0; } const c = this.c; c.save(); c.translate(this.x, this.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c, w, h); c.restore(); const s = { u0: this.x / this.S, v0: 1 - (this.y + h) / this.S, u1: (this.x + w) / this.S, v1: 1 - this.y / this.S }; this.x += w + 6; this.row = Math.max(this.row, h); return s; }
  /** place: centre, half axes (vectors), normal */
  quad(s: Stamp, o: V3, ax: V3, ay: V3, n: V3): void { const k = this.P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.P.push(o[0] + ax[0] * a + ay[0] * b, o[1] + ax[1] * a + ay[1] * b, o[2] + ax[2] * a + ay[2] * b); this.N.push(...n); this.UV.push(a < 0 ? s.u0 : s.u1, b < 0 ? s.v0 : s.v1); } this.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh(): THREE.Mesh { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.UV, 2)); g.setIndex(this.I); const m = new THREE.Mesh(g, paperMat(texture(this.cv), { decal: true, rough: 0.5 })); m.receiveShadow = true; m.name = 'foil'; return m; }
}

export function closedBooks(ctx: ArtContext, group: THREE.Group, b: Batch, leaves: Leaves, foil: Foil): void {
  const y1 = STACK_LOW.h, GOLD = '#ffe3a2'; volume(b, leaves, { s: STACK_LOW, y0: 0, cover: '#2c7a80', cloth: 'linen', spine: -1, board: 0.22, over: 0.24, band: '#ffe0a0' }); volume(b, leaves, { s: STACK, y0: y1, cover: '#d8483a', cloth: 'linen', spine: 1, band: '#ffe0a0' }); volume(b, leaves, { s: SLIM, y0: 0.1, cover: '#f0b340', cloth: 'linen', spine: -1, board: 0.15, band: '#d8483a' }); volume(b, leaves, { s: NOTE, y0: 0.16, cover: '#3a55b4', cloth: 'linen', spine: -1, board: 0.12, over: 0.1, band: '#f0b340' });
  const cover = (s: Slab, w: number, d: number, off: [number, number], draw: (c: Ctx, W: number, H: number) => void): void => { const k = 560 / Math.max(w, d), st = foil.area(Math.round(w * k), Math.round(d * k), draw); const c0 = Math.cos(s.rot), s0 = Math.sin(s.rot); const o: V3 = [s.x + off[0] * c0 + off[1] * s0, s.h + 0.008, s.z - off[0] * s0 + off[1] * c0]; foil.quad(st, o, [(c0 * w) / 2, 0, (-s0 * w) / 2], [(-s0 * d) / 2, 0, (-c0 * d) / 2], [0, 1, 0]); };
  const frame = (col: string) => (c: Ctx, W: number, H: number): void => { c.strokeStyle = col; c.lineWidth = 9; c.strokeRect(12, 12, W - 24, H - 24); };
  cover(STACK, 8.0, 12.0, [0, 0], frame(GOLD)); cover(STACK, 3.6, 3.5, [2.0, 4.0], (c, W, H) => { ['LIM', '&', 'ANGER'].forEach((t, i) => put(c, t, W - 6, H * [0.32, 0.56, 0.88][i], { size: H * [0.38, 0.24, 0.36][i], weight: 800, align: 'right', color: GOLD, track: 4, italic: i === 1, fit: W * 0.97 })); });
  cover(SLIM, 6.2, 8.5, [0, 0], frame('#a8362a')); cover(SLIM, 5.2, 2.0, [0.2, -2.95], (c, W, H) => put(c, 'STØV', W / 2, H * 0.84, { size: H * 0.88, weight: 800, align: 'center', color: '#a8362a', track: 14, fit: W * 0.96 }));
  cover(NOTE, 4.0, 0.95, [0.1, 1.55], (c, W, H) => { put(c, 'IKKE LES', W / 2, H * 0.8, { size: H * 0.8, weight: 800, align: 'center', color: GOLD, track: 6, fit: W * 0.98 }); });
  // spines
  const spine = (s: Slab, sp: number, y: number, h: number, d: number, off: number, text: string): void => { const st = foil.area(Math.round(d * 70), Math.round(h * 70), (c, W, H) => put(c, text, W / 2, H * 0.78, { size: H * 0.74, weight: 780, align: 'center', color: GOLD, track: 5, fit: W * 0.98 })); const cs = Math.cos(s.rot), sn = Math.sin(s.rot), nx = sp * cs, nz = -sp * sn, e = s.hx + 0.415; foil.quad(st, [s.x + nx * e + sn * off, y, s.z + nz * e + cs * off], [(-sp * sn * d) / 2, 0, (-sp * cs * d) / 2], [0, h / 2, 0], [nx, 0, nz]); };
  spine(STACK, 1, (y1 + STACK.h) / 2, 0.76, 3.9, 0, 'LIM & ANGER'); spine(STACK_LOW, -1, y1 / 2, 0.9, 4.2, 0, 'SMÅ TING SOM HOLDER');
  // a red elastic round the notebook
  b.at([NOTE.x, 0, NOTE.z], NOTE.rot, () => { b.add(box(0.3, 0.05, NOTE.hz * 2 + 0.06), 'matte', { at: [2.6, NOTE.h + 0.02, 0], color: '#e2503c' }); for (const e of [-1, 1]) b.add(box(0.3, NOTE.h - 0.16, 0.05), 'matte', { at: [2.6, (NOTE.h + 0.16) / 2, e * (NOTE.hz + 0.03)], color: '#e2503c' }); });
  // a strip of cloth where the road crosses the covers
  const P0 = new Path(paths[0].pts, 3); let s0 = 0, s1 = 0; const segs: [number, number][] = []; for (let s = 8; s < 52; s += 0.1) { const p = P0.at(s), on = [STACK, SLIM].some((k) => { const [u, v] = local(k, p.x, p.z); return Math.abs(u) < k.hx - 0.06 && Math.abs(v) < k.hz && Math.abs(height(p.x, p.z) - k.h) < 0.05; }); if (on) { if (!s1) s0 = s; s1 = s; } else if (s1) { segs.push([s0, s1]); s1 = 0; } }
  const cloth = clothPrint(ctx.rng.fork('trail')); for (const [a, e] of segs) if (e - a > 1) group.add(coverStrip(P0, a, e, cloth));
}
