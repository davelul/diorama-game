/** The object itself: cut slab with strata, turned hardwood plinth, engraved brass plate, brass feet. See docs/kit-land.md. */
import * as THREE from 'three';
import '@fontsource-variable/besley';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, type Patch } from '@/render/patch';
import { onLang, tr } from '@/core/i18n';
import { smooth } from '@/core/math';
import { keepRows, sides } from '@/core/detail';
import { landOf } from '../terrain/field';
import { rimOf } from '../terrain/mesh';
import { noiseTex } from '../terrain/bank';
import { pigment } from '../terrain/material';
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
const WOOD: Record<WoodName, { a: string; b: string; c: string; ring: number }> = {
  walnut: { a: '#5a3a2a', b: '#7c523a', c: '#96684a', ring: 1.5 },
  oak: { a: '#83582f', b: '#a27343', c: '#b98a58', ring: 1.6 },
  ebony: { a: '#2f2733', b: '#463b49', c: '#605264', ring: 1.7 },
  mahogany: { a: '#6e3024', b: '#934936', c: '#b0624a', ring: 1.4 },
  ash: { a: '#b2987a', b: '#cdb797', c: '#dfcdb0', ring: 1.5 },
  painted: { a: '#8a643f', b: '#a98054', c: '#c39b6e', ring: 1.5 },
};
/** Painted wood: boards in one flat colour each, a few broad strokes of grain that swell and lift like a brush, a light edge along the mouldings. */
export function woodMaterial(name: WoodName, per: number, boards: number, paint?: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  const w = WOOD[name], painted = name === 'painted';
  const patch: Patch = { key: `plinthwood2:${painted ? 1 : 0}`, uniforms: { tWNoise: { value: noiseTex() }, uWA: { value: new THREE.Color(w.a) }, uWB: { value: new THREE.Color(w.b) }, uWC: { value: new THREE.Color(w.c) }, uWP: { value: new THREE.Vector4(per, boards, w.ring, 0) }, uPaint: { value: pigment(paint ?? '#2f5e54') } },
    vertexPars: 'attribute vec4 aWood; varying vec4 vWood;', vertexPos: 'vWood = aWood;',
    fragPars: /* glsl */`varying vec4 vWood; uniform sampler2D tWNoise; uniform vec3 uWA, uWB, uWC, uPaint; uniform vec4 uWP;
      float wdRing(vec3 q, float id){ vec2 pith = vec2(-2.6 - 1.4*fract(id*0.37+0.2), -4.4 + 3.0*fract(id*0.61)); float w1 = texture2D(tWNoise, vec2(q.x*0.0045 + id*0.31, 0.13+id*0.17)).r - 0.5, w2 = texture2D(tWNoise, vec2(q.x*0.013 + id*0.7, (q.y+q.z)*0.02)).g - 0.5; return length((q.yz - pith)*vec2(1.0, 1.25) + vec2(w1*1.6, w1*1.2))*uWP.z + w2*0.5; }`,
    fragColor: /* glsl */`float seg = uWP.x/uWP.y, bs = vWood.x + seg*0.5, id = mod(floor(bs/seg), uWP.y), js = seg*0.5 - abs(fract(bs/seg)-0.5)*seg; vec3 q = vec3((fract(bs/seg)-0.5)*seg, vWood.yz); float R = wdRing(q, id), f = fract(R), n = floor(R), fw = max(fwidth(R), 1e-4), px = fwidth(vWood.x) + 0.004;
      // how hard the brush presses on this stroke, here
      vec2 br = texture2D(tWNoise, vec2(q.x*0.030 + n*0.37 + id*0.21, 0.09*n)).rg; float wa = 0.26*smoothstep(0.36, 0.66, br.x), wb = 0.20*smoothstep(0.46, 0.72, br.y), calm = smoothstep(0.7, 0.2, fw);
      vec3 wc = mix(uWB, uWC, 0.28*step(0.5, fract(id*0.618 + 0.3))); wc = mix(wc, uWA, calm*0.85*smoothstep(wa + fw, wa, abs(f - 0.30))*step(0.02, wa)); wc = mix(wc, uWC, calm*0.9*smoothstep(wb + fw, wb, abs(f - 0.78))*step(0.02, wb));
      ${painted ? 'float wear = smoothstep(0.80, 0.84, vWood.w*0.9 + (br.x-0.5)*0.9); wc = mix(uPaint*mix(vec3(1.0), vec3(0.90, 0.92, 0.96), calm*smoothstep(wa + fw, wa, abs(f - 0.30))*step(0.02, wa)), wc, wear);' : ''}
      wc = mix(wc, wc*1.32 + 0.02, smoothstep(0.42, 0.52, vWood.w + (br.y-0.5)*0.35)); wc *= 1.0 - 0.45*smoothstep(0.030 + px, 0.030, js); diffuseColor.rgb = wc;`,
    fragRough: 'roughnessFactor = 0.62;',
  };
  const m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.62 }), patch); m.name = 'plinth-wood'; Object.assign(m.userData, { noWet: true, noCaustics: true, ink: 0.5 }); return m;
}
const METAL = { brass: '#e6b64a', silver: '#c3c9d2', copper: '#cc8258' };
export function plateMetal(metal: keyof typeof METAL = 'brass', extra: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: METAL[metal], metalness: 0.55, roughness: 0.34, ...extra }); Object.assign(m.userData, { noWet: true, noCaustics: true, ink: 0.7 }); m.name = 'plinth-metal'; return m;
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
  const W = 1024, H = 130, w = 9.6, h = 1.22, K = W / 1536; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d')!;
  const tc = new THREE.CanvasTexture(cv); tc.colorSpace = THREE.SRGBColorSpace; tc.generateMipmaps = true; tc.minFilter = THREE.LinearMipmapLinearFilter; tc.anisotropy = 8;
  const draw = (): void => { // drawn at 1536 wide; white is bare metal, dark brown the engraving, with a light lower lip
    const VH = H / K; cx.setTransform(K, 0, 0, K, 0, 0); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 1536, VH); cx.lineJoin = 'round'; const F = '"Besley Variable", Besley, "Clarendon", Rockwell, Georgia, serif', name = tr(def.name).toUpperCase(), place = tr(def.place), c2 = cx as CanvasRenderingContext2D & { letterSpacing: string }; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
    let fs = 104; c2.letterSpacing = '9px'; do { cx.font = `700 ${fs}px ${F}`; fs -= 3; } while (cx.measureText(name).width > 1536 - 250 && fs > 30);
    const ink = '#4a2c1c'; cx.strokeStyle = ink; cx.lineWidth = 6; cx.beginPath(); cx.roundRect(18, 18, 1536 - 36, VH - 36, 20); cx.stroke();
    cx.fillStyle = ink; cx.fillText(name, 772, 110); c2.letterSpacing = '3px'; cx.font = `italic 600 47px ${F}`; cx.fillText(place, 768, 164);
    const tw = cx.measureText(place).width / 2 + 40; for (const s of [-1, 1]) { cx.lineWidth = 4; cx.beginPath(); cx.moveTo(768 + s * tw, 150); cx.lineTo(768 + s * (tw + 150), 150); cx.stroke(); cx.beginPath(); cx.arc(768 + s * (tw + 168), 150, 7, 0, 7); cx.fill(); } tc.needsUpdate = true;
  };
  draw(); void document.fonts?.load(`600 98px "Besley Variable"`).then(() => document.fonts.load(`italic 500 47px "Besley Variable"`)).then(draw, () => {}); const off = onLang(draw);
  // rounded slab with a soft bevel; uv from xy
  const s = new THREE.Shape(); const hw = w / 2, hh = h / 2, r = 0.16; s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false); s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false); s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: 3, curveSegments: 8 });
  if (curve > 0) { g.dispose(); const n = 48; g = new THREE.BoxGeometry(w, h, 0.07, n, 1, 1).translate(0, 0, 0.035); }
  const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; if (curve > 0) { const a = p.getX(i) / curve, R = curve + p.getZ(i); p.setXYZ(i, Math.sin(a) * R, p.getY(i), Math.cos(a) * R - curve); } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (curve > 0) g.computeVertexNormals();
  mat.map = tc;
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.name = 'nameplate'; return { mesh, dispose: () => { off(); tc.dispose(); g.dispose(); mat.dispose(); } };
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
    const sg = new THREE.SphereGeometry(0.1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55); const slot = new THREE.BoxGeometry(0.17, 0.028, 0.05); const dark = new THREE.MeshStandardMaterial({ color: '#2a1d10', roughness: 0.8 }); for (const s of [-1, 1]) { const x = s * 4.38, a = def.bounds.type === 'circle' ? x / (fz + 0.94) : 0; const m = new THREE.Mesh(sg, metal); m.position.set(a ? Math.sin(a) * (fz + 1.0) : x, baseY - 1.38, (a ? Math.cos(a) * (fz + 1.0) : fz + 0.995)); m.rotation.y = a; const k = new THREE.Mesh(slot, dark); k.position.set(0, 0, 0.045); k.rotation.z = 0.5 + s; m.add(k); g.add(m); }
  }
  // bun feet
  const prof: THREE.Vector2[] = [[0, 0.02], [0.62, 0.02], [0.66, -0.06], [0.56, -0.12], [0.52, -0.18], [0.72, -0.26], [0.88, -0.42], [0.92, -0.58], [0.84, -0.76], [0.66, -0.88], [0.44, -0.93], [0, -0.94]].map((a) => new THREE.Vector2(a[0], a[1])); const fg = new THREE.LatheGeometry(new THREE.SplineCurve(prof.slice(1, -1)).getPoints(sides(20, 0.9)), sides(24, 0.9)); const nFeet = def.bounds.type === 'rect' ? 4 : 6; const feet = new THREE.InstancedMesh(fg, metal, nFeet); const M = new THREE.Matrix4(); const per = perimeter(def.bounds); (metal as THREE.Material).side = THREE.DoubleSide;
  for (let i = 0; i < nFeet; i++) { let r: RimPoint; if (def.bounds.type === 'rect') { const s = [1, 1, -1, -1][i], t = [1, -1, -1, 1][i]; const b = def.bounds, q = b.r * 0.72; r = { x: s * (b.hx - q * 0.42), z: t * (b.hz - q * 0.42), nx: s * 0.7, nz: t * 0.7, s: 0 }; } else r = rimAt(def.bounds, (per * (i + 0.5)) / nFeet); feet.setMatrixAt(i, M.makeTranslation(r.x, baseY - 3.46, r.z)); }
  feet.receiveShadow = true; feet.name = 'feet'; g.add(feet); disposers.push(() => fg.dispose());
  void outlinePoints;
  g.userData.noContact = true; return { group: g, baseY, tableY: baseY - 4.4, reach: 1.76, dispose: () => disposers.forEach((d) => d()) };
}
