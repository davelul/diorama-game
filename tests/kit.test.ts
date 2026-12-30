import { describe, expect, it } from 'vitest';
import * as K from '../src/kit/index';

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
  it('thick triplanar sheets project texture along each face, rim included (no smears)', () => {
    const g = K.sheet(4, 3, (u, v) => [u * 2, Math.sin(u * 3) * 0.2, -v * 2], { thick: 0.2, map: 'tri' }); let worst = 1;
    for (let k = 0; k < g.verts; k++) worst = Math.min(worst, g.n[k * 3] * g.ln[k * 3] + g.n[k * 3 + 1] * g.ln[k * 3 + 1] + g.n[k * 3 + 2] * g.ln[k * 3 + 2]);
    expect(worst).toBeGreaterThan(0.99);
  });
  it('box triangle budget: edges are drawn, only bevels wide enough to be a shape are modelled', () => { expect(K.box(1, 1, 1).tris).toBe(12); expect(K.box(1, 1, 1, { bevel: 0.1 }).tris).toBe(44); });
});

const CATALOGUE: Record<string, [number, (b: K.Batch) => void]> = {
  'house plank/slate': [13000, (b) => K.house(b, { w: 5, d: 4, stilts: 1.1, roof: { cover: 'slate' }, dormers: [{ x: -1 }] })],
  'house stone/turf': [15000, (b) => K.house(b, { w: 5.4, d: 4.2, h: 2.2, kind: 'stone', roof: { cover: 'turf' } })],
  'house timber/tile 2 floors': [18000, (b) => K.house(b, { w: 4.4, d: 4, kind: 'plaster', upper: { kind: 'timber' }, ridge: 'z', roof: { cover: 'tile', rise: 2.9 }, window: { shutters: '#4f6b58' } })],
  'house log/thatch': [14000, (b) => K.house(b, { w: 5.4, d: 4.4, kind: 'log', roof: { cover: 'thatch' } })], 'house brick/hip': [13000, (b) => K.house(b, { w: 5, d: 5, kind: 'brick', roof: { hip: true, cover: 'slate' } })],
  tower: [13000, (b) => K.tower(b)], 'tower battlements': [13000, (b) => K.tower(b, { battlements: true, roof: false })], porch: [4500, (b) => K.porch(b, { w: 5 })], balcony: [1250, (b) => K.balcony(b)],
  window: [450, (b) => K.window(b)], 'window shutters+flowers': [2250, (b) => K.window(b, { shutters: '#345', flowers: true })], door: [750, (b) => K.door(b)], chimney: [1250, (b) => K.chimney(b)],
  'wall plank 5 m': [1250, (b) => K.wall(b, { w: 5, h: 2.5 })], 'wall stone 5 m': [2250, (b) => K.wall(b, { w: 5, h: 2.5, kind: 'stone' })], 'gableRoof shingle 5x4': [6000, (b) => K.gableRoof(b, { w: 5, d: 4 })], 'gableRoof turf 5x4': [11000, (b) => K.gableRoof(b, { w: 5, d: 4, cover: 'turf' })],
  ...Object.fromEntries((['picket', 'rail', 'plank', 'wattle', 'skigard', 'rope', 'iron'] as const).map((k) => [`fence ${k} 5 m`, [4500, (b: K.Batch) => K.fence(b, [[0, 0], [5, 0]], { kind: k })]])), 'stoneWall 5 m': [3000, (b) => K.stoneWall(b, [[0, 0], [5, 0]])], 'cobbles 5 m': [4500, (b) => K.cobbles(b, [[0, 0], [5, 0]])],
  'plankBridge 7 m': [4500, (b) => K.plankBridge(b, { len: 7 })], 'stoneBridge 7 m': [8000, (b) => K.stoneBridge(b, { len: 7 })], 'ropeBridge 7 m': [4500, (b) => K.ropeBridge(b, { len: 7 })], 'jetty 6 m': [6000, (b) => K.jetty(b, { len: 6, water: -0.5, lantern: true })],
  ...Object.fromEntries((['hang', 'wall', 'post', 'street', 'paper', 'stone', 'candle'] as const).map((k) => [`lantern ${k}`, [1250, (b: K.Batch) => K.lantern(b, { kind: k })]])), 'bunting 5 m': [750, (b) => K.bunting(b, [0, 3, 0], [5, 3, 0])], pillar: [1250, (b) => K.pillar(b)], 'stairs stone': [750, (b) => K.stairs(b, { rise: 1.2, kind: 'stone' })],
  ...Object.fromEntries((['barrel', 'crate', 'sack', 'bucket', 'pot', 'shrub', 'firewood', 'choppingBlock', 'wheel', 'cart', 'haystack', 'well', 'bench', 'table', 'stool', 'stall', 'sign', 'bell', 'anchor', 'net', 'trap', 'rowboat', 'flag', 'vane', 'statue', 'clutter', 'tool', 'axe', 'cabbage', 'bottle', 'fish'] as const).map((k) => [k, [4500, (b: K.Batch) => (K[k] as (b: K.Batch, o?: object) => void)(b, {})]])),
};
it('every catalogue item builds clean and within budget', () => {
  const rows: string[] = [], over: string[] = []; for (const [n, [max, fn]] of Object.entries(CATALOGUE)) { const b = new K.Batch({ seed: n, ao: 0 }); fn(b); const t = b.tris; rows.push(`${String(Math.round(t)).padStart(7)}  ${n}`); expect(t, n).toBeGreaterThan(0); if (t >= max) over.push(`${n}: ${t} >= ${max}`); const B = b.build(); B.group.traverse((o) => { const p = (o as unknown as { geometry?: { attributes: { position: { array: ArrayLike<number> } } } }).geometry?.attributes.position.array; if (p) for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) throw new Error('NaN in ' + n); }); }
  if (process.env.KIT_COSTS) console.log(rows.join('\n'));
  expect(over).toEqual([]);
}, 60000);
it('critters move, stay finite and face where they go', () => {
  const runs: [string, (b: K.Batch) => void, number][] = [['flock', (b) => K.flock(b, { n: 5, at: [0, 10, 0] }), 0], ['hen', (b) => K.wanderers(b, { kind: 'hen', ground: () => 2 }), 2], ['sheep', (b) => K.wanderers(b, { kind: 'sheep', ground: () => 2 }), 2], ['duck', (b) => K.wanderers(b, { kind: 'duck', ground: () => 2 }), 2], ['shoal', (b) => K.shoal(b), 0], ['butterflies', (b) => K.butterflies(b), 0]];
  for (const [n, fn, floor] of runs) {
    const b = new K.Batch({ seed: n }); fn(b); const B = b.build(); const im: { count: number; instanceMatrix: { array: ArrayLike<number> } }[] = []; B.group.traverse((o) => { if ((o as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) im.push(o as never); }); expect(im.length, n + ' draw calls').toBeLessThanOrEqual(3); expect(im.length).toBeGreaterThan(0);
    const at = (t: number): number[][] => { B.update(0.02, t, 0); return Array.from({ length: im[0].count }, (_, i) => Array.from(im[0].instanceMatrix.array).slice(i * 16, i * 16 + 16)); }; let dist = 0;
    for (let k = 0; k < 400; k++) { const p = at(k * 0.1), q = at(k * 0.1 + 0.02); p.forEach((m, i) => { expect(m.every(Number.isFinite), n).toBe(true); const dx = q[i][12] - m[12], dz = q[i][14] - m[14], v = Math.hypot(dx, dz) / 0.02; dist += v; expect(v, n + ' speed').toBeLessThan(9); if (floor) expect(m[13]).toBeGreaterThan(floor - 0.02); if (v > 0.5 && n !== 'shoal' && n !== 'butterflies') { const f = Math.hypot(m[8], m[10]) || 1; expect((dx * m[8] + dz * m[10]) / (Math.hypot(dx, dz) * f), n + ' faces its way').toBeGreaterThan(0.6); } }); }
    expect(dist, n + ' moves').toBeGreaterThan(1); B.dispose();
  }
  for (const f of [(b: K.Batch) => K.cat(b), (b: K.Batch) => K.cat(b, { pose: 'sleep' }), (b: K.Batch) => K.smallfry(b, { kind: 'hedgehog' }), (b: K.Batch) => K.bird(b, { kind: 'crane' })]) { const b = new K.Batch(); f(b); expect(b.tris).toBeLessThan(4000); const B = b.build(); B.update(0.02, 3, 0); B.dispose(); }
}, 60000);
