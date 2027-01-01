/**
 * What belongs to Saga and Rune: porcelain, gold, and ink that glows.
 * Saga: blue arcs with a golden heart and an ink edge, a seam that hangs in the air and bursts, splinters that whirl. Rune: violet ink that splashes, a full stop that swallows, signs that come down from the sky.
 * `Dolls` holds what lives longer than one frame (the whirl, the signs, the dart); everything else is a function of an event.
 */
import * as THREE from 'three';
import { HF, type SimEvent } from '@/sim/types';
import { CHARMS } from '@/content/charms';
import { abilityOf, shardsReach, SWING_HIT } from '@/content/heroes';
import type { ViewCtx } from '../types';
import { ARC } from './arcs';
import { col, rnd, len2 } from './common';
import type { Core } from './core';
import type { DebrisDef } from './debris';
import { D } from './decals';
import { BLOW, P, PLAYER } from './recipes';
import { RB } from './ribbons';
import { SH } from './shapes';
import { Q, lookQ, mulQ, yawQ } from './solids';
import type { SpriteDef } from './sprites';

export const GOLD = '#ffc43a', GOLD_DEEP = '#e8871a', /** the glaze she is painted with, and what her blade looks like in the air */ GLAZE = '#4f9cff', CHINA = '#fbfaff', VIOLET = '#8a4dff', LILAC = '#cdb0ff', NIGHTINK = '#1b1348';
const WHITE = col('#ffffff');
/** a piece of her: white on both sides, gold where it was broken */
const SHARD: DebrisDef = { shape: SH.SHARD, size: [0.2, 0.42], rest: 0.06, bounce: 0.42, life: [1, 1.9] };
const LEAFGOLD: SpriteDef = { ...P.foil, color: '#ffd45e', color2: '#f0901c' };
const INKDROP: SpriteDef = { ...P.drop, color: '#9a5cff', color2: '#d9c2ff', size: [0.09, 0.17] };
const INKBLOB: SpriteDef = { ...P.thud, life: [0.2, 0.26], color: '#a876ff', color2: '#3a1f9e', form: [9, 0.52, 0.45, 0.02] };
const MOTE: SpriteDef = { ...P.firefly, color: '#e2ccff', color2: '#8a4dff' };
const PAGE: SpriteDef = { ...P.paper, size: [0.16, 0.3], color: '#fff6e0', color2: '#c9b6f0' };
/** porcelain light: no smoke, no fire, only edges */
const EDGE: SpriteDef = { ...P.star, color: '#ffffff', color2: GOLD, form: [6, 0.2, 0.6, 0.04] };

