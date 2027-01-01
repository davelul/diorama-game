/**
 * A tower seen from further off. The same vertices, fewer triangles: edges are folded together, cheapest first (by how far the surface would move), until few enough are left.
 * Nothing crosses a joint, so the smaller one moves exactly like the large one. What burns is kept longest: one knows a tower by its lights. Runs once per design, in a quiet moment (ahead.ts), some 15 ms.
 */
import * as THREE from 'three';
import { K } from './paint';

/** triangles of the model for small pictures and for shadows, and of the one that is drawn on low quality */
export const FAR = 2400, MID = 3900;
/** a caster of its own: only places and joints */
export interface Shade { pos: Float32Array; joint: Uint8Array; idx: Uint16Array }

/** Index lists of at most so many triangles each, in the order asked (large to small). `from`, `count`: the part of the index to begin with. */
export function thin(g: THREE.BufferGeometry, goals: readonly number[], count = g.index!.count): Uint32Array[] {
  const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Int8Array, C = g.attributes.aCol.array as Uint8Array, S = g.attributes.aSrf.array as Uint8Array, J = g.attributes.skinIndex.array as Uint8Array, n = g.attributes.position.count, ix = g.index!.array;
  // ---- corners in the same place are one place
  const size = 1 << Math.ceil(Math.log2(n * 2)), tab = new Int32Array(size).fill(-1), at = new Int32Array(n), first: number[] = [], next = new Int32Array(n).fill(-1), last: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = Math.round(P[i * 3] * 1000), y = Math.round(P[i * 3 + 1] * 1000), z = Math.round(P[i * 3 + 2] * 1000), j = J[i * 4]; let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(j, 2654435761)) >>> 0;
    for (h &= size - 1; ; h = (h + 1) & (size - 1)) { const q = tab[h]; if (q < 0) { tab[h] = i; at[i] = first.length; first.push(i); last.push(i); break; } if (J[q * 4] === j && Math.round(P[q * 3] * 1000) === x && Math.round(P[q * 3 + 1] * 1000) === y && Math.round(P[q * 3 + 2] * 1000) === z) { const p = at[q]; at[i] = p; next[last[p]] = i; last[p] = i; break; } }
  }
  const m = first.length, X = (p: number): number => P[first[p] * 3], Y = (p: number): number => P[first[p] * 3 + 1], Z = (p: number): number => P[first[p] * 3 + 2];
  let T = new Uint32Array(count), k = 0; for (let t = 0; t < count; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2]; if (at[a] === at[b] || at[b] === at[c] || at[a] === at[c]) continue; T[k++] = a; T[k++] = b; T[k++] = c; }
  // ---- how far is a point from the planes that met here: xx xy xz xd yy yz yd zz zd dd, weight
  const Q = new Float64Array(m * 11), add = (p: number, a: number, b: number, c: number, d: number, w: number): void => { const o = p * 11; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; Q[o + 10] += w; };
  const off = (p: number, x: number, y: number, z: number): number => { const o = p * 11, w = Q[o + 10]; return w > 0 ? Math.max(0, Q[o] * x * x + 2 * (Q[o + 1] * x * y + Q[o + 2] * x * z + Q[o + 3] * x + Q[o + 5] * y * z + Q[o + 6] * y + Q[o + 8] * z) + Q[o + 4] * y * y + Q[o + 7] * z * z + Q[o + 9]) / w : 0; };
  const edge = new Map<number, number>();
  for (let t = 0; t < k; t += 3) {
    const a = at[T[t]], b = at[T[t + 1]], c = at[T[t + 2]], ux = X(b) - X(a), uy = Y(b) - Y(a), uz = Z(b) - Z(a), vx = X(c) - X(a), vy = Y(c) - Y(a), vz = Z(c) - Z(a); let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue; nx /= l; ny /= l; nz /= l;
    const kind = S[T[t] * 4], w = l * 0.5 * (kind === K.GLOW || kind === K.HOT ? 5 : 1) + 1e-6, d = -(nx * X(a) + ny * Y(a) + nz * Z(a)); add(a, nx, ny, nz, d, w); add(b, nx, ny, nz, d, w); add(c, nx, ny, nz, d, w);
    // where a colour ends or a sheet does, the border itself counts as well
    for (let e = 0; e < 3; e++) { const va = T[t + e], vb = T[t + ((e + 1) % 3)], p = at[va], q = at[vb], key = p < q ? p * m + q : q * m + p, tone = (C[va * 4] >> 4) | ((C[va * 4 + 1] >> 4) << 4) | ((C[va * 4 + 2] >> 4) << 8) | (kind << 12), had = edge.get(key); if (had === undefined) edge.set(key, tone); else if (had === tone) edge.set(key, -1); else edge.set(key, -2); }
  }
  for (let t = 0; t < k; t += 3) for (let e = 0; e < 3; e++) {
    const p = at[T[t + e]], q = at[T[t + ((e + 1) % 3)]], s = edge.get(p < q ? p * m + q : q * m + p)!; if (s === -1) continue; const a = at[T[t]], b = at[T[t + 1]], c = at[T[t + 2]], ux = X(b) - X(a), uy = Y(b) - Y(a), uz = Z(b) - Z(a), vx = X(c) - X(a), vy = Y(c) - Y(a), vz = Z(c) - Z(a), fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, ex = X(q) - X(p), ey = Y(q) - Y(p), ez = Z(q) - Z(p);
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz); if (l < 1e-12) continue; nx /= l; ny /= l; nz /= l; const w = (ex * ex + ey * ey + ez * ez) * (s === -2 ? 0.5 : 3), d = -(nx * X(p) + ny * Y(p) + nz * Z(p)); add(p, nx, ny, nz, d, w); add(q, nx, ny, nz, d, w);
  }
  // ---- fold, in rounds; whoever has been touched in a round, or lives next to it, waits for the next one
  const out: Uint32Array[] = [], busy = new Uint8Array(m), cost = new Float32Array(1), bits = new Uint32Array(cost.buffer), start = new Uint32Array(m + 1); let goal = 0, EA = new Uint32Array(k), EB = new Uint32Array(k), key = new Uint32Array(k);
  /** the corner at place q that looks most like corner v */
  const like = (v: number, q: number): number => { let best = first[q], bd = 1e9; for (let w = first[q]; w >= 0; w = next[w]) { const a = v * 4, b = w * 4, d = Math.abs(N[a] - N[b]) + Math.abs(N[a + 1] - N[b + 1]) + Math.abs(N[a + 2] - N[b + 2]) + 0.7 * (Math.abs(C[a] - C[b]) + Math.abs(C[a + 1] - C[b + 1]) + Math.abs(C[a + 2] - C[b + 2])) + (S[a] === S[b] ? 0 : 400); if (d < bd) { bd = d; best = w; } } return best; };
  for (let round = 0; round < 60 && goal < goals.length; round++) {
    while (goal < goals.length && k / 3 <= goals[goal]) { out.push(T.slice(0, k)); goal++; } if (goal >= goals.length) break;
    start.fill(0); for (let t = 0; t < k; t++) start[at[T[t]] + 1]++; for (let p = 0; p < m; p++) start[p + 1] += start[p]; const fill = start.slice(0, m), fan = new Uint32Array(k); for (let t = 0; t < k; t++) fan[fill[at[T[t]]]++] = t - (t % 3);
    let ne = 0; for (let t = 0; t < k; t++) { const a = at[T[t]], b = at[T[t % 3 === 2 ? t - 2 : t + 1]], dx = X(a) - X(b), dy = Y(a) - Y(b), dz = Z(a) - Z(b), near = (dx * dx + dy * dy + dz * dz) * 2e-3; const ab = off(a, X(b), Y(b), Z(b)), ba = off(b, X(a), Y(a), Z(a)), to = ab <= ba; EA[ne] = to ? a : b; EB[ne] = to ? b : a; cost[0] = (to ? ab : ba) + near; key[ne] = (((bits[0] >>> 14) & 0x1ffff) << 15 | (ne & 0x7fff)) >>> 0; ne++; if (ne > 0x7fff) break; }
    const order = key.subarray(0, ne).sort(), need = k / 3 - goals[goal]; let gone = 0, did = 0; busy.fill(0);
    for (let o = 0; o < ne && gone < need; o++) {
      const e = order[o] & 0x7fff, a = EA[e], b = EB[e]; if (busy[a] || busy[b]) continue; if (did > 24 && o > ne * 0.5) break; let ok = true, dies = 0;
      for (let f = start[a]; ok && f < start[a + 1]; f++) { const t = fan[f], p = at[T[t]], q = at[T[t + 1]], r = at[T[t + 2]]; if (p === b || q === b || r === b) { dies++; continue; }
        const ux = X(q) - X(p), uy = Y(q) - Y(p), uz = Z(q) - Z(p), vx = X(r) - X(p), vy = Y(r) - Y(p), vz = Z(r) - Z(p), ax = uy * vz - uz * vy, ay = uz * vx - ux * vz, az = ux * vy - uy * vx, P0 = p === a ? b : p, Q0 = q === a ? b : q, R0 = r === a ? b : r, sx = X(Q0) - X(P0), sy = Y(Q0) - Y(P0), sz = Z(Q0) - Z(P0), wx = X(R0) - X(P0), wy = Y(R0) - Y(P0), wz = Z(R0) - Z(P0), bx = sy * wz - sz * wy, by = sz * wx - sx * wz, bz = sx * wy - sy * wx;
        if (ax * bx + ay * by + az * bz <= 0.3 * Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)) ok = false; }
      if (!ok || !dies) continue; for (let f = start[a]; f < start[a + 1]; f++) { const t = fan[f]; for (let c = 0; c < 3; c++) { busy[at[T[t + c]]] = 1; } } busy[a] = busy[b] = 1; gone += dies; did++;
      for (let f = start[a]; f < start[a + 1]; f++) { const t = fan[f]; for (let c = 0; c < 3; c++) if (at[T[t + c]] === a) T[t + c] = like(T[t + c], b); } for (let i = 0; i < 11; i++) Q[b * 11 + i] += Q[a * 11 + i];
    }
    if (!did) break; let w = 0; for (let t = 0; t < k; t += 3) { const a = T[t], b = T[t + 1], c = T[t + 2]; if (at[a] === at[b] || at[b] === at[c] || at[a] === at[c]) continue; T[w++] = a; T[w++] = b; T[w++] = c; } k = w;
  }
  while (out.length < goals.length) out.push(T.slice(0, k)); return out;
}
/** a list of triangles as a thing of its own, without colours */
export function shadeOf(g: THREE.BufferGeometry, ix: Uint32Array): Shade {
  const P = g.attributes.position.array as Float32Array, J = g.attributes.skinIndex.array as Uint8Array, seen = new Map<string, number>(), pos: number[] = [], joint: number[] = [], idx = new Uint16Array(ix.length);
  for (let i = 0; i < ix.length; i++) { const v = ix[i], k = `${Math.round(P[v * 3] * 500)},${Math.round(P[v * 3 + 1] * 500)},${Math.round(P[v * 3 + 2] * 500)},${J[v * 4]}`; let q = seen.get(k); if (q === undefined) { q = joint.length; seen.set(k, q); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); joint.push(J[v * 4]); } idx[i] = q; }
  return { pos: new Float32Array(pos), joint: new Uint8Array(joint), idx };
}
