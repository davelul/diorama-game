/** The cut side of the model: strata painted by depth, with a sod lip, undercut topsoil and bedded rock. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { clamp, fbm2, noise2, smooth } from '@/core/math';
import { BANK_PARS, bankUniforms } from '../terrain/material';
import { landBank } from '../terrain/bank';
import { LAYERS, type LayerName } from '../terrain/layers';
import type { LandField } from '../terrain/field';
import type { Rim } from '../terrain/mesh';
import { rimAt } from '../terrain/outline';

export interface Stratum { tex: LayerName; /** thickness in units (ignored on the last) */ thick?: number; tint?: THREE.ColorRepresentation; color?: THREE.ColorRepresentation; /** 0 follows the surface, 1 lies level */ flat?: number; scale?: number; /** only where the ground is above still water */ dry?: boolean; /** light leaking from the cracks */ glow?: THREE.ColorRepresentation; bump?: number; rough?: number; /** pushes this band in (−) or out (+), units */ out?: number }
export const STRATA = {
  loam: [{ tex: 'grass', thick: 0.16, dry: true, tint: '#c9c9a0', out: 0.10 }, { tex: 'soil', thick: 0.75, out: -0.10 }, { tex: 'dirt', thick: 0.95, flat: 0.35, tint: '#f0dcc4', out: -0.02 }, { tex: 'clay', thick: 0.9, flat: 0.7, out: 0.02 }, { tex: 'rock', flat: 1, out: 0.10 }],
  forest: [{ tex: 'moss', thick: 0.2, dry: true, out: 0.12 }, { tex: 'soil', thick: 1.1, tint: '#c8b8a8', out: -0.12 }, { tex: 'gravel', thick: 0.5, flat: 0.3, tint: '#b8a890', out: 0.0 }, { tex: 'rock', flat: 1, out: 0.10 }],
  sand: [{ tex: 'sand', thick: 0.7, out: 0.02 }, { tex: 'sandstone', thick: 2.4, flat: 0.8, out: 0.04 }, { tex: 'rock', flat: 1, tint: '#e8c8a4', out: 0.08 }],
  snow: [{ tex: 'snow', thick: 0.5, dry: true, out: 0.12 }, { tex: 'soil', thick: 0.7, tint: '#a8a4a8', out: -0.12 }, { tex: 'rock', flat: 1, tint: '#d4dce8', out: 0.06 }],
  ice: [{ tex: 'snow', thick: 0.3, dry: true, out: 0.10 }, { tex: 'ice', thick: 2.2, flat: 0.4, out: 0.0 }, { tex: 'rock', flat: 1, tint: '#9aa8bc', out: 0.04 }],
  basalt: [{ tex: 'basalt', scale: 0.8, out: 0.04, glow: '#ff5a14', bump: 1.3 }],
  coral: [{ tex: 'coralSand', thick: 0.6, out: 0.02 }, { tex: 'coral', thick: 1.0, tint: '#f2c4ae', scale: 1.4, out: -0.04 }, { tex: 'sandstone', flat: 1, tint: '#f4e8d8', out: 0.06 }],
  jungle: [{ tex: 'jungle', thick: 0.2, dry: true, out: 0.12 }, { tex: 'soil', thick: 1.0, tint: '#d8a890', out: -0.12 }, { tex: 'sandstone', flat: 0.9, tint: '#d8d0b8', out: 0.08 }],
  wood: [{ tex: 'felt', thick: 0.14, color: '#3f5a3c', out: 0.02 }, { tex: 'wood', flat: 1, scale: 0.9, out: 0 }],
} satisfies Record<string, Stratum[]>;
export type StrataName = keyof typeof STRATA;

