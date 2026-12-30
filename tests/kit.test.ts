import { describe, expect, it } from 'vitest';
import * as K from '../src/kit/geo';

/** outward winding + unit normals agreeing with the faces */
function check(name: string, g: K.Geo, vol = true): void {
  let V = 0, bad = 0; const p = g.p;
  for (let k = 0; k < g.i.length; k += 3) {
    const [a, b, c] = [g.i[k] * 3, g.i[k + 1] * 3, g.i[k + 2] * 3]; const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    V += (p[a] * n[0] + p[a + 1] * n[1] + p[a + 2] * n[2]) / 6; const l = Math.hypot(...n); if (l < 1e-9) continue; const d = [0, 1, 2].map((q) => g.n[a + q] + g.n[b + q] + g.n[c + q]); if ((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l < -0.05) bad++;
  }
  expect(g.p.every(Number.isFinite), name + ' finite').toBe(true); expect(bad, name + ' inverted normals').toBe(0); if (vol) expect(V, name + ' volume').toBeGreaterThan(0);
  expect(g.n.length).toBe(g.p.length); expect(g.l.length).toBe(g.p.length); expect(g.ln.length).toBe(g.p.length); expect(g.m.length * 3).toBe(g.p.length); expect(Math.max(...g.i)).toBeLessThan(g.verts);
}
describe('kit geometry', () => {
  it('is wound outward with matching normals', () => {
    check('box x', K.box(3, 1, 1)); check('box y', K.box(1, 3, 1)); check('box z', K.box(1, 1, 3)); check('box wob', K.box(3, 0.2, 0.4, { wobble: 0.02, seg: 4, bow: 0.1, taper: [0.5, 0.7] })); check('box skip', K.box(3, 1, 1, { skip: ['-y', '-z', 'x'] }), false);
    check('beam', K.beam([0, 0, 0], [2, 3, 1], 0.2)); check('prism', K.prism([[0.5, 0], [0.25, 0.43], [-0.25, 0.43], [-0.5, 0], [-0.25, -0.43], [0.25, -0.43]], 1.8));
    check('hexa', K.hexa([[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]]));
    const star: K.V2[] = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.2832, r = k % 2 ? 0.35 : 0.8; star.push([Math.cos(a) * r, Math.sin(a) * r]); } check('extrude', K.extrude(star, 0.3)); check('extrude hole', K.extrude([[-1, -1], [1, -1], [1, 1], [-1, 1]], 0.3, { holes: [[[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]] }));
    for (const n of [2, 3]) check('stone', K.stone(1, 0.6, 0.7, { detail: n }));
    check('lathe', K.lathe([[0, 0], [0.5, 0], [0.6, 0.5], [0.3, 0.9], [0, 0.9]], 12)); check('lathe uv', K.lathe([[0, 0], [0.5, 0], [0.6, 0.5], [0.3, 0.9], [0, 0.9]], 12, { map: 'uv' })); check('cyl', K.cyl(0.4, 0.3, 1)); check('ball', K.ball(0.5)); check('ring', K.ring(1, 0.2));
    check('tube', K.tube([[0, 0, 0], [1, 1, 0], [2, 0, 1]], 0.2)); check('tube x', K.tube([[0, 0, 0], [2, 0, 0]], 0.2)); check('log', K.log(3, 0.2)); check('rope', K.rope([0, 1, 0], [2, 1, 0], 0.05, 0.4), false); check('chain', K.chain([0, 1, 0], [1, 1, 0]));
    check('sweep', K.sweep(K.rrect(0.4, 0.2), [[0, 0, 0], [1, 0.5, 0], [2, 0, 0.5]])); check('sheet thick', K.sheet(6, 4, (u, v) => [u * 2, Math.sin(u * 3) * 0.3, -v * 2], { thick: 0.1 }));
  });
  it('box triangle budget', () => { expect(K.box(1, 1, 1).tris).toBe(44); });
});
