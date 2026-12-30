/** The furnace. It has a face because the smith gave it one, and opinions because it has had the job for a long time. The flame in the pot on its lip is the Lamp. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U, setLayer } from '@/render/shared';
import { Motes } from '@/render/water';
import { ball, beam, box, chain, cyl, lathe, prism, ring, tube, xform, type Batch, type Built, type V2, type V3 } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { LAMP, PLACES as P, ground } from './land';

const GREEN = '#6fb39c', IRON = '#6a686f', BRICK = '#b0725a', FIRE = '#ff7a24';
const R0 = 3.55, KZ = 0.66; // the kiln is an egg, flattened front to back
/** kiln profile: radius at height */
const prof: V2[] = [[3.75, 0], [3.8, 0.8], [3.72, 1.8], [3.55, 2.8], [3.2, 3.9], [2.65, 4.9], [1.95, 5.7], [1.15, 6.25], [0.75, 6.45]];
const rad = (y: number): number => { let i = 0; while (i < prof.length - 2 && prof[i + 1][1] < y) i++; const [a, u] = prof[i], [b, v] = prof[i + 1]; return lerp(a, b, clamp01((y - u) / (v - u))); };
/** point on the kiln's front: x across, y up → z of the skin and pitch of the surface */
const skin = (x: number, y: number): { z: number; pitch: number; yaw: number } => { const r = rad(y), z = Math.sqrt(Math.max(0.01, r * r - x * x)) * KZ, dz = (Math.sqrt(Math.max(0.01, rad(y + 0.2) ** 2 - x * x)) * KZ - z) / 0.2; return { z, pitch: Math.atan2(dz, 1), yaw: Math.atan2(x * KZ, Math.sqrt(Math.max(0.05, r * r - x * x))) }; };

