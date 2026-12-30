/** The mountain: cavity wall, the polished cut with its agate bands, the snowy outside, basalt columns and the crystals that line it all. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { outlineSdf } from '@/kit/terrain/outline';
import { clamp01, fbm2, lerp, noise2, ridge2, smooth } from '@/core/math';
import type { Rng } from '@/core/rng';
import { BOUNDS, CLEFT, FOOTLINE, LAVA_Y, bridgeAt, causeway, cutY, ground, inside, MOUTHS, plots, roads, shoreD, wallD } from './land';

// ------------------------------------------------------------------ sections through the wall
export interface Section { x: number; z: number; /** outward */ nx: number; nz: number; /** thickness to the slab's edge */ T: number; s: number; /** height of the inner rim */ H: number }
function sections(step: number): Section[] {
  const L = FOOTLINE, cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const len = cum[cum.length - 1], at = (s: number): [number, number] => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = clamp01((s - cum[i - 1]) / (cum[i] - cum[i - 1])); return [lerp(L[i - 1][0], L[i][0], t), lerp(L[i - 1][1], L[i][1], t)]; };
  const out: Section[] = []; const n = Math.round(len / step);
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * len, [x, z] = at(s), a = at(Math.max(0, s - 1.6)), b = at(Math.min(len, s + 1.6)); let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    if (outlineSdf(BOUNDS, x, z) > -0.5) continue; let T = 0; while (T < 14 && outlineSdf(BOUNDS, x + nx * T, z + nz * T) < 0) T += 0.05;
    out.push({ x, z, nx, nz, T, s, H: 0 });
  }
  return out;
}
/** height of the wall top at a point: the saw cut, except where the mountain has its opening */
export function topY(x: number, z: number): number {
  let y = cutY(z); if (z < -17) { const q = Math.abs(x - CLEFT.x + (noise2(z * 0.6, 3) - 0.5) * 1.4) - CLEFT.w + (noise2(y * 0.2 + x * 0.9, 7.7) - 0.5) * 0.9; const sill = CLEFT.sill + 0.7 * fbm2(x * 0.5, z * 0.4, 3) + 0.05 * (z + 24) ** 2; y = Math.min(y, sill + (y - sill) * smooth(-0.1, 1.5, q)); } return y;
}
/** the natural mountain left standing behind the cut */
const crest = (x: number): number => 5.6 * Math.exp(-(((x + 18.5) / 6.5) ** 2)) + 3.6 * Math.exp(-(((x - 5.5) / 4.6) ** 2)) + 5.0 * Math.exp(-(((x - 17) / 6) ** 2)) + 1.2;
const inCleft = (x: number): number => smooth(CLEFT.w + 1.8, CLEFT.w + 0.2, Math.abs(x - CLEFT.x));

const REC = (y: number, H: number, T: number): number => Math.min(1.5 * Math.pow(clamp01(y / 14), 1.1) + 0.5 * Math.sin(clamp01(y / Math.max(H, 1)) * Math.PI), Math.max(0, T > 3.2 ? T * 0.34 : T * 0.12));

