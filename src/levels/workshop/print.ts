/** The printer's corner: canvases, type, a pencil hand, and the shaders that keep print crisp however close one stands. */
import * as THREE from 'three';
import '@fontsource-variable/besley';
import '@fontsource-variable/besley/wght-italic.css';
import '@fontsource-variable/familjen-grotesk/wght.css';
import { Rng } from '@/core/rng';
import { shrink } from '@/core/detail';
import { patchMaterial, type Patch } from '@/render/patch';
import { U } from '@/render/shared';

/** one printed centimetre in world units */
export const CM = 0.625;
export const SERIF = '"Besley Variable", Besley, Rockwell, Georgia, serif', SANS = '"Familjen Grotesk Variable", "Familjen Grotesk", Helvetica, Arial, sans-serif';
export type Ctx = CanvasRenderingContext2D & { letterSpacing: string };
export const canvas = (w: number, h: number, bg?: string): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: false }) as Ctx; if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.textBaseline = 'alphabetic'; return [c, x]; };
export async function fontsReady(): Promise<void> { try { await Promise.all([`500 40px ${SERIF}`, `italic 500 40px ${SERIF}`, `700 40px ${SERIF}`, `500 40px ${SANS}`, `700 40px ${SANS}`].map((f) => document.fonts.load(f, 'Aaæøå0'))); } catch { /* fall back to system faces */ } }
/** everything this level made for itself and has to clear away again */
export const bin = new Set<{ dispose(): void }>();
export const keep = <T extends { dispose(): void }>(x: T): T => { bin.add(x); return x; };
export function texture(cv: HTMLCanvasElement, o: { srgb?: boolean; aniso?: number; repeat?: boolean; /** has no pixels to spare */ full?: boolean } = {}): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(o.full ? cv : shrink(cv)); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return keep(t);
}

// ------------------------------------------------------------------ typesetting
export const face = (b: { size: number; font?: string; weight?: number; italic?: boolean }): string => `${b.italic ? 'italic ' : ''}${b.weight ?? 480} ${b.size}px ${b.font ?? SERIF}`;
/** a single line; returns its width */
export function put(c: Ctx, s: string, x: number, y: number, o: { size: number; font?: string; weight?: number; italic?: boolean; color?: string; align?: CanvasTextAlign; track?: number; fit?: number }): number {
  let size = o.size; c.letterSpacing = `${o.track ?? 0}px`; c.font = face({ ...o, size }); if (o.fit) while (c.measureText(s).width > o.fit && size > 4) { size *= 0.95; c.font = face({ ...o, size }); }
  c.fillStyle = o.color ?? '#2a221c'; c.textAlign = o.align ?? 'left'; c.fillText(s, x, y); const w = c.measureText(s).width; c.letterSpacing = '0px'; c.textAlign = 'left'; return w;
}