export interface Furnace { update(dt: number, t: number, heat: number, day: number): void; lamp(hp: number, hitAge: number): void; dispose(): void }
export function buildFurnace(b: Batch): (built: Built, engine: Engine) => Furnace {
  const F = P.furnace, g = ground(F.x, F.z + 1.5) - 0.05; const S = { hp: 1, hit: 99, blink: 0, next: 2, breath: 0, hot: 1, lid: 0.25 };
  const eyeY = 4.15, eyeX = 1.22; const EY = skin(eyeX, eyeY);
  b.at([F.x, g, F.z], F.rot, () => {
    // hearth and kiln
    b.add(box(8.6, 0.55, 5.6, { bevel: 0.1 }), 'granite', { at: [0, 0.12, 0.2], color: '#8f8994' }); b.add(box(7.6, 0.4, 5.0, { bevel: 0.08 }), 'granite', { at: [0, 0.55, 0.05], color: '#a09aa6' });
    const Y = 0.62; b.at([0, Y, 0], () => {
      b.add(lathe(Array.from({ length: 33 }, (_, k): V2 => [rad(k * 0.2) - 0.09, k * 0.2]), 64, { bevel: 0, crease: 180 }).scale(1, 1, KZ).warp((p) => { if (p[2] > 1.2 && p[1] > 0.95 && Math.abs(p[0]) < 1.55 && p[1] - 1.05 < Math.sqrt(Math.max(0, 1 - (p[0] / 1.6) ** 2)) * 1.2) p[2] -= 1.2; }).smooth(50), 'mortar', { color: '#5a463f' });
      // laid brick by brick round everything that can be seen
      const RH = 0.285, tones = ['#b0705a', '#a8644c', '#bd7f64', '#9a5a48', '#c48d6e', '#8a5548']; for (let j = 0; j * RH < 6.2; j++) { const y = 0.14 + j * RH, r = rad(y), r2 = rad(y + 0.14), n = Math.max(10, Math.round((r * 5.35) / 0.66)); for (let k = 0; k < n; k++) { const a = ((k + (j & 1) * 0.5) / n) * Math.PI * 2; if (Math.cos(a) < -0.35) continue; const x = Math.sin(a) * r, z = Math.cos(a) * r * KZ, nx = Math.sin(a) * KZ, nz = Math.cos(a); if (z > 1.2 && Math.abs(x) < 1.66 && y > 0.85 && y - 1.05 < Math.sqrt(Math.max(0, 1 - (x / 1.7) ** 2)) * 1.3) continue;
        const L = Math.hypot(Math.cos(a) * r, Math.sin(a) * r * KZ) * ((Math.PI * 2) / n); b.add(box(L - 0.045, RH - 0.045, 0.26, { bevel: 0.035, skip: ['-z'] }), 'brick', { at: [x, y, z], rot: [Math.atan2((r2 - r) * Math.hypot(Math.sin(a), Math.cos(a) * KZ), 0.14) + b.rng.range(-0.02, 0.02), Math.atan2(nx, nz), 0], color: b.rng.pick(tones), jitter: 0.12, tex: 0.8 }); } }
      // iron straps, bolted
      for (const y of [0.35, 2.72, 5.35]) { const r = rad(y) + 0.07; b.add(lathe([[r + 0.02, -0.17], [r + 0.08, -0.15], [r + 0.05, 0.15], [r - 0.02, 0.17]], 44, { bevel: 0 }).scale(1, 1, KZ + 0.012), 'iron', { at: [0, y, 0], color: IRON }); for (let k = -4; k <= 4; k++) { const a = k * 0.3; b.add(ball(0.08, 6), 'brass', { at: [Math.sin(a) * (r + 0.08), y, Math.cos(a) * (r + 0.08) * (KZ + 0.012)] }); } }
      // ------------------------------------------------ mouth: an arch of firebrick with an iron lip
      const mw = 1.55, my = 1.05, mh = 1.15, zf = 2.42;
      for (let k = 0; k <= 12; k++) { const a = Math.PI * (k / 12), x = Math.cos(a) * (mw + 0.24), y = my + Math.sin(a) * (mh + 0.22); b.add(box(0.46, 0.34, 0.95, { bevel: 0.05 }), 'brick', { at: [x, y, zf - 0.28 - Math.abs(x) * 0.13], rot: [0, 0, a], color: k % 2 ? '#c98a62' : '#b87650' }); }
      b.add(prism([[-mw, -0.62], [mw, -0.62], [mw, 0], [-mw, 0]], 0.05, { bevel: 0.01 }), 'iron', { at: [0, my - 0.08, zf], color: IRON });
      b.add(box(mw * 2, mh * 1.0, 0.1), 'coal', { at: [0, my + 0.5, zf - 1.05], color: '#140c0a' });
      for (let k = 0; k < 16; k++) { const a = b.rng.next(), x = (b.rng.next() * 2 - 1) * 1.35; b.add(ball(0.16 + 0.14 * a, 7), b.rng.next() < 0.55 ? 'glow.fire' : 'coal', { at: [x, my + 0.04 + b.rng.next() * 0.2 * (1.5 - Math.abs(x)), zf - 0.35 - b.rng.next() * 0.55], color: a < 0.5 ? '#ff6a1c' : '#ffa040' }); }
      // grate: a gap where a tooth used to be
      for (let k = -3; k <= 3; k++) { const x = k * 0.42, top = Math.sqrt(Math.max(0, 1 - (x / (mw + 0.05)) ** 2)) * mh; if (k === 2) continue; b.add(box(0.2, 0.52, 0.2, { taper: 0.7, grain: 'y' }), 'iron', { at: [x, my + top - 0.2, zf - 0.02 - Math.abs(x) * 0.12], rot: [0.1, 0, Math.PI], color: '#8d8a92' }); }
      // the lip: an iron shelf on corbels, with the pot
      b.add(box(3.9, 0.3, 1.5, { bevel: 0.07 }), 'iron', { at: [0, my - 0.12, zf + 0.5], color: '#8f8c96' }); b.add(tube([[-1.95, my - 0.02, zf + 0.7], [-1.5, my, zf + 1.24], [0, my + 0.02, zf + 1.36], [1.5, my, zf + 1.24], [1.95, my - 0.02, zf + 0.7]], 0.1, { around: 8, seg: 16 }), 'copper.patina', { color: GREEN }); for (const x of [-1.45, 1.45]) b.add(beam([x, my - 0.3, zf + 0.75], [x, my - 0.95, zf - 0.2], 0.3, 0.3), 'iron', { color: IRON });
      // ------------------------------------------------ nose: a valve somebody turned once
      const N = skin(0, 3.0); b.at([0, 3.42, skin(0, 3.42).z], [-0.2, 0, 0], () => { b.add(cyl(0.44, 0.34, 0.34, 14).rot(Math.PI / 2, 0, 0), 'copper', { color: '#c98058' }); b.add(cyl(0.18, 0.18, 0.5, 10).rot(Math.PI / 2, 0, 0), 'brass', {}); b.at([0, 0, 0.54], () => { b.add(ring(0.4, 0.07, 22, 8).rot(Math.PI / 2, 0, 0), 'enamel', { color: '#c23a28' }); for (let k = 0; k < 5; k++) b.add(beam([0, 0, 0], [Math.cos(k * 1.257) * 0.4, Math.sin(k * 1.257) * 0.4, 0], 0.06, 0.06), 'enamel', { color: '#c23a28' }); b.add(ball(0.12, 10), 'brass', {}); }); });
      // moustache: two copper pipes, waxed
      for (const s of [-1, 1]) b.add(tube([[s * 0.2, 2.62, N.z + 0.36], [s * 0.9, 2.42, 2.62], [s * 1.75, 2.38, 2.35], [s * 2.45, 2.75, 1.95], [s * 2.75, 3.2, 1.75], [s * 2.6, 3.5, 1.8], [s * 2.38, 3.36, 1.98]], (q) => 0.19 - 0.11 * q * q, { around: 10, seg: 26 }), 'copper', { color: '#d08a5e' });
      // brows: one of them is raised
      for (const s of [-1, 1]) { const up = s > 0 ? 0.32 : 0.02; b.add(tube([[s * 0.38, eyeY + 0.72 + up * 0.4, skin(0.38, eyeY + 0.75).z + 0.22], [s * 1.2, eyeY + 1.0 + up, skin(1.2, eyeY + 1.0).z + 0.26], [s * 2.05, eyeY + 0.55 + up * 0.7, skin(2.05, eyeY + 0.5).z + 0.2]], (q) => 0.24 - 0.12 * Math.abs(q * 2 - 0.7), { around: 8, seg: 14 }), 'copper.patina', { color: GREEN }); }
      // eye sockets
      for (const s of [-1, 1]) b.at([s * eyeX, eyeY, EY.z], [EY.pitch * 0.55 - 0.02, s * EY.yaw * 0.55, 0], () => { b.add(cyl(0.74, 0.66, 0.42, 26).rot(Math.PI / 2, 0, 0).move(0, 0, -0.22), 'iron', { color: '#77747c' }); b.add(ring(0.6, 0.1, 28, 8).rot(Math.PI / 2, 0, 0), 'brass', { at: [0, 0, 0.22] }); for (let k = 0; k < 8; k++) b.add(ball(0.045, 6), 'brass', { at: [Math.cos(k * 0.785) * 0.7, Math.sin(k * 0.785) * 0.7, 0.18] }); });
      // cap, stovepipe with a bend in it, and a hat
      b.add(lathe([[0.98, 0], [1.02, 0.12], [0.8, 0.34], [0.62, 0.42], [0.58, 0.7]], 24), 'copper.patina', { at: [0, 6.2, 0], color: GREEN });
      b.add(tube([[0, 6.7, 0], [0, 7.5, 0], [0.1, 7.85, -0.05], [0.62, 8.15, -0.2], [0.78, 8.5, -0.25], [0.78, 9.1, -0.25]], 0.46, { around: 16, seg: 22 }), 'iron', { color: '#77747c' }); for (const [x, y, r] of [[0, 7.15, 0], [0.32, 7.97, -0.9], [0.78, 8.8, 0]]) b.add(ring(0.48, 0.07, 22, 6).rot(0, 0, r), 'brass', { at: [x, y, -0.1] });
      b.add(lathe([[0.72, 0], [0.66, 0.1], [0, 0.42]], 20), 'copper.patina', { at: [0.78, 9.35, -0.25], color: GREEN }); for (let k = 0; k < 4; k++) b.add(cyl(0.035, 0.035, 0.34, 5), 'iron', { at: [0.78 + Math.sin(k * 1.57) * 0.42, 9.06, -0.25 + Math.cos(k * 1.57) * 0.42] }); b.anchor('smoke', [0.78, 9.4, -0.25]);
      // ears: bellows
      for (const s of [-1, 1]) { b.add(tube([[s * 3.2, 2.0, 0.9], [s * 3.9, 1.9, 0.9], [s * 4.1, 2.3, 0.7]], 0.2, { around: 10 }), 'copper', { color: '#c98058' }); b.add(beam([s * 4.05, 0.2, 0.2], [s * 4.05, 1.5, 0.2], 0.3, 0.3), 'wood.rough', { color: '#9a7650' });
        b.node('bellows' + (s > 0 ? 'R' : 'L'), [s * 4.02, 2.35, 0.55], [0, s * 0.5, s * -0.16], (n) => { n.add(prism([[-0.75, -0.6], [0.75, -0.6], [0.5, 0.75], [0, 1.0], [-0.5, 0.75]], 0.14, { bevel: 0.03 }), 'wood.varnish', { color: '#a5653a' }); const f: V2[] = []; for (let k = 0; k <= 10; k++) f.push([k % 2 ? 0.52 : 0.68, 0.14 + k * 0.075]); n.add(lathe(f, 22, { bevel: 0, crease: 30 }), 'leather', { color: '#8a4a34' }); n.add(prism([[-0.75, -0.6], [0.75, -0.6], [0.5, 0.75], [0, 1.0], [-0.5, 0.75]], 0.14, { bevel: 0.03 }), 'wood.varnish', { at: [0, 0.9, 0], color: '#a5653a' }); n.add(ball(0.13, 8), 'brass', { at: [0, 1.1, 0] }); }, (o) => { o.scale.y = 0.72 + 0.34 * (s > 0 ? S.breath : 1 - S.breath); }); }
      // eyelids: half shells of iron
      for (const s of [-1, 1]) b.node('lid' + (s > 0 ? 'R' : 'L'), [s * eyeX, eyeY, EY.z + 0.06], [EY.pitch * 0.55 - 0.02, s * EY.yaw * 0.55, 0], (n) => n.add(lathe([[0.62, 0], [0.6, 0.18], [0.5, 0.38], [0.3, 0.54], [0, 0.6]], 24, { bevel: 0, crease: 180, arc: Math.PI, start: -Math.PI / 2 }).rot(0, 0, 0), 'copper.patina', { color: '#5c9a86' }));
      b.anchor('mouth', [0, my + 0.4, zf]); b.anchor('eyeL', [-eyeX, eyeY, EY.z + 0.2]); b.anchor('eyeR', [eyeX, eyeY, EY.z + 0.2]);
    });
    // coal scuttle, shovel, and a stack of ingots warming their feet
    b.at([-3.1, 0.8, 2.9], 0.5, () => { b.add(lathe([[0.34, 0], [0.5, 0.5], [0.56, 0.52], [0.5, 0.56], [0.4, 0.3], [0, 0.3]], 14), 'copper', { color: '#c98058' }); for (let k = 0; k < 9; k++) b.add(ball(0.13 + b.rng.next() * 0.06, 6), 'coal', { at: [b.rng.range(-0.28, 0.28), 0.46 + b.rng.next() * 0.1, b.rng.range(-0.28, 0.28)] }); b.add(tube([[0.1, 0.45, 0], [0.7, 1.2, -0.2]], 0.04, { around: 6 }), 'wood.rough'); });
  });
  // the crucible stands on the lip, exactly under the flame
  const py = LAMP.y - 1.02; b.at([LAMP.x, py, LAMP.z], () => { b.add(lathe([[0.36, 0], [0.42, 0.04], [0.62, 0.45], [0.7, 0.86], [0.76, 0.9], [0.72, 0.98], [0.62, 0.92], [0.55, 0.7], [0, 0.66]], 24, { bevel: 0.015 }), 'granite', { color: '#cfc8c4' }); b.add(ring(0.69, 0.06, 26, 8), 'brass.polished', { at: [0, 0.62, 0] }); for (const s of [-1, 1]) b.add(ring(0.14, 0.045, 14, 6).rot(Math.PI / 2, Math.PI / 2, 0), 'brass', { at: [s * 0.78, 0.6, 0] }); b.add(lathe([[0, 0.8], [0.6, 0.82]], 20, { bevel: 0 }), 'glow.fire', { color: '#ffd9a0' }); });

  return (built, engine) => {
    const bin: { dispose(): void }[] = []; const inv = new THREE.Matrix4(); void inv; const frame = xform([F.x, g + 0.62, F.z], F.rot);
    // mica eyes with a pupil that looks at whatever is on the road
    const eyeMat = new THREE.ShaderMaterial({ name: 'mica', uniforms: { uTime: U.uTime, uLook: { value: new THREE.Vector2() }, uHeat: { value: 1 }, uAng: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
      fragmentShader: /* glsl */`varying vec2 q; uniform float uTime, uHeat, uAng; uniform vec2 uLook; void main(){ float r = length(q)/0.56; vec2 p = q - uLook*0.19; float pr = length(p*vec2(1.0, 0.92)); float fl = 0.85 + 0.10*sin(uTime*7.0 + q.y*6.0) + 0.05*sin(uTime*17.0 + q.x*9.0);
        vec3 c = mix(vec3(3.4, 1.25, 0.24), vec3(1.5, 0.28, 0.03), smoothstep(0.1, 1.0, r + 0.10*sin(q.y*14.0 + uTime*2.0))); c = mix(c, vec3(2.6, 0.18, 0.02), uAng*0.7); c *= fl*uHeat; float iris = smoothstep(0.30, 0.26, pr); c = mix(c, vec3(5.5, 3.6, 1.5)*uHeat, iris*smoothstep(0.17, 0.28, pr)); c = mix(c, vec3(0.012, 0.006, 0.004), smoothstep(0.185, 0.165, pr)); c += vec3(0.9)*smoothstep(0.07, 0.04, length(q - vec2(-0.15, 0.19))); gl_FragColor = vec4(c, 1.0); }` });
    const eg = new THREE.CircleGeometry(0.58, 32); bin.push(eyeMat, eg); for (const s of [-1, 1]) { const m = new THREE.Mesh(eg, eyeMat); m.applyMatrix4(frame.clone().multiply(xform([s * eyeX, eyeY, EY.z], [EY.pitch * 0.55 - 0.02, s * EY.yaw * 0.55, 0])).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.215))); built.group.add(m); }
    // fire in the mouth
    const flameMat = (pale: number): THREE.ShaderMaterial => new THREE.ShaderMaterial({ name: 'forge-flame', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, tN: U.tNoise, uK: { value: 1 }, uPale: { value: pale }, uHurt: { value: 0 }, uSeed: { value: pale * 3.7 } },
      vertexShader: /* glsl */`varying vec2 vUv; uniform float uPale; void main(){ vUv = uv; vec4 m;
        if (uPale > 0.5) { vec4 c = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); vec3 up = normalize((viewMatrix*vec4(0.0, 1.0, 0.0, 0.0)).xyz + vec3(0.0, 0.35, 0.0)); vec3 rt = normalize(cross(up, vec3(0.0, 0.0, 1.0))); m = c + vec4(rt*position.x + up*position.y + vec3(0.0, 0.0, 0.35), 0.0); } else m = modelViewMatrix*vec4(position, 1.0);
        gl_Position = projectionMatrix*m; }`,
      fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tN; uniform float uTime, uK, uPale, uHurt, uSeed; void main(){ vec2 p = vec2(vUv.x*2.0 - 1.0, vUv.y); float t = uTime;
        float n = texture2D(tN, vec2(p.x*0.12 + uSeed, p.y*0.14 - t*0.16)).r, n2 = texture2D(tN, vec2(p.x*0.30 - uSeed, p.y*0.26 - t*0.36)).g; p.x += (n - 0.5)*0.75*p.y + (n2 - 0.5)*0.22*p.y; 
        if (uPale > 0.5) { float h = p.y/max(0.05, uK*0.72), w = 0.60*pow(max(0.0, 1.0 - h), 0.72)*smoothstep(-0.04, 0.24, h + 0.05)*(0.92 + 0.22*(n2 - 0.5)); float d = abs(p.x)/max(w, 0.001); float a = smoothstep(1.0, 0.72, d)*step(h, 1.0); if (a < 0.004) discard;
          vec3 core = vec3(9.5, 7.2, 4.0), mid = vec3(5.6, 2.9, 0.75), rim = mix(vec3(0.25, 2.3, 1.7), vec3(3.4, 0.4, 0.05), uHurt); vec3 c = mix(core, mid, smoothstep(0.15, 0.75, d + h*0.5)); c = mix(c, rim, smoothstep(0.58, 0.92, d)*0.9); c *= 0.82 + 0.5*n2; c = mix(c, vec3(0.35, 1.5, 1.7), smoothstep(0.20, 0.0, h)*0.7*(1.0 - uHurt)); gl_FragColor = vec4(c*a, a*0.75); return; }
        float e = 1.0 - abs(p.x); float f = smoothstep(0.0, 0.5, e)*smoothstep(1.02, 0.25, p.y + (n2 - 0.5)*0.9 + (n - 0.5)*0.5); if (f < 0.004) discard; vec3 c = mix(vec3(2.6, 0.32, 0.03), vec3(9.0, 4.2, 0.9), f*f)*uK; gl_FragColor = vec4(c*f, f*0.6); }` });
    const mouthM = flameMat(0), mg = new THREE.PlaneGeometry(2.9, 1.35).translate(0, 0.62, 0); bin.push(mouthM, mg); for (const [dz, k] of [[-0.85, 1], [-0.45, 0.86]]) { const m = new THREE.Mesh(mg, mouthM); m.applyMatrix4(frame.clone().multiply(xform([0, 1.0, 2.42 + dz], [-0.12, 0, 0], k))); setLayer(m, LAYER.FX); built.group.add(m); }
    const lampM = flameMat(1), lg = new THREE.PlaneGeometry(1.9, 2.6).translate(0, 1.25, 0); bin.push(lampM, lg); const flame = new THREE.Mesh(lg, lampM); flame.position.set(LAMP.x, LAMP.y - 0.28, LAMP.z); flame.renderOrder = 4; setLayer(flame, LAYER.FX); built.group.add(flame);
    const lampL = engine.lights.add({ x: LAMP.x, y: LAMP.y + 0.9, z: LAMP.z + 0.7, color: '#ffe0b0', intensity: 14, radius: 12, night: 0, flicker: 0.06, priority: 4 }); const mouthL = engine.lights.add({ x: F.x, y: g + 1.35, z: F.z + 3.7, color: FIRE, intensity: 30, radius: 9, night: 0, flicker: 0.2, priority: 3 });
    const sm = built.anchors.smoke[0]; const smoke = new Motes(engine, { kind: 'steam', count: 26, from: sm, jitter: 0.12, vel: [0.12, 1.0, 0.1], spread: 0.18, life: 5, size: 1.0, opacity: 0.16, color: '#c9b8b4' }); const em = new Motes(engine, { kind: 'embers', count: 26, from: [LAMP.x, LAMP.y + 0.7, LAMP.z], jitter: 0.25, vel: [0, 1.3, 0.1], spread: 0.4, life: 2.2, size: 0.045, color: '#ffd8a0' }); built.group.add(smoke.object, em.object); bin.push(smoke, em);
    const lids = [built.nodes.lidL, built.nodes.lidR], base = lids.map((l) => l.quaternion.clone()), rx = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), look = eyeMat.uniforms.uLook.value as THREE.Vector2; let k = 1, air = 0;
    const white = new THREE.Color('#ffe0b0'), red = new THREE.Color('#ff6a3a');
    return {
      lamp(hp, age) { S.hp = hp; S.hit = age; }, dispose() { engine.lights.remove(lampL); engine.lights.remove(mouthL); for (const d of bin) d.dispose(); },
      update(dt, t, heat) {
        const hurt = S.hit < 1.1 ? 1 - S.hit / 1.1 : 0; air += dt * (0.9 + 0.9 * heat + 2.5 * hurt); S.breath = 0.5 + 0.5 * Math.sin(air); S.next -= dt; if (S.next < 0) { S.next = 2.2 + ((Math.sin(t * 91.7) * 43758.5) % 1 + 1) % 1 * 4.5; S.blink = 1; } S.blink = Math.max(0, S.blink - dt * 4.6);
        // sleepy by night, wide awake at noon, cross when somebody chews on the Lamp
        const lid = lerp(0.62, 0.12, heat) + 0.18 * (1 - S.hp); S.lid = damp(S.lid, hurt > 0 ? 0.05 : lid, 7, dt); const shut = Math.max(S.lid, S.blink > 0 ? Math.sin(S.blink * Math.PI) : 0);
        for (let i = 0; i < 2; i++) lids[i].quaternion.copy(base[i]).multiply(rx.setFromAxisAngle(X, lerp(-0.55, 1.45, clamp01(shut)))); void smooth;
        look.set(Math.sin(t * 0.31) * 0.7 - 0.25 + 0.3 * Math.sin(t * 0.83), -0.45 + 0.35 * Math.sin(t * 0.47)); if (hurt > 0) look.set(-0.05, -0.95);
        const m = eyeMat.uniforms; m.uHeat.value = lerp(0.5, 1.05, heat) * (0.55 + 0.45 * S.hp); m.uAng.value = damp(m.uAng.value as number, Math.max(hurt, (1 - S.hp) * 0.7), 6, dt);
        const flick = 1 + 0.05 * Math.sin(t * 11.3) + 0.04 * Math.sin(t * 17.9) - hurt * (0.4 + 0.3 * Math.sin(t * 47)); k = damp(k, lerp(0.42, 1, S.hp) * flick, 14, dt); const u = lampM.uniforms; u.uK.value = k; u.uHurt.value = damp(u.uHurt.value as number, Math.max(hurt, (1 - S.hp) * 0.55), 8, dt); lampL.intensity = 15 * k * k; lampL.color.copy(white).lerp(red, u.uHurt.value as number);
        mouthM.uniforms.uK.value = (0.45 + 0.7 * heat) * (0.9 + 0.2 * S.breath); mouthL.intensity = 5 + 8 * heat * (0.9 + 0.2 * S.breath); smoke.amount = 0.35 + 0.65 * heat;
      },
    };
  };
}
void chain; void R0; const _v: V3 = [0, 0, 0]; void _v;
