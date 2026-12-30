/** Things that measure, used as roads: the tailor's tape, the steel ruler, the folding rule, and strips of masking tape. */
import * as THREE from 'three';
import { Batch, box, cyl, type V3 } from '@/kit';
import type { Rng } from '@/core/rng';
import { Path } from '@/sim/path';
import type { ArtContext } from '../types';
import { ATLAS, BRIDGE, CROSSING, RAMP_IN, RAMP_OUT, WEDGE, along, height, local, paths, stripBox, type Strip } from './land';
import { CM, SERIF, canvas, hand, lineMat, paperMat, put, texture, type Ctx } from './print';

/** Strip of cloth or paper laid along a list of stations. Rows of the texture are stacked: `rows` × `per` units of length each. */
export interface Station { p: V3; t: [number, number]; n?: V3; s: number }
export function ribbon(st: Station[], w: number, o: { rows?: number; per?: number; thick?: number; cols?: number; s0?: number; wob?: (s: number) => number } = {}): THREE.BufferGeometry {
  const rows = o.rows ?? 1, s0 = o.s0 ?? st[0].s, per = o.per ?? st[st.length - 1].s - s0, th = o.thick ?? 0.045, nc = o.cols ?? 4; const lat: [number, number][] = [[-1, 0]]; for (let i = 0; i <= nc; i++) lat.push([-1 + (2 * i) / nc, 1]); lat.push([1, 0]);
  const P: number[] = [], N: number[] = [], UV: number[] = [], A: number[] = [], T: number[] = [], I: number[] = []; const C = lat.length;
  const row = (k: number, r: number): void => { const q = st[k], n = q.n ?? [0, 1, 0], sx = -q.t[1], sz = q.t[0], wb = o.wob?.(q.s) ?? 0; for (const [l, up] of lat) { const e = (l * w) / 2 + wb, lift = up ? th : -0.02; P.push(q.p[0] + sx * e + n[0] * lift, q.p[1] + n[1] * lift, q.p[2] + sz * e + n[2] * lift); if (up) N.push(...n); else N.push(sx * l, 0, sz * l); const u = (q.s - s0) / per - r; UV.push(u, 1 - (r + 0.5 + l * 0.5 * 0.985) / rows); A.push(q.s, (l * w) / 2); T.push(q.t[0], q.t[1]); } };
  let base = 0; for (let k = 0; k < st.length - 1; k++) { const mid = (st[k].s + st[k + 1].s) / 2, r = Math.min(rows - 1, Math.max(0, Math.floor((mid - s0) / per))); row(k, r); row(k + 1, r); for (let j = 0; j < C - 1; j++) { const a = base + j, b = a + C; I.push(a, a + 1, b, b, a + 1, b + 1); } base += C * 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aPos', new THREE.Float32BufferAttribute(A, 2)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
/** Stations along a road, lying on whatever is there. */
export function stations(path: Path, s0: number, s1: number, lift = 0.02, step = 0.35): Station[] {
  const n = Math.max(2, Math.ceil((s1 - s0) / step)), out: Station[] = []; for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n, q = path.at(s); const e = 0.3, a = path.at(Math.max(0, s - e)), b = path.at(Math.min(path.length, s + e)); const hy = (height(b.x, b.z) - height(a.x, a.z)) / Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z)); const l = Math.hypot(1, hy); out.push({ p: [q.x, height(q.x, q.z) + lift, q.z], t: [q.tx, q.tz], n: [(-q.tx * hy) / l, 1 / l, (-q.tz * hy) / l], s }); } return out;
}

