/**
 * What makes this diorama wet. There is no water kit here: the whole scene is under the surface, so the light itself has to say so.
 *   one tileable set of waves → a caustic map (forward-projected triangles, real folds, three wavelengths) → published as U.tCaustics
 *   → a global material patch that lets the key light through it on every surface in the scene, and takes the red out with distance
 *   → a volume (haze and slanting shafts through the same map) → the surface itself, seen from below as a mirror with a window in it.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { AirState } from '@/render/atmo';
import { BLACK_TEX, LAYER, U } from '@/render/shared';
import { GLOBAL_PATCHES, type Patch } from '@/render/patch';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { refreshMaterials } from '@/render/surface';
import { smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { SURFACE_Y } from './land';

const f1 = (n: number): string => n.toFixed(3);
/** inside of the glass */
export const HX = 30.05, HZ = 26.05, FLOOR = -4;
/** one tile of waves, units */
const TILE = 7.6, WAVES = 15;

// ---------------------------------------------------------------- waves
const waves: THREE.Vector4[] = [];   // kx, kz (radians per tile), amplitude as displacement per tile, angular speed
const phases: number[] = [];
{ const r = new Rng('aquarium-waves');
  while (waves.length < WAVES) { const i = r.int(-7, 7), j = r.int(-7, 7), n = Math.hypot(i, j); if (n < 2.2 || n > 7.4) continue; if (waves.some((w) => Math.round(w.x / 6.2832) === i && Math.round(w.y / 6.2832) === j)) continue;
    const k = n * 6.2832; waves.push(new THREE.Vector4(i * 6.2832, j * 6.2832, 0.36 * r.range(0.7, 1.25) * Math.pow(n / 4, -0.35) / (k * k), 0.62 * Math.sqrt(n) * r.range(0.85, 1.15) * r.sign())); phases.push(r.next() * 6.2832); } }
const WAVE_U = { uWv: { value: waves }, uPh: { value: phases }, uTime: U.uTime };
const WAVE_GLSL = /* glsl */`uniform vec4 uWv[${WAVES}]; uniform float uPh[${WAVES}]; uniform float uTime;`;

