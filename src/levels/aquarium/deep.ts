/**
 * What makes this diorama wet. There is no water kit here: the whole scene is under the surface, so the light itself has to say so, in drawn shapes:
 *   a tile of distances to the lines of a slowly shifting net  →  the net of light on everything the sun reaches (a global material patch: one texture read, a line with a sharp edge at any distance)
 *   →  a veil of turquoise that grows with the water between you and the thing  →  a handful of broad beams  →  the surface, seen from below as bright cells round a window.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { AirState } from '@/render/atmo';
import { BLACK_TEX, LAYER, U } from '@/render/shared';
import { CEL_UNIFORMS } from '@/render/cel';
import { GLOBAL_PATCHES, type Patch } from '@/render/patch';
import { refreshMaterials } from '@/render/surface';
import { lerp, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { SURFACE_Y } from './land';

const f1 = (n: number): string => n.toFixed(3);
/** inside of the glass */
export const HX = 30.05, HZ = 26.05, FLOOR = -4;
/** one tile of the net in units, and how many meshes across it */
const TILE = 15, CELLS = 7;

/** uTankK: x strength of the net, y 1/tile, z surface height, w 1 while the tank exists. */
export const TANK = {
  uTankK: { value: new THREE.Vector4(1, 1 / TILE, SURFACE_Y, 0) },
  /** colours of the water: near the bottom, near the surface, and the brightest shape in it */
  uHazeLo: { value: new THREE.Color() }, uHazeHi: { value: new THREE.Color() }, uBeam: { value: new THREE.Color() },
  /** x density of the veil, y strength of the beams, z how far one sees before it begins, w 1 = seen from the playing chair */
  uHazeK: { value: new THREE.Vector4(0.014, 1, 0, 0) },
};
/** m.r = distance to the nearest line of the net in meshes, m.g = how thick the line wants to be here. netLine: the whole net; netLight: only where the water focuses, a white core in a paler halo. Edges one pixel wide. */
export const NET_GLSL = /* glsl */`
float netLight(vec2 m, float k){ float w = mix(-0.040, 0.080, smoothstep(0.05, 0.95, m.g))*k, a = max(fwidth(m.r)*0.8, 0.012); return 0.62*smoothstep(w + a, w - a, m.r) + 0.38*smoothstep(w*2.1 + a, w*2.1 - a, m.r)*step(0.0, w); }
float netLine(vec2 m, float k){ float w = mix(0.012, 0.105, m.g)*k, a = max(fwidth(m.r)*0.8, 0.012); return smoothstep(w + a, w - a, m.r); }`;
const PATH_GLSL = /* glsl */`
/** units of water between the eye and p */
float tankPath(vec3 eye, vec3 p, out float t0){
  vec3 d = p - eye; float L = max(length(d), 1e-3); d /= L; d += vec3(lessThan(abs(d), vec3(1e-5)))*1e-5;
  vec3 a = (vec3(${f1(-HX)}, ${f1(FLOOR)}, ${f1(-HZ)}) - eye)/d, b = (vec3(${f1(HX)}, ${f1(SURFACE_Y)}, ${f1(HZ)}) - eye)/d, n = min(a, b); t0 = clamp(max(max(n.x, n.y), n.z), 0.0, L); return L - t0;
}`;
export const tankPatch: Patch = {
  key: 'tank3', uniforms: { uTankK: TANK.uTankK }, fragPars: `uniform vec4 uTankK; ${NET_GLSL}`,
  // tCaustics and tWater are free down here (no water kit): the net and the map of places where it should keep quiet
  fragLight: /* glsl */`
    vec2 tq_ = (vWPos.xz + uSunDir.xz/max(uSunDir.y, 0.42)*(uTankK.z - vWPos.y))*uTankK.y; vec2 tm_ = texture2D(tCaustics, tq_).rg;
    if (uTankK.w > 0.5 && vWPos.y < uTankK.z && max(abs(vWPos.x) - ${f1(HX)}, abs(vWPos.z) - ${f1(HZ)}) < 0.0) {
      float calm_ = texture2D(tWater, vWPos.xz*vec2(${(0.5 / HX).toFixed(6)}, ${(0.5 / HZ).toFixed(6)}) + 0.5).r*step(vWPos.y, 6.0);
      float n_ = netLight(tm_, 1.0 - 0.55*calm_)*smoothstep(14.0, 6.0, vWPos.y); reflectedLight.directDiffuse += (diffuseColor.rgb*0.9 + 0.05)*uCelKey*vec3(0.92, 1.05, 1.02)*n_*gLit*uTankK.x*(1.0 - 0.45*calm_);
    }`,
};

