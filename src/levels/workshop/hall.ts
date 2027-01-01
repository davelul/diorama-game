/** The sunken hall: an older forge that has gone down into the island until only its copper roof looks out. Two long slopes with a gutter of starlight between, skylights, a front of lit windows, and a dormer with two round eyes. One road runs straight across it. */
import type { Batch, V2, V3 } from '@/kit';
import { Geo } from '@/kit';
import { Crystals, GLYPHS } from '@/view/hearth';
import { ATLAS, PROPS, height, pageY, world } from './land';
import { plotD, roadD } from './floor';
import type { Shine } from './shine';
import { C, M, beamed, box, emblem, extrude, facet, frame, gable, PLATE, plateTone, rose, tube, windowed } from './stuff';
void Crystals; void GLYPHS;

const V1 = ATLAS.hz, U1 = ATLAS.hx;
/** where the roof looks up: u, v, radius */
const SKY: [number, number, number][] = [[-7.0, 5.3, 0.8], [-3.3, 5.6, 0.72], [2.5, 5.5, 0.72], [2.3, -2.6, 0.72], [3.1, -6.0, 0.72], [-9.2, -1.6, 0.66]];
const free = (u: number, v: number, pad = 0.3): boolean => { const [x, z] = world(ATLAS, u, v); return roadD(x, z) > pad && plotD(x, z) > pad && SKY.every(([a, b, r]) => Math.hypot(a - u, b - v) > r + 0.25) && !(Math.abs(u - 6.05) < 2.9 && Math.abs(v - 5.4) < 1.35) && Math.hypot(u + 5.5, v + 4.6) > 2.3; };

