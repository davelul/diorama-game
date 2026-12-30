/** The pieces with a trick: moths under glass and the one that is not, spectacles that bend the map, a glue tube that can be stepped on, a spill of cobalt, a flame. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, extrude, lathe, mat, ring, tube, type V2, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { LAYER, U, setLayer } from '@/render/shared';
import { Motes } from '@/render/water';
import type { ArtContext } from '../types';
import { Sheet, label } from './labels';
import { ATLAS, CASE, CROSSING, PROPS, height, local, pageY } from './land';
import { paintWings, type MothId } from './moths';
import { SANS, SERIF, canvas, hand, paperMat, put, skin, texture } from './print';

const TAU = Math.PI * 2;
export interface Moving { update(dt: number, t: number): void }

// ------------------------------------------------------------------ specimens
/** Three moths behind glass. The compartment at the front was number 88's; it has gone out through the wall. */
export function specimens(ctx: ArtContext, group: THREE.Group, b: Batch, labels: Sheet): Moving {
  const D = PROPS.drawer, H = 2.02, rng = ctx.rng.fork('moths'), g = new THREE.Group(); g.position.set(D.x, 0, D.z); g.rotation.y = D.rot; group.add(g); const wings = new Sheet(1024, 1, { cut: true, side: THREE.DoubleSide }), Z = [-4.35, -1.45, 1.45], W = D.hx * 2, L = D.hz * 2, zf = 3.05, wood = '#a85a34';
  b.at([D.x, 0, D.z], D.rot, () => {
    const mid = (zf - L / 2) / 2, len = zf + L / 2; b.add(box(W, 1.1, len, { bevel: 0.02 }), 'wood.varnish', { at: [0, 0.55, mid], color: wood }); b.add(box(W - 0.5, 0.1, len - 0.5), 'paper', { at: [0, 1.15, mid], color: '#fff4da' });
    for (const e of [-1, 1]) b.add(box(0.28, H, L, { bevel: 0.05 }), 'wood.varnish', { at: [e * (W / 2 - 0.14), H / 2, 0], color: wood }); b.add(box(W, H, 0.28, { bevel: 0.05 }), 'wood.varnish', { at: [0, H / 2, -L / 2 + 0.14], color: wood }); b.add(box(W, H, 0.22, { bevel: 0.04 }), 'wood.varnish', { at: [0, H / 2, zf], color: wood });
    // the front: a hole with toothmarks, pale where the varnish is gone
    const cy = CASE.y, hole = (k: number, rag: number): V2[] => Array.from({ length: 26 }, (_, i): V2 => { const t = (i / 26) * TAU, q = k + (i % 2 ? rag : 0); return [Math.cos(t) * (CASE.w / 2) * q, cy + Math.sin(t) * (CASE.h / 2) * q]; }); b.add(extrude([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], 0.26, { bevel: 0, holes: [hole(1.12, 0.05)] }), 'wood.varnish', { at: [0, 0, L / 2 - 0.13], color: wood }); b.add(extrude(hole(1.24, 0.13), 0.05, { bevel: 0, holes: [hole(1.02, 0.06)] }), 'wood.light', { at: [0, 0, L / 2 + 0.02], color: '#f6dba8' });
    for (let i = 0; i < 9; i++) { const x = rng.range(-1.1, 1.1); b.add(ball(rng.range(0.07, 0.17), 7, 0.6), 'wood.light', { at: [x, 0.05, L / 2 + 0.25 + rng.range(0, 0.55)], color: '#f6dba8' }); } b.add(ball(0.62, 12, 0.26), 'wood.light', { at: [-0.55, 0.0, L / 2 + 0.35], color: '#eccb92' });
    b.add(box(W - 0.3, 0.1, L / 2 - zf), 'wood.varnish', { at: [0, H - 0.05, (L / 2 + zf) / 2], color: '#c06a3e' }); for (const e of [-1, 1]) for (const z of [-L / 2 + 0.36, L / 2 - 0.36]) b.add(box(0.74, 0.04, 0.74, { bevel: 0.01 }), 'brass', { at: [e * (W / 2 - 0.36), H + 0.01, z] });
    b.add(cyl(0.045, 0.045, 1.2, 8), 'steel', { at: [1.35, H, 4.1], rot: [0.12, 0, -0.18] }); b.add(ball(0.17, 12), 'lacquer', { at: [1.56, H + 1.2, 4.25], color: '#2b2f52' });
  });
  const ids: MothId[] = ['fraxini', 'caja', 'elpenor'], half: { m: THREE.Group; s: number }[] = []; const C: Record<MothId, [string, string]> = { fraxini: ['#c9d2e8', '#5a6488'], caja: ['#ff7a3c', '#6a3a30'], pavonia: ['#d8c8c0', '#80584e'], elpenor: ['#e87aa0', '#8f9a4a'], atropos: ['#f0b340', '#3a3050'] };
  ids.forEach((id, i) => {
    const z = Z[i], w = 1.98, y = 1.52, a = wings.area(500, 350, (c) => paintWings(c, id, 5)); const wing = (s: number) => (u: number, v: number): V3 => [s * (u * w + 0.02), Math.sin(u * 2.2) * 0.10 + 0.03 * v, -0.62 * w + (1 - v) * w * 0.95];
    if (i === 1) for (const s of [-1, 1]) { const own = new THREE.Group(); own.position.set(0, y, z); own.userData.wing = [a, wing(s)]; g.add(own); half.push({ m: own, s }); } // this one still dreams
    else { const M = new THREE.Matrix4().makeTranslation(0, y, z); for (const s of [-1, 1]) wings.patch(a, 8, 5, wing(s), M); }
    b.at([D.x, 0, D.z], D.rot, () => b.at([0, y + 0.05, z], 0, () => {
      const [c0, c1] = C[id]; b.add(ball(0.24, 14, 0.85), 'felt', { at: [0, 0.03, -0.32], scale: [1, 1, 1.4], color: c1 }); b.add(ball(0.16, 12), 'felt', { at: [0, 0.02, -0.7], color: c1 }); for (let k = 0; k < 4; k++) b.add(ball(0.22 - k * 0.03, 12, 0.85), 'felt', { at: [0, 0, 0.08 + k * 0.24], color: k % 2 ? c1 : c0 });
      for (const s of [-1, 1]) b.add(tube([[s * 0.06, 0.05, -0.8], [s * 0.26, 0.12, -1.05], [s * 0.56, 0.1, -1.18]], (q) => 0.045 * (1 - q * 0.5), { around: 5, seg: 9 }), 'felt', { color: c1 });
    }));
  });
  const big = labels.area(520, 260, (c, W0, Q) => { label(c, W0, Q, { paper: '#fff4da', r: 6, border: '#d8402c' }); put(c, 'Nr. 88', W0 / 2, Q * 0.42, { size: Q * 0.28, weight: 760, align: 'center', color: '#3b4070' }); hand(c, 'Rømt 14/3', W0 * 0.17, Q * 0.8, Q * 0.3, rng, { width: 9, color: '#d8402c' }); }); const sn = Math.sin(D.rot), cs = Math.cos(D.rot), zz = 4.75; labels.lay(big, [D.x + sn * zz - 0.25, H + 0.012, D.z + cs * zz], D.rot, 3.3, 1.65);
  const wm = wings.mesh('moth-wings'); wm.castShadow = true; g.add(wm); for (const h of half) { const [a, f] = h.m.userData.wing as [Parameters<Sheet['patch']>[0], (u: number, v: number) => V3]; h.m.userData.wing = null; const q = new THREE.Mesh(Sheet.cut(a, 8, 5, f), wm.material); q.castShadow = q.receiveShadow = true; q.name = 'wing'; h.m.add(q); }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.5, zf + L / 2 - 0.4).rotateX(-Math.PI / 2), mat('glass', { color: '#e6fbff', bend: 0.0, density: 0.12 })); pane.position.set(0, H - 0.1, (zf - L / 2) / 2); setLayer(pane, LAYER.REFRACT); pane.name = 'drawer-glass'; g.add(pane);
  return { update(_dt, t) { const k = t % 9.3, f = k < 1.6 ? Math.max(0, Math.sin(k * 11)) * Math.sin((k / 1.6) * Math.PI) ** 2 : 0; for (const h of half) h.m.rotation.z = h.s * (0.03 + 0.14 * f); } };
}

