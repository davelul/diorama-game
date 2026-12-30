/** Books: an open atlas one can read and walk on, and closed ones with cloth covers, gilt titles and pages one can count. */
import * as THREE from 'three';
import { Batch, box, cyl, extrude, sheet, type V2, type V3 } from '@/kit';
import type { Rng } from '@/core/rng';
import { Path } from '@/sim/path';
import type { ArtContext } from '../types';
import { ATLAS, NOTE, SLIM, STACK, STACK_LOW, height, local, pageY, paths, type Slab } from './land';
import { clothPrint, coverStrip, footprints } from './rules';
import { mothTone, type MothId } from './moths';
import { SANS, SERIF, canvas, engrave, paperMat, put, skin, texture, typeset, type Ctx } from './print';

/** Edges of paper: aPos = (along the edge, leaf number). Hundreds of leaves, no two quite flush. */
export class Leaves {
  private P: number[] = []; private N: number[] = []; private A: number[] = []; private I: number[] = [];
  /** grid of points with leaf coordinates */
  grid(nu: number, nv: number, f: (u: number, v: number) => { p: V3; n: V3; a: [number, number] }): void { const o = this.P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); this.P.push(...q.p); this.N.push(...q.n); this.A.push(...q.a); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; const e = (k: number): THREE.Vector3 => new THREE.Vector3(this.P[k * 3], this.P[k * 3 + 1], this.P[k * 3 + 2]); const n = e(a + 1).sub(e(a)).cross(e(b).sub(e(a))), nn = new THREE.Vector3(this.N[a * 3], this.N[a * 3 + 1], this.N[a * 3 + 2]); if (n.dot(nn) > 0) this.I.push(a, a + 1, b + 1, a, b + 1, b); else this.I.push(a, b + 1, a + 1, a, b, b + 1); } }
  mesh(): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aPos', new THREE.Float32BufferAttribute(this.A, 2)); g.setIndex(this.I);
    const m = skin(new THREE.MeshStandardMaterial({ color: '#e2d3ae', roughness: 0.88 }), { key: 'wsLeaves', vertexPars: 'attribute vec2 aPos; varying vec2 vLf;', vertexPos: 'vLf = aPos;', fragPars: 'varying vec2 vLf; float lfS; float lfH(float n){ return fract(sin(n * 12.9898) * 43758.5453); }',
      fragColor: /* glsl */`float x = vLf.y + (texture2D(tNoise, vec2(vLf.x * 0.05, vLf.y * 0.013)).r - 0.5) * 3.2, id = floor(x), f = fract(x), w = fwidth(x), r = lfH(id), fade = smoothstep(1.1, 0.35, w); float gap = smoothstep(0.34 + 0.2 * r, 0.0, f) + smoothstep(0.8, 1.0, f) * 0.5; float sig = smoothstep(0.24, 0.0, abs(fract(x / 16.0) - 0.5) * 16.0 - 0.1); float lum = 0.86 + 0.26 * (r - 0.5) * fade - gap * 0.50 * fade - 0.09 * (1.0 - fade) - sig * 0.3; float st = texture2D(tNoise, vec2(vLf.x * 0.03, vLf.y * 0.004)).r, st2 = texture2D(tNoise, vec2(vLf.x * 0.35, vLf.y * 0.05)).g; lum *= 0.86 + 0.26 * st2; diffuseColor.rgb *= lum; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.62, 0.42), smoothstep(0.5, 0.75, st) * 0.7); lfS = (f - 0.45) * fade * (0.5 + r) + (lfH(id + 3.0) - 0.5) * fade;`,
      fragNormal: 'vec3 up_ = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; normal = normalize(normal + (up_ - normal * dot(up_, normal)) * lfS * 0.45);' });
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.name = 'leaves'; return o;
  }
}

