/** Things made of air and light: chimney smoke, the sweeping beam, gulls. Each is one draw call and allocates nothing per frame. */
import * as THREE from 'three';
import { patchMaterial, depthMaterialFor } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { damp, lerp, smooth } from '@/core/math';
import { turn } from '@/render/water/float';
import type { V3 } from '@/kit';

/** Wood smoke from a list of chimneys: soft puffs that rise, lean with the wind and thin out. All motion on the GPU. */
export function smoke(at: V3[], o: { puffs?: number; color?: string } = {}): THREE.Mesh {
  const n = o.puffs ?? 14, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(at.length * n * 4), s = new Float32Array(at.length * n); const R = new Rng('smoke'); at.forEach((p, i) => { for (let k = 0; k < n; k++) { a.set([p[0], p[1], p[2], (k + R.range(0, 0.7)) / n], (i * n + k) * 4); s[i * n + k] = R.next(); } });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 1)); g.instanceCount = at.length * n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uWind: U.uWind, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid, tNoise: U.tNoise, uSunDir: U.uSunDir, uTint: { value: new THREE.Color(o.color ?? '#e6e4e2') } },
    vertexShader: /* glsl */`attribute vec4 aO; attribute float aS; uniform float uTime; uniform vec4 uWind; varying vec2 vP; varying float vK, vS; varying vec3 vR;
      void main(){ float life = fract(aO.w + uTime*0.085*(0.9 + 0.2*aS)); vK = life; vS = aS; vP = position.xy; float w = uWind.z*(0.6 + 0.5*sin(uTime*0.6 + aO.x)); vec3 c = aO.xyz; float h = life*(3.4 - 1.5*uWind.z);
        c.y += h; c.xz += uWind.xy*w*pow(life, 1.45)*5.2; c.xz += 0.24*life*vec2(sin(uTime*0.9 + aS*20.0 + h*1.4), cos(uTime*0.75 + aS*31.0 + h*1.7)); float r = 0.13 + 0.72*pow(life, 0.8)*(0.8 + 0.4*aS); float ro = aS*6.283 + life*1.4*(aS - 0.5); vec2 q = mat2(cos(ro), sin(ro), -sin(ro), cos(ro))*position.xy;
        vec4 mv = viewMatrix*vec4(c, 1.0); mv.xy += q*r; vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*q.y; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uSunColor, uSkyMid, uSunDir, uTint; uniform sampler2D tNoise; varying vec2 vP; varying float vK, vS; varying vec3 vR;
      void main(){ float d = length(vP); if (d > 1.0) discard; vec4 n = texture2D(tNoise, vP*0.22 + vec2(vS*7.0, vS*3.0 - vK*0.35)); float body = smoothstep(1.0, 0.15, d + (n.r - 0.5)*0.9); float a = body*0.34*smoothstep(0.0, 0.07, vK)*pow(1.0 - vK, 1.6);
        vec3 N = normalize(vR + vec3(0.0, 0.001, 0.0)); float l = 0.55 + 0.45*dot(N, uSunDir); gl_FragColor = vec4(uTint*(uSunColor*l*0.26 + uSkyMid*0.62)*a, a); }` });
  const o3 = new THREE.Mesh(g, m); o3.frustumCulled = false; o3.layers.set(LAYER.FX); o3.name = 'smoke'; return o3;
}