// ------------------------------------------------------------------ spectacles
export function spectacles(group: THREE.Group, b: Batch): void {
  // face down, the way one should not: rims and lenses lie on the page, the legs are folded across the top, on the side away from the road
  const G = PROPS.glasses, R = 1.42, C = R + 0.07, roll = -0.05, y = pageY(local(ATLAS, G.x, G.z)[0]) + 0.19, M = '#c0562e';
  const lg = lathe([[0, -0.10], [0.5, -0.088], [1.0, -0.05], [R - 0.04, 0.0], [1.0, 0.05], [0.5, 0.088], [0, 0.10]], 44, { bevel: 0, crease: 180, exact: true }).toBuffer(), lm = mat('glass', { color: '#eef7f4', bend: 1.2, density: 0.1 });
  const root = new THREE.Group(); root.position.set(G.x, y, G.z); root.rotation.set(0, G.rot, roll, 'YXZ'); group.add(root); for (const s of [-1, 1]) { const m = new THREE.Mesh(lg, lm); m.position.x = s * 1.66; m.castShadow = false; setLayer(m, LAYER.REFRACT); m.name = 'lens'; root.add(m); }
  b.at([G.x, y, G.z], G.rot, () => b.at([0, 0, 0], [0, 0, roll], () => b.at([0, 0, -C], [Math.PI / 2, 0, 0], () => { // as they would stand: x along the frame, y up it, -z behind it
    for (const s of [-1, 1]) { b.add(ring(R, 0.13, 44, 9), 'lacquer', { at: [s * 1.66, C, 0], rot: [Math.PI / 2, 0, 0], color: M }); b.add(box(0.3, 0.26, 0.16, { bevel: 0.05 }), 'brass', { at: [s * 3.14, R + 0.42, -0.06] }); b.add(tube([[s * 0.42, R - 0.25, -0.02], [s * 0.34, R - 0.6, -0.36], [s * 0.42, R - 0.8, -0.42]], 0.035, { around: 6, seg: 8 }), 'brass'); b.add(ball(0.15, 10, 1.6), 'bone', { at: [s * 0.45, R - 0.85, -0.42], scale: [0.5, 1, 1], color: '#e9dcc0' }); }
    b.add(tube([[-0.36, R + 0.45, 0], [-0.16, R + 0.68, 0.08], [0.16, R + 0.68, 0.08], [0.36, R + 0.45, 0]], 0.12, { around: 8, seg: 12 }), 'lacquer', { color: M });
    for (const s of [-1, 1]) { const z = -0.3 - (s > 0 ? 0.2 : 0), y1 = R + 0.38; b.add(tube([[s * 3.12, y1 + 0.02, -0.16], [s * 2.9, y1 + 0.08, z], [s * 0.4, y1 + 0.2, z - 0.02], [-s * 1.9, y1 + 0.3, z - 0.02], [-s * 2.7, y1 + 0.12, z - 0.02], [-s * 3.05, y1 - 0.4, z - 0.02]], (t) => 0.09 + 0.045 * t, { around: 9, seg: 34 }), 'lacquer', { color: M }); } // folded one over the other
  })));
}