// ---------------------------------------------------------------- Saga
/** the stroke itself, at the moment it starts; damage lands SWING_HIT seconds later, and so does the crescent */
export function swing(c: Core, e: Extract<SimEvent, { e: 'swing' }>, color: number, loud: number): void {
  const g = c.y(e.x, e.z), pc = col(PLAYER[color % 4]), hit = SWING_HIT[e.step] ?? 0.09, round = e.arc > 3, up = e.up ? 0.9 : 0, sx = Math.sin(e.dir), sz = Math.cos(e.dir), a = 0.45 + 0.55 * loud;
  if (e.step < 3) { c.arcs.add(ARC.SWEEP, e.by, e.x, g + 1.05 + up, e.z, e.dir, e.reach, e.arc + 0.12, e.step === 1 ? 1 : -1, 0.30, col(GLAZE), pc, a, hit - 0.055); return; }
  if (round) { c.arcs.add(ARC.ROUND, e.by, e.x, g + 0.95 + up, e.z, e.dir, e.reach, Math.PI * 1.02, 1, 0.46, col(GOLD), pc, a, hit - 0.09); c.later(hit, () => { c.decals.add(D.RING, e.x, e.z, e.reach, col('#ffe9b0'), 0.4, { p: 1, alpha: a }); c.wheel(P.skirt, 9 * loud, e.x, e.z, e.reach * 0.6, 0.14, 2.6, 0.5, 1.6, 1.1, c.dust); }); return; }
  c.arcs.add(ARC.CHOP, e.by, e.x, g + 0.95 + up * 0.4, e.z, e.dir, e.reach, e.arc, 1, 0.36, col('#ffb52e'), pc, a, hit - 0.075);
  c.later(hit, () => { // the blade meets the floor: a star, a crack with gold in it, dust thrown on ahead
    const r = e.reach * 0.78, x = e.x + sx * r, z = e.z + sz * r, y = c.y(x, z); if (c.ground.edge(x, z) < 0) return; if (c.ground.isWater(x, z)) { c.puff(P.drop, 8, x, y, z, 3, 4, 0.2, 1.4); return; }
    c.decals.add(D.SEAM, e.x + sx * r * 1.05, e.z + sz * r * 1.05, 1.0, col(GOLD), 0.42, { rot: e.dir, hz: r * 0.62, p: 1, alpha: a }); c.decals.add(D.CRACK, x, z, 1.5, c.dustDark, 1.1, { alpha: 0.8 * a }); c.sprites.emit(EDGE, x, y + 0.25, z, 0, 1, 0, 2.1 * (0.7 + 0.3 * loud));
    for (let i = c.sprites.count(9 * loud); i > 0; i--) { const s = rnd(-0.85, 0.85), v = rnd(1.4, 4.6); c.sprites.emit(P.skirt, x, y + 0.12, z, (sx + sz * s) * v, rnd(0.2, 1), (sz - sx * s) * v, 1.1, c.dust); } if (loud > 0.9) { c.toss({ ...SHARD, size: [0.12, 0.2] }, 3, x, y + 0.1, z, 2.6, 4, c.dust, c.dustDark, 1); c.flash(x, y + 0.6, z, '#ffdc90', 7, 4.5, 0.14); }
  });
}
/** she has gone through: only the wake is left, and the gold in it */
export function dart(c: Core, x: number, z: number, dir: number, loud: number): void {
  const y = c.y(x, z), sx = Math.sin(dir), sz = Math.cos(dir); c.sprites.emit(EDGE, x + sx * 0.5, y + 1, z + sz * 0.5, sx, 0, sz, 1.7, null, col(GOLD_DEEP)); c.sprites.emit(P.rays, x + sx, y + 1, z + sz, sx, 0, sz, 1.8 * (0.6 + 0.4 * loud), col('#ffe9b0'));
  c.puff(LEAFGOLD, 8 * loud, x, y + 0.9, z, 1.8, 1.8, 0.2, 1.1); for (let i = c.sprites.count(6); i > 0; i--) { const s = rnd(-1, 1), v = rnd(1.4, 4); c.sprites.emit(P.dust, x, y + 0.12, z, -sx * v + sz * s, rnd(0.3, 1.1), -sz * v - sx * s, 1.1, c.dust); } c.flash(x, y + 1, z, '#ffdc90', 9, 6, 0.2);
}
const j1 = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** the golden seam while it hangs there, called every frame: a crack in the air itself. k → 1: about to go. */
export function seam(c: Core, id: number, x: number, z: number, hz: number, dir: number, t: number, dur: number): void {
  const sx = Math.sin(dir), sz = Math.cos(dir), k = Math.min(1, t / dur), wire = dur > 2, grow = Math.min(1, t / 0.12), left = dur - t, hot = wire ? Math.max(0, 1 - left / 0.4) : k * k, n = Math.max(6, Math.round(hz * 3.4)), a = Math.min(1, left / 0.05);
  c.decals.push(D.SEAM, x, c.y(x, z), z, 0.9, hz, dir, col(GOLD), 0.95 * a, wire ? Math.min(0.5, t * 2) + 0.5 * hot : k, t, j1(id), WHITE, 0);
  for (let pass = 0; pass < 2; pass++) { // gold outside, white hot inside; the more it wants to go, the wider it opens
    c.ribbons.begin(RB.STREAK, (pass ? 0.050 : 0.16) * (0.75 + 1.1 * hot + 0.12 * Math.sin(t * 40)), col(pass ? '#ffffff' : GOLD), a, 1); const m = Math.max(1, Math.round(n * grow));
    for (let i = 0; i <= m; i++) { const u = i / n, l = (u * 2 - 1) * hz, q = i === 0 || i === n ? 0 : 1, jx = (j1(id * 3.1 + i) - 0.5) * 0.46 * q, jy = (j1(id * 7.7 + i * 1.7) - 0.5) * 0.62 * q, px = x + sx * l + sz * jx, pz = z + sz * l - sx * jx; c.ribbons.pt(px, c.y(px, pz) + 0.95 + jy, pz, 1, Math.min(1, 0.25 + 3 * Math.min(u, 1 - u)) * (0.7 + 0.6 * j1(i + id))); }
  }
  for (let i = 1; i < n; i += 2) { if (i / n > grow) break; const u = i / n, l = (u * 2 - 1) * hz, jx = (j1(id * 3.1 + i) - 0.5) * 0.46, jy = (j1(id * 7.7 + i * 1.7) - 0.5) * 0.62, s = i % 4 === 1 ? 1 : -1, L = (0.3 + 0.5 * j1(i * 5 + id)) * (0.6 + 0.8 * hot), px = x + sx * l + sz * jx, pz = z + sz * l - sx * jx, y = c.y(px, pz) + 0.95 + jy; c.ribbons.begin(RB.STREAK, 0.05, col(GOLD), a, 1); c.ribbons.pt(px, y, pz, 1, 1); c.ribbons.pt(px + sz * s * L * 0.5 + sx * 0.12, y + L * 0.5 * s, pz - sx * s * L * 0.5 + sz * 0.12, 1, 0.6); c.ribbons.pt(px + sz * s * L + sx * 0.05, y + L * 0.62 * s, pz - sx * s * L, 1, 0.1); }
  if (Math.random() < 14 * c.dt) { const l = rnd(-1, 1) * hz, px = x + sx * l, pz = z + sz * l; c.sprites.emit(Math.random() < 0.6 ? LEAFGOLD : P.glint, px, c.y(px, pz) + 1, pz, 0, -0.2, 0, 1); }
}
export function seamBurst(c: Core, x: number, z: number, hz: number, dir: number, loud: number): void {
  const sx = Math.sin(dir), sz = Math.cos(dir), n = Math.max(3, Math.round(hz * 1.5)); c.decals.add(D.SEAM, x, z, 1.9, col(GOLD), 0.5, { rot: dir, hz: hz + 0.4, p: 1 }); c.later(0, () => c.streak(x - sx * hz, c.y(x, z) + 0.95, z - sz * hz, x + sx * hz, c.y(x, z) + 0.95, z + sz * hz, 0.5, col(GOLD), 0.22));
  for (let i = 0; i < n; i++) { const l = ((i + 0.5) / n * 2 - 1) * hz, px = x + sx * l, pz = z + sz * l, y = c.y(px, pz) + 0.95, s = i % 2 ? 1 : -1; c.sprites.emit(EDGE, px, y, pz, sz * s, 0.3, -sx * s, 1.5 + 0.5 * j1(i + hz), null, null, i * 0.012); for (const q of [1, -1]) c.debris.spawn(SHARD, px, y, pz, sz * q * rnd(2, 5) + sx, rnd(2, 4.6), -sx * q * rnd(2, 5) + sz, col(GOLD), WHITE, 0.8, i * 0.012); c.puff(LEAFGOLD, 3 * loud, px, y, pz, 3, 3.2, 0.15, 1.15); }
  c.flash(x, c.y(x, z) + 1.4, z, '#ffd070', 16, hz + 5, 0.3);
}
/** porcelain going round and round. s = seconds since she broke, left = until she is whole again */
export function whirl(c: Core, id: number, x: number, z: number, r: number, s: number, left: number, pc: THREE.Color, loud: number): void {
  const g = c.y(x, z), o = Math.min(1, s / 0.35), grow = (1 - (1 - o) * (1 - o)) * (left < 0.3 ? 0.12 + 0.88 * Math.max(0, left / 0.3) : 1), fast = 1 + (left < 0.5 ? (0.5 - left) * 2 : 0), n = Math.round((loud > 0.9 ? 40 : 26) * (0.6 + 0.4 * c.sprites.k)), R = r * grow;
  c.decals.push(D.DUST, x, g, z, r * (0.4 + 0.6 * grow), r * (0.4 + 0.6 * grow), 0, col('#8fb8f0'), 0.62 * loud + 0.2, 0.5, s * 2.2, j1(id), WHITE);
  for (let i = 0; i < n; i++) { // three rings, the outer one slowest, and room in the middle for what is left of her; every piece turns about an axis of its own
    const j = i % 3, a = i / n * 6.2832 * 3.0 + j * 1.1 + s * fast * (7.4 - j * 1.35) + id, d = R * (0.46 + 0.23 * j + 0.06 * Math.sin(s * 3 + i * 2.1)), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, y = Math.max(g, c.y(px, pz)) + 0.35 + (0.25 + 1.5 * j1(i * 3.3)) * (1.15 - 0.22 * j) + 0.12 * Math.sin(s * 5 + i), z0 = (0.52 + 0.5 * j1(i * 7.1)) * Math.min(1, s / 0.12), sp = s * (6 + 5 * j1(i)) + i; lookQ(Math.cos(a), 0.25, -Math.sin(a), 0); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(sp / 2) * 0.8, 0, Math.sin(sp / 2) * 0.6, Math.cos(sp / 2)); c.light.push(SH.SHARD, px, y, pz, Q.x, Q.y, Q.z, Q.w, z0, z0, z0, i % 7 === 0 ? pc : WHITE, col(GOLD), 0.9);
  }
  for (let i = 0; i < 5; i++) { const j = i % 2, w = 5.6 - j * 1.2, a = i * 1.2566 + s * fast * w + id, d = R * (j ? 0.98 : 0.68), y = g + 0.7 + 0.5 * j1(i + 3) + 0.4 * j; for (let ink = 1; ink >= 0; ink--) { c.ribbons.begin(ink ? RB.BRUSH : RB.LIGHT, (j ? 0.26 : 0.2) + 0.07 * ink, col(ink ? NIGHTINK : i % 2 ? GLAZE : GOLD), 0.9 * loud + 0.1, 1, j1(i)); for (let q = 0; q <= 9; q++) { const u = q / 9, b = a - (1 - u) * 1.5; c.ribbons.pt(x + Math.sin(b) * d, y + 0.1 * Math.sin(b * 2), z + Math.cos(b) * d, 0.12 + 0.88 * u, Math.sin(Math.PI * Math.min(0.97, 0.08 + u * 0.9))); } } }
  if (Math.random() < 20 * c.dt * loud) { const a = Math.random() * 6.28, d = r * rnd(0.3, 0.95); c.sprites.emit(Math.random() < 0.5 ? P.glint : LEAFGOLD, x + Math.sin(a) * d, g + rnd(0.4, 1.8), z + Math.cos(a) * d, Math.cos(a) * 4, 0.6, -Math.sin(a) * 4, 1, WHITE); }
}
export function shatter(c: Core, x: number, z: number, loud: number): void { // the moment she goes to pieces
  const y = c.y(x, z); c.sprites.emit(EDGE, x, y + 1, z, 0, 1, 0, 2.8, null, col('#9fc4f4')); c.sprites.emit(P.rays, x, y + 1, z, 0, 0, 0, 2.2, WHITE); c.toss(SHARD, 9 * loud, x, y + 1, z, 4.4, 5, WHITE, col(GOLD), 1); c.decals.add(D.BURST, x, z, 3.8, col('#f2f7ff'), 0.35, { p: 1 }); c.flash(x, y + 1.2, z, '#e6f0ff', 14, 8, 0.25);
}
/** together again, and the blow of gold that does it */
export function mended(c: Core, x: number, z: number, r: number, loud: number): void {
  const y = c.y(x, z); c.decals.add(D.BURST, x, z, r * 1.05, col('#ffe08a'), 0.5, { p: 1 }); c.decals.add(D.RING, x, z, r, col(GOLD), 0.6, { p: 1 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; c.decals.add(D.SEAM, x + Math.sin(a) * r * 0.5, z + Math.cos(a) * r * 0.5, 0.9, col(GOLD), 0.8, { rot: a, hz: r * 0.46, p: 1, delay: 0.02 * i, alpha: 0.5 + 0.5 * loud }); }
  c.sprites.emit(P.crit, x, y + 1.1, z, 0, 1, 0, 3.2, col('#fff6d0'), col(GOLD_DEEP)); c.sprites.emit(P.rays, x, y + 1.1, z, 0, 0, 0, 3, col('#ffe9b0')); c.wheel(LEAFGOLD, 22 * loud, x, z, 0.8, 0.9, 5.4, 4, 1, 1.3); c.toss(SHARD, 8 * loud, x, y + 1, z, 5.5, 5.5, WHITE, col(GOLD), 0.9); c.wheel(P.skirt, 10 * loud, x, z, 1, 0.15, 5, 0.6, 0, 1.2, c.dust); c.flash(x, y + 1.6, z, '#ffd880', 24, r + 6, 0.45);
}

// ---------------------------------------------------------------- Rune
/** a drop of ink arrives; often, so: one blot, one shape, a few drops */
export function inkHit(c: Core, x: number, y: number, z: number, r: number, few: boolean): void {
  c.sprites.emit(INKBLOB, x, y, z, BLOW.x, BLOW.y, BLOW.z, few ? 0.9 : 1.2); if (y - c.y(x, z) < 1.6) c.decals.add(D.BLOTCH, x, z, r, col(NIGHTINK), few ? 0.4 : 0.75, { color2: col(VIOLET), alpha: 0.9 }); if (!few) { c.puff(INKDROP, 5, x, y, z, 3, 3.4, 0.1, 1); c.flash(x, y + 0.3, z, '#9a66ff', 3.5, 3.6, 0.14); }
}
/** an inked pest has fallen: the ink goes on to its neighbours. Several in one tick are possible */
export function inkSplash(c: Core, x: number, z: number, r: number, few: boolean): void {
  const y = c.y(x, z); c.decals.add(D.BLOTCH, x, z, r * 1.05, col(NIGHTINK), 0.9, { color2: col(VIOLET) }); c.sprites.emit(P.crown, x, y + 0.35, z, 0, 0, 0, few ? 1.6 : 2.4, col('#a06cff')); if (few) return;
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + Math.random(), l = r * rnd(0.7, 1), px = x + Math.sin(a) * l, pz = z + Math.cos(a) * l; c.stroke(x, y + 0.5, z, px, c.y(px, pz) + 0.25, pz, 0.16, col(VIOLET), 0.32); } c.wheel(INKDROP, 7, x, z, 0.3, 0.4, r * 1.6, 3.6, 0, 1.2);
}
/** the point he sets: ink runs to the spot, then the hole opens */
export function fullStop(c: Core, x: number, z: number, dir: number, loud: number): void {
  c.later(0.24, () => { const sx = Math.sin(dir), sz = Math.cos(dir), px = x + sx * 0.9, pz = z + sz * 0.9, y = c.y(px, pz); c.sprites.emit(INKBLOB, px, y + 0.2, pz, 0, 1, 0, 2); c.decals.add(D.RING, px, pz, 2.2, col(LILAC), 0.4, { p: 1 }); c.wheel(INKDROP, 8 * loud, px, pz, 0.2, 0.2, 2.6, 3.4, 0, 1.2); c.puff(PAGE, 5 * loud, x, y + 1.4, z, 1.8, 2.2, 0.3, 1); });
}
/** the blot while it draws everything in. Called every frame. */
export function blot(c: Core, id: number, x: number, z: number, r: number, t: number, dur: number): void {
  const y = c.y(x, z), k = t / dur, left = dur - t, open = Math.min(1, t / 0.22), shut = Math.max(0, 1 - left / 0.24), s = open * (0.55 + 0.35 * k) * (1 - 0.75 * shut * shut), h = 1.0 + 0.45 * open + 0.06 * Math.sin(t * 5); c.decals.push(D.BLOT, x, y, z, r, r, 0, col(NIGHTINK), 1, k, t, j1(id), col(VIOLET));
  yawQ(t * 2); c.light.push(SH.FULLSTOP, x, y + h, z, Q.x, Q.y, Q.z, Q.w, s * (1 + 0.05 * Math.sin(t * 17)), s * (1 - 0.05 * Math.sin(t * 17)), s, col('#120b36'), col('#9a62ff'), 0.7 + 1.2 * shut);
  for (let i = 0; i < 7; i++) { // threads of ink running in on a spiral and up into the point
    const ph = (t * (0.85 + 0.35 * j1(i + id)) + j1(i * 3.7 + id)) % 1, a0 = i * 0.8976 + id + t * 0.7, m = 8; c.ribbons.begin(RB.LIGHT, 0.17, col(i % 3 ? VIOLET : LILAC), 0.95 * open, 1, j1(i)); for (let q = 0; q <= m; q++) { const u = Math.min(1, ph * 1.35 - (1 - q / m) * 0.34); if (u < 0) continue; const d = r * 0.96 * (1 - u) * (1 - u * 0.25) + s * 0.3 * u, a = a0 + u * u * 4.2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; c.ribbons.pt(px, c.y(px, pz) + 0.14 + (h - 0.14) * u * u * u, pz, 0.3 + 0.7 * q / m, Math.sin(Math.PI * Math.min(0.96, 0.1 + 0.86 * q / m)) * (1 - 0.5 * u)); } }
  if (Math.random() < 22 * c.dt) { const a = Math.random() * 6.28, d = r * rnd(0.75, 1), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, v = d * 1.5; c.sprites.emit(Math.random() < 0.3 ? PAGE : MOTE, px, c.y(px, pz) + 0.25, pz, -Math.sin(a) * v + Math.cos(a) * v * 0.7, 0.7, -Math.cos(a) * v - Math.sin(a) * v * 0.7, 0.9, null, null, 0, 0.55); }
}
export function blotShut(c: Core, x: number, z: number, r: number, loud: number): void { // … and closes: a dot, and what it had swallowed
  const y = c.y(x, z); c.sprites.emit(P.crit, x, y + 1.3, z, 0, 0, 0, 1.1 * r, col('#efe0ff'), col('#5a22d8')); c.sprites.emit(P.rays, x, y + 1.3, z, 0, 0, 0, r * 0.95, col(LILAC)); c.decals.add(D.BLOTCH, x, z, r * 1.25, col(NIGHTINK), 1.5, { color2: col(VIOLET) }); c.decals.add(D.RING, x, z, r * 1.1, col(LILAC), 0.5, { p: 1 }); c.wheel(INKDROP, 14 * loud, x, z, 0.4, 0.9, r * 1.7, 5, 0, 1.6); c.wheel(PAGE, 7 * loud, x, z, 0.5, 1, 2.6, 3.8, 1, 1.1); c.sprites.emit(P.crown, x, y + 0.5, z, 0, 0, 0, 4, col('#9a5cff')); c.flash(x, y + 1.4, z, '#a070ff', 22, r + 5, 0.35);
}
export function lastChapter(c: Core, x: number, z: number, loud: number): void { // pages whirl up round him while he writes
  const y = c.y(x, z); c.decals.add(D.BLOTCH, x, z, 2.6, col(NIGHTINK), 1.6, { color2: col(VIOLET) }); c.wheel(PAGE, 16 * loud, x, z, 0.9, 0.4, 0.6, 4.6, 3.4, 1.3); c.wheel(MOTE, 12 * loud, x, z, 0.8, 0.6, 0.4, 3.6, 2.6, 1.4); c.sprites.emit(P.pop, x, y + 1.4, z, 0, 0, 0, 2.2, WHITE, col(VIOLET)); c.flash(x, y + 2, z, '#a880ff', 14, 9, 1.2);
}
export function signLands(c: Core, x: number, z: number, r: number, loud: number): void {
  const y = c.y(x, z); c.decals.add(D.BLOTCH, x, z, r * 1.1, col(NIGHTINK), 1.3, { color2: col(VIOLET) }); c.decals.add(D.BURST, x, z, r * 1.15, col(LILAC), 0.32, { p: 1, alpha: 0.6 + 0.4 * loud }); c.sprites.emit(P.crit, x, y + 0.5, z, 0, 1, 0, 1.9, col('#efe0ff'), col('#5a22d8')); c.sprites.emit(P.crown, x, y + 0.5, z, 0, 0, 0, 3, col('#a06cff')); c.wheel(INKDROP, 9 * loud, x, z, 0.4, 0.3, r * 1.7, 4.4, 0, 1.5); c.flash(x, y + 1, z, '#a070ff', 14, r + 4, 0.25);
}
/** a pest carries ink: a drop hangs over it, and now and then it lets go */
export function inked(c: Core, id: number, x: number, y: number, z: number, h: number, now: number, light: boolean): void {
  const w = Math.sin(now * 5 + id), s = 0.30 + 0.03 * w; lookQ(0.12 * w, -1, 0.1 * Math.cos(now * 4 + id), 0); c.light.push(SH.INKDROP, x, y + h + 0.38 + 0.05 * w, z, Q.x, Q.y, Q.z, Q.w, s, s, s * 1.15, col('#7a3df5'), WHITE, 0.95); if (light && Math.random() < 1.6 * c.dt) c.sprites.emit(INKDROP, x + rnd(-0.2, 0.2), y + h, z + rnd(-0.2, 0.2), 0, 0.2, 0, 0.8);
}

