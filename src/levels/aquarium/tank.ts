/** The thing itself: a brass-framed glass tank from 1911, with a printed backdrop somebody taped to the outside of the back pane. */
import * as THREE from 'three';
import { Batch, box, ball, cyl, lathe, mat, rrect, sweep } from '@/kit';
import type { Geo, V2, V3 } from '@/kit/geo';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U, setLayer } from '@/render/shared';
import { damp, smooth } from '@/core/math';
import { TANK } from './deep';
import { FRAME_Y, SURFACE_Y } from './land';

const X = 30.35, Z = 26.35;
/** a kit material with something extra in the shader */
export function kitWith(...extra: Patch[]): THREE.MeshStandardMaterial {
  const src = mat('stone'); const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); patchMaterial(m, ...(src.userData.patches as Patch[]), ...extra);
  (m as unknown as { defaultAttributeValues?: object }).defaultAttributeValues = (src as unknown as { defaultAttributeValues?: object }).defaultAttributeValues; m.onBeforeRender = src.onBeforeRender; return m;
}
export const solidOf = (g: THREE.Object3D): THREE.Mesh | undefined => { let r: THREE.Mesh | undefined; g.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name === 'batch:solid') r ??= o as THREE.Mesh; }); return r; };

const rail = (a: V3, b: V3, w = 0.7, h = 0.8): Geo => { const p: V2[] = [[w / 2 - 0.1, -h / 2], [w / 2, -h / 2 + 0.1], [w / 2, -0.12], [w / 2 + 0.09, -0.02], [w / 2 + 0.09, 0.1], [w / 2, 0.2], [w / 2, h / 2 - 0.1], [w / 2 - 0.1, h / 2], [-w / 2 + 0.1, h / 2], [-w / 2, h / 2 - 0.1], [-w / 2, 0.2], [-w / 2 - 0.09, 0.1], [-w / 2 - 0.09, -0.02], [-w / 2, -0.12], [-w / 2, -h / 2 + 0.1], [-w / 2 + 0.1, -h / 2]]; return sweep(p, [a, b], { caps: true, smooth: false }); };

