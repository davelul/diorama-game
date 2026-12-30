/** Procedural effect textures, made once at boot: tileable noise, six-way-lit smoke puffs, and a sheet of tiny paper-and-lint cut-outs. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { FX } from './common';

// ---------------------------------------------------------------- tileable noise
function lattice(rng: Rng, n: number, dims: 2 | 3): Float32Array { const a = new Float32Array(dims === 3 ? n * n * n : n * n); for (let i = 0; i < a.length; i++) a[i] = rng.next(); return a; }
const s5 = (t: number): number => t * t * (3 - 2 * t);
function v2(a: Float32Array, n: number, x: number, y: number): number {
  const m = n - 1, i = Math.floor(x), j = Math.floor(y), u = s5(x - i), v = s5(y - j), i0 = i & m, i1 = (i + 1) & m, j0 = (j & m) * n, j1 = ((j + 1) & m) * n;
  const p = a[j0 + i0], q = a[j0 + i1], r = a[j1 + i0], s = a[j1 + i1]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
function v3(a: Float32Array, n: number, x: number, y: number, z: number): number {
  const m = n - 1, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = s5(x - i), v = s5(y - j), w = s5(z - k);
  const i0 = i & m, i1 = (i + 1) & m, j0 = (j & m) * n, j1 = ((j + 1) & m) * n, k0 = (k & m) * n * n, k1 = ((k + 1) & m) * n * n;
  const l = (o: number): number => { const p = a[o + j0 + i0], q = a[o + j0 + i1], r = a[o + j1 + i0], s = a[o + j1 + i1]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
  const A = l(k0), B = l(k1); return A + (B - A) * w;
}
/** r = fbm, g = billow, b = cell edge distance, a = fine grain. 256², repeats. */
function makeNoise(rng: Rng): THREE.DataTexture {
  const n = 256, L = lattice(rng, 64, 2), px = new Uint8Array(n * n * 4), cn = 12, cx = new Float32Array(cn * cn * 2); for (let i = 0; i < cx.length; i++) cx[i] = rng.range(0.12, 0.88);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let f = 0, b = 0, a = 0.5, fr = 4 / n;
    for (let o = 0; o < 5; o++) { const w = 4 << o, v = v2per(L, 64, x * fr, y * fr, w); f += a * v; b += a * Math.abs(v * 2 - 1); a *= 0.5; fr *= 2; }
    const u = x / n * cn, v = y / n * cn, ui = Math.floor(u), vi = Math.floor(v); let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = (((vi + j + cn) % cn) * cn + (ui + i + cn) % cn) * 2, dx = ui + i + cx[q] - u, dy = vi + j + cx[q + 1] - v, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const k = (y * n + x) * 4; px[k] = f / 0.97 * 255; px[k + 1] = b * 1.4 * 255; px[k + 2] = Math.min(1, (d2 - d1) * 1.4) * 255; px[k + 3] = rng.next() * 255;
  }
  const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function v2per(a: Float32Array, n: number, x: number, y: number, per: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = s5(x - i), v = s5(y - j), i0 = i % per, i1 = (i + 1) % per, j0 = (j % per) * n, j1 = ((j + 1) % per) * n;
  const p = a[j0 + i0], q = a[j0 + i1], r = a[j1 + i0], s = a[j1 + i1]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}

// ---------------------------------------------------------------- smoke
export const SMOKE_COLS = 4, SMOKE_ROWS = 2;
/**
 * Eight little volumes, each lit from ±x ±y ±z and integrated toward the viewer.
 * A = light from (+x, -x, +y, -y), B = light from (+z toward viewer, -z behind, crease shadow, alpha). The lobes' own normals are baked in, so a puff reads like teased cotton.
 */
