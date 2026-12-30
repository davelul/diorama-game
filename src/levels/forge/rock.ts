/** The mountain: cavity wall, the polished cut with its agate bands, the snowy outside, basalt columns and the crystals that line it all. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { BANK_PARS, bankUniforms } from '@/kit/terrain/material';
import { landBank } from '@/kit/terrain/bank';
import { outlineSdf } from '@/kit/terrain/outline';
import { clamp01, fbm2, lerp, noise2, ridge2, smooth } from '@/core/math';
import type { Rng } from '@/core/rng';
import { ADIT, BOUNDS, CLEFT, FOOTLINE, LAVA_Y, bridgeAt, causeway, cutY, ground, plots, roads, shoreD, wallD } from './land';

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
export function buildShell(engine: Engine, step = 0.24): Shell {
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
  const mat = shellMaterial(engine); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'geode'; const group = new THREE.Group(); group.add(m);
  return { group, mat, spots, ledges, dispose() { g.dispose(); mat.dispose(); } };
}

function shellMaterial(engine: Engine): THREE.MeshStandardMaterial {
  const bank = landBank(engine);
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'geode'; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide;
  return patchMaterial(m, {
    key: 'geode2', uniforms: { ...bankUniforms(engine), uGL: { value: new THREE.Vector4(bank.layer('basalt'), 1 / 5, bank.layer('rock'), 1 / 6) }, uGS: { value: new THREE.Vector2(bank.layer('snow'), 1 / 5) } },
    vertexPars: 'attribute vec4 aR; varying vec4 vR; varying vec2 vS;', vertexPos: 'vR = aR; vS = uv;',
    fragPars: /* glsl */`${BANK_PARS} varying vec4 vR; varying vec2 vS; uniform vec4 uGL; uniform vec2 uGS; vec3 gDn; float gR, gAo;
      vec3 agate(float t, float s, out float ro){ // t = 0 at the crystals … 1 where the bands end
        vec4 n = texture2D(tLandNoise, vec2(s*0.021, t*0.05)); float w = t + (n.r - 0.5)*0.30 + (n.g - 0.5)*0.07; ro = 0.16;
        float tooth = abs(fract(s*0.9 + n.g*1.3) - 0.5)*2.0, tooth2 = abs(fract(s*2.3 + n.b*2.0) - 0.5)*2.0; float cr = 0.10 + 0.10*tooth + 0.05*tooth2;
        vec3 c = mix(vec3(0.16, 0.055, 0.36), vec3(0.50, 0.32, 0.78), smoothstep(-0.02, cr, w));                       // amethyst points
        c = mix(c, vec3(0.86, 0.84, 0.90), smoothstep(cr - 0.02, cr + 0.06, w));                                       // clear quartz
        float f = w*38.0 + n.g*5.0, b = 0.5 + 0.5*sin(f), b2 = 0.5 + 0.5*sin(f*0.37 + 1.7), b3 = smoothstep(0.55, 0.95, 0.5 + 0.5*sin(f*0.21 + 0.6));
        vec3 band = mix(vec3(0.42, 0.47, 0.56), vec3(0.80, 0.80, 0.80), b); band = mix(band, vec3(0.60, 0.44, 0.40), b2*0.55); band = mix(band, vec3(0.28, 0.24, 0.36), b3*0.75);
        c = mix(c, band, smoothstep(0.30, 0.38, w)); c = mix(c, vec3(0.075, 0.14, 0.125), smoothstep(0.86, 0.90, w)); return c*0.9; }`,
    fragColor: /* glsl */`
      if (vWPos.x < -24.0) { float az = vWPos.z - (${ADIT.z.toFixed(2)} + (vWPos.x - ${ADIT.x.toFixed(2)})*0.39), ah = vWPos.y - 1.0; if (abs(az) < 2.05 && ah < ${ADIT.h.toFixed(1)} + 0.25) discard; }
      vec3 px = dFdx(vWPos), py = dFdy(vWPos), n0 = normalize(vWNrm); if (!gl_FrontFacing) n0 = -n0; vec3 c, dn; float h, r, ao; vec4 nz = texture2D(tLandNoise, vWPos.xz*0.06 + vWPos.y*0.03), nb = texture2D(tLandNoise, vS*vec2(0.045, 0.06));
      float cut = smoothstep(0.55, 0.98, vR.y)*(1.0 - smoothstep(1.02, 1.35, vR.y));
      lb_surf(uGL.x, uGL.y, vWPos, px, py, n0, 1.0, 1.0, c, h, dn, r, ao); vec3 basalt = c*vec3(0.92, 0.82, 1.04);
      float outside = smoothstep(1.2, 1.7, vR.y);
      if (cut > 0.02) {
        float W = min(vR.z*0.62, 1.75), t = vR.x/W; float ro; vec3 ag = agate(t, vS.x, ro); vec4 sp = texture2D(tLandNoise, vWPos.xz*0.9 + vWPos.y*0.4), v2 = texture2D(tLandNoise, vWPos.xz*0.11 + 0.3);
        // host rock, sawn and polished: dark, speckled, crossed by a few white veins
        vec3 host = mix(vec3(0.085, 0.078, 0.098), vec3(0.17, 0.155, 0.185), smoothstep(0.35, 0.75, sp.b)); host = mix(host, vec3(0.30, 0.29, 0.33), smoothstep(0.74, 0.86, sp.g)*0.7); host = mix(host, vec3(0.62, 0.60, 0.64), smoothstep(0.022, 0.0, abs(v2.b - 0.52))*0.75);
        float e = smoothstep(0.94, 1.0, t + (nb.g - 0.5)*0.30); c = mix(ag, host, e); gR = mix(ro, 0.30, e) + 0.12*sp.r; gDn = vec3(0.0); gAo = 1.0; c = mix(basalt, c, cut); gR = mix(r, gR, cut); gDn = dn*(1.0 - cut); gAo = mix(ao, 1.0, cut);
      } else {
        // cavity: basalt below, a dark crust of small crystals taking over toward the rim
        float dr = smoothstep(2.6, 7.5, vWPos.y + (nz.r - 0.5)*7.0)*(1.0 - outside); vec3 c4, d4; float h4_, r4, a4; if (dr > 0.0) { lb_surf(uGL.z, 1.0/1.7, vWPos, px, py, n0, 1.0, 1.0, c4, h4_, d4, r4, a4); float gl = dot(c4, vec3(0.3, 0.6, 0.1)); vec3 dru = mix(vec3(0.030, 0.020, 0.060), vec3(0.17, 0.115, 0.27), gl*gl*2.4); c = mix(basalt*0.85, dru, dr); gR = mix(r, 0.36, dr*0.8); gDn = mix(dn*1.1, d4*1.5, dr); gAo = mix(ao, a4, dr); } else { c = basalt*0.85; gR = r; gDn = dn*1.1; gAo = ao; }
        if (outside > 0.0){ vec3 c2, d2; float h2, r2, a2; lb_surf(uGL.z, uGL.w, vWPos, px, py, n0, 1.0, 1.0, c2, h2, d2, r2, a2);
          // the block was sawn on the outside too: bedding, a few veins, the polish of a lapidary's table
          float side = smoothstep(2.3, 2.8, vR.y); vec4 w1 = texture2D(tLandNoise, vec2(vS.x*0.012, vWPos.y*0.03)), w2 = texture2D(tLandNoise, vWPos.xz*0.9 + vWPos.y*0.7), w3 = texture2D(tLandNoise, vec2(vS.x*0.035 + vWPos.y*0.02, vWPos.y*0.045 + 0.4)); float bed = vWPos.y*0.55 + (w1.r - 0.5)*5.0, bf = fract(bed); float id = fract(sin(floor(bed)*47.3)*4375.5);
          vec3 saw = mix(vec3(0.085, 0.085, 0.10), vec3(0.21, 0.205, 0.225), id)*(0.8 + 0.5*w2.b); saw = mix(saw, vec3(0.42, 0.40, 0.42), smoothstep(0.10, 0.0, bf)*step(0.55, id)); saw = mix(saw, vec3(0.30, 0.16, 0.42), smoothstep(0.030, 0.0, abs(w3.b - 0.5))*0.9); saw = mix(saw, vec3(0.70, 0.68, 0.72), smoothstep(0.012, 0.0, abs(w3.b - 0.5)));
          c2 = mix(c2*vec3(0.62, 0.62, 0.70), saw, side); r2 = mix(r2, 0.34, side); d2 *= 1.0 - side; a2 = mix(a2, 1.0, side); c = mix(c, c2, outside); gR = mix(gR, r2, outside); gDn = mix(gDn, d2, outside); gAo = mix(gAo, a2, outside); }
      }
      float sn = smoothstep(0.42, 0.66, n0.y + (nz.g - 0.5)*0.5 + dn.y*0.2)*smoothstep(0.25, 0.6, vR.w); if (sn > 0.0){ vec3 c3, d3; float h3, r3, a3; lb_surf(uGS.x, uGS.y, vWPos, px, py, vec3(0.0, 1.0, 0.0), 0.0, 1.0, c3, h3, d3, r3, a3); c = mix(c, c3*vec3(0.94, 0.97, 1.0), sn); gR = mix(gR, 0.85, sn); gDn = mix(gDn, d3, sn); gAo = mix(gAo, a3, sn); }
      diffuseColor.rgb = c;`,
    fragRough: 'roughnessFactor = clamp(gR, 0.06, 1.0); metalnessFactor = 0.0;',
    fragNormal: 'vec3 wn = normalize(vWNrm); if (!gl_FrontFacing) wn = -wn; normal = normalize((viewMatrix*vec4(wn + gDn*1.1, 0.0)).xyz);',
    fragLight: 'reflectedLight.indirectDiffuse *= gAo; reflectedLight.indirectSpecular *= gAo; reflectedLight.directDiffuse *= mix(1.0, gAo, 0.4);',
  });
}

