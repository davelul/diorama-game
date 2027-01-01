/**
 * Faces are drawn, not modelled. Every hero has one sheet of 2D drawings (eyes in eight states, mouths in eight shapes, an iris that can look around, brows that can tilt)
 * and the figure shader pastes them onto the smooth front of the head. All coordinates are figure units; the origin of a drawing is the middle of the eye, of the mouth …
 */
import * as THREE from 'three';
import { detail } from '@/core/detail';

export const EYE = { open: 0, determined: 1, surprised: 2, half: 3, closed: 4, happy: 5, squeeze: 6, sad: 7 } as const;
export const MOUTH = { neutral: 0, smile: 1, laugh: 2, oh: 3, tight: 4, grin: 5, shout: 6, sad: 7 } as const;
export type Expression = 'hurt' | 'dizzy' | 'neutral' | 'focused' | 'happy' | 'joy' | 'surprised' | 'determined' | 'shout' | 'sad' | 'effort' | 'proud' | 'cool' | 'smirk';
interface Look { eye: keyof typeof EYE; mouth: keyof typeof MOUTH; /** brows: raised (+) and tilted, + = angry */ lift: number; tilt: number; /** size of the iris */ iris: number; blush: number }
export const EXPRESSIONS: Record<Expression, Look> = {
  neutral: { eye: 'open', mouth: 'neutral', lift: 0, tilt: 0, iris: 1, blush: 0.35 },
  focused: { eye: 'determined', mouth: 'neutral', lift: -0.014, tilt: 0.20, iris: 0.96, blush: 0.2 },
  happy: { eye: 'open', mouth: 'smile', lift: 0.010, tilt: -0.06, iris: 1.04, blush: 0.8 },
  joy: { eye: 'happy', mouth: 'laugh', lift: 0.022, tilt: -0.10, iris: 1, blush: 1 },
  surprised: { eye: 'surprised', mouth: 'oh', lift: 0.034, tilt: -0.10, iris: 0.74, blush: 0.2 },
  determined: { eye: 'determined', mouth: 'tight', lift: -0.018, tilt: 0.34, iris: 0.94, blush: 0.2 },
  shout: { eye: 'determined', mouth: 'shout', lift: -0.012, tilt: 0.42, iris: 0.86, blush: 0.4 },
  sad: { eye: 'sad', mouth: 'sad', lift: 0.012, tilt: -0.36, iris: 1.0, blush: 0.3 },
  effort: { eye: 'squeeze', mouth: 'grin', lift: -0.020, tilt: 0.40, iris: 1, blush: 0.6 },
  proud: { eye: 'happy', mouth: 'smile', lift: 0.016, tilt: -0.04, iris: 1, blush: 0.8 },
  smirk: { eye: 'open', mouth: 'grin', lift: -0.004, tilt: 0.16, iris: 1, blush: 0.5 },
  hurt: { eye: 'squeeze', mouth: 'oh', lift: 0.006, tilt: 0.30, iris: 1, blush: 0.7 },
  dizzy: { eye: 'closed', mouth: 'oh', lift: 0.016, tilt: -0.30, iris: 1, blush: 0.6 },
  cool: { eye: 'half', mouth: 'smile', lift: 0.004, tilt: 0.06, iris: 1, blush: 0.4 },
};

export interface FaceStyle {
  /** half width, half height of the open eye, distance from the middle */
  eye: { x: number; w: number; h: number; /** corner heights */ inner: number; outer: number; /** where the arch is highest, −1 inner … 1 outer; how square it is */ peak: number; square: number; lash: number; /** wing at the outer corner */ wing: [number, number]; /** single lashes */ spikes?: number; crease?: number; colour: string };
  iris: { w: number; h: number; top: string; mid: string; low: string; ring: string; pupil: string; /** the eye itself shines, 0..1 */ glow?: number };
  brow: { y: number; w: number; t: number; arch: number; colour: string; /** 0 = tapering outward, 1 = a short block */ block?: number };
  mouth: { y: number; w: number; line: string; inside?: string; fang?: boolean; lips?: string };
  /** drawn under everything: shade of the fringe on the forehead, the nose, marks of what the figure is made of */
  marks(g: CanvasRenderingContext2D, skin: { base: string; shade: string; line: string; blush: string }): void;
  skin: { base: string; shade: string; line: string; blush: string };
}
/** half sizes of the drawings in figure units; the shader needs the same numbers */
export const CELLS = { eye: [0.092, 0.112], iris: 1.12, mouth: [0.090, 0.045], brow: [0.092, 0.046], blush: [0.060, 0.030], marks: [0.27, 0.27], marksY: 0.02 } as const;