export function hall(b: Batch, s: Shine): void {
  b.within(frame(ATLAS.x, 0, ATLAS.z, ATLAS.rot), () => {
    const US: number[] = []; for (let u = 0.5; u < 10.6; u += 0.52) US.push(u); US.push(U1);
    // ---- the two slopes
    for (const e of [-1, 1]) { const tone = [new Geo(), new Geo(), new Geo()], N = (u: number): [number, number] => { const d = (pageY(e * Math.min(u + 0.1, 10.9)) - pageY(e * Math.min(u - 0.1, 10.7))) / 0.2, l = Math.hypot(d, 1); return [(-d * e) / l, 1 / l]; }, Y = (u: number): number => pageY(e * Math.min(u, U1 - 0.06)) - 0.02, VS = [-V1, ...Array.from({ length: 14 }, (_, k) => -V1 + 0.55 + k * 1.1), V1];
      for (let j = 0; j < VS.length - 1; j++) for (let i = 0; i < US.length - 1; i++) { const g = tone[plateTone(j, (i + (j % 2)) >> 2, e)], k = g.verts; for (const [u, v] of [[US[i], VS[j]], [US[i], VS[j + 1]], [US[i + 1], VS[j + 1]], [US[i + 1], VS[j]]]) { const [nx, ny] = N(u); g.v(e * u, Y(u), v, nx, ny, 0, v, u, Y(u), 0, 0, 1); } if (e > 0) g.quad(k, k + 1, k + 2, k + 3); else g.quad(k + 3, k + 2, k + 1, k); } tone.forEach((g, k) => b.add(g, M.copper, { color: PLATE[k], jitter: 0 })); }
    // ---- standing seams, broken where the road, a stone or a window lies
    for (let k = 0; k < 14; k++) { const v = -V1 + 0.55 + k * 1.1; for (const e of [-1, 1]) { let run: V3[] = []; const flush = (): void => { if (run.length > 1) b.add(tube(run, 0.055, { around: 4, smooth: false }), M.copper, { color: C.copper_l, jitter: 0.02 }); run = []; }; for (let u = 0.9; u <= 10.8; u += 0.55) { if (free(e * u, v)) run.push([e * u, pageY(e * u) + 0.02, v]); else flush(); } flush(); } }
    const along = (u: number, w: number, h: number, mat: string, color: string, up = 0, pad = 0.15): void => { let a = -V1; const y = pageY(Math.min(Math.abs(u), 10.8) * Math.sign(u || 1)) + up; for (let v = -V1; v <= V1 + 0.01; v += 0.3) { const ok = free(u, v, pad); if (!ok || v > V1 - 0.2) { const z1 = ok ? V1 : v - 0.3; if (z1 - a > 0.5) b.add(box(w, h, z1 - a, { bevel: 0.03 }), mat, { at: [u, y, (a + z1) / 2], color, jitter: 0 }); a = v + 0.3; } } };
    for (const e of [-1, 1]) { along(e * 7.72, 0.26, 0.12, M.gold, C.gold, 0.02); along(e * (U1 - 0.18), 0.5, 0.5, M.stone, C.white, -0.02, -0.15); along(e * 0.62, 0.26, 0.2, M.stone, C.pale, 0.03, 0.05); }
    // ---- the gutter: starlight runs in it, under the road and out again
    { let a = -V1; for (let v = -V1; v <= V1 + 0.01; v += 0.2) { const ok = free(0, v, -0.1); if (!ok || v > V1 - 0.15) { const z1 = ok ? V1 : v - 0.2, z0 = a; if (z1 - z0 > 0.3) s.add(box(0.86, 0.02, z1 - z0, { bevel: 0 }), b.matrix.multiply(frame(0, pageY(0) + 0.04, (z0 + z1) / 2)), C.star, 'molten', { at: (x, _y, z) => [z + (z0 + z1) / 2, x / 0.86 + 0.5] }); a = v + 0.2; } } }
    // ---- front and back
    const line: V2[] = []; for (let u = -U1; u <= U1 + 0.01; u += 0.55) line.push([u, Math.max(0.3, pageY(Math.max(-10.9, Math.min(10.9, u))) - 0.03)]);
    b.add(extrude([[-U1, 0], ...line, [U1, 0]], 0.6, { bevel: 0, smooth: 40 }), M.stone, { at: [0, 0, V1 - 0.3], color: C.white, jitter: 0 }); b.add(extrude([[-U1, 0], ...line, [U1, 0]], 0.4, { bevel: 0, smooth: 40 }), M.stone, { at: [0, 0.3, -V1 + 0.2], color: C.pale, jitter: 0 });
    for (let i = 0; i + 1 < line.length; i++) { const [a, c] = [line[i], line[i + 1]]; b.add(beamed([a[0], a[1] + 0.02, V1 - 0.16], [c[0], c[1] + 0.02, V1 - 0.16], 0.72, 0.16), M.stone, { color: C.white, jitter: 0 }); b.add(beamed([a[0], a[1] - 0.13, V1 + 0.03], [c[0], c[1] - 0.13, V1 + 0.03], 0.08, 0.07), M.gold, { color: C.gold, jitter: 0 }); }
    b.add(box(2 * U1 + 0.3, 0.26, 0.3, { bevel: 0.05 }), M.stone, { at: [0, 0.13, V1 + 0.1], color: C.pale });
    for (const u of [-7.2, -5.85, -4.5, -3.15, -1.75, 1.75, 3.15, 4.5, 5.85, 7.2]) { const h = pageY(u); windowed(b, s, [u, 0.34, V1 + 0.01], 0, 0.78, h - 0.72, { color: '#ffc766', deep: 0.08 }); }
    for (const u of [-7.9, -6.52, -5.17, -3.82, -2.45, -1.0, 1.0, 2.45, 3.82, 5.17, 6.52, 7.9]) { const h = pageY(u) - 0.1; b.add(box(0.3, h - 0.1, 0.22, { bevel: 0.04 }), M.stone, { at: [u, h / 2, V1 + 0.08], color: C.pale }); }
    emblem(b, [0, 0.72, V1 + 0.06], 0, 0.44); for (const e of [-1, 1]) for (const [u, h] of [[8.6, 0.5], [9.5, 0.3]]) b.add(box(0.5, h, 0.12, { bevel: 0.03 }), M.stone, { at: [e * u, 0.3 + h / 2, V1 + 0.04], color: C.lilac });
    // ---- skylights: cut glass in a gold ring, flush enough to step over
    for (const [u, v, r] of SKY) { const d = Math.atan((pageY(u + 0.2) - pageY(u - 0.2)) / 0.4); b.at([u, pageY(u), v], [0, 0, d], () => { b.add(facet([[r + 0.22, -0.1], [r + 0.2, 0.1], [r + 0.02, 0.14], [r, 0.02]], 8, { cap: false }), M.stone, { color: C.white }); b.add(facet([[r + 0.05, 0.12], [r + 0.03, 0.18], [r - 0.07, 0.18], [r - 0.08, 0.08]], 8, { cap: false }), M.gold, { color: C.gold }); s.add(facet([[r - 0.04, 0.05], [r * 0.62, 0.2], [0, 0.27]], 8, { cap: false }), b.matrix, '#ffd988', 'glass', { k: 1.05, ph: u * 0.3 }); for (let k = 0; k < 4; k++) b.add(tube([[-r, 0.1, 0], [-r * 0.6, 0.22, 0], [0, 0.3, 0], [r * 0.6, 0.22, 0], [r, 0.1, 0]], 0.03, { around: 4, smooth: false }), M.gold, { rot: (k * Math.PI) / 4 + 0.39, color: C.gold }); }); }
  });
  // ---- the dormer with the two eyes
  const g = PROPS.glasses; b.within(frame(g.x, 0, g.z, g.rot), () => {
    const y0 = height(g.x, g.z) - 0.25, h = 1.55; b.add(box(5.3, h, 1.9, { bevel: 0.05 }), M.stone, { at: [0, y0 + h / 2, -0.1], color: C.white, jitter: 0 }); b.add(box(5.6, 0.2, 2.2, { bevel: 0.04 }), M.stone, { at: [0, y0 + h, -0.1], color: C.pale }); b.add(box(5.5, 0.07, 2.1, { bevel: 0 }), M.gold, { at: [0, y0 + h - 0.13, -0.1], color: C.gold });
    gable(b, [0, y0 + h + 0.1, -0.1], 0, 5.7, 1.22, 0.62); for (const e of [-1, 1]) { rose(b, s, [e * 1.42, y0 + 0.86, 0.9], 0, 0.52); b.add(box(0.34, h, 0.3, { bevel: 0.05 }), M.stone, { at: [e * 2.5, y0 + h / 2, 0.88], color: C.pale }); } emblem(b, [0, y0 + 0.9, 0.9], 0, 0.34);
  });
}