/** Number 88 itself. By day it sits on the window frame and pretends to be bark; at night it explains to the pane that there is a moon outside. */
export function escaped(group: THREE.Group): Moving & { night: number } {
  const [cv, c] = canvas(500, 350); paintWings(c, 'atropos', 5); const m = paperMat(texture(cv), { cut: true, side: THREE.DoubleSide, rough: 0.9 }), w = 2.5, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, w * 0.33, w, 0, w * 0.33, w, 0, -w * 0.62, 0, 0, -w * 0.62], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new THREE.Group(), half = [1, -1].map((s) => { const h = new THREE.Mesh(g, m); h.scale.x = s; h.castShadow = true; o.add(h); return h; }); o.name = 'number-88'; const b = new Batch({ seed: 'no88', ground: null }); b.add(ball(0.26, 12, 0.9), 'felt', { at: [0, 0.05, -0.5], scale: [1, 1, 1.5], color: '#4a3648' }); b.add(ball(0.13, 9, 0.6), 'felt', { at: [0, 0.27, -0.55], color: '#ffe6b0' }); for (let k = 0; k < 4; k++) b.add(ball(0.24 - k * 0.035, 10, 0.85), 'felt', { at: [0, 0, 0.05 + k * 0.26], color: k % 2 ? '#4a3648' : '#f0b340' }); const built = b.build(); o.add(built.group); o.rotation.order = 'ZXY'; group.add(o);
  const self = { night: 0, update(_dt: number, t: number): void {
    const k = smooth(0.35, 0.8, self.night), x = -9 + 6.2 * Math.sin(t * 0.23) + 1.7 * Math.sin(t * 0.61 + 1), y = 20 + 3.4 * Math.sin(t * 0.31 + 2) + 1.2 * Math.sin(t * 0.9); o.position.set(lerp(-1.2, x, k), lerp(16.4, y, k), lerp(-31.9, -30.6 + 0.5 * Math.sin(t * 0.7), k)); o.rotation.set(Math.PI / 2 - 0.25 * k, 0, 0.35 * Math.sin(t * 0.61 + 0.6) * k + 0.2 * (1 - k)); const f = 0.10 + k * (0.45 + 0.6 * Math.sin(t * 23)); half[0].rotation.z = f; half[1].rotation.z = -f; } };
  return self;
}

