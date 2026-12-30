/**
 * The floor under all the other floors: boards as wide as roads, nails like manhole covers, the carpet, a rag rug, and what the round window throws on it.
 * Everything is drawn by the shader of one ground, so whatever stands on it gets its dark foot.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, type Patch } from '@/render/patch';
import { U } from '@/render/shared';
import { buildTerrain, type Terrain } from '@/kit/terrain';
import { smooth } from '@/core/math';
import { CARPET, HALF, RUG, floor, on } from './land';
import { WINDOW, patch } from './light';
import { carpet } from './carpet';

export const BOARD = 7.587;
/** beams of the floor below: rows of nails */ export const JOIST = 17.5;
export interface Floor { terrain: Terrain; update(day: number): void; moon: { at: THREE.Vector4; tint: THREE.Vector3 }; dispose(): void }
/** the light of the window: `at` = middle x, z and half sizes; one function for floor, wall and dust */
const LIGHT_GLSL = /* glsl */`uniform vec4 uMoonAt; uniform vec3 uMoonTint;
  float paneLight(vec2 p, float e){ vec2 q = (p - uMoonAt.xy)/uMoonAt.zw; float r = length(q), k = smoothstep(1.0 + e, 1.0 - e, r); if (k < 0.001) return 0.0; k *= smoothstep(0.050 - e, 0.050 + e, abs(q.x))*smoothstep(0.050 - e, 0.050 + e, abs(q.y)); k *= 1.0 - smoothstep(0.045 + e, 0.045 - e, abs(r - 0.52))*0.95; return k; }`;