/** World-space basalt for columns and boulders. */
export function basaltMaterial(engine: Engine): THREE.MeshStandardMaterial {
  const bank = landBank(engine); const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'basalt-columns';
  return patchMaterial(m, {
    key: 'fbasalt5', uniforms: { ...bankUniforms(engine), uGL: { value: new THREE.Vector4(bank.layer('basalt'), 1 / 3.4, bank.layer('gravel'), 1 / 3) } },
    vertexPars: 'attribute vec3 aTop; varying vec3 vTop; varying float vId;', vertexPos: 'vTop = aTop; vId = fract(sin(instanceMatrix[3].x*12.9898 + instanceMatrix[3].z*78.233)*43758.5453);',
    fragPars: /* glsl */`${BANK_PARS} varying vec3 vTop; varying float vId; uniform vec4 uGL; vec3 gDn; float gR, gAo;`,
    fragColor: /* glsl */`vec3 px = dFdx(vWPos), py = dFdy(vWPos), n0 = normalize(vWNrm), c, dn; float h, r, ao; vec3 q = vWPos + vec3(vId*7.0, vId*3.0, vId*11.0); lb_surf(uGL.x, uGL.y, q, px, py, n0, 1.0, 0.0, c, h, dn, r, ao);
      float up = smoothstep(0.6, 0.95, n0.y); vec4 nz = texture2D(tLandNoise, vWPos.xz*0.23), nq = texture2D(tLandNoise, q.xz*0.5 + q.y*0.21); c = mix(vec3(0.060, 0.066, 0.090)*(0.6 + 0.8*nq.g), c, 0.12); dn *= 0.22; r = mix(0.80, r, 0.35); ao = mix(1.0, ao, 0.35); c *= mix(vec3(0.72, 0.72, 0.86), vec3(1.0, 1.0, 1.12), vId); c *= mix(vec3(0.80), vec3(0.34, 0.42, 0.62), smoothstep(0.8, 5.5, vWPos.y)*(1.0 - up)); c *= mix(0.9, 2.1, up); c = mix(c, vec3(0.235, 0.24, 0.285), up*smoothstep(0.42, 0.75, nz.g)*0.65);
      // joints across the column, chipped arrises
      float jo = smoothstep(0.035, 0.0, abs(fract(vWPos.y*0.62 + vId*3.0) - 0.5))*(1.0 - up)*step(0.55, nq.b); c *= 1.0 - 0.3*jo; float ed = smoothstep(0.86, 1.0, vTop.x)*smoothstep(0.35, 0.8, nz.b + 0.25); c = mix(c, vec3(0.34, 0.34, 0.39), ed*0.6); gR = r; gDn = dn*0.9; gAo = ao*mix(0.42, 1.0, smoothstep(0.0, 1.6, vTop.y))*mix(1.0, 0.55, jo); diffuseColor.rgb = c;`,
    fragRough: 'roughnessFactor = clamp(gR, 0.1, 1.0);', fragNormal: 'normal = normalize((viewMatrix*vec4(normalize(vWNrm) + gDn, 0.0)).xyz);',
    fragLight: 'reflectedLight.indirectDiffuse *= gAo; reflectedLight.indirectSpecular *= gAo; reflectedLight.directDiffuse *= mix(1.0, gAo, 0.4);',
  });
}