/** what he writes in the sky: strokes in a square from −1 to 1, dots as [x, y, r]. Every sign you never wanted to see at the end of your own sentence */
type Glyph = { s: readonly (readonly (readonly [number, number])[])[]; d?: readonly (readonly [number, number, number])[] };
const GLYPHS: readonly Glyph[] = [
  { s: [[[0, 1], [0.03, 0.4], [0, -0.3]]], d: [[0, -0.8, 0.17]] },
  { s: [[[-0.52, 0.5], [-0.4, 0.85], [0, 1], [0.42, 0.86], [0.52, 0.5], [0.34, 0.18], [0.04, -0.06], [0, -0.38]]], d: [[0, -0.82, 0.17]] },
  { s: [[[0.36, 0.7], [0.1, 1], [-0.28, 0.88], [-0.3, 0.52], [0.26, 0.2], [0.36, -0.1], [0.06, -0.32]], [[-0.36, -0.7], [-0.1, -1], [0.28, -0.88], [0.3, -0.52], [-0.26, -0.2], [-0.36, 0.1], [-0.06, 0.32]]] },
  { s: [[[0, 0.9], [0, -0.9]], [[-0.78, 0.45], [0.78, -0.45]], [[-0.78, -0.45], [0.78, 0.45]]] },
  { s: [[[0.66, -0.92], [-0.1, 0.1], [-0.36, 0.62], [-0.02, 1], [0.26, 0.66], [-0.05, 0.22], [-0.5, -0.2], [-0.58, -0.62], [-0.2, -0.94], [0.3, -0.72], [0.64, -0.12]]] },
  { s: [[[0.5, -1], [0.5, 1], [-0.1, 1], [-0.5, 0.78], [-0.5, 0.36], [-0.12, 0.12], [0.14, 0.12]], [[0.14, 1], [0.14, -1]]] },
  { s: [[[0.06, -0.3], [0.12, -0.6], [-0.2, -1]]], d: [[0.04, 0.5, 0.2], [0.05, -0.28, 0.2]] },
  { s: [[[-0.28, 0.9], [-0.42, -0.9]], [[0.42, 0.9], [0.28, -0.9]], [[-0.8, 0.34], [0.8, 0.34]], [[-0.8, -0.34], [0.8, -0.34]]] },
];
interface Sign { n: number; x: number; z: number; r: number; t: number; dur: number; last: boolean; k: number }

