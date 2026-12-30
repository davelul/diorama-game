/**
 * What surrounds the diorama: a dark wooden shelf inside a conservator's cabinet, lit by a pool of light, and the dim out-of-focus room beyond.
 * Everything is analytic (footprint = rounded rectangle or circle), so it costs one plane and one sphere and never needs its own shadow map.
 */
import * as THREE from 'three';
import { U } from './shared';
import type { AirState } from './atmo';
import { SKY_K, type SkyEnv } from './sky';

const ROOM = /* glsl */`
uniform vec3 uBackTop, uBackLow, uLampCol; uniform float uLampI;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
vec3 roomBase(vec3 d, float blur){
  float y = d.y, az = atan(d.x, -d.z);
  vec3 c = mix(uBackLow, uBackTop, smoothstep(-0.12 - blur * 0.2, 0.62, y));
  // the far side of the room: a pool of lamplight on one wall, shelves as soft dark bars
  float w = exp(-pow((az + 0.75) * 1.05, 2.0)) * exp(-pow((y - 0.10) * 2.4, 2.0)); c += uLampCol * uLampI * w * 0.16;
  float w2 = exp(-pow((az - 1.7) * 1.5, 2.0)) * exp(-pow((y - 0.22) * 3.0, 2.0)); c += uLampCol * uLampI * w2 * 0.07;
  return c;
}
// blur: 0 = seen directly (already far out of focus), 1 = seen in a satin table top
vec3 room(vec3 d, float blur){
  float y = d.y, az = atan(d.x, -d.z); vec3 c = roomBase(d, blur);
  float s = 0.055 + blur * 0.1, bars = 1.0;
  for (int i = 0; i < 3; i++) { float y0 = 0.03 + float(i) * 0.235; bars *= 1.0 - 0.34 * smoothstep(s, 0.0, abs(y - y0) - 0.006); }
  float pa = abs(fract(az * 0.62 + 0.21) - 0.5) / 0.62; bars *= 1.0 - 0.30 * smoothstep(s * 1.2, 0.0, pa - 0.012) * smoothstep(-0.05, 0.1, y);
  // things on the shelves: vague upright shapes
  float cell = floor(az * 5.0), f = abs(fract(az * 5.0) - 0.5), top = 0.05 + 0.13 * h1(vec2(cell, 3.0)); bars *= 1.0 - 0.22 * smoothstep(0.46, 0.26, f) * smoothstep(top + s, top - s, y) * smoothstep(-0.02, 0.05, y);
  c *= mix(1.0, bars, smoothstep(0.0, 0.05, y));
  // lamps far away, spread into discs by the lens
  vec3 b = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 3.2 : 5.3; vec2 g = vec2(az * sc, y * sc * 1.15 + float(k) * 0.4), id = floor(g);
    for (int j = 0; j < 4; j++) {
      vec2 q = id + vec2(float(j & 1) * (fract(g.x) > 0.5 ? 1.0 : -1.0), float(j >> 1) * (fract(g.y) > 0.5 ? 1.0 : -1.0));
      float r0 = h1(q + float(k) * 17.0), r1 = h1(q + 5.1 + float(k) * 3.0), r2 = h1(q + 9.7); if (r0 < 0.62) continue;
      vec2 ce = q + 0.5 + (vec2(r1, r2) - 0.5) * 0.6; if (ce.y < -0.1 || ce.y > sc * 0.72) continue;
      float R = mix(0.16, 0.36, r2) * (1.0 + blur), dd = length(g - ce) / R, e = 0.10 + blur * 0.8, disc = smoothstep(1.0 + e, 1.0 - e, dd) * (0.72 + 0.5 * smoothstep(0.55, 0.98, dd) * (1.0 - blur));
      vec3 tc = mix(vec3(1.0, 0.62, 0.28), mix(vec3(1.0, 0.84, 0.62), vec3(0.55, 0.78, 0.86), step(0.86, r1)), smoothstep(0.4, 0.9, r1));
      b += tc * disc * pow(r0, 3.0) * (0.35 + 0.9 * r1) * (1.0 - 0.45 * blur);
    }
  }
  return c + b * uLampI * 0.17 * smoothstep(0.0, 0.06, y);
}`;
const VERT = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