// ---------------------------------------------------------------- the net
class Net {
  readonly rt: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private mat: THREE.ShaderMaterial; private geo = new THREE.PlaneGeometry(2, 2);
  constructor(size: number) {
    this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, format: THREE.RGFormat, colorSpace: THREE.NoColorSpace, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); this.rt.texture.name = 'tank-net';
    // every knot of the net goes round its own small ellipse at its own steady pace: nothing ever stops, turns or jumps
    const r = new Rng('aquarium-net'), d = new Float32Array(CELLS * CELLS * 4), e = new Float32Array(CELLS * CELLS * 4); for (let i = 0; i < CELLS * CELLS; i++) { d.set([r.range(0.34, 0.66), r.range(0.34, 0.66), r.range(0.14, 0.27), r.range(0.14, 0.27)], i * 4); e.set([r.next() * 6.2832, r.next() * 6.2832, r.range(0.32, 0.55) * r.sign(), 0], i * 4); }
    const tex = (a: Float32Array): THREE.DataTexture => { const t = new THREE.DataTexture(a, CELLS, CELLS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    this.mat = new THREE.ShaderMaterial({ name: 'tank-net', uniforms: { uTime: U.uTime, tA: { value: tex(d) }, tB: { value: tex(e) } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform float uTime; uniform highp sampler2D tA, tB; const float N = ${f1(CELLS)};
        vec2 knot(vec2 c){ ivec2 i = ivec2(mod(c, N)); vec4 a = texelFetch(tA, i, 0), b = texelFetch(tB, i, 0); float t = uTime*b.z; return c + a.xy + a.zw*vec2(sin(t + b.x), cos(t*0.83 + b.y)); }
        void main(){
          vec2 q = vUv*6.2831853, p = vUv*N + 0.16*vec2(sin(q.y*2.0 + uTime*0.21) + 0.5*sin(q.x*3.0 - q.y - uTime*0.17), sin(q.x*2.0 - uTime*0.19) + 0.5*sin(q.y*3.0 + q.x + uTime*0.23));
          vec2 c = floor(p), m = vec2(0.0); float best = 9.0;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = knot(c + vec2(i, j)) - p; float d = dot(k, k); if (d < best) { best = d; m = k; } }
          float s = 0.0; const float K = 13.0;                                                             // the corners of every mesh are round: the pull of all its edges is summed softly
          for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 k = knot(c + vec2(i, j)) - p, e = k - m; float l = dot(e, e); if (l > 1e-4) s += exp(-K*dot(0.5*(m + k), e*inversesqrt(l))); }
          float d = max(0.0, -log(max(s, 1e-6))/K + 0.03);
          float w = 0.5 + 0.28*sin(q.x + 2.0*q.y + uTime*0.13) + 0.22*sin(3.0*q.x - 2.0*q.y - uTime*0.16 + 1.7) + 0.20*sin(-4.0*q.x + 6.0*q.y + uTime*0.11) + 0.16*sin(7.0*q.x + 3.0*q.y - uTime*0.14);   // thick here, nearly gone there
          gl_FragColor = vec4(d, clamp(w, 0.0, 1.0), 0.0, 1.0);
        }` });
    const o = new THREE.Mesh(this.geo, this.mat); o.frustumCulled = false; this.scene.add(o); this.scene.matrixWorldAutoUpdate = false;
  }
  render = (r: THREE.WebGLRenderer): void => { const rt = r.getRenderTarget(), su = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.shadowMap.autoUpdate = su; r.setRenderTarget(rt); };
  dispose(): void { this.rt.dispose(); this.mat.uniforms.tA.value.dispose(); this.mat.uniforms.tB.value.dispose(); this.mat.dispose(); this.geo.dispose(); }
}

const PREMUL = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const VOL_V = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const DEPTH_GLSL = /* glsl */`uniform sampler2D tOpaqueDepth; uniform vec2 uResolution, uCamNearFar;
float sceneZ(){ float d = textureLod(tOpaqueDepth, gl_FragCoord.xy/uResolution, 0.0).r; return uCamNearFar.x*uCamNearFar.y/(uCamNearFar.y - d*(uCamNearFar.y - uCamNearFar.x)); }`;
const DEPTH_U = { tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar };

/** The veil: one read of the depth, so far things stand in clear layers of turquoise. */
function veil(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ ...PREMUL, name: 'tank-veil', side: THREE.BackSide, depthTest: false, uniforms: { ...TANK, ...DEPTH_U }, vertexShader: VOL_V,
    fragmentShader: /* glsl */`varying vec3 vW; uniform vec4 uTankK, uHazeK; uniform vec3 uHazeLo, uHazeHi; ${DEPTH_GLSL} ${PATH_GLSL}
      void main(){ vec3 ro = cameraPosition, rd = normalize(vW - ro), fw = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float t1 = min(length(vW - ro), sceneZ()/max(dot(rd, fw), 0.05)), t0, D = tankPath(ro, ro + rd*t1, t0); if (t1 <= t0 + 0.01) discard;
        float A = 1.0 - exp(-uHazeK.x*max(D - uHazeK.z, 0.0)), y = clamp((ro.y + rd.y*t1)/uTankK.z, 0.0, 1.0); gl_FragColor = vec4(mix(uHazeLo, uHazeHi, smoothstep(0.0, 0.8, y))*A, A); }` });
  const o = new THREE.Mesh(new THREE.BoxGeometry(HX * 2, SURFACE_Y - FLOOR, HZ * 2).translate(0, (SURFACE_Y + FLOOR) / 2, 0), m); o.renderOrder = -100; o.layers.set(LAYER.FX); o.frustumCulled = false; o.name = 'tank-veil'; return o;
}

/** Beams: broad slanted strips that always turn their flat side to the eye. Two tones, a clean edge, gone before they reach the sand. */
function beams(n: number): THREE.Mesh {
  const r = new Rng('aquarium-beams'), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1, 1, 1).translate(0, 0.5, 0); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); const at: number[] = [], sh: number[] = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; at.push((u * 2 - 1) * (HX - 5) + r.range(-1.5, 1.5), [-15, 3, -21, -7][i % 4] + r.range(-2, 2), r.range(1.1, 2.6), r.range(0.72, 1.0)); sh.push(r.next() * 6.2832, r.range(0.12, 0.24), r.range(0.45, 0.7), r.range(-0.2, 0.2)); }
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aSh', new THREE.InstancedBufferAttribute(new Float32Array(sh), 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ ...PREMUL, name: 'tank-beams', side: THREE.DoubleSide, uniforms: { ...TANK, ...DEPTH_U, uTime: U.uTime, uSunDir: U.uSunDir },
    vertexShader: /* glsl */`attribute vec4 aAt, aSh; uniform vec4 uTankK; uniform float uTime; uniform vec3 uSunDir; varying vec2 vP; varying vec4 vS;
      void main(){ vec3 ax = -normalize(vec3(uSunDir.x, max(uSunDir.y, 0.62), uSunDir.z)); float L = uTankK.z*aAt.w/-ax.y; vec3 top = vec3(aAt.x + 0.7*sin(uTime*aSh.y*0.6 + aSh.x*1.7), uTankK.z - 0.05, aAt.y), c = top + ax*L*position.y;
        vec3 side = normalize(cross(ax, c - cameraPosition)); vP = position.xy; vS = vec4(0.62 + 0.38*sin(uTime*aSh.y + aSh.x), aSh.z, aSh.w, 0.0); vec4 v = viewMatrix*vec4(c + side*position.x*aAt.z*(1.0 + 0.45*position.y), 1.0); vS.w = -v.z; gl_Position = projectionMatrix*v; }`,
    fragmentShader: /* glsl */`varying vec2 vP; varying vec4 vS; uniform vec3 uBeam; uniform vec4 uHazeK; ${DEPTH_GLSL}
      void main(){ float x = abs(vP.x), a = max(fwidth(vP.x), 0.004), core = smoothstep(vS.y + a, vS.y - a, abs(vP.x - vS.z)), k = (0.55 + 0.45*core)*smoothstep(1.0, 1.0 - 2.0*a, x);
        k *= smoothstep(0.0, 0.10, vP.y)*pow(1.0 - vP.y, 1.15)*vS.x*clamp((sceneZ() - vS.w)*0.5, 0.0, 1.0)*uHazeK.y; if (k < 0.002) discard; gl_FragColor = vec4(uBeam*k, 0.0); }` });
  const o = new THREE.Mesh(g, m); o.layers.set(LAYER.FX); o.renderOrder = -90; o.frustumCulled = false; o.name = 'tank-beams'; return o;
}

/** The surface. From below: bright cells, a window where the light comes in, everything else a mirror of deep turquoise. From above: only its edge. */
function surface(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ ...PREMUL, name: 'tank-surface', side: THREE.DoubleSide, uniforms: { ...TANK, uSunDir: U.uSunDir, tNet: U.tCaustics }, vertexShader: VOL_V,
    fragmentShader: /* glsl */`varying vec3 vW; uniform vec4 uTankK, uHazeK; uniform vec3 uHazeLo, uHazeHi, uBeam, uSunDir; uniform sampler2D tNet; ${NET_GLSL}
      void main(){ vec3 rd = normalize(vW - cameraPosition); vec2 n1 = texture2D(tNet, vW.xz*uTankK.y*0.62).rg; float line = netLine(n1, 1.7), rim = min(${f1(HX)} - abs(vW.x), ${f1(HZ)} - abs(vW.z));
        if (rd.y > 0.0) {
          float up = rd.y + 0.10*(n1.r - 0.3), s = dot(normalize(rd + 0.10*vec3(n1.g - 0.5, 0.0, 0.3 - n1.r)), uSunDir), a = max(fwidth(up), 0.01), b = max(fwidth(s), 0.004);
          vec3 c = mix(uHazeHi*0.86, uHazeHi*1.12, smoothstep(0.24 - a, 0.24 + a, up)); c = mix(c, uHazeHi*1.12 + uBeam*0.55, smoothstep(0.62 - a, 0.62 + a, up)); c += uBeam*(line*mix(0.35, 0.9, smoothstep(0.1, 0.6, up)) + 1.2*smoothstep(0.93 - b, 0.93 + b, s) + 2.2*smoothstep(0.985 - b, 0.985 + b, s));
          float fade = smoothstep(0.02, 0.14, rd.y); gl_FragColor = vec4(mix(uHazeHi*0.95, c, fade), 1.0); return;
        }
        float front = smoothstep(4.0, 1.0, ${f1(HZ)} - vW.z)*uHazeK.w, e = (smoothstep(0.34, 0.26, rim)*0.75 + line*smoothstep(5.0, 0.5, rim)*0.30*(1.0 - 0.6*uHazeK.w))*(1.0 - front); gl_FragColor = vec4(uBeam*e*0.7, e*0.25); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2).translate(0, SURFACE_Y, 0), m); o.layers.set(LAYER.FX); o.renderOrder = 5; o.name = 'tank-surface'; return o;
}

export interface Deep { group: THREE.Group; /** where the light should keep still: on the plots; it is at its clearest on the road */ calm(road: (x: number, z: number) => number, plot: (x: number, z: number) => number): void; update(air: AirState): void; dispose(): void }
export function buildDeep(engine: Engine): Deep {
  const low = engine.quality.name === 'low', net = new Net(low ? 160 : 256); engine.preRender.add(net.render);
  U.tCaustics.value = net.rt.texture; U.uCausticsRect.value.set(0, 0, TILE, TILE); TANK.uTankK.value.w = 1; if (!GLOBAL_PATCHES.includes(tankPatch)) GLOBAL_PATCHES.push(tankPatch);
  const group = new THREE.Group(); group.name = 'deep'; group.userData.noFit = true; group.add(veil(), beams(low ? 6 : 10), surface()); let first = true, mask: THREE.DataTexture | null = null; const lum = (c: THREE.Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
  return {
    group,
    calm(road, plot) {
      const W = 240, H = 208, d = new Uint8Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = ((i + 0.5) / W * 2 - 1) * HX, z = ((j + 0.5) / H * 2 - 1) * HZ; d[(j * W + i) * 4] = 255 * Math.max(0.45 * smooth(-0.3, 0.3, road(x, z)), 1 - smooth(0, 0.8, plot(x, z))); }
      mask = new THREE.DataTexture(d, W, H); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true; U.tWater.value = mask;
    },
    update(a) {
      if (first) { first = false; refreshMaterials(engine.scene); }   // figures and towers may have been compiled for a drier diorama
      // the water is as bright as a half-lit wall, in its own colour (the hour's `fog.color`); its beams have the colour of the light
      engine.camera.updateMatrixWorld(); const down = smooth(0.42, 0.70, engine.camera.matrixWorld.elements[9]), key = CEL_UNIFORMS.uCelKey.value, T = lum(key), hi = TANK.uHazeHi.value, lo = TANK.uHazeLo.value;
      hi.copy(a.fogColor).multiplyScalar(T * lerp(0.33, 0.45, down) / Math.max(1e-3, lum(a.fogColor))); lo.copy(hi).multiplyScalar(0.58); lo.b *= 1.12; lo.r *= 0.7; TANK.uBeam.value.copy(key).lerp(hi, 0.35);
      TANK.uHazeK.value.set((0.0115 + a.fogDensity) * (1 - 0.40 * down), 0.30 * (1 - 0.75 * down) * (1 - 0.35 * a.night), lerp(12, 14, down), down); TANK.uTankK.value.x = (0.86 - 0.36 * a.night) * (1 - 0.10 * down);
    },
    dispose() { engine.preRender.delete(net.render); const i = GLOBAL_PATCHES.indexOf(tankPatch); if (i >= 0) GLOBAL_PATCHES.splice(i, 1); TANK.uTankK.value.w = 0; if (U.tCaustics.value === net.rt.texture) U.tCaustics.value = BLACK_TEX; if (mask) { if (U.tWater.value === mask) U.tWater.value = BLACK_TEX; mask.dispose(); } net.dispose(); group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
  };
}