export interface Shell { group: THREE.Group; mat: THREE.Material; /** surface points of the upper inner wall, for crystals */ spots: { p: THREE.Vector3; n: THREE.Vector3; k: number }[]; /** places on the snowy outside where something could grow */ ledges: { x: number; y: number; z: number }[]; dispose(): void }
export function buildShell(_engine: Engine, step = 0.24): Shell {
  const S = sections(step), IN = 26, CUT = 9, NAT = 8, OUT = 5; const pos: number[] = [], aR: number[] = [], uvs: number[] = [], idx: number[] = []; const rows = IN + CUT + NAT + OUT; const spots: Shell['spots'] = []; const tmp = new THREE.Vector3();
  // aR: x = distance from the crystal edge across the cut, y = region (0 cavity, 1 cut, 2 outside), z = local thickness, w = snow
  let prevS = -99, base = 0, count = 0;
  for (const q of S) {
    const { x, z, nx, nz, T } = q; const yb = -1.8, top0 = topY(x + nx * 1.2, z + nz * 1.2); if (T < 0.7 || top0 < ground(x, z) + 0.25) { prevS = -99; continue; }
    const col: { d: number; y: number; r: number; w: number; dn: number }[] = []; const H = (q.H = topY(x + nx * REC(cutY(z), cutY(z), T), z + nz * REC(cutY(z), cutY(z), T)));
    for (let j = 0; j < IN; j++) { const t = j / (IN - 1), y = yb + (H - yb) * t; const rough = smooth(0, 0.12, 1 - t); const n1 = (ridge2(q.s * 0.17, y * 0.13 + 3, 4) - 0.45) * 1.5 + fbm2(q.s * 0.8, y * 0.7, 3) * 0.32; col.push({ d: REC(Math.max(0, y), H, T) + n1 * rough * Math.min(1, T * 0.4), y, r: 0, w: 0, dn: 0 }); }
    const d0 = REC(Math.max(0, H), H, T), back = z < -15 && T > 2 ? smooth(-15, -19, z) : 0, cl = back * inCleft(x), cutTo = lerp(T, d0 + (T - d0) * (0.62 + 0.10 * (noise2(q.s * 0.35, 1.1) - 0.5)), back);
    for (let j = 0; j < CUT; j++) { const d = d0 + (cutTo - d0) * (j / (CUT - 1)); const px = x + nx * d, pz = z + nz * d; const y = topY(px, pz); col.push({ d, y, r: 1 - cl, w: cl, dn: 0 }); }
    for (let j = 1; j <= NAT; j++) {
      const t = j / NAT, d = cutTo + (T - cutTo) * Math.min(1, t * 1.05), px = x + nx * d, pz = z + nz * d; const c = crest(px) * back * (1 - cl) * (0.72 + 0.5 * ridge2(q.s * 0.33, 4.2, 3)); const y = topY(px, pz) + c * smooth(0, 0.8, t) * (0.86 + 0.14 * Math.sin(t * 9 + q.s)) + (cl > 0 ? 0 : 0); col.push({ d, y, r: 2, w: back, dn: 0 });
    }
    const yt = col[col.length - 1].y; for (let j = 1; j <= OUT; j++) col.push({ d: T + 0.15, y: yt + (-0.5 - yt) * (j / OUT) ** 0.9, r: j === 0 ? 2 : 3, w: 0, dn: 0 });
    for (const c of col) { pos.push(x + nx * c.d, c.y, z + nz * c.d); aR.push(c.d - d0, c.r, T - d0, c.w); uvs.push(q.s, c.y); }
    if (prevS > -90) for (let j = 0; j < rows - 1; j++) { const a = base - rows + j, b = a + 1, c = base + j, d = c + 1; idx.push(a, c, b, b, c, d); }
    prevS = q.s; base += rows; count++;
  }
  void count;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the cut is one flat plane: give it the saw's normal
  const N = g.attributes.normal as THREE.BufferAttribute; const cn = new THREE.Vector3(0, 1, 0.5).normalize();
  for (let i = 0; i < N.count; i++) if (aR[i * 4 + 1] === 1) N.setXYZ(i, cn.x, cn.y, cn.z);
  for (let c = 0; c < base / rows; c++) for (let j = 6; j < IN - 1; j++) { const i = c * rows + j; tmp.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i); const top = pos[(c * rows + IN - 1) * 3 + 1]; const k = tmp.y / Math.max(1, top); if (tmp.y > 2.2) spots.push({ p: tmp.clone(), n: new THREE.Vector3().fromBufferAttribute(N, i), k }); }
  const ledges: Shell['ledges'] = []; for (let c = 0; c < base / rows; c++) for (let j = IN + CUT + 1; j < IN + CUT + NAT - 1; j++) { const i = c * rows + j; if (aR[i * 4 + 3] > 0.6 && N.getY(i) > 0.5) ledges.push({ x: pos[i * 3], y: pos[i * 3 + 1], z: pos[i * 3 + 2] }); }
  const mat = shellMaterial(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'geode'; const group = new THREE.Group(); group.add(m);
  return { group, mat, spots, ledges, dispose() { g.dispose(); mat.dispose(); } };
}