/** Sea mist standing behind the set, for the low postcard angles only: from the play camera's height it fades away. */
export function mistBank(z: number, w: number, h: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(w, h, 24, 1); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) + h / 2 - 5, z + 0.007 * p.getX(i) ** 2 * 0.6); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uSkyMid: U.uSkyMid, uSunColor: U.uSunColor, tNoise: U.tNoise, uCam: U.uCamPos },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime; uniform vec3 uSkyMid, uSunColor, uCam; uniform sampler2D tNoise; varying vec2 vUv; varying vec3 vW;
      void main(){ vec2 p = vW.xy; float n = texture2D(tNoise, p*vec2(0.007, 0.018) + vec2(uTime*0.0016, 0.0)).r*0.65 + texture2D(tNoise, p*vec2(0.021, 0.05) - vec2(uTime*0.0027, 0.0)).g*0.35; float e = smoothstep(0.0, 0.28, vUv.x)*smoothstep(1.0, 0.72, vUv.x), top = smoothstep(1.0, 0.12, vUv.y + (n - 0.5)*0.55);
        float a = e*top*top*smoothstep(0.0, 0.1, vUv.y)*(0.45 + 0.9*n)*0.8*smoothstep(0.62, 0.3, normalize(uCam - vW).y); gl_FragColor = vec4((uSkyMid*0.8 + uSunColor*0.035)*a, a); }` });
  const o = new THREE.Mesh(g, m); o.name = 'mist'; o.layers.set(LAYER.FX); o.renderOrder = -5; o.userData.noFit = true; return o;
}

/** The lighthouse beam: two soft ribbons of lit haze turning with the optic, brighter in fog and when they sweep past the eye, plus the glare at the lens. */
export class Beam {
  readonly group = new THREE.Group(); private u = { uDir: { value: new THREE.Vector3(0, 0, 1) }, uO: { value: new THREE.Vector3() }, uK: { value: 0 }, uCol: { value: new THREE.Color('#ffe0ab') }, uCam: U.uCamPos, uTime: U.uTime, tNoise: U.tNoise, tDepth: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar };
  constructor(at: V3, length = 46) {
    this.u.uO.value.set(...at); const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
    const soft = /* glsl */`uniform sampler2D tDepth; uniform vec2 uRes, uNF; float eye(float d){ float z = d*2.0 - 1.0; return 2.0*uNF.x*uNF.y/(uNF.y + uNF.x - z*(uNF.y - uNF.x)); } float softK(float vz, float r){ return clamp((eye(texture2D(tDepth, gl_FragCoord.xy/uRes).r) - vz)/r, 0.0, 1.0); }`;
    // ribbons: x = along 0..1, y = across −1..1, z = which beam
    const N = 24, p: number[] = [], id: number[] = []; for (const s of [1, -1]) for (let i = 0; i <= N; i++) for (const y of [-1, 1]) p.push((i / N) ** 1.6, y, s); for (let q = 0; q < 2; q++) for (let i = 0; i < N; i++) { const a = q * (N + 1) * 2 + i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id);
    const beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...blend, side: THREE.DoubleSide, uniforms: this.u, vertexShader: /* glsl */`uniform vec3 uDir, uO, uCam; varying vec3 vW; varying float vX, vY, vZ, vR, vF;
      void main(){ vec3 D = normalize(uDir*position.z + vec3(0.0, -0.02, 0.0)); float x = 0.55 + position.x*${length.toFixed(1)}; vec3 P = uO + D*x; vec3 V = normalize(uCam - P); vec3 S = normalize(cross(D, V)); vR = 0.42 + x*0.052; P += S*position.y*vR*1.5; vW = P; vX = position.x; vY = position.y; float c = dot(D, V); vF = 0.35 + 2.6*pow(max(0.0, c), 5.0) + 0.5*(1.0 - abs(c)); vec4 mv = viewMatrix*vec4(P, 1.0); vZ = -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform vec3 uCol; uniform float uK, uTime; uniform sampler2D tNoise; varying vec3 vW; varying float vX, vY, vZ, vR, vF; ${soft}
      void main(){ float core = exp(-vY*vY*4.6) + 0.35*exp(-vY*vY*30.0); vec2 w = vec2(uTime*0.02, uTime*0.013); float haze = 0.45 + 1.1*texture2D(tNoise, vW.xz*0.035 + w).r*(0.5 + texture2D(tNoise, vW.xy*0.09 - w*1.7).g); float a = core*haze*vF*(1.0 - smoothstep(0.35, 1.0, vX))*0.75/(0.5 + vR*1.15)*softK(vZ, 1.2); gl_FragColor = vec4(uCol*uK*a, 1.0); }` })); beam.name = 'beam';
    const h = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...blend, uniforms: this.u, vertexShader: /* glsl */`uniform vec3 uO, uDir, uCam; varying vec2 vP; varying float vF, vZ; void main(){ vP = position.xy; vec3 V = normalize(uCam - uO); float c = abs(dot(normalize(uDir), normalize(vec3(V.x, 0.0, V.z)))); vF = 0.55 + 3.5*pow(c, 26.0); vec4 mv = viewMatrix*vec4(uO, 1.0); vZ = -mv.z; mv.xyz *= (vZ - 1.2)/vZ; mv.xy += position.xy*2.7; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform vec3 uCol; uniform float uK; varying vec2 vP; varying float vF, vZ; ${soft} void main(){ float d = length(vP); float a = pow(max(0.0, 1.0 - d), 3.6)*0.2 + 0.018*exp(-d*d*4.0)*(1.0 - d); a += exp(-abs(vP.y)*42.0)*pow(max(0.0, 1.0 - abs(vP.x)), 3.0)*0.16*vF; gl_FragColor = vec4(uCol*uK*max(0.0, a)*vF*softK(vZ - 1.4, 0.8), 1.0); }` })); h.name = 'glare';
    for (const m of [beam, h]) { m.frustumCulled = false; m.layers.set(LAYER.FX); m.renderOrder = 6; this.group.add(m); }
  }
  /** angle of the optic (yaw), strength 0..1, tint */
  update(yaw: number, k: number): void { this.u.uDir.value.set(Math.sin(yaw), 0, Math.cos(yaw)); this.u.uK.value = k; this.group.visible = k > 0.01; }
  get color(): THREE.Color { return this.u.uCol.value; }
  dispose(): void { this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); }); }
}

/** Herring gulls. Each circles on its own ellipse, now and then comes in to its perch, folds up, and is bored for a while. */
export class Gulls {
  readonly mesh: THREE.InstancedMesh; private a: THREE.InstancedBufferAttribute; private birds: { c: V3; rx: number; rz: number; w: number; ph: number; perch: V3 | null; yaw: number; cyc: number; off: number }[] = []; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private P = new THREE.Vector3(); private S = new THREE.Vector3(1, 1, 1); private last: THREE.Vector3[] = []; private head: { x: number; v: number }[] = [];
  constructor(perches: { at: V3; yaw: number }[], n: number, centres: V3[]) {
    const R = new Rng('gulls'); const g = gull(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aFly', this.a);
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), { key: 'cove-gull', vertexPars: 'attribute vec2 aFly; attribute float aWing;', vertexPos: /* glsl */`{ float s = sign(aWing), w = abs(aWing), flap = aFly.x, open = aFly.y; if (w > 0.001) { float a1 = flap*0.75*open + 0.12*open, a2 = (flap*0.55 - 0.32)*open; float inner = min(w, 0.42), outer = max(0.0, w - 0.42); vec2 q = vec2(cos(a1), sin(a1))*inner + vec2(cos(a1 + a2), sin(a1 + a2))*outer; vec3 fly = vec3(s*(0.05 + q.x), transformed.y + q.y, transformed.z - outer*0.35); vec3 fold = vec3(s*(0.085 + 0.012*w), transformed.y + 0.02 + transformed.z*0.25, transformed.z*0.55 - w*0.42 + 0.06); transformed = mix(fold, fly, open); } else if (transformed.y < -0.09) transformed.y = mix(transformed.y, -0.06, open); }` });
    this.mesh = new THREE.InstancedMesh(g, mat, n); this.mesh.customDepthMaterial = depthMaterialFor(mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.name = 'gulls';
    for (let i = 0; i < n; i++) { const p = perches[i]; const c = centres[i % centres.length]; this.birds.push({ c: [c[0] + R.range(-3, 3), c[1] + R.range(-1.5, 2.5), c[2] + R.range(-3, 3)], rx: R.range(4, 8.5), rz: R.range(3, 6.5), w: R.range(0.32, 0.5) * R.sign(), ph: R.range(0, 6.28), perch: p?.at ?? null, yaw: p?.yaw ?? 0, cyc: R.range(38, 70), off: R.range(0, 60) }); this.last.push(new THREE.Vector3()); this.head.push({ x: NaN, v: 0 }); }
  }
  update(dt: number, t: number): void {
    this.birds.forEach((b, i) => {
      const a = b.ph + t * b.w, x = b.c[0] + Math.sin(a) * b.rx, z = b.c[2] + Math.cos(a) * b.rz, y = b.c[1] + 0.8 * Math.sin(t * 0.37 + b.ph) + 0.5 * Math.sin(a * 2); let sit = 0; if (b.perch) { const c = ((t + b.off) % b.cyc) / b.cyc; sit = smooth(0.42, 0.52, c) * smooth(1.0, 0.94, c); }
      const P = this.P; if (b.perch) { const lift = Math.sin(Math.PI * sit) * 0.9; P.set(lerp(x, b.perch[0], sit), lerp(y, b.perch[1] + 0.15, sit) + lift * (sit < 0.999 ? 1 : 0), lerp(z, b.perch[2], sit)); } else P.set(x, y, z);
      const L = this.last[i], vx = P.x - L.x, vz = P.z - L.z, sp = Math.hypot(vx, vz); const H = this.head[i], goal = sit > 0.9 ? b.yaw + 0.35 * Math.sin(t * 0.3 + i * 2) * Math.max(0, Math.sin(t * 0.11 + i)) : sp > dt * 0.3 && dt > 0 ? Math.atan2(vx, vz) : a + (b.w > 0 ? Math.PI / 2 : -Math.PI / 2);
      // it turns on the wing instead of snapping round on its perch
      const head = H.x === H.x && dt > 0 ? turn(H, goal, 5, dt) : (H.x = goal); L.copy(P); const bank = -0.42 * Math.sign(b.w) * (1 - sit);
      this.E.set(sit > 0.9 ? -0.12 : 0.02 - 0.5 * Math.sin(Math.PI * sit), head, bank, 'YXZ'); this.mesh.setMatrixAt(i, this.M.compose(P, this.Q.setFromEuler(this.E), this.S));
      const busy = Math.max(smooth(0.1, 0.7, Math.sin(t * 0.55 + b.ph * 3)), smooth(0.05, 0.5, sit)); const open = sit > 0.985 ? 0 : 1; this.a.setXY(i, Math.sin(t * (7.5 + (i % 3)) + b.ph) * busy, damp(this.a.getY(i), open, 7, dt || 1));
    }); this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
/** ~250 triangles of gull, beak toward +Z. aWing: signed span position, 0 = body. */
function gull(): THREE.BufferGeometry {
  const P: number[] = [], C: number[] = [], W: number[] = [], I: number[] = []; const v = (x: number, y: number, z: number, c: THREE.Color, w = 0): number => { P.push(x, y, z); C.push(c.r, c.g, c.b); W.push(w); return W.length - 1; }; const white = new THREE.Color('#f5f3ee'), grey = new THREE.Color('#9aa3ad'), black = new THREE.Color('#22242a'), yel = new THREE.Color('#e8a522'), pink = new THREE.Color('#d99a80');
  const body: [number, number, number][] = [[-0.3, 0.012, 0.01], [-0.2, 0.05, 0.0], [-0.1, 0.085, -0.01], [0.02, 0.098, -0.012], [0.12, 0.078, 0.005], [0.18, 0.055, 0.03], [0.23, 0.058, 0.05], [0.28, 0.042, 0.052], [0.31, 0.016, 0.045], [0.4, 0.004, 0.032]], n = 10;
  const rows = body.map(([z, r, y], k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; const back = Math.cos(a) > 0.35 && k > 0 && k < 4; return v(Math.sin(a) * r, y + Math.cos(a) * r * 0.92, z, k >= 8 ? yel : back ? grey : white); })); for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][i], rows[k + 1][j], rows[k][j]); }
  { const a = v(-0.012, 0.012, -0.28, white), b = v(0.012, 0.012, -0.28, white), c = v(0.085, 0.01, -0.43, white), d = v(-0.085, 0.01, -0.43, white); I.push(a, d, c, a, c, b); } for (const s of [-1, 1]) { const a = v(s * 0.035, -0.08, 0.02, pink), b = v(s * 0.045, -0.08, 0.02, pink), c = v(s * 0.045, -0.155, 0.03, pink), d = v(s * 0.035, -0.155, 0.03, pink), e = v(s * 0.065, -0.155, 0.075, pink), f = v(s * 0.015, -0.155, 0.075, pink); I.push(a, b, c, a, c, d, d, c, e, d, e, f); const x = v(s * 0.049, 0.068, 0.255, black), y = v(s * 0.05, 0.056, 0.265, black), q = v(s * 0.051, 0.056, 0.247, black); I.push(x, y, q); }
  const sp = [0.0, 0.14, 0.28, 0.42, 0.58, 0.74, 0.88], lead = [0.1, 0.13, 0.15, 0.17, 0.12, 0.03, -0.09], ch = [0.2, 0.2, 0.19, 0.17, 0.145, 0.11, 0.02]; for (const s of [-1, 1]) { const r = sp.map((w, k) => { const tip = k >= 5; return [v(0, 0.035, lead[k], tip ? black : grey, s * Math.max(0.002, w)), v(0, 0.042, lead[k] - ch[k] * 0.45, tip ? black : grey, s * Math.max(0.002, w)), v(0, 0.03, lead[k] - ch[k], k === 6 ? white : tip ? black : white, s * Math.max(0.002, w))]; }); for (let k = 0; k < 6; k++) for (let j = 0; j < 2; j++) I.push(r[k][j], r[k + 1][j], r[k + 1][j + 1], r[k][j], r[k + 1][j + 1], r[k][j + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I);
  // normals from the spread pose
  const q = g.clone(), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (W[i]) p.setX(i, W[i]); q.computeVertexNormals(); g.setAttribute('normal', q.attributes.normal); return g;
}
