/** The object itself: cut slab with strata, turned hardwood plinth, engraved brass plate, brass feet. See docs/kit-land.md. */
import * as THREE from 'three';
import '@fontsource-variable/besley';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, type Patch } from '@/render/patch';
import { onLang, tr } from '@/core/i18n';
import { smooth } from '@/core/math';
import { keepRows } from '@/core/detail';
import { landOf } from '../terrain/field';
import { rimOf } from '../terrain/mesh';
import { noiseTex } from '../terrain/bank';
import { outlinePoints, perimeter, rimAt, type RimPoint } from '../terrain/outline';
import { buildStrata, STRATA, type StrataName, type Stratum } from './strata';
import { STRATA_ROWS } from './strata';
import { buildEmbeds, type EmbedOpts } from './embed';
export { STRATA, type Stratum, type StrataName } from './strata';

export type WoodName = 'walnut' | 'oak' | 'ebony' | 'mahogany' | 'ash' | 'painted';
export interface PlinthOpts {
  /** named recipe or your own list from the surface down (max 5) */
  strata?: StrataName | Stratum[];
  /** how much rock shows below the lowest front edge, units. Default 2.4 */
  depth?: number;
  /** strength of the carved relief on the cut side, default 1 */
  relief?: number;
  wood?: WoodName;
  /** lacquer colour for `painted` */
  paint?: THREE.ColorRepresentation;
  metal?: 'brass' | 'silver' | 'copper';
  plate?: boolean;
  /** stones, roots and fossils showing in the cut; false = a clean cut */
  embed?: EmbedOpts | false;
}
export interface Plinth { group: THREE.Group; /** y where the slab meets the wood */ baseY: number; /** y of the table the feet stand on */ tableY: number; /** outline offset of the widest part of the wood */ reach: number; dispose(): void }