/** unit hexagonal column: radius 1, top at y = 0, reaching down `h`; aTop = (closeness to an arris, depth below the top, 0) */
function columnGeometry(h = 1): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], ix: number[] = []; const b = 0.12, R = 1; const V = (x: number, y: number, z: number, nx: number, ny: number, nz: number, e: number, d: number): number => { p.push(x, y, z); const l = Math.hypot(nx, ny, nz); n.push(nx / l, ny / l, nz / l); t.push(e, d, 0); return p.length / 3 - 1; };
  const C = V(0, 0.02, 0, 0, 1, 0, 0, 0); const ring: number[] = [], A = (i: number): number => (i / 6) * Math.PI * 2;
  for (let i = 0; i < 6; i++) { const a = A(i); ring.push(V(Math.sin(a) * (R - b), 0, Math.cos(a) * (R - b), Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25, 0.9, 0)); } for (let i = 0; i < 6; i++) ix.push(C, ring[i], ring[(i + 1) % 6]);
  for (let i = 0; i < 6; i++) { const a = A(i), c = A(i + 1), m = (a + c) / 2, mx = Math.sin(m), mz = Math.cos(m); const s = [a, c].map((q) => { const x = Math.sin(q), z = Math.cos(q), nx = mx * 0.75 + x * 0.25, nz = mz * 0.75 + z * 0.25; return [V(x * (R - b), 0, z * (R - b), nx * 0.6, 0.9, nz * 0.6, 1, 0), V(x * R, -b, z * R, nx, 0.25, nz, 1, b), V(x * R, -1, z * R, nx, 0, nz, 1, 1)]; }); const mid = [V(mx * R * 0.866, -b, mz * R * 0.866, mx, 0.2, mz, 0, b), V(mx * R * 0.866, -1, mz * R * 0.866, mx, 0, mz, 0, 1)];
    ix.push(s[0][0], s[0][1], s[1][0], s[1][0], s[0][1], s[1][1], s[0][1], mid[0], s[1][1]); ix.push(s[0][1], s[0][2], mid[1], s[0][1], mid[1], mid[0], mid[0], mid[1], s[1][2], mid[0], s[1][2], s[1][1]); }
  void h; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(ix); return g;
}
/** Basalt columns along the melt and up the foot of the wall, on one honeycomb so they always fit each other. */
export function buildColumns(engine: Engine, rng: Rng): { mesh: THREE.InstancedMesh; dispose(): void } {
  const R = 0.5, dx = R * Math.sqrt(3), dz = R * 1.5; const ms: THREE.Matrix4[] = []; const e = new THREE.Euler(), q = new THREE.Quaternion(), m4 = (): THREE.Matrix4 => new THREE.Matrix4(); const r = rng.fork('columns');
  for (let j = -18 * 2; j <= 36; j++) for (let i = -36; i <= 36; i++) {
    const x = (i + (j & 1) * 0.5) * dx, z = j * dz; if (outlineSdf(BOUNDS, x, z) > -0.62) continue; const s = shoreD(x, z), w = wallD(x, z), n = noise2(x * 0.42 + 5, z * 0.42), n2 = r.next(); let top = -99;
    const rd = Math.min(roads[0].nearest(x, z).d, roads[1].nearest(x, z).d);
    if (s < 1.25 && s > -0.62 && !bridgeAt(x, z, -0.2)) { const g = ground(x, z); if (s < 0.25) { const f = 1 - clamp01((0.25 - s) / 0.95); if (causeway(x, z) > 0.4 && n2 < 0.42 * (1 - f) + (n < 0.42 ? 0.35 : 0)) continue; top = LAVA_Y + 0.15 + f * f * 1.45 + n2 * 0.55; if (causeway(x, z) < 0.35) top = 0.12 + n2 * 0.09; } else if (rd > 1.75) { let clear = 1; for (const p of plots) if (p.kind === 'std' && Math.hypot(p.x - x, p.z - z) < 1.95) clear = 0; if (!clear || n < 0.3 + (s - 0.25) * 0.3) continue; top = g + 0.03 + n2 * 0.13; } }
    if (w < 1.15 && w > -1.0 && z < 9 && Math.hypot((x - ADIT.x), z - ADIT.z) > 3.4 && rd > 2.1) { const lim = Math.max(1.2, topY(x, z) - 1.2), a = noise2(x * 0.23 + 11, z * 0.23) ** 1.4; const up = smooth(1.15, -0.8, w); const hh = (0.5 + 8.5 * a * up + 1.0 * n2 * up + up * 1.1) * Math.min(1, lim / 9); if (up > 0.05 && n2 < 0.96) top = Math.max(top, ground(x, z) + Math.min(hh, lim)); }
    // the high plots stand on basalt steps
    if (rd > 1.75 && Math.hypot(x - 6.9, z + 9.0) > 1.35) for (const p of plots) if (p.bonus === 'high') { const d = Math.hypot(p.x - x, p.z - z), g = ground(x, z), pg = ground(p.x, p.z); if (d > 2.0 && d < 4.1 && g < pg - 0.1 && g > pg - (1.5 - n2 * 0.5)) top = Math.max(top, g + 0.08 + n2 * 0.16); }
    if (top < -50) continue; const len = top + 2.4; e.set((r.next() - 0.5) * 0.03, 0, (r.next() - 0.5) * 0.03); q.setFromEuler(e); ms.push(m4().compose(new THREE.Vector3(x, top, z), q, new THREE.Vector3(R * 0.985, len, R * 0.985)));
  }
  const g = columnGeometry(), mat = basaltMaterial(engine), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'columns'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}

