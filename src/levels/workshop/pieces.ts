/** The pieces with a trick: moths under glass, spectacles that bend the page, a glue tube that can be stepped on, a spill of cobalt, a flame. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, lathe, mat, ring, tube, type V2, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { LAYER, U, setLayer } from '@/render/shared';
import { Motes } from '@/render/water';
import type { ArtContext } from '../types';
import { Sheet, label } from './labels';
import { ATLAS, CROSSING, PROPS, height, local, pageY } from './land';
import { LATIN, paintWings, type MothId } from './moths';
import { SANS, SERIF, canvas, hand, put, skin, texture } from './print';

const TAU = Math.PI * 2;
export interface Moving { update(dt: number, t: number): void }

// ------------------------------------------------------------------ specimens
export function specimens(ctx: ArtContext, group: THREE.Group, b: Batch, labels: Sheet): Moving {
  const D = PROPS.drawer, H = 1.15, rng = ctx.rng.fork('moths'), g = new THREE.Group(); g.position.set(D.x, 0, D.z); g.rotation.y = D.rot; group.add(g); const wings = new Sheet(1024, 1, { cut: true, rough: 0.85, side: THREE.DoubleSide }), Z = [-4.55, -2.0, 0.45, 2.75];
  b.at([D.x, 0, D.z], D.rot, () => {
    const W = D.hx * 2, L = D.hz * 2; b.add(box(W, 0.12, L), 'wood.varnish', { at: [0, 0.06, 0], color: '#5d321d' }); b.add(box(W - 0.5, 0.14, L - 0.5), 'cork', { at: [0, 0.2, 0], color: '#f0e8d6', wear: -1 });
    for (const e of [-1, 1]) { b.add(box(0.28, H, L, { bevel: 0.05 }), 'wood.varnish', { at: [e * (W / 2 - 0.14), H / 2, 0], color: '#6d3a20' }); b.add(box(W, H, 0.28, { bevel: 0.05 }), 'wood.varnish', { at: [0, H / 2, e * (L / 2 - 0.14)], color: '#6d3a20' }); for (const z of [-1, 1]) b.add(box(0.7, 0.03, 0.7, { bevel: 0.01 }), 'brass', { at: [e * (W / 2 - 0.36), H + 0.01, z * (L / 2 - 0.36)] }); }
    b.add(ring(0.34, 0.06, 20, 8, Math.PI), 'brass', { at: [0, 0.62, L / 2 + 0.02], rot: [-0.5, -Math.PI / 2, 0] }); for (const e of [-1, 1]) b.add(ball(0.1, 10), 'brass', { at: [e * 0.34, 0.62, L / 2 + 0.03] });
    for (const z of [...Z, 4.95]) { const x = z > 4 ? -0.9 : 0; b.add(cyl(0.02, 0.02, 0.75, 6), 'steel', { at: [x, 0.26, z - 0.1] }); b.add(ball(0.065, 9), 'coal', { at: [x, 0.98, z - 0.1] }); } // the last pin has nothing on it
  });
  const ids: MothId[] = ['fraxini', 'caja', 'pavonia', 'elpenor'], span = [2.15, 1.98, 2.0, 1.95], half: { m: THREE.Group; s: number }[] = [];
  const C: Record<MothId, [string, string]> = { fraxini: ['#8f8d8a', '#4b4a4c'], caja: ['#c4502a', '#3a2016'], pavonia: ['#9a8f88', '#57423d'], elpenor: ['#8f8b45', '#c25a78'], atropos: ['#b98a45', '#221a16'] };
  ids.forEach((id, i) => {
    const z = Z[i], w = span[i], y = 0.6, a = wings.area(500, 350, (c) => paintWings(c, id, 5, false)); const wing = (s: number) => (u: number, v: number): V3 => [s * (u * w + 0.02), Math.sin(u * 2.2) * 0.10 + 0.03 * v, -0.48 * w + (1 - v) * w * 0.7];
    if (i === 1) for (const s of [-1, 1]) { const own = new THREE.Group(); own.position.set(0, y, z); own.userData.wing = [a, wing(s)]; g.add(own); half.push({ m: own, s }); } // this one still dreams
    else { const M = new THREE.Matrix4().makeTranslation(0, y, z); for (const s of [-1, 1]) wings.patch(a, 8, 5, wing(s), M); }
    b.at([D.x, 0, D.z], D.rot, () => b.at([0, y + 0.05, z], 0, () => {
      const [c0, c1] = C[id]; b.add(ball(0.19, 14, 0.85), 'felt', { at: [0, 0.03, -0.28], scale: [1, 1, 1.4], color: c1 }); b.add(ball(0.12, 12), 'felt', { at: [0, 0.02, -0.58], color: c1 }); for (let k = 0; k < 7; k++) b.add(ball(0.165 - k * 0.013, 12, 0.85), 'felt', { at: [0, 0, 0.02 + k * 0.115], color: k % 2 ? c1 : c0 });
      for (const s of [-1, 1]) { b.add(tube([[s * 0.05, 0.05, -0.66], [s * 0.24, 0.12, -0.9], [s * 0.52, 0.1, -1.02]], (q) => 0.022 * (1 - q * 0.6), { around: 5, seg: 9 }), 'felt', { color: c1 }); b.add(ball(0.035, 7), 'coal', { at: [s * 0.09, 0.05, -0.64] }); }
    }));
    const lab = labels.area(300, 104, (c, W, Q) => { label(c, W, Q, { paper: '#f2ead6', r: 3 }); put(c, LATIN[id], W / 2, Q * 0.42, { size: Q * 0.25, italic: true, align: 'center', fit: W * 0.9 }); hand(c, ['Loftet, under en hatt', 'Kom selv', 'Ser på deg', 'Drakk opp lakken'][i], W * 0.08, Q * 0.78, Q * 0.2, rng, { width: 2.4 }); }); const cs = Math.cos(D.rot), sn = Math.sin(D.rot); labels.lay(lab, [D.x + sn * (z + 1.13), 0.285, D.z + cs * (z + 1.13)], D.rot, 1.75, 0.6);
  });
  const big = labels.area(420, 170, (c, W, Q) => { label(c, W, Q, { paper: '#f2ead6', r: 3, border: '#8a2a1e' }); put(c, 'Acherontia atropos', W / 2, Q * 0.44, { size: Q * 0.21, italic: true, align: 'center', fit: W * 0.84 }); hand(c, 'Rømt 14/3', W * 0.24, Q * 0.8, Q * 0.25, rng, { width: 4.4, color: '#8a2a1e' }); }); labels.lay(big, [D.x + 0.55, 0.285, D.z + 5.0], D.rot, 2.6, 1.05);
  const wm = wings.mesh('moth-wings'); wm.castShadow = true; g.add(wm); for (const h of half) { const [a, f] = h.m.userData.wing as [Parameters<Sheet['patch']>[0], (u: number, v: number) => V3]; h.m.userData.wing = null; const q = new THREE.Mesh(Sheet.cut(a, 8, 5, f), wm.material); q.castShadow = q.receiveShadow = true; q.name = 'wing'; h.m.add(q); }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(D.hx * 2 - 0.5, D.hz * 2 - 0.5).rotateX(-Math.PI / 2), mat('glass', { color: '#eaf4ee', bend: 0.05, density: 0.12 })); pane.position.y = H - 0.08; setLayer(pane, LAYER.REFRACT); pane.name = 'drawer-glass'; g.add(pane);
  return { update(_dt, t) { const k = t % 9.3, f = k < 1.1 ? Math.max(0, Math.sin(k * 26)) * Math.sin((k / 1.1) * Math.PI) ** 2 : 0; for (const h of half) h.m.rotation.z = h.s * (0.03 + 0.10 * f); } };
}

// ------------------------------------------------------------------ spectacles
export function spectacles(group: THREE.Group, b: Batch): void {
  const G = PROPS.glasses, y = pageY(local(ATLAS, G.x, G.z)[0]) + 0.03, R = 1.42, lean = -0.26, M = '#8a5a2b';
  const lg = lathe([[0, -0.10], [0.5, -0.088], [1.0, -0.05], [R - 0.04, 0.0], [1.0, 0.05], [0.5, 0.088], [0, 0.10]], 44, { bevel: 0, crease: 180, exact: true }).rot(Math.PI / 2, 0, 0).toBuffer(), lm = mat('glass', { color: '#eef7f4', bend: 1.5, density: 0.08 });
  const root = new THREE.Group(); root.position.set(G.x, y, G.z); root.rotation.set(lean, G.rot, 0, 'YXZ'); group.add(root); for (const s of [-1, 1]) { const m = new THREE.Mesh(lg, lm); m.position.set(s * 1.66, R + 0.07, 0); m.castShadow = false; setLayer(m, LAYER.REFRACT); m.name = 'lens'; root.add(m); }
  b.at([G.x, y, G.z], G.rot, () => {
    b.at([0, 0, 0], [lean, 0, 0], () => {
      for (const s of [-1, 1]) { b.add(ring(R, 0.085, 52, 10), 'lacquer', { at: [s * 1.66, R + 0.07, 0], rot: [Math.PI / 2, 0, 0], color: M }); b.add(box(0.3, 0.26, 0.16, { bevel: 0.05 }), 'brass', { at: [s * 3.14, R + 0.42, -0.06] }); b.add(tube([[s * 0.42, R - 0.25, -0.02], [s * 0.34, R - 0.6, -0.36], [s * 0.42, R - 0.8, -0.42]], 0.035, { around: 6, seg: 8 }), 'brass'); b.add(ball(0.15, 10, 1.6), 'bone', { at: [s * 0.45, R - 0.85, -0.42], scale: [0.5, 1, 1], color: '#e9dcc0' }); }
      b.add(tube([[-0.36, R + 0.45, 0], [-0.16, R + 0.68, 0.08], [0.16, R + 0.68, 0.08], [0.36, R + 0.45, 0]], 0.075, { around: 9, seg: 14 }), 'lacquer', { color: M });
    });
    for (const s of [-1, 1]) { const z = -0.42 - (s > 0 ? 0.24 : 0), y1 = R + 0.38; b.add(tube([[s * 3.12, y1 + 0.02, -0.22], [s * 2.9, y1, z], [s * 0.4, y1 - 0.12, z - 0.04], [-s * 1.9, y1 - 0.22, z - 0.05], [-s * 2.7, y1 - 0.55, z - 0.06], [-s * 3.05, y1 - 1.15, z - 0.08]], (t) => 0.06 + 0.035 * t, { around: 9, seg: 34 }), 'lacquer', { color: M }); } // folded one over the other
  });
}

// ------------------------------------------------------------------ glue
export interface Glue extends Moving { squeeze(k: number): void; puddle(open: number, fresh: number): void }
/** the window, mirrored in anything wet: where the reflected ray meets the panes (glazing bars included) */
const WINDOW_GLINT = (k: string): string => /* glsl */`{ vec3 gn_ = inverseTransformDirection(normal, viewMatrix), gv_ = normalize(vWPos - cameraPosition), gr_ = reflect(gv_, gn_); if (gr_.z < -0.02) { vec3 gp_ = vWPos + gr_ * ((-34.0 - vWPos.z) / gr_.z); vec2 gw_ = smoothstep(vec2(-46.5, 2.5), vec2(-45.0, 4.5), gp_.xy) * smoothstep(vec2(2.5, 50.5), vec2(1.0, 48.0), gp_.xy); float gb_ = smoothstep(0.5, 1.4, abs(gp_.x + 22.0)) * smoothstep(0.3, 0.9, min(abs(gp_.y - 18.4), abs(gp_.y - 33.8))) * smoothstep(0.25, 0.8, abs(abs(gp_.x + 22.0) - 12.0)); totalEmissiveRadiance += uSkyMid * gw_.x * gw_.y * gb_ * (0.05 + 0.95 * pow(1.0 - max(dot(-gv_, gn_), 0.0), 5.0)) * mix(5.0, 1.4, uNight) * (${k}); } }`;

