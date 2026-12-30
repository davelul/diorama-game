/** Threshold-free bloom: 13-tap downsample chain, tent upsample, energy-conserving mix in the final pass. */
import * as THREE from 'three';
import { Pass, makeRT } from '../fsq';

export class Bloom {
  private rts: THREE.WebGLRenderTarget[] = [];
  private down = new Pass('bloomDown', /* glsl */`uniform sampler2D t; uniform float first;
    vec3 S(vec2 p){ vec3 c = textureLod(t, vUv + p / vec2(textureSize(t, 0)), 0.0).rgb; return c.r + c.g + c.b < 1e6 ? c : vec3(0.0); }
    vec3 K(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b)) * 0.06 * first); }     // tame fireflies on the first step only, so tiny glints do not flicker
    void main(){
      vec3 a = K(S(vec2(-1, -1))) + K(S(vec2(1, -1))) + K(S(vec2(-1, 1))) + K(S(vec2(1, 1)));
      vec3 b = K(S(vec2(-2, -2))) + K(S(vec2(2, -2))) + K(S(vec2(-2, 2))) + K(S(vec2(2, 2)));
      vec3 c = K(S(vec2(0, -2))) + K(S(vec2(0, 2))) + K(S(vec2(-2, 0))) + K(S(vec2(2, 0)));
      vec3 r = a * 0.125 + b * 0.03125 + c * 0.0625 + K(S(vec2(0))) * 0.125;
      o = vec4(min(max(r, vec3(0.0)), vec3(200.0)), 1.0);
    }`, { t: { value: null }, first: { value: 0 } });
  private up = new Pass('bloomUp', /* glsl */`uniform sampler2D t, t0; uniform float k; uniform float r;
    void main(){ vec2 p = r / vec2(textureSize(t, 0)); vec3 s = textureLod(t, vUv, 0.0).rgb * 4.0;
      s += (textureLod(t, vUv + vec2(p.x, 0), 0.0).rgb + textureLod(t, vUv - vec2(p.x, 0), 0.0).rgb + textureLod(t, vUv + vec2(0, p.y), 0.0).rgb + textureLod(t, vUv - vec2(0, p.y), 0.0).rgb) * 2.0;
      s += textureLod(t, vUv + p, 0.0).rgb + textureLod(t, vUv - p, 0.0).rgb + textureLod(t, vUv + vec2(p.x, -p.y), 0.0).rgb + textureLod(t, vUv + vec2(-p.x, p.y), 0.0).rgb;
      o = vec4(mix(textureLod(t0, vUv, 0.0).rgb, s / 16.0, k), 1.0); }`, { t: { value: null }, t0: { value: null }, k: { value: 0.6 }, r: { value: 1 } });
  private ups: THREE.WebGLRenderTarget[] = [];
  get texture(): THREE.Texture { return this.ups[0].texture; }
  setSize(w: number, h: number): void {
    let n = 0; for (let a = h >> 1; a >= 6 && n < 7; a >>= 1) n++; n = Math.max(2, n);
    while (this.rts.length > n) { this.rts.pop()!.dispose(); this.ups.pop()?.dispose(); }
    while (this.rts.length < n) { this.rts.push(makeRT({ name: 'bloomD' })); this.ups.push(makeRT({ name: 'bloomU' })); }
    for (let i = 0; i < n; i++) { const a = Math.max(1, w >> (i + 1)), b = Math.max(1, h >> (i + 1)); this.rts[i].setSize(a, b); this.ups[i].setSize(a, b); }
  }
  render(r: THREE.WebGLRenderer, src: THREE.Texture): void {
    const d = this.down.u, u = this.up.u, n = this.rts.length;
    for (let i = 0; i < n; i++) { d.t.value = i ? this.rts[i - 1].texture : src; d.first.value = i ? 0 : 1; this.down.render(r, this.rts[i]); }
    for (let i = n - 2; i >= 0; i--) { u.t.value = i === n - 2 ? this.rts[n - 1].texture : this.ups[i + 1].texture; u.t0.value = this.rts[i].texture; u.k.value = 0.62; this.up.render(r, this.ups[i]); }
  }
  passes(): Pass[] { return [this.down, this.up]; }
  dispose(): void { for (const t of [...this.rts, ...this.ups]) t.dispose(); this.down.dispose(); this.up.dispose(); }
}