function makeSmoke(rng: Rng): [THREE.DataTexture, THREE.DataTexture] {
  const N = 80, D = 32, W = N * SMOKE_COLS, H = N * SMOKE_ROWS, A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4);
  const L = lattice(rng, 32, 3), den = new Float32Array(N * N * D), T = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(N * N * D));
  for (let q = 0; q < 8; q++) {
    const wisp = q >= 4, ox = rng.range(0, 32), oy = rng.range(0, 32), oz = rng.range(0, 32), sx = rng.range(0.85, 1.1), sy = rng.range(0.85, 1.1);
    for (let k = 0; k < D; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, z = (k + 0.5) / D * 2 - 1; const r = Math.sqrt(x * x * sx + y * y * sy + z * z); let v = 0;
      if (r < 1) {
        const f = wisp ? 2.1 : 2.6; const w = wisp ? v3(L, 32, x * 1.7 + oy, y * 1.7 + oz, z * 1.7 + ox) * 1.6 : 0;
        const X = x * f + ox + w, Y = y * f + oy - w * 0.6, Z = z * f * 0.8 + oz;
        const n1 = v3(L, 32, X, Y, Z), n2 = v3(L, 32, X * 2.1 + 5, Y * 2.1, Z * 2.1), n3 = v3(L, 32, X * 4.3, Y * 4.3 + 9, Z * 4.3);
        // cauliflower lobes for dust, torn sheets for steam
        const b = wisp ? n1 * 0.62 + n2 * 0.28 + n3 * 0.1 : Math.sqrt(Math.abs(n1 * 2 - 1)) * 0.6 + Math.sqrt(Math.abs(n2 * 2 - 1)) * 0.28 + n3 * 0.12;
        const e = wisp ? b * 1.75 - 0.42 - r * r * 0.95 : 0.94 - r * 1.14 + (b - 0.55) * 0.9;
        v = Math.max(0, Math.min(1, e * (wisp ? 2 : 3.2))) * Math.min(1, (1 - r) * 3.2);
      }
      den[(k * N + j) * N + i] = v;
    }
    const at = (i: number, j: number, k: number): number => (k * N + j) * N + i, kx = 9 / N, kz = 9 / D;
    for (let k = 0; k < D; k++) for (let j = 0; j < N; j++) { let a = 0, b = 0; for (let i = 0; i < N; i++) { const p = at(N - 1 - i, j, k), m = at(i, j, k); T[0][p] = a; a += den[p] * kx; T[1][m] = b; b += den[m] * kx; } }
    for (let k = 0; k < D; k++) for (let i = 0; i < N; i++) { let a = 0, b = 0; for (let j = 0; j < N; j++) { const p = at(i, N - 1 - j, k), m = at(i, j, k); T[2][p] = a; a += den[p] * kx; T[3][m] = b; b += den[m] * kx; } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 0, b = 0; for (let k = 0; k < D; k++) { const p = at(i, j, D - 1 - k), m = at(i, j, k); T[4][p] = a; a += den[p] * kz; T[5][m] = b; b += den[m] * kz; } }
    const cx = (q % SMOKE_COLS) * N, cy = Math.floor(q / SMOKE_COLS) * N, c = new Float32Array(6), zf = new Float32Array(N * N), zb = new Float32Array(N * N);
    // depth of the visible skin and a blurred copy: their difference is the crease between lobes
    for (let o = 0; o < N * N; o++) { let tr = 1, z = 0, w = 0; for (let k = D - 1; k >= 0; k--) { const d = den[k * N * N + o]; if (d <= 0) continue; const a = tr * (1 - Math.exp(-d * 14 / D)); z += a * (k / D * 2 - 1); w += a; tr -= a; } zf[o] = w > 0.02 ? z / w : -0.4; }
    { const t = new Float32Array(N * N), R = 7; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 0, n = 0; for (let e = -R; e <= R; e++) { const q2 = i + e; if (q2 < 0 || q2 >= N) continue; a += zf[j * N + q2]; n++; } t[j * N + i] = a / n; } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 0, n = 0; for (let e = -R; e <= R; e++) { const q2 = j + e; if (q2 < 0 || q2 >= N) continue; a += t[q2 * N + i]; n++; } zb[j * N + i] = a / n; } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      c.fill(0); let tr = 1, sum = 0, th = 0;
      for (let k = D - 1; k >= 0; k--) { const o = at(i, j, k), d = den[o]; if (d <= 0) continue; const a = 1 - Math.exp(-d * 6.5 / D), w = tr * a; for (let s = 0; s < 6; s++) { const t = T[s][o]; c[s] += w * (0.62 * Math.exp(-t) + 0.38 * Math.exp(-t * 0.28)); } sum += w; tr *= 1 - a; th += d / D; }
      const o = ((cy + j) * W + cx + i) * 4, g = sum > 1e-4 ? 255 / sum : 0; if (!g) c.fill(0);
      const F = j * N + i, h = 2 / N, zx = (zf[j * N + Math.min(N - 1, i + 1)] - zf[j * N + Math.max(0, i - 1)]) / (2 * h), zy = (zf[Math.min(N - 1, j + 1) * N + i] - zf[Math.max(0, j - 1) * N + i]) / (2 * h), nl = 1 / Math.hypot(zx, zy, 1.15), nx = -zx * nl, ny = -zy * nl, nz = 1.15 * nl, wr = (v: number): number => 0.34 + 0.66 * Math.max(0, Math.min(1, v * 0.62 + 0.42)); const cav = Math.max(0, Math.min(1, 0.62 + (zf[F] - zb[F]) * 2.4));
      A[o] = c[0] * g * wr(nx) || 120; A[o + 1] = c[1] * g * wr(-nx) || 120; A[o + 2] = c[2] * g * wr(ny) || 120; A[o + 3] = c[3] * g * wr(-ny) || 120; c[4] *= wr(nz);
      void th; B[o] = c[4] * g || 160; B[o + 1] = c[5] * g || 90; B[o + 2] = cav * 255; B[o + 3] = Math.min(1, sum * 1.03) * 255;
    }
  }
  const mk = (d: Uint8Array): THREE.DataTexture => { const t = new THREE.DataTexture(d, W, H); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  return [mk(A), mk(B)];
}

