/** The printer's corner: canvases, typesetting, copper-plate engraving, a pencil hand, and the shaders that keep print crisp under a macro lens. */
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
export interface Block { x: number; y: number; w: number; size: number; lead?: number; font?: string; weight?: number; italic?: boolean; color?: string; indent?: number; drop?: string; justify?: boolean; align?: 'left' | 'center' | 'right' }
export const face = (b: { size: number; font?: string; weight?: number; italic?: boolean }): string => `${b.italic ? 'italic ' : ''}${b.weight ?? 480} ${b.size}px ${b.font ?? SERIF}`;
/** Set paragraphs in a justified column with word spacing, a drop cap if asked, and a printer's uneven inking. Returns the y after the last line. `maxY` breaks the column. */
export function typeset(c: Ctx, paras: string[], b: Block, rng: Rng, maxY = 1e9): number {
  const lead = b.lead ?? b.size * 1.36, space = b.size * 0.27; let y = b.y; c.font = face(b); c.fillStyle = b.color ?? '#2a221c'; c.textAlign = 'left'; const ink = b.color ?? '#2a221c';
  let dropW = 0, dropN = 0;
  if (b.drop) { const s = b.size * 4.1; c.save(); c.font = `700 ${s}px ${SERIF}`; c.fillStyle = '#7e2a1e'; dropW = c.measureText(b.drop).width + b.size * 0.35; c.fillText(b.drop, b.x, b.y + lead * 2.02); c.restore(); dropN = 3; }
  let line = 0;
  for (let p = 0; p < paras.length; p++) {
    const words = paras[p].split(' '); let i = 0, first = p > 0;
    while (i < words.length) {
      if (y > maxY) return y; const off = line < dropN ? dropW : first ? b.indent ?? b.size * 1.1 : 0, W = b.w - off; let w = 0, n = 0; while (i + n < words.length) { const a = c.measureText(words[i + n]).width; if (n && w + space * n + a > W) break; w += a; n++; }
      const last = i + n >= words.length, gap = !last && b.justify !== false && n > 1 ? Math.min((W - w) / (n - 1), space * 2.6) : space; let x = b.x + off; const total = w + gap * (n - 1); if (b.align === 'center') x += (W - total) / 2; else if (b.align === 'right') x += W - total;
      for (let k = 0; k < n; k++) { const s = words[i + k]; c.globalAlpha = 0.84 + 0.16 * rng.next(); c.fillStyle = ink; c.fillText(s, x, y + (rng.next() - 0.5) * b.size * 0.02); x += c.measureText(s).width + gap; }
      i += n; y += lead; line++; first = false;
    }
  }
  c.globalAlpha = 1; return y;
}
/** a single line; returns its width */
export function put(c: Ctx, s: string, x: number, y: number, o: { size: number; font?: string; weight?: number; italic?: boolean; color?: string; align?: CanvasTextAlign; track?: number; fit?: number }): number {
  let size = o.size; c.letterSpacing = `${o.track ?? 0}px`; c.font = face({ ...o, size }); if (o.fit) while (c.measureText(s).width > o.fit && size > 4) { size *= 0.95; c.font = face({ ...o, size }); }
  c.fillStyle = o.color ?? '#2a221c'; c.textAlign = o.align ?? 'left'; c.fillText(s, x, y); const w = c.measureText(s).width; c.letterSpacing = '0px'; c.textAlign = 'left'; return w;
}

