/**
 * What the mountain breathes. One column out of the crater, leaning with the wind and growing as it rises: seven round lobes, violet-grey, lit from below by the melt they come from. And where a fall of melt ends, a heap of steam with an orange stain on it. One mesh.
 * The column draws itself in where a camera comes close: it never stands between a player and the ground.
 */
import * as THREE from 'three';
import { HANG_FRAG, HANG_VERT, hangUniforms } from '@/kit/island';
import { LAYER } from '@/render/shared';
import { Lobes, type Lobe } from '../raincity/lobes';
import { Rng } from '@/core/rng';
import { clamp01 } from '@/core/math';
import { CRATER } from './volcano';

/** the middle of the column at u = 0 (in the crater) .. 1: it rises a little and then goes with the wind */
const FROM = CRATER.y + 5.6, RISE = 17, BEND = 0.72, axis = (u: number): [number, number, number] => [CRATER.x - 0.9 + 21 * Math.pow(u, 1.35), FROM + RISE * Math.pow(u, BEND), CRATER.z - 1.3 - 6 * u];
export interface Foot { x: number; y: number; z: number; w: number; h: number; d: number; turn: number; /** where the melt meets it, and how far its light reaches */ at: [number, number, number]; r: number }
export function breath(feet: Foot[], lite: boolean): { mesh: THREE.Mesh; dispose(): void } {
  const c = new Lobes('breath of the mountain'), R = new Rng('puffs'), L: Lobe[] = []; for (const [u, r, du, dv] of [[0.0, 1.6, 0, 0], [0.08, 2.2, 0.5, 0.2], [0.22, 2.7, -0.5, 0.3], [0.38, 3.7, 0.5, -0.4], [0.56, 3.9, -0.6, 0.5], [0.76, 5.2, 0.4, 0], [0.98, 3.7, 1.0, -0.6]]) { const [x, y, z] = axis(u), cx = x + du, cz = z + dv; L.push([cx, y, cz, r * 1.08, r * 0.9, r]);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283 + R.range(-0.4, 0.4), e = R.range(-0.5, 0.95), q = r * (k % 2 ? R.range(0.30, 0.42) : R.range(0.50, 0.64)); L.push([cx + Math.cos(a) * Math.cos(e) * r * 0.86, y + Math.sin(e) * r * 0.8, cz + Math.sin(a) * Math.cos(e) * r * 0.82, q * 1.08, q * 0.92, q]); } }
  c.form(L, { k: 0.3, cell: 0.5, top: FROM + RISE + 5 }); const own = c.skin(lite), column = own.attributes.position.count; own.dispose();
  for (const f of feet) c.heap(f.x, f.y, f.z, f.w, f.h, f.d, { turn: f.turn, cell: 0.36, crest: 0.08, bob: 0.06, n: 5 });
  const g = c.skin(lite), P = g.attributes.position, n = P.count, ax = new Float32Array(n * 3), as = new Float32Array(n * 2); // ax = the middle it shrinks to, as = (how much light of the melt reaches it, 0 smoke 1 steam)
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (i < column) { const u = Math.pow(clamp01((y - FROM) / RISE), 1 / BEND), a = axis(u); ax.set(a, i * 3); as[i * 2] = clamp01(1.12 - (y - FROM + 1.5) / 15); } else { let w = 0; for (const f of feet) w = Math.max(w, clamp01(1 - Math.hypot(x - f.at[0], (y - f.at[1]) * 0.8, z - f.at[2]) / f.r)); ax.set([x, y, z], i * 3); as[i * 2] = w; as[i * 2 + 1] = 1; } }
  g.setAttribute('aX', new THREE.BufferAttribute(ax, 3)); g.setAttribute('aS', new THREE.BufferAttribute(as, 2));
  const m = new THREE.ShaderMaterial({ name: 'forge-breath', toneMapped: false, uniforms: hangUniforms(),
    vertexShader: /* glsl */`${HANG_VERT} uniform vec3 uCamPos; attribute vec3 aC, aX; attribute vec2 aS; varying vec3 vW, vN, vC; varying vec2 vS;
      void main(){ vec3 p = hang(position, aC.x); if (aS.y < 0.5) { float up = (aC.z - p.y) * 0.04, roll = sin(p.y * 0.62 - uTime * 0.55 + sin(p.x * 0.5 + p.z * 0.4) * 1.6); p += normal * 0.34 * roll * (1.2 - up); p.x += 0.35 * sin(uTime * 0.23 - p.y * 0.12) * (1.2 - up); p = mix(aX, p, smoothstep(17.0, 31.0, distance(uCamPos, aX))); }
        vW = p; vN = normal; vC = aC; vS = aS; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`${HANG_FRAG} varying vec3 vW, vN, vC; varying vec2 vS;
      float lump(vec3 p){ return sin(p.x * 2.1 + 1.3 * sin(p.z * 1.7)) * sin(p.y * 2.7 + sin(p.x * 1.9)) * sin(p.z * 2.3 + 1.1 * sin(p.y * 2.1)); }
      void main(){ float smoke = 1.0 - vS.y; vec3 q = vW * mix(1.1, 0.62, smoke); q.y -= uTime * 0.34 * smoke; vec3 n = normalize(normalize(vN) + mix(0.11, 0.20, smoke) * vec3(lump(q), lump(q.zxy + 4.0), lump(q.yzx + 9.0))), l = normalize(hangLight(vW) + vec3(0.0, 0.45, 0.0)); float h = clamp((vW.y - vC.y) / max(0.1, vC.z - vC.y), 0.0, 1.0), d = dot(n, l), w = max(fwidth(d) * 0.8, 0.022), sun = mix(0.62, 1.0, hangSun(vW)); vec3 c;
        if (smoke > 0.5) { c = mix(vec3(0.052, 0.036, 0.098), vec3(0.128, 0.094, 0.190), smoothstep(-0.12 - w, -0.12 + w, d)); c = mix(c, vec3(0.255, 0.205, 0.335), smoothstep(0.50 - w, 0.50 + w, d)); c *= mix(vec3(1.0), vec3(0.62, 0.66, 0.98), uNight); c = mix(c, c * 0.55 + uPkShade * 0.45, 0.35); }
        else c = pkCloud(n, l, h, sun);
        // the light of the melt: on whatever faces it
        float k = vS.x * mix(1.0, clamp(0.20 - 1.05 * n.y, 0.0, 1.15), smoke) + 0.06 * lump(vW * 0.9), v = max(fwidth(k) * 0.8, 0.012); c = mix(c, mix(c, vec3(0.86, 0.17, 0.035), mix(0.62, 0.70, smoke)), smoothstep(0.24 - v, 0.24 + v, k)); c = mix(c, vec3(1.0, 0.36, 0.060), 0.86 * smoothstep(0.52 - v, 0.52 + v, k)); c = mix(c, vec3(1.15, 0.62, 0.14), smoothstep(0.84 - v, 0.84 + v, k));
        gl_FragColor = vec4(hangFar(c, vW), 1.0); }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'breath'; mesh.layers.set(LAYER.FX); mesh.renderOrder = -3; mesh.frustumCulled = false; mesh.castShadow = false; mesh.userData.noFit = true; mesh.userData.noContact = true; return { mesh, dispose() { g.dispose(); m.dispose(); } };
}