export function glue(ctx: ArtContext, group: THREE.Group, b: Batch): Glue {
  const { a, b: e } = PROPS.glue, dx = e[0] - a[0], dz = e[1] - a[1], L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), rng = ctx.rng.fork('glue'), y0 = 0.2, s0 = 1.05, s1 = L - 0.75, B = s1 - s0; // body from shoulder to crimp
  const [cv, c] = canvas(2048, 768), W = cv.width, H = cv.height; c.fillStyle = '#e8dcb8'; c.fillRect(0, 0, W, H); c.fillStyle = '#c4452c'; c.fillRect(0, 0, W * 0.07, H); c.fillRect(W * 0.085, 0, W * 0.012, H); c.fillStyle = '#1f3f9c'; c.fillRect(W * 0.66, 0, W * 0.34, H); c.fillStyle = '#e8dcb8'; c.fillRect(W * 0.675, 0, W * 0.008, H);
  for (const v of [0.25, 0.75]) { // printed twice, so one side is always up
    const y = v * H, F = SERIF; put(c, 'LIM', W * 0.12, y + 78, { size: 220, weight: 780, font: F, track: 6 }); put(c, 'GLUE', W * 0.385, y - 14, { size: 92, weight: 700, font: SANS, color: '#c4452c', track: 10 }); put(c, 'Seig nr. 12', W * 0.385, y + 72, { size: 76, italic: true, font: F }); put(c, 'for tre, papir og større insekter', W * 0.122, y + 138, { size: 42, font: SANS, weight: 600, fit: W * 0.5 });
    put(c, 'TRÅKK HER', W * 0.84, y + 26, { size: 84, weight: 760, font: SANS, align: 'center', color: '#f1e7ca', track: 8 }); put(c, 'med hele deg', W * 0.84, y + 92, { size: 52, italic: true, font: F, align: 'center', color: '#f1e7ca' });
  }
  c.globalCompositeOperation = 'destination-out'; // bare metal where it has been folded
  for (let i = 0; i < 46; i++) { let x = W * (0.2 + 0.78 * rng.next() ** 0.6), y = rng.next() * H; const q = rng.range(-0.9, 0.9) + Math.PI / 2, l = rng.range(30, 260); c.strokeStyle = `rgba(0,0,0,${rng.range(0.4, 1)})`; c.lineWidth = rng.range(1, 5); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.cos(q) * l) / 6 + rng.range(-9, 9); y += (Math.sin(q) * l) / 6 + rng.range(-9, 9); c.lineTo(x, y); } c.stroke(); }
  for (let i = 0; i < 160; i++) { c.beginPath(); c.ellipse(W * (rng.chance(0.5) ? rng.range(0.93, 1) : rng.range(0, 0.02)), rng.next() * H, rng.range(1, 12), rng.range(1, 9), 0, 0, 7); c.fill(); }
  const nu = 84, nv = 40, P: number[] = [], UV: number[] = [], I: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const t = i / nu, q = (j / nv) * TAU, sh = smooth(0, 0.05, t), flat = smooth(0.35, 1, t), w = lerp(0.86, 1.18, flat) * (0.42 + 0.58 * sh), h = lerp(0.82, 0.045, flat ** 1.2) * (0.42 + 0.58 * sh), d = 1 - 0.10 * Math.max(0, Math.sin(t * 19 + q * 2) * Math.sin(q * 3 + t * 7)) - 0.05 * Math.sin(t * 41 + q);
    const cy = Math.cos(q), sy = Math.sin(q), n = lerp(1, 0.75, flat); P.push(s0 + t * B, h * Math.sign(cy) * Math.abs(cy) ** n * d + h * 0.98, w * Math.sign(sy) * Math.abs(sy) ** n * (0.9 + 0.1 * d)); UV.push(t, 1.25 - j / nv); if (i < nu && j < nv) { const k = i * (nv + 1) + j; I.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i <= nu; i++) { const p = i * (nv + 1), q = p + nv; v.fromBufferAttribute(n, p).add(w.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); } }
  const uSq = { value: 0 }; const m = skin(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), { key: 'wsTube', uniforms: { tTube: { value: texture(cv, { aniso: 8, repeat: true }) }, uSq },
    vertexPars: 'uniform float uSq; varying vec2 vTb;', vertexPos: 'vTb = uv; { float dn = uSq * smoothstep(0.25, 0.85, uv.x), up_ = uSq * smoothstep(0.42, 0.12, uv.x) * smoothstep(0.0, 0.08, uv.x); transformed.y *= (1.0 - 0.62 * dn) * (1.0 + 0.13 * up_); transformed.z *= 1.0 + 0.10 * (dn + up_); }',
    fragPars: 'uniform sampler2D tTube; varying vec2 vTb; float tbM;', fragColor: 'vec4 tb = texture2D(tTube, vTb); float nn = texture2D(tNoise, vWPos.xz * 0.5).g; tbM = 1.0 - smoothstep(0.35, 0.65, tb.a - 0.12 * nn); diffuseColor.rgb = mix(tb.rgb / max(tb.a, 0.01) * (0.9 + 0.16 * nn), vec3(0.62, 0.63, 0.64), tbM);', fragRough: 'roughnessFactor = mix(roughnessFactor, 0.34, tbM); metalnessFactor = tbM;',
    fragNormal: 'vec2 cu = vTb * vec2(1.7, 0.9); float cr = texture2D(tNoise, cu).b, cr2 = texture2D(tNoise, cu + vec2(0.01, 0.0)).b, cr3 = texture2D(tNoise, cu + vec2(0.0, 0.01)).b; normal = normalize(normal + (viewMatrix * vec4(cr2 - cr, 0.0, cr3 - cr, 0.0)).xyz * 1.6);' });
  const body = new THREE.Mesh(g, m); body.position.set(a[0], y0, a[1]); body.rotation.y = yaw; body.castShadow = body.receiveShadow = true; body.name = 'glue-tube'; group.add(body);
  b.at([a[0], y0, a[1]], yaw, () => { // crimp folded over, thread, spout, and the cap that never went back on
    b.add(box(0.36, 0.13, 2.4, { bevel: 0.04 }), 'tin', { at: [s1 + 0.14, 0.08, 0] }); b.add(box(0.3, 0.09, 2.34, { bevel: 0.03 }), 'tin', { at: [s1 + 0.12, 0.17, 0] }); const pr: V2[] = [[0, 0], [0.13, 0], [0.16, 0.45]]; for (let k = 0; k < 5; k++) pr.push([0.2, 0.47 + k * 0.08], [0.25, 0.51 + k * 0.08]); pr.push([0.3, 0.9], [0.5, 1.1], [0, 1.12]); b.add(lathe(pr, 22, { bevel: 0, crease: 70 }).rot(0, 0, -Math.PI / 2), 'tin', { at: [0, 0.36, 0] });
    b.add(lathe([[0, 0], [0.42, 0], [0.44, 0.06], [0.36, 0.95], [0.3, 1.0], [0, 1.0]], 26, { shape: (q) => 1 + 0.03 * Math.sin(q * 20) }), 'lacquer', { at: [1.6, 0, -2.1], rot: 0.7, color: '#c4452c' });
  });
  // the glue: a low shiny lake whose shore moves
  const R = CROSSING.r + 0.3, n = ctx.quality.name === 'low' ? 60 : 96, pg = new THREE.PlaneGeometry(R * 2, R * 2, n, n).rotateX(-Math.PI / 2), pp = pg.attributes.position, q0 = Math.atan2(a[1] - CROSSING.z, a[0] - CROSSING.x); for (let i = 0; i < pp.count; i++) pp.setY(i, height(CROSSING.x + pp.getX(i), CROSSING.z + pp.getZ(i))); const uO = { value: 0 }, uF = { value: 0 };
  const pm = skin(new THREE.MeshPhysicalMaterial({ color: '#c98a34', roughness: 0.12, transparent: true, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), { key: 'wsGlue', uniforms: { uO, uF, uA0: { value: q0 } }, vertexPars: 'varying vec2 vG;', vertexPos: 'vG = position.xz;',
    fragPars: /* glsl */`uniform float uO, uF, uA0; varying vec2 vG; float glH; vec2 glS;
      float glField(vec2 p){ float r = length(p), n = texture2D(tNoise, p * 0.05 + 0.2).r, n2 = texture2D(tNoise, p * 0.17).g; float edge = ${R.toFixed(2)} * mix(0.70, 0.90, uO) * (0.80 + 0.36 * n); edge = min(edge, ${(R - 0.3).toFixed(2)} - 0.4 * n); vec2 ax = vec2(cos(uA0), sin(uA0)); float spout = smoothstep(0.55, 0.0, abs(dot(p, vec2(-ax.y, ax.x)))) * step(0.0, dot(p, ax)) * step(r, ${(R - 0.3).toFixed(2)}); return max(edge - r, spout * 0.35 - 0.1); }`,
    fragColor: 'glH = glField(vG); float e_ = 0.05; glS = vec2(glField(vG + vec2(e_, 0.0)) - glH, glField(vG + vec2(0.0, e_)) - glH) / e_; float dn = texture2D(tNoise, vG * 0.35).g; diffuseColor.rgb = mix(vec3(0.42, 0.24, 0.08), mix(vec3(0.60, 0.26, 0.04), vec3(0.34, 0.115, 0.012), smoothstep(0.1, 2.6, glH + 0.8 * dn)), uF); diffuseColor.a = smoothstep(0.0, 0.05, glH) * mix(0.10 + 0.13 * smoothstep(0.28, 0.0, glH) + 0.05 * dn, 0.76 + 0.18 * smoothstep(0.30, 0.05, glH), uF); if (diffuseColor.a < 0.01) discard;',
    fragRough: 'roughnessFactor = mix(0.34, 0.09, uF);', fragNormal: 'float rim = smoothstep(0.42, 0.0, glH); vec2 wob = vec2(texture2D(tNoise, vG * 0.12 + uTime * 0.004).g, texture2D(tNoise, vG * 0.12 + 0.5 - uTime * 0.004).g) - 0.5; normal = normalize(mix(normal, (viewMatrix * vec4(normalize(vec3(-glS.x * rim * 1.3 + wob.x * 0.25, 1.0, -glS.y * rim * 1.3 + wob.y * 0.25)), 0.0)).xyz, 0.35 + 0.65 * uF));', fragPhys: 'material.clearcoat *= mix(0.45, 1.0, uF); clearcoatNormal = normal;', fragEmissive: WINDOW_GLINT('0.4 + 1.2 * uF') });
  const lake = new THREE.Mesh(pg, pm); lake.position.set(CROSSING.x, 0.012, CROSSING.z); lake.receiveShadow = true; lake.name = 'glue'; lake.renderOrder = 2; group.add(lake);
  let ts = 0, to = 0, tf = 0; return { squeeze(k) { ts = k; }, puddle(o, f) { to = o; tf = f; }, update(dt) { const k = 1 - Math.exp(-dt * 3); uSq.value += (ts - uSq.value) * (1 - Math.exp(-dt * 9)); uO.value += (to - uO.value) * k; uF.value += (tf - uF.value) * k; } };
}

