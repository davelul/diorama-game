/** Those who live here: a cat who is off duty, a heron who is not, and a bamboo pipe that has said the same thing every nine seconds since it was hung. */
import { ball, box, lathe, ring, stone, tube, type Batch, type V3 } from '@/kit';
import { bambooPole } from './stones';

/** Curled up on a cushion, nose under tail. About 0.55 across. */
export function sleepingCat(b: Batch): void {
  const white = '#f2ebdf', rust = '#c8772f', soot = '#2c2826';
  b.add(box(0.72, 0.09, 0.62, { bevel: 0.04, wobble: 0.01, rng: b.rng }).warp((p) => { const k = 1 - 0.16 * Math.max(0, 1 - (p[0] * p[0] + p[2] * p[2]) * 7); if (p[1] > 0) p[1] *= k; }), 'silk', { at: [0, 0.045, 0], color: '#3f4f86' }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(tube([[x * 0.34, 0.05, z * 0.29], [x * 0.39, 0.035, z * 0.33], [x * 0.41, 0.012, z * 0.37]], 0.012, { around: 5 }), 'rope', { color: '#e6d6b0' });
  b.node('cat', [0, 0.09, 0], 0, (q) => {
    // the back is an arc, thick at the haunches
    const arc = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; const P: V3[] = []; for (let i = 0; i <= 9; i++) P.push(arc(0.5 + (i / 9) * 4.1, 0.135, 0.105)); q.add(tube(P, (t) => 0.075 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.08)) + 0.012 * Math.sin(t * 9), { around: 14 }).paint((x, y, z) => { const n = Math.sin(x * 21 + 1) + Math.sin(z * 24 + y * 9 + 2); return n > 0.65 ? [0.78, 0.36, 0.11] : n < -0.85 ? [0.08, 0.07, 0.07] : [1, 1, 1]; }), 'felt', { color: white, jitter: 0 });
    q.add(ball(0.13, 14, 0.8), 'felt', { at: [-0.13, 0.095, -0.05], color: rust });
    q.add(tube([[-0.17, 0.06, 0.02], [-0.2, 0.05, 0.12], [-0.11, 0.045, 0.22], [0.02, 0.05, 0.245], [0.12, 0.07, 0.215]], (t) => 0.036 - 0.008 * t, { around: 8 }), 'felt', { color: soot });
    // head on paws
    q.add(ball(0.092, 14, 0.86).scale(1.05, 1, 1), 'felt', { at: [0.11, 0.105, 0.13], color: white }); q.add(ball(0.06, 10, 0.6).scale(1, 1, 0.9), 'felt', { at: [0.155, 0.15, 0.11], rot: [0, 0.4, -0.5], color: rust }); q.add(ball(0.04, 9, 0.7), 'felt', { at: [0.13, 0.082, 0.205], color: white }); q.add(ball(0.009, 6), 'matte', { at: [0.138, 0.096, 0.243], color: '#cf8078' });
    for (const s of [-1, 1]) { q.add(lathe([[0.034, 0], [0.02, 0.036], [0.003, 0.066]], 5, { bevel: 0.003 }).scale(1, 1, 0.55), 'felt', { at: [0.11 + s * 0.055, 0.168, 0.12], rot: [-0.2, 0.2, -s * 0.28], color: s > 0 ? rust : soot }); q.add(tube([[0.128 + s * 0.05, 0.107, 0.207], [0.13 + s * 0.036, 0.101, 0.214], [0.132 + s * 0.022, 0.106, 0.213]], 0.0035, { around: 4 }), 'matte', { color: '#3a2a22' }); }
    q.add(ball(0.04, 8, 0.6).scale(0.8, 1, 1.5), 'felt', { at: [0.03, 0.03, 0.2], rot: 0.7, color: white });
  }, (o, t) => { const k = Math.sin(t * 1.25); o.scale.set(1 + 0.012 * k, 1 + 0.045 * k, 1 + 0.012 * k); });
}
/** Grey heron, in to the ankles, pretending to be a branch. Faces +Z; feet at y = 0 (the pond floor), `depth` of water above. */
export function heron(b: Batch, depth = 0.3): void {
  const grey = '#8f9aa6', pale = '#e9ebea', dark = '#262c38', leg = '#8b7d4a'; const h = depth + 0.62;
  for (const s of [-1, 1]) { b.add(tube([[s * 0.05, 0, s * 0.05], [s * 0.05, h * 0.52, s * 0.05 - 0.03], [s * 0.045, h, 0]], 0.014, { around: 6 }), 'matte', { color: leg }); b.add(ball(0.021, 7), 'matte', { at: [s * 0.05, h * 0.52, s * 0.05 - 0.03], color: leg }); }
  b.node('heron', [0, h, 0], 0, (q) => {
    q.add(ball(0.17, 16, 0.78).scale(0.78, 1, 1.75).warp((p) => { if (p[2] < 0) { p[1] -= p[2] * p[2] * 0.7; p[0] *= 1 + p[2] * 1.3; } }), 'felt', { at: [0, 0.1, -0.03], rot: [-0.32, 0, 0], color: grey }); q.add(ball(0.11, 12, 0.85).scale(0.75, 1, 1.3), 'felt', { at: [0, 0.075, 0.13], color: pale });
    for (const s of [-1, 1]) { q.add(ball(0.15, 12).scale(0.18, 0.66, 1.62), 'felt', { at: [s * 0.105, 0.115, -0.06], rot: [-0.36, s * 0.1, 0], color: '#a3adb8' }); q.add(ball(0.1, 10).scale(0.16, 0.4, 1.7), 'felt', { at: [s * 0.07, 0.03, -0.26], rot: [-0.5, s * 0.2, 0], color: dark }); }
    for (let i = 0; i < 4; i++) q.add(tube([[(i - 1.5) * 0.02, 0.08, 0.2], [(i - 1.5) * 0.026, -0.02, 0.235], [(i - 1.5) * 0.03, -0.12, 0.225]], (t) => 0.008 * (1.1 - t), { around: 4 }), 'felt', { color: pale });
    q.node('heronneck', [0, 0.13, 0.17], 0, (n) => {
      const N: V3[] = [[0, 0, 0], [0, 0.07, 0.1], [0, 0.2, 0.115], [0, 0.31, 0.035], [0, 0.43, 0.02], [0, 0.52, 0.075]]; n.add(tube(N, (t) => 0.052 - 0.026 * Math.min(1, t * 1.5), { around: 10 }), 'felt', { color: '#dfe2e3' }); n.add(tube(N.map(([x, y, z]): V3 => [x, y - 0.012, z + 0.02]), (t) => 0.02 - 0.006 * t, { around: 6 }), 'felt', { color: '#4a4f5a' });
      n.add(ball(0.046, 12, 0.85).scale(0.85, 1, 1.4), 'felt', { at: [0, 0.545, 0.105], color: pale }); n.add(lathe([[0.024, 0], [0.018, 0.06], [0.009, 0.16], [0.001, 0.25]], 8, { bevel: 0 }).scale(0.8, 1, 1), 'lacquer', { at: [0, 0.54, 0.155], rot: [Math.PI / 2 + 0.12, 0, 0], color: '#d9a13a' }); for (const s of [-1, 1]) { n.add(ball(0.034, 8).scale(0.24, 0.5, 1.9), 'felt', { at: [s * 0.03, 0.572, 0.085], color: dark }); n.add(ball(0.009, 7), 'lacquer', { at: [s * 0.036, 0.55, 0.135], color: '#e8c53a' }); }
      n.add(tube([[0, 0.58, 0.05], [0, 0.565, -0.06], [0, 0.52, -0.16]], (t) => 0.008 * (1 - t * 0.8), { around: 4 }), 'felt', { color: dark });
    }, (o, t) => { const c = t % 23, j = c > 17 && c < 18.6 ? Math.sin(((c - 17) / 1.6) * Math.PI) : 0; o.rotation.x = 0.04 * Math.sin(t * 0.7) + 1.25 * j * j * j; o.rotation.y = (1 - j) * (0.5 * Math.sin(t * 0.19) + 0.25 * Math.sin(t * 0.47)); });
  }, (o, t) => { const c = t % 23, j = c > 16.6 && c < 19 ? Math.sin(((c - 16.6) / 2.4) * Math.PI) : 0; o.rotation.x = 0.28 * j; });
}
/** seconds between two knocks */
const BEAT = 9;
/** The deer-scarer: fills, tips, empties, knocks. No deer have ever come. Water runs from the back; faces +Z. */
export function shishiOdoshi(b: Batch): void {
  for (const s of [-1, 1]) bambooPole(b, [s * 0.13, -0.1, 0], [s * 0.13, 0.62, 0], 0.03); b.add(tube([[-0.18, 0.47, 0], [0.18, 0.47, 0]], 0.014, { around: 7 }), 'bark', { color: '#6a5036' });
  bambooPole(b, [0.0, -0.1, -0.86], [0.0, 1.0, -0.86], 0.045); bambooPole(b, [0, 0.9, -0.95], [0, 0.79, -0.32], 0.028); for (const y of [0.85, 0.88, 0.91]) b.add(ring(0.05, 0.009, 12, 5), 'rope', { at: [0, y, -0.86], color: '#4b3a2a' });
  b.add(stone(0.3, 0.24, 0.26, { rng: b.rng, round: 0.6, rough: 0.05, detail: 4 }), 'rock', { at: [0, 0.06, -0.52], color: '#90929b', top: 'moss', topAmount: 0.3 }); b.add(stone(0.62, 0.28, 0.5, { rng: b.rng, round: 0.6, rough: 0.06, detail: 5, cuts: 5 }), 'rock', { at: [0, 0.0, 0.62], color: '#999ca7', top: 'moss', topAmount: 0.4 });
  b.node('odoshi', [0, 0.47, 0], 0, (q) => { bambooPole(q, [0, 0, -0.58], [0, 0, 0.52], 0.056); q.add(ball(0.042, 9).scale(1, 1, 0.4), 'matte', { at: [0, 0.0, 0.525], color: '#2c2a18' }); }, (o, t) => { const c = (t % BEAT) / BEAT; let a: number; if (c < 0.84) a = 0.42; else if (c < 0.89) { const k = (c - 0.84) / 0.05; a = 0.42 - 0.98 * k * k; } else if (c < 0.920) a = -0.56 + 0.03 * Math.sin((c - 0.89) * 200) * (1 - (c - 0.89) / 0.03); else { const k = Math.min(1, (c - 0.920) / 0.055); a = -0.56 + 0.98 * k * k * (1.5 - 0.5 * k) + (k >= 1 ? 0.035 * Math.exp(-(c - 0.975) * 160) * Math.sin((c - 0.975) * 500) : 0); } o.rotation.x = -a; });
}