export class Backdrop {
  readonly group = new THREE.Group();
  private u: Record<string, THREE.IUniform>;
  constructor(sky: SkyEnv) {
    const u = this.u = {
      uBackTop: { value: new THREE.Color() }, uBackLow: { value: new THREE.Color() }, uLampCol: { value: new THREE.Color(1, 0.62, 0.32) }, uLampI: { value: 1 },
      uFoot: { value: new THREE.Vector4(30, 26, 3, 0) }, uH: { value: new THREE.Vector2(6, 14) }, uKey: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uSide: { value: new THREE.Color(0.10, 0.055, 0.03) },
      uSunDir: U.uSunDir, tNoise: U.tNoise, uCamPos: U.uCamPos, uSoft: U.uSunSoft,
    };
    const roomMat = new THREE.ShaderMaterial({ name: 'room', uniforms: u, vertexShader: VERT, side: THREE.BackSide, depthWrite: false, fragmentShader: `precision highp float; varying vec3 vW; ${ROOM} void main(){ gl_FragColor = vec4(max(room(normalize(vW), 0.0), vec3(0.0)), 1.0); }` });
    const tableMat = new THREE.ShaderMaterial({ name: 'shelf', uniforms: u, vertexShader: VERT, fragmentShader: /* glsl */`precision highp float; varying vec3 vW; ${ROOM}
      uniform vec4 uFoot; uniform vec2 uH; uniform vec3 uKey, uAmb, uSide, uSunDir, uCamPos; uniform sampler2D tNoise; uniform float uSoft;
      float foot(vec2 p){ vec2 q = abs(p) - uFoot.xy + uFoot.z; return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - uFoot.z; }
      void main(){
        vec3 V = normalize(vW - uCamPos); vec2 p = vW.xz; float d = foot(p), far = length(p) / 60.0;
        // boards: long grain at shelf scale, joints, worn varnish
        float bz = p.y / 17.0 + 0.37, id = floor(bz), jt = abs(fract(bz) - 0.5); vec2 gp = vec2(p.x * 0.004 + id * 0.37, p.y * 0.055);
        float g1 = texture2D(tNoise, gp + texture2D(tNoise, gp * vec2(2.0, 0.35)).r * 0.05).g, g2 = texture2D(tNoise, gp * vec2(3.0, 5.0)).r, blot = texture2D(tNoise, p * 0.006).a;
        float gr = mix(g1, g2, 0.45), tone = 0.62 + 0.55 * gr + 0.22 * (h1(vec2(id, 2.0)) - 0.5);
        vec3 alb = mix(vec3(0.052, 0.031, 0.020), vec3(0.170, 0.108, 0.068), clamp(tone * tone * 0.9, 0.0, 1.0)) * (0.82 + 0.35 * blot); 
        float joint = smoothstep(0.5, 0.485, jt); alb *= 0.35 + 0.65 * joint;
        // light: a pool around the piece, its long soft shadow, and contact occlusion
        float pool = exp(-max(d, 0.0) * max(d, 0.0) / 1400.0), sh = 0.0; vec2 sl = uSunDir.xz / max(uSunDir.y, 0.12);
        for (int i = 0; i < 7; i++) { float h = uH.x * (float(i) + 0.3) / 7.0; sh = max(sh, smoothstep(1.0, -1.0, foot(p + sl * h) / (0.25 + h * (0.10 + uSoft * 1.6)))); }
        for (int i = 0; i < 3; i++) { float h = uH.x + uH.y * (float(i) + 0.5) / 3.0; sh = max(sh, 0.62 * (1.0 - float(i) * 0.24) * smoothstep(0.35, -0.35, (foot(p + sl * h) / uFoot.y) + 0.30 + 0.12 * float(i))); }
        float ao = 1.0 - 0.80 * exp(-max(d, 0.0) / (uH.x * 0.22)) - 0.18 * exp(-max(d, 0.0) / (uH.x * 1.3));
        vec3 L = uKey * (1.0 - sh) * max(uSunDir.y, 0.0) * pool * (0.55 + 0.45 * ao) + uAmb * ao * (0.25 + 0.75 * pool);
        vec3 c = alb * L * 0.3183;
        // satin varnish: the room, and the plinth dissolving into the wood with height
        vec3 N = normalize(vec3((g2 - 0.5) * 0.03, 1.0, (g1 - 0.5) * 0.05)), R = reflect(V, N); R.y = abs(R.y);
        float F = 0.035 + 0.965 * pow(1.0 - clamp(-V.y, 0.0, 1.0), 5.0); F = mix(F, F * 0.6, blot * 0.6) * joint;
        vec3 rf = room(R, 0.75); vec2 q = p; float t = 0.0, hit = 0.0; vec2 rd = R.xz;
        for (int i = 0; i < 6; i++) { float k = foot(q) / max(length(rd), 0.05); if (k < 0.15) { hit = 1.0; break; } t += k; q = p + rd * t; }
        float rh = R.y * t, on = hit * smoothstep(uH.x * 1.25 + t * 0.10, uH.x * 0.65 - t * 0.02, rh); vec3 side = uSide * (uAmb * 0.55 + uKey * 0.10) * (0.35 + 0.65 * smoothstep(0.0, uH.x, rh));
        rf = mix(rf, side, on * 0.9); c += rf * F * mix(0.45, 1.0, ao);
        // Blinn highlight of the key light on the varnish, wide and faint
        float sp = pow(max(dot(N, normalize(uSunDir - V)), 0.0), 60.0); c += uKey * (1.0 - sh) * sp * 0.05 * pool;
        c = mix(c, roomBase(normalize(vec3(vW.x, 0.0, vW.z)), 0.0), smoothstep(1.3, 2.9, far));
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
      }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), roomMat), table = new THREE.Mesh(new THREE.CircleGeometry(200, 48).rotateX(-Math.PI / 2), tableMat);
    dome.renderOrder = 1001; table.renderOrder = 1000; dome.frustumCulled = table.frustumCulled = false; table.name = 'shelf'; dome.name = 'room';
    this.group.add(table, dome); this.group.userData.backdrop = true; this.group.name = 'backdrop'; void sky;
  }
  /** hx/hz half extents, corner radius (hx = circle), y of the shelf, height of the plinth top above it, height of the scenery above that */
  setFootprint(hx: number, hz: number, corner: number, y: number, plinth: number, tall: number): void {
    this.u.uFoot.value.set(hx, hz, Math.min(corner, hx, hz), 0); this.u.uH.value.set(Math.max(0.5, plinth), Math.max(1, tall)); this.group.children[0].position.y = y; this.group.updateMatrixWorld(true);
  }
  sync(a: AirState, sky: SkyEnv): void {
    const u = this.u; u.uBackTop.value.copy(a.backTop); u.uBackLow.value.copy(a.backLow); u.uLampI.value = 0.75 + 0.45 * a.night;
    u.uKey.value.copy(a.sunColor).multiplyScalar(a.sunI * 0.26); u.uAmb.value.copy(sky.floorE).multiplyScalar(0.26); u.uAmb.value.r += a.backLow.r * 2.0 + 0.07; u.uAmb.value.g += a.backLow.g * 2.0 + 0.05; u.uAmb.value.b += a.backLow.b * 2.0 + 0.036; void SKY_K;
  }
}