// ------------------------------------------------------------------ glue
export interface Glue extends Moving { squeeze(k: number): void; puddle(open: number, fresh: number): void }

export function glue(ctx: ArtContext, group: THREE.Group, b: Batch): Glue {
  const { a, b: e } = PROPS.glue, dx = e[0] - a[0], dz = e[1] - a[1], L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), y0 = 0.2, s0 = 1.05, s1 = L - 0.75, B = s1 - s0; // body from shoulder to crimp
  const [cv, c] = canvas(1536, 768), W = cv.width, H = cv.height, cream = '#fff2d2', red = '#e2503c', blue = '#2f62c8'; c.fillStyle = cream; c.fillRect(0, 0, W, H); c.fillStyle = red; c.fillRect(0, 0, W * 0.07, H); c.fillRect(W * 0.09, 0, W * 0.02, H); c.fillStyle = blue; c.fillRect(W * 0.62, 0, W * 0.33, H); c.fillStyle = '#c9d2de'; c.fillRect(W * 0.95, 0, W * 0.05, H);
  for (const v of [0.25, 0.75]) { // printed twice, so one side is always up
    const y = v * H; put(c, 'LIM', W * 0.365, y + 104, { size: 215, weight: 800, font: SERIF, track: 4, align: 'center', color: '#3b4070' }); put(c, 'GLUE', W * 0.365, y + 172, { size: 66, weight: 760, font: SANS, color: red, track: 22, align: 'center' });
    put(c, 'TRÅKK', W * 0.785, y + 4, { size: 118, weight: 800, font: SANS, align: 'center', color: '#fff2d2', track: 6 }); put(c, 'HER', W * 0.785, y + 116, { size: 118, weight: 800, font: SANS, align: 'center', color: '#ffd65a', track: 10 });
  }
  const nu = 48, nv = 32, P: number[] = [], UV: number[] = [], I: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const t = i / nu, q = (j / nv) * TAU, sh = smooth(0, 0.05, t), flat = smooth(0.35, 1, t), w = lerp(0.9, 1.22, flat) * (0.42 + 0.58 * sh), h = lerp(0.86, 0.06, flat ** 1.2) * (0.42 + 0.58 * sh), d = 1 - 0.05 * Math.max(0, Math.sin(t * 13 + q * 2) * Math.sin(q * 2 + t * 5));
    const cy = Math.cos(q), sy = Math.sin(q), n = lerp(1, 0.75, flat); P.push(s0 + t * B, h * Math.sign(cy) * Math.abs(cy) ** n * d + h * 0.98, w * Math.sign(sy) * Math.abs(sy) ** n * (0.9 + 0.1 * d)); UV.push(t, 1.25 - j / nv); if (i < nu && j < nv) { const k = i * (nv + 1) + j; I.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i <= nu; i++) { const p = i * (nv + 1), q = p + nv; v.fromBufferAttribute(n, p).add(w.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); } }
  const uSq = { value: 0 }; const m = skin(new THREE.MeshStandardMaterial({ map: texture(cv, { aniso: 8, repeat: true }), roughness: 0.32 }), { key: 'wsTube', uniforms: { uSq }, vertexPars: 'uniform float uSq;', vertexPos: '{ float dn = uSq * smoothstep(0.25, 0.85, uv.x), up_ = uSq * smoothstep(0.42, 0.12, uv.x) * smoothstep(0.0, 0.08, uv.x); transformed.y *= (1.0 - 0.62 * dn) * (1.0 + 0.13 * up_); transformed.z *= 1.0 + 0.10 * (dn + up_); }' });
  const body = new THREE.Mesh(g, m); body.position.set(a[0], y0, a[1]); body.rotation.y = yaw; body.castShadow = body.receiveShadow = true; body.name = 'glue-tube'; group.add(body);
  b.at([a[0], y0, a[1]], yaw, () => { // crimp folded over, thread, spout, and the cap that never went back on
    b.add(box(0.5, 0.2, 2.5, { bevel: 0.05 }), 'tin', { at: [s1 + 0.14, 0.12, 0] }); b.add(lathe([[0, 0], [0.13, 0], [0.18, 0.45], [0.27, 0.5], [0.27, 0.86], [0.5, 1.1], [0, 1.12]], 22, { bevel: 0, crease: 50 }).rot(0, 0, -Math.PI / 2), 'tin', { at: [0, 0.36, 0] });
    b.add(lathe([[0, 0], [0.5, 0], [0.52, 0.08], [0.4, 1.05], [0.34, 1.12], [0, 1.12]], 20), 'lacquer', { at: [1.7, 0, -2.2], rot: 0.7, color: red });
  });
  // the glue: amber with a pale rim and hard white glints; dry it is only the ghost of a stain
  const R = CROSSING.r + 0.3, n = ctx.quality.name === 'low' ? 40 : 64, pg = new THREE.PlaneGeometry(R * 2, R * 2, n, n).rotateX(-Math.PI / 2), pp = pg.attributes.position, q0 = Math.atan2(a[1] - CROSSING.z, a[0] - CROSSING.x); for (let i = 0; i < pp.count; i++) pp.setY(i, height(CROSSING.x + pp.getX(i), CROSSING.z + pp.getZ(i))); const uO = { value: 0 }, uF = { value: 0 };
  const pm = skin(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), { key: 'wsGlue', uniforms: { uO, uF, uA0: { value: q0 } }, vertexPars: 'varying vec2 vG;', vertexPos: 'vG = position.xz;',
    fragPars: /* glsl */`uniform float uO, uF, uA0; varying vec2 vG;
      float glField(vec2 p){ float r = length(p), a = atan(p.y, p.x), n = 0.5 + 0.22 * sin(a * 3.0 + 1.0) + 0.16 * sin(a * 5.0 + 2.6) + 0.12 * sin(a * 8.0); float edge = ${R.toFixed(2)} * mix(0.62, 0.86, uO) * (0.84 + 0.26 * n); edge = min(edge, ${(R - 0.15).toFixed(2)}); vec2 ax = vec2(cos(uA0), sin(uA0)); float spout = 0.62 - abs(dot(p, vec2(-ax.y, ax.x))); return max(edge - r, min(spout, min(dot(p, ax), ${(R - 0.15).toFixed(2)} - r))); }`,
    fragColor: 'float gh = glField(vG), gw = max(fwidth(gh), 0.004), in_ = smoothstep(-gw, gw, gh), rim_ = 1.0 - smoothstep(0.26 - gw, 0.26 + gw, gh); vec2 gp = vG + vec2(0.05 * sin(uTime * 0.5), 0.05 * cos(uTime * 0.43)); float gn = texture2D(tNoise, vec2(gp.x + gp.y * 0.6, gp.y * 2.2) * 0.075).r, gg = smoothstep(0.655, 0.655 + fwidth(gn) * 1.5, gn); vec3 wet = mix(vec3(0.95, 0.40, 0.045), vec3(1.0, 0.66, 0.20), rim_); wet = mix(wet, vec3(1.0, 0.97, 0.85), gg * (1.0 - rim_)); diffuseColor.rgb = mix(vec3(0.93, 0.62, 0.26), wet, uF); diffuseColor.a = in_ * mix(0.10 + 0.20 * rim_, 0.90, uF); if (diffuseColor.a < 0.01) discard;',
    fragEmissive: 'totalEmissiveRadiance += diffuseColor.rgb * 0.06 * uF;' }); pm.userData.ink = 0;
  const lake = new THREE.Mesh(pg, pm); lake.position.set(CROSSING.x, 0.012, CROSSING.z); lake.receiveShadow = true; lake.name = 'glue'; lake.renderOrder = 2; group.add(lake);
  let ts = 0, to = 0, tf = 0; return { squeeze(k) { ts = k; }, puddle(o, f) { to = o; tf = f; }, update(dt) { const k = 1 - Math.exp(-dt * 3); uSq.value += (ts - uSq.value) * (1 - Math.exp(-dt * 9)); uO.value += (to - uO.value) * k; uF.value += (tf - uF.value) * k; } };
}

