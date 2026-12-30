/** Things that measure, used as roads: the tailor's tape, the steel ruler, the folding rule, and strips of masking tape. */
import * as THREE from 'three';
import { Batch, box, cyl, type V3 } from '@/kit';
import type { Rng } from '@/core/rng';
import { Path } from '@/sim/path';
import type { ArtContext } from '../types';
import { BRIDGE, RAMP_IN, RAMP_OUT, WEDGE, height, paths, stripBox, type Strip } from './land';
import { CM, SANS, SERIF, canvas, hand, lineMat, paperMat, put, texture, type Ctx } from './print';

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
/** The tailor's tape: 165 cm of oilcloth, counting down to the lamp. */
export function tailorsTape(ctx: ArtContext, group: THREE.Group, b: Batch): { wave: THREE.Vector4; length: number } {
  const path = new Path(paths[1].pts, paths[1].width), L = path.length, hang = 9.5, s0 = -hang, tot = L + hang + 0.5, rows = 3, per = tot / rows, W = 4096, px = W / per, H = Math.round(2.9 * px); const [cv, c] = canvas(W, H * rows, '#000000'); c.globalCompositeOperation = 'lighter';
  const cm = CM, end = L + 0.5; // figures count the distance left to the brass end
  for (let r = 0; r < rows; r++) {
    c.save(); c.beginPath(); c.rect(0, r * H, W, H); c.clip(); c.translate(0, r * H); const sA = s0 + r * per; const X = (cmv: number): number => (end - cmv * cm - sA) * px;
    const c0 = Math.floor((end - sA - per) / cm) - 1, c1 = Math.ceil((end - sA) / cm) + 1; const lw = px * 0.028;
    for (let v = Math.max(0, c0); v <= c1; v++) {
      const x = X(v); for (let k = 0; k < 10; k++) { const xx = x - (k / 10) * cm * px, len = k === 0 ? 0.15 : k === 5 ? 0.115 : 0.07; c.fillStyle = v % 10 === 0 && k === 0 ? G : R; c.fillRect(xx - lw / 2, H * 0.045, lw, H * len); c.fillRect(xx - lw / 2, H * (0.955 - len), lw, H * len); }
      if (v === 0) continue; const ten = v % 10 === 0; c.save(); c.translate(x + (ten ? 0 : cm * px * 0), H / 2); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (ten) { c.fillStyle = G; c.font = `700 ${H * 0.24}px ${SERIF}`; c.fillText(String(v), 0, H * 0.01); } else if (v % 10 !== 1 && v % 10 !== 9) { c.fillStyle = R; c.font = `600 ${H * 0.095}px ${SANS}`; c.fillText(String(v), 0, H * 0.255); c.rotate(Math.PI); c.fillText(String(v), 0, H * 0.255); }
      c.restore();
    }
    c.fillStyle = R; c.fillRect(0, H * 0.018, W, H * 0.012); c.fillRect(0, H * 0.97, W, H * 0.012);
    for (let i = 0; i < 26; i++) { const x = ctx.rng.next() * W, y = ctx.rng.next() * H, q = (0.1 + ctx.rng.next() ** 3 * 0.8) * px; const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(0,0,130,1)'); g.addColorStop(0.75, 'rgba(0,0,90,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
    c.restore();
  }
  const st = stations(path, 0, L, 0.025, 0.3); // hanging over the front edge
  const q0 = path.at(0), ox = -q0.tx, oz = -q0.tz; const pre: Station[] = []; const r = 0.75, arc = (Math.PI / 2) * r; for (let i = 0; i <= 26; i++) { const d = hang * (1 - i / 26); if (d < 0.02) break; let f: number, y: number, a: number; if (d < arc) { a = d / r; f = Math.sin(a) * r; y = -(1 - Math.cos(a)) * r; } else { a = Math.PI / 2; f = r + 0.12 * Math.sin((d - arc) * 0.35); y = -r - (d - arc); } pre.push({ p: [q0.x + ox * f, y + 0.03, q0.z + oz * f], t: [q0.tx, q0.tz], n: [ox * Math.sin(a), Math.cos(a), oz * Math.sin(a)], s: -d }); }
  const e = path.at(L), post: Station = { p: [e.x + e.tx * 0.5, height(e.x, e.z) + 0.03, e.z + e.tz * 0.5], t: [e.tx, e.tz], s: L + 0.5 }; const wave = new THREE.Vector4(-100, 0, 2.4, 0);
  const m = lineMat(texture(cv, { srgb: false, aniso: 8 }), { base: '#e8d38f', inkA: '#29231f', inkB: '#a82a1d', stain: '#8d6b35', kind: 'cloth', rough: 0.62 }, { uWave: { value: wave } }); const mesh = new THREE.Mesh(ribbon([...pre, ...st, post], 2.9, { rows, per, s0, thick: 0.05 }), m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'tape'; group.add(mesh);
  // brass ferrule, and the button on a thread one pulls
  const yaw = Math.atan2(-e.tz, e.tx); b.at([e.x + e.tx * 0.75, height(e.x, e.z), e.z + e.tz * 0.75], yaw, () => { b.add(box(0.72, 0.11, 3.06, { bevel: 0.04, grain: 'z' }), 'brass', { at: [0, 0.055, 0] }); for (const z of [-1.1, 0, 1.1]) b.add(cyl(0.12, 0.1, 0.05, 10), 'brass.polished', { at: [0, 0.11, z] }); });
  return { wave, length: L };
}

/** Fifteen centimetres of steel, engraved to the half millimetre, laid over the canyon. */
export function steelRuler(group: THREE.Group, b: Batch, rng: Rng): void {
  const ext: Strip = { ...BRIDGE }; const dx = ext.b[0] - ext.a[0], dz = ext.b[1] - ext.a[1], l = Math.hypot(dx, dz), k = 0.42 / l, sl = (ext.hb - ext.ha) / l; ext.a = [ext.a[0] - dx * k, ext.a[1] - dz * k]; ext.b = [ext.b[0] + dx * k, ext.b[1] + dz * k]; ext.ha -= sl * 0.42; ext.hb += sl * 0.42;
  const len = l + 0.84, W = 2048, px = W / len, H = Math.round(2.9 * px); const [cv, c] = canvas(W, H, '#000000'); c.globalCompositeOperation = 'lighter'; const x0 = 0.32 * px, cm = CM * px, lw = Math.max(1.6, px * 0.012);
  c.fillStyle = R; for (let i = 0; i <= 14 * 10; i++) { const x = x0 + (i / 10) * cm, q = i % 10 === 0 ? 0.24 : i % 5 === 0 ? 0.18 : 0.115; c.fillRect(x - lw / 2, 0, lw, H * q); } for (let i = 0; i <= 14 * 20; i++) { const x = x0 + (i / 20) * cm, q = i % 20 === 0 ? 0.2 : i % 10 === 0 ? 0.15 : i % 2 === 0 ? 0.09 : 0.06; c.fillRect(x - lw * 0.4, H * (1 - q), lw * 0.8, H * q); }
  c.textAlign = 'center'; for (let i = 1; i <= 14; i++) { c.font = `600 ${H * 0.13}px ${SANS}`; c.fillText(String(i), x0 + i * cm, H * 0.36); }
  put(c, 'RUSTFRITT · STORT SETT', x0 + 0.3 * cm, H * 0.60, { size: H * 0.1, font: SANS, weight: 600, color: R, track: 6 }); put(c, '1/2 mm', x0 + 0.3 * cm, H * 0.74, { size: H * 0.07, font: SANS, weight: 600, color: R, track: 3 }); put(c, 'KONTROLLERT AV Å.', W - x0, H * 0.60, { size: H * 0.075, font: SANS, weight: 600, color: R, track: 4, align: 'right' });
  for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(0,0,${rng.int(30, 120)},1)`; c.lineWidth = rng.range(0.6, 1.8); const x = rng.next() * W, y = rng.next() * H, a = rng.range(-0.25, 0.25); const q = rng.range(20, 260); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + q * 0.5, y + a * q * 0.5 + rng.range(-6, 6), x + q, y + a * q); c.stroke(); }
  const bx = stripBox(ext), pitch = Math.atan2(ext.hb - ext.ha, len), y = (ext.ha + ext.hb) / 2; b.add(box(len, 0.13, 2.94, { bevel: 0.035 }), 'steel', { at: [bx.x, y - 0.075, bx.z], rot: [0, bx.rot, pitch], tex: 1.4, wear: -0.2 });
  const g = printed(len - 0.06, 2.84); const m = new THREE.Mesh(g, lineMat(texture(cv, { srgb: false, aniso: 16 }), { base: '#b9bdc2', inkA: '#15161a', inkB: '#15161a', stain: '#6d5a48', kind: 'steel', rough: 0.3, metal: 1 })); m.position.set(bx.x, y - 0.006, bx.z); m.rotation.set(0, bx.rot, pitch, 'YXZ'); m.receiveShadow = true; m.name = 'steel-ruler'; group.add(m);
}
/** flat printed face in XZ, x along, with metric aPos */
export function printed(w: number, d: number, nx = 1): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d, nx, 1).rotateX(-Math.PI / 2); const p = g.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { a[i * 2] = p.getX(i); a[i * 2 + 1] = p.getZ(i); } g.setAttribute('aPos', new THREE.BufferAttribute(a, 2)); return g;
}

/** Folding rule in birch: the way up to the stack and the way down again. */
export function foldingRule(group: THREE.Group, b: Batch, rng: Rng): void {
  const W = 2048, len = 9.4, px = W / len, H = Math.round(2.9 * px); const [cv, c] = canvas(W, H, '#000000'); c.globalCompositeOperation = 'lighter'; const cm = CM * px, lw = Math.max(2, px * 0.02);
  for (let i = 0; i <= 150; i++) { const x = (i / 10) * cm + 0.1 * px, q = i % 10 === 0 ? 0.2 : i % 5 === 0 ? 0.15 : 0.09; c.fillStyle = i % 100 === 0 ? G : R; c.fillRect(x - lw / 2, 0, lw, H * q); c.fillRect(x - lw / 2, H * (1 - q), lw, H * q); }
  c.textAlign = 'center'; for (let i = 1; i <= 15; i++) { const ten = i % 10 === 0; c.fillStyle = ten ? G : R; c.font = `700 ${H * (ten ? 0.15 : 0.11)}px ${SANS}`; for (const y of [0.36, 0.72]) c.fillText(String(ten ? 80 + i : i), 0.1 * px + i * cm, H * y); }
  for (let i = 0; i < 40; i++) { const x = rng.next() * W, y = rng.next() < 0.5 ? rng.next() * H * 0.1 : H - rng.next() * H * 0.1, q = rng.range(10, 90); const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(0,0,220,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  const m = lineMat(texture(cv, { srgb: false, aniso: 16 }), { base: '#e6c48e', inkA: '#3a2c20', inkB: '#a5281c', stain: '#b98b52', kind: 'wood', rough: 0.42 });
  const lay = (s: Strip, uFrom: number, joint: number): void => {
    const x = stripBox(s), L = x.hx * 2 + 0.3, slope = Math.atan2(s.hb - s.ha, x.hx * 2), y = (s.ha + s.hb) / 2; const at = (u: number, h: number, v: number): V3 => [u, h, v];
    b.at([x.x, y, x.z], [0, x.rot, slope], () => {
      b.add(box(L, 0.2, 2.92, { bevel: 0.06 }), 'wood.light', { at: at(0, -0.115, 0), color: '#d9b680' }); // hinge: brass plates, rivets
      for (const e of joint ? [joint] : []) { b.add(box(1.1, 0.05, 1.5, { bevel: 0.02 }), 'brass', { at: at(e * (L / 2 - 0.85), 0.005, 0) }); for (const [p, q] of [[-0.35, -0.45], [0.35, 0.45], [-0.35, 0.45], [0.35, -0.45]]) b.add(cyl(0.1, 0.07, 0.05, 10), 'brass.polished', { at: at(e * (L / 2 - 0.85) + p, 0.03, q) }); b.add(cyl(0.3, 0.26, 0.07, 18), 'brass', { at: at(e * (L / 2 - 0.85), 0.03, 0) }); }
    });
    const g = printed(L - 0.12, 2.8); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uFrom + (uv.getX(i) * (L - 0.12)) / len); const f = new THREE.Mesh(g, m); f.position.set(x.x, y, x.z); f.rotation.set(0, x.rot, slope, 'YXZ'); f.translateY(-0.01); f.receiveShadow = true; f.name = 'folding-rule'; group.add(f);
  };
  lay(RAMP_IN, 0, 1); lay(RAMP_OUT, 0.12, -1);
}

/** Pink-grey rubber wedge that serves as the stair to the notebook. */
export function wedge(b: Batch): void {
  const x = stripBox(WEDGE), L = x.hx * 2, h = WEDGE.hb - 0.2; b.at([x.x, 0.2, x.z], x.rot, () => { const g = box(L, 1, WEDGE.w, { bevel: 0.05, seg: 6 }); g.warp((p) => { const t = p[0] / L + 0.5; p[1] = (p[1] + 0.5) * Math.max(0.03, h * t); }).smooth(40); b.add(g, 'leather', { color: '#b98f86', tex: 0.6, wear: -0.6 }); });
}

/** Crêpe masking tape with a pencilled warning nobody has obeyed. */
export function maskingTape(group: THREE.Group, rng: Rng): void {
  const path = new Path(paths[2].pts, paths[2].width); const s0 = 27.5, s1 = 41.6, len = s1 - s0, W = 2048, px = W / len, H = Math.round(2.86 * px); const [cv, c] = canvas(W, H); c.fillStyle = '#d9c49a'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { const y = rng.next() * H, x = rng.next() * W; c.fillStyle = rng.chance(0.5) ? 'rgba(120,90,50,0.05)' : 'rgba(255,245,220,0.10)'; c.fillRect(x, 0, rng.range(1, 3), H); void y; }
  c.save(); c.translate(W * 0.62, H * 0.5); c.rotate(Math.PI); hand(c, 'IKKE RØR!', -W * 0.15, -H * 0.02, H * 0.25, rng, { color: '#75694f', width: H * 0.026 }); hand(c, 'gjelder også deg', -W * 0.13, H * 0.3, H * 0.15, rng, { color: '#75694f', width: H * 0.015 }); c.restore();
  footprints(c, 0, 0, W, H, px, rng, 34, (u) => 0.34 * (1 - u) + 0.08, '#4a68b0'); footprints(c, 0, 0, W, H, px, rng, 20, () => 0.16, '#5b4630');
  c.globalCompositeOperation = 'destination-out'; for (const e of [0, W]) { c.beginPath(); c.moveTo(e, -5); let y = -5; while (y < H + 10) { c.lineTo(e + (e ? -1 : 1) * rng.range(4, 26), y); y += rng.range(5, 22); } c.lineTo(e, H + 10); c.closePath(); c.fill(); }
  const g = ribbon(stations(path, s0, s1, 0.012, 0.35), 2.86, { thick: 0.03 }); const m = new THREE.Mesh(g, paperMat(texture(cv, { aniso: 8 }), { cut: true, rough: 0.74, tooth: 1.8 })); m.receiveShadow = true; m.name = 'masking-tape'; group.add(m);
}

/** Binder's cloth pasted over the covers, so that nobody has to walk on the gilding. */
export function coverStrip(path: Path, s0: number, s1: number, map: THREE.Material): THREE.Mesh { const m = new THREE.Mesh(ribbon(stations(path, s0, s1, 0.012, 0.35), 2.86, { thick: 0.03 }), map); m.receiveShadow = true; m.name = 'cover-strip'; return m; }
export function clothPrint(rng: Rng): THREE.Material {
  const W = 1024, H = 384, [cv, c] = canvas(W, H, '#d8c7a0'), px = W / 8; for (let x = 0; x < W; x += 3) { c.fillStyle = `rgba(90,66,36,${0.03 + 0.07 * rng.next()})`; c.fillRect(x, 0, 1, H); } for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(255,248,226,${0.04 + 0.10 * rng.next()})`; c.fillRect(0, y, W, 1); }
  for (const y of [0.075, 0.925]) { c.strokeStyle = 'rgba(122,42,44,0.75)'; c.lineWidth = 3.4; c.setLineDash([13, 8]); c.beginPath(); c.moveTo(0, y * H); c.lineTo(W, y * H); c.stroke(); } c.setLineDash([]); footprints(c, 0, 0, W, H, px, rng, 16, () => 0.18, '#5b4630');
  return paperMat(texture(cv, { aniso: 8 }), { rough: 0.85, tooth: 1.6 });
}

/** Six little inked feet at a time, along the x axis of a canvas. */
export function footprints(c: Ctx, x0: number, y0: number, w: number, h: number, px: number, rng: Rng, n: number, ink: (u: number) => number, color: string): void {
  c.save(); c.fillStyle = c.strokeStyle = color; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { // one animal: a wandering lane
    const s = rng.range(0.05, 0.13) * px, u0 = rng.next(), len = rng.range(0.1, 0.35), lane = y0 + h * (0.5 + 0.3 * rng.gauss() * 0.6), ph = rng.next() * 9; let x = x0 + u0 * w, side = 1; while (x < x0 + Math.min(1, u0 + len) * w) { const u = (x - x0) / w; const y = lane + Math.sin(x / (px * 1.3) + ph) * h * 0.07; if (y > y0 + h * 0.03 && y < y0 + h * 0.97) { c.globalAlpha = Math.min(1, Math.max(0, ink(u) * rng.range(0.4, 1.1))); for (const k of [-1, 0, 1]) { const a = side * (0.6 + 0.25 * k), X = x + k * s * 1.5, Y = y + side * s * (1.6 + 0.4 * Math.abs(k)); c.lineWidth = s * 0.32; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * s * 0.9, Y + Math.sin(a) * s * 0.9); c.stroke(); } } side = -side; x += s * 2.1; }
  } c.restore();
}
