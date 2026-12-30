export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const invLerp = (a: number, b: number, x: number): number => clamp01((x - a) / (b - a));
export const smooth = (a: number, b: number, x: number): number => { const t = invLerp(a, b, x); return t * t * (3 - 2 * t); };
/** Frame-rate independent exponential approach. */
export const damp = (a: number, b: number, lambda: number, dt: number): number => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const wrapAngle = (a: number): number => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const lerpAngle = (a: number, b: number, t: number): number => a + wrapAngle(b - a) * t;
export const hypot2 = (x: number, z: number): number => Math.sqrt(x * x + z * z);
/** Smooth minimum (polynomial). */
export const smin = (a: number, b: number, k: number): number => { const h = clamp01(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h); };
export const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);

// ---- value/simplex-ish noise usable from both sim (heights) and art ----
const h2 = (x: number, y: number): number => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** 2D value noise in [0,1], C2 continuous. */
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}
/** Fractal noise in roughly [-1,1]. */
export function fbm2(x: number, y: number, oct = 4, lac = 2.03, gain = 0.5): number {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * (noise2(x, y) * 2 - 1); n += a; x = x * lac + 17.3; y = y * lac + 9.1; a *= gain; }
  return s / n;
}
/** Ridged fractal noise [0,1] — cliffs, dunes, mountains. */
export function ridge2(x: number, y: number, oct = 4): number {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { const r = 1 - Math.abs(noise2(x, y) * 2 - 1); s += a * r * r; n += a; x = x * 2.07 + 3.7; y = y * 2.07 + 11.9; a *= 0.5; }
  return s / n;
}