/** uTankK: x caustic contrast, y 1/tile, z surface height, w 1 while the tank exists. uTankAbs: light lost per unit of water, rgb. */
export const TANK = {
  uTankK: { value: new THREE.Vector4(1, 1 / TILE, SURFACE_Y, 0) }, uTankAbs: { value: new THREE.Vector3(0.026, 0.0035, 0.0045) },
  /** the hood lamp's fill on the middle of the back: by day the best side of the tank would stand in its own shadow */
  uTankFill: { value: new THREE.Vector3() },
  uHazeLo: { value: new THREE.Color() }, uHazeHi: { value: new THREE.Color() }, uHazeK: { value: new THREE.Vector4(0.014, 1, 0, 0) },
};
const PATH_GLSL = /* glsl */`
/** units of water between the eye and p, counted thin at the front pane and thick toward the back one */
float tankPath(vec3 eye, vec3 p, out float t0){
  vec3 d = p - eye; float L = max(length(d), 1e-3); d /= L; d += vec3(lessThan(abs(d), vec3(1e-5)))*1e-5;
  vec3 a = (vec3(${f1(-HX)}, ${f1(FLOOR)}, ${f1(-HZ)}) - eye)/d, b = (vec3(${f1(HX)}, ${f1(SURFACE_Y)}, ${f1(HZ)}) - eye)/d, n = min(a, b); t0 = clamp(max(max(n.x, n.y), n.z), 0.0, L);
  float len = L - t0, zm = p.z - d.z*len*0.5; return len*mix(0.34, 1.0, clamp((${f1(HZ)} - zm)/${f1(HZ * 2)}, 0.0, 1.0));
}`;
const CAUSTIC_GLSL = /* glsl */`
vec3 tankCaustic(vec3 p){
  vec2 q = (p.xz + uSunDir.xz/max(uSunDir.y, 0.42)*(uTankK.z - p.y))*uTankK.y; float soft = smoothstep(4.0, 16.0, p.y)*3.0;
  vec3 a = texture2D(tCaustics, q, soft).rgb, b = texture2D(tCaustics, mat2(0.70, 0.52, -0.52, 0.70)*q + vec2(0.37, 0.11), soft + 0.6).rgb;
  vec3 c = a*(0.62 + 0.38*b); return c*1.3/(1.0 + 0.3*c);                                // bright lines, but never brighter than the figures crossing them
}`;
export const tankPatch: Patch = {
  key: 'tank2', uniforms: TANK, fragPars: `uniform vec4 uTankK; uniform vec3 uTankAbs, uTankFill; float gTankIn = 0.0; ${PATH_GLSL} ${CAUSTIC_GLSL}`,
  fragNormal: /* glsl */`gTankIn = uTankK.w*step(abs(vWPos.x), ${f1(HX + 0.02)})*step(abs(vWPos.z), ${f1(HZ + 0.02)})*step(vWPos.y, uTankK.z); if (gTankIn > 0.0) gKeyMask *= mix(vec3(1.0), tankCaustic(vWPos), uTankK.x*mix(1.0, 0.35, texture2D(tWater, vWPos.xz*vec2(${(0.5 / HX).toFixed(6)}, ${(0.5 / HZ).toFixed(6)}) + 0.5).r));`,
  fragOut: /* glsl */`if (gTankIn > 0.0) { float t0_; vec3 fl_ = (viewMatrix*vec4(4.0, 11.0, -3.0, 1.0)).xyz + vViewPosition; float fd_ = length(fl_); outgoingLight += diffuseColor.rgb*uTankFill*(max(dot(normal, fl_/fd_), 0.0)*0.8 + 0.2)*smoothstep(25.0, 9.0, fd_)*smoothstep(1.0, 5.0, vWPos.y); outgoingLight *= exp(-uTankAbs*tankPath(cameraPosition, vWPos, t0_)); }`,
};

// ---------------------------------------------------------------- caustic map
class Caustics {
  readonly rt: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private mat: THREE.ShaderMaterial; private geo: THREE.InstancedBufferGeometry;
  constructor(size: number, cells: number) {
    this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.NoColorSpace, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 });
    this.rt.texture.name = 'tank-caustics';
    const pl = new THREE.PlaneGeometry(1.5, 1.5, Math.round(cells * 1.5), Math.round(cells * 1.5)); const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', pl.attributes.position); g.setIndex(pl.index); g.instanceCount = 3;
    this.mat = new THREE.ShaderMaterial({ name: 'tank-caustics', uniforms: WAVE_U, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: /* glsl */`${WAVE_GLSL} varying float vDet; varying vec3 vCh;
        void main(){ vec2 p = position.xy; float c = float(gl_InstanceID), F = 0.955 + 0.045*c; vec2 g = vec2(0.0); float xx = 0.0, xy = 0.0, yy = 0.0;
          for (int i = 0; i < ${WAVES}; i++) { vec4 w = uWv[i]; float a = dot(p, w.xy) + uPh[i] + uTime*w.w, s = sin(a)*w.z, k = cos(a)*w.z; g += w.xy*k; xx -= w.x*w.x*s; xy -= w.x*w.y*s; yy -= w.y*w.y*s; }
          vDet = (1.0 + F*xx)*(1.0 + F*yy) - F*F*xy*xy; vCh = vec3(c == 0.0, c == 1.0, c == 2.0); gl_Position = vec4((p + g*F)*2.0, 0.0, 1.0); }`,
      fragmentShader: /* glsl */`varying float vDet; varying vec3 vCh; void main(){ gl_FragColor = vec4(vCh*min(1.0/max(abs(vDet), 1e-3), 7.0), 0.0); }` });
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.scene.add(m); this.scene.matrixWorldAutoUpdate = false;
  }
  render = (r: THREE.WebGLRenderer): void => { const rt = r.getRenderTarget(), su = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(true, false, false); r.render(this.scene, this.cam); r.shadowMap.autoUpdate = su; r.setRenderTarget(rt); };
  dispose(): void { this.rt.dispose(); this.mat.dispose(); this.geo.dispose(); }
}