const VENSTRE = [
  'ødninghodesvermeren er den eneste av husets gjester som sier fra når den er misfornøyd. Den piper. Lyden lages ved at luft presses ut gjennom snabelen, og minner mest om en liten kork som har skiftet mening.',
  'Den flyr sent, helst etter at alle andre har gått hjem. Den vil ha to ting: honning og lys. Honning finnes det lite av på et konservatorverksted. Lys er det derimot alltid noen som har glemt å slukke.',
  'Et fullvoksent dyr måler tretten centimeter mellom vingespissene. Det er mer enn en figur i målestokk 1:64 kan ventes å ta høyde for.',
  'Merket på ryggen ligner en hodeskalle. Det betyr ingenting. Det er bare en møll med dårlig rykte. Vi noterer det likevel hver gang, for sikkerhets skyld.',
  'Larven lever av potetris og er så fredelig at ingen har skrevet noe om den. Vi beklager.',
];
const HOYRE = [
  'Skadedyr skiller seg fra andre dyr på ett punkt: De har lest skiltene og går inn likevel. Det nytter ikke å skrive større. Museet forsøkte det i 1936, med det resultat at pelsbillene spiste skiltet.',
  'De kommer når det er stille, og de kommer mot lyset. Først kommer de små, for å se om det er noen hjemme. Så kommer de andre. Musa kommer når hun selv synes det passer.',
];
const RAAD = ['Lukk vinduet. Slukk lampen. Kan lampen ikke slukkes, må noen passe på den. Det bør være en som er våken, og helst en med bue.', 'Støv av kledningen hver fredag. Støv av støvet når det trengs.'];
const TABELL: [string, string][] = [['Sølvkre', 'lim, stivelse, siste side'], ['Pelsbille', 'pels, filt, skilt'], ['Klesmøll', 'ull, én vott (venstre)'], ['Borebille', 'rammer, stolbein, tålmodighet'], ['Muggsopp', 'alt som har stått litt'], ['Mus', 'alt på denne listen']];

