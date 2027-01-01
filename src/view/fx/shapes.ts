/** The physical vocabulary of the game's effects: things you would find at the bottom of a sewing box. Long things point +Z, flat things lie in XZ. */
import * as THREE from 'three';
import { ShapeBuilder } from './solids';

/** ids in the light batch (≤ ~100 triangles each) */
export const SH = { CHIP: 0, SPLINTER: 1, BEAD: 2, PIN: 3, ARROW: 4, FIREARROW: 5, BOLT: 6, LONGSHOT: 7, NEEDLE: 8, SHAVING: 9, SCRAP: 10, ICE: 11, PEBBLE: 12, SEQUIN: 13, MOTHBALL: 14, GLOB: 15, WEB: 16, RAINARROW: 17, CRYSTAL: 18, COINLET: 19, /** fat little star, stands upright (faces ±Z) */ STAR5: 20, /** leaping deer of light, runs toward +Z, origin under its feet */ DEER: 21, /** broken porcelain: tint 1 = the glaze, tint 2 = the gold in the break */ SHARD: 22, /** a drop on its way toward +Z, tail behind; tint 1 */ INKDROP: 23, /** the point at the end: a ball of ink (tint 1) with a glowing rim (tint 2) */ FULLSTOP: 24 } as const;
/** ids in the rich batch (≤ ~420 triangles each) */
export const RS = { BUTTON: 0, BIGBUTTON: 1, /** a fat drop of lamp oil, stands upright */ OIL: 2, SPARK: 3, IRON: 4, MAPPIN: 5, BANNER: 6, PATCH: 7, NBUTTON: 8 } as const;

