/** Small drawn effects the contraptions share: sparks, notes, smoke, burning spots. Positions come from the rig's anchors, nothing is allocated per frame. */
import * as THREE from 'three';
import type { Frame, Rig } from '../rig';
import { Q, R, type TowerFx } from '../fx';
import { TAU, clamp01, kick } from './common';

export const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = { x: 0, y: 0, z: 0 }, _e = { x: 0, y: 0, z: 0 };
const C = (h: string): THREE.Color => new THREE.Color(h);
export const COL = { gold: C('#ffcf4a'), sun: C('#ffb52e'), hot: C('#ff7a1e'), white: C('#ffffff'), volt: C('#8f7bff'), cyan: C('#59dcff'), ice: C('#bfeaff'), lilac: C('#b98cf0'), rose: C('#ff7fae'), moon: C('#8fb4ff'), green: C('#7fe07a'), smoke: C('#e8dcff'), dust: C('#f0dcb8'), red: C('#ff4a5a'), dream: C('#7f8cf0') };
/** may effects show at all? */
export const on = (r: Rig, f: Frame, fx: TowerFx | null): fx is TowerFx => !!fx && f.live && r.age > 0.8 && r.gone < 0;
const at = (o: { x: number; y: number; z: number }, x: number, y: number, z: number): typeof o => { o.x = x; o.y = y; o.z = z; return o; };
/** a glint that comes and goes: brass and glass catch the sun, one point at a time */
export function glint(r: Rig, f: Frame, fx: TowerFx | null, anchor: string, size: number, every = 3.4, col = COL.white, off = 0): void { if (!on(r, f, fx) || f.dis > 0.5) return; const u = (f.t / every + f.seed * 0.37 + off) % 1; if (u > 0.16) return; const k = Math.sin((u / 0.16) * Math.PI); r.at(anchor, _a); fx.sprite(Q.SPARK, _a, size * (0.4 + 0.6 * k), col, k > 0.15 ? 1 : 0, 0, 0.3 + u * 2, 0.35); }
/** muzzle star on the shot */
export function bang(r: Rig, f: Frame, fx: TowerFx | null, anchor: string, size: number, col = COL.gold): void { if (!on(r, f, fx) || f.shot > 0.2) return; r.at(anchor, _a); const u = f.shot / 0.12; if (u < 1) fx.sprite(Q.BURST, _a, size * (0.7 + 0.5 * u), col, 1, f.seed, f.seed + f.period, 0.4); }
/** rising notes. sp = notes per second per slot */
export function notes(r: Rig, f: Frame, fx: TowerFx | null, anchor: string, n: number, k: number, cols: THREE.Color[], r0 = 0.5): void {
  if (!on(r, f, fx)) return; const w = 1 - f.dis; if (w < 0.05) return; r.at(anchor, _a);
  for (let i = 0; i < n; i++) { const q = f.spin * 0.3 + i / n + f.seed * 0.17, u = q % 1, c = Math.floor(q), a = ((c * 2.4 + i * 1.9 + f.seed) % TAU) + u * 1.6, d = r0 + u * 1.0 * k, s = Math.min(1, u * 7) * Math.min(1, (1 - u) * 5); fx.sprite(Q.NOTE, at(_d, _a.x + Math.sin(a) * d, _a.y + u * 1.6 * k + Math.sin(u * 9 + i) * 0.08, _a.z + Math.cos(a) * d), 0.27 * k * s, cols[(c + i) % cols.length], w, ((c + i) % 2) * 0.15, Math.sin(u * 7 + i) * 0.35, 0.2); }
}
export function zzz(r: Rig, f: Frame, fx: TowerFx | null, anchor: string, k: number, col = COL.dream): void { if (!on(r, f, fx)) return; r.at(anchor, _a); for (let i = 0; i < 3; i++) { const q = (f.t * 0.22 + i / 3) % 1, s = Math.min(1, q * 6) * Math.min(1, (1 - q) * 5); fx.sprite(Q.ZZZ, at(_d, _a.x + 0.25 + Math.sin(q * 6 + i) * 0.2 + q * 0.4, _a.y + q * 1.7, _a.z + 0.1), (0.13 + q * 0.17) * k * s, col, 1 - f.dis, 0.1, Math.sin(q * 5) * 0.3, 0.2); } }
/** curling smoke in one or two tones from a bowl; p = burst after a puff */
export function smoke(r: Rig, f: Frame, fx: TowerFx | null, anchor: string, k: number, col: THREE.Color, col2: THREE.Color): void {
  if (!on(r, f, fx)) return; const w = 1 - f.dis * 0.9, p = kick(f.shot, 0.08, 0.5); r.at(anchor, _a);
  for (let i = 0; i < 2; i++) { const a = i * 2.7 + f.seed, h = (1.5 + i * 0.5 + p * 0.5) * k; fx.ribbon(R.SMOKE, at(_d, _a.x, _a.y, _a.z), at(_e, _a.x + Math.sin(a) * 0.35 + 0.25, _a.y + h, _a.z + Math.cos(a) * 0.35), null, 0.07 * k, (0.30 + 0.12 * p) * k, i ? col2 : col, w, a * 0.31, 0.36 * k); }
  if (f.shot < 1.1) for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.seed, d = (1 - Math.exp(-f.shot * 3.2)) * 1.7 * k, u = f.shot / 1.1; fx.sprite(Q.PUFF, at(_d, _a.x + Math.sin(a) * d, _a.y + 0.1 - f.shot * 0.5 + 0.35 * Math.sin(u * 3), _a.z + Math.cos(a) * d), (0.24 + 0.3 * Math.sqrt(u)) * k, i % 2 ? col2 : col, (1 - u) * w, i * 0.13, a + f.shot * 0.8, 0.1); }
}
/** idle crackle between the ball and its neighbours, and the great spark on the shot */
export function zap(r: Rig, f: Frame, fx: TowerFx | null, ball: string, horns: string[], k: number): void {
  if (!on(r, f, fx)) return; const w = 1 - f.dis, ch = clamp01(f.shot / Math.max(0.3, f.period)), hit = f.shot < 0.18 ? 1 - f.shot / 0.18 : 0; r.at(ball, _a);
  fx.sprite(Q.GLOW, _a, (0.5 + 0.2 * ch + 0.7 * hit) * k, COL.volt, (0.25 * f.night + 0.3 * ch * ch * f.night + 0.9 * hit) * w, 0, 0, 0); if (hit > 0) fx.sprite(Q.BURST, _a, (0.8 + 0.7 * (1 - hit)) * k, COL.cyan, w, f.seed, 0, 0.5);
  for (let i = 0; i < horns.length; i++) { const tk = Math.floor(f.t * 7 + i * 1.7 + f.seed * 3), h = Math.abs(Math.sin(tk * 127.1 + i * 31.7) * 43758.5) % 1; if (h > 0.18 + ch * 0.38 && hit <= 0) continue; r.at(horns[i], _b); fx.ribbon(R.ARC, _a, _b, null, 0.05 * k, 0.04 * k, i % 2 ? COL.cyan : COL.volt, w, i * 0.27 + f.seed, 0.16 * k); fx.sprite(Q.SPARK, _b, 0.26 * k, COL.white, w, 0, tk, 0.2); }
  if (f.ant > 0.02) for (let i = 0; i < 4; i++) { const a = i * 1.57 + f.t * 5, d = (1 - f.ant) * 1.1 + 0.2; fx.sprite(Q.MOTE, at(_d, _a.x + Math.sin(a) * d, _a.y + Math.cos(a * 1.3) * d * 0.5, _a.z + Math.cos(a) * d), 0.07 * k, COL.cyan, w, 0, 0, 0.2); }
}
/** where a beam lands */
export function burn(fx: TowerFx, t: THREE.Vector3, k: number, f: Frame, i: number): void {
  const e = 0.45 + 0.55 * f.ramp, q = Math.floor(f.t * 12); fx.sprite(Q.BURST, t, (0.55 + 0.25 * e) * k, COL.sun, 1, i * 0.21 + f.seed, 0, 0.5); fx.sprite(Q.GLOW, t, 1.0 * k * e, COL.hot, 0.6 * e, 0, 0, 0.3);
  for (let n = 0; n < 3; n++) { const u = (f.t * 2.1 + n / 3 + i * 0.13) % 1, a = Math.floor(f.t * 2.1 + n / 3 + i * 0.13) * 2.4 + n; fx.sprite(Q.SPARK, at(_d, t.x + Math.sin(a) * u * 0.6 * k, t.y + u * 1.0 * k, t.z + Math.cos(a) * u * 0.6 * k), 0.2 * (1 - u) * k, COL.gold, 1, 0, q * 0.4 + n, 0.3); }
}
