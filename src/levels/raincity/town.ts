/** The residents. One line per household; the façade kit does the masonry. */
import {  lathe, type Batch, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { HOUSES, UPPER, pavement, type House } from './plan';
import { house, type Gable, type HouseSpec, type WinSpec } from './facade';
import type { Panes, SceneName } from './rooms';

const AMBER = '#ffb45e', HONEY = '#ffca7e', PEACH = '#ff9d62', ROSE = '#ff9a8a', LEMON = '#ffe09a', MINT = '#c8e8a8';
const WARM = [AMBER, HONEY, PEACH, LEMON, AMBER, HONEY, ROSE];
interface Folk { wall: HouseSpec['wall']; color: string; trim: string; frame?: string; gable: Gable; roof: string; door: string; doorAt?: number; curtain: string; tints?: string[]; /** scene per window, floor by floor from the ground, left to right */ who?: Record<string, SceneName>; dark?: string[]; cols?: number; shutters?: string; box?: string[]; hoist?: boolean; quoins?: boolean; cover?: HouseSpec['cover']; pipe?: number; arch?: number[]; wet?: boolean; /** where dormers sit; [] = none, a gate has moved in */ dormers?: number[] }
export const FOLK: Record<string, Folk> = {
  attic: { wall: 'plaster', color: '#3f8798', trim: '#e8e0cc', gable: 'step', roof: '#4a6a8c', door: '#7f2c24', doorAt: -1, curtain: '#c9a36a', who: { '1.1': 'granny', '2.0': 'cat', g: 'none' }, box: ['1.1'], pipe: 1 },
  tailor: { wall: 'brick', color: '#c2624a', trim: '#ecdfc6', gable: 'neck', roof: '#43607e', door: '#24433f', doorAt: 1, curtain: '#e6dcc6', who: { '0.0': 'dinner', '2.1': 'plants', '3.0': 'reader' }, hoist: true, arch: [0] },
  sisters: { wall: 'plaster', color: '#e2ab50', trim: '#f2e8d2', gable: 'bell', roof: '#a8503c', cover: 'tile', door: '#2d4a5c', doorAt: 0, curtain: '#a9423a', who: { '0.0': 'piano', '0.2': 'cage', '1.1': 'wave', '2.0': 'plants', '2.1': 'plants' }, cols: 3, box: ['1.0', '1.2', '2.0', '2.1'], quoins: true, pipe: -1 },
  violin: { wall: 'brick', color: '#96505a', trim: '#e2d4bc', gable: 'step', roof: '#46627f', door: '#8a6a2c', doorAt: -1, curtain: '#49646e', who: { '1.1': 'dinner', '2.0': 'violin', '3.1': 'reader' }, dark: ['2.1'], hoist: true },
  captain: { wall: 'plaster', color: '#43897a', trim: '#efe6d0', gable: 'eave', roof: '#4a6a8c', door: '#6b2f28', doorAt: 1, curtain: '#ece2cc', who: { '0.0': 'bowl', '1.0': 'scope', '2.1': 'cat' }, shutters: '#26403b', box: ['0.0'], quoins: true, pipe: 1 },
  student: { wall: 'brick', color: '#c07a60', trim: '#f0e4cc', gable: 'spout', roof: '#5a6a90', door: '#2c3c56', doorAt: 1, curtain: '#7a8f6a', who: { '1.0': 'books', '2.1': 'easel', '3.0': 'leak' }, wet: true, hoist: true, pipe: -1 },
  doctor: { wall: 'plaster', color: '#d98c7c', trim: '#f2e6d2', gable: 'neck', roof: '#43607e', door: '#1f3036', doorAt: 0, curtain: '#e9e0cc', who: { '0.2': 'books', '1.1': 'dinner', '2.0': 'granny' }, cols: 3, quoins: true, box: ['1.0', '1.1', '1.2'], pipe: 1 },
  hall: { wall: 'plaster', color: '#dccfb0', trim: '#f2ead8', gable: 'step', roof: '#3f9484', door: '#5c2a22', doorAt: 0, curtain: '#7c2f2c', who: { '1.1': 'piano', '1.2': 'violin', '2.1': 'books' }, cols: 4, quoins: true, arch: [1], pipe: -1 },
  widow: { wall: 'plaster', color: '#466aa0', trim: '#e6dfcc', gable: 'spout', roof: '#3f5a78', door: '#a0703a', doorAt: -1, curtain: '#d9c8c0', who: { '0.1': 'plants', '1.0': 'granny', '2.0': 'cat', '3.1': 'bowl' }, dark: ['2.1'], shutters: '#8b4a3c', box: ['1.0'] },
  pharm: { wall: 'brick', color: '#b8604a', trim: '#eee2ca', gable: 'bell', roof: '#46627f', door: '#24433f', doorAt: 1, curtain: '#cfe0d4', who: { '0.0': 'pots', '1.1': 'reader', '2.0': 'cage' }, tints: [MINT, HONEY, AMBER, LEMON], pipe: 1 },
  e1: { wall: 'plaster', color: '#5f93a8', trim: '#eae2ce', gable: 'eave', roof: '#46627f', door: '#7a4a24', doorAt: -1, curtain: '#c98a5a', who: { '1.0': 'dinner', '2.0': 'reader' } },
  e2: { wall: 'brick', color: '#b0584a', trim: '#ecdfc6', gable: 'step', roof: '#4a6a8c', door: '#26403b', doorAt: 1, curtain: '#e4dac4', who: { '1.1': 'cat', '0.0': 'pots' } },
  e3: { wall: 'plaster', color: '#dfa058', trim: '#f2e8d2', gable: 'eave', roof: '#a8503c', cover: 'tile', door: '#34485c', doorAt: -1, curtain: '#8a3a34', who: { '1.0': 'wave', '2.1': 'plants' }, box: ['1.0', '1.1'] },
  e4: { wall: 'brick', color: '#8c4a52', trim: '#e2d4bc', gable: 'step', roof: '#43607e', door: '#a0703a', doorAt: 1, curtain: '#cfc4a8', who: { '1.0': 'books' } },
  e5: { wall: 'plaster', color: '#43897a', trim: '#efe6d0', gable: 'eave', roof: '#4a6a8c', door: '#6b2f28', doorAt: -1, curtain: '#e6d3b0', who: { '1.1': 'granny' }, box: ['1.1'] },
  w1: { wall: 'brick', color: '#b0604c', trim: '#ecdfc6', gable: 'spout', roof: '#46627f', door: '#29463f', curtain: '#d8c8a8', hoist: true, who: { '1.0': 'reader', '0.1': 'pots' } },
  w2: { wall: 'plaster', color: '#4d99a8', trim: '#f0e8d4', gable: 'eave', dormers: [], roof: '#4a6a8c', door: '#6b2f28', curtain: '#b5563f', who: { '1.0': 'cat', '0.1': 'dinner', '1.1': 'none' } },
  w3: { wall: 'brick', color: '#cc7a60', trim: '#f2e6d2', gable: 'bell', roof: '#a8503c', cover: 'tile', door: '#2d4a5c', curtain: '#e9dfc8', who: { '0.0': 'books', '1.1': 'plants', '1.0': 'violin' }, box: ['1.1', '1.0'] },
  w4: { wall: 'plaster', color: '#dba850', trim: '#f2e8d2', gable: 'neck', roof: '#43607e', door: '#24433f', curtain: '#7a3f4a', who: { '0.0': 'granny', '1.0': 'bowl' }, tints: [HONEY, LEMON, ROSE] },
  w5: { wall: 'brick', color: '#94505a', trim: '#e6d8c0', gable: 'step', roof: '#4a6a8c', door: '#7f5a2c', curtain: '#dcd2bc', who: { '0.1': 'easel', '1.0': 'leak', '1.1': 'wave' }, hoist: true, wet: true },
  smoke: { wall: 'clap', color: '#cf7a4a', trim: '#f2e8d6', gable: 'eave', dormers: [], roof: '#4a6a8c', door: '#7f2c24', doorAt: 1, curtain: '#a9423a', who: { '0.0': 'dinner' }, box: ['0.0'], pipe: -1 },
  s1: { wall: 'clap', color: '#c4523e', trim: '#f2e8d6', gable: 'plain', roof: '#46627f', door: '#2f4a44', curtain: '#efe6d2', who: { '0.0': 'cat' }, box: ['0.0'] },
  s2: { wall: 'clap', color: '#e6d8b4', trim: '#f2ece0', gable: 'plain', roof: '#a8503c', cover: 'tile', door: '#8a3a30', curtain: '#7f9a8a', who: { '0.0': 'dinner' } },
  s3: { wall: 'clap', color: '#4d93a0', trim: '#f0e6d2', gable: 'plain', roof: '#43607e', door: '#b0702c', curtain: '#d8a45a', who: { '0.0': 'plants' }, box: ['0.0'] },
};

/** where water comes off the roofs and hangs in the air */
export const DRIPS: { x: number; y: number; z: number; ground: number }[] = [];

export function spec(h: House, f: Folk): HouseSpec {
  const R = new Rng('home-' + h.id), W = h.w, small = h.id[0] === 's' && h.id.length === 2, wharf = h.id[0] === 'w' && h.id.length === 2, east = h.id[0] === 'e' && h.id.length === 2; const cols = f.cols ?? 2, windows: WinSpec[] = []; const gf = small ? 2.2 : wharf ? 2.05 : 2.65, floors = small ? 1 : Math.max(1, Math.round((h.h - gf) / 2.15) + 1), fh = floors > 1 ? (h.h - gf) / (floors - 1) : 0;
  const tint = (): string => R.pick(f.tints ?? WARM); const who = (k: string): SceneName => f.who?.[k] ?? (R.chance(0.3) ? R.pick(['plants', 'books', 'none', 'none', 'reader', 'pots', 'none'] as SceneName[]) : 'none'); const put = (key: string, w: WinSpec): void => { const dark = f.dark?.includes(key) || (!f.who?.[key] && R.chance(0.12)); windows.push({ tint: tint(), curtain: R.chance(0.82) ? f.curtain : null, open: R.pick([0.95, 0.8, 0.6, 0.45, 0.9]), scene: who(key), lit: dark ? 0.06 : R.range(0.7, 1.1), box: f.box?.includes(key) ? R.pick(['#d8443c', '#f0ead8', '#e8829a']) : false, ...w }); };
  // ground floor: a door and what room is left
  const dw = 0.92, da = f.doorAt ?? 0; const slots = W / (cols === 2 ? 2 : cols); const doorX = wharf ? 0 : small ? W * 0.24 : cols === 3 ? 0 : cols === 4 ? 0 : (da < 0 ? -1 : 1) * W * 0.27;
  if (small) put('0.0', { x: -W * 0.2, y: 0.72, w: 1.0, h: 0.95, panes: [3, 2], head: 'none', sill: 'wood' });
  else if (wharf) { put('0.0', { x: -W * 0.3, y: 0.62, w: 0.72, h: 1.05 }); put('0.1', { x: W * 0.3, y: 0.62, w: 0.72, h: 1.05 }); }
  else if (cols === 2) put('0.0', { x: -doorX * 0.93, y: 0.78, w: 1.18, h: 1.35, panes: [3, 2], head: 'hood', arch: f.arch?.includes(0) });
  else { put('0.0', { x: -W * 0.33, y: 0.78, w: 0.86, h: 1.35, head: 'hood' }); put('0.2', { x: W * 0.33, y: 0.78, w: 0.86, h: 1.35, head: 'hood' }); }
  for (let k = 1; k < floors; k++) { const y = gf + (k - 1) * fh + 0.38, top = k === floors - 1, wh = Math.min(fh - 0.68, top ? 1.15 : 1.42); for (let c = 0; c < cols; c++) put(`${k}.${c}`, { x: ((c + 0.5) / cols - 0.5) * (W - 0.34), y, w: Math.min(0.82, slots * 0.42), h: wh, shutters: f.shutters, head: k === 1 && !f.shutters ? 'hood' : 'flat', arch: f.arch?.includes(k) }); }
  // the room under the roof
  const gx = f.gable === 'eave' ? null : f.gable; if (gx && !small) { const y = h.h + (h.roof > 2.4 ? 0.5 : 0.34); put(`${floors}.0`, { x: 0, y, w: f.gable === 'bell' ? 0.82 : 0.66, h: f.gable === 'bell' ? 0.82 : Math.min(1.05, h.roof * 0.42), round: f.gable === 'bell', arch: f.gable === 'neck' || f.gable === 'step', head: f.gable === 'bell' ? 'none' : undefined, sill: f.gable === 'bell' ? 'none' : 'stone', shutters: undefined }); }
  const bands: number[] = small ? [] : [gf + 0.02]; if (floors > 2 && f.quoins) bands.push(gf + fh);
  const ch: [number, number, number][] = small ? [[W * 0.18, -h.d * 0.55, 0.75]] : f.gable === 'eave' ? [[W * 0.32, -h.d * 0.5, 1.0]] : [[(R.chance(0.5) ? 1 : -1) * W * 0.27, -h.d * 0.62, 1.35]];
  return { w: W, d: h.d, h: h.h, roof: h.roof, wall: f.wall, color: f.color, trim: f.trim, frame: f.frame ?? '#e6dfcf', gable: f.gable, roofColor: f.roof, cover: f.cover, windows, door: { x: doorX, color: f.door, w: small ? 0.82 : dw, h: small ? 1.6 : 1.85, glass: R.chance(0.5), steps: wharf ? 1 : 1 }, bands, quoins: f.quoins, base: small ? 0.3 : wharf ? 0.4 : 0.55, hoist: f.hoist, chimneys: ch, pipe: f.pipe, dormers: f.dormers ? f.dormers : f.gable === 'eave' && !east ? [-W * 0.22, W * 0.2] : f.gable === 'eave' ? [0] : undefined };
}

export function town(b: Batch, P: Panes): void {
  for (const h of HOUSES) { const f = FOLK[h.id]; if (!f) continue; const c = Math.cos(h.rot), s = Math.sin(h.rot), fx = h.x + s * h.d / 2, fz = h.z + c * h.d / 2, y = pavement(fx, fz);
    b.at([fx, y, fz], h.rot, () => house(b, P, spec(h, f)));
    if (f.pipe) { const lx = f.pipe * (h.w / 2 - 0.12); DRIPS.push({ x: fx + c * lx + s * 0.3, y: y + 0.24, z: fz - s * lx + c * 0.3, ground: y }); } if (f.gable === 'eave') for (let k = 0; k < 7; k++) { const lx = ((k + 0.5) / 7 - 0.5) * h.w; DRIPS.push({ x: fx + c * lx + s * 0.4, y: y + h.h, z: fz - s * lx + c * 0.4, ground: y }); } }
  // the student's gutter leaks; somebody has put out a bucket, and the bucket is full
  const st = HOUSES.find((h) => h.id === 'student')!; const by: V3 = [st.x - st.w / 2 + 0.35, UPPER, st.z + st.d / 2 + 0.55]; b.add(lathe([[0, 0], [0.17, 0], [0.22, 0.36], [0.235, 0.36], [0.235, 0.38], [0.2, 0.38], [0.185, 0.33], [0, 0.33]], 14), 'tin', { at: by }); for (let k = 0; k < 3; k++) DRIPS.push({ x: by[0], y: UPPER + st.h - 0.3, z: by[2], ground: UPPER + 0.34 });
 
}