// ------------------------------------------------------------------ the conservator's pencil hand (single-stroke letters on a 10-high body)
const HAND: Record<string, [number, string]> = {
  a: [5.4, '4.2,4.5 2.3,5 .7,3.4 .6,1.1 1.8,0 3.3,.9 4.2,3 4.3,4.9 4.2,1.2 5,.1'], b: [5, '1,9 .8,4 .8,.5 2.6,0 4.2,1.6 4,4 2.4,4.9 .9,3.4'], c: [4.5, '4,4.2 2.4,5 .7,3.4 .7,1.2 2.2,0 4,.8'], d: [5.4, '4.1,4.4 2.2,5 .6,3.2 .7,.9 2.2,0 3.8,1.2 4.3,4 4.6,9;4.3,3 4.3,1 5,.1'],
  e: [4.7, '.8,2.4 3.5,3 3.5,4.6 2.2,5 .7,3.4 .8,1 2.4,0 4.2,1'], f: [3.8, '4,8.4 2.8,9 2,7.4 1.9,3 1.6,-1.4;.4,4.9 3.6,5.2'], g: [5.1, '4.2,4.5 2.2,5 .6,3.4 .7,1.2 2.2,.3 3.8,1.6 4.3,4.8 4.2,-1.6 2.8,-3.6 .8,-2.8'], h: [5.3, '1,9 .8,4 .7,0;.8,2.6 2.4,4.9 3.9,4.4 4,1.2 4.8,.1'],
  i: [2.2, '1,5 .9,1 1.6,.1;1,6.8 1.1,7.2'], j: [2.6, '1.8,5 1.7,-1.6 .6,-3.4 -.8,-2.6;1.8,6.8 1.9,7.2'], k: [4.7, '1,9 .8,4 .7,0;3.9,5 .9,2.3;1.3,2.6 2.8,2 4.3,.1'], l: [2.2, '1,9 .8,3 1,.6 1.9,.1'], m: [6.9, '.7,5 .7,0;.7,3 1.9,4.9 3,4.2 3,0;3,3 4.3,4.9 5.5,4.2 5.5,1 6.3,.1'], n: [5.2, '.8,5 .7,0;.8,2.8 2.3,4.9 3.9,4.3 4,1.1 4.7,.1'],
  o: [5, '2.6,5 .8,3.6 .7,1.2 2.3,0 4.1,1.3 4.1,3.7 2.6,5 2,4.7'], p: [5, '.9,5 .8,0 .7,-3.8;.8,3.2 2.5,5 4.2,3.6 3.9,1 2.3,0 .9,1'], q: [5, '4.1,4.5 2.2,5 .6,3.4 .7,1.2 2.2,.2 3.8,1.6 4.2,4.8 4.1,-3.8'], r: [3.7, '.9,5 .8,0;.9,2.8 2,4.7 3.4,4.7'], s: [4.2, '3.6,4.4 2.2,5 .9,4.1 1.4,2.9 3.3,2 3.5,.8 2.2,0 .5,.6'], t: [3.7, '1.9,7.6 1.6,2 2,.3 3.3,.4;.4,5 3.4,5.1'],
  u: [5.3, '.8,5 .8,1.2 2,0 3.6,1 4.1,4.9;4.1,3 4.1,1 4.9,.1'], v: [4.4, '.6,5 2.1,0;2,0 3.9,5'], w: [6, '.5,5 1.5,0;1.5,0 2.9,4;2.9,4 4.3,0;4.3,0 5.5,5'], x: [4.4, '.6,5 3.9,0;3.8,5 .5,0'], y: [4.8, '.8,5 1.2,1.8 2.6,1.2 4,3;4.2,5 3.8,-1 2.6,-3.4 .8,-3'], z: [4.4, '.7,4.8 3.8,4.9;3.8,4.9 .6,.2;.6,.2 4,.1'],
  æ: [7.4, '3.6,4.4 2,5 .6,3.4 .7,1.1 1.9,0 3.4,1.2 3.7,4.6;3.5,2.5 6.3,3 6.2,4.6 5,5 3.7,3.4 3.8,1 5.2,0 6.9,1'], ø: [5, '2.6,5 .8,3.6 .7,1.2 2.3,0 4.1,1.3 4.1,3.7 2.6,5 2,4.7;4.7,6 .2,-1'], å: [5.4, '4.2,4.5 2.3,5 .7,3.4 .6,1.1 1.8,0 3.3,.9 4.2,3 4.3,4.9 4.2,1.2 5,.1;2.6,6.2 1.9,7 2.5,7.8 3.3,7.1 2.6,6.2'],
  A: [6.6, '.4,0 3.2,8.8;3.1,8.8 5.9,0;1.5,3.2 5,3.4'], B: [5.8, '1,8.8 .9,0;.9,8.6 4,8.4 3.8,5.2 1,4.7 4.6,4.2 4.4,.6 .9,.1'], D: [6.2, '1,8.8 .9,0;.6,8.7 4.2,8 5.4,4.4 4,.6 .8,.1'], E: [5.2, '4.6,8.6 1,8.7;1,8.8 .9,0;.9,0 4.7,.1;.9,4.7 3.8,4.8'], F: [5, '4.8,8.6 1,8.7;1,8.8 .9,0;.9,4.7 3.8,4.9'], G: [6.2, '5.2,7.4 3.2,8.9 .8,6 .8,2.4 3,0 5.2,1.2 5.3,3.8 3.4,3.8'],
  H: [6.2, '1,8.8 .9,0;5.2,8.8 5.2,0;.9,4.5 5.2,4.7'], I: [2.4, '1.2,8.8 1.1,0'], K: [5.8, '1,8.8 .9,0;5,8.8 1,4;1.4,4.4 5.3,0'], L: [4.8, '1,8.8 .9,.1;.8,.1 4.5,.2'], M: [7.4, '.8,0 1,8.8;1,8.8 3.7,3.4;3.7,3.4 6.4,8.8;6.4,8.8 6.6,0'], N: [6.4, '.9,0 .9,8.8;.9,8.8 5.3,0;5.3,0 5.4,8.8'], O: [6.6, '3.4,8.9 .9,6.6 .8,2.4 3.2,0 5.7,2.4 5.7,6.4 3.4,8.9 2.6,8.6'], P: [5.4, '1,8.8 .9,0;.8,8.6 4.2,8.2 4.4,5.2 1,4.4'],
  R: [5.8, '1,8.8 .9,0;.8,8.6 4.2,8.2 4.3,5.2 1,4.5 5,0'], S: [5.2, '4.5,7.8 2.8,8.9 1,7.4 1.6,5.2 4.2,3.6 4.4,1.2 2.4,0 .5,1.2'], T: [5.4, '.3,8.6 5.2,8.8;2.8,8.7 2.7,0'], V: [6, '.4,8.8 2.9,0;2.8,0 5.6,8.8'], Å: [6.6, '.4,0 3.2,7.6;3.1,7.6 5.9,0;1.5,3 5,3.2;3.2,8 2.5,8.8 3.2,9.7 4,8.8 3.2,8'], Ø: [6.6, '3.4,8.9 .9,6.6 .8,2.4 3.2,0 5.7,2.4 5.7,6.4 3.4,8.9;6.3,9.6 .2,-.8'],
  0: [5, '2.6,8.4 .8,5.8 .8,2.2 2.5,0 4.2,2.4 4.2,6 2.6,8.4'], 1: [3, '.5,6.6 1.9,8.5;1.9,8.5 1.8,0'], 2: [5, '.8,6.6 2.2,8.4 4,7 3.6,4.4 .6,.1 4.4,.2'], 3: [4.8, '.8,8 3.8,8 2,5 4,3.4 3.4,.6 .6,.4'], 4: [5, '2.6,8.5 .5,2.8;.5,2.8 4.5,2.9;3.3,5 3.2,0'], 5: [4.8, '4,8.4 1.2,8.4 1,5 3.4,5 4,2 2.4,0 .6,.6'], 6: [4.8, '3.6,8.4 1.2,5 .8,1.8 2.4,0 4.1,1.8 3,4.2 1,3'], 7: [4.6, '.5,8.3 4.1,8.4;4.1,8.4 1.7,0'], 8: [4.8, '3.8,7.2 2.4,8.5 1.1,7 3.9,2.6 2.4,0 .8,1.8 3.8,7.2'], 9: [4.8, '3.9,6.4 2.4,8.4 .9,6.6 2,4.6 3.9,6 3.4,0'],
  '.': [1.8, '.8,.1 .9,.3'], ',': [1.8, '1,.4 .5,-1.2'], ':': [2, '.9,.3 1,.5;.9,3.6 1,3.8'], '?': [4.2, '.7,7 2.2,8.6 3.7,7 2,4.2 1.9,2.6;1.9,.2 2,.4'], '!': [2, '1.2,8.6 1,2.6;.9,.2 1,.4'], '-': [3.4, '.6,3.2 2.9,3.3'], '–': [4.6, '.4,3.2 4.2,3.3'], '(': [2.6, '2.2,9 .8,5 2,-1'], ')': [2.6, '.6,9 2,5 .8,-1'], '/': [3.8, '3.4,9 .4,-1'], "'": [1.6, '.9,9 .7,7'],
};
/** Write a line by hand. size = height of the capitals in px. Returns the width. */
export function hand(c: Ctx, s: string, x: number, y: number, size: number, rng: Rng, o: { color?: string; width?: number; tilt?: number; strike?: boolean } = {}): number {
  const k = size / 8.8; let X = x; c.save(); c.strokeStyle = o.color ?? '#3a3a40'; c.lineCap = c.lineJoin = 'round'; const slant = 0.14, tl = o.tilt ?? 0;
  for (const ch of s) {
    if (ch === ' ') { X += k * 3.2; continue; } const g = HAND[ch] ?? HAND[ch.toLowerCase()]; if (!g) { X += k * 3; continue; } const big = !HAND[ch] ? 1.35 : 1, jy = (rng.next() - 0.5) * k * 0.7, jr = 1 + (rng.next() - 0.5) * 0.1; c.lineWidth = (o.width ?? size * 0.075) * (0.85 + 0.3 * rng.next()); c.globalAlpha = 0.78 + 0.22 * rng.next();
    for (const st of g[1].split(';')) { const p = st.split(' ').map((q) => { const [a, b] = q.split(',').map(Number); return [X + (a * jr * big + b * slant) * k, y - b * jr * big * k + jy + (X - x) * tl]; }); c.beginPath(); c.moveTo(p[0][0], p[0][1]); if (p.length === 2) c.lineTo(p[1][0], p[1][1]); else { for (let i = 1; i < p.length - 1; i++) { const m = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; c.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); } } c.stroke(); }
    X += g[0] * k * big;
  }
  if (o.strike) { c.lineWidth = size * 0.08; c.beginPath(); c.moveTo(x - size * 0.2, y - size * 0.3); c.quadraticCurveTo((x + X) / 2, y - size * 0.45, X + size * 0.2, y - size * 0.32); c.stroke(); }
  c.restore(); return X - x;
}

