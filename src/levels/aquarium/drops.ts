/**
 * The water that did not quite arrive: five small drops that hang in the air beside the great one. And a school of flying fish that will not be told where the sea ends: they leap out through its side, over open sky, into the nearest drop, twice round it, and home again. Where they go through, rings run over the skin.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { PAINTED_SKY_UNIFORMS } from '@/render/painted';
import { Rng } from '@/core/rng';
import type { V3 } from '@/kit/geo';
import { gauge } from './dome';
import { SEA } from './deep';
import { FLYER, Lane, Shoal } from './fish';

/** x, y, z, radius. The first is the one they know */
const DROPS: [number, number, number, number][] = [[39.6, 9.4, -3.5, 2.9], [-39.0, 11.5, 3.5, 2.4], [-35.8, 17.6, -12.5, 1.35], [36.6, 17.2, -15.0, 1.6], [42.6, 3.6, 5.6, 1.1], [-43.4, 16.4, 7.0, 0.8]];
const PREMUL = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

function drops(): THREE.InstancedMesh {
  const g = new THREE.SphereGeometry(1, 36, 22), at = new Float32Array(DROPS.length * 4); DROPS.forEach((d, i) => at.set(d, i * 4)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(at, 4));
  const m = new THREE.ShaderMaterial({ ...PREMUL, name: 'reef-drops', uniforms: { ...SEA, uTime: U.uTime, uSunDir: U.uSunDir, tNet: U.tCaustics },
    vertexShader: /* glsl */`attribute vec4 aD; uniform float uTime; uniform vec4 uSplash[2]; varying vec3 vP, vN, vW; varying float vH;
      float wob(vec3 n, float s){ return 0.055*sin(n.y*3.1 + uTime*1.3 + s) + 0.045*sin(n.x*3.7 - n.z*2.3 + uTime*1.05 + s*2.0) + 0.03*sin(n.z*5.0 + n.y*2.0 - uTime*1.7); }
      float hit(vec3 p, vec3 c){ float k = 0.0; for (int i = 0; i < 2; i++) { float t = uSplash[i].w, d = distance(p, uSplash[i].xyz) - 3.4*t; k += exp(-d*d*2.2)*exp(-1.3*t)*step(distance(c, uSplash[i].xyz), 4.5); } return k; }
      void main(){ float s = aD.x*1.7, e = 0.12; vec3 n = position, c = aD.xyz + vec3(0.25*sin(uTime*0.23 + s), 0.45*sin(uTime*0.41 + s), 0.0), a = normalize(cross(n, vec3(0.13, 1.0, 0.07))), b = cross(n, a);
        float r0 = wob(n, s) + 0.09*hit(c + n*aD.w, c), ra = wob(normalize(n + a*e), s) + 0.09*hit(c + normalize(n + a*e)*aD.w, c), rb = wob(normalize(n + b*e), s) + 0.09*hit(c + normalize(n + b*e)*aD.w, c);
        vN = normalize(n - a*(ra - r0)/e - b*(rb - r0)/e); vP = n; vec3 p = c + n*aD.w*(1.0 + r0)*vec3(1.0, 0.94, 1.0); vW = p; vH = hit(p, c); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tNet; uniform vec3 uWall0, uWall1, uWall2, uBeam, uSunDir; uniform float uTime; varying vec3 vP, vN, vW; varying float vH;
      void main(){ vec3 n = normalize(vN), rd = normalize(vW - cameraPosition); float q = clamp(1.0 - dot(n, -rd), 0.0, 1.0), aa = max(fwidth(q), 0.006); vec2 w = texture2D(tNet, vec2(atan(vP.x, vP.z)*0.16, vP.y*0.28 + uTime*0.01)).rg; float y = vP.y*0.5 + 0.5 + 0.10*(w.r - 0.3), ya = max(fwidth(y), 0.006);
        vec3 c = mix(uWall2, uWall1, smoothstep(0.30 - ya, 0.30 + ya, y)*0.6 + 0.4*smoothstep(0.05, 0.5, y)); c = mix(c, uWall0, smoothstep(0.62 - ya, 0.62 + ya, y)*0.55 + 0.3*smoothstep(0.5, 1.0, y)); float A = mix(0.78, 0.58, smoothstep(0.3, 0.9, y));
        // light goes in at the top and comes out as a bright crescent at the bottom on the far side, as in every drop
        vec2 m = (viewMatrix*vec4(n, 0.0)).xy, sd = (viewMatrix*vec4(uSunDir, 0.0)).xy; sd = normalize(sd + vec2(1e-4)); float r = length(m), ra = max(fwidth(r), 0.006), al = dot(m/max(r, 1e-3), sd); c = mix(c, uBeam, 0.55*smoothstep(-0.35, -0.75, al)*smoothstep(0.58 - ra, 0.58 + ra, r)*smoothstep(0.90 + ra, 0.90 - ra, r));
        float web = smoothstep(0.10, 0.06, w.r)*0.35*smoothstep(0.1, 0.5, q); c += uBeam*web; float gl = smoothstep(0.10 + ra, 0.10 - ra, abs(r - 0.68))*smoothstep(0.80, 0.90, al); gl = max(gl, smoothstep(0.07 + ra, 0.07 - ra, length(m - sd*0.40 - vec2(-sd.y, sd.x)*0.12))); float edge = smoothstep(0.72 - aa, 0.72 + aa, q); c = mix(c, mix(uWall0, uBeam, 0.6), 0.65*edge); A = max(A, 0.9*edge); c = mix(c, uBeam*1.15, gl); A = mix(A, 1.0, gl); float k = smoothstep(0.45, 0.75, vH); c += uBeam*0.5*k; gl_FragColor = vec4(c*A, A); }` });
  void PAINTED_SKY_UNIFORMS; const o = new THREE.InstancedMesh(g, m, DROPS.length), M = new THREE.Matrix4(); for (let i = 0; i < DROPS.length; i++) o.setMatrixAt(i, M); o.layers.set(LAYER.FX); o.renderOrder = 7; o.frustumCulled = false; o.name = 'reef-drops'; o.userData.noFit = true; return o;
}
/** what a fish takes with it when it leaves the water */
function spray(n: number): THREE.Mesh {
  const r = new Rng('reef-spray'), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a: number[] = [], b: number[] = []; for (let i = 0; i < n; i++) { a.push(r.range(-1, 1), r.range(-0.2, 1), r.range(-1, 1), i % 2); b.push(r.range(0.05, 0.17), r.range(0, 0.9), r.range(2.2, 4.6), 0); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ ...PREMUL, name: 'reef-spray', uniforms: { ...SEA, uWay: { value: [new THREE.Vector3(), new THREE.Vector3()] } },
    vertexShader: /* glsl */`attribute vec4 aA, aB; uniform vec4 uSplash[2]; uniform vec3 uWay[2]; varying vec2 q; varying float vA; void main(){ int i = int(aA.w + 0.5); vec4 s = uSplash[i]; float t = s.w - aB.y, k = clamp(t/1.1, 0.0, 1.0), on = step(0.0, t)*step(t, 1.1); vec3 v = normalize(uWay[i] + aA.xyz*0.65)*aB.z, p = s.xyz + v*t + vec3(0.0, -4.5*t*t, 0.0); vec4 mv = viewMatrix*vec4(p, 1.0); mv.xy += position.xy*aB.x*(1.0 - 0.7*k)*on; q = position.xy; vA = on; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uBeam, uWall0; varying vec2 q; varying float vA; void main(){ float d = length(q), w = max(fwidth(d), 0.02), a = smoothstep(1.0, 1.0 - 2.0*w, d)*vA; if (a < 0.01) discard; gl_FragColor = vec4(mix(uWall0, uBeam, 0.45 + 0.55*smoothstep(0.55 + w, 0.55 - w, length(q - vec2(-0.2, 0.25))))*a, a); }` });
  const o = new THREE.Mesh(g, m); o.layers.set(LAYER.FX); o.renderOrder = 8; o.frustumCulled = false; o.name = 'reef-spray'; o.userData.noFit = true; return o;
}