/** vertices per column of the cut */
export const STRATA_ROWS = 26;
export function buildStrata(engine: Engine, f: LandField, rim: Rim[], baseY: number, strata: Stratum[], relief: number): THREE.Mesh {
  const N = strata.length, wy = f.def.waterY; const flatRef: number[] = []; let mean = 0; for (const r of rim) mean += r.y; mean /= rim.length; const land = Math.max(mean, wy ?? -99);
  { let acc = 0; for (const s of strata) { acc += s.thick ?? 0; flatRef.push(land - acc); } }
  const rows = STRATA_ROWS, cols = rim.length + 1; const P = new Float32Array(rows * cols * 3), Nn = new Float32Array(rows * cols * 3), uv = new Float32Array(rows * cols * 2), bn = new Float32Array(rows * cols * 4), tp = new Float32Array(rows * cols * 2);
  const per = rim[rim.length - 1].s + Math.hypot(rim[0].x - rim[rim.length - 1].x, rim[0].z - rim[rim.length - 1].z);
  /** noise along the rim that closes on itself: the last stretch cross-fades into what lies before s = 0 */
  const loop = (s: number, f: (s: number) => number): number => { const w = smooth(per - 6, per, s); return w > 0 ? f(s) * (1 - w) + f(s - per) * w : f(s); }; const calm = Math.min(1, relief * 1.2);
  const B: number[] = [];
  const bounds = (r: Rim, s: number): void => { B.length = 0; let acc = 0; const dry = wy === null ? 1 : smooth(-0.05, 0.35, r.y - wy); strata.forEach((q, i) => { if (i === N - 1) return; const th = (q.thick ?? 0) * (q.dry ? dry : 1); acc += th; const wob = loop(s, (u) => (noise2(u * 0.13 + i * 9.1 + 50, i * 3.7) - 0.5) * 0.55 * Math.min(1, (q.thick ?? 0) * 1.4) + (noise2(u * 0.6 + i * 5.1 + 50, 7.7) - 0.5) * 0.12 * Math.min(1, th * 4)) * calm; const follow = r.y - acc, fl = q.flat ?? 0; let y = follow * (1 - fl) + Math.min(flatRef[i], follow + 0.2) * fl + wob; if (i > 0) y = Math.min(y, B[i - 1] - 0.02); B.push(Math.min(y, r.y - (q.dry ? 0 : 0.03))); }); };
  /** outward relief at perimeter s, height y */
  const push = (r: Rim, s: number, y: number, t: number): number => {
    let o = 0, prev = 1e9; const e = 0.10; for (let i = 0; i < N; i++) { const lo = i < B.length ? B[i] : -1e9; const w = (1 - smooth(prev - e, prev + e, y)) * smooth(lo - e, lo + e, y); if (prev < 1e8 || i === 0) o += (strata[i].out ?? 0) * (i === 0 ? smooth(lo - e, lo + e, y) : w); prev = lo; }
    const d = r.y - y; o += loop(s, (u) => fbm2(u * 0.42, y * 0.6, 3) * 0.13 + fbm2(u * 1.9 + 7, y * 2.3, 2) * 0.05) * smooth(0.02, 0.5, d); const k = loop(s, (u) => fbm2(u * 0.16, y * 1.7 + 3, 2)); o += (Math.abs(k) < 0.08 ? -0.05 : 0) * smooth(1.2, 1.8, d);
    return o * relief * smooth(1, 0.93, t) * (0.25 + 0.75 * smooth(-0.001, 0.05, d)) - 0.02 * smooth(0.9, 1, t);
  };
  for (let c = 0; c < cols; c++) {
    const r = rim[c % rim.length], s = c === cols - 1 ? per : r.s, H = r.y - baseY; bounds(r, s % per);
    const st = (ss: number): number => ss; void st;
    for (let j = 0; j < rows; j++) {
      const t0 = j / (rows - 1), t = t0 < 0.4 ? t0 * t0 * 0.9 / 0.4 * 0.42 : THREE.MathUtils.lerp(0.151, 1, (t0 - 0.4) / 0.6), y = r.y - H * t, k = c * rows + j, sm = s % per; const o = push(r, sm, y, t);
      const e = 0.06, dy = (push(r, sm, y + e, t) - push(r, sm, y - e, t)) / (2 * e), ds = (push(r, sm + e, y, t) - push(r, sm - e, y, t)) / (2 * e); const tx = r.nz, tz = -r.nx; let nx = r.nx - ds * tx, ny = -dy, nz = r.nz - ds * tz; if (j === 0) ny += 0.6; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      P[k * 3] = r.x + r.nx * o; P[k * 3 + 1] = y; P[k * 3 + 2] = r.z + r.nz * o; Nn[k * 3] = nx; Nn[k * 3 + 1] = ny; Nn[k * 3 + 2] = nz; uv[k * 2] = s; uv[k * 2 + 1] = y; tp[k * 2] = r.y; tp[k * 2 + 1] = baseY; for (let q = 0; q < 4; q++) bn[k * 4 + q] = q < B.length ? B[q] : -999;
    }
  }
  // the wall carries every vertex (stones and roots are set by them), but below ultra not all are drawn: every other row, at low every other column too. The top strip keeps all it shares with the ground.
  const idx: number[] = [], q = engine.quality.name, dj = q === 'low' || q === 'medium' ? 2 : 1, dc = q === 'low' ? 2 : 1, V = (c: number, j: number): number => Math.min(c, cols - 1) * rows + j;
  for (let j = 0; j < rows - 1; ) { const k = j === 0 ? 1 : j + dj; for (let c = 0; c < cols - 1; ) { const w = j === 0 ? 1 : dc, a = V(c, j), b = V(c, k), d = V(c + w, j), e = V(c + w, k); if (j === 1 && w > 1 && c + 1 < cols - 1) { const m = V(c + 1, j); idx.push(a, b, m, m, b, e, m, e, d); } else idx.push(a, b, d, d, b, e); c += w; } j = k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aBand', new THREE.BufferAttribute(bn, 4)); g.setAttribute('aTop', new THREE.BufferAttribute(tp, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, strataMaterial(engine, strata, per, calm)); m.receiveShadow = true; m.name = 'strata'; return m;
}

function strataMaterial(engine: Engine, strata: Stratum[], per: number, calm: number): THREE.MeshStandardMaterial {
  const bank = landBank(engine), N = strata.length; const L: THREE.Vector4[] = [], T: THREE.Vector4[] = [], X: THREE.Vector4[] = []; const glowI = strata.findIndex((s) => s.glow);
  for (const s of strata) { const r = LAYERS[s.tex], tile = r.size * (s.scale ?? 1) * 0.8, n = Math.max(1, Math.round(per / tile)); L.push(new THREE.Vector4(bank.layer(s.tex), n / per, 1 / tile, 0)); const c = new THREE.Color(s.color ?? s.tint ?? '#fff'); T.push(new THREE.Vector4(c.r, c.g, c.b, s.color ? 1 : 0)); X.push(new THREE.Vector4(s.bump ?? 1, s.rough ?? 0, 0, 0)); }
  const turn = (f: number): number => Math.max(1, Math.round(f * per)) / per;
  const patch: Patch = { key: `strata:${N}:${glowI}`, uniforms: { ...bankUniforms(engine), uStL: { value: L }, uStT: { value: T }, uStX: { value: X }, uStF: { value: new THREE.Vector4(turn(0.21), turn(0.055), turn(0.052), turn(0.017)) }, uStCalm: { value: calm }, uStGlow: { value: new THREE.Color(glowI >= 0 ? strata[glowI].glow! : '#000') } },
    vertexPars: 'attribute vec4 aBand; attribute vec2 aTop; varying vec4 vBand; varying vec2 vTopY; varying vec2 vSuv;', vertexPos: 'vBand = aBand; vTopY = aTop; vSuv = uv;',
    fragPars: /* glsl */`${BANK_PARS} varying vec4 vBand; varying vec2 vTopY; varying vec2 vSuv; uniform vec4 uStL[${N}], uStT[${N}], uStX[${N}]; uniform vec3 uStGlow; uniform vec4 uStF; uniform float uStCalm; vec3 stDn; float stR, stAO, stG, stH;`,
    fragColor: /* glsl */`vec2 sdx = dFdx(vSuv), sdy = dFdy(vSuv); vec4 n1 = texture2D(tLandNoise, vSuv*vec2(uStF.x, 0.27)), n2 = texture2D(tLandNoise, vSuv*vec2(uStF.y, 0.09)); float y = vSuv.y + ((n1.g-0.5)*0.22 + (n1.b-0.5)*0.09)*uStCalm; ${glowI >= 0 ? 'float hgt = clamp((vSuv.y-vTopY.y)/max(vTopY.x-vTopY.y, 0.5), 0.0, 1.0); stH = smoothstep(0.40, 0.78, texture2D(tLandNoise, vSuv*vec2(uStF.z, 0.075) + 0.37).r*0.75 + texture2D(tLandNoise, vSuv*vec2(uStF.w, 0.03)).g*0.45 - 0.42*hgt + 0.08);' : ''} float left = 1.0; vec3 c = vec3(0.0), dn = vec3(0.0); float r = 0.0, ao = 0.0, wt = 0.0, mx = 0.0; float W[${N}]; vec4 A[${N}], B[${N}]; stG = 0.0;
      ${strata.map((_, i) => `{ float w = ${i === N - 1 ? 'left' : `left*smoothstep(vBand.${'xyzw'[i]}-0.10, vBand.${'xyzw'[i]}+0.10, y)`}; left -= w; W[${i}] = -1.0; if (w > 0.01){ vec2 k = vec2(uStL[${i}].y, uStL[${i}].z); vec2 q = vSuv*k; lb_fetch(uStL[${i}].x, q, sdx*k, sdy*k, 0.0, A[${i}], B[${i}]); W[${i}] = w*1.6 + A[${i}].a*min(w*6.0, 1.0)*0.8; mx = max(mx, W[${i}]); } }`).join('\n')}
      ${strata.map((_, i) => `if (W[${i}] > 0.0){ float b = max(0.0, W[${i}]-mx+0.22); if (b > 0.0){ b *= b; vec3 a = A[${i}].rgb*A[${i}].rgb; a = uStT[${i}].a > 0.5 ? a*uStT[${i}].rgb/max(lb_mean(uStL[${i}].x), vec3(0.01)) : a*uStT[${i}].rgb; c += a*mix(0.75, 1.15, A[${i}].a)*b; dn += vec3((B[${i}].xy*2.0-1.0)*uStX[${i}].x, 0.0)*b; r += clamp(B[${i}].b+uStX[${i}].y, 0.05, 1.0)*b; ao += B[${i}].a*b; wt += b; ${i === glowI ? `stG = b*(1.0-smoothstep(0.02, 0.10 + 0.16*stH, A[${i}].a))*stH;` : ''} } }`).join('\n')}
      wt = max(wt, 1e-4); c /= wt; stDn = dn/wt; stR = r/wt; stAO = ao/wt; stG /= wt; float d = vTopY.x - vSuv.y; float under = smoothstep(0.10, 0.22, d)*smoothstep(1.1, 0.2, d); c *= 1.0 - 0.35*under; stAO *= (1.0-0.45*under)*mix(0.45, 1.0, smoothstep(0.0, 0.5, vSuv.y-vTopY.y)); c *= 0.80 + 0.42*n2.r; c *= mix(vec3(1.05, 1.0, 0.94), vec3(0.95, 1.0, 1.05), n2.g); diffuseColor.rgb = c;`,
    fragRough: 'roughnessFactor = stR; metalnessFactor = 0.0;',
    fragNormal: 'vec3 sN = normalize(vWNrm); vec3 sT = normalize(vec3(sN.z, 0.0, -sN.x)+1e-5); vec3 sB = cross(sN, sT); if (sB.y < 0.0) sB = -sB; normal = normalize((viewMatrix*vec4(sN + sT*stDn.x + sB*stDn.y, 0.0)).xyz);',
    fragEmissive: glowI >= 0 ? 'totalEmissiveRadiance += uStGlow*mix(vec3(0.75, 0.30, 0.25), vec3(1.0, 1.35, 1.5), stH)*stG*(1.7+0.45*sin(uTime*0.8+vSuv.x*uStF.z*12.566));' : '',
    fragLight: 'reflectedLight.indirectDiffuse *= stAO; reflectedLight.indirectSpecular *= stAO; reflectedLight.directDiffuse *= mix(1.0, stAO, 0.4); reflectedLight.directSpecular *= stAO;',
  };
  const m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 1 }), patch); m.name = 'land-strata'; return m;
}
void clamp; void rimAt;