// ------------------------------------------------------------------ materials
/** patchMaterial with the shared noise texture at hand (tNoise: r soft fbm, g fine fbm, b veins, a blobs) */
export const skin = <M extends THREE.Material>(m: M, p: Patch): M => { patchMaterial(m, { ...p, uniforms: { tNoise: U.tNoise, ...p.uniforms }, fragPars: `uniform sampler2D tNoise; ${p.fragPars ?? ''}` }); return keep(m); };
/** Flat colour prints (pages, labels, cards, gilding): paint on paper, nothing else. `cut` = alpha-tested shapes, `decal` = lies on something */
export function paperMat(map: THREE.Texture, o: { rough?: number; cut?: boolean; decal?: boolean; side?: THREE.Side; color?: string; ink?: number } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, color: o.color ?? '#ffffff', roughness: o.rough ?? 0.85, side: o.side ?? THREE.FrontSide, polygonOffset: !!o.decal, polygonOffsetFactor: -2, polygonOffsetUnits: -4, alphaTest: 0.5 }); m.userData.ink = o.ink ?? (o.decal ? 0 : 0.35); return keep(m);
}

/** Line prints that must stay sharp at any distance: r = first ink, g = second ink, b = where it is worn. Edges are re-sharpened per pixel, so a modest texture survives a macro shot. */
export interface LinePrint { base: string; inkA: string; inkB: string; /** the worn or shaded colour */ stain: string; kind: keyof typeof KIND; rough: number; metal?: number; ink?: number }
const KIND = { cloth: 0, steel: 1, mat: 2, wood: 3, leaves: 4 };
export function lineMat(map: THREE.Texture, o: LinePrint, extra: Record<string, THREE.IUniform> = {}): THREE.MeshStandardMaterial {
  const C = (s: string): THREE.Color => new THREE.Color(s); const m = new THREE.MeshStandardMaterial({ roughness: o.rough, metalness: o.metal ?? 0 });
  const patch: Patch = { key: 'wsLine', uniforms: { uKind: { value: KIND[o.kind] }, uWave: { value: new THREE.Vector4(0, 0, 1, 0) }, tLine: { value: map }, uBase: { value: C(o.base) }, uInkA: { value: C(o.inkA) }, uInkB: { value: C(o.inkB) }, uStain: { value: C(o.stain) }, ...extra },
    vertexPars: 'attribute vec2 aPos; attribute vec2 aTan; varying vec2 vUvL; varying vec2 vPL; uniform vec4 uWave;', vertexPos: /* glsl */`vUvL = uv; vPL = aPos;
        { float d_ = (aPos.x - uWave.x) / uWave.z; transformed.y += exp(-d_ * d_ * 3.0) * uWave.y; }
`,
    vertexNormal: /* glsl */`{ float d_ = (aPos.x - uWave.x) / uWave.z; float s_ = -6.0 * d_ * exp(-d_ * d_ * 3.0) * uWave.y / uWave.z; objectNormal = normalize(objectNormal - vec3(aTan.x, 0.0, aTan.y) * s_); }`,
    fragPars: /* glsl */`uniform sampler2D tLine; uniform int uKind; uniform vec3 uBase, uInkA, uInkB, uStain; varying vec2 vUvL, vPL;
      float crisp(float v){ vec2 px_ = fwidth(vUvL) * vec2(textureSize(tLine, 0)); float far_ = smoothstep(0.7, 1.6, max(px_.x, px_.y)), w = clamp(fwidth(v) * 0.75, 0.04, 0.5); return mix(smoothstep(0.5 - w, 0.5 + w, v), min(1.0, v * 1.25), far_); }
      float edge(float e, float x){ float w = max(fwidth(x) * 0.75, 1e-4); return smoothstep(e - w, e + w, x); }
      float gridL(float x, float wid){ float f = abs(fract(x - 0.5) - 0.5), w = fwidth(x); return (1.0 - smoothstep(wid - w, wid + w, f)) * min(1.0, wid * 2.2 / max(w, 1e-5)); }`,
    fragColor: /* glsl */`vec4 q = texture2D(tLine, vUvL); vec2 wp = vPL; vec3 col = uBase; float a = crisp(q.r), b = crisp(q.g);
      if (uKind == 0) {        // oilcloth: one yellow, a deeper hem, two or three rubbed places
        col = mix(col, uStain, 0.55 * edge(1.27, abs(wp.y))); col = mix(col, mix(uBase, vec3(1.0, 0.97, 0.86), 0.55), crisp(q.b)); col = mix(col, uInkA, a); col = mix(col, uInkB, b);
      } else if (uKind == 1) { // steel: two broad slanted glints with a hard edge, engraved figures
        float g = fract((wp.x + wp.y * 0.7) / 9.5 + 0.12), l = edge(0.30, g) * (1.0 - edge(0.52, g)) + edge(0.58, g) * (1.0 - edge(0.63, g)); col = mix(col, mix(uBase, vec3(1.0), 0.65), l); col = mix(col, uStain, edge(1.30, abs(wp.y)) * 0.6); col = mix(col, uInkA, max(a, b));
      } else if (uKind == 2) { // cutting mat: five-centimetre squares, and the small ones only for those who bend down
        float cell = ${CM.toFixed(4)}; vec2 g = (wp + vec2(20.3125, 14.0625)) / cell; float near = 1.0 - smoothstep(0.05, 0.12, max(fwidth(g.x), fwidth(g.y))), fine = max(gridL(g.x, 0.03), gridL(g.y, 0.03)) * 0.20 * near, bold = max(gridL(g.x / 5.0, 0.014), gridL(g.y / 5.0, 0.014)) * 0.44; vec2 e = abs(wp) - vec2(20.3125, 14.0625); float o_ = max(e.x, e.y), inside = step(o_, 0.02), frame = 1.0 - smoothstep(0.045, 0.045 + fwidth(o_) * 1.5, abs(o_));
        col = mix(col, uStain, 0.38 * crisp(q.b)); vec2 sq = floor(g / 5.0); col *= 1.0 + 0.035 * (mod(sq.x + sq.y, 2.0) * 2.0 - 1.0) * inside; col = mix(col, uInkB, b * 0.55); col = mix(col, uInkA, max(max(fine, bold) * inside, max(frame * 0.8, a * 0.92)));
      } else if (uKind == 4) { // edges of paper: a few drawn leaves stand for all of them
        float x = wp.y / 9.0 + 0.35 * sin(wp.x * 0.55 + wp.y * 0.02), f = fract(x), id = floor(x), w = fwidth(x), k = fract(sin(id * 12.9898) * 43758.5453); float ln = (1.0 - smoothstep(0.05 + 0.05 * k, 0.05 + 0.05 * k + w * 1.5, abs(f - 0.5))) * smoothstep(0.75, 0.3, w); col = mix(col, uStain, 0.18 * step(0.55, k) + ln * (0.35 + 0.3 * k));
      } else {                 // birch: long strokes that follow the grain
        float n = texture2D(tNoise, vec2(wp.x * 0.012, wp.y * 0.10)).r * 7.0, f = abs(fract(n) - 0.5); col = mix(col, uStain, 0.34 * (1.0 - smoothstep(0.05, 0.05 + fwidth(n) * 1.2, f)) * smoothstep(0.6, 0.2, fwidth(n))); col = mix(col, uStain, 0.5 * edge(1.32, abs(wp.y))); col = mix(col, uInkA, a); col = mix(col, uInkB, b);
      }
      diffuseColor.rgb = col;`,
    fragRough: 'if (uKind == 1) metalnessFactor *= 1.0 - max(a, b);',
  };
  const r = skin(m, patch); r.userData.ink = o.ink ?? 0.4; return r;
}