export interface Drops { group: THREE.Group; update(dt: number, t: number, night: number): void; dispose(): void }
export function buildDrops(engine: Engine): Drops {
  const low = engine.quality.name === 'low', group = new THREE.Group(); group.name = 'drops'; const D = drops(), S = spray(low ? 24 : 44), glow = { value: 0 }, n = low ? 6 : 10, fish = new Shoal(FLYER, n, 'flyers', glow), way = (S.material as THREE.ShaderMaterial).uniforms.uWay.value as THREE.Vector3[]; group.add(D, S, fish.mesh);
  const [dx, dy, dz, dr] = DROPS[0], o = dr * 0.55, lane = new Lane([[20, 9.0, -13], [24.5, 7.4, -8.5], [27.6, 7.0, -5.4], [31.4, 9.4, -4.2], [34.6, 13.2, -3.6], [37.6, 13.0, -3.4], [dx + 0.4, dy + 1.2, dz], [dx + o, dy - 0.3, dz + 0.5], [dx, dy - o, dz + o], [dx - o, dy, dz + 0.6], [dx - 0.4, dy + o, dz - o * 0.6], [dx + o, dy + 0.4, dz - 0.4], [dx + 0.6, dy - 0.6, dz + o], [dx - o, dy - 0.2, dz + 0.9], [dx - 1.6, dy + 1.8, dz + 0.9], [35.0, 13.6, -1.6], [31.8, 12.2, -0.6], [28.4, 7.6, 0.6], [24.6, 6.6, 3.0], [20.0, 8.0, 0.6], [17.6, 10.0, -6.0]], 1);
  // where the line goes through a skin: out of the sea, into the drop, and both again the other way. Only the two on the great skin and the two on the drop ring
  const cut: { s: number; at: V3; way: V3 }[] = []; const wet = (s: number): number => { const q = lane.at(s); return gauge(q.x, q.y, q.z) < 1 ? 1 : Math.hypot(q.x - dx, q.y - dy, q.z - dz) < dr ? 2 : 0; }; for (let s = 0, w = wet(0); s < lane.length; s += 0.05) { const k = wet(s); if (k !== w) { const q = lane.at(s), up = k ? -1 : 1; cut.push({ s, at: [q.x, q.y, q.z], way: [q.dx * up, q.dy * up + 0.6, q.dz * up] }); w = k; } }
  const V = 5.2, GAP = 0.62, r = new Rng('flyers'), off = Array.from({ length: n }, () => [r.range(-0.5, 0.5), r.range(-0.4, 0.4), r.range(0.8, 1.2)]); let s = 0, turn = 0; SEA.uSplash.value.forEach((q) => q.set(0, -99, 0, 99));
  const api: Drops = {
    group,
    update(dt, t, night) {
      glow.value = 0.25 + 1.3 * night; for (const q of SEA.uSplash.value) q.w = Math.min(99, q.w + dt); const d = Math.min(dt, 0.5) * V, s0 = s; s = (s + d) % lane.length;
      for (const c of cut) for (const back of [0, n * GAP * 0.55]) { const a = (c.s + back) % lane.length, gone = (((a - s0) % lane.length) + lane.length) % lane.length; if (gone <= d && d > 0) { if (!back) turn ^= 1; SEA.uSplash.value[turn].set(c.at[0], c.at[1], c.at[2], 0); way[turn].set(...c.way); } }
      for (let i = 0; i < n; i++) { const q = lane.at(s - i * GAP), e = off[i], j = i * 3, h = Math.hypot(q.dx, q.dz) || 1, air = wet(s - i * GAP) ? 1 : 0.25; lane.at(s - i * GAP); fish.sw[j] = (t * 13 + i * 2.1) % (Math.PI * 20); fish.sw[j + 1] = 0.7 * air; fish.sw[j + 2] = Math.max(-1, Math.min(1, q.bend * 2.2)); fish.put(i, q.x + (q.dz / h) * e[0], q.y + e[1] * 0.7, q.z - (q.dx / h) * e[0], q.dx, q.dy, q.dz, 1.35 * e[2]); } fish.flush();
    },
    dispose() { for (const m of [D, S]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } D.dispose(); fish.dispose(); },
  };
  api.update(0, 0, 0); return api;
}
