/** The moon court: raked gravel, drawn analytically so that every furrow catches the light from the right side. Somebody walked over it this morning. Somebody small. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { box, stone, type Batch } from '@/kit';
import { COURT, COURT_ROCKS, KOGETSU, plots } from './land';

/** paw prints: from the ferns, between the rocks, home to the veranda */
const PAWS = { a: [10.35, 8.15], b: [14.6, -0.95] } as const;
export function rakedGravel(): THREE.Mesh {
  const R0 = COURT.r, rings = 24, seg = 96, P: number[] = [0, 0, 0], N: number[] = [0, 1, 0], I: number[] = []; for (let r = 1; r <= rings; r++) for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2, q = (r / rings) * R0; P.push(Math.sin(a) * q, 0, Math.cos(a) * q); N.push(0, 1, 0); }
  const id = (r: number, s: number): number => (r ? 1 + (r - 1) * seg + (s % seg) : 0); for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { if (r) I.push(id(r, s), id(r + 1, s), id(r + 1, s + 1), id(r, s), id(r + 1, s + 1), id(r, s + 1)); else I.push(0, id(1, s), id(1, s + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const st: THREE.Vector4[] = [...COURT_ROCKS.map(([x, z, r]) => new THREE.Vector4(x, z, r * 0.92, 0)), new THREE.Vector4(KOGETSU.x, KOGETSU.z, KOGETSU.r, 0)]; for (const p of plots) if (p.kind === 'std' && Math.hypot(p.x - COURT.x, p.z - COURT.z) < R0) st.push(new THREE.Vector4(p.x, p.z, 1.5, 1));
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'raked', color: '#ffffff', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), {
    key: 'raked' + st.length, uniforms: { uSt: { value: st }, uCo: { value: new THREE.Vector4(COURT.x, COURT.z, R0, 0.31) }, uPaw: { value: new THREE.Vector4(PAWS.a[0], PAWS.a[1], PAWS.b[0], PAWS.b[1]) }, tNz: U.tNoise },
    fragPars: /* glsl */`uniform vec4 uSt[${st.length}]; uniform vec4 uCo, uPaw; uniform sampler2D tNz; vec2 rkG; float rkO, rkK, rkGr;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      void rake(vec2 p){
        float L = uCo.w, best = 1e4; vec2 g = vec2(0.0); vec2 w = (texture(tNz, p*0.045).rg - 0.5); vec2 pw = p + w*0.16;
        for (int i = 0; i < ${st.length}; i++){ vec2 d = pw - uSt[i].xy; float l = length(d), q = l - uSt[i].z; if (q < best) { best = q; g = d/max(l, 1e-3); } if (uSt[i].w > 0.5 && length(p - uSt[i].xy) < uSt[i].z) discard; }
        vec2 c = p - uCo.xy; float rc = length(c), e = uCo.z - rc; float ph = best; const vec2 dir = vec2(0.309, 0.951);
        if (best > L*4.0) { ph = dot(pw, dir); g = dir; } if (e < L*2.0) { ph = e; g = -c/rc; }
        float t = fract(ph/L), px = fwidth(ph)/L; float fade = 1.0 - smoothstep(0.22, 0.6, px); float s = cos(3.14159*t); float sl = sign(s)*pow(abs(s), 1.5)*0.62*fade;
        rkO = mix(0.86, mix(0.62, 1.04, smoothstep(0.0, 0.42, min(t, 1.0 - t))), fade); rkK = fade; rkG = g*sl;
        // paw prints
        vec2 a = uPaw.xy, b = uPaw.zw, u = normalize(b - a), v = vec2(-u.y, u.x); float s0 = dot(p - a, u), o0 = dot(p - a, v); float sw = 0.35*sin(s0*0.55); o0 -= sw; float len = length(b - a);
        if (s0 > -0.1 && s0 < len) { float k = floor(s0/0.27); vec2 q = vec2(s0 - (k + 0.5)*0.27, o0 - (mod(k, 2.0) < 0.5 ? 0.085 : -0.085)); float d = length(q*vec2(1.1, 0.95) + vec2(0.018, 0.0)) - 0.044; for (int i = 0; i < 4; i++){ float an = (float(i) - 1.5)*0.52; d = min(d, length(q - vec2(cos(an), sin(an))*0.078) - 0.019); } float m = smoothstep(0.014, -0.012, d), rim = smoothstep(0.045, 0.012, d)*(1.0 - m); rkO *= 1.0 - 0.42*m; rkO += 0.08*rim; rkG *= 1.0 - 0.7*max(m, rim); }
        // single grains
        vec2 gp = p*46.0; float n1 = hs(floor(gp)), n2 = hs(floor(gp*1.31 + 7.3)); float near = 1.0 - smoothstep(0.010, 0.035, fwidth(p.x) + fwidth(p.y)); rkGr = (n1*0.6 + n2*0.4 - 0.5)*mix(0.35, 1.0, near); rkG += (vec2(n1, n2) - 0.5)*0.55*near;
      }`,
    fragColor: /* glsl */`rake(vWPos.xz); vec3 sand = mix(vec3(0.66, 0.645, 0.615), vec3(0.80, 0.785, 0.75), 0.5 + rkGr); sand *= mix(0.94, 1.05, texture(tNz, vWPos.xz*0.021).r); diffuseColor.rgb = sand*rkO;`,
    fragNormal: /* glsl */`{ vec3 wn = normalize(vec3(-rkG.x, 1.0, -rkG.y)); normal = normalize((viewMatrix*vec4(wn, 0.0)).xyz); }`,
  });
  const m = new THREE.Mesh(g, mat); m.position.set(COURT.x, COURT.y + 0.022, COURT.z); m.receiveShadow = true; m.name = 'raked'; return m;
}
/** the kerb: long curved granite, and a gutter of dark river pebbles outside it */
export function kerb(b: Batch): void {
  const R = b.rng, n = 40, r = COURT.r + 0.13; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, L = (2 * Math.PI * r) / n - 0.025; b.add(box(L, 0.3, 0.2, { bevel: 0.028, wobble: 0.01, rng: R }).warp((p) => { const q = p[0] / r, d = r - p[2] * -1; p[0] = Math.sin(q) * d; p[2] = Math.cos(q) * d - r; }), 'granite', { at: [COURT.x + Math.sin(a) * r, COURT.y - 0.055, COURT.z + Math.cos(a) * r], rot: a, color: R.next() < 0.3 ? '#8d8b86' : '#a3a099', top: 'moss', topAmount: 0.18 }); }
  const spots = Array.from({ length: 330 }, (_, i) => { const a = (i / 330) * Math.PI * 2 + R.range(-0.012, 0.012), d = COURT.r + R.range(0.3, 0.62), s = R.range(0.7, 1.35); return { at: [COURT.x + Math.sin(a) * d, COURT.y + 0.0, COURT.z + Math.cos(a) * d] as [number, number, number], rot: [R.range(-0.2, 0.2), R.next() * 6, R.range(-0.2, 0.2)] as [number, number, number], scale: [s, s * 0.8, s * R.range(0.7, 1)] as [number, number, number] }; });
  for (const [k, c] of (['#565d62', '#6d7274', '#43494f'] as const).entries()) b.instanced(spots.filter((_, i) => i % 3 === k), (q) => q.add(stone(0.17, 0.12, 0.15, { rng: new Rng('peb' + k), round: 1, detail: 1 }), 'stone', { color: c }), { castShadow: false, ao: 0 });
}