/** A bench under red felt, tea for two. One of the dumplings is unaccounted for. Long side along X, seat 0.42 up. */
export function bench(b: Batch): void {
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(box(0.07, 0.4, 0.07, { grain: 'y', bevel: 0.01 }), 'wood', { at: [x * 0.68, 0.2, z * 0.24], color: '#6a4630' }); for (const x of [-1, 1]) b.add(box(0.05, 0.05, 0.46, { grain: 'z', bevel: 0.008 }), 'wood', { at: [x * 0.68, 0.16, 0], color: '#6a4630' }); b.add(box(1.7, 0.06, 0.68, { grain: 'x', bevel: 0.012 }), 'wood', { at: [0, 0.41, 0], color: '#7c5538' });
  b.add(box(1.5, 0.022, 0.715, { bevel: 0.008 }), 'felt', { at: [0, 0.451, 0], color: '#464a82', jitter: 0 }); for (const z of [-1, 1]) b.add(box(1.5, 0.17, 0.016, { bevel: 0.006 }), 'felt', { at: [0, 0.375, z * 0.352], rot: [z * 0.05, 0, 0], color: '#373a6c', jitter: 0 });
  const bowl = (x: number, z: number, c: string): void => { b.add(lathe([[0, 0], [0.034, 0], [0.036, 0.012], [0.062, 0.03], [0.07, 0.085], [0.064, 0.085], [0.056, 0.036], [0, 0.03]], 20, { bevel: 0.003 }), 'ceramic', { at: [x, 0.463, z], color: c }); b.add(lathe([[0.06, 0], [0, 0.001]], 18, { bevel: 0 }), 'ceramic', { at: [x, 0.53, z], color: '#6f8a3a' }); }; bowl(-0.32, 0.12, '#3b3a40'); bowl(0.1, -0.12, '#8a5a3c');
  b.add(box(0.36, 0.014, 0.17, { bevel: 0.005 }), 'lacquer', { at: [0.46, 0.47, 0.08], rot: 0.14, color: '#1b1512' }); const D = ['#e59bab', '#f4efe2', '#8fae62']; for (let k = 0; k < 2; k++) { const z = 0.045 + k * 0.07; b.add(tube([[0.3, 0.498, z], [0.62, 0.498, z + 0.045]], 0.0055, { around: 5 }), 'wood.light', { color: '#d8bd8a' }); for (let i = k; i < 3; i++) b.add(ball(0.029, 10), 'ceramic', { at: [0.38 + i * 0.056, 0.503, z + 0.012 + i * 0.008], color: D[i] }); }
}
/** The rake that did the court this morning, put down where it will be stepped on. Handle along +Z, from the kerb down */
export function rake(b: Batch): void {
  b.add(tube([[0, 0.05, -1.05], [0, 0.17, 0], [0, 0.3, 1.0]], 0.024, { around: 8 }), 'wood.light', { color: '#c9a56c' }); b.add(box(0.66, 0.06, 0.05, { grain: 'x', bevel: 0.01 }), 'wood', { at: [0, 0.055, -1.06], color: '#8a6238' }); for (let i = 0; i < 8; i++) b.add(box(0.022, 0.09, 0.03, { bevel: 0.006 }), 'wood', { at: [(i / 7 - 0.5) * 0.6, 0.0, -1.07], color: '#8a6238' }); for (const s of [-1, 1]) b.add(tube([[s * 0.2, 0.06, -1.04], [0, 0.09, -0.72]], 0.011, { around: 5 }), 'wood', { color: '#8a6238' });
}