/** boards, in units: colour multiplier. Also used for the dark floor beyond the edge */
const BOARD_GLSL = /* glsl */`
  // at night the light keeps to the middle of the room: two steps down on the way out, their edge as uneven as lamplight on wood
  uniform float uDark; vec3 outer(vec2 p, sampler2D tn){ float k = smoothstep(0.55, 0.95, uDark); if (k < 0.01) return vec3(1.0); vec2 a = abs(p - vec2(0.0, -9.0)); float L = mix(max(a.x, a.y), length(a), 0.6) + (textureLod(tn, p*0.012 + 0.31, 0.0).r - 0.5)*13.0 + (textureLod(tn, p*0.06, 0.0).g - 0.5)*2.0; return mix(vec3(1.0), vec3(0.83, 0.84, 0.92), k*smoothstep(35.6, 36.4, L))*mix(vec3(1.0), vec3(0.78, 0.79, 0.89), k*smoothstep(49.6, 50.4, L)); }

  float bHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
  vec3 boards(vec2 p, float foot, sampler2D nt){
    float bx = p.x/${BOARD.toFixed(3)} + 0.5, id = floor(bx), f = (fract(bx) - 0.5)*${BOARD.toFixed(3)}, h = bHash(vec2(id, 3.0)), L = ${(JOIST * 3).toFixed(1)}, bz = p.y/L + floor(h*3.0)/3.0 + 0.09, sg = floor(bz), fz = (fract(bz) - 0.5)*L, h2 = bHash(vec2(id, sg)); float aa = foot*0.9;
    vec3 c = mix(vec3(0.90, 0.87, 0.86), vec3(1.10, 1.08, 1.02), h2); c = mix(c, c*vec3(1.05, 0.97, 0.90), step(0.62, bHash(vec2(sg, id + 7.0))));
    // one or two knots to a board; the grain has to go round them
    vec2 q = vec2(f, p.y); float bend = 0.0, eye = 0.0; for (int k = 0; k < 2; k++) { float s = bHash(vec2(id + float(k)*17.0, sg + 5.0)); vec2 o = vec2((s - 0.5)*3.6, (fract(s*7.3 + float(k)*0.5) - 0.5)*L*0.86 + (sg + 0.5 - floor(h*3.0)/3.0 - 0.09)*L); vec2 d = (q - o)*vec2(1.0, 0.42); float r = length(d); bend += 1.5*exp(-r*r*0.9)*sign(d.x + 0.001); eye = max(eye, smoothstep(0.42 + aa, 0.42 - aa, r)); eye = max(eye, 0.45*smoothstep(0.10 + aa, 0.10, abs(r - 0.68))); }
    float n = textureLod(nt, vec2((f + bend)*0.045 + h2*3.0, p.y*0.0042 + h*5.0), 0.0).r, g = n*13.0 + (f + bend)*0.42, w = fwidth(g)*0.9, gf = abs(fract(g) - 0.5); float ln = smoothstep(0.10 + w, 0.10 - w, gf)*smoothstep(0.55, 0.22, w); float wide = smoothstep(0.50 - 0.05, 0.50 + 0.05, textureLod(nt, vec2(f*0.03 + h2*7.0, p.y*0.0035), 0.0).g);
    c *= mix(vec3(1.0), vec3(0.955, 0.94, 0.93), wide); c *= mix(vec3(1.0), vec3(0.87, 0.81, 0.79), ln*(0.35 + 0.65*bHash(vec2(floor(g), id)))); c *= mix(vec3(1.0), vec3(0.62, 0.50, 0.47), eye);
    // gaps, with a light lip on the side the window looks at
    float dg = ${(BOARD / 2).toFixed(2)} - abs(f), dz = L*0.5 - abs(fz), gap = max(smoothstep(0.12 + aa, 0.12 - aa, dg), smoothstep(0.09 + aa, 0.09 - aa, dz)); float lip = max(smoothstep(0.13 + aa, 0.13 - aa, abs(dg - 0.30))*step(0.0, f), 0.0); c *= mix(vec3(1.0), vec3(1.16, 1.14, 1.10), lip*0.8); c *= mix(vec3(1.0), vec3(0.27, 0.23, 0.30), gap);
    // two nails over every beam
    float jz = p.y/${JOIST.toFixed(1)} + 0.09; float dj = (fract(jz) - 0.5)*${JOIST.toFixed(1)}; vec2 nq = vec2(abs(f) - 2.35, dj + 0.25*(bHash(vec2(id, floor(jz))) - 0.5)); float nr = length(nq); c *= mix(vec3(1.0), vec3(0.80, 0.76, 0.76), smoothstep(0.42 + aa, 0.42 - aa, nr)); c = mix(c, vec3(0.42, 0.42, 0.52), smoothstep(0.24 + aa, 0.24 - aa, nr)); c = mix(c, vec3(0.95, 0.92, 0.95), smoothstep(0.24 + aa, 0.24 - aa, nr)*smoothstep(0.06, 0.10, dot(nq, vec2(-0.4, -0.9)))*0.7);
    return c; }`;

