/**
 * What the desert lies on: a chart of the sky over it, gold on indigo. Eight constellations nobody else has recorded, the rings of a clock, and small stars that wake at night.
 * Everything is cut out as geometry, so it stays sharp at any distance: one draw call for paper and ink, one for the names.
 */
import * as THREE from 'three';
import { getLang, onLang, type L } from '@/core/i18n';
import { Rng } from '@/core/rng';
import { patchMaterial } from '@/render/patch';
import type { V2 } from '@/kit';
import { HALF } from './land';

const T = 6.2832, PAPER = '#22357a', DEEP = '#1a2962', GOLD = '#e6bf6c', PALE = '#fbe8bc', ROSE = '#e8907c', TEAL = '#6fc4c0';
/** name, where, how large, turn; stars [x, z, size]; lines by number */
interface Figure { name: L; at: V2; k: number; rot?: number; stars: [number, number, number][]; lines: number[][] }
const FIGURES: Figure[] = [
  { name: { en: 'The Camel', no: 'Kamelen' }, at: [-38, -69], k: 1.0, stars: [[-9, -3, 2], [-7, -4.6, 1.2], [-6, -2, 1], [-4, 1.4, 1.4], [-1.6, -1, 1], [0.4, -4.4, 2.2], [2.6, -1, 1], [5.6, -0.4, 1.4], [6.2, 5.6, 1], [4, 5.6, 1], [-2.6, 5.8, 1], [-4.4, 5.8, 1.2]], lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8], [7, 9], [3, 11], [3, 10]] },
  { name: { en: 'The Moth', no: 'Nattsvermeren' }, at: [2, -70], k: 1.05, stars: [[0, -2.6, 1.6], [0, 2.8, 2], [-7.4, -5, 1.8], [-5.8, 0.6, 1], [-4.4, 4.4, 1.4], [7.4, -5, 1.8], [5.8, 0.6, 1], [4.4, 4.4, 1.4], [-1.8, -5, 0.8], [1.8, -5, 0.8]], lines: [[0, 1], [0, 2, 3, 1], [3, 4, 1], [0, 5, 6, 1], [6, 7, 1], [0, 8], [0, 9]] },
  { name: { en: 'The Mitten, lost', no: 'Votten, mistet' }, at: [41, -69], k: 0.95, stars: [[-3, 5.4, 1.4], [3, 5.4, 1.4], [3.2, 1, 1], [6, -0.6, 1.2], [6.2, -2.6, 1], [3.4, -1.4, 0.8], [2.2, -4.8, 1.4], [0, -6, 2.2], [-2.4, -4.8, 1.2], [-3.4, 0, 1]], lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]] },
  { name: { en: 'The Kettle', no: 'Kjelen' }, at: [72, -30], k: 1.0, stars: [[-4, 4.6, 1.2], [3.4, 4.6, 1.2], [4.6, 0, 1.4], [2, -3, 1], [0, -4.6, 2], [-2.4, -3, 1], [-4.8, 0, 1], [8.4, -2.6, 1.6], [-7.6, -2, 1], [-7.4, 2.6, 1]], lines: [[0, 1, 2, 3, 4, 5, 6, 0], [2, 7], [5, 8, 9, 0]] },
  { name: { en: 'The Lamp', no: 'Lykten' }, at: [72, 22], k: 1.05, stars: [[0, -7, 1.2], [-2.6, -4, 1], [2.6, -4, 1], [-3.4, 3.4, 1.4], [3.4, 3.4, 1.4], [0, 0.2, 2.8], [0, 5.8, 1.2]], lines: [[1, 0, 2, 4, 6, 3, 1, 2], [3, 4]] },
  { name: { en: 'The Whale, on land', no: 'Hvalen, på land' }, at: [34, 67], k: 0.95, stars: [[-9, 0.4, 2], [-5, -3, 1], [1, -2.8, 1.4], [5.4, 0, 1], [8.6, -3.6, 1.4], [9.8, 1.4, 1.2], [2, 2.8, 1], [-5, 3, 1.2], [-3.4, -6, 0.9], [-5.6, -6.2, 0.9]], lines: [[0, 1, 2, 3, 4], [3, 5], [3, 6, 7, 0], [1, 8], [1, 9]] },
  { name: { en: 'The Key', no: 'Nøkkelen' }, at: [-30, 67], k: 0.95, stars: [[-9, 0, 1.2], [-7, -2.6, 1.2], [-4.2, -1.8, 1], [-3.2, 0, 1.8], [-4.2, 1.8, 1], [-7, 2.6, 1.2], [4, 0, 1], [8.6, 0, 2], [4, 3, 1], [8.6, 3.4, 1]], lines: [[0, 1, 2, 3, 4, 5, 0], [3, 6, 7, 9], [6, 8]] },
  { name: { en: 'The Hourglass, full', no: 'Timeglasset, fullt' }, at: [-72, 24], k: 1.0, stars: [[-4, -6, 1.6], [4, -6, 1.6], [0, 0, 2.4], [-4, 6, 1.6], [4, 6, 1.6], [0, 3.6, 0.9]], lines: [[0, 1, 2, 4, 3, 2, 0], [2, 5]] },
  { name: { en: 'The Snake, remembered', no: 'Slangen, i minnet' }, at: [-72, -28], k: 1.0, stars: [[-3, -9, 1], [3, -6.6, 1.2], [-3, -3.6, 1], [3.4, -0.6, 1.4], [-3, 2.4, 1], [2.4, 5.4, 1.2], [-1, 8.4, 2.4]], lines: [[0, 1, 2, 3, 4, 5, 6]] },
];
export class Chart {
  readonly group = new THREE.Group(); private wake = { value: 0 }; private off: () => void; private tex: THREE.CanvasTexture | null = null;
  constructor(y: number) {
    const P: number[] = [], C: number[] = [], G: number[] = [], I: number[] = [], c = new THREE.Color(), R = new Rng('sky chart'); let lift = 0;
    const v = (x: number, z: number, g = 0, ph = 0): number => { P.push(x, y + lift, z); C.push(c.r, c.g, c.b); G.push(g, ph); return P.length / 3 - 1; }, tri = (a: number, b: number, d: number): void => { const o = (i: number): V2 => [P[i * 3], P[i * 3 + 2]], [p, q, r] = [o(a), o(b), o(d)]; if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) I.push(a, d, b); else I.push(a, b, d); };
    const line = (a: V2, b: V2, w: number, g: number, cut = 0): void => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, x0 = a[0] + ux * cut, z0 = a[1] + uz * cut, x1 = b[0] - ux * cut, z1 = b[1] - uz * cut, nx = -uz * w, nz = ux * w; if (l < cut * 2) return; const q = [v(x0 + nx, z0 + nz, g), v(x1 + nx, z1 + nz, g), v(x1 - nx, z1 - nz, g), v(x0 - nx, z0 - nz, g)]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); };
    const arc = (r0: number, r1: number, a0: number, a1: number, g = 0): void => { const n = Math.max(1, Math.ceil((a1 - a0) * 28)); let p = -1, q = -1; for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n, s = v(Math.sin(a) * r0, Math.cos(a) * r0, g), t = v(Math.sin(a) * r1, Math.cos(a) * r1, g); if (k) { tri(p, q, s); tri(q, s, t); } p = s; q = t; } };
    const star = (x: number, z: number, r: number, n: number, g: number, rot = 0): void => { const ph = R.next(), o = v(x, z, g, ph); let first = -1, prev = -1; for (let k = 0; k < n * 2; k++) { const a = rot + (k / (n * 2)) * T, q = k % 2 ? r * 0.36 : r * (n > 4 && k % 4 === 2 ? 0.72 : 1), i = v(x + Math.sin(a) * q, z + Math.cos(a) * q, g * 0.7, ph); if (k) tri(o, prev, i); else first = i; prev = i; } tri(o, prev, first); };
    const RIM = 104;
    // the paper: two blues, one inside the ring of the ecliptic
    c.set(PAPER); arc(30, RIM, 0, T); lift = 0.02; c.set(DEEP); arc(30, 60.5, 0, T); c.set('#2a4190'); arc(92, 99, 0, T); lift = 0.05;
    c.set(GOLD); for (const [a, w] of [[60.5, 0.16], [61.4, 0.06], [79.6, 0.07], [92, 0.16], [99, 0.16], [100, 0.07], [103.4, 0.22]]) arc(a - w, a + w, 0, T, 0.15);
    for (let k = 0; k < 360; k += 1) { const a = (k / 360) * T, big = k % 30 === 0, mid = k % 5 === 0; line([Math.sin(a) * 92, Math.cos(a) * 92], [Math.sin(a) * (big ? 99 : mid ? 94.2 : 93), Math.cos(a) * (big ? 99 : mid ? 94.2 : 93)], big ? 0.12 : 0.05, 0.1); }
    for (let k = 0; k < 24; k++) { const a = ((k + 0.5) / 24) * T; line([Math.sin(a) * 61.4, Math.cos(a) * 61.4], [Math.sin(a) * 92, Math.cos(a) * 92], 0.035, 0.05); }
    // paths of three wandering lamps: circles whose middle is elsewhere
    for (const [x, z, r, col] of [[14, -6, 74, ROSE], [-10, 9, 71, TEAL], [4, 12, 84, PALE]] as const) { c.set(col); for (let k = 0; k < 120; k++) { if (k % 2) continue; const a0 = (k / 120) * T, a1 = ((k + 1) / 120) * T; line([x + Math.sin(a0) * r, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, z + Math.cos(a1) * r], 0.06, 0.2); } const a = x + 0.4; c.set(col); arc2(x + Math.sin(a) * r, z + Math.cos(a) * r, 0.9); }
    function arc2(x: number, z: number, r: number): void { const o = v(x, z, 0.8, 0.3); let p = -1, f = -1; for (let k = 0; k < 22; k++) { const i = v(x + Math.sin((k / 22) * T) * r, z + Math.cos((k / 22) * T) * r, 0.5, 0.3); if (k) tri(o, p, i); else f = i; p = i; } tri(o, p, f); }
    for (const f of FIGURES) { const at = (i: number): V2 => [f.at[0] + f.stars[i][0] * f.k, f.at[1] + f.stars[i][1] * f.k]; c.set(GOLD); for (const l of f.lines) for (let k = 0; k < l.length - 1; k++) line(at(l[k]), at(l[k + 1]), 0.075, 0.25, 0.75); f.stars.forEach(([, , s], i) => { const [x, z] = at(i); c.set(s >= 2 ? '#fff4d4' : PALE); star(x, z, 0.42 + 0.36 * s, s >= 2 ? 8 : s > 1 ? 5 : 4, 1); }); }
    // the small ones: thicker along the milk that somebody has spilt from one corner to the other
    for (let k = 0; k < 900; k++) { const a = R.next() * T, r = 57 + 46 * Math.sqrt(R.next()), x = Math.sin(a) * r, z = Math.cos(a) * r, milk = Math.exp(-(((x * 0.62 + z * 0.78 - 8) / 13) ** 2)); if (R.next() > 0.28 + 0.72 * milk || (r > 91 && r < 100) || (Math.abs(x) < HALF && Math.abs(z) < HALF) || FIGURES.some((f) => Math.hypot(f.at[0] - x, f.at[1] - z) < 4)) continue; c.set(R.pick([PALE, GOLD, '#c8d4ff', '#ffffff'])); star(x, z, R.range(0.10, 0.26), 4, 0.8, R.next()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(G, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); patchMaterial(m, { key: 'dunes-chart', uniforms: { uWake: this.wake }, vertexPars: 'attribute vec2 aGlow; varying vec2 vGlow;', vertexPos: 'vGlow = aGlow;', fragPars: 'varying vec2 vGlow; uniform float uWake;', fragEmissive: 'if (vGlow.x > 0.01) { float tw = 0.72 + 0.28*sin(uTime*(0.7 + 1.9*vGlow.y) + vGlow.y*61.0); totalEmissiveRadiance += diffuseColor.rgb*vGlow.x*mix(1.0, tw, step(0.001, vGlow.y))*uWake; }' });
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'chart'; mesh.userData = { noFit: true, noContact: true, ink: 0 }; this.group.add(mesh);
    const [names, redraw] = this.names(y + 0.06); this.group.add(names); this.off = onLang(redraw); this.group.userData = { noFit: true, noContact: true }; this.group.name = 'sky chart';
  }
  private names(y: number): [THREE.Mesh, () => void] {
    const n = FIGURES.length, W = 1024, H = n * 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d')!, t = (this.tex = new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = (): void => { x.clearRect(0, 0, W, H); x.fillStyle = GOLD; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 600 62px "Besley Variable", Besley, Georgia, serif'; FIGURES.forEach((f, i) => x.fillText(f.name[getLang()], W / 2, i * 96 + 50)); t.needsUpdate = true; }; draw(); void document.fonts?.load('italic 600 62px "Besley Variable"').then(draw, () => {});
    const P: number[] = [], U: number[] = [], I: number[] = [], w = 7.4, h = (w * 2 * 96) / W / 2; FIGURES.forEach((f, i) => { const cx = f.at[0], cz = f.at[1] + (f.at[1] > 60 ? -8.4 : 9.0), o = P.length / 3; P.push(cx - w, y, cz - h, cx + w, y, cz - h, cx + w, y, cz + h, cx - w, y, cz + h); const v0 = 1 - i / n, v1 = 1 - (i + 1) / n; U.push(0, v0, 1, v0, 1, v1, 0, v1); I.push(o, o + 2, o + 1, o, o + 3, o + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, roughness: 0.9 }); patchMaterial(m, { key: 'dunes-chart-names', uniforms: { uWake: this.wake }, fragPars: 'uniform float uWake;', fragEmissive: 'totalEmissiveRadiance += diffuseColor.rgb*uWake*0.3;' });
    const o = new THREE.Mesh(g, m); o.name = 'names'; o.userData = { noFit: true, noContact: true, ink: 0 }; return [o, draw];
  }
  update(night: number): void { this.wake.value = 0.05 + 0.75 * night * night; }
  dispose(): void { this.off(); this.tex?.dispose(); for (const o of this.group.children as THREE.Mesh[]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }
}