export interface Tank { group: THREE.Group; update(dt: number, cam: THREE.Camera, night: number): void; dispose(): void }
export function buildTank(baseY: number): Tank {
  const group = new THREE.Group(); group.name = 'tank'; const uFront = { value: 1 };
  const b = new Batch({ seed: 'tank', ground: null, ao: 0, jitter: 0.02 }), f = new Batch({ seed: 'tankfront', ground: null, ao: 0, jitter: 0.02, castShadow: false });
  const br = 'brass', top = FRAME_Y - 0.4;
  // the channel the panes stand in, bolted together at the corners
  const y0 = baseY + 0.42; b.add(rail([-X, y0, Z], [X, y0, Z], 0.62, 0.84), br); b.add(rail([-X, y0, -Z], [X, y0, -Z], 0.62, 0.84), br); b.add(rail([X, y0, Z], [X, y0, -Z], 0.62, 0.84), br); b.add(rail([-X, y0, Z], [-X, y0, -Z], 0.62, 0.84), br);
  // posts: angle brass outside, a turned bead up the corner
  const H = top - baseY; for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at([sx * X, baseY, sz * Z], 0, () => {
    b.add(box(0.86, H, 0.86, { bevel: 0.13 }), br, { at: [0, H / 2, 0] }); b.add(cyl(0.2, 0.2, H - 2.6, 10), 'brass.polished', { at: [sx * 0.42, 1.3, sz * 0.42] });
    for (const y of [0.2, H - 0.6]) b.add(box(1.2, 0.42, 1.2, { bevel: 0.1 }), br, { at: [0, y + 0.1, 0] });
    b.add(lathe([[0, 0], [0.62, 0], [0.62, 0.12], [0.42, 0.24], [0.3, 0.42], [0.34, 0.52], [0.2, 0.62], [0, 0.62]], 16), br, { at: [0, H + 0.36, 0] }); b.add(ball(0.42, 16), 'brass.polished', { at: [0, H + 1.28, 0] });
    for (const y of [0.3, H - 0.4]) { b.add(ball(0.09, 8), 'brass.polished', { at: [sx * 0.62, y, sz * 0.3] }); b.add(ball(0.09, 8), 'brass.polished', { at: [sx * 0.3, y, sz * 0.62] }); }
  });
  b.add(rail([-X, top, -Z], [X, top, -Z]), br); b.add(rail([X, top, Z], [X, top, -Z]), br); b.add(rail([-X, top, Z], [-X, top, -Z]), br); f.add(rail([-X + 0.4, top, Z], [X - 0.4, top, Z]), br);
  // a little gallery along the back rail: the 1911 catalogue called this one the Neptune
  for (let i = -13; i <= 13; i++) { const x = i * 2.15; b.add(cyl(0.07, 0.07, 0.7, 6), 'brass.polished', { at: [x, top + 0.4, -Z] }); b.add(ball(0.13, 8), 'brass.polished', { at: [x, top + 1.16, -Z] }); } b.add(box(56.2, 0.12, 0.14), br, { at: [0, top + 0.86, -Z] });
  const back = b.build(), front = f.build(); group.add(back.group, front.group);
  const fm = solidOf(front.group)!; fm.material = kitWith({ key: 'tankfront', uniforms: { uFront }, fragPars: 'uniform float uFront;', fragColor: 'if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > uFront) discard;' }); fm.castShadow = false;

  // ---- glass: seen for its edges, its reflections and its fingerprints
  const glass = new THREE.ShaderMaterial({ name: 'tank-glass', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uFront, tNoise: U.tNoise, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid, uNight: U.uNight, uHazeHi: TANK.uHazeHi, uY: { value: new THREE.Vector3(baseY, SURFACE_Y, FRAME_Y) } },
    vertexShader: /* glsl */`varying vec3 vW, vN; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying vec3 vW, vN; uniform sampler2D tNoise; uniform vec3 uSunColor, uSkyMid, uHazeHi, uY; uniform float uFront, uNight;
      void main(){ vec3 V = normalize(vW - cameraPosition), N = normalize(vN); float dn = dot(V, N); if (dn > 0.0) discard; float c = -dn, F = 0.035 + 0.965*pow(1.0 - c, 5.0); vec3 R = reflect(V, N);
        // the room in the glass: one tall window, somewhere behind whoever is looking
        float az = atan(R.x, R.z), win = smoothstep(0.17, 0.13, abs(az - 0.62))*smoothstep(0.02, 0.08, R.y)*smoothstep(0.62, 0.5, R.y); win *= 1.0 - 0.85*max(smoothstep(0.012, 0.004, abs(az - 0.62)), smoothstep(0.012, 0.004, abs(R.y - 0.3)));
        vec3 room = vec3(0.10, 0.075, 0.05) + (uSunColor*0.35 + uSkyMid*0.6)*win*1.6; float u = abs(N.x) > 0.5 ? vW.z : vW.x; vec2 q = vec2(u, vW.y);
        // algae that the magnet scraper never reached, and the line the water leaves
        float n = texture2D(tNoise, q*0.043).r*0.6 + texture2D(tNoise, q*0.21).a*0.4, ed = min(abs(u) > 0.0 ? (abs(N.x) > 0.5 ? 26.2 : 30.2) - abs(u) : 0.0, 9.0), low = vW.y - uY.x - 2.6; float al = smoothstep(0.35, 0.75, n + 0.45*smoothstep(1.8, 0.0, low) + 0.30*smoothstep(2.2, 0.0, ed) - 0.12)*0.20*smoothstep(uY.y, uY.y - 9.0, vW.y);
        float wl = smoothstep(0.16, 0.02, abs(vW.y - uY.y))*0.35, sm = smoothstep(0.62, 0.8, texture2D(tNoise, q*0.09 + 0.3).b)*0.02; float lit = (uSkyMid.g + uSunColor.g*0.18);
        vec3 col = room*F + vec3(0.16, 0.26, 0.07)*al*lit*0.5 + uHazeHi*wl + vec3(sm)*lit; float a = (F*0.9 + al + wl*0.4); float k = N.z > 0.5 ? uFront*0.75 + 0.25 : 1.0; gl_FragColor = vec4(col, a)*k; }` });
  const pane = (w: number, x: number, z: number, ry: number): void => { const h = FRAME_Y - 0.8 - baseY - 0.6, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, baseY + 0.7 + h / 2, z), glass); m.renderOrder = -60; group.add(m); setLayer(m, LAYER.FX); m.name = 'pane'; };
  pane(X * 2, 0, Z + 0.05, 0); pane(X * 2, 0, -Z - 0.05, Math.PI); pane(Z * 2, X + 0.05, 0, Math.PI / 2); pane(Z * 2, -X - 0.05, 0, -Math.PI / 2);

  // ---- the backdrop: four-colour print, by the metre
  const poster = new THREE.MeshStandardMaterial({ roughness: 0.55 }); const W = X * 2 - 0.9, HH = SURFACE_Y + 1.1 - baseY;
  patchMaterial(poster, { key: 'poster', uniforms: { tN: U.tNoise }, vertexPars: 'varying vec2 vP;', vertexPos: 'vP = uv;', fragPars: /* glsl */`varying vec2 vP; uniform sampler2D tN;
      float ridge(float x, float s, float a){ return a*(texture2D(tN, vec2(x*s, 0.37 + s)).r - 0.35) + a*0.25*(texture2D(tN, vec2(x*s*4.3, 0.71)).g - 0.5); }
      float stalk(vec2 p, float id, float w, float h){ float x = p.x - (id + 0.5 + 0.25*sin(id*7.1)) - 0.10*sin(p.y*7.0 + id*3.0)*p.y; float t = h*(0.55 + 0.45*fract(sin(id*12.9)*437.5)); float lf = 0.5 + 0.5*sin(p.y*46.0 + id*2.0 + step(0.0, x)*3.14); return smoothstep(1.0, 0.6, abs(x)/(w*(0.35 + lf*0.75)*(1.0 - 0.6*p.y/t)))*step(p.y, t); }`,
    fragColor: /* glsl */`
      vec2 p = vP; float rep = 0.5; vec2 q = vec2(mod(p.x, rep), p.y);                       // the pattern repeats: it is wallpaper
      vec3 c = mix(vec3(0.004, 0.050, 0.100), vec3(0.020, 0.210, 0.300), smoothstep(0.05, 0.95, p.y)); c = mix(c, vec3(0.16, 0.52, 0.56), smoothstep(0.55, 1.05, p.y + 0.22*sin(q.x*12.566 + 1.1)*0.5));
      float ray = 0.0; for (int i = 0; i < 4; i++) { float fi = float(i); float x0 = 0.06 + fi*0.125, w = 0.012 + 0.010*fract(fi*0.37); ray += smoothstep(w, 0.0, abs(q.x - x0 - (p.y - 1.0)*0.16)); } c += vec3(0.05, 0.16, 0.16)*ray*smoothstep(0.1, 1.0, p.y);
      float r1 = 0.34 + ridge(q.x, 2.0, 0.36), r2 = 0.22 + ridge(q.x + 0.3, 2.0, 0.34); vec3 far = vec3(0.016, 0.130, 0.190), mid = vec3(0.010, 0.080, 0.120);
      c = mix(c, far, smoothstep(0.012, 0.0, p.y - r1)); float k1 = 0.0; { vec2 s = vec2(q.x*26.0, p.y); float id = floor(s.x); k1 = stalk(vec2(s.x, p.y), id, 0.16, 0.80)*step(0.45, fract(sin(id*3.7)*91.7)); } c = mix(c, vec3(0.014, 0.120, 0.150), k1*0.75);
      c = mix(c, mid, smoothstep(0.010, 0.0, p.y - r2)); { vec2 s = vec2(q.x*16.0 + 0.4, p.y); float id = floor(s.x); c = mix(c, vec3(0.008, 0.070, 0.085), stalk(s, id, 0.20, 0.52)*step(0.5, fract(sin(id*5.3)*47.1))*0.9); }
      vec2 px = p*vec2(${(W * 5).toFixed(1)}, ${(HH * 5).toFixed(1)}); float fw = max(fwidth(px.x), fwidth(px.y)); mat2 a1 = mat2(0.966, 0.259, -0.259, 0.966); vec2 d1 = fract(a1*px) - 0.5, d2 = fract(px*mat2(0.707, 0.707, -0.707, 0.707)) - 0.5; float hk = smoothstep(0.7, 0.25, fw);
      c *= mix(1.0, 0.86 + 0.42*smoothstep(0.42, 0.24, length(d1)), hk); c.r *= mix(1.0, 0.75 + 0.6*smoothstep(0.4, 0.22, length(d2)), hk);              // printed in dots, if you get close enough
      float seam = smoothstep(0.0012, 0.0, abs(p.x - 0.5)); c = mix(c, c*0.4 + 0.02, seam*0.7); diffuseColor.rgb = c*1.5;`,
    fragEmissive: 'totalEmissiveRadiance += diffuseColor.rgb*(uSkyTop*0.55 + uSunColor*0.05);' } satisfies Patch);
  poster.userData.noWet = true;
  const pg = new THREE.PlaneGeometry(W, HH, 40, 20), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); const e = Math.max(0, (x - W / 2 + 5) / 5 + (y - HH / 2 + 3.4) / 3.4 - 1); pp.setXYZ(i, x - e * e * 1.5, y - e * e * 2.4, 0.02 + 2.1 * e * e * (1 - 0.25 * e)); }
  pg.computeVertexNormals(); const pm = new THREE.Mesh(pg, poster); pm.position.set(0, baseY + 0.8 + HH / 2, -Z + 0.55); pm.receiveShadow = true; pm.name = 'poster'; group.add(pm);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(W, HH).rotateY(Math.PI), new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.9 })); rear.position.copy(pm.position); rear.position.z -= 0.03; group.add(rear);
  const at = new THREE.Vector3(1e4, 0, 0);
  return {
    group,
    update(dt, cam, _night) {
      // the front rail steps aside when somebody leans over the tank to play
      cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, down = e[9]; const k = 1 - smooth(0.30, 0.46, down) * smooth(13, 18, e[13]); uFront.value = dt > 0.2 || Math.hypot(e[12] - at.x, e[13] - at.y, e[14] - at.z) > 4 ? k : damp(uFront.value, k, 7, dt); at.set(e[12], e[13], e[14]); front.group.visible = uFront.value > 0.01;
    },
    dispose() { back.dispose(); front.dispose(); glass.dispose(); poster.dispose(); (fm.material as THREE.Material).dispose(); },
  };
}
