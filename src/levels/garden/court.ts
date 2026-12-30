/** The moon court: raked gravel, every furrow one clean brush line. Somebody walked over it this morning. Somebody small. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { box, stone, type Batch } from '@/kit';
import { COURT, COURT_ROCKS, KOGETSU, ground, plots } from './land';

/** paw prints: from the ferns, between the rocks, home to the veranda */
const PAWS = { a: [10.35, 8.15], b: [14.6, -0.95] } as const;
export function rakedGravel(): THREE.Mesh {
  const R0 = COURT.r, rings = 2, seg = 96, P: number[] = [0, 0, 0], N: number[] = [0, 1, 0], I: number[] = []; for (let r = 1; r <= rings; r++) for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2, q = (r / rings) * R0; P.push(Math.sin(a) * q, 0, Math.cos(a) * q); N.push(0, 1, 0); }
  const id = (r: number, s: number): number => (r ? 1 + (r - 1) * seg + (s % seg) : 0); for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { if (r) I.push(id(r, s), id(r + 1, s), id(r + 1, s + 1), id(r, s), id(r + 1, s + 1), id(r, s + 1)); else I.push(0, id(1, s), id(1, s + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const st: THREE.Vector4[] = [...COURT_ROCKS.map(([x, z, r]) => new THREE.Vector4(x, z, r * 0.92, 0)), new THREE.Vector4(KOGETSU.x, KOGETSU.z, KOGETSU.r, 0)]; for (const p of plots) if (p.kind === 'std' && Math.hypot(p.x - COURT.x, p.z - COURT.z) < R0) st.push(new THREE.Vector4(p.x, p.z, 1.5, 1));
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'raked', color: '#ffffff', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), {
    key: 'raked2' + st.length, uniforms: { uSt: { value: st }, uCo: { value: new THREE.Vector4(COURT.x, COURT.z, R0, 0.46) }, uPaw: { value: new THREE.Vector4(PAWS.a[0], PAWS.a[1], PAWS.b[0], PAWS.b[1]) }, tNz: U.tNoise },
    fragPars: /* glsl */`uniform vec4 uSt[${st.length}]; uniform vec4 uCo, uPaw; uniform sampler2D tNz;
      /** 0 in a furrow, 1 on the ridge between two */
      float rake(vec2 p){
        float L = uCo.w, best = 1e4; vec2 pw = p + (texture(tNz, p*0.045).rg - 0.5)*0.16;
        for (int i = 0; i < ${st.length}; i++){ float q = length(pw - uSt[i].xy) - uSt[i].z; best = min(best, q); if (uSt[i].w > 0.5 && length(p - uSt[i].xy) < uSt[i].z) discard; }
        float e = uCo.z - length(p - uCo.xy), ph = best; if (best > L*3.0) ph = dot(pw, vec2(0.309, 0.951)); if (e < L*2.0) ph = e;
        float px = fwidth(ph)/L, t = abs(fract(ph/L) - 0.5)*2.0, w = max(px*1.5, 0.05); float k = mix(1.0 - smoothstep(0.70 - w, 0.70 + w, t), 0.72, smoothstep(0.30, 0.65, px));
        vec2 a = uPaw.xy, b = uPaw.zw, u = normalize(b - a), v = vec2(-u.y, u.x); float s0 = dot(p - a, u), o0 = dot(p - a, v) - 0.35*sin(s0*0.55);
        if (s0 > -0.1 && s0 < length(b - a)) { float n = floor(s0/0.42); vec2 q = vec2(s0 - (n + 0.5)*0.42, o0 - (mod(n, 2.0) < 0.5 ? 0.12 : -0.12)); float d = length(q*vec2(1.1, 0.95) + vec2(0.026, 0.0)) - 0.066; for (int i = 0; i < 4; i++){ float an = (float(i) - 1.5)*0.52; d = min(d, length(q - vec2(cos(an), sin(an))*0.118) - 0.029); } float f = max(fwidth(p.x) + fwidth(p.y), 0.004); k = mix(k, 1.0, smoothstep(0.075 + f, 0.075 - f, d)); k = mix(k, 0.0, smoothstep(f, -f, d)); }
        return k; }`,
    fragColor: `diffuseColor.rgb = mix(vec3(0.53, 0.54, 0.70), vec3(0.74, 0.71, 0.68), rake(vWPos.xz));`,
  });
  const m = new THREE.Mesh(g, mat); m.position.set(COURT.x, COURT.y + 0.022, COURT.z); m.receiveShadow = true; m.name = 'raked'; return m;
}
/** the kerb: long curved granite, and a gutter of dark river pebbles outside it */
export function kerb(b: Batch): void {
  const R = b.rng, n = 24, r = COURT.r + 0.13; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, L = (2 * Math.PI * r) / n - 0.025; b.add(box(L, 0.3, 0.2, { bevel: 0.028, wobble: 0.01, rng: R }).warp((p) => { const q = p[0] / r, d = r - p[2] * -1; p[0] = Math.sin(q) * d; p[2] = Math.cos(q) * d - r; }), 'granite', { at: [COURT.x + Math.sin(a) * r, COURT.y - 0.055, COURT.z + Math.cos(a) * r], rot: a, color: R.next() < 0.3 ? '#9f9da2' : '#b8b5b9', top: 'moss', topAmount: 0.18 }); }
  const spots = Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * Math.PI * 2 + R.range(-0.012, 0.012), d = COURT.r + R.range(0.36, 0.56), s = R.range(1.5, 2.3); const px = COURT.x + Math.sin(a) * d, pz = COURT.z + Math.cos(a) * d; return { at: [px, COURT.y, pz] as [number, number, number], rot: [R.range(-0.2, 0.2), R.next() * 6, R.range(-0.2, 0.2)] as [number, number, number], scale: [s, s * 0.8, s * R.range(0.7, 1)] as [number, number, number] }; }).filter((p) => ground(p.at[0], p.at[2]) < COURT.y + 0.04); /* where the lawn has climbed over the gutter only shards of them would show */
  for (const [k, c] of (['#6f7c98', '#8590aa', '#5c6888'] as const).entries()) b.instanced(spots.filter((_, i) => i % 3 === k), (q) => q.add(stone(0.17, 0.12, 0.15, { rng: new Rng('peb' + k), round: 1, detail: 1 }), 'stone', { color: c }), { castShadow: false, ao: 0 });
}