// ---------------------------------------------------------------- cut-outs
export const FLAKE_COLS = 8, FLAKE_ROWS = 4;
/** Frames of the cut-out sheet. */
export const FL = {
  LINT: 0, LINT2: 1, FIBRE: 2, CURL: 3, SCALE: 4, SCALE2: 5, PETAL: 6, PETAL2: 7,
  BIRCH: 8, OAK: 9, WILLOW: 10, SNOW: 11, CLUMP: 12, ASH: 13, PAPER: 14, NOTE: 15,
  NOTES: 16, FOIL: 17, DOWN: 18, SHAVING: 19, GLINT: 20, NEEDLES: 21, DOT: 22, HALO: 23,
  FELT: 24, FELT2: 25, WEB: 26, SPORE: 27, CROWN: 28, DROP: 29, PSTAR: 30, POWDER: 31,
} as const;
/** canvas channels: r = shade, g = mask of the second colour, b = gloss */
const C = (s: number, m = 0, g = 0, a = 1): string => `rgba(${Math.round(s * 255)},${Math.round(m * 255)},${Math.round(g * 255)},${a})`;

function drawFlakes(rng: Rng): THREE.DataTexture {
  const S = 128, cv = document.createElement('canvas'); cv.width = S * FLAKE_COLS; cv.height = S * FLAKE_ROWS; const g = cv.getContext('2d', { willReadFrequently: true })!;
  const cell = (i: number, f: () => void): void => { g.save(); g.beginPath(); g.rect((i % FLAKE_COLS) * S, Math.floor(i / FLAKE_COLS) * S, S, S); g.clip(); g.translate((i % FLAKE_COLS) * S + S / 2, Math.floor(i / FLAKE_COLS) * S + S / 2); g.scale(S / 2, S / 2); g.lineCap = 'round'; g.lineJoin = 'round'; f(); g.restore(); };
  const fibre = (r: number, w: number, s: number, m = 0, turns = 1): void => { let x = rng.range(-r, r) * 0.6, y = rng.range(-r, r) * 0.6, a = rng.range(0, 6.28), k = rng.range(-1, 1) * 5; g.beginPath(); g.moveTo(x, y); const n = 26; for (let i = 0; i < n; i++) { k += rng.range(-2.6, 2.6); k *= 0.92; a += k * 0.09 * turns; x += Math.cos(a) * r * 0.085; y += Math.sin(a) * r * 0.085; const q = Math.hypot(x, y); if (q > r) { a += 0.7; x *= r / q; y *= r / q; } g.lineTo(x, y); } g.strokeStyle = C(s, m); g.lineWidth = w; g.stroke(); };
  const poly = (p: [number, number][], fill: string | CanvasGradient): void => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
  const grad = (a: number, b: number, m0 = 0, m1 = 0, gl = 0): CanvasGradient => { const q = g.createLinearGradient(0, 0.9, 0, -0.9); q.addColorStop(0, C(a, m0, gl)); q.addColorStop(1, C(b, m1, gl)); return q; };
  const radial = (r: number, st: [number, string][]): CanvasGradient => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  // lint: matted fibres over a soft core
  for (const id of [FL.LINT, FL.LINT2]) cell(id, () => { g.fillStyle = radial(0.7, [[0, C(0.55, 0.2, 0, 0.75)], [0.55, C(0.6, 0.1, 0, 0.35)], [1, C(0.6, 0, 0, 0)]]); g.beginPath(); g.ellipse(0, 0, 0.7, id === FL.LINT ? 0.5 : 0.62, 0.4, 0, 7); g.fill(); for (let i = 0; i < 34; i++) fibre(rng.range(0.4, 0.86), rng.range(0.014, 0.034), rng.range(0.55, 1), rng.chance(0.2) ? 1 : 0, 1.4); });
  cell(FL.FIBRE, () => { g.beginPath(); g.moveTo(-0.85, 0.2); g.bezierCurveTo(-0.3, -0.75, 0.1, 0.8, 0.85, -0.25); g.strokeStyle = C(0.6); g.lineWidth = 0.1; g.stroke(); g.strokeStyle = C(1); g.lineWidth = 0.045; g.stroke(); });
  cell(FL.CURL, () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * 0.21, r = 0.12 + i * 0.0118; const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.86; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = C(0.6); g.lineWidth = 0.1; g.stroke(); g.strokeStyle = C(1); g.lineWidth = 0.045; g.stroke(); });
  // butterfly-wing scales: a rounded shield with a toothed edge and ribs
  for (const id of [FL.SCALE, FL.SCALE2]) cell(id, () => { const w = id === FL.SCALE ? 0.42 : 0.56, t = id === FL.SCALE ? 3 : 5; g.beginPath(); g.moveTo(0, 0.92); g.bezierCurveTo(-w * 0.7, 0.6, -w * 1.1, 0.1, -w, -0.55); for (let i = 0; i < t; i++) { const x0 = -w + 2 * w * i / t, x1 = -w + 2 * w * (i + 1) / t; g.quadraticCurveTo((x0 + x1) / 2, -1.02, x1, -0.55); } g.bezierCurveTo(w * 1.1, 0.1, w * 0.7, 0.6, 0, 0.92); g.closePath(); g.fillStyle = grad(0.55, 1, 0, 1, 0.8); g.fill(); g.clip(); g.lineWidth = 0.03; for (let i = -5; i <= 5; i++) { g.strokeStyle = C(0.45, 0.3, 0.8, 0.7); g.beginPath(); g.moveTo(0, 0.95); g.quadraticCurveTo(i * w * 0.24, 0.3, i * w * 0.22, -0.95); g.stroke(); } });
  cell(FL.PETAL, () => { g.beginPath(); g.moveTo(0, 0.88); g.bezierCurveTo(-0.95, 0.35, -0.7, -0.75, -0.2, -0.86); g.lineTo(0, -0.6); g.lineTo(0.2, -0.86); g.bezierCurveTo(0.7, -0.75, 0.95, 0.35, 0, 0.88); g.fillStyle = grad(0.8, 1, 1, 0, 0.2); g.fill(); g.clip(); g.lineWidth = 0.025; for (let i = -4; i <= 4; i++) { g.strokeStyle = C(0.72, 0.45, 0.2, 0.55); g.beginPath(); g.moveTo(0, 0.9); g.quadraticCurveTo(i * 0.16, 0.1, i * 0.19, -0.7); g.stroke(); } });
  cell(FL.PETAL2, () => { g.beginPath(); g.moveTo(0, 0.88); g.bezierCurveTo(-0.7, 0.5, -0.78, -0.72, 0.05, -0.88); g.bezierCurveTo(0.72, -0.72, 0.7, 0.45, 0, 0.88); g.fillStyle = grad(0.78, 1, 1, 0, 0.2); g.fill(); g.clip(); g.fillStyle = C(0.6, 0.2, 0, 0.28); g.beginPath(); g.ellipse(0.5, 0.1, 0.35, 0.95, 0.2, 0, 7); g.fill(); });
  const leaf = (w: number, teeth: number, d: number, veins: number): void => { const p: [number, number][] = []; const N = 44; for (let s = 0; s < 2; s++) for (let i = 0; i <= N; i++) { const t = s ? 1 - i / N : i / N; const b = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.9) * w * (1 + d * Math.abs(((t * teeth) % 1) * 2 - 1) - d * 0.5); p.push([(s ? 1 : -1) * b, 0.72 - t * 1.6]); } poly(p, grad(0.72, 1, 0.65, 0, 0.35)); g.strokeStyle = C(0.55, 0.7, 0.2); g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0.98); g.lineTo(0, -0.78); g.stroke(); g.lineWidth = 0.026; for (let i = 1; i < veins; i++) { const y = 0.6 - i * 1.25 / veins, q = w * 0.8 * Math.sin(Math.PI * i / veins + 0.3); g.beginPath(); g.moveTo(0, y); g.lineTo(-q, y - 0.24); g.moveTo(0, y); g.lineTo(q, y - 0.24); g.stroke(); } };
  cell(FL.BIRCH, () => leaf(0.62, 11, 0.16, 7)); cell(FL.OAK, () => leaf(0.7, 4, 0.7, 5)); cell(FL.WILLOW, () => leaf(0.24, 14, 0.06, 9));
  cell(FL.SNOW, () => { for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.strokeStyle = C(1, 0, 1); g.lineWidth = 0.085; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.86); g.stroke(); g.lineWidth = 0.06; for (const [y, l] of [[0.34, 0.2], [0.55, 0.24], [0.74, 0.13]]) { g.beginPath(); g.moveTo(-l, -y - l * 0.75); g.lineTo(0, -y); g.lineTo(l, -y - l * 0.75); g.stroke(); } g.restore(); } g.fillStyle = C(1, 0, 1); g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(Math.sin(k * Math.PI / 3) * 0.2, Math.cos(k * Math.PI / 3) * 0.2); g.closePath(); g.fill(); });
  cell(FL.CLUMP, () => { for (let i = 0; i < 26; i++) { const a = rng.range(0, 6.28), r = rng.range(0, 0.48); g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); const q = rng.range(0.14, 0.34); g.fillStyle = radial(q, [[0, C(1, 0, 0.6, 0.9)], [0.6, C(0.95, 0, 0.5, 0.55)], [1, C(0.9, 0, 0, 0)]]); g.fillRect(-q, -q, 2 * q, 2 * q); g.restore(); } });
  const shard = (n: number, r0: number, r1: number, fill: string | CanvasGradient): void => { const p: [number, number][] = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rng.range(-0.18, 0.18), r = rng.range(r0, r1); p.push([Math.cos(a) * r, Math.sin(a) * r * 0.8]); } poly(p, fill); };
  cell(FL.ASH, () => { shard(15, 0.4, 0.88, grad(0.45, 0.9, 0, 0)); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rng.range(-0.7, 0.7), rng.range(-0.6, 0.6), rng.range(0.03, 0.14), 0, 7); g.fill(); } g.globalCompositeOperation = 'source-atop'; g.strokeStyle = C(0.3, 1, 0, 0.8); g.lineWidth = 0.05; for (let i = 0; i < 4; i++) fibre(0.8, 0.045, 0.35, 1); });
  cell(FL.PAPER, () => { poly([[-0.6, -0.5], [0.42, -0.66], [0.7, 0.42], [-0.44, 0.62]], grad(0.85, 1)); g.strokeStyle = C(0.35, 1, 0, 0.75); g.lineWidth = 0.035; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.38, -0.24 + i * 0.2); g.lineTo(0.42 - (i === 3 ? 0.4 : 0), -0.36 + i * 0.2); g.stroke(); } });
  const quaver = (x: number, y: number, s: number): void => { g.beginPath(); g.ellipse(x, y, 0.2 * s, 0.145 * s, -0.4, 0, 7); g.fill(); g.fillRect(x + 0.14 * s, y - 0.98 * s, 0.065 * s, 0.96 * s); };
  cell(FL.NOTE, () => { g.fillStyle = grad(0.7, 1, 0, 0, 1); quaver(-0.18, 0.56, 1.35); g.beginPath(); g.moveTo(0.0, -0.76); g.bezierCurveTo(0.06, -0.4, 0.62, -0.32, 0.42, 0.18); g.bezierCurveTo(0.46, -0.16, 0.2, -0.24, 0.02, -0.3); g.fill(); });
  cell(FL.NOTES, () => { g.fillStyle = grad(0.7, 1, 0, 0, 1); quaver(-0.52, 0.6, 1.15); quaver(0.34, 0.46, 1.15); poly([[-0.36, -0.53], [0.575, -0.68], [0.575, -0.42], [-0.36, -0.27]], C(1, 0, 1)); });
  cell(FL.FOIL, () => { shard(9, 0.35, 0.86, grad(0.6, 1, 0, 0, 1)); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = C(0.5, 0.5, 1, 0.8); g.lineWidth = 0.04; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(rng.range(-0.8, 0.8), -0.9); g.lineTo(rng.range(-0.8, 0.8), 0.9); g.stroke(); } });
  cell(FL.DOWN, () => { g.strokeStyle = C(1, 0, 0, 0.8); for (let i = 0; i < 40; i++) { const t = i / 40, y = 0.6 - t * 1.3, w = Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.72; g.lineWidth = 0.022; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * w * 0.6, y - 0.03, s * w * rng.range(0.7, 1), y - 0.3 - rng.range(0, 0.12)); g.stroke(); } } g.strokeStyle = C(0.8); g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.05, 0.92); g.quadraticCurveTo(-0.04, 0.2, 0, -0.75); g.stroke(); });
  cell(FL.SHAVING, () => { for (let i = 0; i < 42; i++) { const a = i / 42 * 8.2, r = 0.2 + i * 0.0145; const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.62; g.strokeStyle = C(0.58 + 0.42 * Math.max(0, Math.sin(a)), i % 3 ? 0 : 0.5); g.lineWidth = 0.2; g.beginPath(); g.moveTo(x, y); g.lineTo(Math.cos(a + 0.2) * (r + 0.0145), Math.sin(a + 0.2) * (r + 0.0145) * 0.62); g.stroke(); } });
  // emissive shapes
  const ray = (a: number, l: number, w: number): void => { g.save(); g.rotate(a); poly([[-w, 0], [0, -l], [w, 0], [0, l]], C(1)); g.restore(); };
  cell(FL.GLINT, () => { g.fillStyle = radial(0.4, [[0, C(1, 0, 0, 1)], [0.35, C(1, 0, 0, 0.4)], [1, C(1, 0, 0, 0)]]); g.fillRect(-1, -1, 2, 2); ray(0, 0.94, 0.045); ray(Math.PI / 2, 0.62, 0.04); });
  cell(FL.NEEDLES, () => { for (let i = 0; i < 9; i++) ray(rng.range(0, 3.14), rng.range(0.4, 0.95), 0.03); g.fillStyle = radial(0.35, [[0, C(1)], [0.5, C(1, 0, 0, 0.5)], [1, C(1, 0, 0, 0)]]); g.fillRect(-1, -1, 2, 2); });
  cell(FL.DOT, () => { g.fillStyle = radial(0.9, [[0, C(1)], [0.25, C(1, 0, 0, 0.8)], [0.6, C(1, 0, 0, 0.22)], [1, C(1, 0, 0, 0)]]); g.fillRect(-1, -1, 2, 2); });
  cell(FL.HALO, () => { g.strokeStyle = C(1); g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 0.8, 0, 7); g.stroke(); g.fillStyle = radial(0.8, [[0, C(1, 0, 0, 0)], [0.7, C(1, 0, 0, 0.06)], [1, C(1, 0, 0, 0.4)]]); g.beginPath(); g.arc(0, 0, 0.8, 0, 7); g.fill(); });
  // felt patches with running stitch (Nål's quilt)
  for (const id of [FL.FELT, FL.FELT2]) cell(id, () => { const p: [number, number][] = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) { const t = i / 9 * 1.6 - 0.8, z = i % 2 ? 0.84 : 0.77; p.push(s === 0 ? [t, -z] : s === 1 ? [z, t] : s === 2 ? [-t, z] : [-z, -t]); } poly(p, C(0.86)); g.save(); g.clip(); if (id === FL.FELT) { g.fillStyle = C(0.8, 0.8, 0, 0.55); for (let i = -2; i <= 2; i += 1) { g.fillRect(i * 0.36 - 0.09, -1, 0.18, 2); g.fillRect(-1, i * 0.36 - 0.09, 2, 0.18); } } else { g.fillStyle = C(1, 1); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { g.beginPath(); g.arc(i * 0.36 + (j & 1) * 0.18, j * 0.36, 0.085, 0, 7); g.fill(); } } for (let i = 0; i < 160; i++) { g.strokeStyle = C(rng.range(0.5, 1), 0, 0, 0.25); g.lineWidth = 0.014; const x = rng.range(-0.9, 0.9), y = rng.range(-0.9, 0.9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng.range(-0.12, 0.12), y + rng.range(-0.12, 0.12)); g.stroke(); } g.restore(); g.setLineDash([0.13, 0.1]); g.strokeStyle = C(1, 1); g.lineWidth = 0.05; g.strokeRect(-0.62, -0.62, 1.24, 1.24); g.setLineDash([]); });
  cell(FL.WEB, () => { g.strokeStyle = C(1, 0, 0.6, 0.95); g.lineWidth = 0.028; const n = 9, an: number[] = []; for (let i = 0; i < n; i++) an.push(i / n * 6.283 + rng.range(-0.15, 0.15)); for (const a of an) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 0.95, Math.sin(a) * 0.95); g.stroke(); } g.lineWidth = 0.02; for (let r = 0.16; r < 0.92; r += 0.13) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = an[i % n], b = an[(i + 1) % n], q = r + rng.range(-0.02, 0.02); if (!i) g.moveTo(Math.cos(a) * q, Math.sin(a) * q); const m = (a + b + (b < a ? 6.283 : 0)) / 2; g.quadraticCurveTo(Math.cos(m) * q * 0.82, Math.sin(m) * q * 0.82, Math.cos(b) * q, Math.sin(b) * q); } g.stroke(); } });
  cell(FL.SPORE, () => { g.strokeStyle = C(0.8, 0.5, 0, 0.9); g.lineWidth = 0.04; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * 0.4, Math.sin(a) * 0.4); g.lineTo(Math.cos(a) * 0.72, Math.sin(a) * 0.72); g.stroke(); } g.fillStyle = radial(0.55, [[0, C(1)], [0.6, C(0.85)], [0.85, C(0.6, 0.6)], [1, C(0.5, 1, 0, 0)]]); g.beginPath(); g.arc(0, 0, 0.55, 0, 7); g.fill(); });
  cell(FL.CROWN, () => { g.lineWidth = 0.07; for (let i = 0; i < 9; i++) { const t = i / 8 * 2 - 1, h = 0.5 + rng.range(0.1, 0.55) * (1 - t * t * 0.6); g.strokeStyle = C(1, 0, 1, 0.75); g.beginPath(); g.moveTo(t * 0.36, 0.8); g.quadraticCurveTo(t * 0.5, 0.8 - h * 0.7, t * 0.85, 0.72 - h); g.stroke(); g.fillStyle = C(1, 0, 1); g.beginPath(); g.arc(t * 0.86, 0.68 - h, 0.07, 0, 7); g.fill(); } g.fillStyle = C(0.9, 0, 1, 0.45); g.beginPath(); g.ellipse(0, 0.8, 0.5, 0.12, 0, 0, 7); g.fill(); });
  cell(FL.DROP, () => { g.fillStyle = radial(0.7, [[0, C(0.35, 0, 1, 0.35)], [0.7, C(0.6, 0, 1, 0.55)], [0.95, C(1, 0, 1, 0.95)], [1, C(1, 0, 1, 0)]]); g.beginPath(); g.arc(0, 0, 0.7, 0, 7); g.fill(); g.fillStyle = C(1, 0, 1); g.beginPath(); g.ellipse(-0.24, -0.3, 0.16, 0.1, -0.7, 0, 7); g.fill(); });
  cell(FL.PSTAR, () => { const p: [number, number][] = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, r = i % 2 ? 0.4 : 0.94; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(p, C(0.8, 0, 1)); for (let i = 0; i < 10; i++) { const q = p[(i + 1) % 10]; poly([[0, 0], p[i], q], C(i % 2 ? 0.62 : 1, 0, 1)); } });
  cell(FL.POWDER, () => { for (let i = 0; i < 90; i++) { const a = rng.range(0, 6.28), r = Math.sqrt(rng.next()) * 0.85; g.fillStyle = C(rng.range(0.7, 1), rng.next() < 0.3 ? 1 : 0, 0.7, rng.range(0.4, 1) * (1 - r * 0.8)); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, rng.range(0.014, 0.05), 0, 7); g.fill(); } });
  const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data; // premultiply so mips and bilinear stay clean
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; d[i] *= a; d[i + 1] *= a; d[i + 2] *= a; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), cv.width, cv.height); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

let done = false;
/** Idempotent. ~200 ms the first time. */
export function initAtlas(): void {
  if (done) return; done = true; const rng = new Rng('vitrine-fx');
  FX.tFxN.value = makeNoise(rng); const [a, b] = makeSmoke(rng); FX.tSmokeA.value = a; FX.tSmokeB.value = b; FX.tFlake.value = drawFlakes(rng);
}
