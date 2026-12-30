/** Bokeh depth of field at half resolution. Near blur spills over the subject (as real lenses do), far blur never bleeds across a sharp edge. */
import * as THREE from 'three';
import { Pass, makeRT, type Uniforms } from '../fsq';

/** signed circle of confusion as a fraction of screen height; uDof = (focus depth, strength, sharp band behind focus in units (0.65 of it in front), max) */
export const GLSL_COC = /* glsl */`
uniform vec4 uDof; uniform vec4 uProj;
float linZ(float d){ return uProj.z * uProj.w / (uProj.w - d * (uProj.w - uProj.z)); }
float cocOf(float z){ float s = z - uDof.x, a = abs(s), b = uDof.z * (s < 0.0 ? 0.65 : 1.0), t = clamp(a / max(b, 1e-3), 0.0, 1.0); a = max(a - b, 0.0) + 0.07 * b * t * t * t; float c = a / z * uDof.y; return s < 0.0 ? -min(c * 0.6, uDof.w * 0.8) : min(c, uDof.w); }
`;
export class Dof {
  private pre = makeRT({ name: 'dofPre' }); private tile = makeRT({ name: 'dofTile', format: THREE.RedFormat }); private tile2 = makeRT({ name: 'dofTile2', format: THREE.RedFormat }); private out = makeRT({ name: 'dof' });
  private pPre: Pass; private pTile: Pass; private pDil: Pass; private pGather: Pass;
  get texture(): THREE.Texture { return this.out.texture; }
  constructor(shared: Uniforms) {
    const c = { uDof: shared.uDof, uProj: shared.uProj };
    this.pPre = new Pass('dofPre', /* glsl */`${GLSL_COC} uniform sampler2D t, tDepth;
      void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * 2, m = textureSize(t, 0) - 1; vec3 s = vec3(0.0); float w = 0.0, k0 = 0.0, best = 1e9; 
        for (int i = 0; i < 4; i++) { ivec2 q = min(p + ivec2(i & 1, i >> 1), m); vec3 c = min(texelFetch(t, q, 0).rgb, vec3(24.0)); float z = linZ(texelFetch(tDepth, q, 0).r), k = cocOf(z); if (z < best) { best = z; k0 = k; } s += c; w += 1.0; }
        o = vec4(s / w, k0 * float(textureSize(t, 0).y) * 0.5); }`, { ...c, t: { value: null }, tDepth: { value: null } });
    this.pTile = new Pass('dofTile', /* glsl */`uniform sampler2D t; void main(){ vec2 px = 1.0 / vec2(textureSize(t, 0)); float m = 0.0;
      for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) m = min(m, textureLod(t, vUv + (vec2(x, y) * 2.0 - 3.0) * px, 0.0).a); o = vec4(-m, 0.0, 0.0, 1.0); }`, { t: { value: this.pre.texture } });
    this.pDil = new Pass('dofDilate', /* glsl */`uniform sampler2D t; void main(){ vec2 px = 1.0 / vec2(textureSize(t, 0)); float m = 0.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float s = textureLod(t, vUv + vec2(x, y) * px, 0.0).r; m = max(m, s * step(length(vec2(x, y)) * 8.0 - 6.0, s)); } o = vec4(m, 0.0, 0.0, 1.0); }`, { t: { value: this.tile.texture } });
    this.pGather = new Pass('dofGather', /* glsl */`uniform sampler2D t, tT;
      void main(){ vec4 c = textureLod(t, vUv, 0.0); vec2 px = 1.0 / vec2(textureSize(t, 0)); float near = textureLod(tT, vUv, 0.0).r, R = max(abs(c.a), near);
        if (R < 0.6) { o = vec4(c.rgb, 0.0); return; }
        vec3 s = c.rgb; float w = 1.0, nw = 0.0; float own = max(c.a, 0.0);
        for (int i = 1; i < TAPS; i++) {
          float q = sqrt(float(i) / float(TAPS - 1)) , a = float(i) * 2.3999632, d = q * R; vec4 g = textureLod(t, vUv + vec2(cos(a), sin(a)) * d * px, 0.0);
          float k = g.a > 0.0 ? min(g.a, own * 1.6 + 0.4) : -g.a;                       // background may not bleed over something sharper in front of it
          float m = smoothstep(d - 1.0, d + 0.6, k); s += g.rgb * m; w += m; if (g.a < -0.6) nw += m;
        }
        o = vec4(s / w, clamp(nw / float(TAPS) * 2.6, 0.0, 1.0)); }`, { t: { value: this.pre.texture }, tT: { value: this.tile2.texture } }, { TAPS: 44 });
  }
  configure(taps: number): void { this.pGather.def('TAPS', taps); }
  setSize(w: number, h: number): void { const a = w + 1 >> 1, b = h + 1 >> 1; this.pre.setSize(a, b); this.out.setSize(a, b); const c = Math.max(1, Math.ceil(a / 8)), d = Math.max(1, Math.ceil(b / 8)); this.tile.setSize(c, d); this.tile2.setSize(c, d); }
  render(r: THREE.WebGLRenderer, color: THREE.Texture, depth: THREE.Texture): void {
    this.pPre.u.t.value = color; this.pPre.u.tDepth.value = depth; this.pPre.render(r, this.pre); this.pTile.render(r, this.tile); this.pDil.render(r, this.tile2); this.pGather.render(r, this.out);
  }
  passes(): Pass[] { return [this.pPre, this.pTile, this.pDil, this.pGather]; }
  dispose(): void { for (const t of [this.pre, this.tile, this.tile2, this.out]) t.dispose(); for (const p of this.passes()) p.dispose(); }
}
