/** Mud, lime and palm wood: the houses, their wind towers, and the star tower: once a dovecote, until something better moved in on the top. */
import * as THREE from 'three';
import { Batch, Geo, ball, box, cyl, extrude, faceStone, lathe, log, ring, sheet, tube, type V2, type V3 } from '@/kit';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { clamp, lerp, noise2, smooth } from '@/core/math';
import { DOVECOTE, HOUSES, LAMP, ground, type Site } from './land';
import { cap, rbox, skin, smaxd, smin, type Sdf } from './sdf';

export const MUD = '#dba878', MUD_DARK = '#c08558', LIME = '#f1e6d2', INDIGO = '#2c3f82', WOOD = '#8d6b4a';
export const lin = (s: string): V3 => new THREE.Color(s).toArray() as V3, mixv = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------------------------------------------------------------- adobe
/** one block of a house: centre x z, half size, top of the parapet */
interface Block { x: number; z: number; hx: number; hz: number; h: number; dome?: number; horns?: boolean }
/** an opening: on which side it sits, where along it, sill, width, height */
interface Hole { side: 'z' | '-z' | 'x' | '-x'; at: number; off: number; y: number; w: number; h: number; arch?: boolean; kind: 'door' | 'window' | 'slit'; color?: string; lit?: boolean; trim?: boolean }
interface House { blocks: Block[]; holes: Hole[]; wash?: string; foot?: string; stair?: { x: number; z: number; dir: 1 | -1; n: number; h: number }; sink?: number }
export const PARAPET = 0.34;
export function adobe(b: Batch, o: House): void {
  const lip = 0.13, B = o.blocks; const sink = o.sink ?? 0.5;
  const f: Sdf = (x, y, z) => {
    let d = 9; for (const q of B) { const away = Math.max(Math.abs(x - q.x) - q.hx, Math.abs(z - q.z) - q.hz, y - q.h - (q.dome ?? 0) - 0.4); if (away > 0.45) { d = Math.min(d, away); continue; } const k = 0.035 * y, w = 0.03 * Math.sin(x * 1.7 + z * 2.3 + y * 1.1); let e = rbox(x - q.x, y - (q.h - sink) / 2, z - q.z, q.hx - k + w, (q.h + sink) / 2, q.hz - k + w, 0.16); const pit = rbox(x - q.x, y - q.h, z - q.z, q.hx - k - 0.26, PARAPET, q.hz - k - 0.26, 0.10); e = smaxd(e, -pit, 0.10); if (q.horns) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = q.x + sx * (q.hx - k - 0.15), cz = q.z + sz * (q.hz - k - 0.15); e = smin(e, cap(x, y, z, [cx, q.h - 0.12, cz], [cx, q.h + 0.30, cz], 0.17, 0.05), 0.16); } if (q.dome) { const r = q.dome, dy = y - (q.h - PARAPET); e = smin(e, dy < -0.2 ? 9 : Math.hypot(x - q.x, dy * 0.92, z - q.z) - r, 0.14); } d = smin(d, e, 0.16); }
    if (o.stair) { const s = o.stair, t = clamp(((x - s.x) * s.dir) / (s.n * 0.3), 0, 1), top = Math.floor(t * s.n - 1e-6) / s.n * s.h + 0.16; d = Math.min(d, Math.max(rbox(x - (s.x + s.dir * s.n * 0.15), y - s.h / 2, z - s.z, s.n * 0.15, s.h, 0.38, 0.05), y - top)); }
    if (d > -0.7 && d < 0.6) for (const q of o.holes) { const u = q.side === 'z' || q.side === '-z' ? x - q.at : z - q.at, v = q.side === 'z' ? z - q.off : q.side === '-z' ? q.off - z : q.side === 'x' ? x - q.off : q.off - x; const cy = q.y + q.h / 2; if (Math.abs(u) > q.w / 2 + 0.12 || Math.abs(v) > 0.40 || Math.abs(y - cy) > q.h / 2 + 0.12) continue; let e = rbox(u, y - cy, v, q.w / 2, q.h / 2, 0.26, 0.04); if (q.arch) e = Math.max(e, y > q.y + q.h - q.w / 2 ? Math.hypot(u, y - (q.y + q.h - q.w / 2)) - q.w / 2 : -9); d = smaxd(d, -e, 0.05); }
    return d;
  };
  let lo: V3 = [9, 0, 9], hi: V3 = [-9, 0, -9]; for (const q of B) { lo = [Math.min(lo[0], q.x - q.hx), -sink, Math.min(lo[2], q.z - q.hz)]; hi = [Math.max(hi[0], q.x + q.hx), Math.max(hi[1], q.h + (q.dome ? q.dome + 0.1 : 0.4)), Math.max(hi[2], q.z + q.hz)]; } if (o.stair) { const e = o.stair.x + o.stair.dir * o.stair.n * 0.3; lo[0] = Math.min(lo[0], e, o.stair.x); hi[0] = Math.max(hi[0], e, o.stair.x); lo[2] = Math.min(lo[2], o.stair.z - 0.4); hi[2] = Math.max(hi[2], o.stair.z + 0.4); }
  const g = skin(f, [lo[0] - 0.25, lo[1], lo[2] - 0.25], [hi[0] + 0.25, hi[1] + 0.1, hi[2] + 0.25], 0.14); const wash = lin(o.wash ?? MUD), foot = lin(o.foot ?? MUD_DARK), lime = lin(LIME);
  g.paint((x, y, z) => { const n = noise2(x * 1.3 + 7, y * 1.3 + z * 1.7) - 0.5; let c = mixv(foot, wash, smooth(0.40, 0.50, y + n * 0.45)); let t = 0; for (const q of o.holes) if (q.trim !== false && q.kind !== 'slit') { const u = q.side === 'z' || q.side === '-z' ? x - q.at : z - q.at, v = q.side === 'z' ? z - q.off : q.side === '-z' ? q.off - z : q.side === 'x' ? x - q.off : q.off - x; if (Math.abs(v) < 0.45) t = Math.max(t, smooth(0.20, 0.11, Math.max(Math.abs(u) - q.w / 2, Math.abs(y - q.y - q.h / 2) - q.h / 2))); } c = mixv(c, lime, t * 0.92); return c; });
  b.add(g, 'plaster', { color: '#ffffff', jitter: 0, wear: 0 });
  // what goes into the openings
  for (const q of o.holes) { const yaw = q.side === 'z' ? 0 : q.side === 'x' ? Math.PI / 2 : q.side === '-z' ? Math.PI : -Math.PI / 2, p: V3 = q.side === 'z' || q.side === '-z' ? [q.at, q.y, q.off] : [q.off, q.y, q.at]; b.at(p, yaw, () => {
    if (q.kind === 'door') { const c = q.color ?? INDIGO, n = 4; for (let k = 0; k < n; k++) b.add(box(q.w / n - 0.01, q.h, 0.06, { grain: 'y', bevel: 0.012 }), 'wood.paint', { at: [(-0.5 + (k + 0.5) / n) * q.w, q.h / 2, -0.17], color: c }); for (const y of [0.22, 0.78]) b.add(box(q.w - 0.06, 0.09, 0.05, { bevel: 0.01 }), 'wood.paint', { at: [0, y * q.h, -0.12], color: c }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.add(ball(0.025, 8), 'brass', { at: [(i - 1) * q.w * 0.3, q.h * (0.22 + j * 0.56), -0.09] }); b.add(ring(0.055, 0.012, 12, 5).rot(1.4, 0, 0), 'brass', { at: [q.w * 0.28, q.h * 0.48, -0.10] }); b.add(box(q.w + 0.3, 0.10, 0.36, { bevel: 0.03 }), 'sandstone', { at: [0, -0.03, 0.10] }); }
    else if (q.kind === 'window') { b.add(box(q.w, q.h, 0.03), 'glow.paper', { at: [0, q.h / 2, -0.21], color: '#ffb866' }); const c = q.color ?? WOOD; for (const x of [-1, 1]) b.add(box(0.05, q.h, 0.06, { grain: 'y' }), 'wood.paint', { at: [x * (q.w / 2 - 0.03), q.h / 2, -0.13], color: c }); const m = Math.max(2, Math.round(q.w / 0.22)); for (let k = -m; k <= m; k++) for (const s of [-1, 1]) { const x0 = (k / m) * q.w * 0.9, x1 = x0 + s * q.h; const cl = (x: number): number => clamp(x, -q.w / 2, q.w / 2), y = (x: number): number => ((x - x0) / (x1 - x0)) * q.h; const a = cl(x0), e = cl(x1); if (Math.abs(a - e) < 0.05) continue; b.add(tube([[a, y(a), -0.15 + s * 0.008], [e, y(e), -0.15 + s * 0.008]], 0.022, { around: 4, smooth: false, caps: false }), 'wood.paint', { color: c }); } }
    else b.add(box(q.w, q.h, 0.02), 'matte', { at: [0, q.h / 2, -0.24], color: '#20140e' });
  }); }
  // poles that hold the roof up, and spouts that hope for rain
  for (const q of B) if (q.h > 1.6) for (const s of [1, -1]) { const n = Math.max(2, Math.round(q.hx * 1.7)); for (let k = 0; k < n; k++) { const x = q.x + (-1 + (2 * (k + 0.5)) / n) * (q.hx - 0.25), z = q.z + s * (q.hz - q.h * 0.035), y = q.h - PARAPET - 0.22; if (f(x, y, z - s * 0.12) > 0.02 || f(x, y, z + s * 0.16) < 0) continue; b.add(log(0.5, 0.055, 0.05, { rng: b.rng, around: 7 }).rot(0, Math.PI / 2, 0), 'bark', { at: [x, y, z + s * 0.02], color: '#a07f5b' }); } }
  void lip;
}
/** where blue fire burns: [x, y, z, height] (starfire.ts). Filled in as the towers are built */
export const FIRES: [number, number, number, number][] = [];
/** A wind tower: catches the breeze at the top and sends it down into the cool room. Foot at y = 0. */
export function windTower(b: Batch, w: number, h: number, o: { wash?: string; band?: string } = {}): void {
  const c = o.wash ?? MUD, L = 1.75, y1 = h - L, t = w * 0.92, S = 'plaster'; const lime = o.band ?? LIME;
  b.add(box(w, y1 + 0.4, w, { bevel: 0.05, taper: 0.94, grain: 'y', wobble: 0.01, rng: b.rng }), S, { at: [0, (y1 - 0.4) / 2, 0], color: c }); b.add(box(t + 0.16, 0.16, t + 0.16, { bevel: 0.04 }), S, { at: [0, y1, 0], color: lime });
  b.add(box(t - 0.34, L, t - 0.34), 'matte', { at: [0, y1 + L / 2, 0], color: '#1d130e' }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(box(0.2, L, 0.2, { bevel: 0.035, grain: 'y' }), S, { at: [x * (t / 2 - 0.10), y1 + L / 2, z * (t / 2 - 0.10)], color: c });
  for (let k = 0; k < 4; k++) b.at([0, y1 + 0.06, 0], (k * Math.PI) / 2, () => { const n = 3, g = (t - 0.4) / n; for (let i = 1; i < n; i++) b.add(box(0.085, L - 0.1, 0.2, { bevel: 0.02, grain: 'y' }), S, { at: [-t / 2 + 0.2 + i * g, L / 2, t / 2 - 0.12], color: c }); for (let i = 0; i < n; i++) { const a: V2[] = [[-g / 2, 0.34], [-g / 2, 0]]; for (let q = 0; q <= 6; q++) { const f = (q / 6) * Math.PI; a.push([-Math.cos(f) * (g / 2 - 0.045), Math.sin(f) * (g / 2 - 0.02) + 0.02]); } a.push([g / 2, 0], [g / 2, 0.34]); b.add(extrude(a.reverse(), 0.14, { bevel: 0.01 }), S, { at: [-t / 2 + 0.2 + (i + 0.5) * g, L - 0.42, t / 2 - 0.12], color: lime }); } });
  b.add(box(t + 0.10, 0.18, t + 0.10, { bevel: 0.04 }), S, { at: [0, h - 0.02, 0], color: c }); b.add(box(t + 0.24, 0.12, t + 0.24, { bevel: 0.035 }), S, { at: [0, h + 0.12, 0], color: lime }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(lathe([[0.11, 0], [0.09, 0.12], [0.03, 0.30], [0, 0.32]], 9), S, { at: [x * t * 0.46, h + 0.17, z * t * 0.46], color: lime });
  // a bowl of gold on the roof. What burns in it came down with the star and has not gone out since
  b.add(lathe([[0.10, 0], [0.16, 0.02], [0.11, 0.10], [0.14, 0.18], [0.36, 0.34], [0.43, 0.46], [0.38, 0.46], [0.24, 0.34], [0, 0.30]], 20, { bevel: 0.01 }), 'gold', { at: [0, h + 0.17, 0], color: '#f0bd50', jitter: 0 }); { const p = b.point([0, h + 0.50, 0]); FIRES.push([p[0], p[1], p[2], 0.95]); }
  for (const y of [y1 - 0.35, y1 * 0.55]) for (const s of [-1, 1]) { b.add(log(w + 0.75, 0.042, 0.036, { rng: b.rng, around: 6 }), 'bark', { at: [0, y, s * w * 0.27], color: '#a07f5b' }); b.add(log(w + 0.75, 0.042, 0.036, { rng: b.rng, around: 6 }).rot(0, Math.PI / 2, 0), 'bark', { at: [s * w * 0.27, y + 0.11, 0], color: '#a07f5b' }); }
}


export function houses(b: Batch): void {
  FIRES.length = 0;
  const site = (s: Site, y: number, fn: () => void): void => { b.at([s.x, y, s.z], s.rot, fn); };
  // the saffron house: shop below, sleeping terrace above
  site(HOUSES.saffron, 0.36, () => {
    adobe(b, { wash: '#e6bd84', foot: '#c08a58', blocks: [{ x: -0.95, z: -0.1, hx: 1.5, hz: 1.75, h: 3.05, horns: true }, { x: 1.35, z: 0.05, hx: 1.15, hz: 1.65, h: 2.0 }], stair: { x: 4.05, z: 1.2, dir: -1, n: 7, h: 1.72 },
      holes: [{ side: 'z', at: -1.55, off: 1.65, y: 0.02, w: 0.78, h: 1.45, arch: true, kind: 'door' }, { side: 'z', at: -0.45, off: 1.62, y: 0.75, w: 0.62, h: 0.7, kind: 'window' }, { side: 'z', at: 1.35, off: 1.68, y: 0.55, w: 1.1, h: 0.9, arch: true, kind: 'window' }, { side: 'z', at: -1.4, off: 1.58, y: 1.95, w: 0.42, h: 0.55, arch: true, kind: 'window' }, { side: 'z', at: -0.5, off: 1.58, y: 1.95, w: 0.42, h: 0.55, arch: true, kind: 'window' }, { side: 'x', at: 0.35, off: 0.47, y: 2.0, w: 0.6, h: 0.72, kind: 'door', color: '#7a4a34' }, { side: '-x', at: 0.2, off: -2.42, y: 1.7, w: 0.42, h: 0.6, arch: true, kind: 'window' }] });
    b.at([-1.75, 2.6, -1.15], () => windTower(b, 0.98, 3.0, { wash: '#e6bd84' }));
  });
  // the dyer: whitewashed, because someone has to be
  site(HOUSES.dyer, 0.52, () => adobe(b, { wash: '#f8f4ec', foot: '#d9bd9a', blocks: [{ x: 0.35, z: -0.05, hx: 1.75, hz: 1.55, h: 2.45, horns: true }, { x: -1.55, z: 0.25, hx: 0.6, hz: 1.2, h: 1.55 }], holes: [{ side: 'z', at: 1.15, off: 1.45, y: 0.02, w: 0.74, h: 1.36, kind: 'door' }, { side: 'z', at: 0.0, off: 1.45, y: 0.8, w: 0.56, h: 0.62, arch: true, kind: 'window', color: INDIGO }, { side: 'x', at: -0.1, off: 2.02, y: 0.9, w: 0.5, h: 0.6, arch: true, kind: 'window', color: INDIGO }] }));
  // over the cistern
  site(HOUSES.well, 0.42, () => { adobe(b, { wash: '#f5eee0', foot: '#cfab84', blocks: [{ x: 0, z: 0, hx: 1.2, hz: 1.2, h: 1.35 }], holes: [{ side: 'z', at: 0.1, off: 1.16, y: -0.02, w: 0.8, h: 1.02, arch: true, kind: 'slit' }] }); b.at([-0.1, 0.95, -0.25], () => windTower(b, 1.02, 4.4, { wash: '#eadcc2', band: '#fbf4e4' })); });
  // two at the back
  site(HOUSES.back1, 1.05, () => adobe(b, { wash: '#e0a877', blocks: [{ x: -0.55, z: 0, hx: 1.6, hz: 1.75, h: 2.7, dome: 1.12 }, { x: 1.5, z: 0.15, hx: 0.8, hz: 1.5, h: 1.95 }], holes: [{ side: 'z', at: -0.55, off: 1.66, y: 0.02, w: 0.76, h: 1.4, arch: true, kind: 'door', color: '#3c6a6a' }, { side: 'z', at: -1.55, off: 1.66, y: 0.9, w: 0.42, h: 0.6, arch: true, kind: 'window' }, { side: 'z', at: 0.42, off: 1.66, y: 0.9, w: 0.42, h: 0.6, arch: true, kind: 'window' }, { side: 'z', at: 1.55, off: 1.6, y: 0.8, w: 0.5, h: 0.5, kind: 'window' }] }));
  site(HOUSES.back2, 1.5, () => { adobe(b, { wash: '#e3b27e', blocks: [{ x: 0, z: 0, hx: 1.75, hz: 1.55, h: 3.1, horns: true }], holes: [{ side: 'z', at: -0.7, off: 1.44, y: 1.05, w: 0.7, h: 1.25, arch: true, kind: 'door', color: '#9a4a34' }, { side: 'z', at: 0.75, off: 1.44, y: 1.6, w: 0.5, h: 0.62, arch: true, kind: 'window' }] }); b.at([0.85, 2.7, -0.6], () => windTower(b, 1.0, 3.3, { wash: '#e3b27e' })); });
  // the dune is moving in; the tenant has moved out, and somebody else has moved in upstairs: the tower on the roof is in gates.ts
  site(HOUSES.swallowed, 1.55, () => { adobe(b, { wash: '#dba673', blocks: [{ x: 0, z: 0, hx: 1.6, hz: 1.5, h: 3.0 }], holes: [{ side: '-x', at: 0.3, off: -1.5, y: 0.7, w: 0.7, h: 1.3, kind: 'door', color: '#7f8d6a' }, { side: 'z', at: -0.5, off: 1.4, y: 1.35, w: 0.8, h: 0.8, arch: true, kind: 'window' }, { side: 'x', at: 0.35, off: 1.5, y: 1.25, w: 0.8, h: 0.95, arch: true, kind: 'window' }] }); });
}

// ---------------------------------------------------------------- the star tower
const G0 = ground(LAMP.x, LAMP.z) - 0.08, FL = LAMP.y - G0;                                 // height of the star's place over the foot
/** how far above def.lamp the heart of the star hangs (view/hearth SPOTS.oasis) */
const CROWN_LIFT = 0.3;
export interface Hole3 { m: THREE.Matrix4; order: number }
/** Mud drum with real pigeon holes: every hole is a wall panel with an opening, bent round the tower. */
function drum(b: Batch, r0: number, r1: number, y0: number, rows: number, n: number, holes: Hole3[], wash: V3): void {
  const rh = 0.56, hw = 0.115, hh = 0.30, P = 0.16; for (let j = 0; j < rows; j++) {
    const y = y0 + j * rh, ra = lerp(r0, r1, j / rows), rb = lerp(r0, r1, (j + 1) / rows), da = (Math.PI * 2) / n, w = ra * da; const h: V2[] = []; h.push([-hw, 0.15], [hw, 0.15], [hw, 0.15 + hh - hw]); for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; h.push([Math.cos(a) * hw, 0.15 + hh - hw + Math.sin(a) * hw]); } h.push([-hw, 0.15 + hh - hw]);
    for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) * da; const g = extrude([[-w / 2 - 0.002, 0], [w / 2 + 0.002, 0], [w / 2 + 0.002, rh], [-w / 2 - 0.002, rh]], P, { holes: [h.slice().reverse()], bevel: 0, smooth: 20 });
      g.warp((p) => { const q = lerp(ra, rb, p[1] / rh), an = a + p[0] / ra, R = q + p[2] - P / 2 + 0.012 * (noise2(an * 6 + 3, (y + p[1]) * 2.2) - 0.5) * 4; p[0] = Math.sin(an) * R; p[2] = Math.cos(an) * R; p[1] += y; }); for (let k = 0; k < g.verts; k++) { const x = g.p[k * 3], z = g.p[k * 3 + 2], l = Math.hypot(x, z), nz = g.n[k * 3 + 2]; if (nz > 0.9) { g.n[k * 3] = x / l; g.n[k * 3 + 1] = 0.07; g.n[k * 3 + 2] = z / l; } else { const c = Math.cos(a), s = Math.sin(a), nx = g.n[k * 3]; g.n[k * 3] = nx * c + nz * s; g.n[k * 3 + 2] = -nx * s + nz * c; } }
      g.remap('y'); g.paint((_x, yy) => { const q = mixv(lin(MUD_DARK), wash, smooth(0, 1.2, yy)); return q; }); b.add(g, 'plaster', { color: '#ffffff', jitter: 0.035, aligned: true });
      const am = a, rm = (ra + rb) / 2; holes.push({ m: new THREE.Matrix4().makeRotationY(am).multiply(new THREE.Matrix4().makeTranslation(0, y + 0.15 + hh / 2, rm - P * 0.42)), order: b.rng.next() * 0.55 + 0.45 * noise2(j * 1.7, i * 0.9) });
      if ((i + j) % 2 === 0) b.add(log(0.22, 0.02, 0.016, { rng: b.rng, around: 5 }).rot(0, -Math.PI / 2, 0), 'bark', { at: [Math.sin(am) * (ra + 0.07), y + 0.10, Math.cos(am) * (ra + 0.07)], rot: am, color: '#a07f5b' }); }
  }
}
export interface Dovecote { holes: THREE.InstancedMesh; /** 0..1 how many windows are lit, and how bright */ lit: { value: THREE.Vector2 }; ledges: V3[]; dispose(): void }
export function dovecote(b: Batch): Dovecote {
  const holes: Hole3[] = [], wash = lin('#dba975'), S = 'plaster', mud = '#d39a66', lime = '#f6ecd8', ledges: V3[] = []; const at: V3 = [LAMP.x, G0, LAMP.z];
  b.at(at, () => {
    // foot, two drums, cornices like folded dough
    for (let j = 0; j < 2; j++) { const n = 22 - j, rr = DOVECOTE.r - 0.02 - j * 0.12; for (let k = 0; k < n; k++) { const a = ((k + j * 0.5) / n) * 6.2832; b.add(faceStone(((rr * 6.2832) / n) * 0.98, 0.36, 0.34, { rng: b.rng }), 'sandstone', { at: [Math.sin(a) * (rr - 0.14), 0.02 + j * 0.34, Math.cos(a) * (rr - 0.14)], rot: a, color: ['#c98d6c', '#d9a67c', '#b9775c'][k % 3] }); } } drum(b, 2.06, 1.66, 0.52, 7, 18, holes, wash);
    const y1 = 0.52 + 7 * 0.56; b.add(lathe([[1.5, y1 - 0.04], [1.70, y1], [1.86, y1 + 0.14], [1.90, y1 + 0.24], [1.86, y1 + 0.32], [1.30, y1 + 0.36]], 40, { bevel: 0.02, crease: 60 }), S, { color: '#ecd3aa' });
    for (let k = 0; k < 12; k++) { if (k % 3 === 1) continue; const a = (k / 12) * 6.2832 + 0.2618; b.add(lathe([[0.17, 0], [0.18, 0.12], [0.10, 0.40], [0.045, 0.66], [0, 0.70]], 9), S, { at: [Math.sin(a) * 1.70, y1 + 0.28, Math.cos(a) * 1.70], color: '#c4875a' }); ledges.push([at[0] + Math.sin(a + 0.31) * 1.76, G0 + y1 + 0.33, at[2] + Math.cos(a + 0.31) * 1.76]); }
    const y2 = y1 + 0.32; drum(b, 1.22, 1.12, y2, 3, 12, holes, wash); const y3 = y2 + 3 * 0.56; b.add(lathe([[1.04, y3 - 0.03], [1.22, y3], [1.46, y3 + 0.14], [1.50, y3 + 0.24], [1.44, y3 + 0.30], [0, y3 + 0.32]], 36, { bevel: 0.02, crease: 60 }), S, { color: lime });
    // the top is open to the sky now. A belt of blue tiles with gold stars, a floor for the star to stand on (view/hearth: its collar reaches 1.58 below the heart), and four horns of stone that grew toward it
    for (const [q, r] of [[y1 + 0.15, 1.895], [y3 + 0.15, 1.475]] as const) { b.add(lathe([[r - 0.1, -0.11], [r + 0.02, -0.11], [r + 0.035, 0], [r + 0.02, 0.11], [r - 0.1, 0.11]], 40, { bevel: 0.01, crease: 40 }), 'terracotta.glazed', { at: [0, q, 0], color: '#2b4bb0', jitter: 0 }); const n = Math.round(r * 9); for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832; b.add(ball(0.042, 7).scale(1, 1, 0.5), 'gold', { at: [Math.sin(a) * (r + 0.035), q, Math.cos(a) * (r + 0.035)], rot: a, color: '#ffd878', jitter: 0 }); } }
    const yS = FL + CROWN_LIFT - 1.60; b.add(lathe([[1.30, y3 + 0.24], [1.30, yS - 0.14], [1.38, yS - 0.10], [1.38, yS], [0, yS + 0.01]], 36, { bevel: 0.02, crease: 50 }), S, { color: lime }); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * 6.2832; ledges.push([at[0] + Math.sin(a) * 1.44, G0 + y3 + 0.33, at[2] + Math.cos(a) * 1.44]); }
    for (let k = 0; k < 4; k++) b.at([0, 0, 0], k * 1.5708 + 0.7854, () => { const H = (t: number): V3 => [0, y1 + 0.16 + 5.15 * Math.pow(t, 0.92), 1.74 + 1.16 * Math.sin(Math.pow(t, 0.9) * 2.72) - 0.05 * t], P = Array.from({ length: 31 }, (_, i) => H(i / 30)), R0 = (t: number): number => 0.36 * Math.pow(1 - t, 0.72) + 0.004; const cut = 0.70, q0 = P.slice(0, 22), q1 = P.slice(21);
      b.add(tube(q0, (t) => R0(t * cut), { around: 12, seg: 30 }), 'sandstone', { color: '#f0cf9e', jitter: 0 }); b.add(tube(q1, (t) => R0(cut + t * (1 - cut)) * 1.07, { around: 12, seg: 14 }), 'gold', { color: '#f6c860', jitter: 0 }); for (const t of [0.06, 0.36, 0.70]) { const p = H(t), n = H(t + 0.02), m = new THREE.Matrix4().makeRotationX(Math.atan2(n[2] - p[2], n[1] - p[1])).setPosition(...p); b.within(m, () => b.add(ring(R0(t) * 1.05, 0.055, 20, 7), 'gold', { color: '#f0bd50', jitter: 0 })); }
      b.add(lathe([[0.48, -0.22], [0.50, 0], [0.42, 0.16], [0.34, 0.24]], 14, { bevel: 0.02 }), 'sandstone', { at: [0, y1 + 0.14, 1.66], color: '#e2b386' }); });
  });
  const lit = { value: new THREE.Vector2(1, 0) }; const g = new THREE.BoxGeometry(0.25, 0.33, 0.02), ord = new Float32Array(holes.length); const sorted = holes.map((h) => h.order).sort((a, c) => a - c); const mat = new THREE.MeshStandardMaterial({ color: '#241610', roughness: 1 }); mat.name = 'oasis pigeon holes';
  patchMaterial(mat, { key: 'oasis-holes', uniforms: { uLit: lit, uNightH: U.uNight }, vertexPars: 'attribute float aOrd; varying float vOrd;', vertexPos: 'vOrd = aOrd;', fragPars: 'uniform vec2 uLit; varying float vOrd;', fragEmissive: 'totalEmissiveRadiance += vec3(1.0, 0.50, 0.16) * smoothstep(uLit.x + 0.03, uLit.x - 0.03, vOrd) * uLit.y * (2.4 + 1.6 * fract(vOrd * 37.0));' });
  const mesh = new THREE.InstancedMesh(g, mat, holes.length); const base = new THREE.Matrix4().makeTranslation(...at); holes.forEach((h, i) => { mesh.setMatrixAt(i, h.m.premultiply(base)); ord[i] = (sorted.indexOf(h.order) + 0.5) / holes.length; }); g.setAttribute('aOrd', new THREE.InstancedBufferAttribute(ord, 1)); mesh.computeBoundingSphere(); mesh.receiveShadow = true; mesh.name = 'pigeon holes';
  return { holes: mesh, lit, ledges, dispose() { g.dispose(); mat.dispose(); } };
}
void cyl; void sheet; void Geo;