// ------------------------------------------------------------------ engraving
/** Turn a grey drawing into a copper-plate engraving: swelling lines that follow the tone, cross-hatched in the darks. `tone` is drawn black on white. */
export function engrave(c: Ctx, tone: HTMLCanvasElement, x: number, y: number, w: number, h: number, o: { gap: number; angle?: number; ink?: string; cross?: number; wave?: number } ): void {
  const tw = tone.width, th = tone.height, d = tone.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, tw, th).data; const T = (u: number, v: number): number => { const i = (u * tw) | 0, j = (v * th) | 0; if (i < 0 || j < 0 || i >= tw || j >= th) return 0; const k = (j * tw + i) * 4; return 1 - d[k] / 255; };
  const pass = (ang: number, lo: number, gap: number, gain: number): void => {
    const ca = Math.cos(ang), sa = Math.sin(ang), R = Math.hypot(w, h) / 2, cx = x + w / 2, cy = y + h / 2, st = gap * 0.8; c.beginPath();
    for (let q = -R; q <= R; q += gap) {
      let up: number[] = [], dn: number[] = []; const flush = (): void => { if (up.length > 4) { c.moveTo(up[0], up[1]); for (let k = 2; k < up.length; k += 2) c.lineTo(up[k], up[k + 1]); for (let k = dn.length - 2; k >= 0; k -= 2) c.lineTo(dn[k], dn[k + 1]); c.closePath(); } up = []; dn = []; };
      for (let s = -R; s <= R; s += st) {
        const wv = (o.wave ?? 0) * Math.sin(s * 0.012 + q * 0.004) * gap * 6, X = cx + s * ca - (q + wv) * sa, Y = cy + s * sa + (q + wv) * ca; const t = X < x || Y < y || X > x + w || Y > y + h ? 0 : (T((X - x) / w, (Y - y) / h) - lo) * gain;
        if (t <= 0.03) { flush(); continue; } const r = Math.min(0.48, 0.05 + t * 0.42) * gap; up.push(X + sa * r, Y - ca * r); dn.push(X - sa * r, Y + ca * r);
      } flush();
    } c.fill();
  };
  c.fillStyle = o.ink ?? '#231b16'; const a = o.angle ?? 0.6; pass(a, 0.02, o.gap, 1.15); if (o.cross !== 0) pass(a + (o.cross ?? 1.05), 0.52, o.gap * 1.06, 1.5);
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
/** Flat colour prints (pages, labels, cards): paper fibre, a little tooth, soft light through the sheet. `cut` = alpha-tested label shapes. */
export function paperMat(map: THREE.Texture, o: { rough?: number; tooth?: number; cut?: boolean; decal?: boolean; side?: THREE.Side; metal?: boolean; color?: string } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: o.metal ? null : map, color: o.color ?? '#ffffff', roughness: o.rough ?? 0.82, metalness: o.metal ? 1 : 0, side: o.side ?? THREE.FrontSide, transparent: !!o.decal, depthWrite: !o.decal, polygonOffset: !!o.decal, polygonOffsetFactor: -2, polygonOffsetUnits: -4, alphaTest: o.decal ? 0 : 0.5 });
  if (o.metal) m.alphaMap = null; const patch: Patch = { key: `wsPaper${o.metal ? 'M' : ''}`, uniforms: { uTooth: { value: new THREE.Vector2(o.tooth ?? 1, 0) }, ...(o.metal ? { tFoil: { value: map } } : {}) },
    vertexPars: o.metal ? 'varying vec2 vFoil;' : '', vertexPos: o.metal ? 'vFoil = uv;' : undefined,
    fragPars: `uniform vec2 uTooth; ${o.metal ? 'uniform sampler2D tFoil; varying vec2 vFoil;' : ''} vec2 wsG(vec2 p){ float e = 0.004; float a = texture2D(tNoise, p).g, b = texture2D(tNoise, p + vec2(e, 0.0)).g, c = texture2D(tNoise, p + vec2(0.0, e)).g; return vec2(b - a, c - a); }`,
    fragColor: o.metal ? 'float fa = texture2D(tFoil, vFoil).a; float ww = texture2D(tNoise, vWPos.xz * 0.9 + vWPos.y).g; diffuseColor.a = smoothstep(0.35, 0.65, fa) * smoothstep(0.24, 0.34, ww); if (diffuseColor.a < 0.02) discard;' : 'float fb = texture2D(tNoise, vWPos.xz * 1.7 + vWPos.y * 0.7).g; diffuseColor.rgb *= 1.0 + (fb - 0.5) * 0.09 * uTooth.x;',
    fragRough: 'roughnessFactor *= 0.92 + 0.16 * texture2D(tNoise, vWPos.xz * 0.6).r;',
    fragNormal: 'vec2 g_ = wsG(vWPos.xz * 1.1 + vWPos.y * 0.31) * uTooth.x * 0.26; normal = normalize(normal + (viewMatrix * vec4(g_.x, 0.0, g_.y, 0.0)).xyz);' };
  return skin(m, patch);
}

