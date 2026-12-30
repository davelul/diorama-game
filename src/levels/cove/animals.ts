/** The locals: cat, puffins, one curious seal and the cod that got away. Feet (or waterline) at y = 0, facing +Z. */
import { Batch, Geo, ball, lathe, tube } from '@/kit';

/** Sits, stares, plans. Facing +Z. */
export function cat(b: Batch, fur = '#c9782e', bib = '#f0e6d4'): void {
  b.add(ball(0.17, 14, 1.2).scale(0.92, 1, 1.08), 'felt', { at: [0, 0.19, -0.03], color: fur }); b.add(ball(0.115, 12, 1.35), 'felt', { at: [0, 0.25, 0.07], color: bib }); for (const s of [-1, 1]) { b.add(ball(0.09, 10).scale(0.8, 0.85, 1.25), 'felt', { at: [s * 0.12, 0.08, 0.03], color: fur }); b.add(tube([[s * 0.055, 0.24, 0.11], [s * 0.058, 0.1, 0.145], [s * 0.058, 0.03, 0.16]], 0.036, { around: 7 }), 'felt', { color: fur }); b.add(ball(0.04, 8, 0.7), 'felt', { at: [s * 0.058, 0.028, 0.18], color: bib }); }
  b.node('cathead', [0, 0.43, 0.075], 0, (q) => { q.add(ball(0.125, 14, 0.88), 'felt', { color: fur }); q.add(ball(0.06, 9, 0.7), 'felt', { at: [0, -0.035, 0.095], color: bib }); q.add(ball(0.014, 6), 'matte', { at: [0, -0.015, 0.153], color: '#c0605a' }); for (const s of [-1, 1]) { q.add(lathe([[0.05, 0], [0.028, 0.055], [0.004, 0.1]], 4, { bevel: 0.004 }).scale(1, 1, 0.5), 'felt', { at: [s * 0.07, 0.08, 0.0], rot: [0, 0, -s * 0.24], color: fur }); q.add(ball(0.021, 8), 'lacquer', { at: [s * 0.047, 0.02, 0.105], color: '#c8b13a' }); q.add(ball(0.011, 6).scale(0.5, 1.3, 1), 'lacquer', { at: [s * 0.049, 0.02, 0.122], color: '#0c0b0a' }); } }, (o, t) => { const look = Math.sin(t * 0.31) > 0.55 ? 1 : 0; o.rotation.y += ((look ? 0.9 : 0) - o.rotation.y) * 0.05; o.rotation.x = -0.32 + 0.03 * Math.sin(t * 0.9); });
  b.node('cattail', [0.02, 0.06, -0.17], 0, (q) => q.add(tube([[0, 0, 0], [0.12, 0.0, -0.1], [0.26, 0.02, -0.02], [0.3, 0.05, 0.12], [0.27, 0.1, 0.2]], (t) => 0.036 - 0.01 * t, { around: 7 }), 'felt', { color: fur }), (o, t) => { o.rotation.y = 0.16 * Math.sin(t * 1.7) * Math.max(0, Math.sin(t * 0.37)); });
}

/** Puffin, hands behind its back. */
export function puffin(b: Batch): void {
  b.add(ball(0.13, 12, 1.45), 'felt', { at: [0, 0.23, 0], rot: [0.12, 0, 0], color: '#1d1f26' }); b.add(ball(0.108, 12, 1.5), 'felt', { at: [0, 0.215, 0.04], color: '#f3efe6' }); b.add(ball(0.088, 12), 'felt', { at: [0, 0.445, 0.03], color: '#1d1f26' }); for (const s of [-1, 1]) { b.add(ball(0.06, 9).scale(0.45, 1, 0.95), 'felt', { at: [s * 0.055, 0.445, 0.055], color: '#efebe2' }); b.add(ball(0.013, 6), 'lacquer', { at: [s * 0.083, 0.46, 0.075], color: '#141416' }); b.add(ball(0.09, 10).scale(0.3, 1.25, 0.8), 'felt', { at: [s * 0.122, 0.25, -0.015], rot: [0.2, 0, s * 0.06], color: '#23252d' }); b.add(ball(0.045, 8, 0.35).scale(1, 1, 1.4), 'matte', { at: [s * 0.05, 0.016, 0.04], color: '#e8641e' }); }
  b.add(ball(0.056, 10).scale(0.42, 1.0, 1.25), 'lacquer', { at: [0, 0.425, 0.135], color: '#e8601c' }); b.add(ball(0.05, 9).scale(0.5, 1.02, 0.6), 'lacquer', { at: [0, 0.428, 0.108], color: '#3f4a60' });
}
/** Harbour seal, head and shoulders; the rest is assumed. */
export function seal(b: Batch): void {
  const c = '#6f6c68'; b.add(lathe([[0, -1.1], [0.16, -1.0], [0.27, -0.6], [0.29, -0.28], [0.21, 0.05], [0.19, 0.2], [0.17, 0.34], [0.1, 0.43], [0, 0.46]], 18), 'lacquer', { color: c }); b.add(ball(0.135, 12, 0.72).scale(1, 1, 1.15), 'lacquer', { at: [0, 0.22, 0.17], color: '#8d8780' }); b.add(ball(0.034, 8, 0.7), 'lacquer', { at: [0, 0.27, 0.315], color: '#17161a' });
  for (const s of [-1, 1]) { b.add(ball(0.036, 10), 'lacquer', { at: [s * 0.1, 0.335, 0.125], color: '#0d0c10' }); for (let i = 0; i < 3; i++) b.add(tube([[s * 0.07, 0.21 + i * 0.012, 0.27], [s * 0.17, 0.2 + i * 0.03, 0.29], [s * 0.25, 0.16 + i * 0.04, 0.27]], 0.004, { around: 3 }), 'linen'); }
}
/** A cod in mid-air, nose +Z. */
export function cod(b: Batch): void {
  const g = ball(0.13, 14).scale(0.62, 1, 2.5).warp((p) => { p[1] *= p[2] < 0 ? 1 + p[2] * 1.7 : 1; }); b.add(g, 'lacquer', { color: '#8b8f68' }); b.add(ball(0.122, 12).scale(0.6, 0.8, 2.4).move(0, -0.03, 0.01), 'lacquer', { color: '#dfe0cf' });
  const fg = new Geo();
  for (const [z, y, h, l] of [[0.14, 0.1, 0.09, 0.16], [-0.06, 0.09, 0.07, 0.14], [-0.3, 0.0, 0.12, 0.14], [-0.3, 0.0, -0.12, 0.14], [0.02, -0.09, -0.07, 0.13]]) { const a = fg.verts; fg.v(0, y, z, 1, 0, 0, 0, 0, 0); fg.v(0, y + h, z - l * 0.75, 1, 0, 0, 0, 0, 0); fg.v(0, y + h * 0.3, z - l, 1, 0, 0, 0, 0, 0); fg.tri(a, a + 1, a + 2); } b.add(fg, 'silk', { color: '#7f845e', bucket: 'sheet' });
}