// ------------------------------------------------------------------ cobalt
/** What ran out of the jar: a heap with tongues, and a trail of small feet through it. */
export function pigment(ctx: ArtContext, group: THREE.Group, b: Batch): void {
  const rng = new Rng('cobalt'), blue = '#2f5ee8', N = ctx.quality.name === 'low' ? 56 : 88, S = 8, cx = -26.0, cz = -16.0, g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), pos = g.attributes.position; const x0 = -27.9, z0 = -18.4;
  const heaps: [number, number, number, number][] = [[x0, z0 + 0.3, 1.5, 0.42], [x0 + 0.4, z0 + 1.3, 1.6, 0.34], [x0 + 0.1, z0 + 2.5, 1.15, 0.22], [x0 + 1.7, z0 + 2.0, 1.0, 0.18], [x0 + 1.4, z0 + 3.3, 0.8, 0.13], [x0 + 2.9, z0 + 3.0, 0.55, 0.1], [x0 + 0.7, z0 + 4.3, 0.5, 0.09]];
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + cx, z = pos.getZ(i) + cz; let h = 0; for (const [bx, bz, r, k] of heaps) { const d = Math.hypot(x - bx, z - bz) / r; if (d < 1.25) h = Math.max(h, k * (1 - d * d)); } const out = clamp01((x + 29.6) * 2) * clamp01((S / 2 - Math.max(Math.abs(x - cx), Math.abs(z - cz))) * 3); pos.setY(i, height(x, z) + (h * out > 0.012 ? h * out + 0.02 : -0.12)); }
  g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ color: blue, roughness: 0.95 }); m.userData.ink = 0.5; const o = new THREE.Mesh(g, skin(m, { key: 'wsHeap' })); o.position.set(cx, 0, cz); o.receiveShadow = o.castShadow = true; o.name = 'cobalt'; group.add(o);
  for (let i = 0; i < 16; i++) { const t = i / 15, x = x0 + 2.2 + t * 2.4 + rng.range(-0.15, 0.15) + (i % 2 ? 0.28 : -0.1), z = z0 + 3.8 + t * 5.5, r = 0.2 * (1 - 0.45 * t); if (Math.abs(local(ATLAS, x, z)[1]) > ATLAS.hz + 0.6) b.add(cyl(r, r * 0.9, 0.03, 10), 'matte', { at: [x, height(x, z), z], color: blue }); } void pageY;
}