/** a painted colour as GLSL, linear */
const V = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** Blue-black rock in tall flat shards, the cut in clear agate bands, snow on top. Flat tones and drawn lines only: the relief is in the shape, the orange comes from the melt. */
function shellMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'geode'; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.userData.ink = 0.45; m.userData.noWet = true; const M = MOUTHS[0], my = ground(M.x, M.z);
  return patchMaterial(m, {
    key: 'geode4', uniforms: { tNoise: U.tNoise }, vertexPars: 'attribute vec4 aR; varying vec4 vR; varying vec2 vS;', vertexPos: 'vR = aR; vS = uv;',
    fragPars: /* glsl */`uniform sampler2D tNoise; varying vec4 vR; varying vec2 vS; float hg(float n){ return fract(sin(n*47.31)*4375.545); }
      vec3 agate(float t, float s){ float w = t + (texture2D(tNoise, vec2(s*0.017, t*0.04)).r - 0.5)*0.34 + 0.018*sin(s*2.1), tooth = abs(fract(s*0.72) - 0.5)*0.17;
        vec3 c = ${V('#8d5bd6')}; c = mix(c, ${V('#f1e6f0')}, celStep(0.10 + tooth, w, 0.006)); c = mix(c, ${V('#c3aee2')}, celStep(0.35, w, 0.006)); c = mix(c, ${V('#7486c6')}, celStep(0.47, w, 0.006)); c = mix(c, ${V('#efd3bd')}, celStep(0.60, w, 0.006)); c = mix(c, ${V('#5b74ac')}, celStep(0.70, w, 0.006)); return mix(c, ${V('#4a5478')}, celStep(0.86, w, 0.006)); }`,
    fragColor: /* glsl */`
      { float mx_ = vWPos.x - ${M.x.toFixed(3)}, mz_ = vWPos.z - ${M.z.toFixed(3)}, ma_ = mx_*${M.tx.toFixed(4)} + mz_*${M.tz.toFixed(4)}; if (ma_ < 1.8 && ma_ > -6.0 && abs(mx_*${M.tz.toFixed(4)} - mz_*${M.tx.toFixed(4)}) < 1.75 && vWPos.y < ${(my + 2.9).toFixed(3)}) discard; }
      vec3 n0 = normalize(vWNrm); if (!gl_FrontFacing) n0 = -n0; vec4 nz = texture2D(tNoise, vWPos.xz*0.035 + vWPos.y*0.021);
      float cut = celStep(0.75, vR.y, 0.02)*(1.0 - celStep(1.25, vR.y, 0.02)), outside = celStep(1.45, vR.y, 0.02), side = celStep(2.5, vR.y, 0.02); vec3 c;
      // the cavity: shards as wide as a person is tall, three tones, a joint here and there
      { float q = vS.x*0.62 + 0.9*(texture2D(tNoise, vec2(vS.x*0.03, vWPos.y*0.045)).r - 0.5), id = floor(q), f = fract(q), h = hg(id), row = vWPos.y*0.21 + h*5.0, ir = floor(row), k = hg(id + ir*13.7);
        c = mix(${V('#4c5682')}, ${V('#3e4770')}, celStep(0.45, k, 0.01)); c = mix(c, ${V('#5b6697')}, celStep(0.84, k, 0.01)); float up = celStep(6.6, vWPos.y + (h - 0.5)*3.4, 0.05); c = mix(c, c*vec3(1.16, 0.86, 1.12), up);
        float ln = 1.0 - celStep(0.035, min(f, 1.0 - f), 0.008); ln = max(ln*step(0.28, hg(id*3.1 + ir)), (1.0 - celStep(0.016, min(fract(row), 1.0 - fract(row)), 0.004))*step(0.5, k)); c = mix(c, ${V('#262b4a')}, ln*0.75); }
      if (cut > 0.0) c = mix(c, agate(vR.x/min(vR.z*0.62, 1.75), vS.x), cut);
      if (outside > 0.0) { float bed = vWPos.y*0.42 + (texture2D(tNoise, vec2(vS.x*0.01, vWPos.y*0.02)).r - 0.5)*3.0, id = hg(floor(bed)); vec3 o = mix(${V('#4b557c')}, ${V('#5d6892')}, celStep(0.4, id, 0.01)); o = mix(o, ${V('#7a6aa8')}, celStep(0.86, id, 0.01)); o = mix(o, ${V('#333a5e')}, 1.0 - celStep(0.05, fract(bed), 0.01)); c = mix(c, o, outside); }
      float sn = celStep(0.62, n0.y + (nz.r - 0.5)*0.35, 0.015)*celStep(0.4, vR.w, 0.02)*(1.0 - side); c = mix(c, ${V('#eef1f7')}, sn); gInk = mix(gInk, 0.15, sn); diffuseColor.rgb = c;`,
  });
}

