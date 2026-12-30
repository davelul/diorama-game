/** Glow: only what is brighter than paper (windows, lamps, glints, magic) spills a soft halo. Starts at quarter resolution, a short chain down and up again. */
import * as THREE from 'three';
import { Pass, makeRT } from '../fsq';

export class Bloom {
  private rts: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = []; private levels = 5;
  private down = new Pass('glowDown', /* glsl */`uniform sampler2D t; uniform float first, uExp;
    vec3 S(vec2 p){ vec3 c = textureLod(t, vUv + p / vec2(textureSize(t, 0)), 0.0).rgb; if (!(c.r + c.g + c.b < 1e6)) return vec3(0.0); if (first < 0.5) return c;
      c *= uExp; float m = max(c.r, max(c.g, c.b)), k = max(m - 0.92, 0.0); k = k * k / (k + 0.45); return c * k / max(m, 1e-4) / (1.0 + 0.10 * k); }     // threshold with a soft knee; tiny glints are held back so that nothing flickers
    void main(){ float w = first > 0.5 ? 1.0 : 1.0;
      vec3 r = (S(vec2(-1, -1) * w) + S(vec2(1, -1) * w) + S(vec2(-1, 1) * w) + S(vec2(1, 1) * w)) * 0.125 + (S(vec2(-2, -2)) + S(vec2(2, -2)) + S(vec2(-2, 2)) + S(vec2(2, 2))) * 0.03125 + (S(vec2(0, -2)) + S(vec2(0, 2)) + S(vec2(-2, 0)) + S(vec2(2, 0))) * 0.0625 + S(vec2(0)) * 0.125;
      o = vec4(min(r, vec3(40.0)), 1.0); }`, { t: { value: null }, first: { value: 0 }, uExp: { value: 1 } });
  private up = new Pass('glowUp', /* glsl */`uniform sampler2D t, t0; uniform float k;
    void main(){ vec2 p = 1.0 / vec2(textureSize(t, 0)); vec3 s = textureLod(t, vUv, 0.0).rgb * 4.0;
      s += (textureLod(t, vUv + vec2(p.x, 0), 0.0).rgb + textureLod(t, vUv - vec2(p.x, 0), 0.0).rgb + textureLod(t, vUv + vec2(0, p.y), 0.0).rgb + textureLod(t, vUv - vec2(0, p.y), 0.0).rgb) * 2.0;
      s += textureLod(t, vUv + p, 0.0).rgb + textureLod(t, vUv - p, 0.0).rgb + textureLod(t, vUv + vec2(p.x, -p.y), 0.0).rgb + textureLod(t, vUv + vec2(-p.x, p.y), 0.0).rgb;
      o = vec4(mix(textureLod(t0, vUv, 0.0).rgb, s / 16.0, k), 1.0); }`, { t: { value: null }, t0: { value: null }, k: { value: 0.6 } });
  get texture(): THREE.Texture { return this.ups[0].texture; }
  configure(levels: number): void { this.levels = levels; }
  setSize(w: number, h: number): void {
    let n = 0; for (let a = h >> 2; a >= 6 && n < this.levels; a >>= 1) n++; n = Math.max(2, n);
    while (this.rts.length > n) { this.rts.pop()!.dispose(); this.ups.pop()?.dispose(); }
    while (this.rts.length < n) { this.rts.push(makeRT({ name: 'glowD' })); this.ups.push(makeRT({ name: 'glowU' })); }
    for (let i = 0; i < n; i++) { const a = Math.max(1, w >> (i + 2)), b = Math.max(1, h >> (i + 2)); this.rts[i].setSize(a, b); this.ups[i].setSize(a, b); }
  }
  /** exposure: what turns scene light into displayed light; the result is in displayed light */
  render(r: THREE.WebGLRenderer, src: THREE.Texture, exposure: number): void {
    const d = this.down.u, u = this.up.u, n = this.rts.length; d.uExp.value = exposure;
    for (let i = 0; i < n; i++) { d.t.value = i ? this.rts[i - 1].texture : src; d.first.value = i ? 0 : 1; this.down.render(r, this.rts[i]); }
    for (let i = n - 2; i >= 0; i--) { u.t.value = i === n - 2 ? this.rts[n - 1].texture : this.ups[i + 1].texture; u.t0.value = this.rts[i].texture; u.k.value = 0.66; this.up.render(r, this.ups[i]); }
  }
  passes(): Pass[] { return [this.down, this.up]; }
  dispose(): void { for (const t of [...this.rts, ...this.ups]) t.dispose(); this.down.dispose(); this.up.dispose(); }
}