const R = '#ff0000', G = '#00ff00', B = '#0000ff';
/** a rubbed place with a drawn edge */
const rubbed = (c: Ctx, x: number, y: number, rx: number, ry: number, rng: Rng): void => { c.fillStyle = B; c.beginPath(); const n = 9, ph = rng.next() * 6; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = 0.78 + 0.22 * Math.sin(a * 3 + ph); const X = x + Math.cos(a) * rx * k, Y = y + Math.sin(a) * ry * k; if (i) c.quadraticCurveTo(x + Math.cos(a - 0.35) * rx * 1.08 * k, y + Math.sin(a - 0.35) * ry * 1.08 * k, X, Y); else c.moveTo(X, Y); } c.fill(); };
/** The tailor's tape: 170 cm of oilcloth, pulled out of a matchbox, counting down to the lamp. */
export function tailorsTape(ctx: ArtContext, group: THREE.Group, b: Batch): { wave: THREE.Vector4; length: number } {
  const path = new Path(paths[1].pts, paths[1].width), L = path.length, s0 = 0.6, tot = L + 0.5 - s0, rows = 3, per = tot / rows, W = 4096, px = W / per, H = Math.round(2.9 * px); const [cv, c] = canvas(W, H * rows, '#000000'); c.globalCompositeOperation = 'lighter';
  const cm = CM, end = L + 0.5; // figures count the distance left to the brass end
  for (let r = 0; r < rows; r++) {
    c.save(); c.beginPath(); c.rect(0, r * H, W, H); c.clip(); c.translate(0, r * H); const sA = s0 + r * per; const X = (cmv: number): number => (end - cmv * cm - sA) * px;
    const c0 = Math.floor((end - sA - per) / cm) - 1, c1 = Math.ceil((end - sA) / cm) + 1;
    for (let v = Math.max(0, c0); v <= c1; v++) {
      const x = X(v), five = v % 5 === 0, ten = v % 10 === 0, w = px * (ten ? 0.09 : 0.055), len = ten ? 0.17 : five ? 0.14 : 0.085; c.fillStyle = ten ? G : R; c.fillRect(x - w / 2, 0, w, H * len); c.fillRect(x - w / 2, H * (1 - len), w, H * len);
      if (!v || !five) continue; c.save(); c.translate(x, H / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ten ? G : R; c.font = `800 ${H * (ten ? 0.42 : 0.2)}px ${SERIF}`; c.fillText(String(v), 0, H * 0.015); c.restore();
    }
    for (let i = 0; i < 5; i++) rubbed(c, ctx.rng.next() * W, H * ctx.rng.range(0.25, 0.75), ctx.rng.range(0.5, 1.3) * px, ctx.rng.range(0.15, 0.4) * px, ctx.rng);
    c.restore();
  }
  const st = stations(path, s0, L, 0.025, 0.3), e = path.at(L), post: Station = { p: [e.x + e.tx * 0.5, height(e.x, e.z) + 0.03, e.z + e.tz * 0.5], t: [e.tx, e.tz], s: L + 0.5 }; const wave = new THREE.Vector4(-100, 0, 2.4, 0);
  const m = lineMat(texture(cv, { srgb: false, aniso: 8 }), { base: '#f5d57c', inkA: '#4a4668', inkB: '#d8402c', stain: '#e2b04e', kind: 'cloth', rough: 0.62 }, { uWave: { value: wave } }); const mesh = new THREE.Mesh(ribbon([...st, post], 2.9, { rows, per, s0, thick: 0.05 }), m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'tape'; group.add(mesh);
  // brass ferrule, and the button on a thread one pulls
  const yaw = Math.atan2(-e.tz, e.tx); b.at([e.x + e.tx * 0.75, height(e.x, e.z), e.z + e.tz * 0.75], yaw, () => { b.add(box(0.8, 0.16, 3.1, { bevel: 0.05, grain: 'z' }), 'brass', { at: [0, 0.08, 0] }); for (const z of [-1, 1]) b.add(cyl(0.2, 0.16, 0.07, 14), 'brass.polished', { at: [0, 0.16, z] }); });
  return { wave, length: L };
}

/** Fifteen centimetres of steel, laid over the canyon. */
export function steelRuler(group: THREE.Group, b: Batch): void {
  const ext: Strip = { ...BRIDGE }; const dx = ext.b[0] - ext.a[0], dz = ext.b[1] - ext.a[1], l = Math.hypot(dx, dz), k = 0.42 / l, sl = (ext.hb - ext.ha) / l; ext.a = [ext.a[0] - dx * k, ext.a[1] - dz * k]; ext.b = [ext.b[0] + dx * k, ext.b[1] + dz * k]; ext.ha -= sl * 0.42; ext.hb += sl * 0.42;
  const len = l + 0.84, W = 1024, px = W / len, H = Math.round(2.9 * px); const [cv, c] = canvas(W, H, '#000000'); c.globalCompositeOperation = 'lighter'; const x0 = 0.32 * px, cm = CM * px;
  c.fillStyle = R; for (let i = 0; i <= 28; i++) { const x = x0 + (i / 2) * cm, q = i % 2 === 0 ? 0.2 : 0.11, w = px * (i % 2 ? 0.04 : 0.06); c.fillRect(x - w / 2, 0, w, H * q); c.fillRect(x - w / 2, H * (1 - q * 0.8), w, H * q); }
  for (let i = 1; i <= 14; i++) if (i % 2 === 0) put(c, String(i), x0 + i * cm, H * 0.46, { size: H * 0.2, font: SERIF, weight: 760, color: R, align: 'center' });
  put(c, 'STORT SETT RETT', x0 + 0.6 * cm, H * 0.74, { size: H * 0.13, font: SERIF, weight: 700, color: R, track: 5 });
  const bx = stripBox(ext), pitch = Math.atan2(ext.hb - ext.ha, len), y = (ext.ha + ext.hb) / 2; b.add(box(len, 0.13, 2.94, { bevel: 0.035 }), 'steel', { at: [bx.x, y - 0.075, bx.z], rot: [0, bx.rot, pitch], color: '#c3cad6' });
  const g = printed(len - 0.06, 2.84); const m = new THREE.Mesh(g, lineMat(texture(cv, { srgb: false, aniso: 16 }), { base: '#cfd7e2', inkA: '#3b4364', inkB: '#3b4364', stain: '#93a0b8', kind: 'steel', rough: 0.34, metal: 0.25 })); m.position.set(bx.x, y - 0.006, bx.z); m.rotation.set(0, bx.rot, pitch, 'YXZ'); m.receiveShadow = true; m.name = 'steel-ruler'; group.add(m);
}
/** flat printed face in XZ, x along, with metric aPos */
export function printed(w: number, d: number, nx = 1): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d, nx, 1).rotateX(-Math.PI / 2); const p = g.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { a[i * 2] = p.getX(i); a[i * 2 + 1] = p.getZ(i); } g.setAttribute('aPos', new THREE.BufferAttribute(a, 2)); return g;
}