/** Basalt columns: one clear tone per column, a paler top, a joint or two. */
export function basaltMaterial(_engine?: Engine): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'basalt-columns'; m.userData.ink = 0.4; m.userData.noWet = true;
  return patchMaterial(m, {
    key: 'fbasalt7', vertexPars: 'attribute vec3 aTop; varying vec3 vTop; varying float vId;', vertexPos: 'vTop = aTop; vId = fract(sin(instanceMatrix[3].x*12.9898 + instanceMatrix[3].z*78.233)*43758.5453);', fragPars: 'varying vec3 vTop; varying float vId;',
    fragColor: /* glsl */`float up = celStep(0.55, normalize(vWNrm).y, 0.05); vec3 c = mix(${V('#434d78')}, ${V('#566194')}, celStep(0.5, vId, 0.01)); c = mix(c, ${V('#39416a')}, celStep(0.82, vId, 0.01)); c = mix(c, mix(${V('#6d79a6')}, ${V('#8490b8')}, celStep(0.6, fract(vId*7.3), 0.01)), up);
      float jo = 1.0 - celStep(0.03, abs(fract(vWPos.y*0.45 + vId*3.0) - 0.5), 0.008); c = mix(c, ${V('#262b4a')}, jo*(1.0 - up)*0.7); diffuseColor.rgb = c;`,
  });
}

/** unit hexagonal column: radius 1, top at y = 0, reaching down `h`; aTop = (closeness to an arris, depth below the top, 0) */
export function columnGeometry(h = 1): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], ix: number[] = []; const b = 0.12, R = 1; const V = (x: number, y: number, z: number, nx: number, ny: number, nz: number, e: number, d: number): number => { p.push(x, y, z); const l = Math.hypot(nx, ny, nz); n.push(nx / l, ny / l, nz / l); t.push(e, d, 0); return p.length / 3 - 1; };
  const C = V(0, 0.02, 0, 0, 1, 0, 0, 0); const ring: number[] = [], A = (i: number): number => (i / 6) * Math.PI * 2;
  for (let i = 0; i < 6; i++) { const a = A(i); ring.push(V(Math.sin(a) * (R - b), 0, Math.cos(a) * (R - b), Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25, 0.9, 0)); } for (let i = 0; i < 6; i++) ix.push(C, ring[i], ring[(i + 1) % 6]);
  for (let i = 0; i < 6; i++) { const a = A(i), c = A(i + 1), m = (a + c) / 2, mx = Math.sin(m), mz = Math.cos(m); const s = [a, c].map((q) => { const x = Math.sin(q), z = Math.cos(q), nx = mx * 0.96 + x * 0.04, nz = mz * 0.96 + z * 0.04; return [V(x * (R - b), 0, z * (R - b), nx * 0.6, 0.9, nz * 0.6, 1, 0), V(x * R, -b, z * R, nx, 0.25, nz, 1, b), V(x * R, -1, z * R, nx, 0, nz, 1, 1)]; }); const mid = [V(mx * R * 0.866, -b, mz * R * 0.866, mx, 0.2, mz, 0, b), V(mx * R * 0.866, -1, mz * R * 0.866, mx, 0, mz, 0, 1)];
    ix.push(s[0][0], s[0][1], s[1][0], s[1][0], s[0][1], s[1][1], s[0][1], mid[0], s[1][1]); ix.push(s[0][1], s[0][2], mid[1], s[0][1], mid[1], mid[0], mid[0], mid[1], s[1][2], mid[0], s[1][2], s[1][1]); }
  void h; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(ix); return g;
}
/** Basalt columns along the melt and up the foot of the wall, on one honeycomb so they always fit each other. */
/** organ pipes: bundles a few steps apart, one of them tall, the next one hardly there. 0 … 9 */
function bundle(x: number, z: number): number {
  const C = 4.3, I = Math.floor(x / C), J = Math.floor(z / C); let best = 0; for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const h = (k: number): number => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }; const d = Math.hypot(x - (i + 0.2 + 0.6 * h(1)) * C, z - (j + 0.2 + 0.6 * h(2)) * C), k = h(3), peak = k < 0.3 ? 1.2 : k < 0.62 ? 4.2 : 9; best = Math.max(best, peak * (1 - (d / 3.1) ** 2)); }
  return best;
}
export function buildColumns(engine: Engine, rng: Rng): { mesh: THREE.InstancedMesh; dispose(): void } {
  const R = 0.5, dx = R * Math.sqrt(3), dz = R * 1.5; const ms: THREE.Matrix4[] = []; const e = new THREE.Euler(), q = new THREE.Quaternion(), m4 = (): THREE.Matrix4 => new THREE.Matrix4(); const r = rng.fork('columns');
  for (let j = -18 * 2; j <= 36; j++) for (let i = -36; i <= 36; i++) {
    const x = (i + (j & 1) * 0.5) * dx, z = j * dz; if (outlineSdf(BOUNDS, x, z) > -0.62) continue; const s = shoreD(x, z), w = wallD(x, z), n = noise2(x * 0.42 + 5, z * 0.42), n2 = r.next(); let top = -99;
    const rd = Math.min(roads[0].nearest(x, z).d, roads[1].nearest(x, z).d); if (inside(x, z, 0, 0.9) || inside(x, z, 1, 1.4)) continue;
    if (s < 1.25 && s > -0.62 && !bridgeAt(x, z, -0.2)) { const g = ground(x, z); if (s < 0.25) { const f = 1 - clamp01((0.25 - s) / 0.95); if (causeway(x, z) > 0.4 && n2 < 0.42 * (1 - f) + (n < 0.42 ? 0.35 : 0)) continue; top = LAVA_Y + 0.15 + f * f * 1.45 + n2 * 0.55; if (causeway(x, z) < 0.35) top = 0.12 + n2 * 0.09; } else if (rd > 1.75) { let clear = 1; for (const p of plots) if (p.kind === 'std' && Math.hypot(p.x - x, p.z - z) < 1.95) clear = 0; if (!clear || n < 0.3 + (s - 0.25) * 0.3) continue; top = g + 0.03 + n2 * 0.13; } }
    if (w < 1.15 && w > -1.0 && z < 9 && !inside(x, z, 0, 1.5) && rd > 2.4) { const lim = Math.max(1.2, topY(x, z) - 1.2), up = smooth(1.15, -0.8, w); const hh = (0.35 + (bundle(x, z) + 0.9 * n2) * up) * Math.min(1, lim / 9); if (up > 0.05 && n2 < 0.96) top = Math.max(top, ground(x, z) + Math.min(hh, lim)); }
    // the high plots stand on basalt steps
    if (rd > 1.75 && Math.hypot(x - 6.9, z + 9.0) > 1.35) for (const p of plots) if (p.bonus === 'high') { const d = Math.hypot(p.x - x, p.z - z), g = ground(x, z), pg = ground(p.x, p.z); if (d > 2.0 && d < 4.1 && g < pg - 0.1 && g > pg - (1.5 - n2 * 0.5)) top = Math.max(top, g + 0.08 + n2 * 0.16); }
    if (top < -50) continue; const len = top + 2.4; e.set((r.next() - 0.5) * 0.03, 0, (r.next() - 0.5) * 0.03); q.setFromEuler(e); /* the steps of a high plot never climb over the kerb of its neighbour */ if (plots.some((p) => p.kind !== 'path' && p.bonus !== 'high' && Math.hypot(p.x - x, p.z - z) < 1.85)) continue; ms.push(m4().compose(new THREE.Vector3(x, top, z), q, new THREE.Vector3(R * 0.985, len, R * 0.985)));
  }
  const g = columnGeometry(), mat = basaltMaterial(engine), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'columns'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}

