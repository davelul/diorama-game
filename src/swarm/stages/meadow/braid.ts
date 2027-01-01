/**
 * Many small lights, one shader. An arena has half a dozen little ShaderMaterials of its own (fire, fireflies, signs, straw, the sky on the water …), and each would be one more program to translate behind the loading screen.
 * `braid(meshes)` plaits their sources into a single pair: every `main` becomes a function of its own and a uniform says which one a material means. What a material does, and the uniforms its owner holds on to, stay as they are.
 *   braid([fire, flies, signs.mesh, …])       while building, before the warm-up. ShaderMaterials without defines; names may clash, types may too
 * It pays for programs, not for triangles: the pictures are the same to the pixel.
 */
import * as THREE from 'three';
import { CEL_GLSL } from '@/render/cel';
import { PUFF_GLSL } from '@/render/water/puffs';

const COMMON = [CEL_GLSL, PUFF_GLSL], esc = (s: string): RegExp => new RegExp(`(?<![.\\w])${s}\\b`, 'g');
interface Strand { v: string; f: string; of: THREE.Mesh[] }
export function braid(all: THREE.Object3D[]): void {
  const strands = new Map<string, Strand>(); for (const r of all) r.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (!m?.isShaderMaterial || Object.keys(m.defines ?? {}).length || m.lights) return; const k = m.vertexShader + m.fragmentShader, s = strands.get(k); if (s) s.of.push(o as THREE.Mesh); else strands.set(k, { v: m.vertexShader, f: m.fragmentShader, of: [o as THREE.Mesh] }); }); if (strands.size < 2) return;
  const uni = new Map<string, string>(), att = new Map<string, string>(), pool = new Map<string, number>(), used = { v: new Set<string>(), f: new Set<string>() }, body = { v: '', f: '' }, call = { v: '', f: '' }; let n = 0;
  const work: { mesh: THREE.Mesh; uniforms: [string, string][]; attributes: [string, string][]; which: number }[] = [];
  for (const s of strands.values()) { const i = n++, uniforms: [string, string][] = [], attributes: [string, string][] = [], swap = new Map<string, string>(), count = new Map<string, number>(), src = { v: s.v, f: s.f };
    for (const q of ['v', 'f'] as const) { for (const c of COMMON) if (src[q].includes(c)) { src[q] = src[q].split(c).join(' '); used[q].add(c); }
      // what it declares: shared when name and type agree, else under a name with the type in it. Varyings come from a pool by type
      src[q] = src[q].replace(/\b(uniform|attribute|varying)\s+(\w+)\s+([^;]+);/g, (_, kind: string, type: string, names: string) => { for (const raw of names.split(',')) { const [, name, arr] = /^\s*(\w+)\s*(\[\d+\])?/.exec(raw)!, t = type + (arr ?? '');
        if (kind === 'varying') { if (!swap.has(name)) { const c = count.get(type) ?? 0; count.set(type, c + 1); pool.set(type, Math.max(pool.get(type) ?? 0, c + 1)); swap.set(name, `w_${type}_${c}`); } continue; }
        if (kind === 'uniform' && /^uCel/.test(name) && used[q].has(CEL_GLSL)) continue; const M = kind === 'uniform' ? uni : att; let to = name; while (M.has(to) && M.get(to) !== t) to += '_' + type; M.set(to, t); if (to !== name) { swap.set(name, to); (kind === 'uniform' ? uniforms : attributes).push([name, to]); } } return ''; });
      const own = [...src[q].matchAll(/\b(?:void|float|int|bool|[biu]?vec[234]|mat[234])\s+(\w+)\s*\([^)]*\)\s*\{/g)].map((m) => m[1]); for (const f of own) swap.set(f, `${f}_${i}`); }
    // three.js makes a program of its own for geometry with normals: here they are an attribute like any other
    if (/(?<![.\w])normal\b/.test(src.v)) { swap.set('normal', 'aNormal'); att.set('aNormal', 'vec3'); attributes.push(['normal', 'aNormal']); }
    for (const q of ['v', 'f'] as const) { let c = src[q]; for (const [a, b] of swap) c = c.replace(esc(a), b); body[q] += `\n${c}`; call[q] += `${i ? ' else ' : ' '}if (uStrand == ${i}) main_${i}();`; } for (const mesh of s.of) work.push({ mesh, uniforms, attributes, which: i }); }
  const ways = [...pool].flatMap(([t, c]) => Array.from({ length: c }, (_, k) => `varying ${t} w_${t}_${k};`)).join(' '), decl = (q: 'v' | 'f'): string => { const cel = used[q].has(CEL_GLSL); return [...used[q]].join('\n') + `\nuniform int uStrand; ${ways} ` + [...uni].filter(([k]) => !(cel && /^uCel/.test(k))).map(([k, t]) => { const a = /^(\w+)(\[\d+\])?$/.exec(t)!; return `uniform ${a[1]} ${k}${a[2] ?? ''};`; }).join(' ') + (q === 'v' ? [...att].map(([k, t]) => `attribute ${t} ${k};`).join(' ') : ''); };
  const V = `${decl('v')}${body.v}\nvoid main(){${call.v} }`, F = `${decl('f')}${body.f}\nvoid main(){${call.f} }`, done = new Set<THREE.Material>(), geos = new Set<THREE.BufferGeometry>();
  for (const w of work) { const m = w.mesh.material as THREE.ShaderMaterial, g = w.mesh.geometry; if (!geos.has(g)) { geos.add(g); for (const [a, b] of w.attributes) { const q = g.getAttribute(a); if (q) { g.setAttribute(b, q); g.deleteAttribute(a); } } g.deleteAttribute('normal'); }
    if (done.has(m)) continue; done.add(m); for (const [a, b] of w.uniforms) { m.uniforms[b] = m.uniforms[a]; delete m.uniforms[a]; } m.uniforms.uStrand = { value: w.which }; m.vertexShader = V; m.fragmentShader = F; if (m.side !== THREE.DoubleSide) { m.side = THREE.DoubleSide; } if (!m.transparent) { m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; } m.toneMapped = false; m.needsUpdate = true; }
}