export function layFloor(engine: Engine, def: LevelDef): Floor {
  const T = buildTerrain(engine, def, { ground: floor, ledge: null, step: 0.25, road: null, plot: null, macro: { a: '#fff4e0', b: '#f0dcd8', amount: 0.35 }, layers: [
    { tex: 'felt', color: '#b69c84' }, { tex: 'felt', color: '#ffffff', mask: (x, z) => smooth(0.12, -0.02, on(CARPET, x, z).d) }, { tex: 'felt', color: '#f4e6cc', mask: (x, z) => smooth(0.1, -0.05, Math.hypot(x - RUG.x, z - RUG.z) - RUG.r) },
  ] });
  const map = carpet(), at = new THREE.Vector4(0, -34, 8, 6), tint = new THREE.Vector3(), mat = T.mesh.material as THREE.MeshStandardMaterial;
  const lay: Patch = { key: 'attic-floor4', uniforms: { uDark: U.uNight, tCarpet: { value: map }, uMoonAt: { value: at }, uMoonTint: { value: tint }, uRugPos: { value: new THREE.Vector4(CARPET.x, CARPET.z, Math.cos(CARPET.rot), Math.sin(CARPET.rot)) }, uRugHalf: { value: new THREE.Vector2(CARPET.hx, CARPET.hz) } },
    fragPars: /* glsl */`uniform sampler2D tCarpet; uniform vec4 uRugPos; uniform vec2 uRugHalf; float aPane; ${LIGHT_GLSL} ${BOARD_GLSL}`,
    fragColor: /* glsl */`
      float foot = max(length(dFdx(vWPos)), length(dFdy(vWPos))), aa = foot*0.8; vec2 rd = vWPos.xz - uRugPos.xy, ru = vec2(rd.x*uRugPos.z - rd.y*uRugPos.w, rd.x*uRugPos.w + rd.y*uRugPos.z), ra = abs(ru) - uRugHalf; float dR = max(ra.x, ra.y); aPane = paneLight(vWPos.xz, 0.012 + foot*0.12);
      vec2 kq = vWPos.xz - vec2(${RUG.x.toFixed(2)}, ${RUG.z.toFixed(2)}); float kr = length(kq), kd = kr - ${RUG.r.toFixed(2)};
      if (dR < 0.0) { vec3 c = texture2D(tCarpet, vec2(abs(ru.x)/uRugHalf.x, 1.0 - abs(ru.y)/uRugHalf.y)).rgb; float bind = smoothstep(-0.16 - aa, -0.16 + aa, dR); c = mix(c, vec3(0.30, 0.10, 0.16), bind*0.7); diffuseColor.rgb *= c; }
      else if (kd < 0.0) { // a rag rug, plaited round and round out of everybody's old shirts
        float ph = atan(kq.x, kq.y)/6.2831853, tr = kr/0.62 + ph, n = floor(tr), f = fract(tr) - 0.5, on = n - ph, id = mod(floor(on*0.83 + 0.32*sin(on*1.7) + 40.0), 6.0); /* on: how far along the plait. A shirt lasts a little more than one round, so the joints wander */
          vec3 pal = n < 1.0 ? vec3(0.42, 0.22, 0.46) : id < 1.0 ? vec3(0.66, 0.42, 0.62) : id < 2.0 ? vec3(0.96, 0.88, 0.72) : id < 3.0 ? vec3(0.30, 0.46, 0.66) : id < 4.0 ? vec3(0.90, 0.76, 0.48) : id < 5.0 ? vec3(0.94, 0.86, 0.74) : vec3(0.42, 0.60, 0.56);
        float st = fract((tr*tr*0.5)*1.9*0.62*3.1 + f*0.9), sw = fwidth(f)*1.2; pal *= mix(1.0, 0.86, smoothstep(0.42 - sw*2.0, 0.5, abs(st - 0.5))*smoothstep(0.25, 0.10, foot)); pal *= mix(1.0, 0.66, smoothstep(0.40 - sw, 0.46 + sw, abs(f))); diffuseColor.rgb *= pal; }
      else {
        diffuseColor.rgb *= boards(vWPos.xz, foot, tLandNoise);
        // the carpet's fringe, and the dark line where it lies on the wood
        float ends = ra.x, fr = step(0.0, ends)*step(ra.y, 0.0); if (fr > 0.5 && ends < 1.7) { float n = textureLod(tLandNoise, ru*vec2(0.03, 0.05), 0.0).r, s = (ru.y + (n - 0.5)*1.6*ends)/0.46, id = floor(s), f = abs(fract(s) - 0.5), l = 1.15 + 0.4*bHash(vec2(id, sign(ru.x))), w = fwidth(s); float k = smoothstep(0.30 + w, 0.30 - w, f - 0.05*sin(ends*5.0))*smoothstep(l + aa, l - aa, ends); diffuseColor.rgb = mix(diffuseColor.rgb*mix(0.72, 1.0, smoothstep(0.0, 1.7, ends)), vec3(0.88, 0.76, 0.55), k); }
        else diffuseColor.rgb *= mix(0.58, 1.0, smoothstep(0.30 - aa, 0.30 + aa, dR)); diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.22 - aa, 0.22 + aa, kd));
      }
      diffuseColor.rgb *= outer(vWPos.xz, tLandNoise);`,
    fragLight: /* glsl */`if (aPane > 0.002) { vec3 pc = diffuseColor.rgb; reflectedLight.directDiffuse += uMoonTint*mix(pc, vec3(dot(pc, vec3(0.3, 0.5, 0.2))), 0.65)*aPane; }` };
  patchMaterial(mat, ...(mat.userData.patches as Patch[]), lay);
  return { terrain: T, moon: { at, tint }, update(day) { const p = patch(day), run = Math.abs(p.z - WINDOW.z), k = (run / WINDOW.y) * WINDOW.r; at.set(p.x, p.z, WINDOW.r, k); tint.set(p.r, p.g, p.b).multiplyScalar(p.k); }, dispose() { map.dispose(); T.dispose(); } };
}
/** Where the boards end nobody has finished the floor: beams, and a soft dark full of wood shavings. This is the last hand's breadth of the boards, sawn off by eye. */
export function beyond(): { mesh: THREE.Mesh; dispose(): void } {
  const P: number[] = [], N: number[] = [], E: number[] = [], I: number[] = [], q = HALF - 0.02, X = BOARD * 7.5, y = -0.012, D = -1.0; const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], e: number): void => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) { N.push(...n); E.push(e); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const top = (x0: number, z0: number, x1: number, z1: number): void => quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], 0); top(-X, -60.2, X, -q); top(-X, -q, -q, q); top(q, -q, X, q); let last = q; const END = 15;
  for (let k = 0; k < END; k++) { const x0 = -X + k * BOARD, x1 = x0 + BOARD, r = Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1, z = 58.4 + 3.1 * r * r; top(x0, q, x1, z); quad([x0 + 0.06, y, z], [x0 + 0.06, D, z], [x1 - 0.06, D, z], [x1 - 0.06, y, z], [0, 0, 1], 1); if (k) { const a = Math.min(last, z), b = Math.max(last, z), s = last > z ? 1 : -1; if (s > 0) quad([x0 - 0.06, y, b], [x0 - 0.06, D, b], [x0 - 0.06, D, a], [x0 - 0.06, y, a], [1, 0, 0], 1); else quad([x0 + 0.06, y, a], [x0 + 0.06, D, a], [x0 + 0.06, D, b], [x0 + 0.06, y, b], [-1, 0, 0], 1); } last = z; }
  quad([X, y, 58.4], [X, D, 58.4], [X, D, -60.2], [X, y, -60.2], [1, 0, 0], 1); quad([-X, y, -60.2], [-X, D, -60.2], [-X, D, 58.4], [-X, y, 58.4], [-1, 0, 0], 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aEnd', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); const m = new THREE.MeshStandardMaterial({ color: '#b69c84', roughness: 0.9, side: THREE.DoubleSide });
  patchMaterial(m, { key: 'attic-beyond3', vertexPars: 'attribute float aEnd; varying float vEnd;', vertexPos: 'vEnd = aEnd;', uniforms: { tNoise: U.tNoise, uDark: U.uNight }, fragPars: /* glsl */`uniform sampler2D tNoise; varying float vEnd; ${BOARD_GLSL}`, fragColor: /* glsl */`{ float foot = max(length(dFdx(vWPos)), length(dFdy(vWPos))); if (vEnd < 0.5) diffuseColor.rgb *= boards(vWPos.xz, foot, tNoise)*outer(vWPos.xz, tNoise); else { float r = length(vec2(fract((vWPos.x + vWPos.z*0.2)/${BOARD.toFixed(3)} + 0.5) - 0.5, (vWPos.y + 1.6)*0.13))*26.0, w = fwidth(r); diffuseColor.rgb *= mix(vec3(0.92, 0.84, 0.78), vec3(1.12, 1.04, 0.94), smoothstep(0.5 - w, 0.5 + w, abs(fract(r) - 0.5)*2.0))*mix(0.55, 1.0, smoothstep(-1.0, -0.2, vWPos.y)); } }` });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'floor beyond'; mesh.userData = { noFit: true, noContact: true }; return { mesh, dispose() { g.dispose(); m.dispose(); } };
}