// ------------------------------------------------------------------ flame, steam, coffee
/** three flat tongues, one inside the other */
export function flame(ctx: ArtContext, group: THREE.Group, at: V3): Moving {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4).translate(0, 0.98, 0), new THREE.ShaderMaterial({ name: 'ws-flame', transparent: true, depthWrite: false, uniforms: { uTime: U.uTime },
    vertexShader: 'varying vec2 q; void main(){ q = uv; vec4 o = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * vec3(1.0, 1.0, 0.4)); o.xyz += vec3(1.0, 0.0, 0.0) * position.x + up * position.y; gl_Position = projectionMatrix * o; }',
    fragmentShader: 'uniform float uTime; varying vec2 q; float tongue(vec2 p, float s){ float y = p.y / s; if (y <= 0.0 || y >= 1.0) return 0.0; float x = p.x / s + 0.10 * y * y * sin(uTime * 3.1 + y * 3.0), w = 0.62 * sqrt(y) * pow(1.0 - y, 0.75), e = max(fwidth(x), 0.01); return smoothstep(w + e, w - e, abs(x)); } void main(){ vec2 p = vec2((q.x - 0.5) * 1.3, (q.y - 0.1) * 2.4); float a = tongue(p, 1.75), b = tongue(p - vec2(0.0, 0.03), 1.22), c = tongue(p - vec2(0.0, 0.06), 0.72); vec3 k = vec3(1.5, 0.38, 0.06) * a; k = mix(k, vec3(2.4, 1.15, 0.20), b); k = mix(k, vec3(3.0, 2.5, 1.5), c); float r = length((p - vec2(0.0, 0.7)) * vec2(1.0, 0.72)), halo = 0.16 * smoothstep(0.66, 0.2, r); vec4 o = vec4(k, a); if (a < 0.01) o = vec4(vec3(1.2, 0.55, 0.18), halo); gl_FragColor = o; }' }));
  m.position.set(...at); m.layers.set(LAYER.FX); m.name = 'flame'; group.add(m); ctx.engine.lights.add({ x: at[0], y: at[1] + 1.0, z: at[2], color: '#ff9c4a', intensity: 26, radius: 15, night: 0.55, flicker: 0.10, priority: 3 });
  return { update(_dt, t) { m.scale.y = 1 + 0.05 * Math.sin(t * 5.3) + 0.04 * Math.sin(t * 8.7); } };
}
export function steam(ctx: ArtContext, group: THREE.Group, at: V3): void { group.add(new Motes(ctx.engine, { kind: 'steam', count: 30, from: [at[0] - 0.8, at[1], at[2]], to: [at[0] + 0.8, at[1], at[2]], jitter: 0.8, vel: [0.05, 1.25, -0.1], spread: 0.16, life: 4.6, size: 1.15, opacity: 0.10 }).object); }
/** nearly black, a pale rim of foam, and a swirl that never quite closes */
export function coffeeTop(group: THREE.Group): void {
  const { x, z } = PROPS.saucer; const m = skin(new THREE.MeshStandardMaterial({ color: '#4a2418', roughness: 0.28 }), { key: 'wsCoffee', fragColor: `vec2 cp = vWPos.xz - vec2(${x.toFixed(2)}, ${z.toFixed(2)}); float cr = length(cp), ca = atan(cp.y, cp.x) - uTime * 0.10, cw = fwidth(cr), sp = fract(ca / 6.28318 + cr * 0.62), sw = fwidth(cr) * 0.62 + 0.004; float arm = smoothstep(0.40 - sw, 0.40 + sw, sp) * (1.0 - smoothstep(0.62 - sw, 0.62 + sw, sp)) * step(0.35, cr) * step(cr, 1.7), rimf = smoothstep(1.92 - cw, 1.92 + cw, cr + 0.05 * sin(ca * 7.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.36, 0.17), max(arm * 0.55, rimf));` }); m.userData.ink = 0.2;
  const o = new THREE.Mesh(new THREE.CircleGeometry(2.17, 48).rotateX(-Math.PI / 2), m); o.position.set(x, 2.75, z); o.receiveShadow = true; o.name = 'coffee'; group.add(o);
}
/** The brass end has a button on a red thread: that is what one pulls. */
export function tug(b: Batch): void { b.node('tug', [10.4, 0, -18.6], 0, (q) => { q.add(lathe([[0, 0], [0.72, 0], [0.8, 0.06], [0.8, 0.16], [0.74, 0.22], [0.6, 0.22], [0.54, 0.14], [0, 0.13]], 34, { bevel: 0.015 }), 'ceramic', { color: '#e2503c' }); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.78; q.add(cyl(0.09, 0.09, 0.01, 9), 'coal', { at: [Math.sin(a) * 0.22, 0.133, Math.cos(a) * 0.22] }); } q.add(tube([[0.16, 0.15, 0.16], [0.0, 0.2, 0], [-0.16, 0.15, -0.16]], 0.04, { around: 6, seg: 8 }), 'silk', { color: '#e9dfca' }); q.add(tube([[0.1, 0.12, 0.7], [0.5, 0.05, 1.3], [1.0, 0.05, 1.9], [1.35, 0.1, 2.6]], 0.045, { around: 6, seg: 16 }), 'silk', { color: '#e2503c' }); }); }