/** moulding profile: [offset outward from the slab edge, y below the slab]. Sampled into arcs below. */
function profile(): { o: number; y: number; nx: number; ny: number; ao: number }[] {
  const p: [number, number][] = []; const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number, ry = r): void => { for (let i = 0; i <= n; i++) { const a = ((a0 + (a1 - a0) * i) / n) * 0 + a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]); } };
  const H = Math.PI / 2;
  p.push([-1.2, 0], [0.30, 0]); arc(0.42, 0.0, 0.10, Math.PI, 0, 8, 0.09);            // little raised bead that holds the slab
  p.push([0.52, -0.06]); p.push([0.60, -0.06]); arc(0.60, -0.30, 0.24, H, 0, 8);        // ovolo
  p.push([0.84, -0.36]); p.push([0.78, -0.36]); arc(0.98, -0.36, 0.20, Math.PI, Math.PI * 1.5, 6); // fillet and cove
  p.push([1.02, -0.56]); p.push([1.02, -0.60]);
  p.push([0.94, -0.62], [0.94, -2.14]);                                                 // fascia: carries the plate
  p.push([1.02, -2.16], [1.02, -2.22]); arc(1.02, -2.34, 0.12, H, -H, 8);               // astragal
  p.push([1.06, -2.46]); for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([1.06 + 0.62 * (smooth(0, 1, t) * 0.75 + t * 0.25), -2.48 - 0.74 * t]); } // cyma
  p.push([1.70, -3.24]); arc(1.66, -3.36, 0.10, H, -H, 8, 0.12); p.push([1.2, -3.48], [-0.5, -3.48]);
  // dedupe, normals by neighbours with crease detection
  const q: [number, number][] = []; for (const a of p) { const l = q[q.length - 1]; if (!l || Math.hypot(a[0] - l[0], a[1] - l[1]) > 0.004) q.push(a); }
  const out: { o: number; y: number; nx: number; ny: number; ao: number }[] = []; const N = (i: number): [number, number] => { const a = q[i], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
  const need = new Set(keepRows(q.length, (a, k, b) => { const ux = q[b][0] - q[a][0], uy = q[b][1] - q[a][1]; return Math.abs((q[k][0] - q[a][0]) * uy - (q[k][1] - q[a][1]) * ux) / (Math.hypot(ux, uy) || 1); }));   // fewer steps in the mouldings where that cannot be seen
  for (let i = 0; i < q.length; i++) { if (!need.has(i)) continue; const a = i > 0 ? N(i - 1) : N(0), b = i < q.length - 1 ? N(i) : a; const cr = a[0] * b[0] + a[1] * b[1], cross = a[0] * b[1] - a[1] * b[0]; const ao = cross > 0.3 ? 0.55 : 1; if (cr > 0.75) { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); out.push({ o: q[i][0], y: q[i][1], nx: x / l, ny: y / l, ao }); } else { // bevel hard corners a hair
      out.push({ o: q[i][0], y: q[i][1], nx: a[0], ny: a[1], ao }, { o: q[i][0], y: q[i][1], nx: b[0], ny: b[1], ao }); } }
  return out;
}
const WOOD: Record<WoodName, { a: string; b: string; c: string; ring: number; rough: number; coat: number }> = {
  walnut: { a: '#2c1b12', b: '#5e4030', c: '#7d5a42', ring: 5.2, rough: 0.42, coat: 0.9 },
  oak: { a: '#75522e', b: '#ad8250', c: '#cda872', ring: 6.0, rough: 0.5, coat: 0.6 },
  ebony: { a: '#0b0908', b: '#1c1613', c: '#30251f', ring: 7, rough: 0.3, coat: 1 },
  mahogany: { a: '#34140d', b: '#6e3424', c: '#8f4d34', ring: 4.6, rough: 0.36, coat: 1 },
  ash: { a: '#a48c6e', b: '#cfbc9c', c: '#e6d9c0', ring: 5.4, rough: 0.55, coat: 0.45 },
  painted: { a: '#5a3e28', b: '#a07a50', c: '#c29c70', ring: 5, rough: 0.4, coat: 0.7 },
};
export function woodMaterial(name: WoodName, per: number, boards: number, paint?: THREE.ColorRepresentation): THREE.MeshPhysicalMaterial {
  const w = WOOD[name]; const painted = name === 'painted';
  const patch: Patch = { key: `plinthwood:${painted ? 1 : 0}`, uniforms: { tWNoise: { value: noiseTex() }, uWA: { value: new THREE.Color(w.a) }, uWB: { value: new THREE.Color(w.b) }, uWC: { value: new THREE.Color(w.c) }, uWP: { value: new THREE.Vector4(per, boards, w.ring, w.rough) }, uPaint: { value: new THREE.Color(paint ?? '#1d3b36') } },
    vertexPars: 'attribute vec4 aWood; varying vec4 vWood;', vertexPos: 'vWood = aWood;',
    fragPars: /* glsl */`varying vec4 vWood; uniform sampler2D tWNoise; uniform vec3 uWA, uWB, uWC, uPaint; uniform vec4 uWP; float wdR, wdAO, wdCoat; vec2 wdN;
      float wdRing(vec3 q, float id){ vec2 pith = vec2(-2.6 - 1.4*fract(id*0.37+0.2), -4.4 + 3.0*fract(id*0.61)); float w1 = texture2D(tWNoise, vec2(q.x*0.0055 + id*0.31, 0.13+id*0.17)).r - 0.5, w2 = texture2D(tWNoise, vec2(q.x*0.021 + id*0.7, (q.y+q.z)*0.018)).g - 0.5; return length((q.yz - pith)*vec2(1.0, 1.25) + vec2(w1*1.7, w1*1.2))*uWP.z + w2*1.1; }`,
    fragColor: /* glsl */`float seg = uWP.x/uWP.y; float bs = vWood.x + seg*0.5; float id = mod(floor(bs/seg), uWP.y); float js = abs(fract(bs/seg)-0.5)*seg; js = seg*0.5 - js; vec3 q = vec3((fract(bs/seg)-0.5)*seg, vWood.yz); float R = wdRing(q, id); float f = fract(R); float rw = 0.55 + 0.9*fract(sin(floor(R)*12.9898 + id*4.1)*437.58); float fw = fwidth(R); float late = smoothstep(0.30, 0.90, f)*smoothstep(1.0, 0.96 - 0.5*fw, f); late = mix(late*rw, 0.33, smoothstep(0.30, 0.85, fw));
      float s1 = q.y*1.3 + q.z; float fine = texture2D(tWNoise, vec2(q.x*0.045, s1*1.7 + id*0.2)).b, fib = texture2D(tWNoise, vec2(q.x*0.10+0.4, (q.y+q.z*1.2)*4.7)).b, pore = texture2D(tWNoise, vec2(q.x*0.42+0.17, (q.y*1.1+q.z)*13.0)).b; float big = texture2D(tWNoise, vec2(q.x*0.007+id*0.21, (q.y+q.z)*0.04)).r;
      vec3 wc = mix(uWB, uWC, clamp(big*1.5-0.35 + (fine-0.5)*0.5, 0.0, 1.0)); wc = mix(wc, uWA, late*0.55); wc *= 0.84 + 0.32*fib; float po = smoothstep(0.70, 0.88, pore)*(0.4+0.6*late); wc = mix(wc, uWA*0.6, po*0.45); wc *= 0.93 + 0.14*fract(id*0.618);
      vec3 vd = normalize(cameraPosition - vWPos); float fig = texture2D(tWNoise, vec2(q.x*0.062 + dot(vd.xz, vec2(0.7, 0.3))*0.10, (q.y+q.z)*0.025 + id*0.3)).g; wc *= 0.88 + 0.26*smoothstep(0.25, 0.8, fig);
      wdR = uWP.w + 0.08*late + 0.18*po; wdCoat = 1.0; wdN = vec2(0.0); float jn = smoothstep(0.018, 0.004, js); wc *= 1.0 - 0.7*jn;
      ${painted ? /* glsl */`float wear = smoothstep(0.62, 1.0, vWood.w*0.85 + (big-0.5)*0.9 + (fine-0.5)*0.6); vec3 pc = uPaint*(0.90+0.20*fib); wc = mix(pc, wc, wear); wdR = mix(0.34 + 0.1*pore, wdR, wear); wdCoat = 1.0-wear;` : /* glsl */`float hi = smoothstep(0.4, 1.0, vWood.w); wc *= 1.0 + 0.30*hi;`}
      float dust = texture2D(tWNoise, vWPos.xz*0.09).r*smoothstep(0.7, 1.0, vWNrm.y); wdR += 0.18*dust; wdAO = 1.0; diffuseColor.rgb = wc;`,
    fragRough: 'roughnessFactor = clamp(wdR, 0.08, 1.0);',
    fragPhys: 'material.clearcoat *= wdCoat; material.clearcoatRoughness = clamp(material.clearcoatRoughness + 0.10*texture2D(tWNoise, vWPos.xz*0.13 + vWPos.y*0.2).r, 0.03, 1.0);',
  };
  const m = patchMaterial(new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: w.coat, clearcoatRoughness: 0.1 }), patch); m.name = 'plinth-wood'; m.userData.noWet = true; m.userData.noCaustics = true; return m;
}
const METAL = { brass: '#d9a441', silver: '#cfd3d6', copper: '#d07a4a' };
export function plateMetal(metal: keyof typeof METAL = 'brass', extra: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  const m = patchMaterial(new THREE.MeshStandardMaterial({ color: METAL[metal], metalness: 1, roughness: 0.3, ...extra }), { key: 'plinthmetal', uniforms: { tWNoise: { value: noiseTex() } }, fragPars: 'uniform sampler2D tWNoise;', fragRough: 'float sm_ = texture2D(tWNoise, vWPos.xy*0.23+vWPos.z*0.11).r, sc_ = texture2D(tWNoise, vec2(vWPos.x*0.35+vWPos.z*0.2, vWPos.y*6.0)).b; if (metalnessFactor > 0.5){ roughnessFactor = clamp(roughnessFactor + (sm_-0.5)*0.16 + (sc_-0.5)*0.16, 0.12, 1.0); diffuseColor.rgb *= mix(vec3(0.90, 0.85, 0.76), vec3(1.05), smoothstep(0.15, 0.55, sm_)); }' });
  m.userData.noWet = true; m.userData.noCaustics = true; m.name = 'plinth-metal'; return m;
}