/** Folding rule in birch: the way up to the stack and the way down again. */
export function foldingRule(group: THREE.Group, b: Batch): void {
  const len = 12.2, W = 2048, px = W / len, H = Math.round(2.9 * px); const [cv, c] = canvas(W, H, '#000000'); c.globalCompositeOperation = 'lighter'; const cm = CM * px;
  for (let i = 0; i <= 19; i++) { const x = i * cm + 0.1 * px, ten = i % 10 === 0, w = px * (ten ? 0.09 : 0.055); c.fillStyle = ten ? G : R; for (const y of [0, 1]) c.fillRect(x - w / 2, y ? H * 0.86 : 0, w, H * 0.14); if (i % 2) continue; put(c, String(80 + i), x, H * 0.62, { size: H * (ten ? 0.34 : 0.24), font: SERIF, weight: 780, align: 'center', color: ten ? G : R }); }
  const m = lineMat(texture(cv, { srgb: false, aniso: 16 }), { base: '#f2d7a4', inkA: '#5a4660', inkB: '#d8402c', stain: '#dcb072', kind: 'wood', rough: 0.5 });
  const lay = (s: Strip, uFrom: number, joint: number): void => {
    const x = stripBox(s), L = x.hx * 2 + 0.3, slope = Math.atan2(s.hb - s.ha, x.hx * 2), y = (s.ha + s.hb) / 2;
    b.at([x.x, y, x.z], [0, x.rot, slope], () => { b.add(box(L, 0.22, 2.92, { bevel: 0.05 }), 'wood.light', { at: [0, -0.125, 0], color: '#dcae70' }); const e = joint * (L / 2 - 0.75); b.add(cyl(0.62, 0.58, 0.07, 24), 'brass', { at: [e, 0.0, 0] }); b.add(cyl(0.2, 0.16, 0.1, 12), 'brass.polished', { at: [e, 0.05, 0] }); });
    const g = printed(L - 0.12, 2.8), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uFrom + (uv.getX(i) * (L - 0.12)) / len); const f = new THREE.Mesh(g, m); f.position.set(x.x, y, x.z); f.rotation.set(0, x.rot, slope, 'YXZ'); f.translateY(-0.01); f.receiveShadow = true; f.name = 'folding-rule'; group.add(f);
  };
  lay(RAMP_IN, 0, 1); lay(RAMP_OUT, 0.3, -1);
}

/** Pink rubber wedge that serves as the stair to the notebook. */
export function wedge(b: Batch): void {
  const x = stripBox(WEDGE), L = x.hx * 2, h = WEDGE.hb - 0.2; b.at([x.x, 0.2, x.z], x.rot, () => { const g = box(L, 1, WEDGE.w, { bevel: 0.05, seg: 6 }); g.warp((p) => { const t = p[0] / L + 0.5; p[1] = (p[1] + 0.5) * Math.max(0.03, h * t); }).smooth(40); b.add(g, 'matte', { color: '#f0988e' }); });
}