export class Dolls {
  private signs: Sign[] = []; /** hero id → seconds since she broke */ private broke = new Map<number, number>(); /** hero id → time of the last dart */ private darts = new Map<number, number>(); /** last stroke of each hero: direction of the blow for the hits that follow */ private last: { t: number; x: number; z: number; dir: number; step: number } = { t: -9, x: 0, z: 0, dir: 0, step: 0 };
  darting(id: number, now: number): boolean { return now - (this.darts.get(id) ?? -9) < 0.42; }
  dart(id: number, now: number): void { this.darts.set(id, now); }
  stroke(e: Extract<SimEvent, { e: 'swing' }>, now: number): void { const l = this.last; l.t = now; l.x = e.x; l.z = e.z; l.dir = e.dir; l.step = e.step; }
  /** which way the blade was going when it met (x, z); true = it was the heavy one */
  blow(x: number, z: number, now: number, out: { x: number; y: number; z: number }): boolean { const l = this.last; if (now - l.t > 0.4) return false; const dx = x - l.x, dz = z - l.z, d = len2(dx, dz) || 1, s = l.step === 1 ? 1 : -1; if (l.step === 3) { out.x = dx / d * 0.5; out.y = -0.85; out.z = dz / d * 0.5; return true; } out.x = dz / d * s; out.y = 0.12 * s; out.z = -dx / d * s; return false; }
  sign(e: Extract<SimEvent, { e: 'sign' }>, loud: number): void { this.signs.push({ n: e.n, x: e.x, z: e.z, r: e.r, t: 0, dur: e.dur, last: e.last, k: loud }); }

