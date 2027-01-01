/**
 * The moon of this island. It is small, it is real, and it lives here: a ball of pale gold that sleeps behind the hill, tied to a post with a red rope so that it does not drift off in its dreams.
 * By day it is white and thin. When somebody lights the big lantern it leans in over the garden. Its twin in the pond is worked out from where you stand and how the water lies.
 */
import * as THREE from 'three';
import type { Water } from '@/render/water';
import { LAYER, U } from '@/render/shared';
import { HANG_FRAG, hangUniforms } from '@/kit/island';
import { clamp01, lerp, smooth } from '@/core/math';
import { Geo, ball, mat, ring, tube, type V3 } from '@/kit';
import { leaf } from '../aurora/beasts';
import { FACE } from './face';

/** where it sleeps, where it leans to during the wonder, the top of the post; `twin` = where the pond believes it hangs: high enough to be found in the water by somebody who looks down */
export const MOON = { r: 5, home: new THREE.Vector3(-13, 15, -34), near: new THREE.Vector3(-12.4, 13, -30), post: new THREE.Vector3(-14.7, 3.1, -23.9), twin: new THREE.Vector3(-13, 22, -13.5), twinR: 3.7 };
/** 0 by day … 1 at night */
export const moonRise = (day: number): number => smooth(0.30, 0.46, day) * (1 - smooth(0.93, 0.99, day));