function atlasPages(ctx: ArtContext, px: number, rng: Rng): HTMLCanvasElement {
  const W = 16.4, D = 15.4, [cv, c] = canvas(Math.round(W * px), Math.round(D * px), '#f0e6cd'); const X = (u: number): number => (u + W / 2) * px, Y = (v: number): number => (v + D / 2) * px;
  const cloud = (n: number, col: (a: number) => string, r0: number, r1: number): void => { for (let i = 0; i < n; i++) { const x = rng.next() * cv.width, y = rng.next() * cv.height, r = rng.range(r0, r1) * px, g = c.createRadialGradient(x, y, 0, x, y, r); const a = rng.range(0.02, 0.09); g.addColorStop(0, col(a)); g.addColorStop(1, col(0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } };
  cloud(40, (a) => `rgba(170,120,60,${a})`, 0.8, 4); cloud(26, (a) => `rgba(255,250,232,${a * 2})`, 1, 4); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(130,80,35,${rng.range(0.06, 0.26)})`; c.beginPath(); c.arc(rng.next() * cv.width, rng.next() * cv.height, rng.range(0.01, 0.07) * px, 0, 7); c.fill(); }
  { const g = c.createLinearGradient(0, 0, cv.width, 0); g.addColorStop(0, 'rgba(150,105,55,0.28)'); g.addColorStop(0.05, 'rgba(150,105,55,0)'); g.addColorStop(0.95, 'rgba(150,105,55,0)'); g.addColorStop(1, 'rgba(150,105,55,0.28)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height); }
  for (const [w, al] of [[1.3, 0.16], [0.6, 0.20], [0.22, 0.30]]) { const g = c.createLinearGradient(X(-w), 0, X(w), 0); g.addColorStop(0, 'rgba(96,62,30,0)'); g.addColorStop(0.5, `rgba(96,62,30,${al})`); g.addColorStop(1, 'rgba(96,62,30,0)'); c.fillStyle = g; c.fillRect(X(-w), 0, 2 * w * px, cv.height); }
  const lw = (v: number): void => { c.lineWidth = v * px; }; c.strokeStyle = '#3a2d22';
  // ---- left: plate and text
  const L0 = -7.45, L1 = -1.15, Lw = (L1 - L0) * px; put(c, 'VERTEBRATER FØLER SEG IKKE TRUFFET', 0, -99, { size: 1 }); put(c, '212', X(L0), Y(-6.75), { size: 0.3 * px, weight: 600 }); put(c, 'SKADEDYR I SAMLINGER', X((L0 + L1) / 2), Y(-6.75), { size: 0.235 * px, align: 'center', track: 0.05 * px }); lw(0.012); c.beginPath(); c.moveTo(X(L0), Y(-6.6)); c.lineTo(X(L1), Y(-6.6)); c.stroke();
  plate(c, 'atropos', X(L0 + 0.05), Y(-6.35), Lw * 0.985, 3.35 * px, px); put(c, 'Fig. 88. Acherontia atropos, naturlig størrelse. Den mener det ikke personlig.', X((L0 + L1) / 2), Y(-2.65), { size: 0.225 * px, italic: true, align: 'center', fit: Lw });
  put(c, 'XII. Dødninghodet', X((L0 + L1) / 2), Y(-1.75), { size: 0.52 * px, weight: 640, align: 'center' }); lw(0.012); for (const [a, b] of [[-5.4, -4.75], [-3.85, -3.2]]) { c.beginPath(); c.moveTo(X(a), Y(-1.42)); c.lineTo(X(b), Y(-1.42)); c.stroke(); } c.fillStyle = '#7e2a1e'; c.save(); c.translate(X(-4.3), Y(-1.42)); c.rotate(Math.PI / 4); c.fillRect(-0.055 * px, -0.055 * px, 0.11 * px, 0.11 * px); c.restore();
  const y1 = typeset(c, VENSTRE, { x: X(L0), y: Y(-0.85), w: Lw, size: 0.262 * px, lead: 0.352 * px, drop: 'D' }, rng); void y1;
  // ---- right: text, table, advice
  const R0 = 1.15, R1 = 7.45, Rw = (R1 - R0) * px; put(c, '213', X(R1), Y(-6.75), { size: 0.3 * px, weight: 600, align: 'right' }); put(c, 'DE SOM KOMMER OM NATTEN', X((R0 + R1) / 2), Y(-6.75), { size: 0.235 * px, align: 'center', track: 0.05 * px }); lw(0.012); c.beginPath(); c.moveTo(X(R0), Y(-6.6)); c.lineTo(X(R1), Y(-6.6)); c.stroke();
  let y = typeset(c, HOYRE, { x: X(R0), y: Y(-6.1), w: Rw, size: 0.262 * px, lead: 0.352 * px, indent: 0 }, rng); y += 0.12 * px; const fw = Rw / 3 - 0.08 * px; (['caja', 'elpenor', 'pavonia'] as MothId[]).forEach((m, i) => { const x = X(R0) + i * (Rw / 3) + 0.04 * px; plate(c, m, x, y, fw, 1.15 * px, px, 0.024); put(c, ['Fig. 89 a.', 'b.', 'c.'][i], x + fw / 2, y + 1.36 * px, { size: 0.18 * px, italic: true, align: 'center' }); }); y += 1.86 * px;
  put(c, 'Tabell 4. Hva de spiser', X((R0 + R1) / 2), y, { size: 0.28 * px, weight: 640, align: 'center' }); y += 0.14 * px; lw(0.016); c.beginPath(); c.moveTo(X(R0), y); c.lineTo(X(R1), y); c.stroke(); y += 0.33 * px;
  for (const [a, b] of TABELL) { put(c, a, X(R0 + 0.1), y, { size: 0.262 * px, weight: 600 }); put(c, b, X(R0 + 2.05), y, { size: 0.262 * px, italic: true, fit: 4.2 * px }); lw(0.006); c.beginPath(); c.moveTo(X(R0), y + 0.1 * px); c.lineTo(X(R1), y + 0.1 * px); c.stroke(); y += 0.385 * px; } lw(0.016); c.beginPath(); c.moveTo(X(R0), y - 0.27 * px); c.lineTo(X(R1), y - 0.27 * px); c.stroke();
  put(c, 'Råd', X((R0 + R1) / 2), y + 0.3 * px, { size: 0.36 * px, weight: 640, align: 'center', color: '#7e2a1e' }); typeset(c, RAAD, { x: X(R0), y: y + 0.78 * px, w: Rw, size: 0.262 * px, lead: 0.352 * px, indent: 0 }, rng);
  put(c, 'VITRINE', 0, -99, { size: 1 }); void SANS;
  // ---- the road: rubbed print, dirt, and blue feet
  const p = new Path(paths[2].pts, 3), q0 = local(ATLAS, p.at(4).x, p.at(4).z), q1 = local(ATLAS, p.at(24.5).x, p.at(24.5).z), an = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]); const hw = cv.width * 0.53, hh = 1.5 * px;
  const lane = (off: number, wob: number): void => { c.beginPath(); for (let s = 1.5, i = 0; s < 28; s += 0.4, i++) { const p2 = p.at(s), [u, v] = local(ATLAS, p2.x, p2.z), [u1, v1] = local(ATLAS, p2.x + p2.tx, p2.z + p2.tz), nx = -(v1 - v), ny = u1 - u, o = off + wob * (Math.sin(s * 2.1 + off) * 0.5 + rng.gauss() * 0.35); if (i) c.lineTo(X(u + nx * o), Y(v + ny * o)); else c.moveTo(X(u + nx * o), Y(v + ny * o)); } }; c.lineCap = c.lineJoin = 'round';
  for (let k = 0; k < 9; k++) { lane(0, 0); c.strokeStyle = 'rgba(240,229,201,0.30)'; c.lineWidth = (3.5 - k * 0.13) * px; c.stroke(); } lane(0, 0); c.strokeStyle = 'rgba(176,136,84,0.20)'; c.lineWidth = 2.5 * px; c.stroke(); lane(0, 0); c.strokeStyle = 'rgba(244,234,208,0.35)'; c.lineWidth = 1.5 * px; c.stroke(); // rubbed clean by six feet at a time
  for (const o of [-1.5, 1.5]) for (const [w, al] of [[0.075, 0.45], [0.035, 0.7]]) { lane(o, 0.035); c.strokeStyle = `rgba(168,52,36,${al})`; c.lineWidth = w * px; c.stroke(); } // somebody has marked the route in red pencil
  c.save(); c.translate(X((q0[0] + q1[0]) / 2), Y((q0[1] + q1[1]) / 2)); c.rotate(an);
  footprints(c, -hw, -hh, hw * 2, hh * 2, px, rng, 40, (u) => 0.55 - 0.45 * u, '#3a59ae'); footprints(c, -hw, -hh, hw * 2, hh * 2, px, rng, 14, () => 0.16, '#6a553c');
  for (let i = 0; i < 160; i++) { const u = rng.next() ** 3; c.globalAlpha = rng.range(0.1, 0.6) * (1 - u * 0.7); c.fillStyle = '#1c3da6'; c.beginPath(); c.arc(-hw + u * hw * 1.7, rng.gauss() * hh * 0.5, rng.range(0.008, 0.035) * px, 0, 7); c.fill(); } c.restore(); c.globalAlpha = 1; return cv;
}
function plate(c: Ctx, id: MothId, x: number, y: number, w: number, h: number, px: number, gap = 0.03): void { const [t, k] = canvas(Math.round(w * 0.6), Math.round(h * 0.6), '#ffffff'); mothTone(k, id, t.width, t.height * 1.06); c.strokeStyle = '#3a2d22'; c.lineWidth = 0.011 * px; c.strokeRect(x, y, w, h); engrave(c, t, x + 2, y + 2, w - 4, h - 4, { gap: gap * px, angle: 0.52, wave: 1 }); }

export function atlas(ctx: ArtContext, group: THREE.Group, b: Batch, leaves: Leaves): void {
  const rng = ctx.rng.fork('atlas'), px = ctx.quality.name === 'low' ? 100 : ctx.quality.name === 'medium' ? 132 : 180; const E = 8.2, D = ATLAS.hz, g0 = new THREE.Group(); g0.position.set(ATLAS.x, 0, ATLAS.z); g0.rotation.y = ATLAS.rot; group.add(g0);
  const buckle = (u: number, v: number): number => 0.035 * Math.sin(v * 0.9 + u * 0.35) * Math.min(1, Math.abs(u) / 3) + 0.03 * Math.sin(u * 1.3 + 2) * Math.abs(v / D) ** 2;
  // printed spread
  const nu = 72, nv = 14, P: number[] = [], UV: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = (i / nu) * 2 - 1, u = E * Math.sign(t) * Math.abs(t) ** 1.15, v = (j / nv) * 2 * D - D; P.push(u, pageY(u) + buckle(u, v), v); UV.push(u / (2 * E) + 0.5, 0.5 - v / (2 * D)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = a + nu + 1; I.push(a, q, a + 1, a + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, paperMat(texture(atlasPages(ctx, px, rng), { aniso: 16 }), { rough: 0.78 })); m.castShadow = m.receiveShadow = true; m.name = 'atlas-pages'; g0.add(m);
  // fanned fore-edges, head and tail
  const f = new THREE.Vector3(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ATLAS.rot); const W = (u: number, y: number, v: number): V3 => { f.set(u, y, v).applyQuaternion(q); return [f.x + ATLAS.x, f.y, f.z + ATLAS.z]; }, Nn = (x: number, y: number, z: number): V3 => { f.set(x, y, z).normalize().applyQuaternion(q); return [f.x, f.y, f.z]; };
  for (const s of [-1, 1]) {
    leaves.grid(14, 10, (a, v) => { const u = s * (E + (ATLAS.hx - E) * a), z = (v * 2 - 1) * (D - 0.02 - 0.05 * a), dy = (pageY(u + 0.05) - pageY(u - 0.05)) / 0.1; return { p: W(u, pageY(u) + buckle(u, z) * (1 - a), z), n: Nn(-dy, 1, 0), a: [z, a * 150] }; });
    for (const e of [-1, 1]) leaves.grid(30, 3, (a, t) => { const u = s * ATLAS.hx * a, top = pageY(u) + buckle(u, e * D) * (a < 0.75 ? 1 : 0); return { p: W(u, 0.2 + (top - 0.2) * t, e * (D - 0.02)), n: Nn(0, 0, e), a: [u, t * 170] }; });
  }
  // boards, spine, ribbon
  b.at([ATLAS.x, 0, ATLAS.z], ATLAS.rot, () => { for (const s of [-1, 1]) b.add(box(10.9, 0.18, 2 * D + 0.7, { bevel: 0.05, grain: 'z' }), 'leather', { at: [s * 5.85, 0.09, 0], color: '#3d2a1f' }); b.add(box(1.1, 0.1, 2 * D + 0.6), 'leather', { at: [0, 0.05, 0], color: '#33231a' });
    b.add(sheet(3, 22, (u, v) => { const z = 6.4 + v * 5.2, y = z < D ? pageY(0.06) + 0.05 + 0.10 * v : Math.max(0.03, pageY(0.06) + 0.1 - (z - D) * 1.6 - (z > D ? 0.1 : 0)); return [(u - 0.5) * 0.42 + 0.25 * Math.sin(z * 1.1), y, z]; }, { thick: 0.015 }), 'silk', { color: '#8f2320' }); });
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
    // glue, mull and a striped headband close the hollow back
    const hb = h / 2 - t, M: V2[] = [[-ov - 0.12, -hb]]; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 8; M.push([Math.cos(a) * 0.27 - 0.02, Math.sin(a) * hb]); } M.push([-ov - 0.12, hb]); const dz = (s.hz - ov) * 2, turn: V3 = [0, sp > 0 ? 0 : Math.PI, 0];
    b.add(extrude(M, dz + 0.012, { smooth: 40 }), 'linen', { at: [sp * (s.hx - 0.02), h / 2, 0], rot: turn, color: '#cdbb94' }); for (const e of [-1, 1]) for (let k = 0; k < 9; k++) b.add(cyl(0.05, 0.05, (2 * hb) / 9 + 0.004, 8), 'silk', { at: [sp * (s.hx - 0.02 - ov * 0.55), t + ((k + 0.5) * 2 * hb) / 9, e * (dz / 2 + 0.01)], color: k % 2 ? '#f0e4c8' : o.band ?? '#a5281c' });
  });
  const f = new THREE.Vector3(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot); const P = (u: number, y: number, v: number): V3 => { f.set(u, y, v).applyQuaternion(q); return [f.x + s.x, f.y + y0, f.z + s.z]; }, N = (x: number, z: number): V3 => { f.set(x, 0, z).applyQuaternion(q); return [f.x, f.y, f.z]; }; const nL = Math.round((h - 2 * t) * 78), hx = s.hx - ov, hz = s.hz - ov;
  for (const e of [-1, 1]) leaves.grid(12, 4, (a, v) => { const y = t + v * (h - 2 * t); return { p: P(sp * (hx + 0.05) - sp * a * (2 * hx), y, e * hz), n: N(0, e), a: [a * W, v * nL] }; });
  leaves.grid(14, 6, (a, v) => { const y = t + v * (h - 2 * t), c = 0.16 * Math.sin(Math.PI * v); return { p: P(-sp * (hx - c), y, (a * 2 - 1) * hz), n: N(-sp, 0), a: [a * D, v * nL] }; });
}

/** Gilt on cloth: everything stamped in gold shares one sheet of foil. */
interface Stamp { u0: number; v0: number; u1: number; v1: number }
export class Foil {
  readonly S = 2048; private cv: HTMLCanvasElement; c: Ctx; private y = 0; private x = 0; private row = 0; private P: number[] = []; private N: number[] = []; private UV: number[] = []; private I: number[] = [];
  constructor() { [this.cv, this.c] = canvas(this.S, this.S); }
  area(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void): Stamp { if (this.x + w > this.S) { this.x = 0; this.y += this.row + 6; this.row = 0; } const c = this.c; c.save(); c.translate(this.x, this.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = c.strokeStyle = '#fff'; draw(c, w, h); c.restore(); const s = { u0: this.x / this.S, v0: 1 - (this.y + h) / this.S, u1: (this.x + w) / this.S, v1: 1 - this.y / this.S }; this.x += w + 6; this.row = Math.max(this.row, h); return s; }
  /** place: centre, half axes (vectors), normal */
  quad(s: Stamp, o: V3, ax: V3, ay: V3, n: V3): void { const k = this.P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.P.push(o[0] + ax[0] * a + ay[0] * b, o[1] + ax[1] * a + ay[1] * b, o[2] + ax[2] * a + ay[2] * b); this.N.push(...n); this.UV.push(a < 0 ? s.u0 : s.u1, b < 0 ? s.v0 : s.v1); } this.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh(): THREE.Mesh { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.UV, 2)); g.setIndex(this.I); const m = new THREE.Mesh(g, paperMat(texture(this.cv, { srgb: false }), { decal: true, metal: true, color: '#e6b85c', rough: 0.34 })); m.receiveShadow = true; m.name = 'foil'; return m; }
}

export function closedBooks(ctx: ArtContext, group: THREE.Group, b: Batch, leaves: Leaves, foil: Foil): void {
  const y1 = STACK_LOW.h; volume(b, leaves, { s: STACK_LOW, y0: 0, cover: '#3b3a2e', cloth: 'leather', spine: -1, board: 0.2, over: 0.24 }); volume(b, leaves, { s: STACK, y0: y1, cover: '#7a2a2c', cloth: 'linen', spine: 1 }); volume(b, leaves, { s: SLIM, y0: 0.1, cover: '#c08f34', cloth: 'linen', spine: -1, board: 0.14 }); volume(b, leaves, { s: NOTE, y0: 0.16, cover: '#22262c', cloth: 'leather', spine: -1, board: 0.1, over: 0.1 });
  // covers: a frame, a title, a small device
  const cover = (s: Slab, w: number, d: number, off: [number, number], draw: (c: Ctx, W: number, H: number) => void, rot = 0): void => { const k = 560 / Math.max(w, d), st = foil.area(Math.round(w * k), Math.round(d * k), draw); const a = s.rot + rot, cs = Math.cos(a), sn = Math.sin(a), c0 = Math.cos(s.rot), s0 = Math.sin(s.rot); const o: V3 = [s.x + off[0] * c0 + off[1] * s0, s.h + 0.008, s.z - off[0] * s0 + off[1] * c0]; foil.quad(st, o, [(cs * w) / 2, 0, (-sn * w) / 2], [(-sn * d) / 2, 0, (-cs * d) / 2], [0, 1, 0]); };
  const frame = (c: Ctx, W: number, H: number, r = 0): void => { c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16); c.lineWidth = 2.5; c.strokeRect(20, 20, W - 40, H - 40); for (const [x, y] of [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]]) { c.beginPath(); c.arc(x, y, 26 + r, 0, 7); c.stroke(); } };
  cover(STACK, 8.1, 12.1, [0, 0], frame); cover(STACK, 3.3, 3.5, [2.05, 3.95], (c, W, H) => { ['LIM', '&', 'ANGER'].forEach((t, i) => put(c, t, W - 6, H * [0.27, 0.48, 0.74][i], { size: H * [0.31, 0.2, 0.27][i], weight: 720, align: 'right', color: '#fff', track: 4, italic: i === 1, fit: W * 0.97 })); put(c, 'En roman i fjorten bølger', W - 6, H * 0.92, { size: H * 0.088, italic: true, align: 'right', color: '#fff', fit: W * 0.97 }); });
  cover(STACK, 1.7, 1.7, [2.6, -4.7], (c, W, H) => { c.translate(W / 2, H * 0.42); c.scale(W / 560, W / 560); for (const s of [1, -1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(6, 0); c.bezierCurveTo(60, -150, 260, -160, 250, -40); c.bezierCurveTo(230, 20, 100, 40, 6, 20); c.moveTo(8, 24); c.bezierCurveTo(90, 60, 170, 60, 150, 150); c.bezierCurveTo(110, 200, 30, 140, 8, 50); c.fill(); c.restore(); } c.beginPath(); c.ellipse(0, 40, 14, 90, 0, 0, 7); c.fill(); });
  cover(SLIM, 6.3, 8.6, [0, 0], (c, W, H) => frame(c, W, H, 8)); cover(SLIM, 5.2, 2.0, [0.2, -3.0], (c, W, H) => { put(c, 'STØV', W / 2, H * 0.52, { size: H * 0.46, weight: 700, align: 'center', color: '#fff', track: 22 }); put(c, 'En innføring', W / 2, H * 0.84, { size: H * 0.2, italic: true, align: 'center', color: '#fff' }); });
  cover(NOTE, 4.0, 0.95, [0.1, 1.6], (c, W, H) => { put(c, 'IKKE LES', W / 2, H * 0.72, { size: H * 0.6, weight: 700, align: 'center', color: '#fff', track: 10 }); });
  // spines
  const spine = (s: Slab, sp: number, y: number, h: number, d: number, off: number, text: string): void => { const st = foil.area(Math.round(d * 70), Math.round(h * 70), (c, W, H) => put(c, text, W / 2, H * 0.72, { size: H * 0.62, weight: 700, align: 'center', color: '#fff', track: 5, fit: W * 0.96 })); const cs = Math.cos(s.rot), sn = Math.sin(s.rot), nx = sp * cs, nz = -sp * sn, e = s.hx + 0.415; foil.quad(st, [s.x + nx * e + sn * off, y, s.z + nz * e + cs * off], [(-sp * sn * d) / 2, 0, (-sp * cs * d) / 2], [0, h / 2, 0], [nx, 0, nz]); };
  spine(STACK, 1, (y1 + STACK.h) / 2, 0.72, 3.6, 0, 'LIM & ANGER'); spine(STACK_LOW, -1, y1 / 2, 0.86, 4.0, 0, 'SMÅ TING SOM HOLDER');
  // a red elastic round the notebook
  b.at([NOTE.x, 0, NOTE.z], NOTE.rot, () => { b.add(box(0.2, 0.03, NOTE.hz * 2 + 0.04), 'silk', { at: [2.7, NOTE.h + 0.012, 0], color: '#a5281c' }); for (const e of [-1, 1]) b.add(box(0.2, NOTE.h - 0.16, 0.03), 'silk', { at: [2.7, (NOTE.h + 0.16) / 2, e * (NOTE.hz + 0.02)], color: '#a5281c' }); });
  // binder's cloth where the road crosses the covers
  const P0 = new Path(paths[0].pts, 3); let s0 = 0, s1 = 0; const segs: [number, number][] = []; for (let s = 8; s < 45; s += 0.1) { const p = P0.at(s), on = [STACK, SLIM].some((k) => { const [u, v] = local(k, p.x, p.z); return Math.abs(u) < k.hx - 0.06 && Math.abs(v) < k.hz && Math.abs(height(p.x, p.z) - k.h) < 0.05; }); if (on) { if (!s1) s0 = s; s1 = s; } else if (s1) { segs.push([s0, s1]); s1 = 0; } }
  const cloth = clothPrint(ctx.rng.fork('trail')); for (const [a, e] of segs) if (e - a > 1) group.add(coverStrip(P0, a, e, cloth));
}