/** Amethyst, drawn: every facet one tone, dark at the root, a pale tip, a light of its own after dark. */
export function crystalMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62 }); m.name = 'amethyst'; m.userData.noWet = true; m.userData.ink = 0.6;
  return patchMaterial(m, {
    key: 'amethyst5', vertexPars: 'attribute vec3 aC; varying vec3 vC; varying float vI;', vertexPos: 'vC = aC; vI = fract(sin(instanceMatrix[3].x*31.7 + instanceMatrix[3].y*11.3 + instanceMatrix[3].z*57.1)*43758.5453);', fragPars: 'varying vec3 vC; varying float vI;',
    fragColor: /* glsl */`float t = clamp(vC.y, 0.0, 1.0), f = step(0.5, vC.x); vec3 c = mix(${V('#6a45c4')}, ${V('#9468e6')}, f); c = mix(c, mix(${V('#8f63e2')}, ${V('#c9a4f6')}, f), celStep(0.46 + 0.12*vI, t, 0.01)); c = mix(c, ${V('#efdcff')}, celStep(0.84, t + 0.05*f, 0.01)*(0.55 + 0.45*f)); diffuseColor.rgb = mix(c, ${V('#4a2f94')}, 1.0 - celStep(0.14, t, 0.02));`,
    fragLight: /* glsl */`{ float t_ = clamp(vC.y, 0.0, 1.0); reflectedLight.indirectDiffuse += diffuseColor.rgb*(0.10 + 0.32*uNight*celStep(0.4, t_, 0.03)*(0.86 + 0.14*sin(uTime*0.7 + vI*40.0))); }`,
  });
}
function crystalGeometry(): THREE.BufferGeometry { // unit crystal along +Y, height 1, radius 1, flat facets
  const p: number[] = [], c: number[] = []; const A = (i: number): [number, number] => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; }; const sh = 0.68;
  const P = (x: number, y: number, z: number, e: number): void => { p.push(x, y, z); c.push(e, y, 0); }; const tip = [0.12, 1, -0.06];
  for (let i = 0; i < 6; i++) { const [ax, az] = A(i), [bx, bz] = A(i + 1), k = i % 2 ? 0.94 : 1.0, s0 = sh + (i % 3) * 0.035, s1 = sh + ((i + 1) % 3) * 0.035; const f = i % 2 ? 0.2 : 0.9; const w0 = 0.86; P(ax * w0, 0, az * w0, f); P(bx * w0, 0, bz * w0, f); P(bx * k, s1, bz * k, f); P(ax * w0, 0, az * w0, f); P(bx * k, s1, bz * k, f); P(ax * k, s0, az * k, f); P(ax * k, s0, az * k, 1 - f); P(bx * k, s1, bz * k, 1 - f); P(tip[0], 1, tip[2], 1 - f); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export interface Druse { at: [number, number, number]; n: [number, number, number]; size: number; count: number }
/** The lining: thousands of small points toward the rim, plus a few big clusters placed by hand. */
export function buildCrystals(shell: Shell, clusters: Druse[], rng: Rng, density = 1): { mesh: THREE.InstancedMesh; dispose(): void } {
  const r = rng.fork('crystals'), ms: THREE.Matrix4[] = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), d = new THREE.Vector3(), j3 = (): THREE.Vector3 => new THREE.Vector3(r.gauss(), r.gauss(), r.gauss());
  const put = (p: THREE.Vector3, dir: THREE.Vector3, L: number, R: number): void => { q.setFromUnitVectors(up, d.copy(dir).normalize()); ms.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(R, L, R)).multiply(new THREE.Matrix4().makeRotationY(r.next() * 6.28))); };
  // the lining: a sparse row of big points under the rim, in families, so that the rock between them stays calm
  const tw = new THREE.Vector3(), side = new THREE.Vector3(), taken: THREE.Vector3[] = []; for (const s of shell.spots) {
    if (s.k < 0.80 || inside(s.p.x, s.p.z, 0, 1.5) || Math.hypot(s.p.x - MOUTHS[0].x + 1, s.p.z - MOUTHS[0].z) < 5.2 || (s.p.x > 25 && Math.abs(s.p.z + 10) < 2.6 && s.p.y < 8) || (s.p.z < -18 && s.p.y > CLEFT.sill - 0.6 && Math.abs(Math.abs(s.p.x - CLEFT.x) - CLEFT.w) < 1.1)) continue;
    const n = noise2(s.p.x * 0.16 + 4, s.p.z * 0.16 + 9); if (n < 0.56 || r.next() > 0.2 * density || taken.some((q) => q.distanceToSquared(s.p) < 4.4)) continue; taken.push(s.p); const S = 1.35 + 2.4 * (n - 0.5) * 2 * r.next(), m = r.int(4, 6);
    for (let i = 0; i < m; i++) { const f = i / m; side.copy(j3()); side.addScaledVector(s.n, -side.dot(s.n)); const L = S * (i ? 0.9 - 0.5 * f : 1.25); put(s.p.clone().addScaledVector(side, 0.2 * S * (i ? 1 : 0)).addScaledVector(s.n, -0.16 * S), tw.copy(s.n).addScaledVector(up, 0.35).addScaledVector(side, i ? 0.42 : 0.04), L * 1.2, L * 0.21); }
  }
  for (const c of clusters) { const n = new THREE.Vector3(...c.n).normalize(), at = new THREE.Vector3(...c.at); for (let i = 0; i < c.count; i++) { const f = i / c.count, spread = 0.15 + f * 0.85; const dir = n.clone().addScaledVector(j3(), 0.32 * spread); const L = c.size * (1.05 - 0.72 * f) * (0.75 + 0.5 * r.next()); const off = j3().multiplyScalar(c.size * 0.17 * spread); off.addScaledVector(n, -off.dot(n)); put(at.clone().add(off).addScaledVector(n, -0.12 * c.size), dir, L, L * (0.17 + 0.07 * r.next())); } }
  const g = crystalGeometry(), mat = crystalMaterial(), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'crystals'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}