  update(ctx: ViewCtx, c: Core, dt: number): void {
    const a = ctx.alpha; for (const h of ctx.state.heroes) {
      if (h.hero !== 'saga') continue; const x = h.px + (h.x - h.px) * a, z = h.pz + (h.z - h.pz) * a, y = c.y(x, z); c.arcs.follow(h.id, x, c.arcs.live.length ? y + 1 : y, z);
      if (!(h.flags & HF.SHARDS) || h.state === 'gone') { this.broke.delete(h.id); continue; }
      const t0 = this.broke.get(h.id) ?? 0, t = t0 + dt, loud = ctx.localSlots.includes(h.id) ? 1 : 0.5; this.broke.set(h.id, t); if (t < BREAK) continue; if (t0 < BREAK) shatter(c, x, z, loud);
      const dur = abilityOf('saga', 'r').n.dur[Math.max(0, h.rR - 1)] * (h.charms.includes('dinnerservice') ? 1 + CHARMS.dinnerservice.v.dur : 1); whirl(c, h.id, x, z, shardsReach(h.charms), t - BREAK, dur - t, col(PLAYER[h.color % 4]), loud);
    }
    if (this.signs.length) this.sky(ctx, c, dt);
  }
  private sky(ctx: ViewCtx, c: Core, dt: number): void {
    const E = ctx.engine.camera.matrixWorld.elements, rx = E[0], ry = E[1], rz = E[2], ux = E[4], uy = E[5], uz = E[6]; let w = 0;
    for (const s of this.signs) {
      s.t += dt; if (s.t >= s.dur) continue; this.signs[w++] = s; const k = s.t / s.dur, draw = Math.min(1, k / 0.46), f = Math.max(0, (k - 0.58) / 0.42), y = c.y(s.x, s.z), H = 0.6 + (5.6 + (s.last ? 1.2 : 0)) * (1 - f * f), S = (s.last ? 2.1 : 1.95) * (1 + 0.10 * Math.sin(Math.PI * Math.min(1, k / 0.5))), v = f * 26, cy = y + H, lit = 0.55 + 0.45 * s.k;
      c.decals.push(D.SHADOW, s.x, y, s.z, s.r, s.r, 0, col(VIOLET), (0.45 + 0.5 * k) * lit, k, s.t, 0.3);
      const at = (px: number, py: number): void => { V.x = s.x + (rx * px + ux * py) * S; V.y = cy + (ry * px + uy * py) * S; V.z = s.z + (rz * px + uz * py) * S; };
      if (s.last) { const b = (0.35 + 0.65 * draw) * 1.9; yawQ(s.t * 4); c.light.push(SH.FULLSTOP, s.x, cy, s.z, Q.x, Q.y, Q.z, Q.w, b, b * (1 + 0.2 * f), b, col('#1a0f4e'), col('#a76bff'), 1.4); }
      else { const g = GLYPHS[s.n % GLYPHS.length]; let tot = 0; for (const l of g.s) tot += l.length - 1; tot += (g.d?.length ?? 0) * 2;
        for (let pass = 0; pass < 2; pass++) { let left = draw * tot; for (const l of g.s) { if (left <= 0) break; const m = l.length - 1; c.ribbons.begin(pass ? RB.STREAK : RB.LIGHT, (pass ? 0.030 : 0.20) * S, col(pass ? '#f4eaff' : VIOLET), lit, 1, 0.31); for (let i = 0; i < m && left > 0; i++) { const p0 = l[Math.max(0, i - 1)], p1 = l[i], p2 = l[i + 1], p3 = l[Math.min(m, i + 2)], e = Math.min(1, left), N = 4; for (let q = i ? 1 : 0; q <= N; q++) { const t = q / N * e, t2 = t * t, t3 = t2 * t; at(0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3)); c.ribbons.pt(V.x, V.y, V.z, 1, 0.55 + 0.45 * Math.sin((i + t) / m * Math.PI * 0.92 + 0.3)); } left--; } left = Math.max(0, left); } }
        for (const d of g.d ?? []) { at(d[0], d[1]); const b = d[2] * S * 1.5 * Math.min(1, Math.max(0, draw * 2 - 1.1) * 1.4); if (b > 0.02) c.light.push(SH.FULLSTOP, V.x, V.y, V.z, 0, 0, 0, 1, b, b, b, col('#4a1fc0'), col('#c9a0ff'), 1.4); } }
      if (f > 0) for (let i = 0; i < 4; i++) { const o = (j1(i + s.n) - 0.5) * 1.7, l = Math.min(3.4, v * 0.16); at(o, 0); c.ribbons.begin(RB.STREAK, 0.08, col(LILAC), 0.8 * lit, 1); c.ribbons.pt(V.x, V.y + l + 0.6, V.z, 1, 0.05); c.ribbons.pt(V.x, V.y + 0.5, V.z, 1, 1); c.ribbons.pt(V.x, V.y + 0.2, V.z, 1, 0.3); }
      else if (Math.random() < 14 * dt) { at(rnd(-0.7, 0.7), rnd(-0.9, 0.9)); c.sprites.emit(Math.random() < 0.5 ? INKDROP : MOTE, V.x, V.y, V.z, 0, -0.3, 0, 1); }
    } this.signs.length = w;
  }
}
/** her own movement takes this long to come to the point where she breaks (figures/saga.ts, perf r) */
export const BREAK = 0.30;
const V = { x: 0, y: 0, z: 0 };