function sweep(def: LevelDef, y0: number): { geo: THREE.BufferGeometry; per: number } {
  const b = def.bounds, pr = profile(); const pts: RimPoint[] = []; const per = perimeter(b); { let s = 0; while (s < per - 1e-3) { pts.push(rimAt(b, s)); const a = rimAt(b, s + 0.01), c = rimAt(b, s + 0.6), far = rimAt(b, s + 4.4); if (Math.abs(a.nx - far.nx) + Math.abs(a.nz - far.nz) < 1e-3) { s += 4.4; continue; } /* straight runs need no more */ s += Math.abs(a.nx - c.nx) + Math.abs(a.nz - c.nz) > 1e-3 ? (b.type === 'circle' ? 0.55 : Math.max(0.16, b.r * 0.09)) : 1.1; } }
  const C = pts.length + 1, R = pr.length; const P = new Float32Array(C * R * 3), N = new Float32Array(C * R * 3), W = new Float32Array(C * R * 4), uv = new Float32Array(C * R * 2); let len = 0; const cum = pr.map((p, i) => (i ? (len += Math.hypot(p.o - pr[i - 1].o, p.y - pr[i - 1].y)) : 0));
  const convex = pr.map((p, i) => { const a = pr[Math.max(0, i - 1)], c = pr[Math.min(R - 1, i + 1)]; return Math.max(0, Math.min(1, (a.nx * c.ny - a.ny * c.nx) * -2.2)); });
  for (let c = 0; c < C; c++) { const r = pts[c % pts.length], s = c === C - 1 ? per : r.s; for (let j = 0; j < R; j++) { const p = pr[j], k = c * R + j; P[k * 3] = r.x + r.nx * p.o; P[k * 3 + 1] = y0 + p.y; P[k * 3 + 2] = r.z + r.nz * p.o; N[k * 3] = r.nx * p.nx; N[k * 3 + 1] = p.ny; N[k * 3 + 2] = r.nz * p.nx; W[k * 4] = s; W[k * 4 + 1] = p.o; W[k * 4 + 2] = p.y; W[k * 4 + 3] = convex[j]; uv[k * 2] = s; uv[k * 2 + 1] = cum[j]; } }
  const idx: number[] = []; for (let c = 0; c < C - 1; c++) for (let j = 0; j < R - 1; j++) { if (cum[j + 1] - cum[j] < 1e-5) continue; const a = c * R + j, d = a + R; idx.push(a, a + 1, d, d, a + 1, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aWood', new THREE.BufferAttribute(W, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return { geo: g, per };
}

/** engraved plate; redraws itself when the language changes */
function nameplate(def: LevelDef, mat: THREE.MeshStandardMaterial, curve: number): { mesh: THREE.Mesh; dispose(): void } {
  const W = 1536, H = 256, w = 9.6, h = 1.22; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true })!;
  const col = new Uint8Array(W * H * 4), nrm = new Uint8Array(W * H * 4), orm = new Uint8Array(W * H * 4); const T = (d: Uint8Array, srgb = false): THREE.DataTexture => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, W, H); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tc = T(col, true), tn = T(nrm), to = T(orm);
  const draw = (): void => {
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); cx.strokeStyle = '#000'; cx.fillStyle = '#000'; cx.lineWidth = 3.5; const rr = (i: number, r: number): void => { cx.beginPath(); cx.roundRect(i, i, W - 2 * i, H - 2 * i, r); cx.stroke(); }; rr(17, 20); cx.lineWidth = 1.6; rr(26, 13);
    const F = '"Besley Variable", Besley, "Clarendon", Rockwell, Georgia, serif'; const name = tr(def.name).toUpperCase(), place = tr(def.place); cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; const c2 = cx as CanvasRenderingContext2D & { letterSpacing: string };
    let fs = 98; c2.letterSpacing = '9px'; do { cx.font = `600 ${fs}px ${F}`; fs -= 3; } while (cx.measureText(name).width > W - 300 && fs > 30); cx.fillText(name, W / 2 + 4, 132); c2.letterSpacing = '3px'; cx.font = `italic 500 47px ${F}`; cx.fillText(place, W / 2, 203);
    const tw = cx.measureText(place).width / 2 + 34; cx.lineWidth = 2.2; for (const s of [-1, 1]) { cx.beginPath(); cx.moveTo(W / 2 + s * tw, 188); cx.lineTo(W / 2 + s * (tw + 150), 188); cx.stroke(); cx.beginPath(); cx.moveTo(W / 2 + s * (tw + 160), 182); cx.lineTo(W / 2 + s * (tw + 167), 188); cx.lineTo(W / 2 + s * (tw + 160), 194); cx.lineTo(W / 2 + s * (tw + 153), 188); cx.closePath(); cx.fill(); }
    const im = cx.getImageData(0, 0, W, H).data; const hgt = (x: number, y: number): number => im[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = ((H - 1 - y) * W + x) * 4, e = hgt(x, y); const dx = (hgt(x + 1, y) - hgt(x - 1, y)) + 0.5 * (hgt(x + 2, y) - hgt(x - 2, y)), dy = (hgt(x, y - 1) - hgt(x, y + 1)) + 0.5 * (hgt(x, y - 2) - hgt(x, y + 2)); const l = 1 / Math.sqrt(1 + dx * dx + dy * dy); nrm[k] = (-dx * l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy * l * 0.5 + 0.5) * 255; nrm[k + 2] = (l * 0.5 + 0.5) * 255; nrm[k + 3] = 255; col[k] = 30 + 225 * e; col[k + 1] = 22 + 233 * e; col[k + 2] = 16 + 239 * e; col[k + 3] = 255; orm[k] = 255; orm[k + 1] = 255 * (0.85 - 0.0 * e) * (e > 0.5 ? 0.32 / 0.85 : 1); orm[k + 2] = e > 0.5 ? 255 : 0; orm[k + 3] = 255; }
    tc.needsUpdate = tn.needsUpdate = to.needsUpdate = true;
  };
  draw(); void document.fonts?.load(`600 98px "Besley Variable"`).then(() => document.fonts.load(`italic 500 47px "Besley Variable"`)).then(draw, () => {}); const off = onLang(draw);
  // rounded slab with a soft bevel; uv from xy
  const s = new THREE.Shape(); const hw = w / 2, hh = h / 2, r = 0.16; s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false); s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false); s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: 3, curveSegments: 8 });
  if (curve > 0) { g.dispose(); const n = 48; g = new THREE.BoxGeometry(w, h, 0.07, n, 1, 1).translate(0, 0, 0.035); }
  const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; if (curve > 0) { const a = p.getX(i) / curve, R = curve + p.getZ(i); p.setXYZ(i, Math.sin(a) * R, p.getY(i), Math.cos(a) * R - curve); } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (curve > 0) g.computeVertexNormals();
  mat.map = tc; mat.normalMap = tn; mat.roughnessMap = to; mat.metalnessMap = to; mat.roughness = 1;
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.name = 'nameplate'; return { mesh, dispose: () => { off(); tc.dispose(); tn.dispose(); to.dispose(); g.dispose(); mat.dispose(); } };
}

