/** Procedural rooms: the open sky between the islands, a nave, a hillside. Two decorrelated channels each. */
import { add, biquad, env, gain, lp1, Rand, smooth01, white, type Buf, type Sound } from './core';
export type RoomName = 'sky' | 'hall' | 'outdoors';
interface Room { len: number; pre: number; rt: [number, number][] /* band centre, t60 */; build: number /* seconds until the diffuse field is dense */; early: [number, number][] /* time, gain */; tail: number; lift?: number /* how much louder than equal energy (1) */ }
const ROOMS: Record<RoomName, Room> = {
  // over the edge: nothing near, a few islands answering, and a long soft breath of air behind them
  sky: {
    // most of what it gives back lies high up, where music has little: lifted, so that the same `wet` is as much room as anywhere else
    len: 1.9, pre: 0.022, build: 0.16, tail: 0.75, lift: 1.24, rt: [[90, 0.7], [180, 1.0], [360, 1.5], [720, 1.9], [1440, 1.9], [2900, 1.5], [5800, 0.9], [10000, 0.45]],
    early: [[0.023, 0.34], [0.041, 0.3], [0.067, 0.26], [0.112, 0.2], [0.173, 0.14]],
  },
  hall: { len: 2.7, pre: 0.02, build: 0.09, tail: 1, rt: [[90, 2.7], [180, 3.0], [360, 3.1], [720, 2.8], [1440, 2.3], [2900, 1.6], [5800, 0.9], [10000, 0.45]], early: [[0.019, 0.5], [0.027, 0.42], [0.034, 0.36], [0.047, 0.32], [0.061, 0.26], [0.079, 0.2]] },
  outdoors: { len: 1.6, pre: 0.028, build: 0.22, tail: 0.7, rt: [[90, 1.0], [180, 1.25], [360, 1.6], [720, 1.7], [1440, 1.35], [2900, 0.9], [5800, 0.45], [10000, 0.2]], early: [[0.031, 0.3], [0.058, 0.26], [0.093, 0.24], [0.151, 0.2], [0.214, 0.15], [0.29, 0.1]] },
};
export function renderRoom(id: RoomName, sr: number): Sound {
  const m = ROOMS[id], n = Math.ceil(m.len * sr); const ch = [0, 1].map((side) => {
    const r = new Rand(side * 71 + id.length), x: Buf = new Float32Array(n);
    for (const [f, t60] of m.rt) { if (f > sr * 0.45) continue; const b = white(n, r); biquad(b, sr, 'bp', f, 1.1); biquad(b, sr, 'bp', f, 1.1); env(b, sr, (t) => (t < m.pre ? 0 : smooth01((t - m.pre) / m.build) * Math.exp(-6.91 * (t - m.pre) / t60))); add(x, b, m.tail * Math.min(1.6, (900 / f) ** 0.25)); }
    for (const [t, g] of m.early) { const k = Math.round(t * (1 + (side ? 0.043 : -0.031) * (r.next() + 0.4)) * sr), b = new Float32Array(Math.round(0.003 * sr)); b[0] = 1; lp1(b, sr, 4200 - 2500 * Math.min(1, t / 0.2)); add(x, b, g * 0.9 * (r.chance(0.5) ? 1 : -1), k); }
    const f = Math.round(0.3 * m.len * sr); for (let i = 0; i < f; i++) x[n - 1 - i] *= smooth01(i / f); return x;
  });
  let e = 0; for (const c of ch) for (const v of c) e += v * v; const g = (m.lift ?? 1) / Math.sqrt(e / 2); ch.forEach((c) => gain(c, g)); return { sr, ch };
}