type G = CanvasRenderingContext2D; type Pt = [number, number];
const poly = (g: G, p: Pt[], fill: string): void => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
/** a stroke of the brush: thick in the middle or wherever `w` says */
export function brush(g: G, f: (t: number) => Pt, w: (t: number) => number, fill: string, n = 36): void {
  const a: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= n; i++) { const t = i / n, p = f(t), q = f(Math.min(1, t + 0.01)), r = f(Math.max(0, t - 0.01)); let dx = q[0] - r[0], dy = q[1] - r[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const h = w(t) / 2; a.push([p[0] - dy * h, p[1] + dx * h]); b.push([p[0] + dy * h, p[1] - dx * h]); } poly(g, [...a, ...b.reverse()], fill);
}
const arc = (x0: number, y0: number, x1: number, y1: number, bow: number) => (t: number): Pt => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + bow * 4 * t * (1 - t)];

/** +x is the outer corner */
function eye(g: G, s: FaceStyle, state: number): void {
  const E = s.eye, C = E.colour, skew = (x: number): number => x - E.peak * (1 - x * x) * 0.55; // x −1..1
  let ht = 1, hb = 1, inn = E.inner, out = E.outer;
  if (state === EYE.determined) { ht = 0.66; hb = 0.86; inn -= E.h * 0.20; out += E.h * 0.10; } else if (state === EYE.surprised) { ht = 1.13; hb = 1.08; } else if (state === EYE.half) { ht = 0.30; hb = 0.92; } else if (state === EYE.sad) { ht = 0.84; hb = 0.96; inn += E.h * 0.16; out -= E.h * 0.16; }
  const line = (x: number): number => inn + (out - inn) * (x * 0.5 + 0.5), top = (x: number): number => line(x) + E.h * ht * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(skew(x)), E.square)), 0.62), bot = (x: number): number => line(x) * 0.6 - E.h * hb * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.5)), 0.66);
  const at = (t: number): number => -1 + 2 * t, W = E.w;
  if (state === EYE.closed || state === EYE.happy || state === EYE.squeeze) {
    if (state === EYE.squeeze) { // > <
      brush(g, (t) => [W * (0.85 - 1.7 * t) * 0.9, E.h * (0.42 - 0.42 * t)], (t) => E.lash * (0.55 + 0.75 * Math.sin(Math.PI * (0.25 + 0.65 * t))), C); brush(g, (t) => [W * (-0.76 + 1.45 * t), E.h * (0.02 - 0.40 * t)], (t) => E.lash * (1.15 - 0.6 * t), C); return; }
    const up = state === EYE.happy, f = (t: number): Pt => { const x = at(t), c = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.1)), 0.7); return up ? [x * W * 1.02, E.h * (-0.34 + 0.62 * c)] : [x * W * 1.0, E.h * (-0.12 - 0.46 * c) + (x > 0 ? 0.006 * x : 0)]; };
    brush(g, f, (t) => E.lash * (0.5 + 0.85 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.80))) * (t > 0.94 ? (1 - t) / 0.06 + 0.15 : 1), C);
    if (!up || E.spikes) for (let i = 0; i < (E.spikes ?? 1); i++) { const p = f(0.90 - i * 0.13); brush(g, (t) => [p[0] + t * (0.022 - i * 0.004), p[1] + (up ? 0.4 : -1) * t * 0.016], (t) => E.lash * 0.55 * (1 - t), C, 8); }
    if (up) brush(g, arc(-W * 0.5, -E.h * 0.52, W * 0.5, -E.h * 0.52, 0.004), (t) => 0.0035 * Math.sin(Math.PI * t), s.skin.line); return;
  }
  // white, with the shade of the lid on it
  const N = 40, up_: Pt[] = [], lo: Pt[] = []; for (let i = 0; i <= N; i++) { const x = at(i / N); up_.push([x * W, top(x)]); lo.push([x * W, bot(x)]); }
  const path = new Path2D(); up_.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); [...lo].reverse().forEach(([x, y]) => path.lineTo(x, y)); path.closePath();
  g.fillStyle = '#ffffff'; g.fill(path);
  // lower line: only toward the outer corner
  brush(g, (t) => { const x = -0.45 + 1.45 * t; return [x * W, bot(x) - 0.0015]; }, (t) => E.lash * 0.34 * Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.62)), C);
  // the upper lash is the heaviest line of the face; it ends in a wing
  const tip: Pt = [W + E.wing[0], out + E.wing[1]], outer: Pt[] = [], inner: Pt[] = []; for (let i = 0; i <= N; i++) { const x = at(i / N), k = i / N; outer.push([x * W * (1 + 0.05 * k), top(x) + E.lash * (0.42 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.10 + k * 0.62)))]); inner.push([x * W * (1 - 0.05 * k), top(x) - E.lash * (0.10 + 0.32 * k)]); }
  const end = outer.findIndex((p, i) => i > N * 0.8 && p[1] < tip[1] + 0.004); const o2 = end > 0 ? outer.slice(0, end) : outer; poly(g, [...o2, tip, [W * 0.99, out - E.lash * 0.55], ...inner.reverse()], C);
  for (let i = 0; i < (E.spikes ?? 0); i++) { const x = 0.96 - i * 0.24, y = top(x) + E.lash * 0.4, l = 0.028 - i * 0.004, a = 0.35 + i * 0.32; brush(g, (t) => [x * W + Math.cos(a) * l * t, y + Math.sin(a) * l * t + 0.006 * t * t], (t) => E.lash * 0.60 * (1 - t), C, 10); }
  if (E.crease && state !== EYE.surprised) brush(g, (t) => { const x = -0.62 + 1.4 * t; return [x * W, top(Math.min(1, Math.max(-1, x))) + E.lash + E.crease! * (0.8 + 0.4 * t)]; }, (t) => 0.0045 * Math.sin(Math.PI * t), s.skin.line);
}
function iris(g: G, s: FaceStyle): void { // unit circle
  const I = s.iris, gr = g.createLinearGradient(0, 1, 0, -1); gr.addColorStop(0, I.ring); gr.addColorStop(0.20, I.top); gr.addColorStop(0.52, I.mid); gr.addColorStop(0.92, I.low);
  g.fillStyle = I.ring; g.beginPath(); g.ellipse(0, 0, 1, 1, 0, 0, 7); g.fill(); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -0.02, 0.86, 0.90, 0, 0, 7); g.fill();
  g.fillStyle = I.pupil; g.beginPath(); g.ellipse(0, 0.06, 0.40, 0.46, 0, 0, 7); g.fill();
  // the lid's shade, a bright crescent below, two hard lights
  g.save(); g.beginPath(); g.ellipse(0, 0, 0.99, 0.99, 0, 0, 7); g.clip(); g.globalAlpha = 0.55; g.fillStyle = I.ring; g.beginPath(); g.ellipse(0, 1.05, 1.5, 0.62, 0, 0, 7); g.fill(); g.globalAlpha = 0.9; g.fillStyle = I.low; g.beginPath(); g.ellipse(0, -0.42, 0.56, 0.36, 0, 0, 7); g.ellipse(0, -0.24, 0.62, 0.34, 0, 0, 7, true); g.fill('evenodd'); g.restore();
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-0.36, 0.42, 0.33, 0.30, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.40, -0.40, 0.15, 0.14, 0, 0, 7); g.fill();
}
function mouth(g: G, s: FaceStyle, m: number): void {
  const M = s.mouth, L = '#' + new THREE.Color(M.line).multiplyScalar(0.42).getHexString(), w = M.w, T = 0.0084, IN = M.inside ?? '#8e2f38', TG = '#e8747a', WH = '#fffaf2';
  const open = (a: Pt[], b: Pt[]): Path2D => { const p = new Path2D(); a.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); [...b].reverse().forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); return p; };
  const run = (f: (x: number) => number, x0 = -1, x1 = 1, n = 24): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)] as Pt; });
  if (M.lips && m < 2) { brush(g, arc(-w * 0.55, 0.002, w * 0.55, 0.002, 0.004), (t) => 0.015 * Math.sin(Math.PI * t), M.lips); }
  if (m === MOUTH.neutral) { const k = Math.max(w * 0.84, 0.0245); brush(g, arc(-k, 0.0045, k, 0.0060, -0.0085), (t) => T * (0.72 + 0.50 * Math.sin(Math.PI * t)), L); brush(g, (t) => [k * (0.97 + 0.10 * t), 0.0050 + 0.0045 * t], (t) => T * 0.85 * (1 - 0.7 * t), L, 6); } // wide enough to be seen across a field
  else if (m === MOUTH.smile) { const k = Math.max(w * 1.12, 0.034); brush(g, arc(-k, 0.010, k, 0.012, -0.021), (t) => T * (0.7 + 0.6 * Math.sin(Math.PI * t)), L); for (const q of [-1, 1]) brush(g, (t) => [q * k * (0.96 + 0.09 * t), 0.009 + 0.006 * t], (t) => T * 0.9 * (1 - 0.6 * t), L, 6); }
  else if (m === MOUTH.tight) { brush(g, (t) => [w * 0.8 * (2 * t - 1), 0.004 * Math.sin(Math.PI * t) - 0.002], (t) => T * (0.7 + 0.6 * Math.sin(Math.PI * t)), L); brush(g, arc(-w * 0.2, -0.018, w * 0.2, -0.018, -0.001), (t) => T * 0.45 * Math.sin(Math.PI * t), s.skin.line); }
  else if (m === MOUTH.sad) brush(g, (t) => [w * 0.8 * (2 * t - 1), -0.006 + 0.013 * Math.sin(Math.PI * t)], (t) => T * (0.7 + 0.5 * Math.sin(Math.PI * t)), L);
  else if (m === MOUTH.oh) { g.fillStyle = L; g.beginPath(); g.ellipse(0, -0.003, 0.0225, 0.0295, 0, 0, 7); g.fill(); g.fillStyle = IN; g.beginPath(); g.ellipse(0, -0.004, 0.0165, 0.0230, 0, 0, 7); g.fill(); }
  else {
    const big = m === MOUTH.shout, grin = m === MOUTH.grin, W = w * (grin ? 1.12 : big ? 1.0 : 1.05), hT = grin ? 0.004 : big ? 0.020 : 0.010, hB = grin ? 0.020 : big ? 0.038 : 0.034;
    const a = run((x) => (big ? hT * Math.sqrt(1 - (x / W) ** 2 * 0.9) : hT * (0.4 + 0.6 * (x / W) ** 2)) + (grin ? 0.004 * (x / W) : 0), -W, W), b = run((x) => { const k = Math.max(0, 1 - Math.pow(Math.abs(x / W), big ? 3.2 : 2.3)); return (big ? 0 : hT * 0.9) - hB * Math.pow(k, big ? 0.55 : 0.75); }, -W, W), p = open(a, b);
    g.fillStyle = grin ? WH : IN; g.fill(p); g.save(); g.clip(p);
    if (!grin) { g.fillStyle = TG; g.beginPath(); g.ellipse(0, -hB * 1.02, W * 0.62, hB * 0.55, 0, 0, 7); g.fill(); g.fillStyle = WH; g.fillRect(-W * 0.72, hT - 0.010 - (big ? 0.004 : 0.004), W * 1.44, 0.04); }
    else { g.fillStyle = s.skin.line; g.globalAlpha = 0.55; g.fillRect(-W, -0.0075, W * 2, 0.0028); for (let i = -2; i <= 2; i++) g.fillRect(i * W * 0.32 - 0.0011, -0.03, 0.0022, 0.05); g.globalAlpha = 1; }
    if (M.fang && !grin) poly(g, [[W * 0.42, hT], [W * 0.74, hT], [W * 0.58, hT - 0.022]], WH);
    g.restore(); g.strokeStyle = L; g.lineWidth = T * 0.85; g.lineJoin = 'round'; g.stroke(p); if (M.fang && grin) poly(g, [[W * 0.45, -0.004], [W * 0.78, 0.002], [W * 0.60, -0.024]], WH);
    if (!big) brush(g, (t) => a.length ? [a[Math.round(t * 24)][0] * 1.06, a[Math.round(t * 24)][1] + 0.001] : [0, 0], (t) => T * (0.9 + 0.4 * Math.abs(2 * t - 1)), L, 24);
  }
}
function brow(g: G, s: FaceStyle): void { const B = s.brow, bl = B.block ?? 0; brush(g, (t) => [B.w * (2 * t - 1), B.arch * Math.sin(Math.PI * Math.pow(t, 1.25)) - B.arch * 0.5], (t) => B.t * (bl ? 1 - 0.35 * t - 0.65 * Math.pow(t, 9) : Math.pow(1 - t, 0.62) * (t < 0.1 ? 0.55 + t * 4.5 : 1)), B.colour); }
function blush(g: G, s: FaceStyle): void { g.globalAlpha = 0.34; g.fillStyle = s.skin.blush; g.beginPath(); g.ellipse(0, 0, 0.042, 0.021, 0, 0, 7); g.fill(); g.globalAlpha = 0.85; for (let i = -1; i <= 1; i++) brush(g, (t) => [i * 0.0165 + 0.007 * (t - 0.5), 0.011 * (1 - 2 * t)], (t) => 0.0046 * Math.sin(Math.PI * (0.12 + 0.8 * t)), s.skin.blush, 8); g.globalAlpha = 1; }

