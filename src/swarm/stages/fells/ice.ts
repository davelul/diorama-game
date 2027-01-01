/** The tongue of the glacier in the north-east corner: broken blocks of blue ice, snow on every ledge, and a cave with a light in it that nobody has lit: the mouth of the one who lies under it (giant.ts), for whose head there is room in the wall. One mesh, one draw call. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { outlineSdf } from '@/kit/terrain';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { BOUNDS, GLACIER, ground, onGlacier } from './land';
import { SKY_GLSL, uFells } from './snow';

const ink = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const LEN = Math.hypot(GLACIER.b[0] - GLACIER.a[0], GLACIER.b[1] - GLACIER.a[1]);
const cell = (x: number, y: number): number => { const n = Math.sin(Math.floor(x) * 127.1 + Math.floor(y) * 311.7) * 43758.5453; return n - Math.floor(n); };
/** height of the wall at s: blocks of different height, lower toward both ends, a brow over the cave */
const wallH = (s: number): number => { const e = smooth(-1, 9, s) * smooth(LEN + 1, LEN - 8, s), b = s / 3.1 + 0.4 * noise2(s * 0.3, 4); return lerp(1.0, 4.9 + 1.7 * (cell(b, 3) - 0.35) + 0.9 * noise2(s * 0.12, 9) + 1.1 * smooth(7, 2, Math.abs(s - GLACIER.cave)), e); };
/** behind the wall the ice goes up in broken steps, a crevasse at the foot of each: [height above the brow, height of the step one stands under] */
const STEPS: [number, number, number][] = [[3.0, 1.5, 3.6], [6.6, 1.35, 4.6], [10.8, 0.9, 5.4]];
const steps = (s: number, back: number): [number, number] => { let y = 0, top = 0; STEPS.forEach(([p, rise, w], i) => { const c = cell(s / w + i * 0.37, i + 5), q = p + (c - 0.5) * 2.0 + 0.5 * noise2(s * 0.5, i * 7), r = rise * (0.65 + 0.7 * cell(s / w + i * 0.37, i + 11)); if (back > q - 0.62) { top += r; y += back > q ? r : -1.25; } }); return [y, top]; };
/** how far the ice stands out over the edge of the island (or stops short of it), in blocks of three to six units; `t` = way along the edge, north side first */
const along = (x: number, z: number): number => (z + 56 < 56 - x ? x : 56 + z + 56);
const brink = (t: number, s: number): number => { const b = t / 4.6 + 0.55 * noise2(t * 0.23, 3.1); return lerp(-3.1, 3.3, cell(b, 21)) * smooth(0, 5, Math.min(s, LEN - s)); };
/** back from the wall to where the ice breaks off */
const breaksAt = (s: number): number => { const out = (d: number): boolean => { const [x, z] = onGlacier(s, -d); return outlineSdf(BOUNDS, x, z) > brink(along(x, z), s) - 0.02; }; let d = 0; while (d < 44 && !out(d + 0.5)) d += 0.5; let lo = d, hi = d + 0.5; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (out(m)) hi = m; else lo = m; } return lo; };
export function buildGlacier(low: boolean): THREE.Mesh {
  const step = low ? 0.55 : 0.36, NS = Math.ceil((LEN + 4) / step), NW = low ? 11 : 17, NT = low ? 22 : 34, NB = 7, P: number[] = [], A: number[] = [], I: number[] = [], R = NW + NT + 1 + NB, hang: [number, number, number, number][] = [];
  for (let i = 0; i <= NS; i++) {
    const s = -2 + ((LEN + 4) * i) / NS, H = wallH(s), a = (s - GLACIER.cave) / GLACIER.wide, room = smooth(8.6, 6.9, Math.abs(s - GLACIER.cave)) * 4.9, D = breaksAt(s);
    const y0 = (() => { const [x, z] = onGlacier(s, 0.3); return ground(x, z); })(), [ex, ez] = onGlacier(s, -D), t0 = along(ex, ez), off = brink(t0, s), B = t0 / 4.6 + 0.55 * noise2(t0 * 0.23, 3.1), c1 = cell(B, 31), c2 = cell(B, 37), tone = 0.45 + 0.55 * cell(B, 43), sunk = 3.4 * cell(B, 61) ** 2 * smooth(3, 8, Math.min(s, LEN - s)), lid = [0, 0];
    for (let k = 0; k < R; k++) {
      let d: number, y: number, deep = 0, top = 0, cut = 0; if (k <= NW) {
        const t = k / NW; y = y0 - 0.35 + (H + 0.35) * t; const blk = cell(s / 2.3 + 0.5 * Math.floor(y / 1.7), y / 1.7), up = y - y0;
        d = 0.9 * (1 - t) ** 2 - 0.55 * t * t + 0.75 * (blk - 0.5) * smooth(0, 0.25, t) + 0.5 * (noise2(s * 0.8, y * 0.9) - 0.5);
        const arch = Math.hypot(a, Math.max(0, up) / 3.75) + 0.10 * (noise2(s * 0.9, y * 0.8) - 0.5); deep = smooth(1.02, 0.62, arch); d = lerp(d, -GLACIER.deep * (0.45 + 0.55 * deep), smooth(1.04, 0.93, arch)); if (up < 0.1 && deep > 0) y = Math.max(y, y0 - 0.02); d -= room * smooth(1.0, 1.12, arch) * smooth(-0.2, 0.6, up); if (up > 4.4) y -= (up - 4.4) * 0.5 * (room / 4.9);
      } else if (k <= NW + NT) { const j = k - NW, nf = NT - 4, back = Math.min(D, j <= nf ? (12.6 * j) / nf : 12.6 + ((D - 12.6) * (j - nf)) / 4), fade = smooth(0, 5, Math.min(s, LEN - s)); d = Math.min(-0.55 - room, -0.55 - back * (1 - 0.55 / Math.max(D, 0.6))); const [x, z] = onGlacier(s, d), [u, v] = steps(s, back); y = y0 + H + u * fade + 0.5 * smooth(0, 3, back) + 0.5 * noise2(x * 0.16, z * 0.16) * smooth(0, 2, back) - 1.6 * smooth(6, 0, Math.min(s, LEN - s)); top = v * fade + 0.5; if (back > D - 1.2 - 2.2 * c1) { y -= sunk; } if (k === NW + NT) { lid[0] = y; lid[1] = -d; } }
      else { // the broken edge: a lip of snow, then down in two ledges; where a block stands out over the edge it is hollow underneath instead
        const j = k - NW - NT - 1, T = lid[0], far = lid[1], over = smooth(0.6, 1.4, off), base = -1.9, h = Math.max(0.4, T - base), U = [[0.16, T - 0.10], [0.05, T - 0.55], [-0.20 - 0.35 * c1, lerp(T, base, 0.34 + 0.16 * c1)], [0.75 + 1.1 * c2, lerp(T, base, 0.37 + 0.16 * c1)], [0.60 + 1.1 * c2, lerp(T, base, 0.66 + 0.14 * c2)], [1.15 + 1.1 * c2 + 0.5 * c1, lerp(T, base, 0.69 + 0.14 * c2)], [0.9 + c2, base]][j], V = [[0.22, T - 0.10], [0.12, T - 0.60], [-0.12, lerp(T, base, 0.30)], [-0.10 - 0.3 * c1, lerp(T, base, 0.52)], [-0.45 - 0.45 * off, lerp(T, base, 0.66 + 0.06 * c2)], [-0.7 - off, lerp(T, base, 0.80)], [-1.1 - off, base]][j];
        d = -far - lerp(U[0], V[0], over); y = lerp(U[1], V[1], over); cut = tone; top = 0; if (s > 1 && s < LEN - 1 && h > 2.5) { if (j === 4 && over > 0.5) hang.push([s, d + 0.25, y + 0.15, h]); else if (j === 1 && i % 3 === 0) hang.push([s, d - 0.04, y + 0.12, h * 0.55]); } }
      const [x, z] = onGlacier(s, d); P.push(x, y, z); A.push(cut ? lid[0] + 0.3 : y0 + H + 0.2 + top, deep, cut);
      if (i < NS && k < R - 1) { const p = i * R + k; I.push(p, p + R, p + 1, p + 1, p + R, p + R + 1); }
    }
  }
  // icicles under every brow
  hang.forEach(([s, d, y, h], i) => { const c = cell(i * 1.7, 51); if (c < 0.3 || (low && i % 2)) return; const l = h * (0.10 + 0.42 * c * c), r = 0.07 + 0.045 * l, q = P.length / 3, [x, z] = onGlacier(s, d + 0.3 * (cell(i, 53) - 0.5)); for (let k = 0; k < 5; k++) { const a = k * 1.2566; P.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r); A.push(y + 0.9, 0, 0.98); } P.push(x, y - l, z); A.push(y + 0.9, 0, 0.98); for (let k = 0; k < 5; k++) I.push(q + k, q + 5, q + ((k + 1) % 5)); });
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setAttribute('aI', new THREE.Float32BufferAttribute(A, 3)); g0.setIndex(I); const g = g0.toNonIndexed(); g.computeVertexNormals(); g0.dispose();
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide }), { key: 'fells-glacier', uniforms: { ...uFells, tNoise2: U.tNoise }, vertexPars: 'attribute vec3 aI; varying vec3 vI;', vertexPos: 'vI = aI;',
    fragPars: /* glsl */`${SKY_GLSL} uniform sampler2D tIce; varying vec3 vI; vec3 fAlb; float fIn;
      const vec3 GW = ${ink('#e4f5fa')}, GA = ${ink('#b2e4ee')}, GB = ${ink('#7fcbe4')}, GC = ${ink('#4fa6d6')}, GD = ${ink('#2f7cbe')}, SN = ${ink('#dfe9fa')}, SB = ${ink('#b9c9f2')};`,
    fragColor: /* glsl */`vec3 n = normalize(vWNrm), p = vWPos; float s = dot(p.xz, vec2(.768, .640)), dep = vI.x - p.y, a = texture2D(tNoise2, vec2(s*.03, p.y*.05)).r, b = texture2D(tNoise2, vec2(s*.09, p.y*.03 + .4)).r, fw = length(fwidth(p))*.7 + 1e-4;
      // where it has broken off over the edge it is one clean face a block, each a little lighter or darker than the next
      float K = step(.02, vI.z), t = mix(dep*.135 + (a - .5)*.55 + (n.x*.5 + .2)*.18, dep*.060 + (a - .5)*.10 + (.80 - vI.z)*.75 - .10*step(.2, n.y), K); vec3 c = mix(GA, GB, celStep(.18, t, .012)); c = mix(c, GC, celStep(.42, t, .012)); c = mix(c, GD, celStep(.72, t, .012)); vec4 k = texture2D(tIce, vec2(s*.034, p.y*.055 + .1)); c = mix(c, GW, smoothstep(.10 + fw, .04, k.r*3.27)*mix(.7, .22, K));
      { float l = fract(p.y*.62 + (a - .5)*1.6 + s*.05), w = max(fwidth(p.y*.62), .01); c = mix(c, GW, (celStep(.80, l, w) - celStep(.92, l, w))*.35*(1. - K)); }
      float up = celStep(.52 + (b - .5)*.2, n.y, .02); c = mix(c, mix(SB, SN, celStep(.80, n.y, .02)), up); fIn = vI.y*(1. - up*.4); c = mix(c, vec3(.36, .86, .92), fIn*.5);
      c *= mix(vec3(1.), mix(vec3(.25, .42, .68), vec3(.19, .26, .45), up), uNight); fAlb = c; diffuseColor.rgb = c;`,
    fragEmissive: 'totalEmissiveRadiance += mix(vec3(.02, .22, .30), vec3(.16, .95, .92), celStep(.55, fIn, .04))*smoothstep(.02, .5, fIn)*mix(.30, .95, uNight)*(.92 + .08*sin(uTime*.7));',
    fragLight: 'reflectedLight.indirectDiffuse += aurOnSnow(vWPos, normalize(vWNrm))*fAlb*.8 + fAlb*vec3(.01, .07, .09);' });
  mat.shadowSide = THREE.FrontSide /* the depth shader everything else uses */; mat.name = 'fells-glacier'; mat.userData.ink = 0.35; mat.userData.noWet = true; const m = new THREE.Mesh(g, mat); m.name = 'glacier'; m.castShadow = m.receiveShadow = true; return m;
}
/** how high the ice stands here, from the mesh itself */
export function iceTop(m: THREE.Mesh, x: number, z: number): number { const p = m.geometry.attributes.position; let y = -99; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 1.1) y = Math.max(y, p.getY(i)); return y; }
/** middle of the cave's mouth, a little inside */
export const caveAt = (d = -1.6, y = 1.3): [number, number, number] => { const [x, z] = onGlacier(GLACIER.cave, d), [gx, gz] = onGlacier(GLACIER.cave, 1); return [x, ground(gx, gz) + y, z]; };
export { clamp01 };