// ---------------------------------------------------------------- the water between things: haze and shafts
const VOL_V = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
function volume(steps: number): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ name: 'tank-volume', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { STEPS: steps },
    uniforms: { ...SUN_SHADOW_UNIFORMS, ...TANK, tCaustics: U.tCaustics, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uSunColor: U.uSunColor }, vertexShader: VOL_V,
    fragmentShader: /* glsl */`
      varying vec3 vW; uniform vec4 uTankK, uHazeK; uniform vec3 uHazeLo, uHazeHi, uSunColor; uniform sampler2D tCaustics, tOpaqueDepth; uniform vec2 uResolution, uCamNearFar; ${SUN_SHADOW_GLSL} ${PATH_GLSL}
      void main(){
        vec3 ro = cameraPosition, rd = normalize(vW - ro); float d = textureLod(tOpaqueDepth, gl_FragCoord.xy/uResolution, 0.0).r, z = uCamNearFar.x*uCamNearFar.y/(uCamNearFar.y - d*(uCamNearFar.y - uCamNearFar.x));
        vec3 fw = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float t1 = min(length(vW - ro), z/max(dot(rd, fw), 0.05)); vec3 p1 = ro + rd*t1; float t0, D = tankPath(ro, p1, t0); if (t1 <= t0 + 0.01) discard;
        float T = exp(-uHazeK.x*D), ym = clamp((ro.y + rd.y*mix(t0, t1, 0.6))/uTankK.z, 0.0, 1.0); vec3 S = mix(uHazeLo, uHazeHi, ym*ym*(3.0 - 2.0*ym))*(1.0 - T);
        // shafts: the caustic map is constant along the light, so the view ray becomes a line across it; long anisotropic taps integrate it without noise
        if (uHazeK.y > 0.001) {
          vec2 dr = uSunDir.xz/max(uSunDir.y, 0.42); float K = uTankK.y*0.20, ds = (min(t1, t0 + 62.0) - t0)/float(STEPS); vec2 dq = (rd.xz - dr*rd.y)*ds*K; float l = max(length(dq), 1e-5); vec2 pq = vec2(-dq.y, dq.x)/l*0.012; float s = 0.0;
          for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd*(t0 + (float(i) + 0.5)*ds); vec2 q = (p.xz + dr*(uTankK.z - p.y))*K;
            float c = textureGrad(tCaustics, q + uTime*0.0011, dq*1.15, pq).g, b = textureLod(tCaustics, q*0.31 + 0.4, 3.0).g; vec2 e = smoothstep(vec2(0.0), vec2(2.5, 2.5), vec2(${f1(HX)}, ${f1(HZ)}) - abs(p.xz));
            s += min(max(c*b - 0.72, 0.0), 1.6)*smoothstep(0.0, 9.0, t0 + (float(i) + 0.5)*ds)*sunShadowHard(p)*exp(-(uTankK.z - p.y)*uHazeK.z)*e.x*e.y; }
          float mu = dot(rd, uSunDir), sn = 1.0 - mu*mu; S += uSunColor*(s*ds*uHazeK.y*(0.25 + 0.75*sn)*(0.55 + 0.9*pow(0.5 + 0.5*mu, 3.0)))*mix(vec3(1.0), normalize(uHazeHi + 1e-4)*1.5, 0.55);
        }
        gl_FragColor = vec4(S, 1.0 - T);
      }` });
  const o = new THREE.Mesh(new THREE.BoxGeometry(HX * 2, SURFACE_Y - FLOOR, HZ * 2).translate(0, (SURFACE_Y + FLOOR) / 2, 0), m); o.renderOrder = -100; o.layers.set(LAYER.FX); o.frustumCulled = false; o.name = 'tank-volume'; return o;
}

