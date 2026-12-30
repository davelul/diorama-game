/**
 * The cabinet's materials, painted once into small tileable canvases and handed to CSS as custom properties:
 * --tx-paper, --tx-felt, --tx-wood, --tx-peg, --tx-linen, --tx-enamel. About 60 ms in total, then static.
 */
import { Rng } from '@/core/rng';

type RGB = [number, number, number];
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Periodic value noise on a w×h lattice. */
function lattice(rng: Rng, w: number, h: number): (x: number, y: number) => number {
  const g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = rng.next();
  const sm = (t: number): number => t * t * (3 - 2 * t);
  return (x, y) => { x = ((x % w) + w) % w; y = ((y % h) + h) % h; const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi), x1 = (xi + 1) % w, y1 = (yi + 1) % h; const a = g[yi * w + xi], b = g[yi * w + x1], c = g[y1 * w + xi], d = g[y1 * w + x1]; return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v; };
}
function paint(w: number, h: number, f: (x: number, y: number) => RGB, after?: (c: CanvasRenderingContext2D) => void): Promise<string> {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!; const im = c.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = f(x, y); im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; }
  c.putImageData(im, 0, 0); after?.(c);
  return new Promise((res) => cv.toBlob((b) => res(b ? URL.createObjectURL(b) : cv.toDataURL())));
}

let done: Promise<void> | null = null;
export function installTextures(): Promise<void> {
  return (done ??= (async () => {
    const r = new Rng('cabinet'); const set = (n: string, url: string): void => document.documentElement.style.setProperty(n, `url("${url}")`);
    // paper: warm, faintly mottled, a few fibres
    const pa = lattice(r, 8, 8), pb = lattice(r, 64, 64), pc = lattice(r, 128, 128); const p0 = hex('#e6dabd'), p1 = hex('#f3ebd8');
    const paper = paint(256, 256, (x, y) => { const n = pa(x / 32, y / 32) * 0.5 + pb(x / 4, y / 4) * 0.28 + pc(x / 2, y / 2) * 0.22; const g = (r.next() - 0.5) * 7; const c = mix(p0, p1, n * 1.15); return [c[0] + g, c[1] + g, c[2] + g]; }, (c) => {
      for (let i = 0; i < 70; i++) { const x = r.range(6, 250), y = r.range(6, 250), a = r.range(0, 6.28), l = r.range(3, 11); c.strokeStyle = r.chance(0.6) ? `rgba(120,96,58,${r.range(0.06, 0.2)})` : `rgba(255,255,250,${r.range(0.2, 0.5)})`; c.lineWidth = r.range(0.4, 0.9); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r.range(-2, 2), y + Math.sin(a) * l * 0.5 + r.range(-2, 2), x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(126,90,40,${r.range(0.08, 0.2)})`; c.beginPath(); c.arc(r.range(4, 252), r.range(4, 252), r.range(0.4, 1.1), 0, 7); c.fill(); }
    });
    // felt: dense short fibre, bottle green
    const fa = lattice(r, 6, 6), fb = lattice(r, 96, 96); const f0 = hex('#102620'), f1 = hex('#1d3f37');
    const felt = paint(192, 192, (x, y) => { const n = fa(x / 32, y / 32) * 0.35 + fb(x / 2, y / 2) * 0.35 + r.next() * 0.3; return mix(f0, f1, n); }, (c) => {
      for (let i = 0; i < 900; i++) { const x = r.range(0, 192), y = r.range(0, 192), a = r.range(0, 6.28), l = r.range(2, 5); c.strokeStyle = r.chance(0.5) ? `rgba(120,170,150,${r.range(0.03, 0.09)})` : `rgba(4,14,11,${r.range(0.08, 0.2)})`; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    });
    // walnut: long horizontal grain with pores
    const wa = lattice(r, 4, 24), wb = lattice(r, 8, 128), wc = lattice(r, 32, 256); const w0 = hex('#2a1a10'), w1 = hex('#5a3a22'), w2 = hex('#7a5230');
    const wood = paint(512, 256, (x, y) => { const warp = wa(x / 128, y / 10.667) * 14; const ring = 0.5 + 0.5 * Math.sin((y + warp) * 0.196 + wa(x / 128, y / 10.667) * 5); const g = wb(x / 64, (y + warp * 0.3) / 2) * 0.55 + wc(x / 16, y) * 0.45; const n = ring * 0.42 + g * 0.58; const c = n < 0.55 ? mix(w0, w1, n / 0.55) : mix(w1, w2, (n - 0.55) / 0.45); return c; }, (c) => {
      for (let i = 0; i < 420; i++) { c.strokeStyle = `rgba(18,9,4,${r.range(0.12, 0.4)})`; c.lineWidth = r.range(0.4, 0.9); const x = r.range(0, 500), y = r.range(0, 256), l = r.range(3, 16); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + r.range(-0.4, 0.4)); c.stroke(); }
    });
    // pegboard: painted hardboard with drilled holes on a 32 px grid
    const ga = lattice(r, 16, 16), gb = lattice(r, 128, 128); const g0 = hex('#27453d'), g1 = hex('#315449');
    const peg = paint(128, 128, (x, y) => mix(g0, g1, ga(x / 8, y / 8) * 0.55 + gb(x, y) * 0.45), (c) => {
      for (let y = 16; y < 128; y += 32) for (let x = 16; x < 128; x += 32) { const g = c.createRadialGradient(x, y - 0.6, 1, x, y, 3.6); g.addColorStop(0, '#060c0a'); g.addColorStop(0.75, '#0a1512'); g.addColorStop(1, 'rgba(10,21,18,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 3.8, 0, 7); c.fill(); c.strokeStyle = 'rgba(190,225,208,.16)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y + 0.5, 3.4, 0.4, 2.7); c.stroke(); }
    });
    // linen dust cloth: plain weave
    const la = lattice(r, 8, 8), lb = lattice(r, 64, 64); const l0 = hex('#b9b2a0'), l1 = hex('#ddd6c4');
    const linen = paint(128, 128, (x, y) => { const v = (Math.sin(x * Math.PI / 2) * 0.5 + 0.5) * ((y >> 1) & 1 ? 0.7 : 0.3) + (Math.sin(y * Math.PI / 2) * 0.5 + 0.5) * ((x >> 1) & 1 ? 0.3 : 0.7); return mix(l0, l1, v * 0.42 + la(x / 16, y / 16) * 0.33 + lb(x / 2, y / 2) * 0.25); });
    // enamel: almost flat, orange-peel sheen
    const ea = lattice(r, 24, 24), eb = lattice(r, 64, 64); const e0 = hex('#14302a'), e1 = hex('#1a3a33');
    const enamel = paint(192, 192, (x, y) => mix(e0, e1, ea(x / 8, y / 8) * 0.55 + eb(x / 3, y / 3) * 0.35 + r.next() * 0.1));
    const [a, b, c, d, e, f] = await Promise.all([paper, felt, wood, peg, linen, enamel]);
    set('--tx-paper', a); set('--tx-felt', b); set('--tx-wood', c); set('--tx-peg', d); set('--tx-linen', e); set('--tx-enamel', f);
  })());
}