export class Moon {
  readonly group = new THREE.Group(); private body = new THREE.Group(); private ball: THREE.Mesh; private rope: THREE.Mesh; private pool: THREE.Mesh; readonly pos = new THREE.Vector3(); private uLit = { value: 0 }; private uNear = { value: 0 }; private u = { uMoon: { value: new THREE.Vector4() }, uGain: { value: 0 }, tNz: U.tNoise }; private bin: { dispose(): void }[] = [];
  constructor(water: Water, bridge: { x: number; z: number; len: number; y: number; rise: number }) {
    this.group.name = 'moon'; const keep = <T extends { dispose(): void }>(o: T): T => { this.bin.push(o); return o; };
    // the face is drawn on the disc one sees, so it always sleeps toward you
    const m = keep(new THREE.ShaderMaterial({ name: 'moonball', uniforms: hangUniforms({ uLit: this.uLit, uNear: this.uNear, tNz: U.tNoise }),
      vertexShader: 'varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix)*normal); vW = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.); }',
      fragmentShader: /* glsl */`${HANG_FRAG} uniform float uLit, uNear; uniform sampler2D tNz; varying vec3 vN, vW; ${FACE}
        void main(){ vec3 N = normalize(vN), V = normalize(uCamPos - vW), X = normalize(cross(vec3(0., 1., 0.), V)), Y = cross(V, X); vec2 p = vec2(dot(N, X), dot(N, Y)); vec3 f = moonFace(p, tNz);
          // by day a white moon the sky shines through, lit from above; at night it burns by itself, a shade darker along the lower limb
          vec3 sky = pkAir(-V); float up = cut(-(p.y*.8 + p.x*.25 + .32)); vec3 day = mix(sky, mix(vec3(1.), f, .55)*mix(vec3(.80, .86, 1.0), vec3(1.10), up), .84); float low = cut(dot(p - vec2(-.20, .26), p - vec2(-.20, .26)) - 1.05);
          vec3 night = f*mix(vec3(.92, .80, .78), vec3(1.34, 1.24, 1.02), low)*(1. + .22*uNear); gl_FragColor = vec4(mix(day, night, uLit), 1.); }` }));
    this.ball = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 56, 36)), m); this.ball.scale.setScalar(MOON.r); this.ball.name = 'moonball';
    // a red rope about its middle, white paper in the knots, and the long end down to the post
    const red = keep(mat('rope', { color: '#d8342c' }) as THREE.Material), white = keep(mat('paper', { color: '#fffaf0' }) as THREE.Material), belt = new Geo(), paper = new Geo(), LOW = -0.42 * MOON.r, R = MOON.r * 0.908 + 0.10; // below the chin, so that it can sleep with its face free
    for (const o of [-0.17, 0.17]) belt.merge(ring(R + o * 0.45, 0.17, 64, 7).move(0, LOW + o, 0)); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.44, c = Math.cos(a), s = Math.sin(a), at = (x: number, y: number, o: number): V3 => { const r = R + o + Math.min(0, y) * 0.35; return [s * r + c * x, LOW + y, c * r - s * x]; }; belt.merge(ball(0.33, 9).move(...at(0, 0, 0.12))); for (const k of [-1, 1]) belt.merge(tube([at(0, -0.1, 0.2), at(k * 0.14, -0.7, 0.34), at(k * 0.18, -1.15, 0.30)], (t) => lerp(0.06, 0.12, t), { around: 6, seg: 6 })); if (i % 2 === 0) continue; for (const k of [-1, 1]) { const q = (u: number, v: number): V3 => at(k * (0.42 + u), -0.25 - v, 0.26 + v * 0.05); paper.merge(leaf([q(0, 0), q(0.34, 0), q(0.34, 0.42), q(0.56, 0.42), q(0.56, 0.86), q(0.78, 0.86), q(0.66, 1.42), q(0.42, 1.06), q(0.28, 1.06), q(0.28, 0.62), q(0.02, 0.62)], 0.05)); } }
    const B = new THREE.Mesh(keep(belt.toBuffer()), red), P = new THREE.Mesh(keep(paper.toBuffer()), white); for (const o of [B, P]) { o.rotation.set(0.10, 0, -0.16); o.castShadow = false; o.receiveShadow = false; } this.body.add(this.ball, B, P);
    this.rope = new THREE.Mesh(keep(tube([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], 0.11, { around: 8 }).toBuffer()), red); this.rope.castShadow = false; for (const o of [this.body, this.rope]) o.userData.noFit = o.userData.noContact = true;
    // the reflection
    const top = (water.group.children[0] as THREE.Mesh).geometry; const p = new THREE.ShaderMaterial({ name: 'moonpool', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.u, tWater: U.tWater, uCausticsRect: U.uCausticsRect, uTime: U.uTime, uWind: U.uWind, uBr: { value: new THREE.Vector4(bridge.x, bridge.z, bridge.len / 2, bridge.rise) }, uBy: { value: bridge.y }, uWy: U.uWaterY },
      vertexShader: /* glsl */`uniform sampler2D tWater; uniform vec4 uCausticsRect; uniform float uWy; varying vec3 vW; void main(){ vec3 q = (modelMatrix*vec4(position, 1.0)).xyz; float h = textureLod(tWater, (q.xz - uCausticsRect.xy)/uCausticsRect.zw, 0.0).r; q.y = abs(h - uWy) < 1.0 ? h : uWy; vW = q; vec4 v = viewMatrix*vec4(q, 1.0); v.xyz *= 0.9993; gl_Position = projectionMatrix*v; }`,
      fragmentShader: /* glsl */`uniform sampler2D tWater, tNz; uniform vec4 uCausticsRect, uMoon, uBr, uWind; uniform float uGain, uTime, uBy; varying vec3 vW; ${FACE}
        float H(vec2 p){ return textureLod(tWater, (p - uCausticsRect.xy)/uCausticsRect.zw, 0.0).r; }
        void main(){ vec2 p = vW.xz; vec4 w0 = texture(tWater, (p - uCausticsRect.xy)/uCausticsRect.zw); if (w0.g < 0.02) discard; const float e = 0.22; vec2 s = vec2(H(p + vec2(e, 0.0)) - H(p - vec2(e, 0.0)), H(p + vec2(0.0, e)) - H(p - vec2(0.0, e)))/(2.0*e);
          float t = uTime; vec4 a = texture(tNz, p*0.075 + t*vec2(0.011, 0.007)), b = texture(tNz, p*0.19 - t*vec2(0.017, -0.013)); s = s*0.10/(1.0 + 8.0*length(s)); s += (a.rg - 0.5)*0.018 + (b.rg - 0.5)*0.010;
          vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), V = normalize(vW - cameraPosition), R = reflect(V, N); if (R.y < 0.02) discard; vec3 d = uMoon.xyz - vW; float L = length(d); d /= L; vec3 X = normalize(cross(d, vec3(0.0, 1.0, 0.0))), Y = cross(X, d); float k = dot(R, d); if (k < 0.2) discard; vec2 q = vec2(dot(R, X), dot(R, Y))/k*L/uMoon.w; float r = length(q);
          float disc = smoothstep(1.04, 0.98, r), halo = (0.06*smoothstep(1.42, 1.36, r) + 0.035*smoothstep(2.1, 2.0, r))*(1.0 - disc);
          // the bridge stands in front of it from some places
          float tb = (uBr.y - vW.z)/R.z; if (tb > 0.0) { vec2 h = vec2(vW.x + R.x*tb - uBr.x, vW.y + R.y*tb); float dk = uBy + uBr.w*max(0.0, 1.0 - (h.x*h.x)/(uBr.z*uBr.z)); if (abs(h.x) < uBr.z) { float o = smoothstep(dk - 0.62, dk - 0.5, h.y)*smoothstep(dk + 0.22, dk + 0.1, h.y); o = max(o, smoothstep(0.09, 0.05, abs(h.y - dk - 0.79))); disc *= 1.0 - 0.94*o; } }
          vec3 col = pow(moonFace(clamp(q, -1.0, 1.0), tNz), vec3(1.25))*vec3(1.0, 0.95, 0.84)*disc*0.25 + vec3(0.72, 0.80, 1.0)*halo*0.7; float sh = smoothstep(0.02, 0.2, w0.g); gl_FragColor = vec4(col*uGain*sh, 1.0); }` });
    this.pool = new THREE.Mesh(top, keep(p)); this.pool.layers.set(LAYER.FX); this.pool.renderOrder = -5; this.pool.name = 'moonpool'; this.pool.frustumCulled = false; this.pool.position.copy((water.group.children[0] as THREE.Mesh).position); this.group.add(this.body, this.rope, this.pool); this.update(0, 0);
  }
  private warm = 3; private a = new THREE.Vector3(); private q = new THREE.Vector3(0, 1, 0);
  /** lean = 0..1: how far it has come over the garden */
  update(day: number, t: number, lean = 0): void {
    const k = moonRise(day), e = smooth(0, 1, lean); this.pos.lerpVectors(MOON.home, MOON.near, e); this.pos.y += 0.35 * Math.sin(t * 0.37); this.pos.x += 0.25 * Math.sin(t * 0.23 + 1); this.body.position.copy(this.pos); this.body.rotation.set(0.10 * e, 0.06 * Math.sin(t * 0.3), 0.035 * Math.sin(t * 0.37 + 0.8));
    this.a.copy(this.pos); this.a.y -= MOON.r * 0.94; this.a.z += MOON.r * 0.30; this.a.sub(MOON.post); const L = this.a.length(); this.rope.position.copy(MOON.post); this.rope.quaternion.setFromUnitVectors(this.q, this.a.multiplyScalar(1 / L)); this.rope.scale.set(1, L, 1);
    this.uLit.value = clamp01(k * 1.25); this.uNear.value = e; this.u.uMoon.value.set(MOON.twin.x + 1.2 * e, MOON.twin.y - 2 * e + 0.12 * Math.sin(t * 0.4), MOON.twin.z + 2.5 * e, MOON.twinR * (1 + 0.25 * e)); this.u.uGain.value = smooth(0.6, 1, k) * (1 + 0.35 * e); this.pool.visible = k > 0.55 || this.warm-- > 0;
  }
  dispose(): void { for (const o of this.bin) o.dispose(); }
}