const sheets = new Map<string, THREE.CanvasTexture>();
/** the sheet of drawings of one figure: 4 × 2 eyes, 4 × 2 mouths, iris, brow, blush, marks */
export function faceSheet(id: string, s: FaceStyle): THREE.CanvasTexture {
  const S = detail.name === 'low' ? 512 : 1024, key = id + S; let t = sheets.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, k = S / 1024;
  const cell = (x: number, y: number, w: number, h: number, hx: number, hy: number, draw: () => void): void => { g.save(); g.beginPath(); g.rect(x * k, y * k, w * k, h * k); g.clip(); g.setTransform((w * k) / (2 * hx), 0, 0, (-h * k) / (2 * hy), (x + w / 2) * k, (y + h / 2) * k); g.globalAlpha = 1; draw(); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); };
  for (let i = 0; i < 8; i++) { cell((i % 4) * 256, Math.floor(i / 4) * 256, 256, 256, CELLS.eye[0], CELLS.eye[1], () => eye(g, s, i)); cell((i % 4) * 256, 512 + Math.floor(i / 4) * 128, 256, 128, CELLS.mouth[0], CELLS.mouth[1], () => mouth(g, s, i)); }
  cell(0, 768, 256, 256, CELLS.iris, CELLS.iris, () => iris(g, s)); cell(256, 768, 256, 128, CELLS.brow[0], CELLS.brow[1], () => brow(g, s)); cell(256, 896, 256, 128, CELLS.blush[0], CELLS.blush[1], () => blush(g, s));
  cell(512, 768, 512, 256, CELLS.marks[0], CELLS.marks[1], () => { g.translate(0, -CELLS.marksY); s.marks(g, s.skin); });
  t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.name = 'face ' + id; sheets.set(key, t); return t;
}