/** Amethyst: hexagonal points, dark at the root, nearly clear at the tip. Lights up when the melt or the moon stands behind it. */
export function crystalMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.1 }); m.name = 'amethyst'; m.userData.noWet = true;
  return patchMaterial(m, {
    key: 'amethyst3', vertexPars: 'attribute vec3 aC; varying vec3 vC; varying float vI;', vertexPos: 'vC = aC; vI = fract(sin(instanceMatrix[3].x*31.7 + instanceMatrix[3].y*11.3 + instanceMatrix[3].z*57.1)*43758.5453);',
    fragPars: /* glsl */`varying vec3 vC; varying float vI;`,
    fragColor: /* glsl */`vec3 V = normalize(cameraPosition - vWPos), N = normalize(vWNrm); float t = clamp(vC.y, 0.0, 1.0); vec3 deep = mix(vec3(0.045, 0.010, 0.13), vec3(0.09, 0.016, 0.19), vI), lite = mix(vec3(0.25, 0.10, 0.60), vec3(0.50, 0.26, 0.74), vI); float zone = 0.5 + 0.5*sin(t*22.0 + vI*9.0); diffuseColor.rgb = mix(deep, lite, smoothstep(0.15, 1.05, t + 0.06*zone)); diffuseColor.rgb *= 0.40 + 0.95*vC.x;`,
    fragRough: 'roughnessFactor = mix(0.09, 0.32, smoothstep(0.35, 0.0, vC.y));',
    fragLight: /* glsl */`vec3 V = normalize(cameraPosition - vWPos), N = normalize(vWNrm); vec4 fg = forgeField(vWPos); float fl = length(fg.xyz); vec3 fd = fg.xyz/max(fl, 1e-4); float thin = mix(0.25, 1.0, smoothstep(0.1, 1.0, vC.y));
      // light that went in the back and came out here
      vec3 body = mix(vec3(0.22, 0.03, 0.70), vec3(0.62, 0.34, 1.0), vC.y); reflectedLight.indirectDiffuse += body*thin*mix(0.35, 1.2, vC.x)*(uForgeK*vec3(0.30, 0.55, 1.15)*fl*0.13*(0.35 + 0.65*pow(max(0.0, dot(-V, fd)*0.5 + 0.5), 2.0)) + uSunColor*gSun*0.55*pow(max(0.0, dot(-V, uSunDir)*0.5 + 0.5), 2.0) + (uSkyMid*0.5 + uSkyTop*0.4)*0.22 + vec3(0.30, 0.10, 0.95)*0.5*smoothstep(0.76, 0.89, uDay)*smoothstep(1.0, 0.93, uDay)*(0.7 + 0.3*sin(uTime*0.6 + vI*40.0)));`,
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
  const tw = new THREE.Vector3(), side = new THREE.Vector3(); for (const s of shell.spots) {
    if ((s.p.x < -24 && Math.abs(s.p.z - ADIT.z) < 3.3 && s.p.y < 7.4) || (s.p.x > 25 && Math.abs(s.p.z + 10) < 2.6 && s.p.y < 8) || (s.p.z < -18 && s.p.y > CLEFT.sill - 0.6 && Math.abs(Math.abs(s.p.x - CLEFT.x) - CLEFT.w) < 1.1)) continue;
    const n = noise2(s.p.x * 0.27 + s.p.y * 0.17, s.p.z * 0.27 + s.p.y * 0.25), cover = smooth(0.40, 0.95, s.k + (n - 0.5) * 0.7) * density;
    // small druse: short points shoulder to shoulder
    for (let e = 0; e < 4; e++) if (r.next() < cover * 0.62) { const L = (0.25 + 0.44 * r.next() ** 1.6) * (0.7 + 0.6 * s.k); put(s.p.clone().addScaledVector(s.n, -0.06).addScaledVector(j3(), 0.17), tw.copy(s.n).addScaledVector(j3(), 0.42), L * 1.25, L * (0.24 + 0.1 * r.next())); }
    // sprays: one long point and its brood, leaning every which way
    if (r.next() < cover * 0.034) { const S = (0.75 + 1.55 * r.next() ** 2.2) * (0.6 + 0.55 * Math.min(1, s.p.y / 9)), lean = j3().multiplyScalar(0.55).add(new THREE.Vector3(0, 0.25, 0)), m = r.int(4, 8); lean.addScaledVector(s.n, -lean.dot(s.n));
      for (let i = 0; i < m; i++) { const f = i / m; side.copy(j3()); side.addScaledVector(s.n, -side.dot(s.n)); const L = S * (i ? 0.85 - 0.5 * f : 1.15) * (0.8 + 0.4 * r.next()); put(s.p.clone().addScaledVector(side, 0.13 * S * (i ? 1 : 0)).addScaledVector(s.n, -0.12 * S), tw.copy(s.n).add(lean).addScaledVector(side, i ? 0.5 : 0.05), L * 1.2, L * (0.115 + 0.065 * r.next())); } }
  }
  for (const c of clusters) { const n = new THREE.Vector3(...c.n).normalize(), at = new THREE.Vector3(...c.at); for (let i = 0; i < c.count; i++) { const f = i / c.count, spread = 0.15 + f * 0.85; const dir = n.clone().addScaledVector(j3(), 0.32 * spread); const L = c.size * (1.05 - 0.72 * f) * (0.75 + 0.5 * r.next()); const off = j3().multiplyScalar(c.size * 0.17 * spread); off.addScaledVector(n, -off.dot(n)); put(at.clone().add(off).addScaledVector(n, -0.12 * c.size), dir, L, L * (0.13 + 0.07 * r.next())); } }
  const g = crystalGeometry(), mat = crystalMaterial(), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'crystals'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}