/** Masking tape with a warning nobody has obeyed. */
export function maskingTape(group: THREE.Group, rng: Rng): void {
  const path = new Path(paths[2].pts, paths[2].width); let s0 = 14; while (local(ATLAS, path.at(s0).x, path.at(s0).z)[0] < ATLAS.hx + 0.05) s0 += 0.1; const s1 = along(2, CROSSING.x, CROSSING.z) - 4.6, len = s1 - s0, W = 1536, px = W / len, H = Math.round(2.86 * px); const [cv, c] = canvas(W, H); c.fillStyle = '#f0dcb0'; c.fillRect(0, 0, W, H); c.fillStyle = '#e4c88e'; c.fillRect(0, 0, W, H * 0.07); c.fillRect(0, H * 0.93, W, H * 0.07);
  hand(c, 'IKKE RØR!', W * 0.40, H * 0.52, H * 0.32, rng, { color: '#5a5a86', width: H * 0.045 }); hand(c, 'gjelder også deg', W * 0.42, H * 0.82, H * 0.17, rng, { color: '#5a5a86', width: H * 0.022 }); footprints(c, 0, 0, W * 0.4, H, px, rng, 4, (u) => 0.9 - 0.6 * u, '#6f8fe0');
  c.globalCompositeOperation = 'destination-out'; for (const e of [0, W]) { c.beginPath(); c.moveTo(e, -5); for (let k = 0; k <= 9; k++) c.lineTo(e + (e ? -1 : 1) * (k % 2 ? 0.05 : 0.28) * px, (k / 9) * H); c.lineTo(e, H + 10); c.closePath(); c.fill(); }
  const g = ribbon(stations(path, s0, s1, 0.012, 0.35), 2.86, { thick: 0.03 }); const m = new THREE.Mesh(g, paperMat(texture(cv, { aniso: 8 }))); m.receiveShadow = true; m.name = 'masking-tape'; group.add(m);
}

/** Binder's cloth pasted over the covers, so that nobody has to walk on the gilding. */
export function coverStrip(path: Path, s0: number, s1: number, map: THREE.Material): THREE.Mesh { const m = new THREE.Mesh(ribbon(stations(path, s0, s1, 0.012, 0.35), 2.86, { thick: 0.03 }), map); m.receiveShadow = true; m.name = 'cover-strip'; return m; }
export function clothPrint(rng: Rng): THREE.Material {
  const W = 1024, H = 384, [cv, c] = canvas(W, H, '#f4e6c4'), px = W / 8; for (const y of [0.09, 0.91]) { c.strokeStyle = '#d8604a'; c.lineWidth = 9; c.lineCap = 'round'; c.setLineDash([34, 30]); c.beginPath(); c.moveTo(17, y * H); c.lineTo(W, y * H); c.stroke(); } c.setLineDash([]); footprints(c, 0, 0, W, H, px, rng, 2, () => 0.45, '#b7a27a'); return paperMat(texture(cv, { aniso: 8 }));
}

/** Small inked feet, three toes each, wandering along the x axis of a canvas. */
export function footprints(c: Ctx, x0: number, y0: number, w: number, h: number, px: number, rng: Rng, n: number, ink: (u: number) => number, color: string): void {
  c.save(); c.fillStyle = color; for (let i = 0; i < n; i++) {
    const s = 0.13 * px, lane = y0 + h * (0.28 + (0.44 * (i + 0.5)) / n), ph = rng.next() * 9; let side = 1; for (let x = x0 + (0.02 + 0.5 * (i / Math.max(1, n)) * rng.next()) * w; x < x0 + w * 0.98; x += s * 4.2) {
      const u = (x - x0) / w, y = lane + Math.sin(x / (px * 1.5) + ph) * h * 0.06 + side * s * 1.5; c.globalAlpha = Math.min(1, Math.max(0, ink(u))); c.beginPath(); c.ellipse(x, y, s * 0.72, s * 0.6, 0, 0, 7); c.fill(); for (const k of [-1, 0, 1]) { c.beginPath(); c.ellipse(x + s * (1.15 - 0.18 * Math.abs(k)), y + k * s * 0.62, s * 0.34, s * 0.25, k * 0.4, 0, 7); c.fill(); } side = -side; }
  } c.restore();
}