/** Line prints that must stay sharp at any distance: r = first ink, g = second ink / cuts, b = wear, stains. Edges are re-sharpened per pixel, so a modest texture survives a macro shot. */
export interface LinePrint { base: string; inkA: string; inkB: string; stain: string; kind: keyof typeof KIND; rough: number; metal?: number; repeat?: boolean }
const KIND = { cloth: 0, steel: 1, mat: 2, wood: 3, leaves: 4 };
export function lineMat(map: THREE.Texture, o: LinePrint, extra: Record<string, THREE.IUniform> = {}): THREE.MeshStandardMaterial {
  const C = (s: string): THREE.Color => new THREE.Color(s); const m = new THREE.MeshStandardMaterial({ roughness: o.rough, metalness: o.metal ?? 0 });
  const patch: Patch = { key: 'wsLine', uniforms: { uKind: { value: KIND[o.kind] }, uWave: { value: new THREE.Vector4(0, 0, 1, 0) }, tLine: { value: map }, uBase: { value: C(o.base) }, uInkA: { value: C(o.inkA) }, uInkB: { value: C(o.inkB) }, uStain: { value: C(o.stain) }, ...extra },
    vertexPars: 'attribute vec2 aPos; attribute vec2 aTan; varying vec2 vUvL; varying vec2 vPL; uniform vec4 uWave;', vertexPos: /* glsl */`vUvL = uv; vPL = aPos;
        { float d_ = (aPos.x - uWave.x) / uWave.z; transformed.y += exp(-d_ * d_ * 3.0) * uWave.y; }
`,
    vertexNormal: /* glsl */`{ float d_ = (aPos.x - uWave.x) / uWave.z; float s_ = -6.0 * d_ * exp(-d_ * d_ * 3.0) * uWave.y / uWave.z; objectNormal = normalize(objectNormal - vec3(aTan.x, 0.0, aTan.y) * s_); }`,
    fragPars: /* glsl */`float lfH(float n){ return fract(sin(n * 12.9898) * 43758.5453); } uniform sampler2D tLine; uniform int uKind; uniform vec3 uBase, uInkA, uInkB, uStain; varying vec2 vUvL, vPL; vec3 gL; float gBump; vec2 gSlope;
      float crisp(float v){ vec2 px_ = fwidth(vUvL) * vec2(textureSize(tLine, 0)); float far_ = smoothstep(0.7, 1.6, max(px_.x, px_.y)), w = clamp(fwidth(v) * 0.75, 0.04, 0.5); return mix(smoothstep(0.5 - w, 0.5 + w, v), min(1.0, v * 1.25), far_); }
      float gridL(float x, float wid){ float f = abs(fract(x - 0.5) - 0.5), w = fwidth(x); return (1.0 - smoothstep(wid - w, wid + w, f)) * min(1.0, wid * 2.2 / max(w, 1e-5)); }`,
    fragColor: /* glsl */`vec4 q = texture2D(tLine, vUvL); vec2 wp = vPL; float n0 = texture2D(tNoise, wp * 0.043).r, n1 = texture2D(tNoise, wp * 0.21 + 0.3).g, n2 = texture2D(tNoise, wp * 0.93).g; gBump = 0.0; gSlope = vec2(0.0); vec3 col = uBase; float a = crisp(q.r), b = crisp(q.g), wr = 0.0;
      if (uKind == 0) {
        vec2 wv = wp * vec2(11.0, 14.0); float far = max(fwidth(wv.x), fwidth(wv.y)); float th = abs(sin(wv.x * 3.14159)) * 0.5 + abs(sin(wv.y * 3.14159 + floor(wv.x) * 3.14159)) * 0.5; float wk = smoothstep(0.42, 0.12, far); col *= 0.93 + 0.14 * n1; col *= mix(1.0, 0.80 + 0.32 * th, wk); a *= mix(1.0, 0.78 + 0.34 * th, wk) * (0.86 + 0.2 * n2); b *= 0.8 + 0.3 * n2; gSlope = wk * 0.35 * vec2(cos(wv.x * 3.14159), cos(wv.y * 3.14159)); wr = smoothstep(0.55, 0.8, n0) * 0.25;
        col = mix(col, uInkA, clamp(a * (1.0 - wr), 0.0, 1.0)); col = mix(col, uInkB, clamp(b * (1.0 - wr), 0.0, 1.0)); col = mix(col, uStain, q.b * 0.6);
      } else if (uKind == 1) {
        float br = texture2D(tNoise, vec2(wp.x * 0.022, wp.y * 1.9)).b, br2 = texture2D(tNoise, vec2(wp.x * 0.07, wp.y * 7.0)).b; col *= 0.86 + 0.22 * br + 0.1 * br2; wr = smoothstep(0.62, 0.8, n1) * 0.35; col = mix(col, uInkA, a * (1.0 - wr)); col = mix(col, uInkB, b * (1.0 - wr)); float sm = smoothstep(0.5, 0.75, n0); col *= 1.0 - 0.12 * sm; col = mix(col, uStain, q.b * 0.8); gBump = max(a, b) * 0.6; gSlope = vec2(0.0, (br2 - 0.5) * 0.22); gL = vec3(sm, max(a, b), q.b);
      } else if (uKind == 2) {
        float cell = ${CM.toFixed(4)}; vec2 g = (wp + vec2(20.3125, 14.0625)) / cell; float fine = max(gridL(g.x, 0.018), gridL(g.y, 0.018)), bold = max(gridL(g.x / 5.0, 0.0085), gridL(g.y / 5.0, 0.0085)); vec2 e = abs(wp) - vec2(20.3125, 14.0625); float inside = step(max(e.x, e.y), 0.02);
        float frame = (1.0 - smoothstep(0.02, 0.02 + fwidth(wp.x) + fwidth(wp.y), abs(max(e.x, e.y)))); float pr = max(max(fine * 0.40, bold * 0.62) * inside, max(frame, a));
        wr = smoothstep(0.36, 0.86, n0 * 0.55 + n1 * 0.35 + q.b * 0.35); pr *= 1.0 - 0.72 * wr; pr *= 0.78 + 0.3 * n2; float cut = b; col *= 0.9 + 0.2 * n0 + 0.06 * (n2 - 0.5); col = mix(col, uStain, 0.16 * smoothstep(0.35, 0.95, n1) * wr); col = mix(col, uInkA, clamp(pr, 0.0, 1.0)); col = mix(col, uInkB, cut * 0.52); gBump = -cut; float pb = texture2D(tNoise, wp * 2.9).a; gSlope = (vec2(texture2D(tNoise, wp * 2.9 + vec2(0.012, 0.0)).a, texture2D(tNoise, wp * 2.9 + vec2(0.0, 0.012)).a) - pb) * 1.1; gL = vec3(wr, cut, pr);
      } else if (uKind == 4) {
        float x = wp.y + (texture2D(tNoise, vec2(wp.x * 0.05, wp.y * 0.013)).r - 0.5) * 3.2, id = floor(x), f = fract(x), w = fwidth(x), r = lfH(id), fade = smoothstep(1.1, 0.35, w); float gap = smoothstep(0.34 + 0.2 * r, 0.0, f) + smoothstep(0.8, 1.0, f) * 0.5, sig = smoothstep(0.24, 0.0, abs(fract(x / 16.0) - 0.5) * 16.0 - 0.1);
        float lum = 0.86 + 0.26 * (r - 0.5) * fade - gap * 0.50 * fade - 0.09 * (1.0 - fade) - sig * 0.3; float st = texture2D(tNoise, vec2(wp.x * 0.03, wp.y * 0.004)).r, st2 = texture2D(tNoise, vec2(wp.x * 0.35, wp.y * 0.05)).g; col *= lum * (0.92 + 0.15 * st2); col = mix(col, col * vec3(0.78, 0.62, 0.42), smoothstep(0.5, 0.85, st) * 0.34); gL.x = (f - 0.45) * fade * (0.5 + r) + (lfH(id + 3.0) - 0.5) * fade;
      } else {
        float gr = texture2D(tNoise, vec2(wp.x * 0.03, wp.y * 0.55)).b, gr2 = texture2D(tNoise, vec2(wp.x * 0.10, wp.y * 2.6)).b; wr = smoothstep(0.66, 0.92, n0 * 0.5 + n1 * 0.3 + q.b * 0.6); vec3 wood = uStain * (0.72 + 0.35 * gr + 0.25 * gr2); a *= 1.0 - wr * 0.9; b *= 1.0 - wr * 0.9; col *= 0.93 + 0.1 * gr2; col = mix(col, uInkA, a); col = mix(col, uInkB, b); col = mix(col, wood, wr * 0.85); gL = vec3(wr, 0.0, 0.0); gSlope = vec2(0.0, (gr2 - 0.5) * 0.3);
      }
      diffuseColor.rgb = col;`,
    fragRough: /* glsl */`
      if (uKind == 1) {
        roughnessFactor = clamp(roughnessFactor + 0.16 * gL.x + 0.35 * gL.y, 0.1, 1.0); metalnessFactor *= 1.0 - max(gL.y * 0.9, gL.z);
      } else if (uKind == 2) {
        roughnessFactor = clamp(roughnessFactor + 0.12 * gL.x - 0.10 * gL.z + 0.2 * gL.y, 0.1, 1.0);
      } else if (uKind == 3) {
        roughnessFactor = clamp(roughnessFactor + 0.25 * gL.x, 0.1, 1.0);
      }
`,
    fragNormal: /* glsl */`{ vec3 sx_ = dFdx(-vViewPosition), sy_ = dFdy(-vViewPosition); vec3 r1_ = cross(sy_, normal), r2_ = cross(normal, sx_); float dt_ = dot(sx_, r1_); float hx_ = dFdx(gBump) * 0.03, hy_ = dFdy(gBump) * 0.03; normal = normalize(abs(dt_) * normal - sign(dt_) * (hx_ * r1_ + hy_ * r2_)); vec3 nw_ = vec3(gSlope.x, 0.0, gSlope.y); normal = normalize(normal + (viewMatrix * vec4(nw_, 0.0)).xyz * 0.5); if (uKind == 4) { vec3 up_ = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; normal = normalize(normal + (up_ - normal * dot(up_, normal)) * gL.x * 0.45); } }`,
  };
  return skin(m, patch);
}