// ------------------------------------------------------------------ cobalt
export function pigment(ctx: ArtContext, group: THREE.Group, b: Batch, labels: Sheet): void {
  const P = PROPS.pigment, rng = new Rng('cobalt'), dx = -0.074, dz = 0.997, yaw = Math.atan2(-dz, dx), ox = P.x - dx * 1.2, oz = P.z - dz * 1.2; // the jar lies on its side, mouth toward the road
  b.at([ox, 1.02, oz], yaw, () => { b.add(lathe([[0.9, 2.0], [0.98, 2.06], [0.98, 2.3], [0.86, 2.32], [0.84, 2.0], [0.98, 1.72], [0.97, 0.12], [0.9, 0.02], [0, 0]], 40, { bevel: 0.02, crease: 80 }).rot(0, 0, -Math.PI / 2), 'ceramic', { color: '#e6e0d0' }); b.add(lathe([[0, 0], [0.84, 0]], 24, { bevel: 0 }).rot(0, 0, -Math.PI / 2), 'felt', { at: [1.6, -0.28, 0], rot: [0, 0, -0.9], color: '#1535c0' }); });
  b.add(lathe([[0, 0], [1.0, 0], [1.04, 0.05], [1.04, 0.3], [0.96, 0.36], [0, 0.36]], 34, { bevel: 0.03 }), 'cork', { at: [-29.0, 0, -17.2], rot: 0.4, color: '#c59660' });
  const a = labels.area(420, 250, (c, W, H) => { label(c, W, H, { cut: true, border: '#1f3f9c' }); put(c, 'KOBOLT', W / 2, H * 0.55, { size: H * 0.3, align: 'center', weight: 780, color: '#1f3f9c', fit: W * 0.8 }); put(c, 'smitter', W / 2, H * 0.77, { size: H * 0.14, align: 'center', italic: true }); });
  labels.patch(a, 4, 10, (u, v) => { const l = 0.28 + u * 1.38, t = 1.1 - v * 1.5, R = 0.99; return [ox + dx * l - dz * Math.sin(t) * R, 1.02 + Math.cos(t) * R, oz + dz * l + dx * Math.sin(t) * R]; });
  // the heap: a slope at the angle of repose, tongues, a dusting
  const N = ctx.quality.name === 'low' ? 90 : 150, S = 11, g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), pos = g.attributes.position, A = new Float32Array(pos.count), cx = -26.6 + 2.2, cz = -15.6, mx = P.x + dx * 1.3, mz = P.z + dz * 1.3; const blobs: [number, number, number, number][] = [[mx, mz + 0.3, 1.5, 0.95], [mx + 0.3, mz + 1.6, 1.7, 0.5], [mx - 0.5, mz + 2.6, 1.5, 0.26], [mx + 1.4, mz + 3.4, 2.1, 0.12]]; for (let i = 0; i < 26; i++) blobs.push([mx + rng.gauss() * 1.7 + 0.8, mz + 2.6 + rng.gauss() * 1.6, rng.range(0.15, 0.8), rng.range(0.015, 0.10)]);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + cx, z = pos.getZ(i) + cz; let h = 0; for (const [bx, bz, r, k] of blobs) { const d = Math.hypot(x - bx, z - bz) / r; if (d < 1) h += k * (1 - d * d) ** 1.4; } const edge = clamp01((S / 2 - 0.2 - Math.max(Math.abs(x - cx), Math.abs(z - cz))) * 2) * (x < -29.3 ? 0 : 1), fine = smooth(4.6, 1.5, Math.hypot((x - mx - 0.7) * 0.9, z - mz - 2.6)); A[i] = Math.min(1, h * 14 + fine * 0.42) * edge; pos.setY(i, height(x, z) + 0.008 + h + 0.02 * Math.sin(x * 9 + Math.sin(z * 7) * 2) * Math.min(1, h * 4)); }
  g.setAttribute('aD', new THREE.BufferAttribute(A, 1)); g.computeVertexNormals(); const m = skin(new THREE.MeshStandardMaterial({ color: '#0c2796', roughness: 1, alphaTest: 0.5 }), { key: 'wsCobalt', vertexPars: 'attribute float aD; varying float vD;', vertexPos: 'vD = aD;', fragPars: 'varying float vD; float g1;',
    fragColor: 'g1 = texture2D(tNoise, vWPos.xz * 0.55).a; float g2 = texture2D(tNoise, vWPos.xz * 0.21 + 0.4).g, g3 = texture2D(tNoise, vWPos.zx * 1.1).a; diffuseColor.a = smoothstep(-0.06, 0.06, vD * 1.35 - (0.10 + 0.42 * g2 + 0.44 * g1 * (1.0 - 0.4 * vD) + 0.26 * g3)); diffuseColor.rgb *= 0.72 + 0.5 * g2 + 0.25 * g3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.05, 0.42), 0.35 * smoothstep(0.4, 0.9, g2));', fragNormal: 'vec2 cg = vec2(texture2D(tNoise, vWPos.xz * 0.55 + vec2(0.006, 0.0)).a, texture2D(tNoise, vWPos.xz * 0.55 + vec2(0.0, 0.006)).a) - g1; normal = normalize(normal - (viewMatrix * vec4(cg.x, 0.0, cg.y, 0.0)).xyz * 0.9);' });
  const o = new THREE.Mesh(g, m); o.position.set(cx, 0, cz); o.receiveShadow = o.castShadow = true; o.name = 'cobalt'; group.add(o);
}