const V = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
const cyl = (r0: number, r1: number, l: number, n: number, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r0, l, n, 1, open).rotateX(Math.PI / 2); // axis +Z, r1 at the tip
/** double-sided sheet from a height/shape function on a grid */
function sheet(nx: number, nz: number, f: (u: number, v: number) => [number, number, number], th = 0): THREE.BufferGeometry {
  const p: number[] = [], P = (u: number, v: number, s: number): [number, number, number] => { const q = f(u, v); return [q[0], q[1] + s * th, q[2]]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / nz, v1 = (j + 1) / nz; p.push(...P(u0, v0, 1), ...P(u0, v1, 1), ...P(u1, v1, 1), ...P(u0, v0, 1), ...P(u1, v1, 1), ...P(u1, v0, 1)); p.push(...P(u0, v0, -1), ...P(u1, v1, -1), ...P(u0, v1, -1), ...P(u0, v0, -1), ...P(u1, v0, -1), ...P(u1, v1, -1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const vane = (b: ShapeBuilder, z: number, l: number, h: number, a: number, color: string, tint: 0 | 1 | 2): void => {
  const s = Math.sin(a), c = Math.cos(a); // a swept feather: root along the shaft, trailing edge high
  b.add(sheet(2, 1, (u, v) => { const zz = z + u * l, hh = v * h * (u < 0.01 ? 0.72 : u < 0.6 ? 1 : 0.0) + 0.014; return [c * hh, s * hh, zz]; }), { color, tint, rough: 0.85 });
};
function arrow(o: { len: number; r: number; shaft: string; head: string; headLen: number; headR: number; vanes: number; vh: number; vl: number; vc: string; vt: 0 | 1 | 2; ember?: boolean }): ShapeBuilder {
  const b = new ShapeBuilder(), L = o.len; // tip at z=0, tail at -L
  b.add(cyl(o.r, o.r, L - o.headLen * 0.7, 5, true), { color: o.shaft, rough: 0.62 }, [0, 0, -L / 2 - o.headLen * 0.35]);
  if (o.ember) { b.add(new THREE.IcosahedronGeometry(o.headR, 0), { color: '#ff7a1c', rough: 0.9, glow: 1 }, [0, 0, -0.16], [0, 0, 0], [1, 1, 1.7]); b.add(cyl(o.headR * 0.9, o.headR * 0.8, 0.1, 6), { color: '#5b4634', rough: 1 }, [0, 0, -0.36]); }
  else { b.add(cyl(o.headR, 0.002, o.headLen, 4), { color: o.head, rough: 0.28, metal: 0.95 }, [0, 0, -o.headLen / 2], [0, 0, 0], [1, 0.5, 1], true); b.add(cyl(o.r * 1.35, o.r * 1.35, 0.05, 5, true), { color: '#8b2f24', rough: 0.8 }, [0, 0, -o.headLen - 0.05]); }
  for (let i = 0; i < o.vanes; i++) vane(b, -L + 0.03, o.vl, o.vh, i / o.vanes * 6.283 + Math.PI / 2, i ? o.vc : '#f4ead6', i ? o.vt : 0);
  b.add(cyl(o.r * 1.5, o.r * 1.3, 0.04, 5), { color: '#d8c9a4', rough: 0.6 }, [0, 0, -L]); return b;
}
function lathe(prof: [number, number][], n: number): THREE.BufferGeometry { return new THREE.LatheGeometry(prof.map(([x, y]) => V(x, y)), n); }
function button(rim: [number, number][], holes: number, hr: number, hd: number, seg: number, look: Parameters<ShapeBuilder['add']>[1], inlay?: Parameters<ShapeBuilder['add']>[1], dish = 0.032): ShapeBuilder {
  const b = new ShapeBuilder(); b.add(lathe(rim, seg), look);
  if (inlay) for (const s of [1, -1]) b.add(new THREE.CircleGeometry(0.62, 14).rotateX(-s * Math.PI / 2), inlay, [0, s * (dish + 0.018), 0]);
  for (let i = 0; i < holes; i++) for (const s of [1, -1]) { const a = i / holes * 6.283 + Math.PI / 4; b.add(new THREE.CircleGeometry(hr, 6).rotateX(-s * Math.PI / 2), { color: '#1c0f08', rough: 1 }, [Math.cos(a) * hd, s * (dish + 0.024), Math.sin(a) * hd]); }
  return b;
}
/** a flat figure cut from a sheet: outline in (z, y), thickness across x */
function cutout(out: readonly (readonly [number, number])[], th: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(out.map(([z, y]) => V(z, y))), { depth: th, bevelEnabled: false }); return g.translate(0, 0, -th / 2).rotateY(-Math.PI / 2);
}
const DEER: readonly (readonly [number, number])[] = [
  [-1.02, 1.05], [-0.62, 1.12], [-0.1, 1.06], [0.34, 1.2], [0.62, 1.62], [0.6, 1.86], [0.42, 2.02], [0.36, 2.34], [0.5, 2.2], [0.56, 2.42], [0.66, 2.1], [0.74, 1.96], [0.98, 1.84], [1.12, 1.68], [1.08, 1.6], [0.86, 1.6], [0.74, 1.3], [0.62, 0.98],
  [1.02, 0.84], [1.36, 0.92], [1.38, 0.82], [1.02, 0.66], [0.5, 0.72], [0.86, 0.42], [1.16, 0.4], [1.16, 0.3], [0.8, 0.28], [0.34, 0.62], [-0.28, 0.62], [-0.78, 0.5], [-1.12, 0.1], [-1.24, 0.12], [-1.06, 0.56], [-1.3, 0.36], [-1.62, 0.34], [-1.62, 0.44], [-1.34, 0.52], [-1.04, 0.84], [-1.2, 1.0], [-1.2, 1.14]];
const star5 = (r0: number, r1: number): THREE.Shape => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + Math.PI / 2, r = i % 2 ? r0 : r1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
/** drop of lamp oil: glass-bright, with a painted window and a dark foot */
function oil(): ShapeBuilder {
  const prof: [number, number][] = [[0, -0.72], [0.36, -0.66], [0.6, -0.44], [0.68, -0.16], [0.6, 0.12], [0.4, 0.42], [0.2, 0.72], [0.07, 1.0], [0, 1.1]];
  return new ShapeBuilder().add(lathe(prof, 14), { tint: 1, rough: 0.12, glow: 1 }).add(new THREE.SphereGeometry(0.3, 8, 6), { color: '#fff6d8', rough: 0.2, glow: 1 }, [0.16, -0.18, 0.34], [0, 0, 0.35], [0.42, 0.9, 1]).add(new THREE.SphereGeometry(0.3, 8, 6), { color: '#fff6d8', rough: 0.2, glow: 1 }, [-0.16, -0.18, -0.34], [0, 0, 0.35], [0.42, 0.9, 1]);
}

/** names of the small bodies that the looks of Wardens and towers hand in (./looks), in the order they were first asked for: they stand behind the shapes of this file in both batches */
const given: string[] = [], LIGHT = Object.keys(SH).length, RICH = Object.keys(RS).length;
/** The number of such a body (`Look.solids`) for `c.light.push`, or with `rich` for `c.rich.push`. */
export function solid(name: string, rich = false): number { let i = given.indexOf(name); if (i < 0) i = given.push(name) - 1; return (rich ? RICH : LIGHT) + i; }
/** All of them in that order. One that was asked for and never handed in is an empty body: nothing is seen, nothing breaks. */
export function givenShapes(from: readonly [string, { make(b: ShapeBuilder): void }][]): ShapeBuilder[] { for (const [n] of from) solid(n); return given.map((n) => { const b = new ShapeBuilder(), d = from.find((q) => q[0] === n); if (d) d[1].make(b); else console.warn('nobody has made the body', n); return b; }); }

export function lightShapes(): ShapeBuilder[] {
  const S: ShapeBuilder[] = [], mk = (): ShapeBuilder => new ShapeBuilder();
  S[SH.CHIP] = mk().add(sheet(3, 2, (u, v) => { const x = u - 0.5, z = v - 0.5, w = 1 - 0.55 * v; return [x * 0.9 * w, 0.3 * (0.25 - x * x) + 0.12 * (0.25 - z * z), z * 1.2]; }, 0.03), { tint: 1, rough: 0.24, metal: 0.35 });
  S[SH.SPLINTER] = mk().add(new THREE.CylinderGeometry(0.02, 0.09, 1, 4, 2).rotateX(Math.PI / 2), { tint: 1, rough: 0.85 }, [0, 0, 0], [0, 0, 0.3], [1, 0.6, 1], true).add(new THREE.ConeGeometry(0.05, 0.5, 3).rotateX(Math.PI / 2), { tint: 2, rough: 0.9 }, [0.05, 0.03, 0.3], [0.1, 0.12, 0], 1, true);
  S[SH.BEAD] = mk().add(new THREE.SphereGeometry(0.5, 8, 5), { tint: 1, rough: 0.12 }).add(new THREE.CircleGeometry(0.16, 6).rotateX(-Math.PI / 2), { color: '#20140e' }, [0, 0.488, 0]).add(new THREE.CircleGeometry(0.16, 6).rotateX(Math.PI / 2), { color: '#20140e' }, [0, -0.488, 0]);
  S[SH.PIN] = mk().add(cyl(0.028, 0.004, 1, 5), { color: '#d9dce0', rough: 0.2, metal: 1 }, [0, 0, -0.5]).add(new THREE.SphereGeometry(0.1, 7, 5), { tint: 1, rough: 0.12 }, [0, 0, -1.02]);
  S[SH.ARROW] = arrow({ len: 1.05, r: 0.034, shaft: '#d8b27c', head: '#cfd3d6', headLen: 0.24, headR: 0.1, vanes: 3, vh: 0.17, vl: 0.32, vc: '#ffffff', vt: 1 });
  S[SH.FIREARROW] = arrow({ len: 1, r: 0.032, shaft: '#e2c08c', head: '#d6402a', headLen: 0.2, headR: 0.1, vanes: 3, vh: 0.15, vl: 0.28, vc: '#c4402c', vt: 0, ember: true });
  S[SH.BOLT] = arrow({ len: 0.9, r: 0.055, shaft: '#7b4a2a', head: '#b9bec4', headLen: 0.28, headR: 0.15, vanes: 2, vh: 0.17, vl: 0.3, vc: '#b8322a', vt: 0 });
  S[SH.LONGSHOT] = arrow({ len: 1.6, r: 0.036, shaft: '#4b2f22', head: '#e0b253', headLen: 0.34, headR: 0.11, vanes: 3, vh: 0.17, vl: 0.42, vc: '#24505a', vt: 0 });
  S[SH.RAINARROW] = arrow({ len: 1.25, r: 0.038, shaft: '#d8b27c', head: '#cfd3d6', headLen: 0.24, headR: 0.1, vanes: 3, vh: 0.18, vl: 0.36, vc: '#6d8f4f', vt: 0 });
  S[SH.NEEDLE] = mk().add(cyl(0.045, 0.002, 0.95, 6), { color: '#f2f5fa', rough: 0.14, metal: 1 }, [0, 0, -0.475]).add(new THREE.TorusGeometry(0.04, 0.014, 4, 7).rotateY(Math.PI / 2), { color: '#e6e9ec', rough: 0.14, metal: 1 }, [0, 0, -0.99], [0, 0, 0], [1, 1, 1.8]);
  S[SH.SHAVING] = mk().add(sheet(12, 1, (u, v) => { const a = u * 7.4, r = 0.26 + 0.12 * u; return [Math.cos(a) * r, Math.sin(a) * r + 0.2, (v - 0.5) * 0.42 + (u - 0.5) * 0.35]; }), { tint: 1, rough: 0.8 });
  S[SH.SCRAP] = mk().add(sheet(3, 3, (u, v) => [(u - 0.5), 0.12 * Math.sin(u * 5 + 1) * Math.cos(v * 4), (v - 0.5)], 0.025), { tint: 1, rough: 0.98 });
  S[SH.ICE] = mk().add(new THREE.ConeGeometry(0.18, 0.9, 5).rotateX(Math.PI / 2), { tint: 1, rough: 0.06 }, [0, 0, 0.3], [0, 0, 0], [1, 0.7, 1], true).add(new THREE.ConeGeometry(0.18, 0.45, 5).rotateX(-Math.PI / 2), { tint: 1, rough: 0.06 }, [0, 0, -0.37], [0, 0, 0], [1, 0.7, 1], true);
  S[SH.PEBBLE] = mk().add(new THREE.DodecahedronGeometry(0.5, 0), { tint: 1, rough: 0.92 }, [0, 0, 0], [0.4, 0.3, 0], [1, 0.68, 0.85], true);
  S[SH.SEQUIN] = mk().add(sheet(4, 4, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, dx = x * Math.sqrt(1 - z * z / 2), dz = z * Math.sqrt(1 - x * x / 2); return [dx * 0.5, 0.1 * (dx * dx + dz * dz), dz * 0.5]; }), { tint: 1, rough: 0.12, metal: 1 });
  S[SH.MOTHBALL] = mk().add(new THREE.IcosahedronGeometry(0.5, 1), { color: '#eef0ea', rough: 0.7 });
  S[SH.GLOB] = mk().add(new THREE.IcosahedronGeometry(0.5, 1), { tint: 1, rough: 0.08, glow: 1 });
  S[SH.WEB] = mk().add(new THREE.IcosahedronGeometry(0.42, 0), { color: '#f3f3ef', rough: 0.9 }); for (let i = 0; i < 7; i++) S[SH.WEB].add(cyl(0.022, 0.006, 1, 3, true), { color: '#ffffff', rough: 0.9 }, [Math.cos(i * 2.4) * 0.28, Math.sin(i * 2.4) * 0.28, -0.35], [Math.sin(i * 1.7) * 0.9, Math.cos(i * 2.9) * 0.9, 0]);
  S[SH.CRYSTAL] = mk(); for (let i = 0; i < 6; i++) { const h = [1, 0.7, 0.62, 0.5, 0.44, 0.38][i], a = i * 2.4, l = i ? 0.55 : 0.08, r = 0.1 + 0.05 * h; S[SH.CRYSTAL].add(new THREE.CylinderGeometry(r * 0.75, r, h * 0.75, 5, 1, true).translate(0, h * 0.37, 0), { tint: 1, rough: 0.08 }, [Math.cos(a) * l * 0.3, -0.05, Math.sin(a) * l * 0.3], [Math.sin(a) * l, 0, -Math.cos(a) * l], 1, true).add(new THREE.ConeGeometry(r * 0.75, h * 0.3, 5, 1, true).translate(0, h * 0.89, 0), { tint: 2, rough: 0.05 }, [Math.cos(a) * l * 0.3, -0.05, Math.sin(a) * l * 0.3], [Math.sin(a) * l, 0, -Math.cos(a) * l], 1, true); }
  S[SH.COINLET] = mk().add(lathe([[0, 0.1], [0.72, 0.1], [0.82, 0.16], [1, 0.1], [1, -0.1], [0.82, -0.16], [0.72, -0.1], [0, -0.1]].map(([x, y]) => [x, -y] as [number, number]), 10), { tint: 1, rough: 0.26, metal: 1 });
  S[SH.STAR5] = mk().add(new THREE.ExtrudeGeometry(star5(0.52, 1), { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 1 }).translate(0, 0, -0.1), { tint: 1, rough: 0.5, glow: 0.5 }, [0, 0, 0], [0, 0, 0]);
  S[SH.DEER] = mk().add(cutout(DEER, 0.16), { tint: 1, rough: 0.9, glow: 1 });
  { // a splinter of the doll: glaze on both faces, gold standing a little proud all round
    const poly = (k: number, d: number): THREE.BufferGeometry => { const q = new THREE.Shape(); ([[-0.34, -0.42], [0.30, -0.50], [0.46, 0.02], [0.06, 0.58], [-0.42, 0.20]] as const).forEach(([x, y], i) => (i ? q.lineTo(x * k, y * k) : q.moveTo(x * k, y * k))); return new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
    S[SH.SHARD] = mk().add(poly(1, 0.11), { tint: 1, rough: 0.16 }).add(poly(1.13, 0.05), { tint: 2, rough: 0.3, glow: 1 }); }
  S[SH.INKDROP] = mk().add(lathe([[0, -1.1], [0.07, -0.75], [0.20, -0.36], [0.33, 0], [0.24, 0.24], [0, 0.34]], 7).rotateX(Math.PI / 2), { tint: 1, rough: 0.12, glow: 1 }).add(new THREE.OctahedronGeometry(0.07, 0), { tint: 2, rough: 0.2, glow: 1 }, [0.13, 0.24, 0.08]);
  { const rim = new THREE.IcosahedronGeometry(0.60, 1), q = rim.attributes.position; for (let i = 0; i < q.count; i += 3) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, x, y, z); } S[SH.FULLSTOP] = mk().add(new THREE.IcosahedronGeometry(0.5, 1), { tint: 1, rough: 0.08 }).add(rim, { tint: 2, rough: 0.9, glow: 1 }); }
  return S;
}
const RIM: [number, number][] = [[0, -0.05], [0.66, -0.05], [0.74, -0.16], [0.9, -0.17], [1, -0.07], [1, 0.07], [0.9, 0.17], [0.74, 0.16], [0.66, 0.05], [0, 0.05]];
export function richShapes(): ShapeBuilder[] {
  const S: ShapeBuilder[] = [];
  S[RS.BUTTON] = button(RIM, 4, 0.11, 0.27, 16, { tint: 1, rough: 0.24, metal: 1 });
  S[RS.BIGBUTTON] = button([[0, -0.06], [0.62, -0.06], [0.7, -0.2], [0.84, -0.22], [1, -0.1], [1, 0.1], [0.84, 0.22], [0.7, 0.2], [0.62, 0.06], [0, 0.06]], 4, 0.1, 0.24, 16, { tint: 1, rough: 0.2, metal: 1 }, { tint: 2, rough: 0.1 }, 0.05);
  S[RS.NBUTTON] = button(RIM, 2, 0.12, 0.24, 14, { tint: 1, rough: 0.22 });
  S[RS.OIL] = oil();
  S[RS.SPARK] = new ShapeBuilder().add(new THREE.IcosahedronGeometry(0.56, 1), { tint: 1, rough: 0.05, glow: 1 }, [0, 0, 0], [0, 0, 0], 1, true) // a charged bead between two brass ferrules
    .add(new THREE.CylinderGeometry(0.3, 0.44, 0.16, 14), { color: '#e2a33c', metal: 1, rough: 0.25 }, [0, 0.44, 0]).add(new THREE.CylinderGeometry(0.44, 0.3, 0.16, 14), { color: '#e2a33c', metal: 1, rough: 0.25 }, [0, -0.44, 0])
    .add(new THREE.SphereGeometry(0.13, 10, 8), { color: '#f0c266', metal: 1, rough: 0.2 }, [0, 0.6, 0]).add(new THREE.SphereGeometry(0.13, 10, 8), { color: '#f0c266', metal: 1, rough: 0.2 }, [0, -0.6, 0]);
  { // flatiron: boat-shaped sole, stepped body, turned handle on two posts. Points +Z, sole at y=0
    const b = new ShapeBuilder(), foot = (w: number, l: number): THREE.Shape => { const s = new THREE.Shape(); s.moveTo(-w, -l * 0.72); s.lineTo(w, -l * 0.72); s.bezierCurveTo(w * 1.02, l * 0.2, w * 0.5, l * 0.75, 0, l); s.bezierCurveTo(-w * 0.5, l * 0.75, -w * 1.02, l * 0.2, -w, -l * 0.72); return s; };
    const ex = (w: number, l: number, h: number): THREE.BufferGeometry => new THREE.ExtrudeGeometry(foot(w, l), { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 5 }).rotateX(Math.PI / 2).rotateY(0).scale(1, -1, 1);
    const fix = (g: THREE.BufferGeometry): THREE.BufferGeometry => { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, x, y, z); } g.deleteAttribute('normal'); g.computeVertexNormals(); return g; };
    b.add(fix(ex(0.62, 1.05, 0.12)), { color: '#c9ced2', rough: 0.2, metal: 1 }, [0, 0.03, 0]); b.add(fix(ex(0.54, 0.95, 0.3)), { color: '#2c2f35', rough: 0.45, metal: 0.85 }, [0, 0.2, 0]);
    for (const z of [-0.42, 0.42]) b.add(new THREE.CylinderGeometry(0.045, 0.06, 0.5, 6, 1, true), { color: '#2c2f35', rough: 0.45, metal: 0.85 }, [0, 0.76, z]);
    b.add(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 8).rotateX(Math.PI / 2), { color: '#9c5a2c', rough: 0.5 }, [0, 1.02, 0]); S[RS.IRON] = b;
  }
  S[RS.MAPPIN] = new ShapeBuilder().add(new THREE.CylinderGeometry(0.018, 0.003, 0.8, 5).translate(0, 0.4, 0), { color: '#dfe2e6', rough: 0.18, metal: 1 }).add(lathe([[0, 1.36], [0.2, 1.33], [0.26, 1.24], [0.22, 1.15], [0.12, 1.05], [0.13, 0.9], [0.24, 0.82], [0.26, 0.77], [0, 0.74]].map(([x, y]) => [x, y] as [number, number]).reverse(), 12), { tint: 1, rough: 0.14, glow: 1 });
  { const b = new ShapeBuilder(); b.add(new THREE.CylinderGeometry(0.035, 0.045, 2.1, 6).translate(0, 1.05, 0), { color: '#8a5a33', rough: 0.6 }).add(new THREE.SphereGeometry(0.085, 8, 5), { color: '#e2b04a', rough: 0.2, metal: 1 }, [0, 2.15, 0]).add(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 5).rotateX(Math.PI / 2), { color: '#8a5a33', rough: 0.6 }, [0, 1.98, 0.32]);
    const cloth = (sc: number, o: number): THREE.BufferGeometry => sheet(4, 6, (u, v) => { const tail = v > 0.99 ? (Math.abs(u - 0.5) * 2) * 0.22 : 0; return [0.07 * Math.sin(v * 4.5 + u * 2.4) * v + o, 1.97 - v * 1.05 - tail * 1 + 0.0, 0.32 + (u - 0.5) * sc]; }, 0); b.add(cloth(0.66, 0.012), { tint: 1, rough: 0.95 }); b.add(sheet(1, 4, (u, v) => [0.07 * Math.sin(v * 0.72 * 4.5 + 1.2) * v * 0.72 + 0.03, 1.92 - v * 0.72, 0.32 + (u - 0.5) * 0.14]), { tint: 2, rough: 0.95 }).add(sheet(1, 1, (u, v) => [0.055, 1.62 - v * 0.14, 0.32 + (u - 0.5) * 0.44]), { tint: 2, rough: 0.95 }); S[RS.BANNER] = b; }
  { const b = new ShapeBuilder(); b.add(sheet(5, 5, (u, v) => { const x = u - 0.5, z = v - 0.5; return [x, 0.16 * (0.25 - x * x) - 0.1 * z * z, z]; }, 0.03), { tint: 1, rough: 0.98 }); for (let i = 0; i < 5; i++) for (let s = 0; s < 4; s++) { const t = (i / 4 - 0.5) * 0.74; b.add(new THREE.BoxGeometry(0.09, 0.02, 0.025), { tint: 2, rough: 0.8 }, s < 2 ? [t, 0.062, s ? 0.4 : -0.4] : [s === 2 ? 0.4 : -0.4, 0.062, t], [0, s < 2 ? 0 : Math.PI / 2, 0]); } S[RS.PATCH] = b; }
  return S;
}
