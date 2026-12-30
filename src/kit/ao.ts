/** Fast baked ambient occlusion: geometry is splatted into a coarse voxel field, blurred, and each vertex looks along a few directions. ~0.3 s per million vertices. */
interface AOBucket { pos: Float32Array; nrm: Int16Array; col: Uint8Array; idx: Uint32Array; n: number; k: number; variant: string }

const DIRS: [number, number, number][] = [[0, 0, 1], [0.82, 0, 0.57], [-0.41, 0.71, 0.57], [-0.41, -0.71, 0.57]];
/** a → b (along x), b → c (along y), c → d (along z); returns d. Buffers may be used again as long as neighbours in this chain differ. */
function blur(a: Float32Array, b: Float32Array, c: Float32Array, d: Float32Array, r: number, X: number, Y: number, Z: number): Float32Array {
  const iw = 1 / (2 * r + 1), S = X * Y, n = S * Z, row = new Float64Array(X), slab = new Float64Array(S);
  for (let o = 0; o < n; o += X) { let sum = 0; for (let k = -r; k <= r; k++) sum += a[o + Math.max(0, Math.min(X - 1, k))]; for (let k = 0; k < X; k++) { b[o + k] = sum * iw; sum += a[o + Math.min(X - 1, k + r + 1)] - a[o + Math.max(0, k - r)]; } }
  for (let z = 0; z < n; z += S) {
    row.fill(0); for (let k = -r; k <= r; k++) { const o = z + Math.max(0, Math.min(Y - 1, k)) * X; for (let i = 0; i < X; i++) row[i] += b[o + i]; }
    for (let k = 0; k < Y; k++) { const o = z + k * X, p = z + Math.min(Y - 1, k + r + 1) * X, q = z + Math.max(0, k - r) * X; for (let i = 0; i < X; i++) { const t = row[i]; c[o + i] = t * iw; row[i] = t + (b[p + i] - b[q + i]); } }
  }
  for (let k = -r; k <= r; k++) { const o = Math.max(0, Math.min(Z - 1, k)) * S; for (let i = 0; i < S; i++) slab[i] += c[o + i]; }
  for (let k = 0; k < Z; k++) { const o = k * S, p = Math.min(Z - 1, k + r + 1) * S, q = Math.max(0, k - r) * S; for (let i = 0; i < S; i++) { const t = slab[i]; d[o + i] = t * iw; slab[i] = t + (c[p + i] - c[q + i]); } }
  return d;
}
export function bakeAO(bs: AOBucket[], ground: ((x: number, z: number) => number) | null, strength: number): void {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, verts = 0;
  for (const b of bs) { if (b.variant === 'glass') continue; verts += b.n; for (let k = 0; k < b.n * 3; k += 3) { const x = b.pos[k], y = b.pos[k + 1], z = b.pos[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
  if (!verts) return;
  const ext = Math.max(x1 - x0, y1 - y0, z1 - z0); let s = Math.max(0.05, Math.min(0.24, ext / 22)); while (((x1 - x0) / s + 10) * ((y1 - y0) / s + 10) * ((z1 - z0) / s + 10) > 5e6) s *= 1.15;
  const pad = 5; x0 -= pad * s; y0 -= pad * s; z0 -= pad * s; const X = Math.ceil((x1 - x0) / s) + pad + 1, Y = Math.ceil((y1 - y0) / s) + pad + 1, Z = Math.ceil((z1 - z0) / s) + pad + 1; const n = X * Y * Z; const f = new Float32Array(n), inv = 1 / s; const sx = 1, sy = X, sz = X * Y;
  for (const b of bs) {
    if (b.variant === 'glass') continue; const p = b.pos, id = b.idx, w = b.variant === 'sheet' || b.variant === 'cut' ? 0.35 : 1;
    for (let k = 0; k < b.k; k += 3) {
      const a = id[k] * 3, c = id[k + 1] * 3, d = id[k + 2] * 3; const ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2]; const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx; const area = Math.sqrt(cx * cx + cy * cy + cz * cz) * 0.5; if (area < 1e-7) continue;
      const lu = Math.sqrt(ux * ux + uy * uy + uz * uz), lv = Math.sqrt(vx * vx + vy * vy + vz * vz); const m = Math.max(1, Math.min(64, Math.ceil(Math.max(lu, lv) * inv * 1.25))); const cnt = (m * (m + 1)) / 2, wt = Math.min(1, (area * w) / cnt * inv * inv * 1.0);
      for (let i = 0; i < m; i++) for (let j = 0; j < m - i; j++) { const u = (i + 0.333) / m, v = (j + 0.333) / m; const gx = ((p[a] + ux * u + vx * v - x0) * inv) | 0, gy = ((p[a + 1] + uy * u + vy * v - y0) * inv) | 0, gz = ((p[a + 2] + uz * u + vz * v - z0) * inv) | 0; f[gx + gy * sy + gz * sz] += wt; }
    }
  }
  for (let k = 0; k < n; k++) if (f[k] > 1) f[k] = 1;
  if (ground) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) { const h = ground(x0 + (x + 0.5) * s, z0 + (z + 0.5) * s); const top = (h - y0) * inv; for (let y = 0; y < Y && y < top; y++) { const o = x + y * sy + z * sz; f[o] = Math.max(f[o], Math.min(1, top - y)); } }
  // box blur by running sums, whole rows at a time: every line gets the same sums as if it were walked alone, but memory is read in order (four times as fast)
  const g = new Float32Array(n), h = new Float32Array(n);
  const f1 = blur(f, g, f, g, 1, X, Y, Z), f2 = blur(f1, f, h, f, 3, X, Y, Z);
  const tri = (F: Float32Array, x: number, y: number, z: number): number => { let gx = (x - x0) * inv - 0.5, gy = (y - y0) * inv - 0.5, gz = (z - z0) * inv - 0.5; if (gx < 0) gx = 0; else if (gx > X - 1.001) gx = X - 1.001; if (gz < 0) gz = 0; else if (gz > Z - 1.001) gz = Z - 1.001; if (gy > Y - 1.001) return 0; if (gy < 0) gy = 0; const i = gx | 0, j = gy | 0, k = gz | 0, a = gx - i, b = gy - j, c = gz - k, o = i + j * sy + k * sz; const q = (o2: number): number => F[o2] * (1 - a) + F[o2 + 1] * a; return (q(o) * (1 - b) + q(o + sy) * b) * (1 - c) + (q(o + sz) * (1 - b) + q(o + sz + sy) * b) * c; };
  const d1 = s * 2.4, d2 = s * 6.5;
  for (const b of bs) for (let v = 0; v < b.n; v++) {
    const k = v * 3, q = v * 4; const nx = b.nrm[q] / 32767, ny = b.nrm[q + 1] / 32767, nz = b.nrm[q + 2] / 32767; let tx: number, ty: number, tz: number; if (Math.abs(ny) < 0.9) { const l = Math.hypot(nz, nx) || 1; tx = nz / l; ty = 0; tz = -nx / l; } else { tx = 1; ty = 0; tz = 0; const d = nx; tx -= nx * d; ty -= ny * d; tz -= nz * d; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; } const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; const px = b.pos[k] + nx * s * 0.6, py = b.pos[k + 1] + ny * s * 0.6, pz = b.pos[k + 2] + nz * s * 0.6; let o = 0;
    for (let i = 0; i < 4; i++) { const D = DIRS[i]; const dx = tx * D[0] + bx * D[1] + nx * D[2], dy = ty * D[0] + by * D[1] + ny * D[2], dz = tz * D[0] + bz * D[1] + nz * D[2]; const w = i ? 0.8 : 1.2; o += w * (1 - (1 - Math.min(1, tri(f1, px + dx * d1, py + dy * d1, pz + dz * d1) * 1.7)) * (1 - Math.min(1, tri(f2, px + dx * d2, py + dy * d2, pz + dz * d2) * 1.35))); }
    let ao = 1 - (o / 3.6) * 0.95 * strength; ao = ao < 0.08 ? 0.08 : ao; b.col[q + 3] = Math.round(ao * 255);
  }
}