export function buildPlinth(engine: Engine, def: LevelDef, o: PlinthOpts = {}): Plinth {
  const f = landOf(def), rim = rimOf(f), g = new THREE.Group(); let lo = 1e9, front = 0, nf = 0; for (const r of rim) { lo = Math.min(lo, r.y); if (r.nz > 0.7) { front += r.y; nf++; } } front = nf ? front / nf : lo;
  const baseY = Math.min(lo - 0.7, front - (o.depth ?? 2.4)); const strata: Stratum[] = typeof o.strata === 'object' ? o.strata : STRATA[o.strata ?? 'loam'];
  const wall = buildStrata(engine, f, rim, baseY, strata, o.relief ?? (o.strata === 'wood' ? 0.1 : 1)); g.add(wall); if (o.embed !== false) g.add(buildEmbeds(engine, wall, strata, STRATA_ROWS, perimeter(def.bounds), def.id, o.embed));
  const sw = sweep(def, baseY); const boards = def.bounds.type === 'rect' ? 4 : 6; const wood = new THREE.Mesh(sw.geo, woodMaterial(o.wood ?? 'walnut', sw.per, boards, o.paint)); wood.castShadow = wood.receiveShadow = true; wood.name = 'plinth'; g.add(wood);
  const metal = plateMetal(o.metal); const disposers: (() => void)[] = [() => { wall.geometry.dispose(); (wall.material as THREE.Material).dispose(); sw.geo.dispose(); (wood.material as THREE.Material).dispose(); metal.dispose(); }];
  const fz = def.bounds.type === 'rect' ? def.bounds.hz : def.bounds.r;
  if (o.plate !== false) {
    const np = nameplate(def, plateMetal(o.metal), def.bounds.type === 'circle' ? fz + 0.94 : 0); np.mesh.position.set(0, baseY - 1.38, fz + 0.935); g.add(np.mesh); disposers.push(np.dispose);
    const sg = new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55); const slot = new THREE.BoxGeometry(0.17, 0.028, 0.05); const dark = new THREE.MeshStandardMaterial({ color: '#2a1d10', roughness: 0.8 }); for (const s of [-1, 1]) { const x = s * 4.38, a = def.bounds.type === 'circle' ? x / (fz + 0.94) : 0; const m = new THREE.Mesh(sg, metal); m.position.set(a ? Math.sin(a) * (fz + 1.0) : x, baseY - 1.38, (a ? Math.cos(a) * (fz + 1.0) : fz + 0.995)); m.rotation.y = a; const k = new THREE.Mesh(slot, dark); k.position.set(0, 0, 0.045); k.rotation.z = 0.5 + s; m.add(k); g.add(m); }
  }
  // bun feet
  const prof: THREE.Vector2[] = [[0, 0.02], [0.62, 0.02], [0.66, -0.06], [0.56, -0.12], [0.52, -0.18], [0.72, -0.26], [0.88, -0.42], [0.92, -0.58], [0.84, -0.76], [0.66, -0.88], [0.44, -0.93], [0, -0.94]].map((a) => new THREE.Vector2(a[0], a[1])); const fg = new THREE.LatheGeometry(new THREE.SplineCurve(prof.slice(1, -1)).getPoints(28), 28); const nFeet = def.bounds.type === 'rect' ? 4 : 6; const feet = new THREE.InstancedMesh(fg, metal, nFeet); const M = new THREE.Matrix4(); const per = perimeter(def.bounds); (metal as THREE.Material).side = THREE.DoubleSide;
  for (let i = 0; i < nFeet; i++) { let r: RimPoint; if (def.bounds.type === 'rect') { const s = [1, 1, -1, -1][i], t = [1, -1, -1, 1][i]; const b = def.bounds, q = b.r * 0.72; r = { x: s * (b.hx - q * 0.42), z: t * (b.hz - q * 0.42), nx: s * 0.7, nz: t * 0.7, s: 0 }; } else r = rimAt(def.bounds, (per * (i + 0.5)) / nFeet); feet.setMatrixAt(i, M.makeTranslation(r.x, baseY - 3.46, r.z)); }
  feet.receiveShadow = true; feet.name = 'feet'; g.add(feet); disposers.push(() => fg.dispose());
  void outlinePoints;
  return { group: g, baseY, tableY: baseY - 4.4, reach: 1.76, dispose: () => disposers.forEach((d) => d()) };
}