// ------------------------------------------------------------------ flame, steam, coffee
export function flame(ctx: ArtContext, group: THREE.Group, at: V3): Moving {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2).translate(0, 0.86, 0), new THREE.ShaderMaterial({ name: 'ws-flame', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, tNoise: U.tNoise },
    vertexShader: 'varying vec2 q; void main(){ q = uv; vec4 o = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * vec3(1.0, 1.0, 0.4)); o.xyz += vec3(1.0, 0.0, 0.0) * position.x + up * position.y; gl_Position = projectionMatrix * o; }',
    fragmentShader: 'uniform float uTime; uniform sampler2D tNoise; varying vec2 q; void main(){ float y = (q.y - 0.11) / 0.62, n = texture2D(tNoise, vec2(0.13, q.y * 0.10 - uTime * 0.11)).r - 0.5, yy = max(y, 0.0); float x = (q.x - 0.5) * 2.0 + n * 0.55 * yy * yy, w = 0.56 * sqrt(yy) * (1.0 - smoothstep(0.25, 1.05, y)); float d = abs(x) / max(w, 1e-3), k = smoothstep(1.0, 0.45, d) * step(0.0, y) * smoothstep(1.02, 0.75, y), dark = smoothstep(0.32, 0.05, length(vec2(x * 1.7, y - 0.12))); vec3 c = mix(vec3(1.0, 0.46, 0.10), vec3(1.0, 0.86, 0.52), smoothstep(0.9, 0.25, d)) * k * 5.5 * (1.0 - 0.7 * dark); c += vec3(0.10, 0.22, 1.0) * smoothstep(1.2, 0.5, d) * smoothstep(0.22, 0.0, y) * step(0.0, y) * 1.4; vec2 h = vec2((q.x - 0.5) * 1.3, q.y - 0.42); c += vec3(1.0, 0.5, 0.18) * exp(-dot(h, h) * 26.0) * 0.22; gl_FragColor = vec4(c, 1.0); }' }));
  m.position.set(...at); m.layers.set(LAYER.FX); m.name = 'flame'; group.add(m); ctx.engine.lights.add({ x: at[0], y: at[1] + 1.0, z: at[2], color: '#ff9c4a', intensity: 26, radius: 15, night: 0.55, flicker: 0.10, priority: 3 });
  return { update(_dt, t) { m.scale.y = 1 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 12.7); } };
}
export function steam(ctx: ArtContext, group: THREE.Group, at: V3): void { group.add(new Motes(ctx.engine, { kind: 'steam', count: 46, from: [at[0] - 0.8, at[1], at[2]], to: [at[0] + 0.8, at[1], at[2]], jitter: 0.8, vel: [0.05, 1.25, -0.1], spread: 0.16, life: 4.6, size: 1.05, opacity: 0.085 }).object); }
/** nearly black, a rim of light, a slow swirl of foam */
export function coffeeTop(group: THREE.Group): void {
  const { x, z } = PROPS.saucer; const m = skin(new THREE.MeshPhysicalMaterial({ color: '#1a0a04', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 }), { key: 'wsCoffee', fragPars: 'float foam;', fragColor: `vec2 cp = vWPos.xz - vec2(${x.toFixed(2)}, ${z.toFixed(2)}); float cr = length(cp), ca = atan(cp.y, cp.x) + cr * 0.9 + uTime * 0.05; float cn = texture2D(tNoise, vec2(cos(ca), sin(ca)) * cr * 0.12 + 0.3).r, cb = texture2D(tNoise, cp * 0.8).a; foam = 0.9 * smoothstep(1.92, 2.14, cr + (cn - 0.5) * 0.5) + 0.22 * smoothstep(0.50, 0.80, cn); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.22, 0.095) * (0.8 + 0.4 * cb), clamp(foam, 0.0, 0.85));`, fragRough: 'roughnessFactor = 0.05 + 0.35 * clamp(foam, 0.0, 1.0);', fragEmissive: WINDOW_GLINT('0.8 * (1.0 - min(1.0, foam))') });
  const o = new THREE.Mesh(new THREE.CircleGeometry(2.17, 48).rotateX(-Math.PI / 2), m); o.position.set(x, 2.75, z); o.receiveShadow = true; o.name = 'coffee'; group.add(o);
}
/** The brass end has a button on a red thread: that is what one pulls. */
export function tug(b: Batch): void { b.node('tug', [10.4, 0, -18.6], 0, (q) => { q.add(lathe([[0, 0], [0.72, 0], [0.8, 0.06], [0.8, 0.16], [0.74, 0.22], [0.6, 0.22], [0.54, 0.14], [0, 0.13]], 34, { bevel: 0.015 }), 'ceramic', { color: '#b5382a' }); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.78; q.add(cyl(0.09, 0.09, 0.01, 9), 'coal', { at: [Math.sin(a) * 0.22, 0.133, Math.cos(a) * 0.22] }); } q.add(tube([[0.16, 0.15, 0.16], [0.0, 0.2, 0], [-0.16, 0.15, -0.16]], 0.04, { around: 6, seg: 8 }), 'silk', { color: '#e9dfca' }); q.add(tube([[0.1, 0.12, 0.7], [0.5, 0.05, 1.3], [1.0, 0.05, 1.9], [1.35, 0.1, 2.6]], 0.045, { around: 6, seg: 16 }), 'silk', { color: '#b5382a' }); }); }