// ---------------------------------------------------------------- the surface
function surface(ssr: number): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ name: 'tank-surface', side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { STEPS: ssr },
    uniforms: { ...WAVE_U, ...TANK, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyTop: U.uSkyTop, uSkyMid: U.uSkyMid, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uReproj: U.uReproj, uCamNearFar: U.uCamNearFar, uNight: U.uNight }, vertexShader: VOL_V,
    fragmentShader: /* glsl */`
      varying vec3 vW; ${WAVE_GLSL} uniform vec4 uTankK, uHazeK; uniform vec3 uHazeLo, uHazeHi, uSunDir, uSunColor, uSkyTop, uSkyMid; uniform sampler2D tOpaque, tOpaqueDepth; uniform mat4 uReproj; uniform vec2 uCamNearFar; uniform float uNight; ${PATH_GLSL}
      float lz(vec2 uv){ float d = textureLod(tOpaqueDepth, uv, 0.0).r; return uCamNearFar.x*uCamNearFar.y/(uCamNearFar.y - d*(uCamNearFar.y - uCamNearFar.x)); }
      void main(){
        vec2 p = vW.xz*uTankK.y*0.38, g = vec2(0.0), h = vec2(0.0); float far = length(vW - cameraPosition);
        for (int i = 0; i < ${WAVES}; i++) { vec4 w = uWv[i]; g += w.xy*cos(dot(p, w.xy) + uPh[i] + uTime*w.w)*w.z; h += w.yx*vec2(1.0, -1.0)*cos(dot(p, w.yx*vec2(1.0, -1.0))*2.0 + uPh[i]*1.7 - uTime*w.w*1.5)*w.z*0.5; }
        vec2 s = (g + h*0.6)*1.15; vec3 rd = normalize(vW - cameraPosition);
        if (rd.y > 0.0) {                                                                // from below: Snell's window, and a trembling mirror round it
          s *= mix(1.0, 0.45, smoothstep(0.35, 0.05, rd.y)); vec3 N = normalize(vec3(-s.x, 1.0, -s.y)); float c = max(dot(rd, N), 0.0), k = 1.0 - 1.777*(1.0 - c*c);
          vec3 r = reflect(rd, -N); r.y = min(r.y, -0.02); r = normalize(r); vec3 mir = mix(uHazeHi, uHazeLo, clamp(-r.y*1.6, 0.0, 1.0)); float hit = 0.0, t = 0.8;
          for (int i = 0; i < STEPS; i++) { vec4 q = uReproj*vec4(vW + r*t, 1.0); vec2 uv = q.xy/q.w*0.5 + 0.5; if (q.w < 0.5 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break; float dz = q.w - lz(uv);
            if (dz > 0.0 && dz < 2.2 + t*0.25) { float a_; vec3 hp = vW + r*t; float T = exp(-uHazeK.x*1.3*tankPath(vW + r*0.05, hp, a_)); mir = mix(mir, textureLod(tOpaque, uv, 2.0).rgb*T + mir*(1.0 - T), 1.0); hit = 1.0; break; } t += 0.7 + t*0.22; }
          float F = 1.0; vec3 win = vec3(0.0); if (k > 0.0) { float ct = sqrt(k), rs = (1.333*c - ct)/(1.333*c + ct), rp = (c - 1.333*ct)/(c + 1.333*ct); F = 0.5*(rs*rs + rp*rp); vec3 tr = normalize(1.333*rd + (ct - 1.333*c)*N); float sun = max(dot(tr, uSunDir), 0.0); win = mix(uSkyMid, uSkyTop, tr.y)*0.9 + uSunColor*(0.10*pow(sun, 6.0) + 1.6*pow(sun, 90.0)); }
          vec3 col = mix(win, mir, F); gl_FragColor = vec4(col, 1.0); return;
        }
        // from above: nothing but what a grazing eye would see of it. The table must stay readable.
        vec3 N = normalize(vec3(-s.x*0.8, 1.0, -s.y*0.8)); float c = clamp(dot(-rd, N), 0.0, 1.0), F = 0.02 + 0.98*pow(1.0 - c, 5.0); vec3 r = reflect(rd, N); vec3 col = mix(vec3(0.05, 0.045, 0.04), uSkyMid*0.35, 0.5) + uSunColor*0.6*pow(max(dot(r, uSunDir), 0.0), 240.0);
        float rim = smoothstep(0.55, 0.0, min(${f1(HX)} - abs(vW.x), ${f1(HZ)} + vW.z)); F = clamp(F*0.8 + rim*0.16, 0.0, 0.8); gl_FragColor = vec4(col*F + rim*uHazeHi*0.35, F);
      }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2).translate(0, SURFACE_Y, 0), m); o.layers.set(LAYER.REFRACT); o.renderOrder = 5; o.name = 'tank-surface'; return o;
}

// ---------------------------------------------------------------- the side panes from inside: past the critical angle glass is a mirror, and the reef goes on
function mirrors(ssr: number): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ name: 'tank-mirror', side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { STEPS: ssr }, uniforms: { ...TANK, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uReproj: U.uReproj, uCamNearFar: U.uCamNearFar, tNoise: U.tNoise },
    vertexShader: 'varying vec3 vW, vN; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`varying vec3 vW, vN; uniform vec4 uHazeK; uniform vec3 uHazeLo, uHazeHi; uniform sampler2D tOpaque, tOpaqueDepth, tNoise; uniform mat4 uReproj; uniform vec2 uCamNearFar; ${PATH_GLSL}
      float lz(vec2 uv){ float d = textureLod(tOpaqueDepth, uv, 0.0).r; return uCamNearFar.x*uCamNearFar.y/(uCamNearFar.y - d*(uCamNearFar.y - uCamNearFar.x)); }
      void main(){ vec3 rd = normalize(vW - cameraPosition), N = normalize(vN); float c = dot(rd, N); if (c <= 0.0) discard; float k = 1.0 - 1.777*(1.0 - c*c), F = 1.0; if (k > 0.0) { float ct = sqrt(k), rs = (1.333*c - ct)/(1.333*c + ct), rp = (c - 1.333*ct)/(c + 1.333*ct); F = clamp(0.5*(rs*rs + rp*rp), 0.86, 1.0); }
        vec3 r = reflect(rd, N); float ym = clamp((vW.y + r.y*9.0)/17.0, 0.0, 1.0), wd = texture2D(tNoise, vec2(vW.z*0.045 + r.x*0.3, 0.2)).r*9.0 + texture2D(tNoise, vec2(vW.z*0.23, 0.6)).g*4.0; vec3 mir = mix(uHazeLo, uHazeHi, ym)*0.9; mir *= mix(0.55, 1.0, smoothstep(-0.8, 0.8, vW.y - wd)); float t = 0.7;
        if (uHazeK.w < 0.98) for (int i = 0; i < STEPS; i++) { vec4 q = uReproj*vec4(vW + r*t, 1.0); vec2 uv = q.xy/q.w*0.5 + 0.5; if (q.w < 0.5 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break; float dz = q.w - lz(uv); if (dz > 0.0 && dz < 1.6 + t*0.22) { float a_; vec3 hp = vW + r*t; float T = exp(-uHazeK.x*1.5*tankPath(vW + r*0.05, hp, a_)); vec2 e = smoothstep(vec2(0.0), vec2(0.06), min(uv, 1.0 - uv)); mir = mix(mir, textureLod(tOpaque, uv, 1.0).rgb*0.85, T*e.x*e.y*(1.0 - uHazeK.w)); break; } t += 0.6 + t*0.2; }
        gl_FragColor = vec4(mir*F, F); }` });
  const h = SURFACE_Y - FLOOR, y = FLOOR + h / 2, a = new THREE.PlaneGeometry(HZ * 2, h).rotateY(Math.PI / 2).translate(HX, y, 0), b = new THREE.PlaneGeometry(HZ * 2, h).rotateY(-Math.PI / 2).translate(-HX, y, 0); const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const x = a.attributes[k].array as Float32Array, z = b.attributes[k].array as Float32Array, o = new Float32Array(x.length + z.length); o.set(x); o.set(z, x.length); g.setAttribute(k, new THREE.BufferAttribute(o, 3)); } g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  const o = new THREE.Mesh(g, m); o.layers.set(LAYER.REFRACT); o.renderOrder = 4; o.name = 'tank-mirror'; o.frustumCulled = false; return o;
}

const ABS = new THREE.Vector3(0.026, 0.0035, 0.0045);
export interface Deep { group: THREE.Group; /** where the light should keep still: roads and plots */ calm(road: (x: number, z: number) => number, plot: (x: number, z: number) => number): void; update(air: AirState): void; dispose(): void }
export function buildDeep(engine: Engine): Deep {
  const q = engine.quality.name, low = q === 'low'; const ca = new Caustics(low ? 256 : 512, low ? 40 : 92); engine.preRender.add(ca.render);
  U.tCaustics.value = ca.rt.texture; U.uCausticsRect.value.set(0, 0, TILE, TILE); TANK.uTankK.value.w = 1;
  if (!GLOBAL_PATCHES.includes(tankPatch)) GLOBAL_PATCHES.push(tankPatch);
  const group = new THREE.Group(); group.name = 'deep'; group.userData.noFit = true; group.add(volume(low ? 4 : q === 'medium' ? 7 : 10), surface(low ? 6 : 14), mirrors(low ? 5 : 11)); let first = true;
  let mask: THREE.DataTexture | null = null;
  return {
    group,
    calm(road, plot) {   // travels in the still-water sampler, which nothing else needs down here (materials are short of samplers)
      const W = 240, H = 208, d = new Uint8Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = ((i + 0.5) / W * 2 - 1) * HX, z = ((j + 0.5) / H * 2 - 1) * HZ; d[(j * W + i) * 4] = 255 * Math.max(1 - smooth(-0.1, 0.9, road(x, z)), 1 - smooth(0, 0.8, plot(x, z))); }
      mask = new THREE.DataTexture(d, W, H); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true; U.tWater.value = mask;
    },
    update(a) {
      if (first) { first = false; refreshMaterials(engine.scene); }   // figures and towers may have been compiled for a drier diorama
      // the colour of the water is the colour of the light in it
      engine.camera.updateMatrixWorld(); const s = a.sunI*0.032, down = smooth(0.45, 0.72, engine.camera.matrixWorld.elements[9]); TANK.uHazeHi.value.copy(a.fogColor).multiply(a.skyTop).multiplyScalar(a.skyI*0.52); TANK.uHazeHi.value.r += a.fogColor.r*a.sunColor.r*s; TANK.uHazeHi.value.g += a.fogColor.g*a.sunColor.g*s; TANK.uHazeHi.value.b += a.fogColor.b*a.sunColor.b*s;
      TANK.uHazeLo.value.copy(a.fogColor).multiply(a.skyMid).multiplyScalar(a.skyI*0.40);
      // from the playing chair: less spectacle, more table. The water thins out, the net of light becomes a shimmer
      TANK.uHazeK.value.set((0.0125 + a.fogDensity * 2) * (1 - 0.66 * down), 0.0072 * a.rays * (1 - 0.8 * down), 0.055, down); TANK.uTankK.value.x = (0.66 - 0.04 * a.night) * (1 - 0.52 * down); TANK.uTankFill.value.set(a.sunColor.r, a.sunColor.g * 0.9, a.sunColor.b * 0.8).multiplyScalar(0.085 * a.sunI * (1 - a.night)); TANK.uTankAbs.value.copy(ABS).multiplyScalar(1 - 0.65 * down);
    },
    dispose() { engine.preRender.delete(ca.render); const i = GLOBAL_PATCHES.indexOf(tankPatch); if (i >= 0) GLOBAL_PATCHES.splice(i, 1); TANK.uTankK.value.w = 0; if (U.tCaustics.value === ca.rt.texture) U.tCaustics.value = BLACK_TEX; if (mask) { if (U.tWater.value === mask) U.tWater.value = BLACK_TEX; mask.dispose(); } ca.dispose(); group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); }); },
  };
}
