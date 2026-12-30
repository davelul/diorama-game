/** A small QR encoder: bytes, versions 1–10, error correction M. Enough for a link. After ISO/IEC 18004. */
const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];                       // check bytes per block
const BLOCKS: number[][] = [[], [16], [28], [44], [32, 32], [43, 43], [27, 27, 27, 27], [31, 31, 31, 31], [38, 38, 39, 39], [36, 36, 36, 37, 37], [43, 43, 43, 43, 44]];
const ALIGN: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a: number, b: number): number => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function check(data: number[], n: number): number[] {
  let g = [1]; for (let i = 0; i < n; i++) { const m = new Array<number>(g.length + 1).fill(0); g.forEach((c, k) => { m[k] ^= c; m[k + 1] ^= mul(c, EXP[i]); }); g = m; }
  const r = [...data, ...new Array<number>(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, k) => { r[i + k] ^= mul(c, f); }); } return r.slice(data.length);
}
const MASK = [(r: number, c: number) => (r + c) % 2, (r: number) => r % 2, (_: number, c: number) => c % 3, (r: number, c: number) => (r + c) % 3, (r: number, c: number) => ((r >> 1) + Math.floor(c / 3)) % 2, (r: number, c: number) => ((r * c) % 2) + ((r * c) % 3), (r: number, c: number) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r: number, c: number) => (((r + c) % 2) + ((r * c) % 3)) % 2];
const bch = (v: number, poly: number, len: number): number => { let x = v << len; const top = 31 - Math.clz32(poly); for (let i = 31 - Math.clz32(x || 1); i >= top; i = 31 - Math.clz32(x || 1)) x ^= poly << (i - top); return (v << len) | x; };

/** Rows of dark/light modules, or null when the text is too long. */
export function qr(text: string): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(text)]; let ver = 1; const room = (v: number): number => BLOCKS[v].reduce((a, b) => a + b, 0) - (v > 9 ? 3 : 2); while (ver <= 10 && room(ver) < bytes.length) ver++; if (ver > 10) return null;
  const bits: number[] = []; const put = (v: number, n: number): void => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); }; const cap = BLOCKS[ver].reduce((a, b) => a + b, 0);
  put(4, 4); put(bytes.length, ver > 9 ? 16 : 8); for (const b of bytes) put(b, 8); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const code: number[] = []; for (let i = 0; i < bits.length; i += 8) code.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0)); for (let i = 0; code.length < cap; i++) code.push(i % 2 ? 17 : 236);
  let at = 0; const data = BLOCKS[ver].map((n) => code.slice(at, (at += n))), ecc = data.map((d) => check(d, EC[ver])); const all: number[] = [];
  for (let i = 0; i < Math.max(...BLOCKS[ver]); i++) for (const d of data) if (i < d.length) all.push(d[i]); for (let i = 0; i < EC[ver]; i++) for (const e of ecc) all.push(e[i]);

  const N = 17 + ver * 4, m: (boolean | null)[][] = Array.from({ length: N }, () => new Array<boolean | null>(N).fill(null)); const fixed = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const set = (r: number, c: number, v: boolean): void => { if (r < 0 || c < 0 || r >= N || c >= N) return; m[r][c] = v; fixed[r][c] = true; };
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(r0 + r, c0 + c, d < 2 || d === 3); }
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const A = ALIGN[ver]; for (const r0 of A) for (const c0 of A) { if ((r0 === 6 && c0 === 6) || (r0 === 6 && c0 === N - 7) || (r0 === N - 7 && c0 === 6)) continue; for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(r0 + r, c0 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1); }
  if (ver > 6) { const v = bch(ver, 0x1f25, 12); for (let i = 0; i < 18; i++) { const b = !!((v >> i) & 1), r = Math.floor(i / 3), c = N - 11 + (i % 3); set(r, c, b); set(c, r, b); } }
  const format = (k: number): void => { const f = bch(k, 0x537, 10) ^ 0x5412, b = (i: number): boolean => !!((f >> i) & 1); for (let i = 0; i < 6; i++) set(i, 8, b(i)); set(7, 8, b(6)); set(8, 8, b(7)); set(8, 7, b(8)); for (let i = 9; i < 15; i++) set(8, 14 - i, b(i)); for (let i = 0; i < 8; i++) set(8, N - 1 - i, b(i)); for (let i = 8; i < 15; i++) set(N - 15 + i, 8, b(i)); set(N - 8, 8, true); };   // level M = 00, so the five bits are just the mask
  format(0); let k = 0, up = true; for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (!fixed[r][x]) { m[r][x] = k < all.length * 8 ? !!((all[k >> 3] >> (7 - (k & 7))) & 1) : false; k++; } } up = !up; }
  let best: boolean[][] = [], least = Infinity;
  for (let f = 0; f < 8; f++) { format(f); const x = m.map((row, r) => row.map((v, c) => (fixed[r][c] ? !!v : !!v !== (MASK[f](r, c) === 0)))); const p = penalty(x); if (p < least) { least = p; best = x; } }
  return best;
}
function penalty(m: boolean[][]): number {
  const N = m.length; let p = 0, dark = 0; const line = (g: (i: number) => boolean): void => { let run = 1; for (let i = 1; i <= N; i++) { if (i < N && g(i) === g(i - 1)) run++; else { if (run > 4) p += run - 2; run = 1; } } const s = Array.from({ length: N }, (_, i) => (g(i) ? '1' : '0')).join(''); for (const f of ['10111010000', '00001011101']) for (let i = s.indexOf(f); i >= 0; i = s.indexOf(f, i + 1)) p += 40; };
  for (let r = 0; r < N; r++) { line((i) => m[r][i]); line((i) => m[i][r]); for (let c = 0; c < N; c++) { if (m[r][c]) dark++; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; } }
  return p + Math.floor(Math.abs((dark * 20) / (N * N) - 10)) * 10;
}
/** One path, one colour; scale with CSS. Leaves the quiet zone of four modules. */
export function qrSvg(text: string): string {
  const m = qr(text); if (!m) return ''; const N = m.length; let d = ''; m.forEach((row, r) => { for (let c = 0; c < N; c++) if (row[c]) { let w = 1; while (row[c + w]) w++; d += `M${c + 4} ${r + 4}h${w}v1h-${w}z`; c += w; } });
  return `<svg class="qr" viewBox="0 0 ${N + 8} ${N + 8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${N + 8}v${N + 8}H0z"/><path fill="#0c1330" d="${d}"/></svg>`;
}