/** What the shader needs to know about a face; one set per figure. */
export interface FaceUniforms { tFace: { value: THREE.Texture | null }; /** eye left, eye right, mouth, blush */ uFaceA: { value: THREE.Vector4 }; /** gaze x, y, brows up, brows tilted */ uFaceB: { value: THREE.Vector4 }; /** eye x, iris half width, half height, iris scale */ uFaceC: { value: THREE.Vector4 }; /** brow y, mouth y, blush y, – */ uFaceD: { value: THREE.Vector4 } }
export const faceUniforms = (id = '', s?: FaceStyle): FaceUniforms => ({ tFace: { value: s ? faceSheet(id, s) : null }, uFaceA: { value: new THREE.Vector4(0, 0, 0, 0.35) }, uFaceB: { value: new THREE.Vector4() }, uFaceC: { value: new THREE.Vector4(s?.eye.x ?? 0.1, s?.iris.w ?? 0.03, s?.iris.h ?? 0.05, 1) }, uFaceD: { value: new THREE.Vector4(s?.brow.y ?? 0.1, s?.mouth.y ?? -0.1, -0.082, s?.iris.glow ?? 0) } });

const f3 = (x: number): string => x.toFixed(4);
/** vec3 fg_face(vec3 skin, vec2 q): q = position on the face in figure units, y from the line of the eyes */
export const FACE_GLSL = /* glsl */`
uniform sampler2D tFace; uniform vec4 uFaceA, uFaceB, uFaceC, uFaceD;
vec4 fg_cell(vec2 p, vec4 r, float lod){ if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return vec4(0.0); vec4 t = textureLod(tFace, (r.xy + vec2(p.x, 1.0 - p.y) * r.zw) / 1024.0, lod); return vec4(t.rgb / max(t.a, 1e-3), t.a); }
void fg_over(inout vec3 c, vec4 t){ c = mix(c, pow(t.rgb, vec3(2.2)), t.a); }
vec3 fg_face(vec3 c, vec2 q){
  float L = log2(max(max(length(dFdx(q)), length(dFdy(q))), 1e-6) * float(textureSize(tFace, 0).x) / 1024.0) - 0.35, s = q.x < 0.0 ? -1.0 : 1.0; vec2 a = vec2(abs(q.x), q.y);
  fg_over(c, fg_cell(vec2(q.x, q.y - ${f3(CELLS.marksY)}) / vec2(${f3(CELLS.marks[0] * 2)}, ${f3(CELLS.marks[1] * 2)}) + 0.5, vec4(512.0, 768.0, 512.0, 256.0), clamp(L + ${f3(Math.log2(256 / (CELLS.marks[1] * 2)))}, 0.0, 5.0)));
  { vec4 t = fg_cell((a - vec2(uFaceC.x + 0.030, uFaceD.z)) * vec2(s, 1.0) / vec2(${f3(CELLS.blush[0] * 2)}, ${f3(CELLS.blush[1] * 2)}) + 0.5, vec4(256.0, 896.0, 256.0, 128.0), clamp(L + ${f3(Math.log2(256 / (CELLS.blush[0] * 2)))}, 0.0, 5.0)); t.a *= uFaceA.w; fg_over(c, t); }
  { float i = floor(uFaceA.z + 0.5); fg_over(c, fg_cell((q - vec2(0.0, uFaceD.y)) / vec2(${f3(CELLS.mouth[0] * 2)}, ${f3(CELLS.mouth[1] * 2)}) + 0.5, vec4(mod(i, 4.0) * 256.0, 512.0 + floor(i / 4.0) * 128.0, 256.0, 128.0), clamp(L + ${f3(Math.log2(256 / (CELLS.mouth[0] * 2)))}, 0.0, 4.5))); }
  { float i = floor((s > 0.0 ? uFaceA.x : uFaceA.y) + 0.5); vec4 e = fg_cell((a - vec2(uFaceC.x, 0.0)) / vec2(${f3(CELLS.eye[0] * 2)}, ${f3(CELLS.eye[1] * 2)}) + 0.5, vec4(mod(i, 4.0) * 256.0, floor(i / 4.0) * 256.0, 256.0, 256.0), clamp(L + ${f3(Math.log2(256 / (CELLS.eye[1] * 2)))}, 0.0, 5.0));
    if (e.a > 0.0) { float w = smoothstep(0.35, 0.95, min(e.r, min(e.g, e.b))); vec2 r = (q - vec2(s * (uFaceC.x - 0.006), -0.004) - uFaceB.xy) / uFaceC.yz / uFaceC.w; vec4 o = fg_cell(r / ${f3(CELLS.iris * 2)} + 0.5, vec4(0.0, 768.0, 256.0, 256.0), clamp(L + log2(${f3(256 / (CELLS.iris * 2))} / uFaceC.y), 0.0, 5.0));
      vec3 k = pow(e.rgb, vec3(2.2)) * mix(vec3(1.0), vec3(0.62, 0.66, 0.84), w * smoothstep(0.022, 0.036, q.y)); k = mix(k, pow(o.rgb, vec3(2.2)), o.a * w); fg_emi += pow(o.rgb, vec3(2.2)) * o.a * w * e.a * uFaceD.w; c = mix(c, k, e.a); } }
  { vec2 w = a - vec2(uFaceC.x + 0.006, uFaceD.x + uFaceB.z); float ca = cos(uFaceB.w), sa = sin(uFaceB.w); w = vec2(w.x * ca + w.y * sa, w.y * ca - w.x * sa); fg_over(c, fg_cell(w / vec2(${f3(CELLS.brow[0] * 2)}, ${f3(CELLS.brow[1] * 2)}) + 0.5, vec4(256.0, 768.0, 256.0, 128.0), clamp(L + ${f3(Math.log2(256 / (CELLS.brow[0] * 2)))}, 0.0, 4.5))); }
  return c;
}
`;
